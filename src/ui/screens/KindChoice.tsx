import { OUTCOME_KINDS, type OutcomeKind } from '../../model/agenda'
import { KIND_TEXT } from '../agenda'
import type { Rights } from '../rights'

/**
 * The three kinds of outcome on an agenda card. Reveal shows them, and so
 * do Change, and Resolve or a vote before the table tapped a kind. `flush`
 * drops the padding inside a panel that has its own.
 */
export function KindChoice(props: {
  current: OutcomeKind | null
  rights: Rights
  flush?: boolean
  onPick: (kind: OutcomeKind) => void
}) {
  return (
    <div className="ag-kinds" style={props.flush ? { padding: 0 } : undefined}>
      {OUTCOME_KINDS.map((outcomeKind) => (
        <button
          key={outcomeKind}
          className="kind"
          aria-pressed={outcomeKind === props.current}
          disabled={!props.rights.may({ kind: 'outcomeKindSet', outcomeKind })}
          onClick={() => props.onPick(outcomeKind)}
        >
          <b>{KIND_TEXT[outcomeKind].name}</b>
          <span>{KIND_TEXT[outcomeKind].about}</span>
        </button>
      ))}
    </div>
  )
}
