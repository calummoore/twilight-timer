import { useState } from 'react'
import type { OutcomeKind, Resolution } from '../../model/agenda'
import { AGENDAS_PER_ROUND } from '../../model/rules'
import type { AgendaView, GameView } from '../../model/view'
import {
  DISCARDED,
  isTie,
  outcomeName,
  topVotes,
  typedOutcome,
  type AgendaTap,
} from '../agenda'
import { WaitLabel } from '../controls'
import { plural } from '../format'
import type { Rights } from '../rights'
import { KindChoice } from './KindChoice'
import { ResolveOptions } from './ResolveOptions'

/**
 * Resolve: the count and the choice of the outcome in one list. The leader
 * starts picked, and the pick follows the count until the table taps one.
 * On a tie or with no votes, the table taps the speaker's choice. Any
 * outcome stays open, so do a new name on Elect Other and "Discarded, no
 * outcome". Before a kind, the kinds come first. The parent gives each vote
 * a new key.
 */
export function ResolvePanel(props: {
  game: GameView
  view: AgendaView
  rights: Rights
  onKind: (kind: OutcomeKind) => void
  onTap: (tap: AgendaTap) => void
}) {
  const { game, view, rights } = props
  const [chosen, setChosen] = useState<Resolution | null>(null)
  const [typed, setTyped] = useState('')
  const { count, outcomeKind: kind } = view
  const pick = chosen ?? count.leader
  const choose = (outcome: Resolution) => {
    setChosen(outcome)
    setTyped('')
  }
  const resolveOf = (outcome: Resolution): AgendaTap => ({
    kind: 'agendaResolved',
    outcome,
  })
  // The rights of Resolve do not depend on the outcome.
  const resolve = resolveOf(pick ?? DISCARDED)
  const may = rights.may(resolve)
  // Vote again keeps an outcome, so it waits for one that is not Discarded.
  const againOn = pick && pick.kind !== 'discarded' ? pick : null
  const again: AgendaTap | null = againOn && {
    kind: 'votedAgain',
    outcome: againOn,
  }
  const last = view.agenda >= AGENDAS_PER_ROUND
  const top = topVotes(count)
  const tie = isTie(count)
  const speaker = game.players.find((p) => p.id === game.speakerId)

  return (
    <div className="pnl ag-now ag-out">
      <div className="pnl-h">Outcome</div>
      <div className="out-b">
        <div className="rs-say">
          {kind === null ? (
            <>
              <b>Tap the kind of outcome on the card.</b> The outcomes follow
              the kind.
            </>
          ) : count.leader ? (
            <>
              <b>{outcomeName(count.leader, game.players)} leads</b> with{' '}
              {plural(top, 'vote')} to {count.totals[1]?.votes ?? 0}. Resolve
              confirms it, or tap another outcome.
            </>
          ) : tie ? (
            <>
              <b>Tie at {plural(top, 'vote')}.</b> {speaker?.name}, the speaker,
              chooses.
            </>
          ) : (
            <>
              <b>No votes.</b> Tap the speaker’s choice, or the outcome that a
              card sets.
            </>
          )}
        </div>
        {kind === null && (
          <KindChoice
            current={null}
            rights={rights}
            flush
            onPick={props.onKind}
          />
        )}
        {kind !== null && (
          <ResolveOptions
            game={game}
            kind={kind}
            count={count}
            pick={pick}
            disabled={!may}
            onPick={choose}
          />
        )}
        {kind === 'electOther' && (
          <input
            className="fld bnew"
            placeholder="Type a new name"
            aria-label="A new name"
            maxLength={60}
            autoComplete="off"
            disabled={!may}
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value)
              setChosen(typedOutcome(e.target.value))
            }}
          />
        )}
        <button
          className={`rsopt none ${pick?.kind === 'discarded' ? 'on' : ''}`}
          aria-pressed={pick?.kind === 'discarded'}
          disabled={!may}
          onClick={() => choose(DISCARDED)}
        >
          Discarded, no outcome
        </button>
        {(top > 0 || count.abstains > 0) && (
          <div className="out-f">
            Abstained<b className="num">{count.abstains}</b>
          </div>
        )}
        {kind === 'electOther' && (
          <button
            className="sec"
            disabled={!again || !rights.may(again)}
            onClick={() => again && props.onTap(again)}
          >
            <span className="k">Miscount Disclosed</span>
            {againOn
              ? `Vote again on ${outcomeName(againOn, game.players)}`
              : 'Vote again'}
          </button>
        )}
        {last && (
          <div className="ag-ready">
            <b>Ready your planets</b>
            <span>
              Every player readies their planets. Then the round ends.
            </span>
          </div>
        )}
        <button
          className="big md"
          disabled={!may || pick === null}
          onClick={() => pick && props.onTap(resolveOf(pick))}
        >
          <WaitLabel waitsFor={rights.waits(resolve, null)} />
          {last ? 'RESOLVE → END ROUND' : `RESOLVE → AGENDA ${view.agenda + 1}`}
        </button>
      </div>
    </div>
  )
}
