import { describe, expect, it } from 'vitest'
import { derive } from './derive'
import gameV6 from './fixtures/game-v6.json'
import gameV7 from './fixtures/game-v7.json'
import roomV1 from './fixtures/room-v1.json'
import roomV2 from './fixtures/room-v2.json'
import { parseGame } from './parse'
import { parseRoom } from './room-storage'
import { DEFAULT_EXPANSIONS } from './settings'
import { postGameStats } from './stats'
import { MIN, SEC, tableFrom } from './test-table'
import type { Game } from './types'

/**
 * Stored shapes as their builds wrote them. The fixtures of the game of
 * version 6 and of the rooms hold the same game, which the test table played
 * on the build of that version: two rounds with a reaction window, a rule
 * check, an undo, the Naalu token, a player who leaves, and a change of the
 * limits. The fixture of version 7 holds an agenda phase. A version bump
 * keeps the fixture of the old shape, so its upgrade steps run on what a
 * build really stored.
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

/**
 * The time at which the capturing build of version 7 read the clocks. The
 * table of that game seats Sam as the Nekro Virus and Wren as the Argent
 * Flight. The build voted in the order around the table: agenda 1, a vote
 * that was undone, and a seat move in the vote, then agenda 2 in its vote.
 */
const AGENDA_AT = 1_700_000_742_000

/** The agenda phase at AGENDA_AT, as the capturing build showed it. */
const AGENDA = {
  round: 1,
  gameMs: 12 * MIN + 17 * SEC,
  timer: { kind: 'vote', playerId: 'sam', elapsedMs: 7 * SEC },
  agenda: 2,
  stage: 'voting',
  voters: [
    ['kira', 'done', 14 * SEC],
    ['tom', 'done', 9 * SEC],
    ['sam', 'now', null],
    ['wren', 'waiting', null],
    ['priya', 'waiting', null],
    ['jaz', 'waiting', null],
  ],
  discussionMs: 2 * MIN,
  entries: [
    ['discussion', 1, null, 3 * MIN],
    ['vote', 1, 'kira', 20 * SEC],
    ['vote', 1, 'tom', 35 * SEC],
    ['vote', 1, 'priya', 15 * SEC],
    ['vote', 1, 'sam', 30 * SEC],
    ['vote', 1, 'wren', 12 * SEC],
    ['vote', 1, 'priya', 18 * SEC],
    ['vote', 1, 'jaz', 22 * SEC],
    ['table', 1, null, 40 * SEC],
    ['discussion', 2, null, 2 * MIN],
    ['vote', 2, 'kira', 14 * SEC],
    ['vote', 2, 'tom', 9 * SEC],
    ['vote', 2, 'sam', 7 * SEC],
  ],
}

function agendaOf(game: Game | null) {
  if (!game) throw new Error('no game')
  const view = derive(game, AGENDA_AT)
  const v = view.view
  if (v.phase !== 'agenda') throw new Error('not in the agenda phase')
  const { kind, playerId, elapsedMs } = view.timer ?? {}
  return {
    round: view.round,
    gameMs: view.gameMs,
    timer: { kind, playerId, elapsedMs },
    agenda: v.agenda,
    stage: v.stage,
    voters: v.voters.map((r) => [r.playerId, r.state, r.durationMs]),
    discussionMs: v.discussionMs,
    entries: view.entries
      .filter((e) => e.phase === 'agenda')
      .map((e) => [e.kind, e.agenda, e.playerId, e.durationMs]),
  }
}

describe('the stored shapes of older builds', () => {
  it('reads a game of version 6 with its clocks', () => {
    expect(clocksOf(parseGame(gameV6))).toEqual(CLOCKS)
  })

  it('reads a game of version 7 with its agenda clocks and its voters', () => {
    expect(agendaOf(parseGame(gameV7))).toEqual(AGENDA)
  })

  it('finishes the vote of a version 7 game with the taps of this build', () => {
    const game = parseGame(gameV7)
    if (!game) throw new Error('no game')
    const t = tableFrom(game, AGENDA_AT)
    // The older build kept no outcome kind, so the table sets it in the vote.
    expect(t.act({ kind: 'outcomeKindSet', outcomeKind: 'forAgainst' })).toBe(
      true,
    )
    for (const id of ['sam', 'wren', 'priya', 'jaz']) {
      t.wait(5 * SEC)
      const ballot = {
        kind: 'votes',
        outcome: { kind: 'for' },
        votes: 3,
      } as const
      expect(t.act({ kind: 'voteCast', playerId: id, ballot }), id).toBe(true)
    }
    t.wait(10 * SEC)
    expect(t.act({ kind: 'agendaResolved', outcome: { kind: 'for' } })).toBe(
      true,
    )
    const view = t.view()
    expect(view.view.phase).toBe('summary')
    const agendaMs = view.entries
      .filter((e) => e.phase === 'agenda')
      .reduce((ms, e) => ms + e.durationMs, 0)
    // Agenda 1 took 6:12. Agenda 2 took 2:30 before AGENDA_AT, then 0:30.
    expect(agendaMs).toBe(6 * MIN + 12 * SEC + 2 * MIN + 30 * SEC + 30 * SEC)
  })

  it('reads a room of version 2 with its game and its devices', () => {
    const room = parseRoom(roomV2)
    expect(room).toMatchObject({ version: 3, revision: 63, creator: null })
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
    expect(room).toMatchObject({ version: 3, revision: 62, creator: null })
    expect(room?.members).toEqual(parseRoom(roomV2)?.members)
    expect(room?.setup).toEqual(parseRoom(roomV2)?.setup)
    expect(clocksOf(room?.game)).toEqual(CLOCKS)
  })

  it('reads games of versions 6 and 7 as version 8, with older agenda taps', () => {
    // Version 7 has the shape of version 6. Their agenda taps kept no voter,
    // no ballot, and no outcome, and their votes followed the table order.
    for (const older of [gameV6, gameV7]) {
      const actions = older.actions.map((a) =>
        a.kind === 'voteCast'
          ? { ...a, playerId: null, ballot: null }
          : a.kind === 'agendaResolved'
            ? { ...a, outcome: null }
            : a,
      )
      expect(parseGame(older)).toEqual({
        ...older,
        version: 8,
        factionVoteRules: false,
        actions,
      })
    }
  })

  it('holds the same game in every fixture', () => {
    const game = parseGame(gameV6)
    expect(parseRoom(roomV1)?.game).toEqual(game)
    expect(parseRoom(roomV2)?.game).toEqual(game)
  })
})
