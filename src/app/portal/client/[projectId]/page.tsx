import Club from '@/app/portal/_shared/Club';
import {Delivery} from '@/app/portal/_shared/Statement';
import StageWorkspace, { loadStageWorkspace } from '@/app/portal/_shared/StageWorkspace';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import PortalHeader from '@/app/portal/_shared/PortalHeader';
import Breadcrumb from '@/app/portal/_shared/Breadcrumb';
import StageStepper from '@/app/portal/_shared/StageStepper';
import StageThread, {
  type StageThreadLabels,
} from '@/app/portal/_shared/StageThread';
import { getPortalLocale, tFactory, type PortalLocale } from '@/lib/portal/i18n';
import { loadProjectThreads } from '@/lib/portal/thread-loader';
import {
  STAGE_ORDER,
  type ProjectStatus,
  type StageKind,
  type StageRow,
} from '@/lib/portal/stages';
import {
  reviewStage,
} from './actions';

interface ClientProjectParams {
  projectId: string;
}

function stageStateLabel(locale: PortalLocale, state: StageRow['state']) {
  switch (state) {
    case 'pending':
      return locale === 'ru' ? 'в работе' : 'in progress';
    case 'in_review':
      return locale === 'ru' ? 'на ревью' : 'in review';
    case 'changes_requested':
      return locale === 'ru' ? 'нужны правки' : 'changes requested';
    case 'client_approved':
      return locale === 'ru' ? 'клиент утвердил' : 'client approved';
    case 'approved':
    default:
      return locale === 'ru' ? 'утверждено' : 'approved';
  }
}

// Client view of a single project. Read-only timeline with the same
// stepper the admin uses so progress is unambiguous on both sides.
// Round comments + uploads hang off the active stage in Wave B2.
export default async function ClientProjectPage({
  params, searchParams,
}: {
  searchParams:Promise<{review?:string}>;
  params: Promise<ClientProjectParams>;
}) {
  const { projectId } = await params;
  const supabase = await createSupabaseServerClient();
  const locale = await getPortalLocale();
  const t = tFactory(locale);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/portal/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('email')
    .eq('id', user.id)
    .maybeSingle();

  const { data: project } = await supabase
    .from('projects')
    .select('id, client_id, title, status, due_date, brief, nda_until')
    .eq('id', projectId)
    .maybeSingle();
  if (!project) notFound();

  const { data: stagesRaw } = await supabase
    .from('stages')
    .select(
      'id, kind, order_index, title, deliverable, admin_summary, state'
    )
    .eq('project_id', project.id)
    .order('order_index', { ascending: true });

  const stages = (stagesRaw ?? []) as StageRow[];
  const projectStatus = project.status as ProjectStatus;
  const currentKind = projectStatus === 'archived' ? null : (projectStatus as StageKind);
  const currentStage = currentKind
    ? stages.find((stage) => stage.kind === currentKind) ?? null
    : null;
  const currentStageIndex = currentKind ? STAGE_ORDER.indexOf(currentKind) : -1;
  const nextStageKind =
    currentStageIndex >= 0 && currentStageIndex < STAGE_ORDER.length - 1
      ? STAGE_ORDER[currentStageIndex + 1]
      : null;
  const nextStage = nextStageKind
    ? stages.find((stage) => stage.kind === nextStageKind) ?? null
    : null;
  const [threadsByStage, workspace] = await Promise.all([
    loadProjectThreads(project.id),loadStageWorkspace(stages.map(stage => stage.id))
  ]);
  const threadLabels: StageThreadLabels = {
    studio: t('thread.studio'),
    client: t('thread.client'),
    round: t('thread.round'),
    included: t('thread.included'),
    billable: t('thread.billable'),
    open: t('thread.open'),
    closed: t('thread.closed'),
    empty: t('thread.empty'),
    closeRound: t('thread.closeRound'),
    composerPlaceholder: t('thread.composer.placeholder'),
    composerAttach: t('thread.composer.attach'),
    composerSend: t('thread.composer.send'),
    composerSending: t('thread.composer.sending'),
    composerHint: t('thread.composer.hint'),
    uploading: t('thread.uploading'),
    uploadFailed: t('thread.uploadFailed'),
    attachmentsLabel: t('thread.attachments'),
    pastedClipboard: t('thread.pastedClipboard'),
  };

  const today = new Date().toISOString().slice(0, 10);
  const isUnderNda =
    project.nda_until != null &&
    (project.nda_until === 'infinity' || project.nda_until > today);

  const ru = locale === 'ru';
  const { review } = await searchParams;
  const archived = projectStatus === 'archived';
  const nextStepTitle = archived ? (ru ? 'Проект завершён' : 'Project complete')
    : currentStage?.state === 'in_review' ? (ru ? 'Проверьте материалы этапа' : 'Review your materials')
    : currentStage?.state === 'client_approved' ? (ru ? 'Этап согласован ✓' : 'Stage approved ✓')
    : currentStage?.state === 'changes_requested' ? (ru ? 'Правки переданы' : 'Changes requested')
    : currentStage?.title ?? project.title;
  const nextStepBody = archived ? (ru ? 'Сохраните финальные файлы до окончания срока доступа.' : 'Save your final files before access expires.')
    : currentStage?.state === 'in_review' ? (ru ? 'Оставьте пояснение и выберите решение. Вопросы можно задать отдельно без раунда правок.' : 'Add a note and choose a decision. Questions do not start a revision round.')
    : currentStage?.state === 'client_approved' ? (ru ? 'Андрей подтвердит завершение этапа. Сейчас от вас ничего не требуется.' : 'Andrey will close the stage. No action needed right now.')
    : (ru ? 'Здесь появится следующая версия. Вопросы и задачи находятся внутри этапа.' : 'The next version will appear here. Find tasks and notes inside the stage.');
  return (
    <>
      <PortalHeader
        label={`${t('role.client')} / ${project.title}`}
        email={profile?.email ?? user.email ?? ''}
        role="client"
      />

      <Breadcrumb
        trail={[
          { label: t('crumb.myProjects'), href: '/portal/client' },
          { label: project.title },
        ]}
      />

      <div className="mb-10">
        <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-[var(--foreground)]/55">
          <span className="text-[var(--accent)]">◆</span> {t('admin.project.label')}
        </p>
        <h1 className="mt-2 font-display text-[clamp(2rem,4.5vw,3rem)] font-medium leading-[1.05] tracking-[-0.03em]">
          {project.title}
        </h1>
        <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--foreground)]/45">
          {t('admin.project.status')}: {project.status}
          {project.due_date ? ` · ${t('admin.project.due')} ${project.due_date}` : ''}
          {isUnderNda ? ' · NDA' : ''}
        </p>
        {project.brief ? (
          <p className="mt-6 max-w-2xl text-[14px] leading-[1.7] text-[var(--foreground)]/65">
            {project.brief}
          </p>
        ) : null}
      </div>

      {(archived||projectStatus==='final')&&<Delivery id={project.id} ru={ru}/>}
      <div id="next" />
      <StageStepper stages={stages} projectStatus={projectStatus} />

      <section className="mb-12 border border-[var(--hairline)] p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/45">
              <span className="text-[var(--accent)]">◆</span>{' '}
              {locale === 'ru' ? 'Что происходит дальше' : 'What happens next'}
            </p>
            <h2 className="mt-2 font-display text-[22px] font-medium tracking-[-0.01em]">
              {nextStepTitle}
            </h2>
            <p className="mt-3 text-[14px] leading-[1.7] text-[var(--foreground)]/65">
              {nextStepBody}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {currentStage ? (
              <span className="border border-[var(--accent)] bg-[var(--accent)]/10 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent)]">
                {stageStateLabel(locale, currentStage.state)}
              </span>
            ) : null}
            {projectStatus === 'archived' ? (
              <span className="border border-[var(--hairline)] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--foreground)]/55">
                {locale === 'ru' ? 'Материалы' : 'Delivery hub'}
              </span>
            ) : nextStage ? (
              <span className="border border-[var(--hairline)] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--foreground)]/55">
                {locale === 'ru'
                  ? `Далее ${nextStage.title}`
                  : `Next ${nextStage.title}`}
              </span>
            ) : null}
          </div>
        </div>

        {review === 'error' || review === 'stale' ? <p role="alert" className="mt-4 text-[var(--accent)]">
          {ru ? 'Ответ не сохранён. Обновите страницу и проверьте состояние этапа.' : 'Decision not saved. Reload and check the stage status.'}
        </p> : null}
        {currentStage && <a className="mt-4 inline-block text-[var(--accent)]" href={`#stage-${currentStage.id}`}>{ru ? 'Перейти к этапу' : 'Open stage'} →</a>}
      </section>

      <section>
        <h2 className="mb-6 font-display text-[22px] font-medium tracking-[-0.01em]">
          {t('stages.title')}
        </h2>
        <ol className="grid gap-4">
          {stages.map((s) => {
            const isCurrent = (s.kind as StageKind) === currentKind;
            const isApproved = s.state === 'approved';
            return (
              <li
                key={s.id} id={`stage-${s.id}`}
                className={`border p-5 ${
                  isCurrent
                    ? 'border-[var(--accent)]'
                    : 'border-[var(--hairline)]'
                } ${!isCurrent && !isApproved ? 'opacity-70' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <p
                    className={`font-mono text-[10px] uppercase tracking-[0.24em] ${
                      isCurrent || isApproved
                        ? 'text-[var(--accent)]'
                        : 'text-[var(--foreground)]/55'
                    }`}
                  >
                    {String(
                      STAGE_ORDER.indexOf(s.kind as StageKind) + 1
                    ).padStart(2, '0')}{' '}
                    · {s.kind}
                  </p>
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--foreground)]/55">
                    {s.state === 'pending'
                      ? t('stageState.pending')
                      : s.state === 'in_review'
                      ? t('stageState.in_review')
                      : s.state === 'changes_requested'
                      ? t('stageState.changes_requested')
                      : s.state === 'client_approved'
                      ? locale === 'ru'
                        ? 'клиент утвердил'
                        : 'client approved'
                      : t('stageState.approved')}
                  </span>
                </div>
                <p className="mt-1 font-display text-[20px] leading-[1.2] tracking-[-0.01em]">
                  {s.title}
                </p>
                {s.deliverable ? (
                  <p className="mt-2 max-w-2xl text-[13px] leading-[1.7] text-[var(--foreground)]/55">
                    {t('stages.youGet')}: {s.deliverable}
                  </p>
                ) : null}
                {s.admin_summary ? (
                  <p className="mt-3 max-w-2xl text-[14px] leading-[1.7] text-[var(--foreground)]/75">
                    {s.admin_summary}
                  </p>
                ) : null}

                {isCurrent && s.state === 'in_review' && <form action={reviewStage} className="my-5 grid gap-3">
                  <input type="hidden" name="project_id" value={project.id} />
                  <input type="hidden" name="stage_id" value={s.id} />
                  <label className="grid gap-2 text-sm">{ru?'Комментарий к решению (необязательно)':'Decision note (optional)'}
                    <textarea name="note" maxLength={3000} rows={3} className="border border-[var(--hairline)] p-3" />
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button name="decision" value="approved" className="min-h-12 bg-[var(--accent)] p-3 text-black">{ru?'Согласовать этап':'Approve stage'}</button>
                    <button name="decision" value="changes_requested" className="min-h-12 border border-[var(--hairline)] p-3">{ru?'Запросить правки':'Request changes'}</button>
                  </div>
                </form>}

                <div className="mt-5 border-t border-[var(--hairline)] pt-5">
                  <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/55">
                    <span className="text-[var(--accent)]">◆</span>{' '}
                    {t('thread.title')}
                  </p>
                  <StageWorkspace data={workspace} stageId={s.id} projectId={project.id}
                    clientId={null} userId={user.id} ru={locale==='ru'} current={isCurrent} />
                  <StageThread archived={projectStatus==='archived'} ru={locale==='ru'}
                    projectId={project.id}
                    clientId={null}
                    stageId={s.id}
                    stageKind={s.kind as StageKind}
                    rounds={threadsByStage[s.id] ?? []}
                    role="client"
                    labels={threadLabels}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      </section>
      <Club clientId={project.client_id} project={project.id} ru={ru}/>
    </>
  );
}
