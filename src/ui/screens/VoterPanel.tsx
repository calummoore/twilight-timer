import { useState } from 'react'
import type { Ballot, OutcomeKind } from '../../model/agenda'
import type { AgendaView, GameView, VoterRow } from '../../model/view'
import {
  ABSTAIN,
  EMPTY_DRAFT,
  ballotOf,
  type AgendaDevice,
  type AgendaTap,
} from '../agenda'
import { pc } from '../colour'
import { WaitLabel } from '../controls'
import { plural, timerText } from '../format'
import { whose, type Rights } from '../rights'
import { BallotEntry } from './BallotEntry'
import { KindChoice } from './KindChoice'
import { BallotBadge } from './OutcomeBadge'

/**
 * The current voter and the clock of the vote. An admin device enters the
 * ballot of every voter, and a seated device only its own, on its own vote.
 * After its vote, a seated device shows its ballot, which only an admin
 * device changes. The parent gives each voter a new key, so each vote starts
 * with an empty ballot.
 */
export function VoterPanel(props: {
  game: GameView
  view: AgendaView
  rights: Rights
  me: AgendaDevice
  onKind: (kind: OutcomeKind) => void
  onTap: (tap: AgendaTap) => void
}) {
  const { game, view, rights, me } = props
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const voters = view.voters.filter((v) => v.state !== 'skipped')
  const row = voters.find((v) => v.state === 'now')
  const voter = game.players.find((p) => p.id === row?.playerId)
  if (!row || !voter) return null

  const mine = me.admin || me.seat === voter.id
  const own = mine ? undefined : voters.find((v) => v.playerId === me.seat)
  const timer = game.timer?.kind === 'vote' ? game.timer : null
  const time = timerText(timer?.elapsedMs ?? 0, timer?.limitMs ?? null, true)
  const ballot = ballotOf(draft)
  const castOf = (b: Ballot): AgendaTap => ({
    kind: 'voteCast',
    playerId: voter.id,
    ballot: b,
  })
  // The rights of a vote do not depend on its ballot.
  const cast = castOf(ballot ?? ABSTAIN)

  return (
    <div className="pnl ag-now">
      <div className="pnl-h">
        {me.seat === voter.id ? 'Your vote' : 'Now voting'}{' '}
        <span className="pnl-note">
          {voters.indexOf(row) + 1} of {voters.length}
        </span>
      </div>
      <div className="voter-now" style={pc(voter.colour)}>
        <div className="vn-top">
          <div className="who">
            <i />
            {voter.name}
          </div>
          <div className={`t num ${time.over ? 'clock-over' : ''}`}>
            {time.text}
          </div>
        </div>
        {mine && view.outcomeKind === null && (
          <KindChoice
            current={null}
            rights={rights}
            flush
            onPick={props.onKind}
          />
        )}
        {mine && (
          <BallotEntry
            kind={view.outcomeKind}
            draft={draft}
            onDraft={setDraft}
            players={game.players.filter((p) => game.seated.includes(p.id))}
            names={view.count.totals}
          />
        )}
        {own?.state === 'done' && <OwnBallot row={own} game={game} />}
        <button
          className="big small"
          disabled={!rights.may(cast) || ballot === null}
          onClick={() => ballot && props.onTap(castOf(ballot))}
        >
          <WaitLabel waitsFor={rights.waits(cast, whose(voter.name, 'vote'))} />
          VOTE CAST — NEXT PLAYER
        </button>
      </div>
    </div>
  )
}

/** The ballot of a seated device after its vote. */
function OwnBallot({ row, game }: { row: VoterRow; game: GameView }) {
  const ballot = row.ballot
  return (
    <div className="mine">
      <span className="lbl">Your ballot</span>
      <BallotBadge ballot={ballot} players={game.players} />
      {ballot?.kind === 'votes' && (
        <b className="num">{plural(ballot.votes, 'vote')}</b>
      )}
      <span className="s">An admin device can still change it.</span>
    </div>
  )
}
