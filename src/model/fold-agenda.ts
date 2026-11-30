import {
  beforeVote,
  fitsKind,
  keptOutcome,
  type Outcome,
  type Resolution,
} from './agenda'
import {
  enterStage,
  newVote,
  olderVoteLog,
  type AgendaState,
} from './agenda-state'
import {
  close,
  open,
  openResolve,
  openVoteSegment,
  startSummary,
  type FoldState,
} from './fold-state'
import { AGENDAS_PER_ROUND } from './rules'
import type { Action } from './types'

/** The taps that move an agenda through its stages, and that end a vote. */
export type StageAction = Extract<
  Action,
  {
    kind:
      | 'outcomeKindSet'
      | 'ridersOpened'
      | 'votingOpened'
      | 'resolveOpened'
      | 'agendaReplaced'
      | 'votedAgain'
      | 'agendaResolved'
  }
>

/** The agenda phase starts, or its next agenda, in Reveal. */
export function startAgenda(s: FoldState, n: number, ms: number): void {
  s.phase = 'agenda'
  startVote(s, n, 1, null, ms)
}

/**
 * Reveal, Discuss, and Riders and cards share one discussion entry, from
 * Reveal to Open voting. Resolve is open from every stage. Replace agenda
 * and Vote again start a new vote in Reveal, with a new discussion entry.
 */
export function stepStage(s: FoldState, a: StageAction, ms: number): boolean {
  const g = s.agenda
  if (!g) return false
  switch (a.kind) {
    case 'outcomeKindSet':
      // A mis-tap can change until voting opens. A missing kind can be set.
      if (a.outcomeKind === g.outcomeKind) return false
      if (!beforeVote(g.stage) && g.outcomeKind !== null) return false
      g.outcomeKind = a.outcomeKind
      if (g.stage === 'reveal') enterStage(g, 'discuss')
      return true
    case 'ridersOpened':
      if (g.stage !== 'discuss') return false
      enterStage(g, 'riders')
      return true
    case 'votingOpened':
      // Voting opens from Riders and cards. A game of an older build opened
      // it from its one earlier stage, which folds as Reveal.
      if (g.stage !== 'riders' && !(olderVoteLog(s) && beforeVote(g.stage)))
        return false
      close(s, ms, a.at)
      openVoteSegment(s, ms)
      return true
    case 'resolveOpened':
      if (g.stage === 'resolving') return false
      close(s, ms, a.at)
      openResolve(s, ms)
      return true
    case 'agendaReplaced':
      // The rules make the new card a new agenda, so no tap of the old stays.
      if (!beforeVote(g.stage)) return false
      close(s, ms, a.at)
      startVote(s, g.n, g.vote, null, ms)
      return true
    case 'votedAgain':
      // Miscount Disclosed elects a law, so only an Elect Other vote repeats.
      if (g.stage !== 'resolving' || g.outcomeKind !== 'electOther')
        return false
      if (!fitsKind(a.outcome, g.outcomeKind, s.ring)) return false
      close(s, ms, a.at)
      startVote(s, g.n, g.vote + 1, keptOutcome(a.outcome), ms)
      return true
    case 'agendaResolved':
      // Resolve needs an outcome, from every stage.
      if (a.outcome === null ? !olderVoteLog(s) : !resolves(s, g, a.outcome))
        return false
      close(s, ms, a.at)
      if (g.n < AGENDAS_PER_ROUND) startAgenda(s, g.n + 1, ms)
      else startSummary(s, ms)
      return true
  }
}

/**
 * The outcomes that Resolve keeps: one of the kind, or "Discarded, no
 * outcome". The table is the authority, so a player who left still counts.
 */
function resolves(s: FoldState, g: AgendaState, outcome: Resolution): boolean {
  return (
    outcome.kind === 'discarded' ||
    // A player who left is no outcome. A game of an older build kept them.
    fitsKind(outcome, g.outcomeKind, olderVoteLog(s) ? s.ring : s.seats)
  )
}

/** A vote starts in Reveal, with its discussion entry. */
function startVote(
  s: FoldState,
  n: number,
  vote: number,
  revoteOn: Outcome | null,
  ms: number,
): void {
  s.agenda = newVote(s, n, vote, revoteOn)
  open(s, 'discussion', null, 'agendaDiscussion', ms)
}
