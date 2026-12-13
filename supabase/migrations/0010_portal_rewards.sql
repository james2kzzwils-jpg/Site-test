-- Optional pilot, opt in per client only after verifying the main workflow.
begin;
create table public.portal_club(
  client_id uuid primary key references public.clients on delete cascade,
  code uuid not null unique default gen_random_uuid(),
  enabled boolean not null default false
);
alter table public.portal_club enable row level security;
create policy club_admin on public.portal_club for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy club_member on public.portal_club for select to authenticated using(enabled and public.is_member_of_client(client_id));
create table public.portal_rewards(
  id uuid primary key default gen_random_uuid(),
  stage_id uuid unique not null references public.stages on delete cascade,
  client_id uuid not null references public.portal_club(client_id) on delete cascade,
  prize smallint not null check(prize between 0 and 7),
  earned_at timestamptz not null default now(),
  expires_at timestamptz not null default now()+interval '90 days',
  redeemed_at timestamptz,
  revoked boolean not null default false
);
create index reward_history on public.portal_rewards(client_id,earned_at desc);
alter table public.portal_rewards enable row level security;
create policy reward_member on public.portal_rewards for select to authenticated
  using(public.is_member_of_client(client_id) or public.is_admin());
create policy reward_admin on public.portal_rewards for update to authenticated
  using(public.is_admin()) with check(public.is_admin());

create function public.claim_stage_reward(target uuid) returns int language plpgsql security definer set search_path='' as $$
declare cid uuid; eligible uuid; draw int; slot int;
begin
  if not public.is_member_of_project(target) then return null; end if;
  select c.client_id into cid from public.portal_club c join public.projects p on c.client_id=p.client_id
    where p.id=target and c.enabled for update of c;
  if not found or exists(select 1 from public.portal_rewards where client_id=cid and earned_at>now()-interval '7 days') then return null; end if;
  select s.id into eligible from public.stages s where s.project_id=target and s.state='approved'
    and not exists(select 1 from public.portal_rewards r where r.stage_id=s.id)
    order by s.order_index limit 1;
  if not found then return null; end if;
  draw=floor(random()*100);
  slot=case when draw<30 then 0 when draw<55 then 1 when draw<70 then 2 when draw<80 then 3
      when draw<88 then 4 when draw<95 then 5 when draw<98 then 6 else 7 end;
  insert into public.portal_rewards(stage_id,client_id,prize) values(eligible,cid,slot);
  return slot;
end $$;
revoke all on function public.claim_stage_reward(uuid) from public;
grant execute on function public.claim_stage_reward(uuid) to authenticated;
grant select on public.portal_club,public.portal_rewards to authenticated;
grant update on public.portal_rewards to authenticated;
commit;
