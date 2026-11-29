import { describe, expect, it } from 'vitest'
import {
  FOR,
  agenda,
  agendaTable,
  cast,
  openVoting,
  other,
  votes,
  voters,
} from './test-agenda'
import { MIN, SEC, type Table } from './test-table'

/**
 * Seats, clockwise: Jaz, Kira, Tom, Priya, Sam, Wren. Jaz is the speaker.
 * Wren, the Argent Flight, votes first. Sam, the Nekro Virus, does not vote.
 */

const LAW = other('Minister of Commerce')

const kind = (t: Table, outcomeKind: 'forAgainst' | 'electPlayer') =>
  t.act({ kind: 'outcomeKindSet', outcomeKind })

describe('a new vote on the same agenda number', () => {
  it('replaces the agenda before the vote, with a new discussion entry', () => {
    const t = agendaTable()
    kind(t, 'electPlayer')
    t.act({ kind: 'voterSkipped', playerId: 'kira', skipped: true })
    t.act({ kind: 'voterSkipped', playerId: 'sam', skipped: false })
    t.act({ kind: 'voterMoved', playerId: 'tom', place: 'next' })
    t.act({ kind: 'ridersOpened' })
    t.wait(3 * MIN)
    expect(t.act({ kind: 'agendaReplaced' })).toBe(true)
    t.wait(20 * SEC)
    expect(agenda(t)).toMatchObject({
      agenda: 1,
      vote: 1,
      stage: 'reveal',
      outcomeKind: null,
      discussionMs: 20 * SEC,
    })
    // The faction rules apply again, and the taps of the table are gone.
    expect(voters(t)).toEqual([
      ['wren', 'waiting'],
      ['kira', 'waiting'],
      ['tom', 'waiting'],
      ['priya', 'waiting'],
      ['jaz', 'waiting'],
      ['sam', 'skipped'],
    ])
    // The old agenda keeps its discussion time.
    const talks = t.view().entries.filter((e) => e.kind === 'discussion')
    expect(talks).toMatchObject([
      { agenda: 1, durationMs: 3 * MIN, running: false },
      { agenda: 1, durationMs: 20 * SEC, running: true },
    ])
    openVoting(t)
    expect(t.act({ kind: 'agendaReplaced' })).toBe(false)
  })

  it('votes again on the law of an Elect Other vote, with a new vote number', () => {
    const t = agendaTable()
    openVoting(t, 'electOther')
    cast(t, votes(LAW, 6)) // Wren
    t.act({ kind: 'voterSkipped', playerId: 'tom', skipped: true })
    t.act({ kind: 'resolveOpened' })
    const again = {
      kind: 'votedAgain',
      outcome: other(' Minister of Commerce '),
    } as const
    expect(t.act(again)).toBe(true)
    expect(agenda(t)).toMatchObject({
      agenda: 1,
      vote: 2,
      stage: 'reveal',
      outcomeKind: null,
      revoteOn: LAW,
      count: { totals: [], leader: null, abstains: 0 },
    })
    // The skips are cleared, and each vote keeps its own entries.
    expect(voters(t).map(([id, state]) => `${id} ${state}`)).toEqual([
      'wren waiting',
      'kira waiting',
      'tom waiting',
      'priya waiting',
      'jaz waiting',
      'sam skipped',
    ])
    const agendaEntries = t.view().entries.filter((e) => e.phase === 'agenda')
    expect(agendaEntries.map((e) => [e.kind, e.playerId, e.vote])).toEqual([
      ['discussion', null, 1],
      ['vote', 'wren', 1],
      ['vote', 'kira', 1],
      ['table', null, 1],
      ['discussion', null, 2],
    ])
    // The extra vote does not count toward the two agendas of the round.
    kind(t, 'forAgainst')
    t.act({ kind: 'agendaResolved', outcome: FOR })
    expect(agenda(t)).toMatchObject({ agenda: 2, vote: 1 })
  })

  it('votes again only in Resolve, after an Elect Other vote', () => {
    const t = agendaTable()
    openVoting(t, 'electOther')
    expect(t.act({ kind: 'votedAgain', outcome: LAW })).toBe(false)
    t.act({ kind: 'resolveOpened' })
    expect(t.act({ kind: 'votedAgain', outcome: other('  ') })).toBe(false)
    const fa = agendaTable()
    openVoting(fa)
    fa.act({ kind: 'resolveOpened' })
    expect(fa.act({ kind: 'votedAgain', outcome: FOR })).toBe(false)
  })
})
