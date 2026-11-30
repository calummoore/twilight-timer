import type {
  AgendaStage,
  Ballot,
  Outcome,
  OutcomeKind,
  VoterPlace,
} from './agenda'
import { ARGENT, NEKRO } from './factions'
import type { FoldState } from './fold-state'
import { voteOrder } from './orders'

/** One vote on an agenda, from Reveal to Resolve, and its voting order. */

/** An order tap of the table, for one vote. */
export interface VoterMove {
  playerId: string
  place: VoterPlace
  /**
   * For Votes next while a voter votes: that voter, whom the player follows.
   * Null before the vote, when the player goes first.
   */
  after: string | null
}

export interface AgendaState {
  /** The agenda of the round, from 1. */
  n: number
  /** The vote on the agenda, from 1. Vote again starts the next vote. */
  vote: number
  stage: AgendaStage
  /** The stages that the vote reached, in order. */
  reached: AgendaStage[]
  /** The kind of outcome on the card, or null before the table taps it. */
  outcomeKind: OutcomeKind | null
  /** After Vote again: the law of the vote before, which this vote is on. */
  revoteOn: Outcome | null
  /**
   * The voters who voted, in the order of their votes, with their ballots.
   * A vote of an older build has a null ballot.
   */
  ballots: Map<string, Ballot | null>
  /** The order taps of the table on this vote, oldest first. */
  moves: VoterMove[]
  /** The voters who sit out this vote: the Nekro Virus, and table skips. */
  skipped: Set<string>
}

/**
 * A new vote in Reveal, with no kind, no ballot, and no order tap. The
 * Nekro Virus starts skipped.
 */
export function newVote(
  s: FoldState,
  n: number,
  vote: number,
  revoteOn: Outcome | null,
): AgendaState {
  return {
    n,
    vote,
    stage: 'reveal',
    reached: ['reveal'],
    outcomeKind: null,
    revoteOn,
    ballots: new Map(),
    moves: [],
    skipped: new Set(s.seats.filter((id) => factionRule(s, id) === 'nekro')),
  }
}

export function enterStage(a: AgendaState, stage: AgendaStage): void {
  a.stage = stage
  if (!a.reached.includes(stage)) a.reached.push(stage)
}

/**
 * Whether the game comes from a build before the vote tally. Its votes name
 * no voter and keep no ballot, and its Resolve taps keep no outcome. No
 * faction rule acts on its votes, so they stay with the order around the
 * table. Only such a game takes those taps.
 */
export function olderVoteLog(s: FoldState): boolean {
  return !s.game.factionVoteRules
}

/**
 * Whether a player who leaves now makes the vote start again: the vote has
 * a ballot, which only Voting and Resolve hold, in a game of this build.
 */
export function voteRestartsOnLeave(s: FoldState, g: AgendaState): boolean {
  return g.ballots.size > 0 && !olderVoteLog(s)
}

/**
 * The faction rule that acts on the votes of a player: the Argent Flight
 * votes first, and the Nekro Virus does not vote.
 */
export function factionRule(
  s: FoldState,
  id: string,
): 'argent' | 'nekro' | null {
  if (olderVoteLog(s)) return null
  const faction = s.game.players.find((p) => p.id === id)?.factionId
  return faction === ARGENT ? 'argent' : faction === NEKRO ? 'nekro' : null
}

/**
 * The seated voters who have not voted, in the order of the vote: the order
 * around the table from the speaker's left, the Argent Flight first, then
 * the order taps of the table. Skipped voters are left out. A speaker move
 * or a seat move changes the order around the table, and the taps stay.
 */
export function voteQueue(s: FoldState): string[] {
  const a = s.agenda
  const waiting = voteOrder(s.seats, s.speakerId).filter(
    (id) => !a?.ballots.has(id),
  )
  const first = waiting.filter((id) => factionRule(s, id) === 'argent')
  let order = [...first, ...waiting.filter((id) => !first.includes(id))]
  for (const move of a?.moves ?? []) order = applyMove(order, move)
  return order.filter((id) => !a?.skipped.has(id))
}

/**
 * The order of a new agenda vote, before any order tap: the order around
 * the table from the speaker's left, the Argent Flight first, and no Nekro
 * Virus. The Speaker & Seating screen shows it.
 */
export function agendaOrder(s: FoldState): string[] {
  const ring = voteOrder(s.seats, s.speakerId)
  const voters = ring.filter((id) => factionRule(s, id) !== 'nekro')
  const first = voters.filter((id) => factionRule(s, id) === 'argent')
  return [...first, ...voters.filter((id) => !first.includes(id))]
}

/** The voter who votes now, or next before the vote, or null. */
export function currentVoter(s: FoldState): string | null {
  return voteQueue(s)[0] ?? null
}

/**
 * Votes last goes after every other voter. Votes next goes right after the
 * voter it follows, or first when that voter has voted or left.
 */
function applyMove(order: string[], move: VoterMove): string[] {
  if (!order.includes(move.playerId)) return order
  const rest = order.filter((id) => id !== move.playerId)
  if (move.place === 'last') return [...rest, move.playerId]
  const at = move.after === null ? 0 : rest.indexOf(move.after) + 1
  return [...rest.slice(0, at), move.playerId, ...rest.slice(at)]
}
