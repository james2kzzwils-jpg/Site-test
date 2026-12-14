'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function reviewStage(form:FormData) {
  const db=await createSupabaseServerClient();
  const {data:{user}}=await db.auth.getUser();
  if(!user) redirect('/portal/login');
  const project=String(form.get('project_id'));
  const stage=String(form.get('stage_id'));
  const decision=String(form.get('decision'));
  const {data,error}=await db.rpc('review_portal_stage',{
    target_project:project,target_stage:stage,decision,note:String(form.get('note')??'').trim()
  });
  const path='/portal/client/'+encodeURIComponent(project);
  revalidatePath(path);
  revalidatePath('/portal/client');
  redirect(path+'?review='+(error?'error':data?decision:'stale')+'#next');
}
