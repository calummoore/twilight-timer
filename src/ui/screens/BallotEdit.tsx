import { useState } from 'react'
import { sameBallot, type Ballot } from '../../model/agenda'
import type { AgendaView, GameView, VoterRow } from '../../model/view'
import { ABSTAIN, ballotOf, draftOf, type AgendaTap } from '../agenda'
import type { Rights } from '../rights'
import { BallotEntry } from './BallotEntry'

/**
 * The ballot of a voter, open in the row on an admin device, for
 * Distinguished Councilor, Bribery, or a mis-entry. In Resolve, it also
 * takes the ballot of a voter who has none. Save keeps a changed ballot.
 */
export function BallotEdit(props: {
  game: GameView
  view: AgendaView
  row: VoterRow
  rights: Rights
  onClose: () => void
  onTap: (tap: AgendaTap) => void
}) {
  const { game, view, row } = props
  const [draft, setDraft] = useState(() => draftOf(row.ballot))
  const ballot = ballotOf(draft)
  const setOf = (b: Ballot): AgendaTap => ({
    kind: 'ballotSet',
    playerId: row.playerId,
    ballot: b,
  })
  // The rights of a ballot edit do not depend on the ballot.
  const may = props.rights.may(setOf(ballot ?? ABSTAIN))
  const save = () => {
    if (ballot && !sameBallot(row.ballot, ballot)) props.onTap(setOf(ballot))
    props.onClose()
  }

  return (
    <div className="bedit">
      <BallotEntry
        kind={view.outcomeKind}
        draft={draft}
        onDraft={setDraft}
        players={game.players.filter((p) => game.seated.includes(p.id))}
        names={view.count.totals}
      />
      <div className="bbtns">
        <button className="mini" onClick={props.onClose}>
          Cancel
        </button>
        <button
          className="mini dn"
          disabled={!may || ballot === null}
          onClick={save}
        >
          Save
        </button>
      </div>
    </div>
  )
}
