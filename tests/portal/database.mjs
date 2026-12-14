import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const db = new PGlite();
await db.exec(`create role authenticated;create role anon;create role service_role bypassrls;
create schema auth;create schema storage;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint);
create table storage.objects(bucket_id text,name text,owner uuid);
create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;
grant usage on schema auth to authenticated;
alter default privileges in schema public grant all on tables to authenticated;`);
for (const name of fs.readdirSync('supabase/migrations').sort()) {
  try {
    await db.exec(
      fs
        .readFileSync('supabase/migrations/' + name, 'utf8')
        .replace('create extension if not exists "pgcrypto";', ''),
    );
  } catch (e) {
    console.error(name, e.message, e.position, e.detail);
    process.exit(1);
  }
}
console.log('migrations ok');
const val = async (sql) => Object.values((await db.query(sql)).rows[0])[0];
try {
  const [admin, client, other] = [1, 2, 3].map((i) => '00000000-0000-0000-0000-00000000000' + i);
  for (const id of [admin, client, other])
    await db.exec(`insert into auth.users values ('${id}','${id}@example.org','{}')`);
  await db.exec(
    `update profiles set role='admin' where id='${admin}';insert into portal_preferences(profile_id,email_types) values('${admin}',array['approval_decided'])`,
  );
  const brief = await val(
    "insert into contact_messages(name,email,message) values('A','a@example.org','hello') returning id",
  );
  const convert = `select convert_portal_brief('${brief}','A',null)`;
  await db.exec(`set role authenticated;set test.uid='${client}'`);
  assert.equal(await val(convert), null);
  await db.exec(`set test.uid='${admin}'`);
  const created = await val(convert);
  assert.equal(created.existing, false);
  assert.deepEqual(await val(convert), { id: created.id, existing: true });
  await db.exec('reset role');
  const cid = await val("insert into clients(name) values ('Demo') returning id");
  await db.exec(`insert into client_members(client_id,profile_id)values('${cid}','${client}')`);
  const pid = await val(`insert into projects(title,client_id) values ('Demo','${cid}') returning id`);
  const st = await val("update stages set state='in_review' where kind='discovery' returning id");
  await db.exec(`set role authenticated;set test.uid='${other}'`);
  const decide = `select review_portal_stage('${pid}','${st}','approved','ok')`;
  assert.equal(await val(decide), false);
  await db.exec(`set test.uid='${client}'`);
  assert.equal(await val(decide), true);
  assert.equal(await val(decide), false);
  assert.equal(await val('select count(*)::int from stage_discussions'), 1);
  assert.equal(await val('select count(*)::int from portal_events'), 1);
  await db.exec(`set test.uid='${admin}'; insert into stage_costs(stage_id,minutes)values('${st}',20)`);
  const advance = `select advance_portal_stage('${pid}','discovery',true)`;
  assert.equal(await val(advance), true);
  assert.equal(await val(advance), false);
  assert.equal(
    await val(
      "update projects set status='final',nda_until='infinity',is_public_portfolio=true returning is_public_portfolio",
    ),
    false,
  );
  await db.exec(`set test.uid='${client}'`);
  const post = `select post_round_note('${pid}','${st}',1,false,'text')`;
  assert.ok(await val(post));
  assert.ok(await val(post));
  await db.exec(`set test.uid='${admin}'`);
  assert.equal(await val('select count(*)::int from rounds'), 1);
  const rid = await val('update rounds set closed_at=now() returning id');
  assert.equal(await val(post), null);
  const tid = await val(
    `insert into stage_tasks(stage_id,title,created_by) values ('${st}','task','${admin}') returning id`,
  );
  const save = `select save_project_statement('${pid}','[{"id":"${st}","minutes":25,"fee":5100,"rate":200,"rounds":[{"id":"${rid}","paid":true}]}]','{"paid":1000,"share":true,"link":"https://example.org"}')`;
  assert.equal(await val(save), true);
  await db.exec(`set test.uid='${client}'`);
  assert.equal(await val(save), false);
  assert.equal(await val(`select set_task_completion('${tid}',true)`), true);
  assert.equal(await val('select invoice_cents::int from project_delivery'), 5300);
  assert.equal(await val('select count(*)::int from stage_costs'), 0);
  await db.exec('reset role');
  assert.equal(await val('select count(*)::int from portal_mail'), 1);
  await db.exec(`set role authenticated;set test.uid='${client}'`);
  const spin = `select claim_stage_reward('${pid}')`;
  assert.equal(await val(spin), null);
  await db.exec(
    `set test.uid='${admin}'; insert into portal_club(client_id,enabled)values('${cid}',true);set test.uid='${client}'`,
  );
  assert.ok(Number.isInteger(await val(spin)));
  assert.equal(await val(spin), null);
  console.log('roles, review, rounds, billing, tasks, notifications, NDA, loyalty ok');
  await db.close();
} catch (e) {
  console.error(e.stack, e.detail, e.where);
  process.exit(1);
}
