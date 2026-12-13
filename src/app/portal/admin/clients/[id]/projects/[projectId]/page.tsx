import Statement from '@/app/portal/_shared/Statement';
import StageWorkspace, { loadStageWorkspace } from '@/app/portal/_shared/StageWorkspace';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import PortalHeader from '@/app/portal/_shared/PortalHeader';
import Breadcrumb from '@/app/portal/_shared/Breadcrumb';
import StageStepper from '@/app/portal/_shared/StageStepper';
import StageThread, {
  type StageThreadLabels,
} from '@/app/portal/_shared/StageThread';
import { getPortalLocale, tFactory, type PortalLocale } from '@/lib/portal/i18n';
import {
  loadProjectActivity,
  type PortalInboxItem,
} from '@/lib/portal/inbox';
import { loadProjectThreads } from '@/lib/portal/thread-loader';
import {
  STAGE_ORDER,
  type ProjectStatus,
  type StageKind,
  type StageRow,
} from '@/lib/portal/stages';
import {
  advanceStageAction,
  confirmAndAdvanceAction,
  navigateStageAction,
  resetProjectAction,
  setStageStateAction,
  togglePublishAction,
  updateProjectMetaAction,
  updateProjectNdaAction,
  updateStageSummaryAction,
} from './actions';

interface ProjectDetailParams {
  id: string;
  projectId: string;
}

// Whitelist of supported currencies in the meta form. Stored as plain
// text in the DB (`currency` column) so adding new options is just an
// edit here.
const CURRENCY_OPTIONS = ['USD', 'EUR', 'RUB', 'USDT', 'BTC', 'ETH'] as const;

function payloadString(payload: Record<string, unknown>, key: string) {
  const value = payload[key];
  return typeof value === 'string' ? value : null;
}

function stageLabel(item: PortalInboxItem) {
  return (
    payloadString(item.payload, 'stage_kind') ??
    payloadString(item.payload, 'to_stage') ??
    payloadString(item.payload, 'from_stage')
  );
}

function formatActivityDate(locale: PortalLocale, value: string) {
  return new Intl.DateTimeFormat(locale === 'ru' ? 'ru-RU' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function activityActorLabel(item: PortalInboxItem, locale: PortalLocale) {
  if (item.actorRole === 'admin') return locale === 'ru' ? 'Студия' : 'Studio';
  if (item.actorName) return item.actorName;
  if (item.actorEmail) return item.actorEmail;
  return locale === 'ru' ? 'Участник' : 'Member';
}

function isActionRequired(item: PortalInboxItem) {
  const decision = payloadString(item.payload, 'decision');
  if (item.type === 'approval_requested') return true;
  if (item.type === 'approval_decided' && decision === 'changes_requested') {
    return true;
  }
  if (
    (item.type === 'comment_added' || item.type === 'file_uploaded') &&
    item.actorRole === 'client'
  ) {
    return true;
  }
  return false;
}

function isPendingApproval(item: PortalInboxItem) {
  const decision = payloadString(item.payload, 'decision');
  return (
    item.type === 'approval_requested' ||
    (item.type === 'approval_decided' && decision === 'approved')
  );
}

function activityTitle(item: PortalInboxItem, locale: PortalLocale) {
  const stage = stageLabel(item);
  const decision = payloadString(item.payload, 'decision');

  switch (item.type) {
    case 'approval_requested':
      return locale === 'ru'
        ? `Этап ${stage ?? 'текущий'} отправлен на ревью`
        : `${stage ?? 'Current stage'} sent for review`;
    case 'approval_decided':
      if (decision === 'changes_requested') {
        return locale === 'ru'
          ? `Клиент запросил правки по ${stage ?? 'этапу'}`
          : `Client requested changes on ${stage ?? 'the stage'}`;
      }
      return locale === 'ru'
        ? `Клиент утвердил ${stage ?? 'этап'}`
        : `Client approved ${stage ?? 'the stage'}`;
    case 'comment_added':
      return item.actorRole === 'client'
        ? locale === 'ru'
          ? 'Новый комментарий от клиента'
          : 'New client comment'
        : locale === 'ru'
          ? 'Новый комментарий от студии'
          : 'New studio comment';
    case 'file_uploaded':
      return item.actorRole === 'client'
        ? locale === 'ru'
          ? 'Клиент загрузил файл'
          : 'Client uploaded a file'
        : locale === 'ru'
          ? 'Студия загрузила файл'
          : 'Studio uploaded a file';
    case 'project_created':
      return locale === 'ru' ? 'Создан новый проект' : 'New project created';
    case 'stage_changed':
      return locale === 'ru'
        ? `Этап переведён в ${payloadString(item.payload, 'to_stage') ?? 'новый статус'}`
        : `Stage moved to ${payloadString(item.payload, 'to_stage') ?? 'a new status'}`;
    case 'nda_signed':
      return locale === 'ru' ? 'Подписан NDA' : 'NDA signed';
    default:
      return locale === 'ru' ? 'Новое событие в портале' : 'New portal activity';
  }
}

function activityHint(item: PortalInboxItem, locale: PortalLocale) {
  const actor = activityActorLabel(item, locale);
  const filename = payloadString(item.payload, 'filename');

  switch (item.type) {
    case 'approval_requested':
      return locale === 'ru'
        ? `${actor} отправил результат на ревью. Можно проверить этап и двигать проект дальше.`
        : `${actor} sent the deliverable for review. You can check the stage and move the project forward.`;
    case 'approval_decided':
      return payloadString(item.payload, 'decision') === 'changes_requested'
        ? locale === 'ru'
          ? `${actor} оставил запрос на правки по текущему этапу.`
          : `${actor} requested changes on the current stage.`
        : locale === 'ru'
          ? `${actor} утвердил текущий этап.`
          : `${actor} approved the current stage.`;
    case 'comment_added':
      return locale === 'ru'
        ? `${actor} оставил комментарий в обсуждении этапа.`
        : `${actor} left a new comment in the stage discussion.`;
    case 'file_uploaded':
      return locale === 'ru'
        ? `${actor} загрузил ${filename ?? 'новый файл'} в этап.`
        : `${actor} uploaded ${filename ?? 'a new file'} to this stage.`;
    case 'project_created':
      return locale === 'ru'
        ? 'Проект создан и готов к дальнейшей настройке.'
        : 'The project was created and is ready for the next setup steps.';
    case 'stage_changed':
      return locale === 'ru'
        ? `${actor} перевёл проект в другой статус.`
        : `${actor} moved the project to a new status.`;
    case 'nda_signed':
      return locale === 'ru'
        ? 'Состояние NDA было обновлено для проекта.'
        : 'The NDA state for this project was updated.';
    default:
      return locale === 'ru'
        ? `${actor} обновил активность проекта.`
        : `${actor} updated project activity.`;
  }
}

function stageStateLabel(locale: PortalLocale, state: StageRow['state']) {
  switch (state) {
    case 'pending':
      return locale === 'ru' ? 'студия в работе' : 'studio in progress';
    case 'in_review':
      return locale === 'ru' ? 'ждёт клиента' : 'waiting on client';
    case 'changes_requested':
      return locale === 'ru' ? 'нужны правки' : 'changes requested';
    case 'client_approved':
      return locale === 'ru' ? 'клиент утвердил' : 'client approved';
    case 'approved':
      return locale === 'ru' ? 'утверждено' : 'approved';
  }
}

function projectHealthCard(args: {
  label: string;
  value: string | number;
  caption: string;
  href?: string;
  tone?: 'default' | 'accent';
}) {
  const { label, value, caption, href, tone = 'default' } = args;
  const className = `border p-4 transition-colors ${
    tone === 'accent'
      ? 'border-[var(--accent)] bg-[var(--accent)]/8'
      : 'border-[var(--hairline)]'
  } ${href ? 'hover:border-[var(--accent)] hover:text-[var(--accent)]' : ''}`;

  const content = (
    <>
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/45">
        {label}
      </p>
      <p className="mt-2 font-display text-[28px] leading-none tracking-[-0.03em]">
        {value}
      </p>
      <p className="mt-3 text-[12px] leading-[1.6] text-[var(--foreground)]/55">
        {caption}
      </p>
    </>
  );

  return href ? (
    <Link href={href} className={className}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

export default async function AdminProjectDetailPage({
  params, searchParams,
}: {
  searchParams: Promise<{statement?:string;transition?:string}>;
  params: Promise<ProjectDetailParams>;
}) {
  const { id, projectId } = await params;
  const supabase = await createSupabaseServerClient();
  const locale = await getPortalLocale();
  const t = tFactory(locale);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/portal/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, email')
    .eq('id', user.id)
    .maybeSingle();
  if (profile?.role !== 'admin') redirect('/portal');

  const { data: project } = await supabase
    .from('projects')
    .select(
      'id, client_id, title, brief, budget_cents, currency, due_date, status, nda_until, is_public_portfolio'
    )
    .eq('id', projectId)
    .eq('client_id', id)
    .maybeSingle();
  if (!project) notFound();

  const { data: client } = await supabase
    .from('clients')
    .select('id, name')
    .eq('id', id)
    .maybeSingle();

  const { data: stagesRaw } = await supabase
    .from('stages')
    .select(
      'id, kind, order_index, title, deliverable, admin_summary, state, approved_at'
    )
    .eq('project_id', project.id)
    .order('order_index', { ascending: true });

  const stages = (stagesRaw ?? []) as StageRow[];
  const projectStatus = project.status as ProjectStatus;
  const [threadsByStage, workspace] = await Promise.all([
    loadProjectThreads(project.id),loadStageWorkspace(stages.map(stage => stage.id))
  ]);
  const activity = await loadProjectActivity({
    supabase,
    projectId: project.id,
    limit: 8,
  });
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

  const ndaMode: 'none' | 'until' | 'perpetual' =
    project.nda_until == null
      ? 'none'
      : project.nda_until === 'infinity'
        ? 'perpetual'
        : 'until';

  const today = new Date().toISOString().slice(0, 10);
  const isUnderNda =
    project.nda_until != null &&
    (project.nda_until === 'infinity' || project.nda_until > today);
  const isOverdue =
    project.status !== 'archived' &&
    project.due_date != null &&
    project.due_date < today;

  const budgetValue =
    typeof project.budget_cents === 'number'
      ? (project.budget_cents / 100).toFixed(2)
      : '';

  const dueDateDefault = project.due_date ?? today;
  const ndaDateDefault = ndaMode === 'until' ? project.nda_until ?? today : today;
  const selectedCurrency = (project.currency ?? 'USD').toUpperCase();
  const knownCurrency = CURRENCY_OPTIONS.includes(
    selectedCurrency as (typeof CURRENCY_OPTIONS)[number]
  )
    ? selectedCurrency
    : 'USD';
  const projectInboxBase = `/portal/admin/inbox?clientId=${id}&projectId=${project.id}`;
  const projectNeedsAttention = activity.items.filter(isActionRequired).length;
  const projectUnread = activity.items.filter((item) => item.readAt == null).length;
  const projectApprovals = activity.items.filter(isPendingApproval).length;
  const latestActivity = activity.items[0] ?? null;

  const currentStage =
    projectStatus === 'archived'
      ? null
      : stages.find((stage) => stage.kind === (projectStatus as StageKind)) ?? null;
  const currentStageIndex = currentStage
    ? STAGE_ORDER.indexOf(currentStage.kind as StageKind)
    : -1;
  const previousStage =
    currentStageIndex > 0
      ? stages.find((stage) => stage.kind === STAGE_ORDER[currentStageIndex - 1]) ?? null
      : null;
  const nextStage =
    currentStageIndex >= 0 && currentStageIndex < STAGE_ORDER.length - 1
      ? stages.find((stage) => stage.kind === STAGE_ORDER[currentStageIndex + 1]) ?? null
      : null;

  const stagePanelTitle = !currentStage
    ? locale === 'ru'
      ? 'Проект завершён'
      : 'Project wrapped'
    : currentStage.state === 'pending'
      ? locale === 'ru'
        ? `Сейчас студия готовит этап ${currentStage.title}`
        : `Studio is preparing ${currentStage.title}`
      : currentStage.state === 'in_review'
        ? locale === 'ru'
          ? `${currentStage.title} отправлен клиенту на ревью`
          : `${currentStage.title} is out for client review`
        : currentStage.state === 'changes_requested'
          ? locale === 'ru'
            ? `По ${currentStage.title} пришли правки`
            : `${currentStage.title} needs revision work`
          : currentStage.state === 'client_approved'
            ? locale === 'ru'
              ? `Клиент утвердил ${currentStage.title}`
              : `Client approved ${currentStage.title}`
            : locale === 'ru'
              ? `${currentStage.title} готов к переходу дальше`
              : `${currentStage.title} is ready to move forward`;

  const stagePanelHint = !currentStage
    ? locale === 'ru'
      ? 'Проект уже закрыт. Можно вернуться на предыдущий этап только если нужно переоткрыть работу.'
      : 'The project is already wrapped. You only need to step back if work must be reopened.'
    : currentStage.state === 'pending'
      ? locale === 'ru'
        ? 'Проверьте материалы и отправьте этап клиенту на согласование.'
        : 'Once the current deliverable is ready, send the stage to the client for review in one step. You can also jump backward or forward in the pipeline if needed.'
      : currentStage.state === 'in_review'
        ? locale === 'ru'
          ? 'Клиент проверяет материалы. Если нужно что-то изменить, верните этап в работу.'
          : 'The ball is with the client right now. From here the admin can quickly pull the stage back into production or mark that revision work started.'
        : currentStage.state === 'changes_requested'
          ? locale === 'ru'
            ? 'Внесите правки и отправьте обновлённую версию на согласование.'
            : 'The client already left feedback. Once the team starts iterating again, move the stage back into studio work or resend it for review right away.'
          : currentStage.state === 'client_approved'
            ? locale === 'ru'
              ? 'Проверьте оплату и подтвердите переход дальше.'
              : `All that remains is confirming the handoff and moving the project into ${nextStage?.title ?? 'the next stage'}.`
            : locale === 'ru'
              ? 'Этап закрыт. Можно перейти дальше.'
              : 'The current stage is already marked approved. You can move the project forward immediately.';

  const deliveryCardValue = project.due_date
    ? isOverdue
      ? locale === 'ru'
        ? 'Просрочен'
        : 'Overdue'
      : project.due_date
    : locale === 'ru'
      ? 'Не задан'
      : 'Not set';
  const deliveryCardCaption = isOverdue
    ? locale === 'ru'
      ? 'Срок уже прошёл — полезно быстро проверить action panel и активность ниже.'
      : 'The due date is already in the past — a quick check of the action panel and feed below is recommended.'
    : currentStage
      ? `${currentStage.title} · ${stageStateLabel(locale, currentStage.state)}`
      : locale === 'ru'
        ? 'Проект уже закрыт и остаётся как delivery hub.'
        : 'The project is already wrapped and now acts as the delivery hub.';

  const latestSignalCaption = latestActivity
    ? `${activityTitle(latestActivity, locale)} · ${formatActivityDate(
        locale,
        latestActivity.createdAt
      )}`
    : locale === 'ru'
      ? 'Как только появится новый комментарий, файл или review-сигнал, он покажется здесь.'
      : 'As soon as a new comment, file, or review signal arrives, it will surface here.';

  return (
    <>
      <PortalHeader
        label={`${t('role.admin')} / ${t('admin.project.label')} / ${project.title}`}
        email={profile.email ?? user.email ?? ''}
        role="admin"
      />

      <Breadcrumb
        trail={[
          { label: t('crumb.clients'), href: '/portal/admin' },
          {
            label: client?.name ?? t('crumb.client'),
            href: `/portal/admin/clients/${id}`,
          },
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
          {isUnderNda
            ? project.nda_until === 'infinity'
              ? ` · ${t('admin.project.ndaPerpetual')}`
              : ` · ${t('admin.project.ndaUntil')} ${project.nda_until}`
            : ` · ${t('admin.project.ndaNone')}`}
          {project.is_public_portfolio ? ` · ${t('admin.project.published')}` : ''}
        </p>
      </div>

      <StageStepper stages={stages} projectStatus={projectStatus} />
      {(await searchParams).transition==='stale'&&<p role="alert" className="text-[var(--accent)]">{locale==='ru'?'Этап не изменён. Проверьте текущее состояние.':'Stage not changed. Check its current status.'}</p>}
      <Statement id={project.id} ru={locale==='ru'} stages={stages} threads={threadsByStage} currency={selectedCurrency}
        canShare={projectStatus==='final'||projectStatus==='archived'} result={(await searchParams).statement} />

      <section className="mb-12">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-[22px] font-medium tracking-[-0.01em]">
              {locale === 'ru' ? 'Project health snapshot' : 'Project health snapshot'}
            </h2>
            <p className="mt-2 max-w-3xl text-[13px] leading-[1.7] text-[var(--foreground)]/55">
              {locale === 'ru'
                ? 'Откройте карточку, чтобы посмотреть события проекта.'
                : 'A quick operational slice before touching stage actions: where focus is needed right now, what is still unread, and whether the timeline is drifting.'}
            </p>
          </div>
          <Link
            href={projectInboxBase}
            className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--foreground)]/45 hover:text-[var(--accent)]"
          >
            {locale === 'ru' ? 'Открыть project inbox →' : 'Open project inbox →'}
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {projectHealthCard({
            label: locale === 'ru' ? 'Требует внимания' : 'Needs attention',
            value: projectNeedsAttention,
            href: `${projectInboxBase}&filter=attention`,
            tone: projectNeedsAttention > 0 ? 'accent' : 'default',
            caption:
              locale === 'ru'
                ? 'Вопросы, правки и решения клиента.'
                : 'Client comments, revision signals, and review events where the studio needs to act.',
          })}
          {projectHealthCard({
            label: locale === 'ru' ? 'Непрочитано' : 'Unread',
            value: projectUnread,
            href: `${projectInboxBase}&filter=unread`,
            caption:
              locale === 'ru'
                ? 'Быстрый вход во всё, что ещё не просмотрено по этому проекту.'
                : 'A fast entry into everything that still has not been triaged for this project.',
          })}
          {projectHealthCard({
            label: locale === 'ru' ? 'Подтверждения' : 'Approvals',
            value: projectApprovals,
            href: `${projectInboxBase}&filter=approvals`,
            caption:
              locale === 'ru'
                ? 'Согласования и ответы клиента.'
                : 'Useful when you want a quick pass over review-stage work and client sign-off signals.',
          })}
          {projectHealthCard({
            label: locale === 'ru' ? 'Delivery target' : 'Delivery target',
            value: deliveryCardValue,
            tone: isOverdue ? 'accent' : 'default',
            caption: deliveryCardCaption,
          })}
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="border border-[var(--hairline)] p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/45">
              {locale === 'ru' ? 'Последний сигнал' : 'Latest signal'}
            </p>
            <p className="mt-2 text-[13px] leading-[1.7] text-[var(--foreground)]/62">
              {latestSignalCaption}
            </p>
          </div>
          <div className="border border-[var(--hairline)] p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/45">
              {locale === 'ru' ? 'Текущий этап' : 'Current stage'}
            </p>
            <p className="mt-2 font-display text-[20px] leading-[1.2] tracking-[-0.01em]">
              {currentStage ? currentStage.title : locale === 'ru' ? 'Проект закрыт' : 'Project wrapped'}
            </p>
            <p className="mt-2 text-[12px] leading-[1.6] text-[var(--foreground)]/55">
              {currentStage
                ? stageStateLabel(locale, currentStage.state)
                : locale === 'ru'
                  ? 'Этапы уже завершены, проект остался как delivery hub.'
                  : 'All stages are complete and the project now acts as a delivery hub.'}
            </p>
          </div>
        </div>
      </section>

      <section className="mb-12 border border-[var(--hairline)] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex max-w-3xl flex-col gap-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/45">
              <span className="text-[var(--accent)]">◆</span>{' '}
              {locale === 'ru' ? 'Stage action panel' : 'Stage action panel'}
            </p>
            <h2 className="font-display text-[22px] font-medium tracking-[-0.01em]">
              {stagePanelTitle}
            </h2>
            <p className="text-[13px] leading-[1.7] text-[var(--foreground)]/55">
              {stagePanelHint}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {currentStage ? (
              <span className="border border-[var(--accent)] bg-[var(--accent)]/10 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent)]">
                {stageStateLabel(locale, currentStage.state)}
              </span>
            ) : null}
            {nextStage ? (
              <span className="border border-[var(--hairline)] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--foreground)]/55">
                {locale === 'ru'
                  ? `Далее ${nextStage.title}`
                  : `Next ${nextStage.title}`}
              </span>
            ) : null}
          </div>
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {currentStage?.state === 'pending' ? (
            <form action={setStageStateAction}>
              <input type="hidden" name="client_id" value={id} />
              <input type="hidden" name="project_id" value={project.id} />
              <input type="hidden" name="stage_id" value={currentStage.id} />
              <input type="hidden" name="state" value="in_review" />
              <button
                type="submit"
                className="flex h-full w-full flex-col items-start gap-2 border border-[var(--accent)] bg-[var(--accent)] px-4 py-4 text-left text-[var(--background)]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
                  {locale === 'ru' ? 'Отправить на review' : 'Send for review'}
                </span>
                <span className="text-[12px] leading-[1.6] text-[var(--background)]/85">
                  {locale === 'ru'
                    ? 'Клиент сразу увидит, что deliverable готов к просмотру и approval.'
                    : 'The client immediately sees that the deliverable is ready for review and approval.'}
                </span>
              </button>
            </form>
          ) : null}

          {currentStage?.state === 'in_review' ? (
            <form action={setStageStateAction}>
              <input type="hidden" name="client_id" value={id} />
              <input type="hidden" name="project_id" value={project.id} />
              <input type="hidden" name="stage_id" value={currentStage.id} />
              <input type="hidden" name="state" value="pending" />
              <button
                type="submit"
                className="flex h-full w-full flex-col items-start gap-2 border border-[var(--hairline)] px-4 py-4 text-left transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
                  {locale === 'ru' ? 'Вернуть в studio work' : 'Return to studio work'}
                </span>
                <span className="text-[12px] leading-[1.6] text-[var(--foreground)]/55">
                  {locale === 'ru'
                    ? 'Вернуть этап в работу до ответа клиента.'
                    : 'Useful if review went out too early or the team needs to tighten the deliverable first.'}
                </span>
              </button>
            </form>
          ) : null}

          {currentStage?.state === 'in_review' ? (
            <form action={setStageStateAction}>
              <input type="hidden" name="client_id" value={id} />
              <input type="hidden" name="project_id" value={project.id} />
              <input type="hidden" name="stage_id" value={currentStage.id} />
              <input type="hidden" name="state" value="changes_requested" />
              <button
                type="submit"
                className="flex h-full w-full flex-col items-start gap-2 border border-[var(--hairline)] px-4 py-4 text-left transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
                  {locale === 'ru' ? 'Зафиксировать правки' : 'Mark changes requested'}
                </span>
                <span className="text-[12px] leading-[1.6] text-[var(--foreground)]/55">
                  {locale === 'ru'
                    ? 'Зафиксировать правки, полученные вне портала.'
                    : 'If feedback already arrived outside the portal, move the stage straight into revisions.'}
                </span>
              </button>
            </form>
          ) : null}

          {currentStage?.state === 'changes_requested' ? (
            <form action={setStageStateAction}>
              <input type="hidden" name="client_id" value={id} />
              <input type="hidden" name="project_id" value={project.id} />
              <input type="hidden" name="stage_id" value={currentStage.id} />
              <input type="hidden" name="state" value="pending" />
              <button
                type="submit"
                className="flex h-full w-full flex-col items-start gap-2 border border-[var(--accent)] bg-[var(--accent)] px-4 py-4 text-left text-[var(--background)]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
                  {locale === 'ru' ? 'Вернуть в работу' : 'Resume studio work'}
                </span>
                <span className="text-[12px] leading-[1.6] text-[var(--background)]/85">
                  {locale === 'ru'
                    ? 'Начать работу над правками клиента.'
                    : 'This is the default move after client feedback — the team takes the stage back into production.'}
                </span>
              </button>
            </form>
          ) : null}

          {currentStage?.state === 'changes_requested' ? (
            <form action={setStageStateAction}>
              <input type="hidden" name="client_id" value={id} />
              <input type="hidden" name="project_id" value={project.id} />
              <input type="hidden" name="stage_id" value={currentStage.id} />
              <input type="hidden" name="state" value="in_review" />
              <button
                type="submit"
                className="flex h-full w-full flex-col items-start gap-2 border border-[var(--hairline)] px-4 py-4 text-left transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
                  {locale === 'ru' ? 'Снова отправить на review' : 'Resend for review'}
                </span>
                <span className="text-[12px] leading-[1.6] text-[var(--foreground)]/55">
                  {locale === 'ru'
                    ? 'Когда правки уже внесены, можно одним кликом вернуть этап клиенту.'
                    : 'Once revisions are in, one click sends the stage back to the client.'}
                </span>
              </button>
            </form>
          ) : null}

          {currentStage?.state === 'client_approved' ? (
            <form action={confirmAndAdvanceAction}>
              <input type="hidden" name="expected" value={projectStatus}/>
              <input type="hidden" name="client_id" value={id} />
              <input type="hidden" name="project_id" value={project.id} />
              <button
                type="submit"
                className="flex h-full w-full flex-col items-start gap-2 border border-[var(--accent)] bg-[var(--accent)] px-4 py-4 text-left text-[var(--background)]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
                  {nextStage
                    ? locale === 'ru'
                      ? `Подтвердить и в ${nextStage.title}`
                      : `Confirm and move to ${nextStage.title}`
                    : locale === 'ru'
                      ? 'Подтвердить и завершить проект'
                      : 'Confirm and wrap project'}
                </span>
                <span className="text-[12px] leading-[1.6] text-[var(--background)]/85">
                  {locale === 'ru'
                    ? 'Закрыть согласованный этап и перейти к следующему.'
                    : 'The fastest move after client approval: lock the handoff and move the project forward.'}
                </span>
              </button>
            </form>
          ) : null}

          {currentStage?.state === 'client_approved' ? (
            <form action={setStageStateAction}>
              <input type="hidden" name="client_id" value={id} />
              <input type="hidden" name="project_id" value={project.id} />
              <input type="hidden" name="stage_id" value={currentStage.id} />
              <input type="hidden" name="state" value="pending" />
              <button
                type="submit"
                className="flex h-full w-full flex-col items-start gap-2 border border-[var(--hairline)] px-4 py-4 text-left transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
                  {locale === 'ru' ? 'Переоткрыть в работу' : 'Reopen in studio'}
                </span>
                <span className="text-[12px] leading-[1.6] text-[var(--foreground)]/55">
                  {locale === 'ru'
                    ? 'Вернуть этап в работу после согласования.'
                    : 'If new context appears after approval, the stage can be handed back to the team immediately.'}
                </span>
              </button>
            </form>
          ) : null}

          {currentStage?.state === 'approved' ? (
            <form action={advanceStageAction}>
              <input type="hidden" name="expected" value={projectStatus}/>
              <input type="hidden" name="client_id" value={id} />
              <input type="hidden" name="project_id" value={project.id} />
              <button
                type="submit"
                className="flex h-full w-full flex-col items-start gap-2 border border-[var(--accent)] bg-[var(--accent)] px-4 py-4 text-left text-[var(--background)]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
                  {nextStage
                    ? locale === 'ru'
                      ? `Перевести в ${nextStage.title}`
                      : `Move into ${nextStage.title}`
                    : locale === 'ru'
                      ? 'Завершить проект'
                      : 'Wrap project'}
                </span>
                <span className="text-[12px] leading-[1.6] text-[var(--background)]/85">
                  {locale === 'ru'
                    ? 'Текущий этап уже approved — осталось только двинуть сам проект по pipeline.'
                    : 'The current stage is already approved — all that remains is moving the project itself along the pipeline.'}
                </span>
              </button>
            </form>
          ) : null}

          {previousStage ? (
            <form action={navigateStageAction}>
              <input type="hidden" name="client_id" value={id} />
              <input type="hidden" name="project_id" value={project.id} />
              <input type="hidden" name="target_kind" value={previousStage.kind} />
              <button
                type="submit"
                className="flex h-full w-full flex-col items-start gap-2 border border-[var(--hairline)] px-4 py-4 text-left transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
                  {locale === 'ru'
                    ? `Вернуться к ${previousStage.title}`
                    : `Step back to ${previousStage.title}`}
                </span>
                <span className="text-[12px] leading-[1.6] text-[var(--foreground)]/55">
                  {locale === 'ru'
                    ? 'Быстрый rollback без поиска нужного этапа вручную.'
                    : 'A quick rollback without manually hunting for the right stage.'}
                </span>
              </button>
            </form>
          ) : null}

          {nextStage && currentStage?.state !== 'client_approved' && currentStage?.state !== 'approved' ? (
            <form action={navigateStageAction}>
              <input type="hidden" name="client_id" value={id} />
              <input type="hidden" name="project_id" value={project.id} />
              <input type="hidden" name="target_kind" value={nextStage.kind} />
              <button
                type="submit"
                className="flex h-full w-full flex-col items-start gap-2 border border-[var(--hairline)] px-4 py-4 text-left transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
                  {locale === 'ru'
                    ? `Прыгнуть к ${nextStage.title}`
                    : `Jump to ${nextStage.title}`}
                </span>
                <span className="text-[12px] leading-[1.6] text-[var(--foreground)]/55">
                  {locale === 'ru'
                    ? 'На случай, если этап уже фактически закрыт вне обычного потока и нужно просто синхронизировать статус.'
                    : 'Useful when the work is effectively done outside the normal flow and the status just needs to catch up.'}
                </span>
              </button>
            </form>
          ) : null}

          <details className="border border-[var(--hairline)] p-4">
          <summary className="cursor-pointer text-sm">{t('progress.reset')}</summary>
          <form className="mt-3" action={resetProjectAction}>
            <label className="mb-3 flex gap-2 text-sm"><input type="checkbox" required name="confirmed"/>{locale==='ru'?'Сбросить статусы всех этапов':'Reset all stage statuses'}</label>
            <input type="hidden" name="client_id" value={id} />
            <input type="hidden" name="project_id" value={project.id} />
            <button
              type="submit"
              className="flex h-full w-full flex-col items-start gap-2 border border-[var(--hairline)] px-4 py-4 text-left transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
                {t('progress.reset')}
              </span>
              <span className="text-[12px] leading-[1.6] text-[var(--foreground)]/55">
                {locale === 'ru'
                  ? 'Все статусы этапов будут сброшены. Переписка сохранится.'
                  : 'Full project reset back to Discovery if the whole workflow has to be reopened.'}
              </span>
            </button>
          </form></details>
        </div>
      </section>

      <section className="mb-12">
        <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-2">
            <h2 className="font-display text-[22px] font-medium tracking-[-0.01em]">
              {locale === 'ru' ? 'Активность проекта' : 'Project activity'}
            </h2>
            <p className="max-w-2xl text-[13px] leading-[1.7] text-[var(--foreground)]/55">
              {locale === 'ru'
                ? 'Последние события по этому проекту: ревью, комментарии, загрузки файлов и смена статусов.'
                : 'Latest events for this project: reviews, comments, file uploads and status changes.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={projectInboxBase}
              className="border border-[var(--hairline)] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--foreground)]/65 transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {locale === 'ru' ? 'Все' : 'All'}
            </Link>
            <Link
              href={`${projectInboxBase}&filter=attention`}
              className="border border-[var(--accent)] bg-[var(--accent)]/10 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent)] transition-colors hover:bg-[var(--accent)]/16"
            >
              {locale === 'ru'
                ? `Внимание ${projectNeedsAttention}`
                : `Attention ${projectNeedsAttention}`}
            </Link>
            <Link
              href={`${projectInboxBase}&filter=unread`}
              className="border border-[var(--hairline)] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--foreground)]/65 transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {locale === 'ru'
                ? `Unread ${projectUnread}`
                : `Unread ${projectUnread}`}
            </Link>
            <Link
              href={`${projectInboxBase}&filter=approvals`}
              className="border border-[var(--hairline)] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--foreground)]/65 transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {locale === 'ru'
                ? `Approval ${projectApprovals}`
                : `Approval ${projectApprovals}`}
            </Link>
          </div>
        </div>

        {activity.status === 'not_ready' ? (
          <div className="border border-[var(--accent)] bg-[var(--accent)]/10 p-4 text-[13px] leading-[1.7] text-[var(--foreground)]/75">
            {locale === 'ru'
              ? 'Лента активности появится после применения migration 0008_portal_events.sql.'
              : 'This activity feed will appear once migration 0008_portal_events.sql is applied.'}
          </div>
        ) : activity.status === 'error' ? (
          <div className="border border-red-500/40 bg-red-500/10 p-4 text-[13px] leading-[1.7] text-red-200">
            {locale === 'ru'
              ? 'Не удалось загрузить активность проекта.'
              : 'The project activity feed could not be loaded.'}
          </div>
        ) : activity.items.length === 0 ? (
          <div className="border border-[var(--hairline)] p-5 text-[14px] leading-[1.7] text-[var(--foreground)]/55">
            {locale === 'ru'
              ? 'По этому проекту пока нет событий. Как только начнутся комментарии, ревью или загрузки, они появятся здесь.'
              : 'There is no project activity yet. As soon as reviews, comments or uploads start, they will appear here.'}
          </div>
        ) : (
          <ul className="border-t border-[var(--hairline)]">
            {activity.items.map((item) => (
              <li
                key={item.id}
                className={`grid gap-4 border-b border-[var(--hairline)] py-4 lg:grid-cols-[1fr_auto] lg:items-start ${
                  item.readAt == null ? 'bg-[var(--accent)]/5' : ''
                }`}
              >
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {isActionRequired(item) ? (
                      <span className="border border-[var(--accent)] bg-[var(--accent)]/10 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent)]">
                        {locale === 'ru' ? 'Нужно действие' : 'Action required'}
                      </span>
                    ) : null}
                    {item.readAt == null ? (
                      <span className="border border-[var(--foreground)]/15 bg-[var(--background)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--foreground)]/60">
                        {locale === 'ru' ? 'Непрочитано' : 'Unread'}
                      </span>
                    ) : null}
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--foreground)]/40">
                      {formatActivityDate(locale, item.createdAt)}
                    </span>
                  </div>
                  <p className="font-display text-[20px] leading-[1.15] tracking-[-0.02em]">
                    {activityTitle(item, locale)}
                  </p>
                  <p className="max-w-3xl text-[13px] leading-[1.7] text-[var(--foreground)]/60">
                    {activityHint(item, locale)}
                  </p>
                </div>
                <div className="flex flex-col items-start gap-2 lg:items-end">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--foreground)]/40">
                    {activityActorLabel(item, locale)}
                  </p>
                  <Link
                    href={
                      isPendingApproval(item)
                        ? `${projectInboxBase}&filter=approvals`
                        : isActionRequired(item)
                          ? `${projectInboxBase}&filter=attention`
                          : item.readAt == null
                            ? `${projectInboxBase}&filter=unread`
                            : projectInboxBase
                    }
                    className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--foreground)]/55 hover:text-[var(--accent)]"
                  >
                    {locale === 'ru' ? 'Открыть в inbox →' : 'Open in inbox →'}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mb-12 grid gap-8 lg:grid-cols-2">
        <form
          action={updateProjectMetaAction}
          className="flex flex-col gap-4 border border-[var(--hairline)] p-6"
        >
          <input type="hidden" name="client_id" value={id} />
          <input type="hidden" name="project_id" value={project.id} />
          <h2 className="font-display text-[18px] font-medium tracking-[-0.01em]">
            {t('meta.title')}
          </h2>

          <label className="flex flex-col gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/55">
              {t('meta.brief')}
            </span>
            <textarea
              name="brief"
              defaultValue={project.brief ?? ''}
              rows={4}
              className="border border-[var(--hairline)] bg-transparent px-3 py-2 text-[13px] leading-[1.6] outline-none focus:border-[var(--accent)]"
              placeholder={t('meta.briefPlaceholder')}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
            <label className="flex flex-col gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/55">
                {t('meta.budget')}
              </span>
              <input
                name="budget"
                inputMode="decimal"
                defaultValue={budgetValue}
                className="border border-[var(--hairline)] bg-transparent px-3 py-2 text-[13px] outline-none focus:border-[var(--accent)]"
                placeholder="0.00"
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/55">
                {t('meta.currency')}
              </span>
              <select
                name="currency"
                defaultValue={knownCurrency}
                className="border border-[var(--hairline)] bg-transparent px-3 py-2 text-[13px] outline-none focus:border-[var(--accent)]"
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c} value={c} className="bg-[var(--background)]">
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/55">
              {t('meta.dueDate')}
            </span>
            <input
              type="date"
              name="due_date"
              defaultValue={dueDateDefault}
              min="2020-01-01"
              max="2100-12-31"
              className="w-fit border border-[var(--hairline)] bg-transparent px-3 py-2 text-[13px] outline-none focus:border-[var(--accent)]"
            />
          </label>

          <button
            type="submit"
            className="mt-2 self-start border border-[var(--accent)] bg-[var(--accent)] px-5 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--background)]"
          >
            {t('meta.save')}
          </button>
        </form>

        <div className="flex flex-col gap-6">
          <form
            action={updateProjectNdaAction}
            className="flex flex-col gap-4 border border-[var(--hairline)] p-6"
          >
            <input type="hidden" name="client_id" value={id} />
            <input type="hidden" name="project_id" value={project.id} />
            <h2 className="font-display text-[18px] font-medium tracking-[-0.01em]">
              {t('nda.title')}
            </h2>
            <div className="flex flex-col gap-3 text-[13px]">
              {(
                [
                  ['none', t('nda.none')],
                  ['until', t('nda.until')],
                  ['perpetual', t('nda.perpetual')],
                ] as const
              ).map(([value, label]) => (
                <label
                  key={value}
                  className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--foreground)]/65"
                >
                  <input
                    type="radio"
                    name="nda_mode"
                    value={value}
                    defaultChecked={ndaMode === value}
                    className="accent-[var(--accent)]"
                  />
                  {label}
                </label>
              ))}
            </div>
            <label className="flex flex-col gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/55">
                {t('nda.untilLabel')}
              </span>
              <input
                type="date"
                name="nda_until_date"
                defaultValue={ndaDateDefault}
                min="2020-01-01"
                max="2100-12-31"
                className="w-fit border border-[var(--hairline)] bg-transparent px-3 py-2 text-[13px] outline-none focus:border-[var(--accent)]"
              />
            </label>
            <button
              type="submit"
              className="mt-1 self-start border border-[var(--accent)] bg-[var(--accent)] px-5 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--background)]"
            >
              {t('nda.save')}
            </button>
          </form>

          {/* Portfolio publish: locked until the project reaches Final
              OR has been wrapped early (status === 'archived'). Until
              then the toggle is disabled and we show a hint explaining
              why. Server action mirrors the same guard. */}
          {(() => {
            const canPublish =
              (projectStatus === 'final' || projectStatus === 'archived') && (!project.nda_until || project.nda_until <= today);
            return (
              <form
                action={togglePublishAction}
                className={`flex flex-col gap-3 border border-[var(--hairline)] p-6 ${
                  canPublish ? '' : 'opacity-60'
                }`}
              >
                <input type="hidden" name="client_id" value={id} />
                <input type="hidden" name="project_id" value={project.id} />
                <h2 className="font-display text-[18px] font-medium tracking-[-0.01em]">
                  {t('portfolio.title')}
                </h2>
                <p className="text-[12px] leading-[1.7] text-[var(--foreground)]/55">
                  {t('portfolio.help')}
                </p>
                {!canPublish ? (
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">
                    {project.nda_until && project.nda_until > today ? (locale === 'ru' ? 'Публикация закрыта действующим NDA.' : 'An active NDA prevents publication.') : t('portfolio.lockedHint')}
                  </p>
                ) : null}
                <label className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--foreground)]/65">
                  <input
                    type="checkbox"
                    name="publish"
                    defaultChecked={project.is_public_portfolio}
                    disabled={!canPublish}
                    className="accent-[var(--accent)]"
                  />
                  {t('portfolio.toggle')}
                </label>
                <button
                  type="submit"
                  disabled={!canPublish}
                  className="mt-1 self-start border border-[var(--accent)] bg-[var(--accent)] px-5 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--background)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {t('portfolio.save')}
                </button>
              </form>
            );
          })()}
        </div>
      </section>

      <section>
        <h2 className="mb-6 font-display text-[22px] font-medium tracking-[-0.01em]">
          {t('stagesDetail.title')}
        </h2>
        <ol className="grid gap-4">
          {stages.map((s) => {
            const isCurrent = (s.kind as StageKind) === projectStatus;
            return (
              <li
                key={s.id} id={`stage-${s.id}`}
                className={`flex flex-col gap-4 border p-5 ${
                  isCurrent
                    ? 'border-[var(--accent)]'
                    : 'border-[var(--hairline)]'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p
                      className={`font-mono text-[10px] uppercase tracking-[0.24em] ${
                        isCurrent
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--foreground)]/55'
                      }`}
                    >
                      {String(
                        STAGE_ORDER.indexOf(s.kind as StageKind) + 1
                      ).padStart(2, '0')}{' '}
                      · {s.kind}
                    </p>
                    <p className="mt-1 font-display text-[20px] leading-[1.2] tracking-[-0.01em]">
                      {s.title}
                    </p>
                    {s.deliverable ? (
                      <p className="mt-2 max-w-2xl text-[13px] leading-[1.7] text-[var(--foreground)]/55">
                        {t('stagesDetail.deliverable')}: {s.deliverable}
                      </p>
                    ) : null}
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--foreground)]/55">
                    {stageStateLabel(locale, s.state)}
                  </span>
                </div>

                {/* Per-stage summary editor (admin only). Placeholder
                    is stage-aware so the field obviously means
                    "references" on Mood, "scene list" on Animatic,
                    etc. — instead of repeating the project-level
                    brief on every stage. */}
                <form
                  action={updateStageSummaryAction}
                  className="flex flex-col gap-2 border-t border-[var(--hairline)] pt-4"
                >
                  <input type="hidden" name="client_id" value={id} />
                  <input
                    type="hidden"
                    name="project_id"
                    value={project.id}
                  />
                  <input type="hidden" name="stage_id" value={s.id} />
                  <label className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/55">
                    {t(`stageMeta.${s.kind as StageKind}.label` as const)}
                  </label>
                  <textarea
                    name="summary"
                    defaultValue={s.admin_summary ?? ''}
                    rows={3}
                    placeholder={t(
                      `stageMeta.${s.kind as StageKind}.placeholder` as const
                    )}
                    className="border border-[var(--hairline)] bg-transparent px-3 py-2 text-[13px] leading-[1.6] outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    className="self-start border border-[var(--accent)] px-4 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--background)]"
                  >
                    {t('stageMeta.save')}
                  </button>
                </form>

                {isCurrent && s.state !== 'approved' ? (
                  <div className="flex flex-col gap-3 border-t border-[var(--hairline)] pt-4">
                    {/* Admin-only stage transitions. Each button has a
                        clearly-worded label + a one-line hint so it's
                        obvious what happens when it's pressed. The
                        approve-and-advance step now also lives in the
                        stage action panel above for faster triage. */}
                    <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/45">
                      <span className="text-[var(--accent)]">◆</span>{' '}
                      {t('stageActions.adminLabel')}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {(
                        [
                          [
                            'pending',
                            t('stageActions.pending.title'),
                            t('stageActions.pending.hint'),
                          ],
                          [
                            'in_review',
                            t('stageActions.in_review.title'),
                            t('stageActions.in_review.hint'),
                          ],
                          [
                            'changes_requested',
                            t('stageActions.changes_requested.title'),
                            t('stageActions.changes_requested.hint'),
                          ],
                        ] as const
                      ).map(([value, title, hint]) => (
                        <form key={value} action={setStageStateAction}>
                          <input type="hidden" name="client_id" value={id} />
                          <input
                            type="hidden"
                            name="project_id"
                            value={project.id}
                          />
                          <input type="hidden" name="stage_id" value={s.id} />
                          <input type="hidden" name="state" value={value} />
                          <button
                            type="submit"
                            className={`flex h-full w-full flex-col items-start gap-1 border px-3 py-3 text-left transition-colors ${
                              s.state === value
                                ? 'border-[var(--accent)] text-[var(--accent)]'
                                : 'border-[var(--hairline)] text-[var(--foreground)]/65 hover:border-[var(--accent)] hover:text-[var(--accent)]'
                            }`}
                          >
                            <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
                              {title}
                            </span>
                            <span className="text-[11px] leading-[1.55] text-[var(--foreground)]/55">
                              {hint}
                            </span>
                          </button>
                        </form>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="border-t border-[var(--hairline)] pt-5">
                  <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/55">
                    <span className="text-[var(--accent)]">◆</span>{' '}
                    {t('thread.title')}
                  </p>
                  <StageWorkspace data={workspace} stageId={s.id} projectId={project.id}
                    clientId={id} userId={user.id} ru={locale==='ru'} current={isCurrent} />
                  <StageThread archived={projectStatus==='archived'} ru={locale==='ru'}
                    projectId={project.id}
                    clientId={id}
                    stageId={s.id}
                    stageKind={s.kind as StageKind}
                    rounds={threadsByStage[s.id] ?? []}
                    role="admin"
                    labels={threadLabels}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
