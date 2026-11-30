import { useState } from 'react'
import { beforeVote, type OutcomeKind } from '../../model/agenda'
import type { AgendaView, GameView } from '../../model/view'
import type { AgendaDevice, AgendaTap } from '../agenda'
import type { Rights } from '../rights'
import { AgendaCard } from './AgendaCard'
import { DiscussionClock } from './DiscussionClock'
import { ResolvePanel } from './ResolvePanel'
import { StagePanel } from './StagePanel'
import { VoteCount } from './VoteCount'
import { VoterPanel } from './VoterPanel'
import { VotingOrder } from './VotingOrder'

/**
 * The agenda phase: one vote on an agenda, through Reveal, Discuss, Riders
 * and cards, Voting, and Resolve. A wide screen has two columns: the agenda
 * card and the voting order, then the discussion clock and the panel of the
 * stage. A narrow screen puts them in one column, as responsive.css orders
 * them. A seated device enters only its own ballot, on its own vote, and
 * every other tap belongs to admin devices.
 */
export function AgendaScreen(props: {
  game: GameView
  view: AgendaView
  rights: Rights
  me: AgendaDevice
  onTap: (tap: AgendaTap) => void
}) {
  const { game, view, rights, me, onTap } = props
  // The vote whose kind is open for a change. Change closes with its vote.
  const [changing, setChanging] = useState<string | null>(null)
  const voteKey = `${game.round}:${view.agenda}:${view.vote}`
  const changeOpen =
    changing === voteKey && beforeVote(view.stage) && view.outcomeKind !== null
  const onKind = (outcomeKind: OutcomeKind) => {
    setChanging(null)
    if (outcomeKind !== view.outcomeKind) {
      onTap({ kind: 'outcomeKindSet', outcomeKind })
    }
  }
  const current = view.voters.find((v) => v.state === 'now')?.playerId ?? ''

  return (
    <div className="content split agenda" style={{ '--side': '430px' }}>
      <div className="col">
        <AgendaCard
          view={view}
          rights={rights}
          changing={changeOpen}
          onChange={(open) => setChanging(open ? voteKey : null)}
          onTap={onTap}
        />
        <VotingOrder
          key={voteKey}
          game={game}
          view={view}
          rights={rights}
          me={me}
          onTap={onTap}
        />
      </div>
      <div className="col side">
        <DiscussionClock view={view} />
        {view.stage === 'voting' ? (
          <>
            <VoterPanel
              key={`${voteKey}:${current}`}
              game={game}
              view={view}
              rights={rights}
              me={me}
              onKind={onKind}
              onTap={onTap}
            />
            <VoteCount count={view.count} players={game.players} />
          </>
        ) : view.stage === 'resolving' ? (
          <ResolvePanel
            key={`${voteKey}:${view.outcomeKind ?? ''}`}
            game={game}
            view={view}
            rights={rights}
            onKind={onKind}
            onTap={onTap}
          />
        ) : (
          <StagePanel
            view={view}
            rights={rights}
            changing={changeOpen}
            onKind={onKind}
            onTap={onTap}
          />
        )}
      </div>
    </div>
  )
}
