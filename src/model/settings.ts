import type { ExpansionId } from './factions'
import { replacesLimit } from './chess-clock'
import type { ChessClock, Limits, LimitsChange, TimerKey } from './types'

export const ALARM_SOUNDS = ['klaxon', 'chime', 'beep'] as const
export type AlarmSound = (typeof ALARM_SOUNDS)[number]

/** Whether each expansion is in play. The base game always is. */
export type Expansions = Record<ExpansionId, boolean>

export interface Settings {
  /** Master switch. Off means pure tracking: no limit ever applies. */
  enforceLimits: boolean
  limits: Limits
  chessClock: ChessClock
  alarmOn: boolean
  alarmSound: AlarmSound
  keepAwake: boolean
  /** Show each player's game total on the rail, not only the current turn. */
  showCumulative: boolean
  /** The expansions that the table plays with. Setup offers their factions. */
  expansions: Expansions
}

/** The time limits of a game: the master switch, each limit, and the chess clock. */
export type LimitSettings = Pick<
  Settings,
  'enforceLimits' | 'limits' | 'chessClock'
>

/** Every expansion starts on, so a table that never chooses sees them all. */
export const DEFAULT_EXPANSIONS: Expansions = {
  pok: true,
  te: true,
  keleres: true,
}

export const DEFAULT_LIMITS: Limits = {
  turn: { on: true, ms: 180_000 },
  reactionWindow: { on: true, ms: 120_000 },
  agendaDiscussion: { on: true, ms: 240_000 },
  vote: { on: true, ms: 60_000 },
  statusPhase: { on: false, ms: 300_000 },
  strategyPick: { on: true, ms: 45_000 },
}

/** The chess clock ships off. */
export const DEFAULT_CHESS_CLOCK: ChessClock = {
  on: false,
  ms: 45 * 60_000,
  picks: true,
  votes: true,
  reactions: false,
}

/** Limits ship off: tracking is the product, enforcement is opt-in. */
export const DEFAULT_SETTINGS: Settings = {
  enforceLimits: false,
  limits: DEFAULT_LIMITS,
  chessClock: DEFAULT_CHESS_CLOCK,
  alarmOn: true,
  alarmSound: 'klaxon',
  keepAwake: true,
  showCumulative: true,
  expansions: DEFAULT_EXPANSIONS,
}

/** The limits at the end of a log: the limits in force from now on. */
export function limitsNow(log: readonly LimitsChange[]): LimitSettings {
  const last = log.at(-1)
  return last
    ? {
        enforceLimits: last.enforce,
        limits: last.limits,
        chessClock: last.chessClock,
      }
    : {
        enforceLimits: DEFAULT_SETTINGS.enforceLimits,
        limits: DEFAULT_SETTINGS.limits,
        chessClock: DEFAULT_SETTINGS.chessClock,
      }
}

/**
 * The limit for a timer at wall-clock time `at`, or null for no limit. A
 * timer that the chess clock counts has no limit of its own.
 */
export function limitAt(
  log: readonly LimitsChange[],
  key: TimerKey,
  at: number,
): number | null {
  let current: LimitsChange | undefined
  for (const change of log) {
    if (change.at > at) break
    current = change
  }
  if (!current?.enforce) return null
  if (replacesLimit(current.chessClock, key)) return null
  const limit = current.limits[key]
  return limit.on ? limit.ms : null
}
