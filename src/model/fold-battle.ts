import { close, open, type FoldState } from './fold-state'

/**
 * A battle starts in the running turn. The turn clock stops, and the battle
 * gets its own entry, so no turn time counts it.
 */
export function startBattle(s: FoldState, ms: number): boolean {
  const seg = s.segment
  if (seg?.kind !== 'turn') return false
  s.suspended = { ...seg, bankedMs: seg.bankedMs + (ms - seg.startMs) }
  open(s, 'battle', seg.playerId, null, ms)
  return true
}

/** The battle ends, and the clock of its turn runs on from where it stopped. */
export function endBattle(s: FoldState, ms: number, wall: number): boolean {
  if (s.segment?.kind !== 'battle' || !s.suspended) return false
  close(s, ms, wall)
  s.segment = { ...s.suspended, startMs: ms }
  s.suspended = null
  return true
}
