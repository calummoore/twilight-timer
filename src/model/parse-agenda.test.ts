import { describe, expect, it } from 'vitest'
import { parseGame } from './parse'
import { parseClientMessage } from './protocol'
import { ABSTAIN, agendaTable, other, player, votes } from './test-agenda'
import { MIN, T0 } from './test-table'
import type { ActionInput } from './types'

/** A round trip through JSON, as a socket or the storage gives it. */
const wire = (value: unknown): unknown => JSON.parse(JSON.stringify(value))

const LAW = other('Minister of Commerce')

/** A message from a device that carries one tap. */
const message = (input: unknown) => ({
  type: 'command',
  rev: 4,
  command: { type: 'act', input },
})

describe('the agenda taps on the wire', () => {
  it('reads every agenda tap from a device', () => {
    const taps: ActionInput[] = [
      { kind: 'outcomeKindSet', outcomeKind: 'electOther' },
      { kind: 'ridersOpened' },
      { kind: 'votingOpened' },
      { kind: 'voteCast', playerId: 'wren', ballot: votes(LAW, 3) },
      { kind: 'voteCast', playerId: 'kira', ballot: ABSTAIN },
      { kind: 'ballotSet', playerId: 'wren', ballot: votes(player('sam'), 4) },
      { kind: 'voterMoved', playerId: 'kira', place: 'last' },
      { kind: 'voterSkipped', playerId: 'sam', skipped: false },
      { kind: 'agendaReplaced' },
      { kind: 'resolveOpened' },
      { kind: 'agendaResolved', outcome: { kind: 'against' } },
      { kind: 'agendaResolved', outcome: { kind: 'discarded' } },
      { kind: 'votedAgain', outcome: LAW },
    ]
    for (const tap of taps) {
      expect(parseClientMessage(wire(message(tap))), tap.kind).toEqual(
        message(tap),
      )
    }
  })

  it('rejects an agenda tap that it cannot read, and every older agenda tap', () => {
    const broken = [
      // Only a stored game of an older build holds these taps.
      { kind: 'voteCast', playerId: null, ballot: null },
      { kind: 'agendaResolved', outcome: null },
      { kind: 'agendaResolved' },
      { kind: 'voteCast', playerId: 'wren', ballot: { kind: 'votes' } },
      { kind: 'ballotSet', playerId: 'wren', ballot: { kind: 'none' } },
      { kind: 'outcomeKindSet', outcomeKind: 'electLaw' },
      { kind: 'voterMoved', playerId: 'kira', place: 'first' },
      { kind: 'voterSkipped', playerId: 'kira' },
      { kind: 'votedAgain', outcome: { kind: 'discarded' } },
    ]
    for (const tap of broken) {
      expect(parseClientMessage(wire(message(tap))), tap.kind).toBeNull()
    }
  })
})

describe('the agenda taps of a stored game', () => {
  it('reads a game with every agenda tap, its ballots, and its outcomes', () => {
    const t = agendaTable()
    const taps: ActionInput[] = [
      { kind: 'voterSkipped', playerId: 'tom', skipped: true },
      { kind: 'voterMoved', playerId: 'kira', place: 'last' },
      { kind: 'outcomeKindSet', outcomeKind: 'electPlayer' },
      { kind: 'agendaReplaced' },
      { kind: 'outcomeKindSet', outcomeKind: 'electOther' },
      { kind: 'ridersOpened' },
      { kind: 'votingOpened' },
      { kind: 'voteCast', playerId: 'wren', ballot: votes(LAW, 3) },
      { kind: 'ballotSet', playerId: 'wren', ballot: ABSTAIN },
      { kind: 'resolveOpened' },
      { kind: 'votedAgain', outcome: LAW },
      { kind: 'outcomeKindSet', outcomeKind: 'electPlayer' },
      { kind: 'agendaResolved', outcome: player('kira') },
    ]
    for (const tap of taps) expect(t.act(tap), tap.kind).toBe(true)
    expect(parseGame(wire(t.game))).toEqual(t.game)
  })

  it('reads the agenda taps of an older build, which name no voter or outcome', () => {
    const t = agendaTable()
    const at = T0 + 60 * MIN
    const older = [
      { kind: 'votingOpened', at },
      { kind: 'voteCast', playerId: null, ballot: null, at },
      { kind: 'agendaResolved', outcome: null, at },
    ]
    const actions = [...t.game.actions, ...older]
    expect(parseGame(wire({ ...t.game, actions }))?.actions.slice(-3)).toEqual(
      older,
    )
    // Any other vote names its voter, and any other Resolve keeps an outcome.
    const missing = [
      { kind: 'voteCast', playerId: 'wren', ballot: null, at },
      { kind: 'agendaResolved', at },
    ]
    for (const action of missing) {
      const broken = [...t.game.actions, action]
      expect(parseGame(wire({ ...t.game, actions: broken }))).toBeNull()
    }
  })
})
