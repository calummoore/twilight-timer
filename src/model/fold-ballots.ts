import { keptBallot, sameBallot } from './agenda'
import { currentVoter, olderVoteLog, voteQueue } from './agenda-state'
import {
  close,
  followOrder,
  openVoteSegment,
  type FoldState,
} from './fold-state'
import type { Action } from './types'

/** The taps of a vote: a ballot, a ballot edit, and the order taps. */
export type BallotAction = Extract<
  Action,
  { kind: 'voteCast' | 'ballotSet' | 'voterMoved' | 'voterSkipped' }
>

/**
 * The current voter casts a ballot, and the next voter's clock starts. An
 * admin device changes a ballot until Resolve ends the agenda. The order
 * taps act on the voters who have not voted, from Reveal to the vote, and
 * the vote clock follows a new current voter.
 */
export function stepBallot(s: FoldState, a: BallotAction, ms: number): boolean {
  const g = s.agenda
  if (!g) return false
  switch (a.kind) {
    case 'voteCast': {
      const voter = currentVoter(s)
      if (g.stage !== 'voting' || voter === null) return false
      // A vote of an older build names no voter and keeps no ballot.
      const older = a.playerId === null && a.ballot === null && olderVoteLog(s)
      const ballot = a.ballot && keptBallot(a.ballot, g.outcomeKind, s.seats)
      if (!older && (a.playerId !== voter || !ballot)) return false
      close(s, ms, a.at)
      g.ballots.set(voter, ballot)
      openVoteSegment(s, ms)
      return true
    }
    case 'ballotSet': {
      // In Resolve, a voter with no ballot can still get one.
      const late = g.stage === 'resolving' && voteQueue(s).includes(a.playerId)
      if (!g.ballots.has(a.playerId) && !late) return false
      const ballot = keptBallot(a.ballot, g.outcomeKind, s.seats)
      if (!ballot || sameBallot(g.ballots.get(a.playerId), ballot)) return false
      g.ballots.set(a.playerId, ballot)
      return true
    }
    case 'voterMoved': {
      const queue = voteQueue(s)
      if (g.stage === 'resolving' || !queue.includes(a.playerId)) return false
      const now = g.stage === 'voting' ? (queue[0] ?? null) : null
      // The voter who votes now cannot vote next.
      if (a.place === 'next' && a.playerId === now) return false
      const after = a.place === 'next' ? now : null
      g.moves.push({ playerId: a.playerId, place: a.place, after })
      followOrder(s, ms, a.at)
      return true
    }
    case 'voterSkipped': {
      const waiting = s.seats.includes(a.playerId) && !g.ballots.has(a.playerId)
      if (g.stage === 'resolving' || !waiting) return false
      if (g.skipped.has(a.playerId) === a.skipped) return false
      if (a.skipped) g.skipped.add(a.playerId)
      else g.skipped.delete(a.playerId)
      followOrder(s, ms, a.at)
      return true
    }
  }
}
