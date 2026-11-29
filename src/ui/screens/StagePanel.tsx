import type { OutcomeKind } from '../../model/agenda'
import type { AgendaView } from '../../model/view'
import type { AgendaTap } from '../agenda'
import { WaitLabel } from '../controls'
import type { Rights } from '../rights'
import { KindChoice } from './KindChoice'

/**
 * Before the vote: the kinds of outcome in Reveal, or while the table
 * changes the kind, then one table tap that moves the agenda on.
 */
export function StagePanel(props: {
  view: AgendaView
  rights: Rights
  changing: boolean
  onKind: (kind: OutcomeKind) => void
  onTap: (tap: AgendaTap) => void
}) {
  const { view, rights } = props
  if (view.stage === 'reveal' || props.changing) {
    return (
      <div className="pnl ag-now">
        <div className="pnl-h">Outcomes on the card</div>
        <KindChoice
          current={view.outcomeKind}
          rights={rights}
          onPick={props.onKind}
        />
      </div>
    )
  }

  const discuss = view.stage === 'discuss'
  const tap: AgendaTap = discuss
    ? { kind: 'ridersOpened' }
    : { kind: 'votingOpened' }
  return (
    <div className="pnl ag-now">
      <div className="pnl-h">{discuss ? 'Discussion' : 'Last call'}</div>
      <div className="voter-now">
        <div className="ds">
          {discuss
            ? 'Tap when the deals are done.'
            : 'Open voting when nobody plays another card.'}
        </div>
        <button
          className="big small"
          disabled={!rights.may(tap)}
          onClick={() => props.onTap(tap)}
        >
          <WaitLabel waitsFor={rights.waits(tap, null)} />
          {discuss ? 'RIDERS AND CARDS ▸' : 'OPEN VOTING'}
        </button>
      </div>
    </div>
  )
}
