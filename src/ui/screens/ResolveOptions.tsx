import type { Outcome, OutcomeKind, Resolution } from '../../model/agenda'
import type { GameView, VoteCount } from '../../model/view'
import {
  AGAINST,
  FOR,
  isTie,
  outcomeKey,
  sameOutcome,
  topVotes,
} from '../agenda'
import { pc } from '../colour'
import { OutcomeBadge } from './OutcomeBadge'

/**
 * The outcomes of the kind with their votes, as one list to pick from: For
 * and Against, the players in the game, or the names in the ballots. The
 * leader is the suggestion. A player who left stays in the list when a
 * ballot gave them votes, because the table can still pick them.
 */
export function ResolveOptions(props: {
  game: GameView
  kind: OutcomeKind
  count: VoteCount
  pick: Resolution | null
  disabled: boolean
  onPick: (outcome: Outcome) => void
}) {
  const { game, kind, count, pick } = props
  const top = topVotes(count)
  const tie = isTie(count)
  const votesOf = (outcome: Outcome) =>
    count.totals.find((t) => sameOutcome(t.outcome, outcome))?.votes ?? 0
  const playerOf = (playerId: string): Outcome => ({ kind: 'player', playerId })
  const options: Outcome[] =
    kind === 'forAgainst'
      ? [FOR, AGAINST]
      : kind === 'electPlayer'
        ? game.players
            .filter(
              (p) => game.seated.includes(p.id) || votesOf(playerOf(p.id)) > 0,
            )
            .map((p) => playerOf(p.id))
        : count.totals.map((t) => t.outcome)
  if (options.length === 0) return null

  return (
    <div className={`rs-list ${kind === 'electPlayer' ? 'players' : ''}`}>
      {options.map((outcome) => {
        const on = sameOutcome(pick, outcome)
        const votes = votesOf(outcome)
        const common = {
          'aria-pressed': on,
          disabled: props.disabled,
          onClick: () => props.onPick(outcome),
        }
        if (outcome.kind === 'player') {
          const player = game.players.find((p) => p.id === outcome.playerId)
          return (
            <button
              key={outcomeKey(outcome)}
              className={`rsopt pl ${on ? 'on' : ''}`}
              style={pc(player?.colour)}
              {...common}
            >
              <i />
              <span className="n">{player?.name}</span>
              {votes > 0 && <b className="num">{votes}</b>}
            </button>
          )
        }
        return (
          <button
            key={outcomeKey(outcome)}
            className={`rsopt ${on ? 'on' : ''}`}
            {...common}
          >
            <OutcomeBadge outcome={outcome} players={game.players} />
            {sameOutcome(outcome, count.leader) ? (
              <span className="rtag lead">Suggested</span>
            ) : (
              tie && votes === top && <span className="rtag tie">Tied</span>
            )}
            <b className="num">{votes}</b>
          </button>
        )
      })}
    </div>
  )
}
