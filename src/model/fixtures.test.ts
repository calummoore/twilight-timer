import { describe, expect, it } from 'vitest'
import { derive } from './derive'
import gameV6 from './fixtures/game-v6.json'
import gameV7 from './fixtures/game-v7.json'
import gameV8 from './fixtures/game-v8.json'
import roomV1 from './fixtures/room-v1.json'
import roomV2 from './fixtures/room-v2.json'
import roomV3 from './fixtures/room-v3.json'
import { parseGame } from './parse'
import { parseRoom } from './room-storage'
import { DEFAULT_CHESS_CLOCK, DEFAULT_EXPANSIONS } from './settings'
import { postGameStats } from './stats'
import { MIN, SEC } from './test-table'
import type { Game } from './types'

/**
 * Stored shapes as their builds wrote them. Each fixture holds the same
 * game, which the test table played on the build of that version: two
 * rounds with a reaction window, a rule check, an undo, the Naalu token, a
 * player who leaves, and a change of the limits. The game of version 7 also
 * moves a seat at the end, and the game of version 8 then has a battle. A version bump keeps the fixture of the old shape,
 * so its upgrade steps run on what a build really stored.
 */

/** The time at which the capturing build read the clocks. */
const AT = 1_700_001_935_000

/** The clocks of the game at AT, as the capturing build showed them. */
const CLOCKS = {
  round: 2,
  phase: 'action',
  gameMs: 31 * MIN + 7 * SEC,
  ruleCheckMs: 2 * MIN,
  turnMs: {
    kira: 5 * MIN + 15 * SEC,
    sam: 4 * MIN + 15 * SEC,
    tom: MIN + 45 * SEC,
    jaz: MIN + 30 * SEC,
    wren: 50 * SEC,
    priya: 40 * SEC,
  },
}

function clocksOf(game: Game | null | undefined) {
  if (!game) throw new Error('no game')
  const view = derive(game, AT)
  const stats = postGameStats(view)
  const turns = stats.players.map((p) => [p.playerId, p.turnMs])
  return {
    round: view.round,
    phase: view.view.phase,
    gameMs: view.gameMs,
    ruleCheckMs: stats.phases.ruleCheckMs,
    turnMs: Object.fromEntries(turns),
  }
}

/** The game in the shape of a build before the chess clock. */
function withoutChessClock(game: Game | null, version: number) {
  const limitsLog = game?.limitsLog.map(({ at, enforce, limits }) => ({
    at,
    enforce,
    limits,
  }))
  return { ...game, version, limitsLog }
}

describe('the stored shapes of older builds', () => {
  it('reads a game of version 6 with its clocks', () => {
    expect(clocksOf(parseGame(gameV6))).toEqual(CLOCKS)
  })

  it('reads a room of version 2 with its game and its devices', () => {
    const room = parseRoom(roomV2)
    expect(room).toMatchObject({ version: 4, revision: 63, creator: null })
    // The build of version 2 kept the expansions on the device.
    expect(room?.setup.expansions).toEqual(DEFAULT_EXPANSIONS)
    expect(room?.members.map((m) => [m.seat, m.admin])).toEqual([
      [null, true],
      ['jaz', false],
      ['kira', true],
    ])
    expect(clocksOf(room?.game)).toEqual(CLOCKS)
  })

  it('reads a room of version 1 in the newest shape', () => {
    const room = parseRoom(roomV1)
    expect(room).toMatchObject({ version: 4, revision: 62, creator: null })
    expect(room?.members).toEqual(parseRoom(roomV2)?.members)
    expect(room?.setup).toEqual(parseRoom(roomV2)?.setup)
    expect(clocksOf(room?.game)).toEqual(CLOCKS)
  })

  it('reads a game of version 6 in the newest shape, with no other change', () => {
    const game = parseGame(gameV6)
    expect(game?.version).toBe(9)
    // The build before seat moves stored version 6, which has the same shape.
    expect(withoutChessClock(game, 6)).toEqual(gameV6)
  })

  it('reads a game of version 7 with its clocks and its moved seat', () => {
    const game = parseGame(gameV7)
    expect(clocksOf(game)).toEqual(CLOCKS)
    expect(game && derive(game, AT).players.map((p) => p.id)).toEqual([
      'jaz',
      'priya',
      'kira',
      'tom',
      'sam',
      'wren',
    ])
    // The build before battles stored version 7, which has the same shape.
    expect(withoutChessClock(game, 7)).toEqual(gameV7)
  })

  it('reads a game of version 8 with its battle and its chess clock off', () => {
    const game = parseGame(gameV8)
    expect(clocksOf(game)).toEqual(CLOCKS)
    expect(game?.actions.at(-1)?.kind).toBe('battleEnded')
    expect(game?.limitsLog.map((c) => c.chessClock)).toEqual([
      DEFAULT_CHESS_CLOCK,
      DEFAULT_CHESS_CLOCK,
    ])
    expect(withoutChessClock(game, 8)).toEqual(gameV8)
  })

  it('reads a room of version 3 with its chess clock off', () => {
    const room = parseRoom(roomV3)
    expect(room).toEqual(parseRoom(roomV2))
    expect(room?.setup.chessClock).toEqual(DEFAULT_CHESS_CLOCK)
  })

  it('holds the same game in every fixture', () => {
    const game = parseGame(gameV6)
    expect(parseRoom(roomV1)?.game).toEqual(game)
    expect(parseRoom(roomV2)?.game).toEqual(game)
  })
})
