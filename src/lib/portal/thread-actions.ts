'use server';
import { validFile } from './files';

// Server actions used by the per-stage comment thread on both the
// admin and client project pages. Each action enforces RLS at the DB
// layer (we never use service-role from here) and reuses Supabase RLS
// policies to decide whether the caller is allowed to mutate.
//
// Three actions:
//   postCommentAction      - either side adds a comment to the
//                            currently-open round; opens a round if
//                            none exists yet. Returns { ok, commentId }
//                            so the caller can bind subsequent attachment
//                            inserts to the new comment id (B2 gap #1).
//   closeRoundAction       - admin closes the open round on a stage
//                            (clears the way for the next round)
//   finalizeAttachmentAction
//                          - inserts an attachment metadata row after
//                            the client side has uploaded the bytes
//                            into storage via a signed URL

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { insertPortalEvent } from '@/lib/portal/events';


// Shared auth helper. Returns the supabase client + profile or
// redirects to /portal/login. Profile shape carries the role so the
// caller can branch on it.
async function requireProfile() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/portal/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role, email')
    .eq('id', user.id)
    .maybeSingle();
  if (!profile) redirect('/portal/login');

  return { supabase, profile };
}

function pathsFor(opts: {
  clientId?: string | null;
  projectId: string;
}) {
  const clientView = `/portal/client/${opts.projectId}`;
  const adminView = opts.clientId
    ? `/portal/admin/clients/${opts.clientId}/projects/${opts.projectId}`
    : null;
  return { clientView, adminView };
}

export type PostCommentResult =
  | { ok: true; commentId: string }
  | { ok: false; error: string };

/**
 * Posts a comment under the active round on a stage. Lazily opens the
 * round if needed (so the first comment from either side starts round
 * 1 automatically). Returns the created comment id so the client can
 * bind any subsequent attachment inserts to this specific comment
 * (rather than to the stage as a whole - that was B2 gap #1).
 */
export async function postCommentAction(
  formData: FormData
): Promise<PostCommentResult> {
  const projectId = String(formData.get('project_id') ?? '');
  const stageId = String(formData.get('stage_id') ?? '');
  const stageKindRaw = String(formData.get('stage_kind') ?? '');
  const body = String(formData.get('body') ?? '').trim() ||
    (formData.get('files') === 'true' ? '📎' : '');
  const clientIdRaw = String(formData.get('client_id') ?? '');

  if (!projectId || !stageId || !stageKindRaw || !body) {
    return { ok: false, error: 'missing params' };
  }
  const {supabase}=await requireProfile();
  const {data:commentId,error}=await supabase.rpc('post_round_note',{
    target:projectId,stage:stageId,expected_index:Number(formData.get('index')),
    expected_charge:formData.get('charge')==='true',body_text:body
  });
  if(error||!commentId) return {ok:false,error:'Refresh the stage and check the current round.'};
  const { clientView, adminView } = pathsFor({
    clientId: clientIdRaw || null,
    projectId,
  });
  revalidatePath(clientView);
  if (adminView) revalidatePath(adminView);

  return { ok: true, commentId };
}

/**
 * Admin-only: closes the currently-open round on a stage so the next
 * comment opens round N+1. We don't expose this to clients - only the
 * studio side decides when feedback is incorporated.
 */
export async function closeRoundAction(formData: FormData) {
  const projectId = String(formData.get('project_id') ?? '');
  const stageId = String(formData.get('stage_id') ?? '');
  const clientIdRaw = String(formData.get('client_id') ?? '');
  if (!projectId || !stageId) return;

  const { supabase, profile } = await requireProfile();
  if (profile.role !== 'admin') return;

  await supabase
    .from('rounds')
    .update({ closed_at: new Date().toISOString(), closed_by: profile.id })
    .eq('stage_id', stageId)
    .is('closed_at', null);

  const { clientView, adminView } = pathsFor({
    clientId: clientIdRaw || null,
    projectId,
  });
  revalidatePath(clientView);
  if (adminView) revalidatePath(adminView);
}

/**
 * Generates a short-lived signed upload URL for a single attachment.
 * The client uploads bytes directly to Supabase Storage via PUT, then
 * calls `finalizeAttachmentAction` to register the metadata row.
 *
 * Path layout: `<project_id>/<random_id>/<filename>` - keeping the
 * project id as the leading folder lets us write a single storage RLS
 * policy that's tied to project membership.
 */
export async function createUploadUrlAction(formData: FormData) {
  const projectId = String(formData.get('project_id') ?? '');
  const filename = String(formData.get('filename') ?? '').trim();
  if (!projectId || !validFile(filename,Number(formData.get('size')))) {
    return { ok: false as const, error: 'missing params' };
  }

  const { supabase } = await requireProfile();

  // We let the storage RLS policy decide whether the caller may write
  // to <project_id>/... - no need to recheck membership here.
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2);
  const safeName = filename.replace(/[^\w.\-]+/g, '_').slice(0, 96);
  const path = `${projectId}/${random}/${safeName}`;

  const { data, error } = await supabase.storage
    .from('project-attachments')
    .createSignedUploadUrl(path);
  if (error || !data) {
    return { ok: false as const, error: error?.message ?? 'sign failed' };
  }
  return {
    ok: true as const,
    path,
    token: data.token,
    signedUrl: data.signedUrl,
  };
}

/**
 * After the client PUTs the bytes into Supabase Storage, register the
 * metadata row so we can render the attachment in the thread. We rely
 * on the attachments RLS to enforce that the caller is allowed to add
 * this row - see 0002_rls_policies.sql.
 */
export async function finalizeAttachmentAction(formData: FormData) {
  const projectId = String(formData.get('project_id') ?? '');
  const stageId = String(formData.get('stage_id') ?? '');
  const commentId = String(formData.get('comment_id') ?? '') || null;
  const storagePath = String(formData.get('storage_path') ?? '');
  const filename = String(formData.get('filename') ?? '');
  const mime = String(formData.get('mime') ?? '') || null;
  const sizeRaw = String(formData.get('size_bytes') ?? '');
  const clientIdRaw = String(formData.get('client_id') ?? '');
  if (!projectId || !stageId || !storagePath || !filename) {
    return { ok: false as const, error: 'missing params' };
  }

  const size = Number(sizeRaw);
  if (!commentId || !validFile(filename,size) || !storagePath.startsWith(projectId+'/') ||
      storagePath.split('/').length!==3 || storagePath.includes('..')) return {ok:false as const,error:'Invalid file'};
  const kind = pickKind(mime, filename);

  const { supabase, profile } = await requireProfile();
  const {data:comment}=await supabase.from('comments')
    .select('id,rounds!inner(stage_id,stages!inner(project_id))')
    .eq('id',commentId).eq('author_id',profile.id).eq('rounds.stage_id',stageId)
    .eq('rounds.stages.project_id',projectId).maybeSingle();
  if(!comment) return {ok:false as const,error:'Comment unavailable'};
  const replacement=String(formData.get('replacement')??'');
  if(replacement){
    const {data,error}=await supabase.rpc('replace_portal_file',{target:projectId,attachment:replacement,parent_comment:commentId,new_path:storagePath,new_name:filename,new_kind:kind,new_mime:mime,new_size:size});
    if(error||!data)return {ok:false as const,error:'Replacement not saved'};
  }else{
  const { error } = await supabase.from('attachments').insert({
    stage_id: stageId,
    comment_id: commentId,
    uploaded_by: profile.id,
    kind,
    storage_bucket: 'project-attachments',
    storage_path: storagePath,
    filename,
    size_bytes: Number.isFinite(size) ? size : null,
    mime_type: mime,
  });
  if (error) return { ok: false as const, error: error.message };
  }

  await insertPortalEvent({
    supabase,
    projectId,
    clientId: clientIdRaw || null,
    actorId: profile.id,
    type: 'file_uploaded',
    payload: {
      stage_id: stageId,
      comment_id: commentId,
      filename,
      storage_path: storagePath,
      kind,
    },
  });

  const { clientView, adminView } = pathsFor({
    clientId: clientIdRaw || null,
    projectId,
  });
  revalidatePath(clientView);
  if (adminView) revalidatePath(adminView);

  return { ok: true as const };
}

function pickKind(
  mime: string | null,
  filename: string
): 'image' | 'video' | 'document' | 'other' {
  const m = (mime ?? '').toLowerCase();
  if (m.startsWith('image/')) return 'image';
  if (m.startsWith('video/')) return 'video';
  if (m.startsWith('application/pdf')) return 'document';
  const ext = filename.toLowerCase().split('.').pop() ?? '';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'avif'].includes(ext))
    return 'image';
  if (['mp4', 'webm', 'mov'].includes(ext)) return 'video';
  if (['pdf', 'doc', 'docx', 'txt', 'md', 'csv', 'xls', 'xlsx'].includes(ext))
    return 'document';
  return 'other';
}

export async function detachFile(form:FormData) {
  const {supabase}=await requireProfile();
  const projectId=String(form.get('project'));
  const {data,error}=await supabase.rpc('detach_portal_file',{target:projectId,attachment:String(form.get('attachment'))});
  if(error||!data) throw new Error('Attachment not removed');
  revalidatePath('/portal','layout');
}
