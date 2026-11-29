import { nextTurn, toEntry, type FoldState } from './fold-state'
import type { Entry } from './types'

/** The reaction window of a strategic action: its entry, close, and limit. */

export interface Reaction {
  card: number
  byId: string
  /** The speaker when the window opened. */
  speakerAtStart: string
  startMs: number
  /** The window length when it opened, or null when no limit applies. */
  limitMs: number | null
  extraMs: number
  done: Map<string, number>
  others: string[]
}

export function reactionEntry(
  s: FoldState,
  r: Reaction,
  ms: number,
  running: boolean,
): Entry {
  const durationMs = Math.max(0, ms - r.startMs)
  const limitMs = r.limitMs === null ? null : r.limitMs + r.extraMs
  return {
    kind: 'reaction',
    phase: 'action',
    round: s.round,
    agenda: null,
    vote: null,
    playerId: null,
    startMs: r.startMs,
    durationMs,
    limitMs,
    overtimeMs: limitMs === null ? 0 : Math.max(0, durationMs - limitMs),
    card: r.card,
    reactions: r.others.map((playerId) => ({
      playerId,
      tookMs: r.done.get(playerId) ?? durationMs,
      marked: r.done.has(playerId),
    })),
    running,
  }
}

/**
 * Closes the reaction window and resumes the suspended turn. When no turn is
 * suspended, because the card player left or `endReaction` ended the turn,
 * the next turn starts instead, unless `advance` is false.
 */
export function closeReaction(s: FoldState, ms: number, advance = true): void {
  if (!s.reaction) return
  s.entries.push(reactionEntry(s, s.reaction, ms, false))
  s.reaction = null
  if (s.suspended) s.segment = { ...s.suspended, startMs: ms }
  else if (advance) nextTurn(s, ms)
  s.suspended = null
}

/**
 * A tap closes the reaction window: the last mark, Mark all done, or the
 * removal of the last player it waits for. The strategic action was the
 * action of the turn, so the turn ends where the window began, and the next
 * turn starts at the close. A game from an older build resumes the turn.
 */
export function endReaction(s: FoldState, ms: number, wall: number): void {
  if (s.game.windowEndsTurn) endSuspendedTurn(s, wall)
  closeReaction(s, ms)
}

/** The turn that opened the reaction window ends where the window began. */
export function endSuspendedTurn(s: FoldState, wall: number): void {
  if (!s.suspended) return
  s.entries.push(toEntry(s, s.suspended, s.suspended.startMs, wall, false))
  s.suspended = null
}

/**
 * In a game from an older build, a window with a limit closes itself when
 * the limit passes. Otherwise the window stays open and counts overtime.
 */
export function expireReaction(s: FoldState, ms: number): void {
  const r = s.reaction
  if (!r || r.limitMs === null || s.game.windowEndsTurn) return
  const end = r.startMs + r.limitMs + r.extraMs
  if (ms >= end) closeReaction(s, end)
}
