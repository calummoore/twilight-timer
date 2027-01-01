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

/**
 * One total for each player for the whole game. A player's turns always use
 * it, and the table chooses what else does.
 */
export interface ChessClock {
  on: boolean
  /** The time of each player. */
  ms: number
  /** The player's strategy picks use it. */
  picks: boolean
  /** The player's agenda votes use it. */
  votes: boolean
  /** The player's time to mark done in reaction windows uses it. */
  reactions: boolean
}

/**
 * Time-limit settings in force from `at` (wall-clock ms) onwards. The chess
 * clock of the last change applies to the whole game.
 */
export interface LimitsChange {
  at: number
  enforce: boolean
  limits: Limits
  chessClock: ChessClock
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

/** One tap at the table. `at` is the wall-clock time in ms. */
export type Action =
  | { kind: 'cardPicked'; at: number; playerId: string; card: number }
  | { kind: 'phaseStepped'; at: number }
  | { kind: 'turnEnded'; at: number }
  | { kind: 'passed'; at: number }
  /** A battle in the turn: the turn clock stops until the battle ends. */
  | { kind: 'battleStarted'; at: number }
  | { kind: 'battleEnded'; at: number }
  /** `card` is null in a game from an older build, which gave each player one. */
  | { kind: 'strategyCardPlayed'; at: number; card: number | null }
  | { kind: 'reactionDone'; at: number; playerId: string }
  | { kind: 'reactionExtended'; at: number; ms: number }
  | { kind: 'reactionClosed'; at: number }
  | { kind: 'statusStepToggled'; at: number; step: number }
  | { kind: 'custodiansSet'; at: number; removed: boolean }
  | { kind: 'votingOpened'; at: number }
  | { kind: 'voteCast'; at: number }
  | { kind: 'agendaResolved'; at: number }
  | { kind: 'speakerMoved'; at: number; playerId: string }
  /** A player moves into the seat of `toId`, and the seats between shift. */
  | { kind: 'seatMoved'; at: number; playerId: string; toId: string }
  | { kind: 'naaluTokenMoved'; at: number; playerId: string }
  | { kind: 'playerRemoved'; at: number; playerId: string }
  | { kind: 'gameEnded'; at: number }

/** An action before it gets its timestamp. */
export type ActionInput = Action extends infer A
  ? A extends Action
    ? Omit<A, 'at'>
    : never
  : never

/**
 * A stored game. State is never stored: it is a fold over `actions`.
 * Undo pops the last action.
 */
export interface Game {
  version: 9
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
  | 'pick'
  | 'turn'
  | 'battle'
  | 'reaction'
  | 'status'
  | 'discussion'
  | 'vote'
  | 'table'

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
  /**
   * The player charged, or null for table time. A battle names the player
   * whose turn it is part of, and no turn time counts it.
   */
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
