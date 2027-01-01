import { countsKind, lateCharges } from './chess-clock'
import { gameTimeMs } from './pauses'
import type { ChessClock, Departure, Entry, EntryKind, Player } from './types'
import type { GameView } from './view'

export interface PlayerRoundStats {
  playerId: string
  turnMs: number
  /** Overtime on the player's own turns only. */
  turnOvertimeMs: number
  /** Time the player took to mark done in other players' reaction windows. */
  reactionMs: number
}

export interface RoundStats {
  round: number
  /** The round without the summary break at its end. */
  lengthMs: number
  strategyMs: number
  /** Own-turn time only. */
  actionMs: number
  reactionMs: number
  reactionCount: number
  /** The battles in the turns of the round, which no turn time counts. */
  battleMs: number
  battleCount: number
  statusMs: number
  agendaMs: number
  overtimeMs: number
  overLimitCount: number
  players: PlayerRoundStats[]
}

export interface PlayerGameStats {
  playerId: string
  turnMs: number
  turns: number
  averageMs: number
  worstMs: number
  /** The battles in the player's turns, which no turn time counts. */
  battleMs: number
  /** Limits passed: of turns, picks, and votes, and the chess clock. */
  overLimitCount: number
  /** Overtime on the player's own turns only. */
  turnOvertimeMs: number
  /** Overtime on every limit: turns, picks, votes, and the chess clock. */
  limitOvertimeMs: number
  reactionMs: number
  /** Share of all own-turn time, from 0 to 1. */
  share: number
}

export interface LongTurn {
  playerId: string
  round: number
  durationMs: number
  card: number | null
}

export interface GameStats {
  totalMs: number
  rounds: number
  turns: number
  reactionCount: number
  battleCount: number
  averageTurnMs: number
  overtimeMs: number
  overLimitCount: number
  longestRound: { round: number; lengthMs: number } | null
  phases: {
    turnsMs: number
    reactionMs: number
    battleMs: number
    /** Game time that no player is charged for, outside every phase. */
    ruleCheckMs: number
    agendaMs: number
    statusMs: number
    strategyMs: number
    betweenMs: number
  }
  players: PlayerGameStats[]
  longestTurns: LongTurn[]
}

/** The players in the game during `round`: all but those who left before it. */
export function playersOfRound(
  players: readonly Player[],
  departures: readonly Departure[],
  round: number,
): string[] {
  const leftIn = new Map(departures.map((d) => [d.playerId, d.round]))
  return players
    .map((p) => p.id)
    .filter((id) => (leftIn.get(id) ?? round) >= round)
}

/** The stats of one round. `chess` is the chess clock that is on, or null. */
export function roundStats(
  entries: readonly Entry[],
  round: number,
  playerIds: readonly string[],
  chess: ChessClock | null = null,
): RoundStats {
  const mine = entries.filter((e) => e.round === round && e.phase !== 'summary')
  const turns = mine.filter((e) => e.kind === 'turn')
  const windows = mine.filter((e) => e.kind === 'reaction')
  const battles = mine.filter((e) => e.kind === 'battle')
  const late = lateCharges(chess, entries).filter(
    (c) => c.entry.round === round,
  )
  const limited = ownLimits(chess, mine)
  return {
    round,
    lengthMs: sum(mine),
    strategyMs: sum(mine.filter((e) => e.phase === 'strategy')),
    actionMs: sum(turns),
    reactionMs: sum(windows),
    reactionCount: windows.length,
    battleMs: sum(battles),
    battleCount: battles.length,
    statusMs: sum(mine.filter((e) => e.phase === 'status')),
    agendaMs: sum(mine.filter((e) => e.phase === 'agenda')),
    overtimeMs: overtime(limited) + lateMs(late),
    overLimitCount:
      limited.filter((e) => e.overtimeMs > 0).length + latePlayers(late),
    players: playerIds
      .map((playerId) => {
        const own = turns.filter((e) => e.playerId === playerId)
        return {
          playerId,
          turnMs: sum(own),
          turnOvertimeMs:
            overtime(ownLimits(chess, own)) + lateMs(late, playerId, 'turn'),
          reactionMs: reactionTime(windows, playerId),
        }
      })
      .sort((a, b) => b.turnMs + b.reactionMs - (a.turnMs + a.reactionMs)),
  }
}

/**
 * The post-game stats of a derived game. Their total is the game clock,
 * because they add the rule-check time to the entries.
 */
export function postGameStats(game: GameView): GameStats {
  return gameStats(
    game.entries,
    game.players.map((p) => p.id),
    gameTimeMs(game.reasonTotals),
    game.chessClock?.clock ?? null,
  )
}

/**
 * Stats for the whole game. `ruleCheckMs` is the rule-check time, also game
 * time, and `chess` is the chess clock that is on, or null. A player past
 * their chess clock is over one limit.
 */
export function gameStats(
  entries: readonly Entry[],
  playerIds: readonly string[],
  ruleCheckMs = 0,
  chess: ChessClock | null = null,
): GameStats {
  const turns = entries.filter((e) => e.kind === 'turn')
  const windows = entries.filter((e) => e.kind === 'reaction')
  const battles = entries.filter((e) => e.kind === 'battle')
  const turnsMs = sum(turns)
  const late = lateCharges(chess, entries)
  const limited = ownLimits(chess, entries)
  const rounds = Math.max(0, ...entries.map((e) => e.round))
  const roundLengths = Array.from({ length: rounds }, (_, i) => ({
    round: i + 1,
    lengthMs: roundStats(entries, i + 1, []).lengthMs,
  }))
  return {
    totalMs: sum(entries) + ruleCheckMs,
    rounds,
    turns: turns.length,
    reactionCount: windows.length,
    battleCount: battles.length,
    averageTurnMs: turns.length ? turnsMs / turns.length : 0,
    overtimeMs: overtime(limited) + lateMs(late),
    overLimitCount:
      limited.filter((e) => e.overtimeMs > 0).length + latePlayers(late),
    longestRound: roundLengths.reduce<GameStats['longestRound']>(
      (best, r) => (!best || r.lengthMs > best.lengthMs ? r : best),
      null,
    ),
    phases: {
      turnsMs,
      reactionMs: sum(windows),
      battleMs: sum(battles),
      ruleCheckMs,
      agendaMs: sum(entries.filter((e) => e.phase === 'agenda')),
      statusMs: sum(entries.filter((e) => e.phase === 'status')),
      strategyMs: sum(entries.filter((e) => e.phase === 'strategy')),
      betweenMs: sum(entries.filter((e) => e.phase === 'summary')),
    },
    players: playerIds
      .map((playerId) => {
        const own = turns.filter((e) => e.playerId === playerId)
        const mineAll = limited.filter((e) => e.playerId === playerId)
        const clockMs = lateMs(late, playerId)
        const turnMs = sum(own)
        return {
          playerId,
          turnMs,
          turns: own.length,
          averageMs: own.length ? turnMs / own.length : 0,
          worstMs: Math.max(0, ...own.map((e) => e.durationMs)),
          battleMs: sum(battles.filter((e) => e.playerId === playerId)),
          overLimitCount:
            mineAll.filter((e) => e.overtimeMs > 0).length +
            (clockMs > 0 ? 1 : 0),
          turnOvertimeMs:
            overtime(ownLimits(chess, own)) + lateMs(late, playerId, 'turn'),
          limitOvertimeMs: overtime(mineAll) + clockMs,
          reactionMs: reactionTime(windows, playerId),
          share: turnsMs ? turnMs / turnsMs : 0,
        }
      })
      .sort((a, b) => b.turnMs - a.turnMs),
    longestTurns: [...turns]
      .sort((a, b) => b.durationMs - a.durationMs)
      .slice(0, 4)
      .map((e) => ({
        playerId: e.playerId ?? '',
        round: e.round,
        durationMs: e.durationMs,
        card: e.card,
      })),
  }
}

function sum(entries: readonly Entry[]): number {
  return entries.reduce((total, e) => total + e.durationMs, 0)
}

/**
 * The entries whose own limit counts. The chess clock takes the place of the
 * limit on what it counts, also for an entry from before the table turned it
 * on, so no time is overtime twice.
 */
function ownLimits(
  chess: ChessClock | null,
  entries: readonly Entry[],
): readonly Entry[] {
  return chess ? entries.filter((e) => !countsKind(chess, e.kind)) : entries
}

type Late = ReturnType<typeof lateCharges>

/** The time past the chess clock: of every player, or of one, or of one kind. */
function lateMs(late: Late, playerId?: string, kind?: EntryKind): number {
  return late
    .filter((c) => playerId === undefined || c.playerId === playerId)
    .filter((c) => kind === undefined || c.entry.kind === kind)
    .reduce((all, c) => all + c.ms, 0)
}

function latePlayers(late: Late): number {
  return new Set(late.map((c) => c.playerId)).size
}

function overtime(entries: readonly Entry[]): number {
  return entries.reduce((total, e) => total + e.overtimeMs, 0)
}

function reactionTime(windows: readonly Entry[], playerId: string): number {
  return windows.reduce(
    (total, e) =>
      total + (e.reactions?.find((r) => r.playerId === playerId)?.tookMs ?? 0),
    0,
  )
}
