import { beforeVote } from '../../model/agenda'
import type { AgendaView } from '../../model/view'
import { clock } from '../format'

/**
 * The discussion clock of the vote. It runs from Reveal until Open voting
 * against one limit, and stays as one line after it.
 */
export function DiscussionClock({ view }: { view: AgendaView }) {
  const ms = view.discussionMs
  const limit = view.discussionLimitMs
  const over = limit !== null && ms > limit

  if (!beforeVote(view.stage)) {
    return (
      <div className="pnl ag-disc done">
        <span className="l">Discussion</span>
        <b className={`num ${over ? 'clock-over' : ''}`}>{clock(ms)}</b>
        {limit !== null && (
          <span className="s">
            {over
              ? `Over the ${clock(limit)} limit by ${clock(ms - limit)}`
              : `Limit ${clock(limit)}`}
          </span>
        )}
      </div>
    )
  }

  return (
    <div className={`pnl ag-disc ${over ? 'over' : ''}`}>
      <div className="tabletimer">
        <div className={`t num md ${over ? 'clock-over' : ''}`}>
          {clock(ms)}
        </div>
        <div className="l">
          Discussion ·{' '}
          {limit === null ? 'no limit set' : `limit ${clock(limit)}`}
        </div>
      </div>
      {limit !== null && (
        <div className="ag-lim">
          <div className="limitbar">
            <i style={{ width: `${Math.min(1, ms / limit) * 100}%` }} />
          </div>
          <div className="limitrow">
            <span>Until voting opens</span>
            <span>
              {over
                ? `Over by ${clock(ms - limit)}`
                : `${clock(limit - ms)} remaining`}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
