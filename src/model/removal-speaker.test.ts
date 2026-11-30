import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from './settings'
import { agendaTable, cast, openVoting, voters } from './test-agenda'
import { SEC, playStrategy, table } from './test-table'

/** Seats, clockwise: Jaz, Kira, Tom, Priya, Sam, Wren. Jaz is the speaker. */

describe('a speaker who leaves the game', () => {
  it('passes the token to the player on their left', () => {
    const t = table()
    t.act({ kind: 'cardPicked', playerId: 'jaz', card: 3 })
    t.wait(4 * SEC)
    t.act({ kind: 'playerRemoved', playerId: 'jaz' })
    t.wait(6 * SEC)
    const view = t.view()
    expect(view.speakerId).toBe('kira')
    expect(view.pickOrder).toEqual(['kira', 'tom', 'priya', 'sam', 'wren'])
    // Wren plays the Argent Flight, and Sam plays the Nekro Virus.
    expect(view.voteOrder).toEqual(['wren', 'tom', 'priya', 'kira'])
    // Kira was picking, so the pick clock runs on.
    expect(view.view).toMatchObject({ pickerId: 'kira', owners: {} })
    expect(view.timer).toMatchObject({ playerId: 'kira', elapsedMs: 10 * SEC })
  })

  it('passes the token around the table past a player who left', () => {
    const t = table(DEFAULT_SETTINGS, 'wren')
    t.act({ kind: 'playerRemoved', playerId: 'jaz' }) // on Wren's left
    t.act({ kind: 'playerRemoved', playerId: 'wren' })
    expect(t.view().speakerId).toBe('kira')
  })

  it('moves the vote clock when the new speaker order changes the voter', () => {
    const t = agendaTable()
    openVoting(t) // Wren, the Argent Flight, votes first
    t.wait(2 * SEC)
    cast(t) // Kira, on the speaker's left, votes now
    t.wait(5 * SEC)
    t.act({ kind: 'playerRemoved', playerId: 'jaz' })
    // Kira holds the token now and votes last. The vote starts again.
    expect(t.view().speakerId).toBe('kira')
    expect(voters(t)).toEqual([
      ['wren', 'now'],
      ['tom', 'waiting'],
      ['priya', 'waiting'],
      ['kira', 'waiting'],
      ['sam', 'skipped'],
    ])
    expect(t.view().entries.filter((e) => e.kind === 'vote')).toMatchObject([
      { playerId: 'wren', durationMs: 2 * SEC, running: false },
      { playerId: 'kira', durationMs: 5 * SEC, running: false },
      { playerId: 'wren', running: true },
    ])
  })

  it('gets the token back when the removal is undone', () => {
    const t = table()
    t.act({ kind: 'playerRemoved', playerId: 'jaz' })
    t.undo()
    expect(t.view().speakerId).toBe('jaz')
  })

  it('hands the token on in the Politics window that they opened', () => {
    const t = table()
    playStrategy(t)
    t.act({ kind: 'turnEnded' }) // Tom
    t.act({ kind: 'turnEnded' }) // Wren
    t.act({ kind: 'strategyCardPlayed', card: 3 }) // Jaz plays Politics
    t.act({ kind: 'playerRemoved', playerId: 'jaz' })
    const view = t.view().view
    expect(view.phase === 'action' && view.reaction?.speakerChoice).toEqual({
      fromId: 'jaz',
      options: ['kira', 'tom', 'priya', 'sam', 'wren'],
      chosenId: 'kira',
    })
    t.act({ kind: 'reactionClosed' })
    // The next turn counts on from Jaz's place.
    expect(t.view().view).toMatchObject({ activeId: 'sam', reaction: null })
  })
})
