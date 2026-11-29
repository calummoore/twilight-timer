import { describe, expect, it } from 'vitest'
import { agenda, agendaTable, cast, openVoting, voters } from './test-agenda'
import { SEC, olderVoteTable, playToAgenda, type Table } from './test-table'

/**
 * Seats, clockwise: Jaz, Kira, Tom, Priya, Sam, Wren. Jaz is the speaker, so
 * the order around the table is Kira, Tom, Priya, Sam, Wren, Jaz. Sam plays
 * the Nekro Virus, and Wren the Argent Flight.
 */

/** Each voter with their state and their mark. */
function rows(t: Table): [string, string, string | null][] {
  return agenda(t).voters.map((v) => [v.playerId, v.state, v.mark])
}

const FIRST_ROWS = [
  ['wren', 'waiting', 'argent'],
  ['kira', 'waiting', null],
  ['tom', 'waiting', null],
  ['priya', 'waiting', null],
  ['jaz', 'waiting', null],
  ['sam', 'skipped', 'nekro'],
]

describe('the voting order', () => {
  it('puts the Argent Flight first and starts the Nekro Virus skipped', () => {
    const t = agendaTable()
    expect(rows(t)).toEqual(FIRST_ROWS)
    expect(agenda(t).count.toVote).toBe(5)
  })

  it('gives the Speaker & Seating screen the order of a new agenda', () => {
    const t = agendaTable()
    expect(t.view().voteOrder).toEqual(['wren', 'kira', 'tom', 'priya', 'jaz'])
    const older = olderVoteTable()
    expect(older.view().voteOrder).toEqual([
      'kira',
      'tom',
      'priya',
      'sam',
      'wren',
      'jaz',
    ])
  })

  it('keeps the order around the table in a game of an older build', () => {
    const t = olderVoteTable()
    playToAgenda(t)
    expect(rows(t)).toEqual([
      ['kira', 'waiting', null],
      ['tom', 'waiting', null],
      ['priya', 'waiting', null],
      ['sam', 'waiting', null],
      ['wren', 'waiting', null],
      ['jaz', 'waiting', null],
    ])
  })

  it('puts a voter first before the vote, also before the Argent Flight', () => {
    const t = agendaTable()
    expect(
      t.act({ kind: 'voterMoved', playerId: 'priya', place: 'next' }),
    ).toBe(true)
    expect(rows(t)).toEqual([
      ['priya', 'waiting', 'next'],
      ['wren', 'waiting', 'argent'],
      ['kira', 'waiting', null],
      ['tom', 'waiting', null],
      ['jaz', 'waiting', null],
      ['sam', 'skipped', 'nekro'],
    ])
    openVoting(t)
    expect(agenda(t).voters[0]).toMatchObject({
      playerId: 'priya',
      state: 'now',
    })
  })

  it('puts a voter next after the voter who votes now', () => {
    const t = agendaTable()
    openVoting(t) // Wren votes now
    const next = (playerId: string) =>
      t.act({ kind: 'voterMoved', playerId, place: 'next' })
    expect(next('wren')).toBe(false)
    expect(next('jaz')).toBe(true)
    expect(voters(t).slice(0, 3)).toEqual([
      ['wren', 'now'],
      ['jaz', 'waiting'],
      ['kira', 'waiting'],
    ])
    cast(t)
    expect(voters(t).slice(0, 3)).toEqual([
      ['wren', 'done'],
      ['jaz', 'now'],
      ['kira', 'waiting'],
    ])
  })

  it('puts a voter last, after the speaker, and the vote clock follows', () => {
    const t = agendaTable()
    openVoting(t)
    t.wait(10 * SEC)
    // Hack Election: Wren votes last on this agenda.
    expect(t.act({ kind: 'voterMoved', playerId: 'wren', place: 'last' })).toBe(
      true,
    )
    t.wait(4 * SEC)
    expect(rows(t)).toEqual([
      ['kira', 'now', null],
      ['tom', 'waiting', null],
      ['priya', 'waiting', null],
      ['jaz', 'waiting', null],
      ['wren', 'waiting', 'last'],
      ['sam', 'skipped', 'nekro'],
    ])
    expect(t.view().entries.filter((e) => e.kind === 'vote')).toMatchObject([
      { playerId: 'wren', durationMs: 10 * SEC, running: false },
      { playerId: 'kira', durationMs: 4 * SEC, running: true },
    ])
  })

  it('skips a voter and adds a voter back, also the Nekro Virus', () => {
    const t = agendaTable()
    const skip = (playerId: string, skipped: boolean) =>
      t.act({ kind: 'voterSkipped', playerId, skipped })
    // Political Secret, from Reveal on: Tom does not vote on this agenda.
    expect(skip('tom', true)).toBe(true)
    expect(skip('tom', true)).toBe(false)
    expect(skip('sam', false)).toBe(true)
    expect(rows(t)).toEqual([
      ['wren', 'waiting', 'argent'],
      ['kira', 'waiting', null],
      ['priya', 'waiting', null],
      ['sam', 'waiting', null],
      ['jaz', 'waiting', null],
      ['tom', 'skipped', 'skip'],
    ])
    expect(skip('tom', false)).toBe(true)
    openVoting(t)
    t.wait(8 * SEC)
    expect(skip('wren', true)).toBe(true) // the voter who votes now
    t.wait(3 * SEC)
    expect(t.view().timer).toMatchObject({
      playerId: 'kira',
      elapsedMs: 3 * SEC,
    })
    cast(t) // Kira
    expect(skip('kira', true)).toBe(false) // a voter who voted keeps the vote
    t.act({ kind: 'resolveOpened' })
    expect(skip('tom', true)).toBe(false) // Resolve takes no order tap
    for (const place of ['next', 'last'] as const) {
      const move = { kind: 'voterMoved', playerId: 'tom', place } as const
      expect(t.act(move), place).toBe(false)
    }
    expect(skip('wren', false)).toBe(false) // Resolve takes no Add back
  })

  it('starts the next agenda from the order around the table again', () => {
    const t = agendaTable()
    t.act({ kind: 'voterMoved', playerId: 'kira', place: 'last' })
    t.act({ kind: 'voterSkipped', playerId: 'tom', skipped: true })
    t.act({ kind: 'voterSkipped', playerId: 'sam', skipped: false })
    t.act({ kind: 'agendaResolved', outcome: { kind: 'discarded' } })
    expect(agenda(t).agenda).toBe(2)
    expect(rows(t)).toEqual(FIRST_ROWS)
  })

  it('derives the order again after a speaker move and a seat move, and keeps the taps', () => {
    const t = agendaTable()
    t.act({ kind: 'voterMoved', playerId: 'kira', place: 'last' })
    openVoting(t)
    t.wait(5 * SEC)
    cast(t) // Wren, then Tom votes now
    t.wait(3 * SEC)
    // From Tom's left: Priya, Sam, Wren, Jaz, Kira, and Tom.
    t.act({ kind: 'speakerMoved', playerId: 'tom' })
    expect(rows(t)).toEqual([
      ['wren', 'done', 'argent'],
      ['priya', 'now', null],
      ['jaz', 'waiting', null],
      ['tom', 'waiting', null],
      ['kira', 'waiting', 'last'],
      ['sam', 'skipped', 'nekro'],
    ])
    t.wait(2 * SEC)
    // Priya moves to Jaz's seat, so Sam, Wren, and Jaz shift back by one.
    t.act({ kind: 'seatMoved', playerId: 'priya', toId: 'jaz' })
    t.wait(4 * SEC)
    expect(rows(t)).toEqual([
      ['wren', 'done', 'argent'],
      ['jaz', 'now', null],
      ['priya', 'waiting', null],
      ['tom', 'waiting', null],
      ['kira', 'waiting', 'last'],
      ['sam', 'skipped', 'nekro'],
    ])
    expect(t.view().entries.filter((e) => e.kind === 'vote')).toMatchObject([
      { playerId: 'wren', durationMs: 5 * SEC },
      { playerId: 'tom', durationMs: 3 * SEC },
      { playerId: 'priya', durationMs: 2 * SEC },
      { playerId: 'jaz', durationMs: 4 * SEC, running: true },
    ])
  })
})
