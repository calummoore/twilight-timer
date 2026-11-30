import { describe, expect, it } from 'vitest'
import {
  ABSTAIN,
  AGAINST,
  FOR,
  agenda,
  agendaTable,
  cast,
  openVoting,
  other,
  votes,
} from './test-agenda'

/**
 * Seats, clockwise: Jaz, Kira, Tom, Priya, Sam, Wren. Jaz is the speaker.
 * Wren, the Argent Flight, votes first. Sam, the Nekro Virus, does not vote.
 */

const LAW = other('Minister of Commerce')

describe('the count of a vote', () => {
  it('counts the votes of each outcome, the leader, the abstains, and the voters to vote', () => {
    const t = agendaTable()
    openVoting(t)
    cast(t, votes(FOR, 9)) // Wren
    cast(t, votes(AGAINST, 6)) // Kira
    cast(t, ABSTAIN) // Tom
    cast(t, votes(FOR, 4)) // Priya
    expect(agenda(t).count).toEqual({
      totals: [
        { outcome: FOR, votes: 13 },
        { outcome: AGAINST, votes: 6 },
      ],
      leader: FOR,
      abstains: 1,
      toVote: 1,
    })
  })

  it('gives no leader on a tie or with no votes', () => {
    const t = agendaTable()
    openVoting(t)
    expect(agenda(t).count).toEqual({
      totals: [
        { outcome: FOR, votes: 0 },
        { outcome: AGAINST, votes: 0 },
      ],
      leader: null,
      abstains: 0,
      toVote: 5,
    })
    cast(t, votes(AGAINST, 5))
    cast(t, votes(FOR, 5))
    expect(agenda(t).count).toMatchObject({
      totals: [
        { outcome: FOR, votes: 5 },
        { outcome: AGAINST, votes: 5 },
      ],
      leader: null,
    })
  })

  it('joins typed names that differ in letter case and spaces, with the first spelling', () => {
    const t = agendaTable()
    openVoting(t, 'electOther')
    cast(t, votes(other('Anti-Intellectual Revolution'), 11)) // Wren
    cast(t, votes(other('Minister of Commerce'), 6)) // Kira
    cast(t, votes(other('  minister OF commerce '), 2)) // Tom
    cast(t, votes(other('MINISTER of Commerce'), 1)) // Priya
    expect(agenda(t).count).toMatchObject({
      totals: [
        { outcome: other('Anti-Intellectual Revolution'), votes: 11 },
        { outcome: LAW, votes: 9 },
      ],
      leader: other('Anti-Intellectual Revolution'),
    })
    cast(t, votes(other('minister of commerce'), 2)) // Jaz makes a tie
    expect(agenda(t).count.leader).toBeNull()
    // The ballot keeps the spelling of its voter, without the outer spaces.
    expect(agenda(t).voters[2]?.ballot).toEqual(
      votes(other('minister OF commerce'), 2),
    )
  })
})
