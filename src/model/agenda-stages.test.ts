import { describe, expect, it } from 'vitest'
import type { AgendaStage, Outcome, Resolution } from './agenda'
import { foldGame } from './fold'
import {
  AGAINST,
  FOR,
  agenda,
  agendaTable,
  openVoting,
  other,
  player,
  votes,
} from './test-agenda'
import {
  MIN,
  SEC,
  T0,
  olderVoteTable,
  playToAgenda,
  type Table,
} from './test-table'
import type { Action } from './types'

/** Seats, clockwise: Jaz, Kira, Tom, Priya, Sam, Wren. Jaz is the speaker. */

const DISCARDED: Resolution = { kind: 'discarded' }
const LAW = other('Minister of Commerce')

const kind = (t: Table, outcomeKind: 'forAgainst' | 'electPlayer') =>
  t.act({ kind: 'outcomeKindSet', outcomeKind })

describe('the stages of an agenda', () => {
  it('moves from Reveal through Discuss and Riders and cards to the vote', () => {
    const t = agendaTable()
    expect(agenda(t)).toMatchObject({
      agenda: 1,
      vote: 1,
      stage: 'reveal',
      outcomeKind: null,
    })
    expect(t.act({ kind: 'ridersOpened' })).toBe(false)
    expect(t.act({ kind: 'votingOpened' })).toBe(false)
    expect(kind(t, 'forAgainst')).toBe(true)
    expect(agenda(t)).toMatchObject({
      stage: 'discuss',
      outcomeKind: 'forAgainst',
    })
    expect(t.act({ kind: 'votingOpened' })).toBe(false)
    expect(t.act({ kind: 'ridersOpened' })).toBe(true)
    expect(agenda(t).stage).toBe('riders')
    expect(t.act({ kind: 'ridersOpened' })).toBe(false)
    expect(t.act({ kind: 'votingOpened' })).toBe(true)
    expect(agenda(t)).toMatchObject({ stage: 'voting', skippedStages: [] })
    expect(t.act({ kind: 'votingOpened' })).toBe(false)
  })

  it('changes the outcome kind until voting opens', () => {
    const t = agendaTable()
    kind(t, 'forAgainst')
    expect(kind(t, 'electPlayer')).toBe(true) // a mis-tap
    expect(agenda(t)).toMatchObject({
      stage: 'discuss',
      outcomeKind: 'electPlayer',
    })
    expect(kind(t, 'electPlayer')).toBe(false)
    t.act({ kind: 'ridersOpened' })
    expect(kind(t, 'forAgainst')).toBe(true)
    expect(agenda(t).stage).toBe('riders')
    t.act({ kind: 'votingOpened' })
    expect(kind(t, 'electPlayer')).toBe(false)
    expect(agenda(t).outcomeKind).toBe('forAgainst')
  })

  it('sets a missing outcome kind in Resolve, for an agenda with no vote', () => {
    const t = agendaTable()
    t.act({ kind: 'resolveOpened' })
    expect(kind(t, 'electPlayer')).toBe(true)
    expect(agenda(t)).toMatchObject({
      stage: 'resolving',
      outcomeKind: 'electPlayer',
    })
    expect(kind(t, 'forAgainst')).toBe(false)
    expect(t.act({ kind: 'agendaResolved', outcome: player('kira') })).toBe(
      true,
    )
  })

  it('runs one discussion entry from Reveal to Open voting', () => {
    const t = agendaTable()
    t.wait(30 * SEC)
    kind(t, 'forAgainst')
    t.wait(2 * MIN)
    t.act({ kind: 'ridersOpened' })
    t.wait(45 * SEC)
    expect(agenda(t).discussionMs).toBe(3 * MIN + 15 * SEC)
    t.act({ kind: 'votingOpened' })
    t.wait(10 * SEC)
    const view = t.view()
    expect(view.entries.filter((e) => e.phase === 'agenda')).toMatchObject([
      { kind: 'discussion', vote: 1, durationMs: 3 * MIN + 15 * SEC },
      { kind: 'vote', playerId: 'wren', durationMs: 10 * SEC, running: true },
    ])
    const total = view.entries.reduce((sum, e) => sum + e.durationMs, 0)
    expect(total).toBe(view.gameMs)
  })

  it('goes to Resolve now from every stage before it, on the table clock', () => {
    const cases: [AgendaStage, (t: Table) => void, string, AgendaStage[]][] = [
      ['reveal', () => {}, 'discussion', ['discuss', 'riders', 'voting']],
      [
        'discuss',
        (t) => kind(t, 'forAgainst'),
        'discussion',
        ['riders', 'voting'],
      ],
      [
        'riders',
        (t) => {
          kind(t, 'forAgainst')
          t.act({ kind: 'ridersOpened' })
        },
        'discussion',
        ['voting'],
      ],
      ['voting', (t) => openVoting(t), 'vote', []],
    ]
    for (const [stage, reach, closed, skippedStages] of cases) {
      const t = agendaTable()
      reach(t)
      t.wait(20 * SEC)
      expect(t.act({ kind: 'resolveOpened' }), stage).toBe(true)
      t.wait(5 * SEC)
      expect(agenda(t), stage).toMatchObject({
        stage: 'resolving',
        skippedStages,
      })
      expect(t.view().entries.slice(-2), stage).toMatchObject([
        { kind: closed, durationMs: 20 * SEC, running: false },
        { kind: 'table', durationMs: 5 * SEC, running: true },
      ])
      expect(t.act({ kind: 'resolveOpened' }), stage).toBe(false)
    }
  })

  it('keeps an outcome of the kind with Resolve, from every stage', () => {
    const cases: [AgendaStage, (t: Table) => void, Outcome[], Resolution][] = [
      ['reveal', () => {}, [FOR], DISCARDED],
      ['discuss', (t) => kind(t, 'forAgainst'), [player('kira'), LAW], FOR],
      [
        'riders',
        (t) => {
          kind(t, 'electPlayer')
          t.act({ kind: 'ridersOpened' })
        },
        [FOR, player('zed')],
        player('sam'),
      ],
      [
        'voting',
        (t) => openVoting(t, 'electOther'),
        [other('  '), AGAINST],
        LAW,
      ],
      [
        'resolving',
        (t) => {
          openVoting(t)
          t.act({ kind: 'resolveOpened' })
        },
        [LAW],
        AGAINST,
      ],
    ]
    for (const [stage, reach, wrong, outcome] of cases) {
      const t = agendaTable()
      reach(t)
      for (const w of wrong) {
        expect(t.act({ kind: 'agendaResolved', outcome: w }), stage).toBe(false)
      }
      expect(t.act({ kind: 'agendaResolved', outcome }), stage).toBe(true)
      expect(agenda(t), stage).toMatchObject({ agenda: 2, stage: 'reveal' })
    }
  })

  it('takes no vote of an older build in a new game, also in its vote', () => {
    const t = agendaTable()
    openVoting(t)
    const at = T0 + 60 * MIN
    const older: Action[] = [
      { kind: 'voteCast', playerId: null, ballot: null, at },
      { kind: 'agendaResolved', outcome: null, at },
    ]
    const actions = [...t.game.actions, ...older]
    const n = t.game.actions.length
    expect(foldGame({ ...t.game, actions }).rejected).toEqual([n, n + 1])
    const game = { ...t.game, factionVoteRules: false, actions }
    expect(foldGame(game).rejected).toEqual([])
  })

  it('plays a whole agenda with the taps of this build in an older game', () => {
    const t = olderVoteTable()
    playToAgenda(t)
    openVoting(t)
    // The order around the table: no faction rule acts in an older game.
    for (const id of ['kira', 'tom', 'priya', 'sam', 'wren', 'jaz']) {
      t.wait(5 * SEC)
      expect(
        t.act({ kind: 'voteCast', playerId: id, ballot: votes(FOR, 2) }),
      ).toBe(true)
    }
    expect(agenda(t).count.leader).toEqual(FOR)
    t.wait(10 * SEC)
    expect(t.act({ kind: 'agendaResolved', outcome: FOR })).toBe(true)
    expect(agenda(t)).toMatchObject({ agenda: 2, stage: 'reveal' })
  })

  it('takes the taps of an older build only in an older game', () => {
    const t = agendaTable()
    const at = T0 + 60 * MIN
    const older: Action[] = [
      { kind: 'votingOpened', at },
      { kind: 'voteCast', playerId: null, ballot: null, at },
      { kind: 'agendaResolved', outcome: null, at },
    ]
    const actions = [...t.game.actions, ...older]
    const n = t.game.actions.length
    expect(foldGame({ ...t.game, actions }).rejected).toEqual([n, n + 1, n + 2])
    const game = { ...t.game, factionVoteRules: false, actions }
    expect(foldGame(game).rejected).toEqual([])
  })
})
