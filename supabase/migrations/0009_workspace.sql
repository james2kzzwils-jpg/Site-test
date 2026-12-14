-- Apply after 0007 and 0008. No live messages are sent by this migration.
begin;
-- A display name is editable. Roles and email addresses are managed separately.
drop policy if exists profiles_self_update on public.profiles;
create policy profiles_admin_update on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists stage_tasks_member_update on public.stage_tasks;
create policy discussion_delete_own on public.stage_discussions for delete to authenticated
  using (author_id=auth.uid() and exists(select 1 from public.stages s where s.id=stage_id));
create index if not exists stage_tasks_stage_idx on public.stage_tasks(stage_id,order_index);
create index if not exists discussion_stage_idx on public.stage_discussions(stage_id,created_at);

create table public.portal_preferences (
  profile_id uuid primary key references public.profiles on delete cascade,
  email_types text[] not null default '{}',
  locale text not null default 'en' check (locale in ('ru','en')),
  seen_at timestamptz
);
alter table public.portal_preferences enable row level security;
create policy preferences_own on public.portal_preferences for all to authenticated
  using (profile_id=auth.uid()) with check (profile_id=auth.uid());

-- Only a worker using the service role may read or update the delivery queue.
create table public.portal_mail (
  event_id uuid references public.portal_events on delete cascade,
  recipient uuid references public.profiles on delete cascade,
  attempts integer not null default 0,
  retry_at timestamptz not null default now(),
  primary key(event_id,recipient)
);
alter table public.portal_mail enable row level security;
revoke all on public.portal_mail from anon,authenticated;
grant all on public.portal_mail to service_role;
create index portal_mail_ready on public.portal_mail(retry_at) where attempts < 6;
create function public.queue_portal_mail() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.portal_mail(event_id,recipient)
    select new.id, p.id from public.profiles p
      join public.portal_preferences pref on pref.profile_id=p.id
      join public.projects pr on pr.id=new.project_id
    where p.id<>new.actor_id and new.type=any(pref.email_types)
      and (p.role='admin' or exists(select 1 from public.client_members m where m.client_id=pr.client_id and m.profile_id=p.id))
    on conflict do nothing;
  return new;
end $$;
create trigger enqueue_portal_mail after insert on public.portal_events
  for each row execute function public.queue_portal_mail();

-- A decision, its optional feedback, and its event succeed or roll back together.
create function public.review_portal_stage(target_project uuid,target_stage uuid,decision text,note text)
returns boolean language plpgsql security definer set search_path='' as $$
declare pr public.projects; st public.stages;
begin
  if not public.is_member_of_project(target_project) or decision is null or
     decision not in ('approved','changes_requested') or length(note)>3000 then return false; end if;
  select * into pr from public.projects where id=target_project for update;
  select * into st from public.stages where id=target_stage and project_id=pr.id
    and kind::text=pr.status::text and state='in_review' for update;
  if not found then return false; end if;
  update public.stages set state=case when decision='approved' then 'client_approved'::public.stage_state
      else 'changes_requested'::public.stage_state end,
      approved_at=case when decision='approved' then now() end where id=st.id;
  if nullif(trim(note),'') is not null then
    insert into public.stage_discussions(stage_id,author_id,author_role,body)
      values(st.id,auth.uid(),'client',trim(note));
  end if;
  insert into public.portal_events(project_id,client_id,actor_id,type,payload)
    values(pr.id,pr.client_id,auth.uid(),'approval_decided',jsonb_build_object('stage_id',st.id,'stage_kind',st.kind,'decision',decision));
  return true;
end $$;
revoke all on function public.review_portal_stage(uuid,uuid,text,text) from public;
grant execute on function public.review_portal_stage(uuid,uuid,text,text) to authenticated;

-- Private costing and time records. No provider charges or automatic invoicing.
create table public.stage_costs (
  stage_id uuid primary key references public.stages on delete cascade,
  minutes integer not null default 0 check (minutes>=0),
  fee_cents integer not null default 0 check (fee_cents>=0),
  revision_cents integer not null default 0 check (revision_cents>=0)
);
alter table public.stage_costs enable row level security;
create policy costs_admin on public.stage_costs for all to authenticated
  using (public.is_admin()) with check(public.is_admin());
create table public.project_delivery (
  project_id uuid primary key references public.projects on delete cascade,
  link text check (link is null or (link like 'https://%' and length(link)<=2048)),
  expires_on date,
  paid_cents integer not null default 0 check(paid_cents>=0),
  invoice_ref text check(length(invoice_ref)<=100),
  published_at timestamptz
);
alter table public.project_delivery enable row level security;
create policy delivery_admin on public.project_delivery for all to authenticated
  using(public.is_admin()) with check(public.is_admin());
create policy delivery_client on public.project_delivery for select to authenticated
  using(published_at is not null and public.is_member_of_project(project_id)
    and exists(select 1 from public.projects p where p.id=project_id and p.status in ('final','archived'))
    and (expires_on is null or expires_on>=current_date));

-- Enforce portfolio eligibility on every update, including NDA extensions.
create function public.guard_portfolio() returns trigger language plpgsql set search_path='' as $$
begin
  if new.status not in ('final','archived') or new.nda_until>current_date then
    new.is_public_portfolio=false;
  end if;
  return new;
end $$;
create trigger guard_portfolio before insert or update on public.projects
  for each row execute function public.guard_portfolio();
update public.projects set is_public_portfolio=false where is_public_portfolio and
  (status not in ('final','archived') or nda_until>current_date);

create function public.set_task_completion(task uuid,done boolean) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  update public.stage_tasks t set completed=done,completed_at=case when done then now() end, updated_at=now()
    from public.stages s where t.id=task and t.stage_id=s.id and
    (public.is_admin() or public.is_member_of_project(s.project_id));
  return found;
end $$;
revoke all on function public.set_task_completion(uuid,boolean) from public;
grant execute on function public.set_task_completion(uuid,boolean) to authenticated;

alter table public.project_delivery add column invoice_cents bigint not null default 0,
  add column currency text not null default 'USD';
create function public.save_project_statement(target uuid,lines jsonb,details jsonb)
returns boolean language plpgsql set search_path='' as $$
declare pr public.projects; line jsonb; sid uuid; total bigint; share boolean;
begin
  if not public.is_admin() then return false; end if;
  select * into pr from public.projects where id=target for update;
  if not found then return false; end if;
  for line in select * from jsonb_array_elements(lines) loop
    sid=(line->>'id')::uuid;
    if not exists(select 1 from public.stages where id=sid and project_id=target) then raise exception 'Invalid stage'; end if;
    insert into public.stage_costs(stage_id,minutes,fee_cents,revision_cents)
    values(sid,(line->>'minutes')::int,(line->>'fee')::int,(line->>'rate')::int)
    on conflict(stage_id) do update set minutes=excluded.minutes,fee_cents=excluded.fee_cents,revision_cents=excluded.revision_cents;
    update public.rounds r set billable=(entry->>'paid')::boolean
    from jsonb_array_elements(line->'rounds') entry where r.id=(entry->>'id')::uuid and r.stage_id=sid;
  end loop;
  select coalesce(sum(c.fee_cents::bigint+c.revision_cents::bigint*
    (select count(*) from public.rounds r where r.stage_id=s.id and r.billable)),0)
    into total from public.stages s join public.stage_costs c on s.id=c.stage_id where s.project_id=target;
  share=coalesce((details->>'share')::boolean,false) and pr.status in ('final','archived');
  insert into public.project_delivery(project_id,link,expires_on,paid_cents,invoice_ref,published_at,invoice_cents,currency)
    values(target,nullif(details->>'link',''),nullif(details->>'expires','')::date,(details->>'paid')::int,
      nullif(details->>'ref',''),case when share then now() end,total,coalesce(pr.currency,'USD'))
    on conflict(project_id) do update set link=excluded.link,expires_on=excluded.expires_on,paid_cents=excluded.paid_cents,
      invoice_ref=excluded.invoice_ref,published_at=excluded.published_at,invoice_cents=excluded.invoice_cents,currency=excluded.currency;
  return true;
end $$;
revoke all on function public.save_project_statement(uuid,jsonb,jsonb) from public;
grant execute on function public.save_project_statement(uuid,jsonb,jsonb) to authenticated;
-- A file is detached from the conversation, never purged from Storage here.
create function public.detach_portal_file(attachment uuid,target uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  delete from public.attachments a using public.stages s where a.id=attachment
    and a.stage_id=s.id and s.project_id=target
    and (public.is_admin() or (public.is_member_of_project(target) and a.uploaded_by=auth.uid()));
  return found;
end $$;
revoke all on function public.detach_portal_file(uuid,uuid) from public;
grant execute on function public.detach_portal_file(uuid,uuid) to authenticated;
update storage.buckets set file_size_limit=26214400 where id='project-attachments'
  and (file_size_limit is null or file_size_limit>26214400);

drop policy if exists rounds_member_update on public.rounds;
drop policy if exists rounds_member_insert on public.rounds;
-- Serialize first comments and reject stale forms instead of opening an unexpected paid round.
create function public.post_round_note(target uuid,stage uuid,expected_index int,expected_charge boolean,body_text text)
returns uuid language plpgsql security definer set search_path='' as $$
declare st public.stages; rev public.rounds; cid uuid; who public.portal_role; note_id uuid;
begin
  if not (public.is_admin() or public.is_member_of_project(target)) or
     nullif(trim(body_text),'') is null or length(body_text)>10000 then return null; end if;
  select role into who from public.profiles where id=auth.uid();
  select client_id into cid from public.projects where id=target and status<>'archived' for update;
  if not found then return null; end if;
  select * into st from public.stages where id=stage and project_id=target for update;
  if not found then return null; end if;
  select * into rev from public.rounds where stage_id=stage order by index desc limit 1 for update;
  if not found or rev.closed_at is not null then
    rev.index=coalesce(rev.index,0)+1;
    rev.billable=st.kind='final' or rev.index>1;
    if rev.index is distinct from expected_index or rev.billable is distinct from expected_charge then return null; end if;
    insert into public.rounds(stage_id,index,billable) values(st.id,rev.index,rev.billable) returning * into rev;
  end if;
  if rev.index is distinct from expected_index or rev.billable is distinct from expected_charge then return null; end if;
  insert into public.comments(round_id,author_id,author_role,body) values(rev.id,auth.uid(),who,body_text) returning id into note_id;
  insert into public.portal_events(project_id,client_id,actor_id,type,payload) values
    (target,cid,auth.uid(),'comment_added',jsonb_build_object('stage_id',st.id,'stage_kind',st.kind,'round_id',rev.id,'round_index',rev.index,'comment_id',note_id,'thread','round'));
  return note_id;
end $$;
revoke all on function public.post_round_note(uuid,uuid,int,boolean,text) from public;
grant execute on function public.post_round_note(uuid,uuid,int,boolean,text) to authenticated;

create function public.advance_portal_stage(target uuid,expected text,confirmation boolean)
returns boolean language plpgsql set search_path='' as $$
declare pr public.projects; st public.stages; following public.project_status;
begin
  if not public.is_admin() then return false; end if;
  select * into pr from public.projects where id=target and status::text=expected and status<>'archived' for update;
  if not found then return false; end if;
  select * into st from public.stages where project_id=target and kind::text=expected for update;
  if not found or (confirmation and st.state<>'client_approved') then return false; end if;
  select kind::text::public.project_status into following from public.stages where project_id=target and order_index>st.order_index order by order_index limit 1;
  following=coalesce(following,'archived');
  update public.stages set state='approved',approved_at=coalesce(approved_at,now()) where id=st.id;
  update public.projects set status=following where id=target;
  insert into public.portal_events(project_id,client_id,actor_id,type,payload) values(target,pr.client_id,auth.uid(),'stage_changed',
    jsonb_build_object('stage_id',st.id,'from_stage',expected,'to_stage',following,'trigger',case when confirmation then 'confirm_and_advance' else 'advance' end));
  return true;
end $$;
revoke all on function public.advance_portal_stage(uuid,text,boolean) from public;
grant execute on function public.advance_portal_stage(uuid,text,boolean) to authenticated;
-- Change the reference only when the replacement has finished uploading.
create function public.replace_portal_file(target uuid, attachment uuid, parent_comment uuid,
    new_path text, new_name text,new_kind text,new_mime text,new_size bigint)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  if not (public.is_admin() or public.is_member_of_project(target)) or
     split_part(new_path,'/',1)<>target::text or new_size not between 1 and 26214400 or
     not exists(select 1 from storage.objects where bucket_id='project-attachments' and name=new_path)
     then return false; end if;
  update public.attachments a set storage_path=new_path,storage_bucket='project-attachments',external_url=null,
    filename=new_name,kind=new_kind,mime_type=new_mime,size_bytes=new_size
    from public.stages s where a.stage_id=s.id and s.project_id=target and a.id=attachment
    and a.comment_id=parent_comment and a.uploaded_by=auth.uid();
  return found;
end $$;
revoke all on function public.replace_portal_file(uuid,uuid,uuid,text,text,text,text,bigint) from public;
grant execute on function public.replace_portal_file(uuid,uuid,uuid,text,text,text,text,bigint) to authenticated;

-- Store roles and project ownership from the database, not browser input.
create function public.portal_check_author() returns trigger language plpgsql security definer set search_path='' as $$
begin
  select role into new.author_role from public.profiles where id=new.author_id;
  return new;
end $$;
create trigger check_discussion_author before insert on public.stage_discussions for each row execute function public.portal_check_author();
create trigger check_comment_author before insert on public.comments for each row execute function public.portal_check_author();
create function public.portal_event_owner() returns trigger language plpgsql security definer set search_path='' as $$
begin
  select client_id into new.client_id from public.projects where id=new.project_id;
  return new;
end $$;
create trigger event_client before insert on public.portal_events for each row execute function public.portal_event_owner();
grant select,insert,update on public.portal_preferences to authenticated;
grant select on public.stage_costs,public.project_delivery to authenticated;
grant select on public.portal_preferences to service_role;

alter table public.contact_messages add column client_id uuid references public.clients(id) on delete set null;
create index contact_client_idx on public.contact_messages(client_id) where client_id is not null;
create function public.convert_portal_brief(brief_id uuid,client_name text,company_name text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare lead public.contact_messages; cid uuid;
begin
  if not public.is_admin() or nullif(trim(client_name),'') is null then return null; end if;
  select * into lead from public.contact_messages where id=brief_id for update;
  if not found then return null; end if;
  if lead.client_id is not null then return jsonb_build_object('id',lead.client_id,'existing',true); end if;
  insert into public.clients(name,company,created_by) values(trim(client_name),company_name,auth.uid()) returning id into cid;
  update public.contact_messages set client_id=cid,status='read' where id=brief_id;
  return jsonb_build_object('id',cid,'existing',false);
end $$;
revoke all on function public.convert_portal_brief(uuid,text,text) from public;
grant execute on function public.convert_portal_brief(uuid,text,text) to authenticated;
drop policy if exists portal_events_member_insert on public.portal_events;
create policy portal_events_member_insert on public.portal_events for insert to authenticated
with check (actor_id=auth.uid() and (public.is_admin() or (
  public.is_member_of_project(project_id) and type in ('comment_added','file_uploaded')
  and exists(select 1 from public.stages s where s.project_id=portal_events.project_id and s.id::text=portal_events.payload->>'stage_id')
)));
commit;
