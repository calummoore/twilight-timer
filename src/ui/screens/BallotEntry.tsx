import type { Outcome, OutcomeKind, OutcomeTotal } from '../../model/agenda'
import type { Player } from '../../model/types'
import {
  AGAINST,
  FOR,
  MAX_VOTES,
  outcomeKey,
  sameOutcome,
  typedOutcome,
  type BallotDraft,
} from '../agenda'
import { pc } from '../colour'

/**
 * The ballot: an outcome and a number of votes, or Abstain. The outcomes
 * follow the kind: For and Against, the players in the game, or the names
 * in the ballots so far with a field for a new name. The number starts
 * empty. − and + step it, and a tap on it opens the number keys.
 */
export function BallotEntry(props: {
  kind: OutcomeKind | null
  draft: BallotDraft
  onDraft: (draft: BallotDraft) => void
  /** The players in the game, for Elect Player. */
  players: Player[]
  /** The names in the ballots so far, with their votes, for Elect Other. */
  names: OutcomeTotal[]
}) {
  const { kind, draft, onDraft } = props
  const pick = (outcome: Outcome) =>
    onDraft({ ...draft, outcome, abstain: false, typed: '' })
  const on = (outcome: Outcome) =>
    !draft.abstain && sameOutcome(draft.outcome, outcome)
  const option = (outcome: Outcome) => ({
    'aria-pressed': on(outcome),
    onClick: () => pick(outcome),
  })
  const setVotes = (votes: number | null) =>
    onDraft({ ...draft, votes, abstain: false })
  const step = (by: number) => {
    if (draft.votes === null) {
      if (by > 0) setVotes(1)
      return
    }
    setVotes(Math.min(MAX_VOTES, Math.max(0, draft.votes + by)))
  }

  return (
    <div className="ballot">
      {kind === 'forAgainst' && (
        <div className="bopts">
          <button className={`bopt f ${on(FOR) ? 'on' : ''}`} {...option(FOR)}>
            For
          </button>
          <button
            className={`bopt a ${on(AGAINST) ? 'on' : ''}`}
            {...option(AGAINST)}
          >
            Against
          </button>
        </div>
      )}
      {kind === 'electPlayer' && (
        <div className="bopts players">
          {props.players.map((p) => {
            const outcome: Outcome = { kind: 'player', playerId: p.id }
            return (
              <button
                key={p.id}
                className={`bopt pl ${on(outcome) ? 'on' : ''}`}
                style={pc(p.colour)}
                {...option(outcome)}
              >
                <i />
                {p.name}
              </button>
            )
          })}
        </div>
      )}
      {kind === 'electOther' && (
        <div className="bopts names">
          {props.names.map(({ outcome, votes }) => (
            <button
              key={outcomeKey(outcome)}
              className={`bopt nm ${on(outcome) ? 'on' : ''}`}
              {...option(outcome)}
            >
              <span>{outcome.kind === 'other' ? outcome.name : ''}</span>
              <span className="n num">{votes}</span>
            </button>
          ))}
          <input
            className="fld bnew"
            placeholder="Type a new name"
            aria-label="A new name"
            maxLength={60}
            autoComplete="off"
            value={draft.typed}
            onChange={(e) =>
              onDraft({
                ...draft,
                typed: e.target.value,
                outcome: typedOutcome(e.target.value),
                abstain: false,
              })
            }
          />
        </div>
      )}
      <div className="bvotes">
        <span className="lbl">Votes</span>
        <div className={`stepper ${draft.abstain ? 'off' : ''}`}>
          <button aria-label="Fewer votes" onClick={() => step(-1)}>
            −
          </button>
          <b className="num">
            <input
              aria-label="Votes"
              inputMode="numeric"
              autoComplete="off"
              placeholder="–"
              value={
                draft.abstain || draft.votes === null ? '' : String(draft.votes)
              }
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 3)
                setVotes(digits === '' ? null : Number(digits))
              }}
            />
          </b>
          <button aria-label="More votes" onClick={() => step(1)}>
            +
          </button>
        </div>
        <button
          className={`bopt ab ${draft.abstain ? 'on' : ''}`}
          aria-pressed={draft.abstain}
          onClick={() => onDraft({ ...draft, abstain: !draft.abstain })}
        >
          Abstain
        </button>
      </div>
    </div>
  )
}
