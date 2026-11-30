import type {
  Ballot,
  Outcome,
  OutcomeKind,
  Resolution,
  VoterPlace,
} from './agenda'
import type { FactionId } from './factions'
import type { Colour } from './rules'

export interface Player {
  id: string
  name: string
  colour: Colour
  /** The faction from the official list. Every player has one. */
  factionId: FactionId
}

/** What a seat holds before Start game. A seat can still lack a faction. */
export interface SeatValues {
  name: string
  colour: Colour
  factionId: FactionId | null
}

/**
 * A seat of the setup: a player of the game to come. Start game turns the
 * seats into players, so it waits until every seat has a faction.
 */
export interface Seat extends SeatValues {
  id: string
}

export const TIMER_KEYS = [
  'turn',
  'reactionWindow',
  'agendaDiscussion',
  'vote',
  'statusPhase',
  'strategyPick',
] as const
export type TimerKey = (typeof TIMER_KEYS)[number]

export interface TimerLimit {
  on: boolean
  ms: number
}
export type Limits = Record<TimerKey, TimerLimit>

/** Time-limit settings in force from `at` (wall-clock ms) onwards. */
export interface LimitsChange {
  at: number
  enforce: boolean
  limits: Limits
}

/** A wall-clock range that is charged to nobody: a pause or undone time. */
export interface Interval {
  from: number
  to: number | null
}

/** Why the table paused. A pause without a reason is a plain pause. */
export const PAUSE_REASONS = ['ruleCheck'] as const
export type PauseReason = (typeof PAUSE_REASONS)[number]

/** A part of a pause with a reason, such as one rule check. */
export interface ReasonRange extends Interval {
  reason: PauseReason
}

/**
 * A pause, with its reason ranges, oldest first, each inside the pause. The
 * time outside every range is plain pause time, which no stat counts.
 */
export interface Pause extends Interval {
  reasons: ReasonRange[]
}

/** One tap at the table, or an agenda tap of an older build. */
export type Action = Tap | OlderAgendaTap

/** One tap at the table. `at` is the wall-clock time in ms. */
type Tap =
  | { kind: 'cardPicked'; at: number; playerId: string; card: number }
  | { kind: 'phaseStepped'; at: number }
  | { kind: 'turnEnded'; at: number }
  | { kind: 'passed'; at: number }
  /** `card` is null in a game from an older build, which gave each player one. */
  | { kind: 'strategyCardPlayed'; at: number; card: number | null }
  | { kind: 'reactionDone'; at: number; playerId: string }
  | { kind: 'reactionExtended'; at: number; ms: number }
  | { kind: 'reactionClosed'; at: number }
  | { kind: 'statusStepToggled'; at: number; step: number }
  | { kind: 'custodiansSet'; at: number; removed: boolean }
  /** The kind of outcome on the agenda card. It moves Reveal to Discuss. */
  | { kind: 'outcomeKindSet'; at: number; outcomeKind: OutcomeKind }
  /** Discuss ends: the last call for riders and other cards. */
  | { kind: 'ridersOpened'; at: number }
  | { kind: 'votingOpened'; at: number }
  /** The current voter casts a ballot. */
  | { kind: 'voteCast'; at: number; playerId: string; ballot: Ballot }
  /** An admin device enters or changes the ballot of a voter. */
  | { kind: 'ballotSet'; at: number; playerId: string; ballot: Ballot }
  /** An order tap for this vote: the voter votes next, or last. */
  | { kind: 'voterMoved'; at: number; playerId: string; place: VoterPlace }
  /** Skip, or Add back with false: whether the voter sits out this vote. */
  | { kind: 'voterSkipped'; at: number; playerId: string; skipped: boolean }
  /** Veto, Quash, or Political Favor: a new agenda with the same number. */
  | { kind: 'agendaReplaced'; at: number }
  /** Resolve now: the agenda goes to Resolve from an earlier stage. */
  | { kind: 'resolveOpened'; at: number }
  /** Resolve keeps the outcome and ends the agenda. */
  | { kind: 'agendaResolved'; at: number; outcome: Resolution }
  /** Miscount Disclosed: the vote elects a law, and the next vote is on it. */
  | { kind: 'votedAgain'; at: number; outcome: Outcome }
  | { kind: 'speakerMoved'; at: number; playerId: string }
  /** A player moves into the seat of `toId`, and the seats between shift. */
  | { kind: 'seatMoved'; at: number; playerId: string; toId: string }
  | { kind: 'naaluTokenMoved'; at: number; playerId: string }
  | { kind: 'playerRemoved'; at: number; playerId: string }
  | { kind: 'gameEnded'; at: number }

/**
 * The agenda taps of a build before the vote tally, which only a stored game
 * holds: a vote of the current voter with no ballot, and a Resolve that kept
 * no outcome.
 */
type OlderAgendaTap =
  | { kind: 'voteCast'; at: number; playerId: null; ballot: null }
  | { kind: 'agendaResolved'; at: number; outcome: null }

/** A tap as a device sends it, before it gets its timestamp. */
export type ActionInput = Tap extends infer A
  ? A extends Tap
    ? Omit<A, 'at'>
    : never
  : never

/**
 * A stored game. State is never stored: it is a fold over `actions`.
 * Undo pops the last action.
 */
export interface Game {
  version: 8
  startedAt: number
  /** Seat order at the start, clockwise. Seat moves change it later. */
  players: Player[]
  firstSpeakerId: string
  /**
   * The Naalu player, who gets the Naalu "0" token back each round while
   * they are in the game, or null. A game from a build before the Naalu
   * token has null, because its log follows card order.
   */
  naaluTokenOwnerId: string | null
  /**
   * True when a tap that closes a reaction window also ends the turn. The
   * window then stays open past its limit, so that only a tap ends a turn.
   * A game from a build before this rule has false: its window close resumes
   * the turn, and its window closes itself at its limit.
   */
  windowEndsTurn: boolean
  /**
   * True when two faction rules act on each agenda vote: the Argent Flight
   * votes first, and the Nekro Virus starts skipped. A game from a build
   * before these rules has false. Its votes name no voter, so they stay with
   * the voters of the order around the table, and only it holds the older
   * agenda taps.
   */
  factionVoteRules: boolean
  actions: Action[]
  pauses: Pause[]
  voids: Interval[]
  limitsLog: LimitsChange[]
}

export const PHASES = [
  'strategy',
  'action',
  'status',
  'agenda',
  'summary',
  'ended',
] as const
export type Phase = (typeof PHASES)[number]

export type EntryKind =
  'pick' | 'turn' | 'reaction' | 'status' | 'discussion' | 'vote' | 'table'

/** A player who left the game, and the round in which they left. */
export interface Departure {
  playerId: string
  round: number
}

export interface ReactionTime {
  playerId: string
  /** Time until the player marked done, or the whole window if they did not. */
  tookMs: number
  marked: boolean
}

/** One timed unit of the game. Its times leave out every pause and undone range. */
export interface Entry {
  kind: EntryKind
  phase: Exclude<Phase, 'ended'>
  round: number
  /** The agenda number for agenda-phase entries, else null. */
  agenda: number | null
  /** The vote on the agenda, from 1, for agenda-phase entries, else null. */
  vote: number | null
  /** The player charged, or null for table time. */
  playerId: string | null
  startMs: number
  durationMs: number
  limitMs: number | null
  overtimeMs: number
  /** The strategy card played in a turn, or the card of a reaction window. */
  card: number | null
  reactions: ReactionTime[] | null
  running: boolean
}
