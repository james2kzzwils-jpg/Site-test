'use client';

// StageThread — the comment/round timeline for a single stage. Used on
// both the admin project page and the client project page.
//
// Each stage shows:
//   - the round counter ("Round N · included | billable") for the
//     currently-open round, plus all historical rounds as collapsed
//     summaries
//   - every comment inside each round (oldest first), labelled with
//     the author's role ("Studio" / "Client") since clients can't
//     read other profiles
//   - inline attachments rendered as thumbnails (images) or file pills
//     (anything else); clicking an image opens a basic full-screen
//     viewer
//   - a composer (textarea + file input + paste-from-clipboard)
//
// Uploads go in two steps so the bytes don't go through the Next.js
// server: client asks for a signed upload URL → PUTs the file to
// Supabase Storage → calls a finalize action to register the
// attachment in the `attachments` table.

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import { validFile,fileTypes } from '@/lib/portal/files';
import type { StageKind } from '@/lib/portal/stages';
import { isRoundBillable } from '@/lib/portal/rounds';
import {
  createUploadUrlAction,
  finalizeAttachmentAction,
  postCommentAction,
  closeRoundAction,detachFile,
} from '@/lib/portal/thread-actions';

export interface ThreadAttachment {
  own:boolean;
  id: string;
  filename: string | null;
  mime_type: string | null;
  kind: 'image' | 'video' | 'document' | 'link' | 'other';
  signed_url: string | null;
  size_bytes: number | null;
  comment_id: string | null;
  stage_id: string | null;
}

export interface ThreadComment {
  id: string;
  body: string;
  author_role: 'admin' | 'client';
  /** Display name resolved from `profiles` when RLS allows it
   * (admin viewing any author; client viewing their own messages).
   * `null` falls back to the generic role label. */
  author_name: string | null;
  created_at: string;
  attachments: ThreadAttachment[];
}

export interface ThreadRound {
  id: string;
  index: number;
  billable: boolean;
  opened_at: string;
  closed_at: string | null;
  comments: ThreadComment[];
}

export interface StageThreadLabels {
  studio: string;
  client: string;
  round: string;
  included: string;
  billable: string;
  open: string;
  closed: string;
  empty: string;
  closeRound: string;
  composerPlaceholder: string;
  composerAttach: string;
  composerSend: string;
  composerSending: string;
  composerHint: string;
  uploading: string;
  uploadFailed: string;
  attachmentsLabel: string;
  pastedClipboard: string;
}

interface StageThreadProps {
  projectId: string;
  clientId: string | null;
  stageId: string;
  stageKind: StageKind;
  archived:boolean;
  rounds: ThreadRound[];
  ru:boolean;
  role: 'admin' | 'client';
  labels: StageThreadLabels;
}

interface PendingFile {
  id: string;
  file: File;
  previewUrl: string | null;
}

export default function StageThread({
  projectId,
  clientId,
  stageId,
  stageKind,
  rounds, ru, archived,
  role,
  labels,
}: StageThreadProps) {
  const [body, setBody] = useState('');
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [viewer, setViewer] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const sortedRounds = [...rounds].sort((a, b) => a.index - b.index);
  const openRound = sortedRounds.find((r) => r.closed_at === null) ?? null;
  const nextRoundIndex =
    openRound?.index ??
    (sortedRounds.length === 0 ? 1 : sortedRounds[sortedRounds.length - 1].index + 1);
  const nextRoundBillable = openRound?.billable ?? isRoundBillable(stageKind, nextRoundIndex);

  const [retryComment,setRetryComment]=useState<string|null>(null);
  const [progress,setProgress]=useState<{id:string;value:number}|null>(null);
  const previews=useRef(new Set<string>());
  useEffect(()=>{
    const urls=previews.current;
    return ()=>urls.forEach(url=>URL.revokeObjectURL(url));
  },[]);
  const addFiles = useCallback((files:FileList|File[])=>{
    if(isPending||retryComment)return;
    const accepted:PendingFile[]=[];
    for(const file of Array.from(files)){
      if(!validFile(file.name,file.size)){
        setUploadError(file.name+(ru?' — проверьте формат и размер до 25 МБ':' — check format and 25 MB limit'));
        continue;
      }
      const previewUrl=file.type.startsWith('image/')?URL.createObjectURL(file):null;
      if(previewUrl)previews.current.add(previewUrl);
      accepted.push({file,previewUrl,id:crypto.randomUUID()});
    }
    setPending(prev=>[...prev,...accepted]);
  },[isPending,retryComment,ru]);
  function removePending(id:string){
    const url=pending.find(p=>p.id===id)?.previewUrl;
    if(url){URL.revokeObjectURL(url);previews.current.delete(url)}
    setPending(prev=>prev.filter(p=>p.id!==id));
    if(pending.length===1){setRetryComment(null);setUploadError(null)}
  }
  function move(id:string,to:number) {
    setPending(prev=>{
      const from=prev.findIndex(p=>p.id===id);
      if(from<0||to<0||to>=prev.length)return prev;
      const copy=[...prev];
      copy.splice(to,0,copy.splice(from,1)[0]);
      return copy;
    });
  }

  const onPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files: File[] = [];
    for (const it of items) {
      if (it.kind === 'file') {
        const f = it.getAsFile();
        if (f) {
          const ext = (f.type.split('/')[1] ?? 'png').toLowerCase();
          const named = new File([f], `clipboard-${Date.now()}.${ext}`, {
            type: f.type,
          });
          files.push(named);
        }
      }
    }
    if (files.length > 0) {
      e.preventDefault();
      addFiles(files);
    }
  };

  const onDrop = (e: DragEvent<HTMLFormElement>) => {
    e.preventDefault();
    const dt = e.dataTransfer;
    if (dt?.files && dt.files.length > 0) addFiles(dt.files);
  };

  const onDragOver = (e: DragEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = e.dataTransfer.types.includes('text/x-portal-file')?'move':'copy';
  };

  async function uploadOne(p:PendingFile,commentId:string,replacement?:string){
    const file=p.file;
    const form=new FormData();
    form.set('project_id',projectId);
    form.set('filename',file.name);
    form.set('size',String(file.size));
    const signed=await createUploadUrlAction(form);
    if(!signed.ok)throw new Error('sign');
    await new Promise<void>((resolve,reject)=>{
      const xhr=new XMLHttpRequest();
      xhr.open('PUT',signed.signedUrl);
      xhr.timeout=180000;
      xhr.setRequestHeader('Content-Type',file.type||'application/octet-stream');
      xhr.upload.onprogress=e=>{if(e.lengthComputable)setProgress({id:p.id,value:Math.round(e.loaded/e.total*100)})};
      xhr.onload=()=>xhr.status>=200&&xhr.status<300?resolve():reject();
      xhr.onerror=xhr.ontimeout=xhr.onabort=()=>reject();
      xhr.send(file);
    });
    form.set('stage_id',stageId);
    form.set('comment_id',commentId);
    if(replacement)form.set('replacement',replacement);
    form.set('storage_path',signed.path);
    form.set('mime',file.type||'application/octet-stream');
    form.set('size_bytes',String(file.size));
    if(clientId)form.set('client_id',clientId);
    const result=await finalizeAttachmentAction(form);
    if(!result.ok)throw new Error('finalize');
  }
  function onSubmit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(isPending||(!body.trim()&&!pending.length))return;
    startTransition(async()=>{
      setUploadError(null);
      let commentId=retryComment;
      try{
        if(!commentId){
          const fd=new FormData();
          fd.set('project_id',projectId);
          fd.set('stage_id',stageId);
          fd.set('stage_kind',stageKind);
          fd.set('body',body.trim());
          fd.set('index',String(nextRoundIndex));
          fd.set('charge',String(nextRoundBillable));
          fd.set('files',String(pending.length>0));
          if(clientId)fd.set('client_id',clientId);
          const result=await postCommentAction(fd);
          if(!result.ok){setUploadError(ru?'Не сохранено. Проверьте раунд и обновите страницу.':'Not saved. Refresh and check the current round.');return;}
          commentId=result.commentId;
          setBody('');
        }
        for(const p of pending){
          setProgress({id:p.id,value:0});
          await uploadOne(p,commentId);
          removePending(p.id);
        }
        setRetryComment(null);
      }catch{
        setRetryComment(commentId);
        setUploadError(commentId?(ru?'Сообщение сохранено. Повторите загрузку оставшихся файлов.':'Comment saved. Retry remaining uploads.'):labels.uploadFailed);
      }finally{setProgress(null)}
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {sortedRounds.length === 0 ? (
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/45">
          {labels.empty}
        </p>
      ) : (
        <ol className="flex flex-col gap-5">
          {sortedRounds.map((round) => (
            <li key={round.id} className="flex flex-col gap-3 border-l border-[var(--hairline)] pl-5">
              <RoundHeader round={round} labels={labels} />
              {round.comments.length === 0 ? null : (
                <ul className="flex flex-col gap-3">
                  {round.comments.map((c) => (
                    <CommentRow
                      key={c.id}
                      comment={c} projectId={projectId} admin={role==='admin'} ru={ru}
                      labels={labels}
                      onOpenImage={setViewer}
                      replace={archived||isPending?undefined:(attachment,file)=>{
                        if(!validFile(file.name,file.size)){setUploadError(ru?'Проверьте формат и размер файла':'Check file type and size');return}
                        startTransition(async()=>{
                          setUploadError(null);
                          try{await uploadOne({id:attachment,file,previewUrl:null},c.id,attachment)}
                          catch{setUploadError(labels.uploadFailed)}
                          finally{setProgress(null)}
                        })
                      }}
                    />
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}

      {role === 'admin' && openRound ? (
        <form action={closeRoundAction} className="self-start">
          <input type="hidden" name="project_id" value={projectId} />
          <input type="hidden" name="stage_id" value={stageId} />
          {clientId ? <input type="hidden" name="client_id" value={clientId} /> : null}
          <button
            type="submit"
            className="border border-[var(--hairline)] px-3 py-[6px] font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/55 transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            {labels.closeRound} · {labels.round} {openRound.index}
          </button>
        </form>
      ) : null}

      {!archived&&<form
        onSubmit={onSubmit}
        onDrop={onDrop}
        onDragOver={onDragOver}
        className="flex flex-col gap-3 border border-dashed border-[var(--hairline)] p-4"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/55">
            {labels.round} {nextRoundIndex} ·{' '}
            <span className={nextRoundBillable ? 'text-[var(--accent)]' : 'text-[var(--foreground)]/65'}>
              {nextRoundBillable ? labels.billable : labels.included}
            </span>
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/35">
            {labels.composerHint}
          </p>
        </div>
        {nextRoundBillable&&!openRound&&!retryComment&&<label key={nextRoundIndex} className="flex items-center gap-2 text-sm"><input type="checkbox" required className="accent-[var(--accent)]"/>{ru?'Подтверждаю начало платного раунда':'Start a paid revision round'}</label>}
        <textarea aria-label={labels.composerPlaceholder} maxLength={10000}
          ref={textareaRef} disabled={isPending||!!retryComment}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onPaste={onPaste}
          rows={3}
          placeholder={labels.composerPlaceholder}
          className="resize-y border border-[var(--hairline)] bg-transparent px-3 py-2 text-[13px] leading-[1.6] outline-none focus:border-[var(--accent)]"
        />

        {pending.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {pending.map((p,index) => (
              <li
                key={p.id} draggable={!isPending}
                onDragStart={e=>e.dataTransfer.setData('text/x-portal-file',p.id)}
                onDrop={e=>{const id=e.dataTransfer.getData('text/x-portal-file');if(id&&!isPending){e.preventDefault();e.stopPropagation();move(id,index)}}}
                className="relative flex max-w-full flex-wrap items-center gap-2 border border-[var(--hairline)] px-2 py-1 text-[11px] text-[var(--foreground)]/70"
              >
                {p.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.previewUrl}
                    alt={p.file.name}
                    className="h-10 w-10 object-cover"
                  />
                ) : (
                  <span className="font-mono text-[9px] uppercase tracking-[0.22em] text-[var(--foreground)]/45">
                    {(p.file.name.split('.').pop() ?? 'file').slice(0, 4)}
                  </span>
                )}
                <span className="max-w-[180px] truncate">{p.file.name}</span>
                {progress?.id===p.id&&<span role="status">{progress.value}%</span>}
                {index>0&&<button type="button" disabled={isPending} aria-label={ru?'Переместить в начало':'Move first'} onClick={()=>move(p.id,0)}>↑</button>}
                <button type="button" disabled={isPending} aria-label={ru?'Убрать файл':'Remove file'}
                  onClick={() => removePending(p.id)}
                  className="ml-1 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/45 hover:text-[var(--accent)]"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {uploadError ? (
          <p role="alert" className="text-sm text-[var(--accent)]">
            {uploadError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <label className="cursor-pointer border border-[var(--hairline)] px-3 py-[6px] font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/55 transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]">
            {labels.composerAttach}
            <input
              type="file" accept={fileTypes} disabled={isPending||!!retryComment}
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
          <button
            type="submit"
            disabled={isPending || (body.trim().length === 0 && pending.length === 0)}
            className="border border-[var(--accent)] bg-[var(--accent)] px-4 py-[6px] font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--background)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isPending ? labels.composerSending : retryComment ? (ru?'Повторить загрузку':'Retry upload') : !openRound ? (ru?'Открыть раунд и отправить':'Start round and send') : labels.composerSend}
          </button>
        </div>
      </form>}

      {viewer ? (
        <button
          type="button"
          onClick={() => setViewer(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--background)]/85 p-6 backdrop-blur"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={viewer}
            alt=""
            className="max-h-full max-w-full object-contain"
          />
        </button>
      ) : null}
    </div>
  );
}

function RoundHeader({
  round,
  labels,
}: {
  round: ThreadRound;
  labels: StageThreadLabels;
}) {
  const billable = round.billable;
  return (
    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/55">
      <span className="text-[var(--accent)]">◆</span>
      <span>
        {labels.round} {round.index}
      </span>
      <span className={billable ? 'text-[var(--accent)]' : 'text-[var(--foreground)]/65'}>
        · {billable ? labels.billable : labels.included}
      </span>
      <span className="text-[var(--foreground)]/35">
        · {round.closed_at ? labels.closed : labels.open}
      </span>
    </div>
  );
}

function CommentRow({
  comment,projectId,admin,ru,replace,
  labels,
  onOpenImage,
}: {
  replace?: (id:string,file:File)=>void;
  comment: ThreadComment;projectId:string;admin:boolean;ru:boolean;
  labels: StageThreadLabels;
  onOpenImage: (url: string) => void;
}) {
  const isStudio = comment.author_role === 'admin';
  const stamp = new Date(comment.created_at).toISOString().slice(0,16).replace('T',' ')+' UTC';
  const roleLabel = isStudio ? labels.studio : labels.client;
  return (
    <li className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em]">
        <span
          className={`border px-2 py-[2px] ${
            isStudio
              ? 'border-[var(--accent)] text-[var(--accent)]'
              : 'border-[var(--hairline)] text-[var(--foreground)]/65'
          }`}
        >
          {roleLabel}
        </span>
        {comment.author_name ? (
          <span className="text-[var(--foreground)]/65 normal-case tracking-normal text-[11px]">
            {comment.author_name}
          </span>
        ) : null}
        <span className="text-[var(--foreground)]/35">· {stamp}</span>
      </div>
      {comment.body.trim().length > 0 ? (
        <p className="whitespace-pre-wrap text-[13px] leading-[1.7] text-[var(--foreground)]/82">
          {comment.body}
        </p>
      ) : null}
      {comment.attachments.filter(a=>admin||a.own).map(a=><details key={a.id} className="text-xs">
        <summary className="cursor-pointer break-all text-white/65">{a.filename} · {ru?'Управление файлом':'Manage file'}</summary>
        {a.own&&replace&&a.comment_id&&<label className="my-3 block text-[var(--accent)]">{ru?'Заменить файл':'Replace file'}
          <input type="file" accept={fileTypes} className="block py-2" onChange={e=>{const file=e.target.files?.[0];if(file)replace(a.id,file);e.target.value=''}}/>
        </label>}
        <form action={detachFile} className="py-2">
          <input type="hidden" name="project" value={projectId}/><input type="hidden" name="attachment" value={a.id}/>
          <button className="border border-[var(--hairline)] p-2">{ru?'Подтвердить удаление из обсуждения':'Confirm removal from thread'}</button>
        </form>
      </details>)}
      {comment.attachments.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {comment.attachments.map((a) => (
            <AttachmentTile key={a.id} a={a} labels={labels} onOpenImage={onOpenImage} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function AttachmentTile({
  a,
  labels,
  onOpenImage,
}: {
  a: ThreadAttachment;
  labels: StageThreadLabels;
  onOpenImage: (url: string) => void;
}) {
  if (!a.signed_url) {
    return (
      <li className="border border-[var(--hairline)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/45">
        {a.filename ?? labels.attachmentsLabel}
      </li>
    );
  }
  if (a.kind === 'image') {
    return (
      <li>
        <button
          type="button"
          onClick={() => onOpenImage(a.signed_url!)}
          className="block"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={a.signed_url}
            alt={a.filename ?? ''}
            className="h-24 w-24 cursor-zoom-in border border-[var(--hairline)] object-cover transition-opacity hover:opacity-80"
            loading="lazy"
          />
        </button>
      </li>
    );
  }
  if (a.kind === 'video') {
    return (
      <li>
        <video
          src={a.signed_url}
          controls
          className="block max-h-48 max-w-full border border-[var(--hairline)]"
          preload="metadata"
        />
      </li>
    );
  }
  return (
    <li>
      <a
        href={a.signed_url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-2 border border-[var(--hairline)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/65 hover:border-[var(--accent)] hover:text-[var(--accent)]"
      >
        {a.filename ?? labels.attachmentsLabel}
        <span aria-hidden="true">↗</span>
      </a>
    </li>
  );
}
