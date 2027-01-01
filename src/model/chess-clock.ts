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

/** The time of one entry that one player's chess clock counts. */
interface Charge {
  playerId: string
  entry: Entry
  ms: number
}

/**
 * What the chess clocks count, oldest first. A reaction window charges each
 * player who responds until they mark done, so several clocks run at once. A
 * battle charges nobody.
 */
function charges(clock: ChessClock, entries: readonly Entry[]): Charge[] {
  return entries.flatMap((entry) => {
    const { playerId, kind, durationMs } = entry
    if (playerId !== null && countsKind(clock, kind)) {
      return [{ playerId, entry, ms: durationMs }]
    }
    if (!clock.reactions) return []
    return (entry.reactions ?? []).map((r) => ({
      playerId: r.playerId,
      entry,
      ms: r.tookMs,
    }))
  })
}

/** The time that each player used. */
export function usedTimes(
  clock: ChessClock,
  entries: readonly Entry[],
): Record<string, number> {
  const used: Record<string, number> = {}
  for (const { playerId, ms } of charges(clock, entries)) {
    used[playerId] = (used[playerId] ?? 0) + ms
  }
  return used
}

/**
 * The part of each charge that is past the chess clock of its player. Null
 * is a chess clock that is off.
 */
export function lateCharges(
  clock: ChessClock | null,
  entries: readonly Entry[],
): Charge[] {
  if (!clock) return []
  const used: Record<string, number> = {}
  return charges(clock, entries).flatMap((charge) => {
    const before = used[charge.playerId] ?? 0
    const after = before + charge.ms
    used[charge.playerId] = after
    const ms = after - Math.max(before, clock.ms)
    return ms > 0 ? [{ ...charge, ms }] : []
  })
}
