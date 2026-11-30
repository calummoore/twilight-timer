import { describe, expect, it } from 'vitest'
import {
  AGAINST,
  FOR,
  agendaTable,
  cast,
  openVoting,
  other,
  votes,
} from './test-agenda'
import { SEC, type Table } from './test-table'
import type { ActionInput } from './types'

/** Seats, clockwise: Jaz, Kira, Tom, Priya, Sam, Wren. Wren votes first. */

const kindSet = (t: Table) =>
  t.act({ kind: 'outcomeKindSet', outcomeKind: 'forAgainst' })
const riders = (t: Table) => {
  kindSet(t)
  t.act({ kind: 'ridersOpened' })
}
const voting = (t: Table) => openVoting(t)
const voted = (t: Table) => {
  openVoting(t)
  cast(t, votes(FOR, 3))
}
const resolving = (kind: 'forAgainst' | 'electOther') => (t: Table) => {
  openVoting(t, kind)
  t.act({ kind: 'resolveOpened' })
}

/** Each agenda tap, after the taps that make it valid. */
const TAPS: [string, (t: Table) => void, ActionInput][] = [
  [
    'the outcome kind',
    () => {},
    { kind: 'outcomeKindSet', outcomeKind: 'electOther' },
  ],
  ['Riders and cards', kindSet, { kind: 'ridersOpened' }],
  ['Open voting', riders, { kind: 'votingOpened' }],
  [
    'Vote cast',
    voting,
    { kind: 'voteCast', playerId: 'wren', ballot: votes(FOR, 3) },
  ],
  [
    'a ballot edit',
    voted,
    { kind: 'ballotSet', playerId: 'wren', ballot: votes(AGAINST, 2) },
  ],
  [
    'Votes next',
    voting,
    { kind: 'voterMoved', playerId: 'jaz', place: 'next' },
  ],
  [
    'Votes last',
    voting,
    { kind: 'voterMoved', playerId: 'wren', place: 'last' },
  ],
  ['Skip', voting, { kind: 'voterSkipped', playerId: 'wren', skipped: true }],
  [
    'Add back',
    voting,
    { kind: 'voterSkipped', playerId: 'sam', skipped: false },
  ],
  ['Replace agenda', riders, { kind: 'agendaReplaced' }],
  ['Resolve now', voting, { kind: 'resolveOpened' }],
  [
    'Vote again',
    resolving('electOther'),
    { kind: 'votedAgain', outcome: other('Minister of Commerce') },
  ],
  [
    'Resolve',
    resolving('forAgainst'),
    { kind: 'agendaResolved', outcome: FOR },
  ],
]

describe('undo in the agenda phase', () => {
  it('returns every clock and the agenda to their values at each undone tap', () => {
    for (const [name, reach, tap] of TAPS) {
      const t = agendaTable()
      reach(t)
      t.wait(25 * SEC)
      const before = t.view()
      expect(t.act(tap), name).toBe(true)
      t.wait(40 * SEC)
      t.undo()
      expect(t.view(), name).toEqual(before)
    }
  })
})
