import { describe, expect, it } from 'vitest'
import type { Device } from './devices'
import { mayAct } from './rights'
import { FOR, agendaTable, cast, openVoting, other, votes } from './test-agenda'
import type { ActionInput } from './types'

/** Seats, clockwise: Jaz, Kira, Tom, Priya, Sam, Wren. Wren votes first. */

const HOST: Device = { id: 'd1', seat: null, admin: true }
const phone = (seat: string, admin = false): Device => ({
  id: `d-${seat}`,
  seat,
  admin,
})

describe('the agenda rights of a device', () => {
  it('casts its own ballot only, on its own vote', () => {
    const t = agendaTable()
    openVoting(t)
    const view = t.view() // Wren, the Argent Flight, votes first
    const vote = (playerId: string): ActionInput => ({
      kind: 'voteCast',
      playerId,
      ballot: votes(FOR, 3),
    })
    expect(mayAct(phone('wren'), vote('wren'), view)).toBe(true)
    expect(mayAct(phone('wren'), vote('kira'), view)).toBe(false)
    expect(mayAct(phone('kira'), vote('kira'), view)).toBe(false)
    expect(mayAct(phone('kira'), vote('wren'), view)).toBe(false)
    expect(mayAct(HOST, vote('wren'), view)).toBe(true)
  })

  it('leaves the ballot edits and the agenda taps to admin devices', () => {
    const t = agendaTable()
    openVoting(t)
    cast(t, votes(FOR, 3)) // Wren
    const view = t.view() // Kira votes now
    const taps: ActionInput[] = [
      // After its own vote, only an admin device changes the ballot.
      { kind: 'ballotSet', playerId: 'wren', ballot: votes(FOR, 5) },
      { kind: 'voterMoved', playerId: 'kira', place: 'last' },
      { kind: 'voterSkipped', playerId: 'kira', skipped: true },
      { kind: 'outcomeKindSet', outcomeKind: 'electOther' },
      { kind: 'ridersOpened' },
      { kind: 'agendaReplaced' },
      { kind: 'resolveOpened' },
      { kind: 'votedAgain', outcome: other('Minister of Commerce') },
      { kind: 'agendaResolved', outcome: FOR },
    ]
    for (const tap of taps) {
      expect(mayAct(phone('wren'), tap, view), tap.kind).toBe(false)
      // Kira's own vote does not give Kira the table taps.
      expect(mayAct(phone('kira'), tap, view), tap.kind).toBe(false)
      expect(mayAct(phone('kira', true), tap, view), tap.kind).toBe(true)
      expect(mayAct(HOST, tap, view), tap.kind).toBe(true)
    }
  })
})
