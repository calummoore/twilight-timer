import {
  OUTCOME_KINDS,
  VOTER_PLACES,
  type Ballot,
  type Outcome,
  type Resolution,
} from './agenda'
import { isFields, isNumber, type Fields } from './parse-fields'
import type { Action, ActionInput } from './types'

/** Parsers for the agenda taps, their outcomes, and their ballots. */

/** An agenda tap as a device sends it, or null when it cannot be read. */
export function parseAgendaInput(raw: Fields): ActionInput | null {
  const id = typeof raw.playerId === 'string' ? raw.playerId : null
  switch (raw.kind) {
    case 'outcomeKindSet': {
      const outcomeKind = OUTCOME_KINDS.find((k) => k === raw.outcomeKind)
      return outcomeKind ? { kind: raw.kind, outcomeKind } : null
    }
    case 'voteCast':
    case 'ballotSet': {
      const ballot = parseBallot(raw.ballot)
      return id && ballot ? { kind: raw.kind, playerId: id, ballot } : null
    }
    case 'voterMoved': {
      const place = VOTER_PLACES.find((p) => p === raw.place)
      return id && place ? { kind: raw.kind, playerId: id, place } : null
    }
    case 'voterSkipped': {
      const { skipped } = raw
      return id && typeof skipped === 'boolean'
        ? { kind: raw.kind, playerId: id, skipped }
        : null
    }
    case 'agendaResolved': {
      const outcome = parseResolution(raw.outcome)
      return outcome && { kind: raw.kind, outcome }
    }
    case 'votedAgain': {
      const outcome = parseOutcome(raw.outcome)
      return outcome && { kind: raw.kind, outcome }
    }
    case 'ridersOpened':
    case 'votingOpened':
    case 'resolveOpened':
    case 'agendaReplaced':
      return { kind: raw.kind }
    default:
      return null
  }
}

/**
 * An agenda tap of a build before the vote tally, which only a stored game
 * holds: a vote with no voter and no ballot, or a Resolve with no outcome.
 */
export function parseOlderAgendaTap(raw: Fields, at: number): Action | null {
  if (raw.kind === 'voteCast' && raw.playerId === null && raw.ballot === null)
    return { kind: raw.kind, at, playerId: null, ballot: null }
  if (raw.kind === 'agendaResolved' && raw.outcome === null)
    return { kind: raw.kind, at, outcome: null }
  return null
}

/** A ballot. The fold checks its votes against the agenda. */
function parseBallot(raw: unknown): Ballot | null {
  if (!isFields(raw)) return null
  if (raw.kind === 'abstain') return { kind: raw.kind }
  const outcome = parseOutcome(raw.outcome)
  if (raw.kind !== 'votes' || !outcome || !isNumber(raw.votes)) return null
  return { kind: raw.kind, outcome, votes: raw.votes }
}

function parseResolution(raw: unknown): Resolution | null {
  if (isFields(raw) && raw.kind === 'discarded') return { kind: raw.kind }
  return parseOutcome(raw)
}

function parseOutcome(raw: unknown): Outcome | null {
  if (!isFields(raw)) return null
  switch (raw.kind) {
    case 'for':
    case 'against':
      return { kind: raw.kind }
    case 'player':
      return typeof raw.playerId === 'string'
        ? { kind: raw.kind, playerId: raw.playerId }
        : null
    case 'other':
      return typeof raw.name === 'string'
        ? { kind: raw.kind, name: raw.name }
        : null
    default:
      return null
  }
}
