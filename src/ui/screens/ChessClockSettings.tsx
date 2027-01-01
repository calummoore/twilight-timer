import type { ChessClock } from '../../model/types'
import { DurationStepper, Toggle } from '../controls'

const MIN = 60_000

/** What uses a player's time next to their turns, which always do. */
const USES: {
  key: 'picks' | 'votes' | 'reactions'
  label: string
  about: string
}[] = [
  {
    key: 'picks',
    label: 'Strategy picks',
    about: 'The clock runs while the player picks a card.',
  },
  {
    key: 'votes',
    label: 'Agenda votes',
    about: 'The clock runs while the player votes.',
  },
  {
    key: 'reactions',
    label: 'Reaction windows',
    about:
      'The clock runs until the player marks done. Several clocks can run at once.',
  },
]

/**
 * The chess clock of the game: its switch, and while it is on, the time of
 * each player and what uses it.
 */
export function ChessClockSettings(props: {
  clock: ChessClock
  disabled: boolean
  onChange: (clock: ChessClock) => void
}) {
  const { clock, disabled } = props
  const set = (patch: Partial<ChessClock>) =>
    props.onChange({ ...clock, ...patch })
  return (
    <>
      <div className="master">
        <div style={{ flex: 1 }}>
          <div className="lb">Chess clock</div>
          <div className="ds">
            Each player gets one total time for the whole game.
          </div>
        </div>
        <Toggle
          label="Chess clock"
          on={clock.on}
          disabled={disabled}
          onChange={(on) => set({ on })}
        />
      </div>
      {clock.on && (
        <div className="pnl chess-set" style={{ marginBottom: 16 }}>
          <div className="pnl-h">Player clocks</div>
          <div className="set-row">
            <div className="txt">
              <div className="lb">Time for each player</div>
              <div className="ds">
                Runs during the player’s turns. Battles stop it.
              </div>
            </div>
            <div className="ctl">
              <DurationStepper
                label="Time for each player"
                ms={clock.ms}
                stepMs={5 * MIN}
                minMs={5 * MIN}
                maxMs={300 * MIN}
                disabled={disabled}
                onChange={(ms) => set({ ms })}
              />
            </div>
          </div>
          {USES.map(({ key, label, about }) => (
            <div key={key} className={`set-row ${clock[key] ? '' : 'off'}`}>
              <div className="txt">
                <div className="lb">{label}</div>
                <div className="ds">{about}</div>
              </div>
              <div className="ctl" />
              <Toggle
                label={`${label} use the chess clock`}
                on={clock[key]}
                disabled={disabled}
                onChange={(on) => set({ [key]: on })}
              />
            </div>
          ))}
        </div>
      )}
    </>
  )
}
