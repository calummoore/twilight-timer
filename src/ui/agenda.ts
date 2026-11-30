import type {
  AgendaStage,
  Ballot,
  Outcome,
  OutcomeKind,
  Resolution,
} from '../model/agenda'
import { ARGENT, NEKRO } from '../model/factions'
import { cleanName, nameKey } from '../model/seats'
import type { ActionInput, Player } from '../model/types'
import type { VoteCount, VoterMark } from '../model/view'

/** The texts and the ballot drafts of the agenda screen. */

/** The taps of the agenda screen. */
export type AgendaTap = Extract<
  ActionInput,
  {
    kind:
      | 'outcomeKindSet'
      | 'ridersOpened'
      | 'votingOpened'
      | 'voteCast'
      | 'ballotSet'
      | 'voterMoved'
      | 'voterSkipped'
      | 'agendaReplaced'
      | 'resolveOpened'
      | 'agendaResolved'
      | 'votedAgain'
  }
>

/**
 * This device: its seat, and whether it is an admin device. A lost
 * connection keeps both, so a ballot that a player enters stays on screen.
 */
export interface AgendaDevice {
  seat: string | null
  admin: boolean
}

export const STAGE_NAMES: Record<AgendaStage, string> = {
  reveal: 'Reveal',
  discuss: 'Discuss',
  riders: 'Riders and cards',
  voting: 'Voting',
  resolving: 'Resolve',
}

export const STAGE_TEXT: Record<AgendaStage, string> = {
  reveal: 'The speaker reads the agenda aloud, with every outcome.',
  discuss: 'The players negotiate and make deals.',
  riders: 'The last call for riders and other cards before the first vote.',
  voting:
    'Each player votes in turn: an outcome and a number of votes, or abstain.',
  resolving: 'Confirm the outcome. Then resolve the card at the table.',
}

export const KIND_TEXT: Record<OutcomeKind, { name: string; about: string }> = {
  forAgainst: {
    name: 'For / Against',
    about: 'The card has a For and an Against',
  },
  electPlayer: { name: 'Elect Player', about: 'Any player in the game' },
  electOther: {
    name: 'Elect Other',
    about: 'A planet, a law, or an objective',
  },
}

/** Why a voter has their place, or does not vote, as the row says it. */
export const MARK_TEXT: Record<VoterMark, string> = {
  argent: 'Argent Flight · votes first',
  nekro: 'Nekro Virus · does not vote',
  next: 'Votes next on this agenda',
  last: 'Votes last on this agenda',
  skip: 'Skipped on this agenda',
  left: 'Left the game',
}

export const FOR: Outcome = { kind: 'for' }
export const AGAINST: Outcome = { kind: 'against' }
export const DISCARDED: Resolution = { kind: 'discarded' }
export const ABSTAIN: Ballot = { kind: 'abstain' }

/** The name of an outcome: For, Against, a player, or a typed name. */
export function outcomeName(outcome: Resolution, players: Player[]): string {
  switch (outcome.kind) {
    case 'for':
      return 'For'
    case 'against':
      return 'Against'
    case 'player':
      return players.find((p) => p.id === outcome.playerId)?.name ?? ''
    case 'other':
      return outcome.name.trim()
    case 'discarded':
      return 'Discarded, no outcome'
  }
}

/** Whether two outcomes are one, with names joined as the count joins them. */
export function sameOutcome(
  a: Resolution | null,
  b: Resolution | null,
): boolean {
  return a !== null && b !== null && outcomeKey(a) === outcomeKey(b)
}

/** The key of an outcome, for a list and for a comparison. */
export function outcomeKey(outcome: Resolution): string {
  switch (outcome.kind) {
    case 'player':
      return `player:${outcome.playerId}`
    case 'other':
      return `other:${nameKey(outcome.name)}`
    default:
      return outcome.kind
  }
}

/** The votes of the leading outcome, or of the tied outcomes, or 0. */
export function topVotes(count: VoteCount): number {
  return count.totals[0]?.votes ?? 0
}

/** Two or more outcomes share the most votes, so no outcome leads. */
export function isTie(count: VoteCount): boolean {
  return count.leader === null && topVotes(count) > 0
}

/** The ballot that a device enters, before Vote cast or Save sends it. */
export interface BallotDraft {
  outcome: Outcome | null
  /** The number of votes, or null while the field is empty. */
  votes: number | null
  /** Abstain takes the place of the outcome and keeps it for a change back. */
  abstain: boolean
  /** The new name in the field, on Elect Other. */
  typed: string
}

export const EMPTY_DRAFT: BallotDraft = {
  outcome: null,
  votes: null,
  abstain: false,
  typed: '',
}

/** The highest vote number that the field takes. */
export const MAX_VOTES = 999

/** A draft that starts from a ballot, for a ballot edit. */
export function draftOf(ballot: Ballot | null): BallotDraft {
  if (ballot === null) return EMPTY_DRAFT
  if (ballot.kind === 'abstain') return { ...EMPTY_DRAFT, abstain: true }
  return { ...EMPTY_DRAFT, outcome: ballot.outcome, votes: ballot.votes }
}

/** The ballot of a draft, or null while it lacks an outcome or a number. */
export function ballotOf(draft: BallotDraft): Ballot | null {
  if (draft.abstain) return ABSTAIN
  if (draft.outcome === null || draft.votes === null) return null
  return { kind: 'votes', outcome: draft.outcome, votes: draft.votes }
}

/** A typed name as an outcome, or null for an empty field. */
export function typedOutcome(typed: string): Outcome | null {
  return cleanName(typed) === null ? null : { kind: 'other', name: typed }
}

/**
 * The two faction rules of the voting order, with the players that they
 * act on, for the help of the Speaker & seating screen. A game of a build
 * before the rules keeps them off.
 */
export function voteRuleText(
  seated: Player[],
  factionVoteRules: boolean,
): string[] {
  if (!factionVoteRules) return []
  const argent = seated.find((p) => p.factionId === ARGENT)
  const nekro = seated.find((p) => p.factionId === NEKRO)
  return [
    ...(argent
      ? [`${argent.name}, the Argent Flight, votes first on each agenda.`]
      : []),
    ...(nekro ? [`${nekro.name}, the Nekro Virus, does not vote.`] : []),
  ]
}
