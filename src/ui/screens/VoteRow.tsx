import { beforeVote } from '../../model/agenda'
import type { AgendaView, GameView, VoterRow } from '../../model/view'
import { MARK_TEXT, type AgendaDevice, type AgendaTap } from '../agenda'
import { pc } from '../colour'
import { clock, timerText } from '../format'
import type { Rights } from '../rights'
import { BallotEdit } from './BallotEdit'
import { BallotBadge } from './OutcomeBadge'

/** The class of each row state in the mockup styles. */
const STATE_CLASS: Record<VoterRow['state'], string> = {
  done: 'done',
  now: 'now',
  waiting: 'wait',
  skipped: 'skip',
}

/**
 * One voter: the place in the order, the name and its mark, then the ballot
 * and the time of the vote. On an admin device, a voter who has not voted
 * has the order controls, and a tap on a row with a ballot, or in Resolve on
 * a row without one, opens the ballot in the row.
 */
export function VoteRow(props: {
  game: GameView
  view: AgendaView
  row: VoterRow
  /** The place in the order, or null for a skipped voter or one who left. */
  place: number | null
  rights: Rights
  me: AgendaDevice
  editing: boolean
  onEdit: (open: boolean) => void
  onTap: (tap: AgendaTap) => void
}) {
  const { game, view, row, me } = props
  const player = game.players.find((p) => p.id === row.playerId)
  const vote = !beforeVote(view.stage)
  const left = row.mark === 'left'
  const controls =
    me.admin && view.stage !== 'resolving' && row.state !== 'done'
  const editable =
    me.admin &&
    vote &&
    row.state !== 'skipped' &&
    (row.state === 'done' || view.stage === 'resolving')
  const editing = editable && props.editing
  const className = `vote-row ${STATE_CLASS[row.state]} ${left ? 'left' : ''} ${editing ? 'editing' : ''}`

  const head = (
    <>
      <div className="ord num">
        {props.place ?? '–'}
        {row.playerId === game.speakerId && !left ? ' ★' : ''}
      </div>
      <div className="who">
        <div className="nm">
          <i />
          {player?.name}
          {me.seat === row.playerId && <span className="you-tag">You</span>}
        </div>
        {row.mark && <div className="mk">{MARK_TEXT[row.mark]}</div>}
      </div>
      <RowCells game={game} view={view} row={row} controls={controls} />
    </>
  )
  if (editable && !editing) {
    return (
      <button
        className={className}
        style={pc(player?.colour)}
        onClick={() => props.onEdit(true)}
      >
        {head}
      </button>
    )
  }
  return (
    <div className={className} style={pc(player?.colour)}>
      {head}
      {controls && (
        <OrderControls row={row} rights={props.rights} onTap={props.onTap} />
      )}
      {editing && (
        <BallotEdit
          game={game}
          view={view}
          row={row}
          rights={props.rights}
          onClose={() => props.onEdit(false)}
          onTap={props.onTap}
        />
      )}
    </div>
  )
}

/** The ballot and the time of the vote, or the state of a voter. */
function RowCells(props: {
  game: GameView
  view: AgendaView
  row: VoterRow
  controls: boolean
}) {
  const { game, view, row } = props
  switch (row.state) {
    case 'done':
      return (
        <>
          <BallotBadge ballot={row.ballot} players={game.players} />
          {row.ballot?.kind === 'votes' && (
            <b className="vv num">{row.ballot.votes}</b>
          )}
          <span className="vt num">{clock(row.durationMs ?? 0)}</span>
        </>
      )
    case 'now': {
      const timer = game.timer?.kind === 'vote' ? game.timer : null
      const time = timerText(
        timer?.elapsedMs ?? 0,
        timer?.limitMs ?? null,
        true,
      )
      return (
        <>
          {!props.controls && <span className="badge">Voting…</span>}
          <span className={`vt num ${time.over ? 'clock-over' : ''}`}>
            {time.text}
          </span>
        </>
      )
    }
    case 'skipped':
      return <span className="badge">Skipped</span>
    case 'waiting':
      if (view.stage === 'resolving')
        return <span className="badge">No ballot</span>
      return view.stage === 'voting' && !props.controls ? (
        <span className="badge">Waiting</span>
      ) : null
  }
}

/**
 * Votes next, Votes last, and Skip for one agenda, or Add back for a
 * skipped voter. The current voter has no Votes next.
 */
function OrderControls(props: {
  row: VoterRow
  rights: Rights
  onTap: (tap: AgendaTap) => void
}) {
  const { row, rights } = props
  const playerId = row.playerId
  const control = (tap: AgendaTap, label: string) => (
    <button
      className="mini"
      disabled={!rights.may(tap)}
      onClick={() => props.onTap(tap)}
    >
      {label}
    </button>
  )
  return (
    <div className="oa">
      {row.state === 'skipped' ? (
        control({ kind: 'voterSkipped', playerId, skipped: false }, 'Add back')
      ) : (
        <>
          {row.state !== 'now' &&
            control(
              { kind: 'voterMoved', playerId, place: 'next' },
              'Votes next',
            )}
          {control(
            { kind: 'voterMoved', playerId, place: 'last' },
            'Votes last',
          )}
          {control({ kind: 'voterSkipped', playerId, skipped: true }, 'Skip')}
        </>
      )}
    </div>
  )
}
