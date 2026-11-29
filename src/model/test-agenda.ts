import type { Ballot, Outcome, OutcomeKind } from './agenda'
import { playToAgenda, table, type Table } from './test-table'
import type { AgendaView } from './view'

/**
 * Test support for the agenda phase. Seats, clockwise: Jaz, Kira, Tom,
 * Priya, Sam, Wren. Jaz is the speaker, Sam plays the Nekro Virus, and Wren
 * plays the Argent Flight.
 */

export const FOR: Outcome = { kind: 'for' }
export const AGAINST: Outcome = { kind: 'against' }
export const ABSTAIN: Ballot = { kind: 'abstain' }

export function votes(outcome: Outcome, n: number): Ballot {
  return { kind: 'votes', outcome, votes: n }
}

export function player(playerId: string): Outcome {
  return { kind: 'player', playerId }
}

export function other(name: string): Outcome {
  return { kind: 'other', name }
}

/** A table at agenda 1 of round 1, in Reveal. */
export function agendaTable(): Table {
  const t = table()
  playToAgenda(t)
  return t
}

/** The table taps the kind, Riders and cards, and Open voting. */
export function openVoting(t: Table, kind: OutcomeKind = 'forAgainst'): void {
  const taps = [
    { kind: 'outcomeKindSet', outcomeKind: kind },
    { kind: 'ridersOpened' },
    { kind: 'votingOpened' },
  ] as const
  for (const tap of taps) {
    if (!t.act(tap)) throw new Error(`the game rejected ${tap.kind}`)
  }
}

/** The agenda view. Fails when the game is not in the agenda phase. */
export function agenda(t: Table): AgendaView {
  const view = t.view().view
  if (view.phase !== 'agenda') throw new Error(`in the ${view.phase} phase`)
  return view
}

/** Each voter with their state, as the agenda view lists them. */
export function voters(t: Table): [string, string][] {
  return agenda(t).voters.map((v) => [v.playerId, v.state])
}

/** The voter who votes now casts the ballot. */
export function cast(t: Table, ballot: Ballot = ABSTAIN): boolean {
  const now = agenda(t).voters.find((v) => v.state === 'now')
  if (!now) throw new Error('nobody votes now')
  return t.act({ kind: 'voteCast', playerId: now.playerId, ballot })
}
