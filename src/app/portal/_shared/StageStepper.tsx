import { STAGE_ORDER, computeDisplayState, type ProjectStatus, type StageRow } from '@/lib/portal/stages';
import { getPortalLocale } from '@/lib/portal/i18n';

export default async function StageStepper({stages,projectStatus}:{
  stages:StageRow[];projectStatus:ProjectStatus
}){
  const ru=await getPortalLocale()==='ru';
  const names=ru?['Бриф','Стиль','Аниматик','Свет','Финал']:['Brief','Style','Animatic','Look','Final'];
  return <nav aria-label={ru?'Этапы проекта':'Project stages'} className="relative mb-8 grid grid-cols-5 gap-1 before:absolute before:inset-x-[10%] before:top-4 before:h-px before:bg-[var(--hairline)]">
    {STAGE_ORDER.map((kind,i)=>{
      const stage=stages.find(s=>s.kind===kind);
      if(!stage)return <span key={kind}/>;
      const state=computeDisplayState(stage,projectStatus);
      const approved=state==='approved'||state==='client_approved';
      const current=projectStatus===kind;
      return <a key={kind} href={'#stage-'+stage.id} aria-current={current?'step':undefined}
        aria-label={[stage.title,approved?(ru?'Согласовано':'Approved'):current?(ru?'Сейчас':'Current'):''].join(' ')}
        className="relative flex flex-col items-center gap-2 text-center text-[11px] text-white/70 hover:text-[var(--accent)] sm:text-sm">
        <span className={`grid size-8 place-items-center rounded-full border font-mono ${approved?'border-[var(--accent)] bg-[var(--accent)] text-black': 'bg-[var(--background)]'} ${current?'border-[var(--accent)] ring-2 ring-[var(--accent)]/30':'border-[var(--hairline)]'} ${state==='client_approved'?'stage-confirmed':''}`}>{approved?'✓':i+1}</span>
        <span className={current?'text-[var(--accent)]':''}>{names[i]}</span>
      </a>
    })}
  </nav>
}
