import type { GameStats } from '../../model/stats'
import { clock, percent } from '../format'

/** Where the game went: one bar for each part of the game time. */
export function PhaseTimes({ stats }: { stats: GameStats }) {
  const phases = [
    {
      label: 'Action phase — own turns',
      ms: stats.phases.turnsMs,
      colour: 'var(--c-blue)',
    },
    {
      label: 'Reaction windows',
      ms: stats.phases.reactionMs,
      colour: '#2a4f70',
    },
    {
      label: 'Battles',
      ms: stats.phases.battleMs,
      colour: 'var(--c-orange)',
    },
    {
      label: 'Agenda phase',
      ms: stats.phases.agendaMs,
      colour: 'var(--c-purple)',
    },
    {
      label: 'Status phase',
      ms: stats.phases.statusMs,
      colour: 'var(--c-green)',
    },
    {
      label: 'Strategy phase',
      ms: stats.phases.strategyMs,
      colour: 'var(--c-yellow)',
    },
    {
      label: 'Rule checks',
      ms: stats.phases.ruleCheckMs,
      colour: 'var(--accent)',
    },
    {
      label: 'Between rounds',
      ms: stats.phases.betweenMs,
      colour: 'var(--line2)',
    },
  ]

  return (
    <div className="pnl">
      <div className="pnl-h">Where the game went</div>
      <div style={{ padding: '16px 18px' }}>
        {phases.map((x) => (
          <div key={x.label} style={{ marginBottom: 13 }}>
            <div className="phase-line">
              <span>{x.label}</span>
              <b className="num">{clock(x.ms)}</b>
            </div>
            <div className="track" style={{ height: 9 }}>
              <u
                style={{
                  width: percent(x.ms, stats.totalMs),
                  background: x.colour,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
