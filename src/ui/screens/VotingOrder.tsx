import { useState } from 'react'
import { beforeVote } from '../../model/agenda'
import type { AgendaView, GameView } from '../../model/view'
import type { AgendaDevice, AgendaTap } from '../agenda'
import { plural } from '../format'
import type { Rights } from '../rights'
import { VoteRow } from './VoteRow'

/**
 * The voting order of the vote. A skipped voter has no place in it and sits
 * at the end. A player who left keeps the row of a ballot that they cast,
 * with no place. An admin device opens one ballot at a time. The parent
 * gives each vote a new key, so an open ballot closes with its vote.
 */
export function VotingOrder(props: {
  game: GameView
  view: AgendaView
  rights: Rights
  me: AgendaDevice
  onTap: (tap: AgendaTap) => void
}) {
  const { view, me } = props
  const [editing, setEditing] = useState<string | null>(null)
  const vote = !beforeVote(view.stage)
  const voters = view.voters.filter((v) => v.state !== 'skipped')
  const skipped = view.voters.length - voters.length
  const voted = voters.filter((v) => v.state === 'done').length
  const placed = voters.filter((v) => v.mark !== 'left').map((v) => v.playerId)
  const note =
    me.admin && vote
      ? 'Tap a row to change its ballot'
      : vote
        ? `${voted} of ${voters.length} voted`
        : `${plural(voters.length, 'voter')}${skipped ? ` · ${skipped} skipped` : ''}`

  return (
    <div
      className={`pnl grow ag-votes ${view.outcomeKind === 'electOther' ? 'wide' : ''}`}
      style={{ display: 'flex', flexDirection: 'column' }}
    >
      <div className="pnl-h">
        Voting order <span className="pnl-note">{note}</span>
      </div>
      <div className="scroll" style={{ padding: 14 }}>
        {view.voters.map((row) => {
          const at = placed.indexOf(row.playerId)
          return (
            <VoteRow
              key={row.playerId}
              game={props.game}
              view={view}
              row={row}
              place={at < 0 ? null : at + 1}
              rights={props.rights}
              me={me}
              editing={editing === row.playerId}
              onEdit={(open) => setEditing(open ? row.playerId : null)}
              onTap={props.onTap}
            />
          )
        })}
      </div>
    </div>
  )
}
