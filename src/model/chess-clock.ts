import type { ChessClock, Entry, EntryKind, TimerKey } from './types'

/** Each player's chess clock: the time used, against the time of the game. */
export interface ChessClockView {
  clock: ChessClock
  /** The time that each player used so far, for the players who used some. */
  usedMs: Record<string, number>
}

/** Whether a chess clock that is on counts the own timer of a player. */
export function countsKind(clock: ChessClock, kind: EntryKind): boolean {
  switch (kind) {
    case 'turn':
      return true
    case 'pick':
      return clock.picks
    case 'vote':
      return clock.votes
    default:
      return false
  }
}

/** Whether the chess clock takes the place of a time limit. */
export function replacesLimit(clock: ChessClock, key: TimerKey): boolean {
  if (!clock.on) return false
  switch (key) {
    case 'turn':
      return countsKind(clock, 'turn')
    case 'strategyPick':
      return countsKind(clock, 'pick')
    case 'vote':
      return countsKind(clock, 'vote')
    default:
      return false
  }
}

/**
 * The time that each player used. A reaction window charges each player who
 * responds until they mark done, so several clocks run at once. A battle
 * charges nobody.
 */
export function usedTimes(
  clock: ChessClock,
  entries: readonly Entry[],
): Record<string, number> {
  const used: Record<string, number> = {}
  const add = (id: string, ms: number) => {
    used[id] = (used[id] ?? 0) + ms
  }
  for (const e of entries) {
    if (e.playerId !== null && countsKind(clock, e.kind)) {
      add(e.playerId, e.durationMs)
    }
    if (!clock.reactions) continue
    for (const r of e.reactions ?? []) add(r.playerId, r.tookMs)
  }
  return used
}

/** The time that each player is past their chess clock, for those who are. */
export function clockOvertimes(
  clock: ChessClock | null,
  entries: readonly Entry[],
): Record<string, number> {
  if (!clock) return {}
  return Object.fromEntries(
    Object.entries(usedTimes(clock, entries)).flatMap(([id, ms]) =>
      ms > clock.ms ? [[id, ms - clock.ms]] : [],
    ),
  )
}
