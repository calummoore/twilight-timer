import { factionName } from '../../model/factions'
import { cardName } from '../../model/rules'
import type { GameView, PhaseView } from '../../model/view'
import { pc } from '../colour'
import { clock, plural, timerText } from '../format'

type ActionView = Extract<PhaseView, { phase: 'action' }>

export function InitiativeRail(props: {
  game: GameView
  view: ActionView
  showCumulative: boolean
}) {
  const { game, view } = props
  // With a chess clock, each row shows the time left in place of the total.
  const chess = game.chessClock
  const byId = new Map(game.players.map((p) => [p.id, p]))
  const turnMs =
    view.reaction?.turnMs ??
    view.battle?.turnMs ??
    (game.timer?.kind === 'turn' ? game.timer.elapsedMs : 0)
  return (
    <div className="rail">
      <div className="rail-h">
        <span className="t">
          {chess && props.showCumulative
            ? 'Initiative · time left'
            : 'Initiative · set by strategy card'}
        </span>
        <span className="c">
          {view.passedCount} of {view.rail.length} passed
        </span>
      </div>
      <div className="rail-b">
        {view.rail.map((row) => {
          const player = byId.get(row.playerId)
          const active = row.state === 'active'
          const left =
            chess &&
            props.showCumulative &&
            timerText(chess.usedMs[row.playerId] ?? 0, chess.clock.ms, true)
          return (
            <div
              key={row.playerId}
              className={`row ${row.state}`}
              style={pc(player?.colour)}
            >
              {active && <b className="chip now">Turn</b>}
              {row.state === 'passed' && <b className="chip pass">Passed</b>}
              <div className="in num">{row.initiative}</div>
              <div className="who">
                <div className="nm">
                  <i />
                  {player?.name}
                </div>
                <div className="fc">
                  {row.cards.map(({ card, played }) => (
                    <span
                      key={card}
                      className={`sccard ${played ? 'used' : ''}`}
                    >
                      {played ? '✓ ' : ''}
                      {cardName(card)}
                    </span>
                  ))}
                  <span className="fn">
                    {player && factionName(player.factionId)}
                  </span>
                </div>
              </div>
              <div className="tm">
                <div className={`a num ${left && left.over ? 'out' : ''}`}>
                  {props.showCumulative
                    ? left
                      ? left.text
                      : clock(row.totalMs)
                    : active
                      ? clock(turnMs)
                      : ''}
                </div>
                <div className="b num">
                  {active
                    ? `this turn ${clock(turnMs)}`
                    : left
                      ? left.over
                        ? 'over'
                        : 'left'
                      : plural(row.turns, 'turn')}
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <div className="rail-f">
        <span>
          <span className="sccard" style={{ marginRight: 5 }}>
            Card
          </span>
          still to play
        </span>
        <span>
          <span className="sccard used" style={{ marginRight: 5 }}>
            ✓ Card
          </span>
          already played
        </span>
      </div>
    </div>
  )
}
