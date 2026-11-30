import { describe, expect, it } from 'vitest'
import type { Ballot, OutcomeKind } from './agenda'
import {
  ABSTAIN,
  AGAINST,
  FOR,
  agenda,
  agendaTable,
  cast,
  openVoting,
  other,
  player,
  votes,
  voters,
} from './test-agenda'
import { olderVoteTable, playToAgenda, type Table } from './test-table'

/**
 * Seats, clockwise: Jaz, Kira, Tom, Priya, Sam, Wren. Jaz is the speaker.
 * Wren, the Argent Flight, votes first. Sam, the Nekro Virus, does not vote.
 */

const LAW = other('Minister of Commerce')

/** Wren's vote, as a device sends it. */
const wren = (ballot: Ballot) =>
  ({ kind: 'voteCast', playerId: 'wren', ballot }) as const

describe('the ballots of a vote', () => {
  it('casts a ballot of each kind of outcome, or an abstain', () => {
    const cases: [OutcomeKind, Ballot][] = [
      ['forAgainst', votes(FOR, 4)],
      ['forAgainst', votes(AGAINST, 2)],
      // Sam may not vote, but is a player of the game.
      ['electPlayer', votes(player('sam'), 3)],
      ['electOther', votes(other('Mecatol Rex'), 5)],
      ['electOther', ABSTAIN],
    ]
    for (const [kind, ballot] of cases) {
      const t = agendaTable()
      openVoting(t, kind)
      expect(cast(t, ballot), kind).toBe(true)
      expect(agenda(t).voters[0], kind).toMatchObject({
        playerId: 'wren',
        state: 'done',
        ballot,
      })
    }
  })

  it('counts zero votes as an abstain', () => {
    const t = agendaTable()
    openVoting(t)
    cast(t, votes(FOR, 0))
    expect(agenda(t).voters[0]?.ballot).toEqual(ABSTAIN)
    expect(agenda(t).count).toMatchObject({ abstains: 1, leader: null })
  })

  it('takes only a ballot that fits the agenda, from the voter who votes now', () => {
    const cases: [string, OutcomeKind, (t: Table) => void, Ballot][] = [
      ['an outcome of another kind', 'forAgainst', () => {}, votes(LAW, 3)],
      ['part of a vote', 'forAgainst', () => {}, votes(FOR, 2.5)],
      ['fewer than no votes', 'forAgainst', () => {}, votes(FOR, -1)],
      [
        'a player not in the game',
        'electPlayer',
        () => {},
        votes(player('zed'), 3),
      ],
      [
        'a player who left',
        'electPlayer',
        (t) => t.act({ kind: 'playerRemoved', playerId: 'priya' }),
        votes(player('priya'), 3),
      ],
      ['a name of spaces', 'electOther', () => {}, votes(other('  '), 3)],
    ]
    for (const [name, kind, before, ballot] of cases) {
      const t = agendaTable()
      openVoting(t, kind)
      before(t)
      expect(t.act(wren(ballot)), name).toBe(false)
    }
    const t = agendaTable()
    openVoting(t)
    const kira = {
      kind: 'voteCast',
      playerId: 'kira',
      ballot: ABSTAIN,
    } as const
    expect(t.act(kira)).toBe(false)
  })

  it('edits a ballot until Resolve ends the agenda', () => {
    const t = agendaTable()
    openVoting(t)
    cast(t, votes(FOR, 9)) // Wren
    const edit = (playerId: string, ballot: Ballot) =>
      t.act({ kind: 'ballotSet', playerId, ballot })
    // Kira votes now, so Vote cast gives Kira's ballot.
    expect(edit('kira', votes(FOR, 1))).toBe(false)
    // Distinguished Councilor: Wren casts 5 more votes after the vote.
    expect(edit('wren', votes(FOR, 14))).toBe(true)
    expect(edit('wren', votes(FOR, 14))).toBe(false)
    t.act({ kind: 'resolveOpened' })
    // In Resolve, a voter with no ballot gets one, and a skipped one does not.
    expect(edit('kira', votes(AGAINST, 6))).toBe(true)
    expect(edit('sam', votes(AGAINST, 2))).toBe(false)
    expect(voters(t)).toEqual([
      ['wren', 'done'],
      ['kira', 'done'],
      ['tom', 'waiting'],
      ['priya', 'waiting'],
      ['jaz', 'waiting'],
      ['sam', 'skipped'],
    ])
    expect(agenda(t).count).toMatchObject({
      totals: [
        { outcome: FOR, votes: 14 },
        { outcome: AGAINST, votes: 6 },
      ],
      toVote: 3,
    })
    t.act({ kind: 'agendaResolved', outcome: FOR })
    expect(edit('wren', votes(FOR, 1))).toBe(false)
  })

  it('starts the vote again when a voter leaves, in the vote and in Resolve', () => {
    for (const resolve of [false, true]) {
      const name = resolve ? 'in Resolve' : 'in the vote'
      const t = agendaTable()
      openVoting(t, 'electPlayer')
      cast(t, votes(player('priya'), 9)) // Wren
      cast(t, votes(player('jaz'), 6)) // Kira
      if (resolve) t.act({ kind: 'resolveOpened' })
      expect(agenda(t).restartsOnLeave, name).toBe(true)
      t.act({ kind: 'playerRemoved', playerId: 'priya' })
      // No ballot stays, and the first voter votes again.
      expect(voters(t), name).toEqual([
        ['wren', 'now'],
        ['kira', 'waiting'],
        ['tom', 'waiting'],
        ['jaz', 'waiting'],
        ['sam', 'skipped'],
      ])
      expect(agenda(t).count, name).toMatchObject({ totals: [], leader: null })
      // A player who left is no outcome.
      const elect = {
        kind: 'agendaResolved',
        outcome: player('priya'),
      } as const
      expect(t.act(elect), name).toBe(false)
      // Undo brings the player back with every ballot.
      t.undo()
      expect(agenda(t).count.leader, name).toEqual(player('priya'))
    }
  })

  it('keeps the ballot of a voter who left in a game of an older build', () => {
    const t = olderVoteTable()
    playToAgenda(t)
    openVoting(t)
    cast(t, votes(FOR, 9)) // Kira
    cast(t, votes(AGAINST, 6)) // Tom
    expect(agenda(t).restartsOnLeave).toBe(false)
    t.act({ kind: 'playerRemoved', playerId: 'kira' })
    expect(agenda(t).voters[0]).toMatchObject({
      playerId: 'kira',
      state: 'done',
      mark: 'left',
      ballot: votes(FOR, 9),
    })
    expect(agenda(t).count.leader).toEqual(FOR)
  })
})
