import { describe, expect, it } from 'vitest'
import { DEFAULT_CHESS_CLOCK, DEFAULT_SETTINGS } from './settings'
import { postGameStats, roundStats } from './stats'
import {
  LIMITS_ON,
  MIN,
  SEC,
  passAll,
  playStrategy,
  table,
  type Table,
} from './test-table'
import type { ChessClock } from './types'

/** A table with a chess clock of one minute each, after the card picks. */
function chessTable(patch: Partial<ChessClock> = {}, settings = LIMITS_ON) {
  const chessClock = { ...DEFAULT_CHESS_CLOCK, on: true, ms: MIN, ...patch }
  const t = table({ ...settings, chessClock })
  playStrategy(t) // Each pick takes 10 s. Tom has the first turn, then Wren.
  return t
}

const used = (t: Table, id: string) => t.view().chessClock?.usedMs[id]

describe('the chess clock', () => {
  it('counts the picks and the turns of a player, and no battle or pause', () => {
    const t = chessTable()
    t.wait(20 * SEC)
    t.act({ kind: 'battleStarted' })
    t.wait(40 * SEC)
    expect(used(t, 'tom')).toBe(30 * SEC)
    t.act({ kind: 'battleEnded' })
    t.pause()
    t.wait(5 * MIN)
    t.resume()
    t.wait(5 * SEC)
    expect(used(t, 'tom')).toBe(35 * SEC)
    expect(used(t, 'wren')).toBe(10 * SEC)
    expect(t.view().timer).toMatchObject({
      elapsedMs: 25 * SEC,
      chess: { usedMs: 35 * SEC, totalMs: MIN },
    })
  })

  it('gives the time back after an undo', () => {
    const t = chessTable()
    t.wait(20 * SEC)
    t.act({ kind: 'turnEnded' })
    t.wait(15 * SEC)
    t.undo()
    expect(used(t, 'tom')).toBe(30 * SEC)
    expect(used(t, 'wren')).toBe(10 * SEC)
  })

  it('leaves the picks out when the table chose so', () => {
    const t = chessTable({ picks: false })
    t.wait(20 * SEC)
    expect(used(t, 'tom')).toBe(20 * SEC)
    expect(used(t, 'wren')).toBeUndefined()
  })

  it('charges each player in a reaction window until they mark done, when the table chose so', () => {
    const play = (reactions: boolean) => {
      const t = chessTable({ reactions })
      t.act({ kind: 'strategyCardPlayed', card: 1 }) // Tom plays Leadership
      t.wait(15 * SEC)
      t.act({ kind: 'reactionDone', playerId: 'wren' })
      t.wait(10 * SEC)
      return [used(t, 'tom'), used(t, 'wren'), used(t, 'jaz')]
    }
    expect(play(true)).toEqual([10 * SEC, 25 * SEC, 35 * SEC])
    expect(play(false)).toEqual([10 * SEC, 10 * SEC, 10 * SEC])
  })

  it('counts the votes unless the table chose not to', () => {
    const vote = (votes: boolean) => {
      const t = chessTable({ votes })
      t.act({ kind: 'custodiansSet', removed: true })
      passAll(t)
      t.act({ kind: 'phaseStepped' })
      t.act({ kind: 'votingOpened' })
      t.wait(20 * SEC) // Kira votes first, on the left of speaker Jaz.
      return { used: used(t, 'kira'), limitMs: t.view().timer?.limitMs }
    }
    expect(vote(true)).toEqual({ used: 30 * SEC, limitMs: null })
    // A vote that the chess clock leaves out keeps its own limit.
    expect(vote(false)).toEqual({ used: 10 * SEC, limitMs: MIN })
  })

  it('takes the place of the turn limit, and keeps the window limit', () => {
    const t = chessTable()
    expect(t.view().timer?.limitMs).toBeNull()
    t.act({ kind: 'strategyCardPlayed', card: 1 })
    expect(t.view().timer).toMatchObject({ limitMs: 2 * MIN, chess: null })
  })

  it('counts the time before the table turned it on', () => {
    const t = table(DEFAULT_SETTINGS)
    playStrategy(t)
    t.wait(20 * SEC)
    expect(t.view()).toMatchObject({
      chessClock: null,
      timer: { chess: null },
    })
    t.setChessClock({ on: true })
    expect(used(t, 'tom')).toBe(30 * SEC)
  })

  it('adds the time past the clock to the overtime of its round and the game', () => {
    const t = chessTable()
    t.wait(70 * SEC) // Tom used 80 s of 60 s.
    passAll(t)
    t.act({ kind: 'phaseStepped' })
    t.act({ kind: 'phaseStepped' })
    playStrategy(t) // Each player picks for 10 s more, so Tom is 30 s over.
    const view = t.view()
    const clock = view.chessClock?.clock ?? null
    const round = (n: number) => roundStats(view.entries, n, [], clock)
    expect(round(1)).toMatchObject({ overtimeMs: 20 * SEC, overLimitCount: 1 })
    expect(round(2)).toMatchObject({ overtimeMs: 10 * SEC, overLimitCount: 1 })
    const stats = postGameStats(view)
    expect(stats).toMatchObject({ overtimeMs: 30 * SEC, overLimitCount: 1 })
    expect(stats.players.find((p) => p.playerId === 'tom')).toMatchObject({
      overLimitCount: 1,
      limitOvertimeMs: 30 * SEC,
      // The last 10 s are a pick, not a turn.
      turnOvertimeMs: 20 * SEC,
    })
  })

  it('counts no overtime twice when the table turns it on during a game', () => {
    const t = table(LIMITS_ON)
    playStrategy(t)
    t.wait(10 * MIN) // Tom is 7 minutes past the turn limit of 3 minutes.
    t.act({ kind: 'turnEnded' })
    expect(postGameStats(t.view()).overtimeMs).toBe(7 * MIN)
    t.setChessClock({ on: true, ms: 5 * MIN })
    // Tom used 10 s for the pick and 10 minutes for the turn.
    expect(postGameStats(t.view())).toMatchObject({
      overtimeMs: 5 * MIN + 10 * SEC,
      overLimitCount: 1,
    })
  })
})
