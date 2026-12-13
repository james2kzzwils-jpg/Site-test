import StageDiscussion, { type DiscussionComment } from '@/components/portal/StageDiscussion';
import StageTaskList, { type TaskItem } from '@/components/portal/StageTaskList';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function loadStageWorkspace(ids: string[]) {
  const db = await createSupabaseServerClient();
  const [tasks, notes] = await Promise.all([
    db.from('stage_tasks').select('*').in('stage_id', ids).order('order_index'),
    db.from('stage_discussions').select('*').in('stage_id', ids).order('created_at'),
  ]);
  if (tasks.error || notes.error) return null;
  return {
    tasks: tasks.data as (TaskItem & { stage_id: string })[],
    notes: notes.data as (DiscussionComment & { stage_id: string })[],
  };
}

export default function StageWorkspace({
  data,
  stageId,
  projectId,
  clientId,
  userId,
  ru,
  current,
}: {
  data: Awaited<ReturnType<typeof loadStageWorkspace>>;
  stageId: string;
  projectId: string;
  clientId: string | null;
  userId: string;
  ru: boolean;
  current: boolean;
}) {
  if (!data)
    return current ? (
      <p role="status">
        {ru ? 'Задачи и обсуждения временно недоступны.' : 'Tasks and notes are currently unavailable.'}
      </p>
    ) : null;
  const tasks = data.tasks.filter((t) => t.stage_id === stageId);
  const comments = data.notes.filter((t) => t.stage_id === stageId);
  const shared = {
    stageId,
    projectId,
    clientId,
    role: clientId ? ('admin' as const) : ('client' as const),
  };
  return (
    <details
      open={current}
      className="my-4 border-y border-[var(--hairline)] py-4 [overflow-wrap:anywhere]"
    >
      <summary className="cursor-pointer text-sm text-[var(--accent)]">
        {ru ? 'Задачи' : 'Tasks'} {tasks.filter((t) => t.completed).length}/{tasks.length} ·{' '}
        {ru ? 'Обсуждение' : 'Notes'} ({comments.length})
      </summary>
      <div className="mt-5 grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <StageTaskList
          {...shared}
          tasks={tasks}
          labels={{
            title: ru ? 'Чек-лист' : 'Checklist',
            add: ru ? 'Добавить' : 'Add',
            placeholder: ru ? 'Что нужно сделать?' : 'Task',
            assignee: ru ? 'Кто выполняет' : 'Assigned to',
            delete: ru ? 'Удалить' : 'Delete',
            empty: ru ? 'Задач пока нет' : 'No tasks yet',
            save: ru ? 'Сохранить' : 'Save',
            cancel: ru ? 'Отмена' : 'Cancel',
          }}
        />
        <StageDiscussion
          {...shared}
          currentUserId={userId}
          comments={comments}
          labels={{
            failure: ru
              ? 'Не удалось отправить сообщение. Попробуйте снова.'
              : 'Could not send. Please retry.',
            title: ru ? 'Вопросы без раунда правок' : 'Questions · no revision charge',
            placeholder: ru ? 'Задайте вопрос или уточните детали' : 'Ask a question',
            send: ru ? 'Отправить' : 'Send',
            sending: ru ? 'Отправляем…' : 'Sending…',
            empty: ru
              ? 'Сообщения здесь не открывают платный раунд.'
              : 'Notes here never start a paid round.',
            studio: ru ? 'Андрей' : 'Andrey',
            client: ru ? 'Клиент' : 'Client',
            delete: ru ? 'Удалить' : 'Delete',
          }}
        />
      </div>
    </details>
  );
}
