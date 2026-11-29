import type { Player } from '../../model/types'
import type { VoteCount as Count } from '../../model/view'
import { isTie, outcomeKey, sameOutcome, topVotes } from '../agenda'
import { OutcomeBadge } from './OutcomeBadge'

/**
 * The running count, the same on every device: the votes of each outcome,
 * the leader, the abstains, and the voters still to vote. A tie gives no
 * leader.
 */
export function VoteCount({
  count,
  players,
}: {
  count: Count
  players: Player[]
}) {
  const tie = isTie(count)
  const top = topVotes(count)
  return (
    <div className="pnl ag-tally">
      <div className="pnl-h">Count</div>
      <div className="tally">
        {count.totals.length > 0 ? (
          count.totals.map(({ outcome, votes }) => (
            <div key={outcomeKey(outcome)} className="tl">
              <OutcomeBadge outcome={outcome} players={players} />
              {sameOutcome(outcome, count.leader) ? (
                <span className="rtag lead">Leads</span>
              ) : (
                tie && votes === top && <span className="rtag tie">Tied</span>
              )}
              <b className="num">{votes}</b>
            </div>
          ))
        ) : (
          <div className="tl" style={{ color: 'var(--faint)' }}>
            No votes yet
          </div>
        )}
      </div>
      <div className="tally-f">
        <span>
          Abstained<b className="num">{count.abstains}</b>
        </span>
        <span>
          Still to vote<b className="num">{count.toVote}</b>
        </span>
      </div>
    </div>
  )
}
