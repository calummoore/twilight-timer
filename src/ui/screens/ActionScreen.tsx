import { factionName } from '../../model/factions'
import { cardName } from '../../model/rules'
import type { ActionInput } from '../../model/types'
import type { GameView, PhaseView } from '../../model/view'
import { pc } from '../colour'
import { Dialog, WaitLabel } from '../controls'
import { clock, timerText } from '../format'
import { isOver, useConfirm } from '../hooks'
import { whose, type Rights } from '../rights'
import { InitiativeRail } from './InitiativeRail'

type ActionView = Extract<PhaseView, { phase: 'action' }>

/** A pass that waits for its confirm: the cards it warns about, and the tap. */
interface PassAsk {
  unplayed: string[]
  onPass: () => void
}

export function ActionScreen(props: {
  game: GameView
  view: ActionView
  /** The revision of the game, to which a confirm belongs. */
  revision: number
  rights: Rights
  showCumulative: boolean
  alarming: boolean
  onSilence: () => void
  onEndTurn: () => void
  onStartBattle: () => void
  onEndBattle: () => void
  onPlayCard: (card: number) => void
  onPass: () => void
}) {
  const { game, view, rights } = props
  const { battle } = view
  // A tap on another device, such as the end of this turn, closes the
  // confirm, so it cannot pass the next player.
  const [confirm, setAsk] = useConfirm<PassAsk>(props.revision)
  const seat = game.players.findIndex((p) => p.id === view.activeId)
  const player = game.players[seat]
  const turn = game.timer?.kind === 'turn' ? game.timer : null
  const turnMs = view.reaction?.turnMs ?? battle?.turnMs ?? turn?.elapsedMs ?? 0
  const limitMs = turn?.limitMs ?? null
  // With a chess clock, the large clock is the time left for the game.
  const chess = game.chessClock
  const totalTimeMs = chess?.clock.ms ?? 0
  const usedMs = chess?.usedMs[view.activeId] ?? 0
  const left = chess && timerText(usedMs, totalTimeMs, true)
  const over = left ? !battle && left.over : isOver(turn)
  const bigClock = battle
    ? clock(battle.elapsedMs)
    : (left?.text ?? clock(turnMs))
  const totalMs =
    view.rail.find((r) => r.playerId === view.activeId)?.totalMs ?? 0
  // At 3 or 4 players, each card has its own button.
  const cards = view.activeCards
  const unplayed = cards.filter((c) => !c.played).map((c) => cardName(c.card))

  // A battle holds the turn, also on an admin device.
  const may = (input: ActionInput) => !battle && rights.may(input)
  const main = { kind: battle ? 'battleEnded' : 'turnEnded' } as const

  const pass = () =>
    unplayed.length === 0
      ? props.onPass()
      : setAsk({ unplayed, onPass: props.onPass })

  return (
    <div className="body">
      <div
        className={`hero ${chess ? 'chess' : ''} ${battle ? 'battle' : over ? 'over' : ''}`}
        style={pc(player?.colour)}
      >
        {props.alarming && turn && (
          <div className="alarm">
            <span className="ico">🔔</span>
            <div style={{ flex: 1 }}>
              <div className="b">
                {chess
                  ? `${player?.name.toUpperCase()} IS OUT OF TIME`
                  : 'TURN LIMIT EXCEEDED'}
              </div>
              <div className="s">
                The clock is counting overtime. Nothing has ended.
              </div>
            </div>
            <button className="ibtn warnish" onClick={props.onSilence}>
              Silence
            </button>
          </div>
        )}
        <div className="hero-top">
          <div className="dot" />
          <div>
            <h3>{player?.name}</h3>
            <div className="fac">
              {player && `${factionName(player.factionId)} · `}Seat {seat + 1}
            </div>
          </div>
          <div className="init">
            <div className="n num">{view.activeInitiative}</div>
            <div className="l">Initiative</div>
          </div>
        </div>
        <div
          className="bigclock num"
          style={chess ? { '--len': bigClock.length } : undefined}
        >
          {bigClock}
        </div>
        {battle ? (
          <div className="clock-sub">
            ⚔ Battle · {whose(player?.name, 'turn clock')} stopped at{' '}
            <b>{clock(turnMs)}</b>
          </div>
        ) : chess ? (
          <div className="clock-sub">
            {over ? <b>counting overtime</b> : 'left for the game'} · turn{' '}
            {view.turnNumber} this round <b>{clock(turnMs)}</b>
          </div>
        ) : (
          <div className="clock-sub">
            Turn {view.turnNumber} this round · game total{' '}
            <b>{clock(totalMs)}</b>
            {over && (
              <>
                {' '}
                · <b>counting overtime</b>
              </>
            )}
          </div>
        )}
        {chess && !battle && (
          <>
            <div className="limitbar">
              <i
                style={{
                  width: `${over ? 100 : (1 - usedMs / totalTimeMs) * 100}%`,
                }}
              />
            </div>
            <div className="limitrow">
              <span>{clock(totalTimeMs)} each for the game</span>
              <span>
                {over
                  ? `Over by ${clock(usedMs - totalTimeMs)}`
                  : `${clock(usedMs)} used`}
              </span>
            </div>
          </>
        )}
        {limitMs !== null && (
          <>
            <div className="limitbar">
              <i style={{ width: `${Math.min(1, turnMs / limitMs) * 100}%` }} />
            </div>
            <div className="limitrow">
              <span>Turn limit {clock(limitMs)}</span>
              <span>
                {over
                  ? `Over by ${clock(turnMs - limitMs)}`
                  : `${clock(limitMs - turnMs)} remaining`}
              </span>
            </div>
          </>
        )}
        <div className={`acts ${cards.length > 1 ? '' : 'three'}`}>
          <button
            className={`big ${battle ? 'amber' : over ? 'red' : ''}`}
            disabled={!rights.may(main)}
            onClick={battle ? props.onEndBattle : props.onEndTurn}
          >
            <WaitLabel
              waitsFor={rights.waits(main, whose(player?.name, 'turn'))}
            />
            {battle ? 'END BATTLE' : 'END TURN'}
          </button>
          {cards.map(({ card, played }) => (
            <button
              key={card}
              className="sec hl"
              disabled={played || !may({ kind: 'strategyCardPlayed', card })}
              onClick={() => props.onPlayCard(card)}
            >
              <span className="k">Strategic action</span>
              {played
                ? `${cardName(card)} (${card}) played ✓`
                : `Play ${cardName(card)} (${card}) ▸`}
            </button>
          ))}
          <button
            className="sec bat"
            disabled={!may({ kind: 'battleStarted' })}
            onClick={props.onStartBattle}
          >
            <span className="k">
              {battle ? 'Turn clock stopped' : 'Stops the turn clock'}
            </span>
            ⚔ {battle ? 'Battle running' : 'Start battle'}
          </button>
          <button
            className={`sec ${unplayed.length === 0 ? '' : 'muted'}`}
            disabled={!may({ kind: 'passed' })}
            onClick={pass}
          >
            <span className="k">
              {unplayed.length === 0
                ? 'Out for the round'
                : unplayed.length === 1
                  ? 'Strategy card not played yet'
                  : 'Strategy cards not played yet'}
            </span>
            Pass
          </button>
        </div>
      </div>
      <InitiativeRail
        game={game}
        view={view}
        showCumulative={props.showCumulative}
      />
      {confirm && (
        <Dialog
          title={`Pass before playing ${confirm.unplayed.join(' and ')}?`}
          confirm={{
            label: 'Pass anyway',
            danger: true,
            onConfirm: () => {
              setAsk(null)
              confirm.onPass()
            },
          }}
          onCancel={() => setAsk(null)}
        >
          {confirm.unplayed.length > 1
            ? 'The rules say a player passes only after both strategic actions.'
            : 'The rules say a player passes only after their strategic action.'}{' '}
          Pass anyway if the table agrees.
        </Dialog>
      )}
    </div>
  )
}
