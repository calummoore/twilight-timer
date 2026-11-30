import { AGENDA_STAGES, countBallots, type Ballot } from './agenda'
import {
  factionRule,
  voteQueue,
  voteRestartsOnLeave,
  type AgendaState,
} from './agenda-state'
import type { FoldState } from './fold-state'
import { voteOrder } from './orders'
import type { Entry } from './types'
import type { AgendaView, VoterMark, VoterRow } from './view'

/**
 * The agenda as the screens show it: the stage, the voters with their
 * ballots and marks, the count, and the discussion clock of the vote.
 * `entries` holds the closed entries and the running one.
 */
export function agendaView(
  s: FoldState,
  g: AgendaState,
  entries: Entry[],
): AgendaView {
  const mine = entries.filter(
    (e) => e.round === s.round && e.agenda === g.n && e.vote === g.vote,
  )
  // Replace agenda opens a new discussion entry, so the last one runs.
  const discussion = mine.findLast((e) => e.kind === 'discussion')
  const queue = voteQueue(s)
  const votingId = s.segment?.kind === 'vote' ? s.segment.playerId : null
  const voteMs = (id: string) =>
    mine
      .filter((e) => e.kind === 'vote' && e.playerId === id)
      .reduce((total, e) => total + e.durationMs, 0)
  const row = (
    playerId: string,
    state: VoterRow['state'],
    ballot: Ballot | null,
  ): VoterRow => ({
    playerId,
    state,
    mark: voterMark(s, g, playerId),
    ballot,
    durationMs: state === 'done' ? voteMs(playerId) : null,
  })
  const skipped = voteOrder(s.seats, s.speakerId).filter((id) =>
    g.skipped.has(id),
  )
  const at = AGENDA_STAGES.indexOf(g.stage)
  return {
    phase: 'agenda',
    agenda: g.n,
    vote: g.vote,
    stage: g.stage,
    skippedStages: AGENDA_STAGES.slice(0, at).filter(
      (stage) => !g.reached.includes(stage),
    ),
    outcomeKind: g.outcomeKind,
    revoteOn: g.revoteOn,
    restartsOnLeave: voteRestartsOnLeave(s, g),
    voters: [
      ...[...g.ballots].map(([id, ballot]) => row(id, 'done', ballot)),
      ...queue.map((id) => row(id, id === votingId ? 'now' : 'waiting', null)),
      ...skipped.map((id) => row(id, 'skipped', null)),
    ],
    count: {
      ...countBallots(g.ballots.values(), g.outcomeKind),
      toVote: queue.length,
    },
    discussionMs: discussion?.durationMs ?? 0,
    discussionLimitMs: discussion?.limitMs ?? null,
  }
}

/**
 * The mark of a voter: a player who left, a skip, the last order tap of the
 * table, or the Argent Flight rule.
 */
function voterMark(s: FoldState, g: AgendaState, id: string): VoterMark | null {
  const rule = factionRule(s, id)
  if (!s.seats.includes(id)) return 'left'
  if (g.skipped.has(id)) return rule === 'nekro' ? 'nekro' : 'skip'
  const move = g.moves.findLast((m) => m.playerId === id)
  if (move) return move.place
  return rule === 'argent' ? 'argent' : null
}
