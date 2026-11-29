import { cleanName, nameKey } from './seats'

/**
 * The agenda vote: its stages, the kinds of outcome, the outcomes, and the
 * ballots, with the rules that the fold and the count share.
 */

/**
 * The stages of one vote on an agenda, in order. Reveal, Discuss, and Riders
 * and cards share one discussion entry, which Open voting ends.
 */
export const AGENDA_STAGES = [
  'reveal',
  'discuss',
  'riders',
  'voting',
  'resolving',
] as const
export type AgendaStage = (typeof AGENDA_STAGES)[number]

/** Whether the stage comes before the vote, in the discussion entry. */
export function beforeVote(stage: AgendaStage): boolean {
  return stage === 'reveal' || stage === 'discuss' || stage === 'riders'
}

/** The kinds of outcome on an agenda card. The table taps one in Reveal. */
export const OUTCOME_KINDS = [
  'forAgainst',
  'electPlayer',
  'electOther',
] as const
export type OutcomeKind = (typeof OUTCOME_KINDS)[number]

/**
 * An outcome of an agenda: For or Against, a player of the game, or a name
 * that a voter types, such as a planet, a law, or an objective.
 */
export type Outcome =
  | { kind: 'for' }
  | { kind: 'against' }
  | { kind: 'player'; playerId: string }
  | { kind: 'other'; name: string }

/** The outcome that Resolve keeps: an outcome, or "Discarded, no outcome". */
export type Resolution = Outcome | { kind: 'discarded' }

/**
 * A ballot: a whole number of votes for one outcome, or an abstain. Zero
 * votes is an abstain, as the rules say.
 */
export type Ballot =
  { kind: 'abstain' } | { kind: 'votes'; outcome: Outcome; votes: number }

/** Where an order tap puts a voter: next, or last, after the speaker. */
export const VOTER_PLACES = ['next', 'last'] as const
export type VoterPlace = (typeof VOTER_PLACES)[number]

/**
 * Whether the outcome is one of the kind. A player must be one of `players`,
 * and a name must have more than spaces.
 */
export function fitsKind(
  outcome: Outcome,
  kind: OutcomeKind | null,
  players: readonly string[],
): boolean {
  switch (outcome.kind) {
    case 'for':
    case 'against':
      return kind === 'forAgainst'
    case 'player':
      return kind === 'electPlayer' && players.includes(outcome.playerId)
    case 'other':
      return kind === 'electOther' && cleanName(outcome.name) !== null
  }
}

/** The outcome as the game keeps it: a name without its outer spaces. */
export function keptOutcome(outcome: Outcome): Outcome {
  return outcome.kind === 'other'
    ? { kind: 'other', name: outcome.name.trim() }
    : outcome
}

/**
 * The ballot as the game keeps it, or null when it does not fit the agenda.
 * The votes are a whole number, zero votes is an abstain, and a player must
 * be in the game.
 */
export function keptBallot(
  ballot: Ballot,
  kind: OutcomeKind | null,
  seated: readonly string[],
): Ballot | null {
  if (ballot.kind === 'abstain') return ballot
  const { outcome, votes } = ballot
  if (!Number.isSafeInteger(votes) || votes < 0) return null
  if (votes === 0) return { kind: 'abstain' }
  if (!fitsKind(outcome, kind, seated)) return null
  return { kind: 'votes', outcome: keptOutcome(outcome), votes }
}

/** Whether two ballots are the same, with the same spelling of a name. */
export function sameBallot(a: Ballot | null | undefined, b: Ballot): boolean {
  if (!a || a.kind !== b.kind) return false
  if (a.kind === 'abstain' || b.kind === 'abstain') return true
  return a.votes === b.votes && spelling(a.outcome) === spelling(b.outcome)
}

/** The votes of one outcome. */
export interface OutcomeTotal {
  outcome: Outcome
  votes: number
}

export interface BallotCount {
  /** The votes of each outcome, most first. For/Against always has both. */
  totals: OutcomeTotal[]
  /** The outcome with the most votes, or null on a tie or with no votes. */
  leader: Outcome | null
  /** The voters who abstained. */
  abstains: number
}

/**
 * Counts the ballots, in the order of the votes. A vote of an older build
 * has no ballot, so it counts for nothing. Names that differ only in letter
 * case and outer spaces are one outcome, which shows the first spelling.
 */
export function countBallots(
  ballots: Iterable<Ballot | null>,
  kind: OutcomeKind | null,
): BallotCount {
  const totals = new Map<string, OutcomeTotal>()
  if (kind === 'forAgainst') {
    totals.set('for', { outcome: { kind: 'for' }, votes: 0 })
    totals.set('against', { outcome: { kind: 'against' }, votes: 0 })
  }
  let abstains = 0
  for (const ballot of ballots) {
    if (ballot?.kind === 'abstain') abstains += 1
    if (ballot?.kind !== 'votes') continue
    const key = countKey(ballot.outcome)
    const total = totals.get(key) ?? { outcome: ballot.outcome, votes: 0 }
    totals.set(key, { ...total, votes: total.votes + ballot.votes })
  }
  const list = [...totals.values()].sort((x, y) => y.votes - x.votes)
  const [top, next] = list
  const leads = top !== undefined && top.votes > 0 && top.votes !== next?.votes
  return { totals: list, leader: leads ? top.outcome : null, abstains }
}

/** The outcome as one string, with the name as it is spelled. */
function spelling(outcome: Outcome): string {
  switch (outcome.kind) {
    case 'player':
      return `player:${outcome.playerId}`
    case 'other':
      return `other:${outcome.name}`
    default:
      return outcome.kind
  }
}

/** The key of an outcome in the count: a name under the seat name key. */
function countKey(outcome: Outcome): string {
  return outcome.kind === 'other'
    ? `other:${nameKey(outcome.name)}`
    : spelling(outcome)
}
