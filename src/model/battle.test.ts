import { describe, expect, it } from 'vitest'
import { gameStats, roundStats } from './stats'
import {
  LIMITS_ON,
  MIN,
  PLAYERS,
  SEC,
  playStrategy,
  table,
  type Table,
} from './test-table'

const IDS = PLAYERS.map((p) => p.id)

/** Tom takes the first turn, and starts a battle after 1:00 of it. */
function battleTable(settings = LIMITS_ON) {
  const t = table(settings)
  playStrategy(t)
  t.wait(MIN)
  t.act({ kind: 'battleStarted' })
  return t
}

function actionEntries(t: Table) {
  return t.view().entries.filter((e) => e.phase === 'action')
}

function total(t: Table): number {
  return t.view().entries.reduce((sum, e) => sum + e.durationMs, 0)
}

describe('a battle in a turn', () => {
  it('stops the turn clock, and runs its own clock with no limit', () => {
    const t = battleTable()
    t.wait(10 * MIN) // the turn limit is 3:00
    const view = t.view()
    expect(view.timer).toMatchObject({
      kind: 'battle',
      playerId: 'tom',
      elapsedMs: 10 * MIN,
      limitMs: null,
    })
    expect(view.view).toMatchObject({
      activeId: 'tom',
      battle: { elapsedMs: 10 * MIN, turnMs: MIN },
    })
    expect(
      view.view.phase === 'action' &&
        view.view.rail.find((row) => row.playerId === 'tom')?.totalMs,
    ).toBe(MIN)
    expect(view.entries.some((e) => e.overtimeMs > 0)).toBe(false)
    expect(total(t)).toBe(view.gameMs)
  })

  it('resumes the turn clock at the end, also after a second battle', () => {
    const t = table(LIMITS_ON)
    playStrategy(t)
    const key = t.view().timer?.key
    t.wait(MIN)
    t.act({ kind: 'battleStarted' })
    t.wait(5 * MIN)
    t.act({ kind: 'battleEnded' })
    t.wait(20 * SEC)
    // The same key, so the alarm of a turn sounds once, also after a battle.
    expect(t.view().timer).toMatchObject({
      key,
      kind: 'turn',
      elapsedMs: 80 * SEC,
    })
    expect(t.view().view).toMatchObject({ turnNumber: 1, battle: null })
    t.act({ kind: 'battleStarted' })
    t.wait(2 * MIN)
    t.act({ kind: 'battleEnded' })
    t.wait(10 * SEC)
    t.act({ kind: 'turnEnded' })
    expect(actionEntries(t)).toMatchObject([
      { kind: 'battle', playerId: 'tom', durationMs: 5 * MIN },
      { kind: 'battle', playerId: 'tom', durationMs: 2 * MIN },
      { kind: 'turn', playerId: 'tom', durationMs: 90 * SEC, overtimeMs: 0 },
      { kind: 'turn', playerId: 'wren', durationMs: 0, running: true },
    ])
    expect(total(t)).toBe(t.view().gameMs)
  })

  it('refuses the end of the turn and a second start while it runs', () => {
    const t = battleTable()
    expect(t.act({ kind: 'turnEnded' })).toBe(false)
    expect(t.act({ kind: 'passed' })).toBe(false)
    expect(t.act({ kind: 'strategyCardPlayed', card: 1 })).toBe(false)
    expect(t.act({ kind: 'battleStarted' })).toBe(false)
    expect(t.act({ kind: 'battleEnded' })).toBe(true)
    expect(t.act({ kind: 'turnEnded' })).toBe(true)
  })

  it('starts only in a running turn, and ends only when one runs', () => {
    const t = table()
    expect(t.act({ kind: 'battleStarted' })).toBe(false) // a strategy pick
    playStrategy(t)
    expect(t.act({ kind: 'battleEnded' })).toBe(false)
    t.act({ kind: 'strategyCardPlayed', card: 1 })
    expect(t.act({ kind: 'battleStarted' })).toBe(false) // a reaction window
  })

  it('stops with the pause, as every clock does', () => {
    const t = battleTable()
    t.wait(MIN)
    t.pause()
    t.wait(5 * MIN)
    t.resume()
    t.wait(MIN)
    expect(t.view().timer).toMatchObject({ kind: 'battle', elapsedMs: 2 * MIN })
  })
})

describe('undo of a battle', () => {
  it('returns to the turn clock at the start', () => {
    const t = battleTable()
    t.wait(5 * MIN)
    t.undo()
    expect(t.view().timer).toMatchObject({ kind: 'turn', elapsedMs: MIN })
    expect(t.view().view).toMatchObject({ battle: null })
  })

  it('returns to the battle clock at the end', () => {
    const t = battleTable()
    t.wait(5 * MIN)
    t.act({ kind: 'battleEnded' })
    t.wait(30 * SEC)
    t.undo()
    expect(t.view().view).toMatchObject({
      battle: { elapsedMs: 5 * MIN, turnMs: MIN },
    })
  })
})

describe('a battle that the game cuts short', () => {
  it('ends with the turn when the active player leaves', () => {
    const t = battleTable()
    t.wait(5 * MIN)
    t.act({ kind: 'playerRemoved', playerId: 'tom' })
    expect(actionEntries(t)).toMatchObject([
      { kind: 'battle', playerId: 'tom', durationMs: 5 * MIN },
      { kind: 'turn', playerId: 'tom', durationMs: MIN, running: false },
      { kind: 'turn', playerId: 'wren', running: true },
    ])
    expect(t.act({ kind: 'battleStarted' })).toBe(true)
  })

  it('runs on when another player leaves', () => {
    const t = battleTable()
    t.wait(5 * MIN)
    t.act({ kind: 'playerRemoved', playerId: 'wren' })
    expect(t.view().view).toMatchObject({
      activeId: 'tom',
      battle: { elapsedMs: 5 * MIN, turnMs: MIN },
    })
  })

  it('keeps the battle and its turn when the game ends', () => {
    const t = battleTable()
    t.wait(5 * MIN)
    t.act({ kind: 'gameEnded' })
    expect(actionEntries(t)).toMatchObject([
      { kind: 'battle', durationMs: 5 * MIN, running: false },
      { kind: 'turn', durationMs: MIN, running: false },
    ])
    expect(total(t)).toBe(t.view().gameMs)
  })
})

describe('battles in the stats', () => {
  it('count apart from the turns, and in the length of the round', () => {
    const t = battleTable()
    t.wait(5 * MIN)
    t.act({ kind: 'battleEnded' })
    t.act({ kind: 'turnEnded' })
    t.wait(30 * SEC) // Wren
    t.act({ kind: 'battleStarted' })
    t.wait(3 * MIN)
    t.act({ kind: 'gameEnded' })
    const { entries } = t.view()
    expect(roundStats(entries, 1, IDS)).toMatchObject({
      actionMs: 90 * SEC,
      battleMs: 8 * MIN,
      battleCount: 2,
      lengthMs: 10 * MIN + 30 * SEC, // one minute of picks
    })
    const stats = gameStats(entries, IDS)
    expect(stats).toMatchObject({
      totalMs: 10 * MIN + 30 * SEC,
      turns: 2,
      battleCount: 2,
      averageTurnMs: 45 * SEC,
      phases: { turnsMs: 90 * SEC, battleMs: 8 * MIN },
    })
    expect(stats.longestTurns[0]).toMatchObject({ durationMs: MIN })
    expect(stats.players.slice(0, 3)).toMatchObject([
      { playerId: 'tom', turnMs: MIN, worstMs: MIN, battleMs: 5 * MIN },
      { playerId: 'wren', turnMs: 30 * SEC, battleMs: 3 * MIN },
      { battleMs: 0 },
    ])
  })
})
