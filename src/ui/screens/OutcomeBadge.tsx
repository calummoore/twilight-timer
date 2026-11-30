import type { Ballot, Outcome } from '../../model/agenda'
import type { Player } from '../../model/types'
import { pc } from '../colour'

/** An outcome as a badge: For, Against, a player, or a typed name. */
export function OutcomeBadge({
  outcome,
  players,
}: {
  outcome: Outcome
  players: Player[]
}) {
  switch (outcome.kind) {
    case 'for':
      return <span className="badge f">For</span>
    case 'against':
      return <span className="badge a">Against</span>
    case 'player': {
      const player = players.find((p) => p.id === outcome.playerId)
      return (
        <span className="badge pl" style={pc(player?.colour)}>
          <i />
          {player?.name}
        </span>
      )
    }
    case 'other':
      return (
        <span className="badge nm2" title={outcome.name}>
          {outcome.name}
        </span>
      )
  }
}

/**
 * The ballot of a voter: its outcome, or Abstain. A vote of a build before
 * the ballots has none.
 */
export function BallotBadge({
  ballot,
  players,
}: {
  ballot: Ballot | null
  players: Player[]
}) {
  if (ballot === null) return <span className="badge">Voted</span>
  if (ballot.kind === 'abstain')
    return <span className="badge ab">Abstain</span>
  return <OutcomeBadge outcome={ballot.outcome} players={players} />
}
