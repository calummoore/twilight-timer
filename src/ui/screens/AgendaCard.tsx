import { AGENDA_STAGES, beforeVote } from '../../model/agenda'
import { AGENDAS_PER_ROUND } from '../../model/rules'
import type { AgendaView } from '../../model/view'
import { KIND_TEXT, STAGE_NAMES, STAGE_TEXT, type AgendaTap } from '../agenda'
import type { Rights } from '../rights'

/**
 * The agenda card: the number of the agenda and of the vote, the five
 * stages, and the kind of outcome once the table tapped it. Replace agenda
 * and Resolve now act on the whole agenda, so they sit in its corner.
 * Change opens the kinds again until voting opens.
 */
export function AgendaCard(props: {
  view: AgendaView
  rights: Rights
  /** The kinds are open for a change. */
  changing: boolean
  onChange: (open: boolean) => void
  onTap: (tap: AgendaTap) => void
}) {
  const { view, rights, onTap } = props
  const pre = beforeVote(view.stage)
  const at = AGENDA_STAGES.indexOf(view.stage)
  const replace: AgendaTap = { kind: 'agendaReplaced' }
  const resolveNow: AgendaTap = { kind: 'resolveOpened' }
  const kind = view.outcomeKind
  // The rights of a kind tap do not depend on the kind.
  const mayChange = rights.may({
    kind: 'outcomeKindSet',
    outcomeKind: 'forAgainst',
  })

  return (
    <div className="agenda-card ag-card">
      <div className="ag-head">
        <div className="k">
          Agenda {view.agenda} of {AGENDAS_PER_ROUND}
          {view.vote > 1 ? ` · Vote ${view.vote}` : ''}
        </div>
        {view.stage !== 'resolving' && (
          <div className="ag-acts">
            {pre && (
              <button
                className="ibtn"
                disabled={!rights.may(replace)}
                onClick={() => onTap(replace)}
              >
                Replace agenda
              </button>
            )}
            <button
              className="ibtn"
              disabled={!rights.may(resolveNow)}
              onClick={() => onTap(resolveNow)}
            >
              Resolve now
            </button>
          </div>
        )}
      </div>
      <div className="ag-steps">
        {AGENDA_STAGES.map((stage, i) => (
          <span
            key={stage}
            className={
              i === at
                ? 'on'
                : view.skippedStages.includes(stage)
                  ? 'skip'
                  : i < at
                    ? 'done'
                    : ''
            }
            aria-current={i === at ? 'step' : undefined}
          >
            {STAGE_NAMES[stage]}
          </span>
        ))}
      </div>
      <h4>{STAGE_NAMES[view.stage]}</h4>
      <p>{STAGE_TEXT[view.stage]}</p>
      {kind && (
        <div className="ag-kind">
          <span className="lbl">Outcomes</span>
          <b>{KIND_TEXT[kind].name}</b>
          {pre && (
            <button
              className="mini"
              aria-expanded={props.changing}
              disabled={!mayChange}
              onClick={() => props.onChange(!props.changing)}
            >
              {props.changing ? 'Cancel' : 'Change'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
