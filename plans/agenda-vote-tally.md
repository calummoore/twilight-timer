# Agenda vote tally

Status: Active. On branch `ben/agenda-vote-tally`, from `ben/dev`, no pull
request yet. The pull request targets `ben/dev`. The pull request that completes the work deletes this plan, as the `plans`
skill says.

The agenda phase starts when the table turns on "Custodians token removed" on
the Status screen. Each round then has two agendas. Today each agenda has a
discussion clock, a clock for each voter in the voting order, and Resolve. The
app records no votes and no outcomes. The MVP plan left out the vote tally on
purpose, and the mockup shows a "Running tally" panel marked Later.

This change adds the tally. Each agenda goes through five stages: Reveal,
Discuss, Riders and cards, Voting, and Resolve. Each Vote cast tap carries a
ballot: an outcome and a number of votes, or an abstain. The screen shows the
running count. The table can change the voting order for one agenda, skip a
voter, replace the agenda, edit a ballot before Resolve, and vote again on a
law. Resolve suggests the leading outcome, and the table confirms or overrides
it. The app does not apply card effects. It applies two faction rules that act
on every agenda: the Argent Flight votes first, and the Nekro Virus does not
vote. The table can override both.

The change does not cover: records of riders and predictions, a list of agenda
card names, secret ballots for the Thunder's Edge event Hidden Agenda, the
Executive Order vote in the action phase, a "reverse the order" control for
the Codex I Hack Election, and agenda results on the Round Summary and Stats
screens. The rules research is in `.context/agenda-voting/`. Git ignores that
folder.

Decisions:

- 2026-11-29, Benjamin: item 1, option B. Each Vote cast tap carries a ballot
  in the derived voting order, and the table can edit a ballot before Resolve.
  Alternatives: A, the totals for each outcome typed at Resolve, and C, a
  tally that applies the card and faction rules. Reason: B keeps who voted for
  what, which about half of games need. It also follows the product rule "if
  the app is wrong, the table is right".
- 2026-11-29, Benjamin: item 2, option B. Manual order controls for the
  current agenda, "Votes next", "Votes last", and "Skip", and two automatic
  faction rules: the Argent Flight votes first, and the Nekro Virus is
  skipped. Alternatives: A, manual controls only, and C, a named button for
  each card. Reason: Zeal and Galactic Threat act on every agenda, and the
  manual controls cover every other card.
- 2026-11-29, Benjamin: item 3, option A. A player who may not vote is
  skipped, and the app keeps no reason or prediction. Alternatives: B, keep
  the predicted outcome, and C, keep the rider card and its reward. Reason:
  the MVP counts votes and keeps the order. Predictions can come later.
- 2026-11-29, Benjamin: item 4, option A. In the Reveal stage, the table taps
  the outcome kind: For/Against, Elect Player, or Elect Other. For Elect
  Other, a voter types a name, and later voters can tap a name that is
  already in a ballot. Alternatives: B, pick the agenda card from a list of
  the 63 cards, and C, A with an optional card name. Reason: the card list is
  extra scope, and the outcome kind is enough for the count.
- 2026-11-29, Benjamin: item 5, option B. Ballots stay editable until
  Resolve. Resolve suggests the leading outcome, asks the speaker on a tie,
  and accepts any outcome or "Discarded, no outcome". The table can also
  replace the agenda and vote again on a law. Alternatives: A, without
  Replace agenda and Vote again, and C, with secret ballots and the Executive
  Order vote. Reason: Veto, Quash, Political Favor, and Miscount Disclosed are
  occasional, and without these controls the kept agendas do not match the
  cards.
- 2026-11-29, Benjamin: item 6, option C. Five stages for each agenda:
  Reveal, Discuss, Riders and cards, Voting, and Resolve. Alternatives: A,
  keep the three current stages with prompt text, and B, four stages with
  Discuss and riders in one stage. Reason: the stages follow the order of the
  rules, and the rider stage is the last call that the rules need before the
  first vote.
- 2026-11-29: the options check of the six decisions recommended 1D, 5D, and
  6D in place of 1B, 5B, and 6C. The report is in
  `.context/agenda-vote-tally/options-check.md`.
- 2026-11-29, Benjamin: item 1, option D, in place of B. A seated device
  enters its ballot only on its own vote. After that vote, only an admin
  device adds late votes or fixes a ballot. Alternatives: B, every ballot
  editable by its own device, E, a seated device may only add votes to its
  own outcome, and F, an optional ballot. Reason: D keeps the rights row
  "Cast a vote" and the rule that a player can only add votes to their
  outcome after the vote.
- 2026-11-29, Benjamin: item 5, option D, in place of B. B, and Resolve
  stays available from every stage, as today, for an agenda with no vote,
  such as Committee Formation. Alternatives: A, B, and C as above. Reason: it
  keeps a behaviour that the app already has.
- 2026-11-29, Benjamin: item 6, option D, in place of C. The five stages stay
  on the screen, and one discussion entry runs from Reveal to Open voting.
  Alternatives: C, a separate `riders` entry with no limit, and E, C with a
  new riders limit in Settings. Reason: the discussion limit then covers all
  time before the vote, as the Settings screen says. Cost: the stats do not
  show rider time apart from discussion time.
- 2026-11-30, Benjamin: the mockup of Milestone 1 "looks good". Go for
  Milestones 2 to 6. Milestone 2 and the model milestones run side by side,
  because they change different files and the plan holds the design.
- 2026-11-30, Benjamin: review finding 2, a new option D. When a player
  leaves during the vote of an agenda, after its first ballot, the vote
  starts again: every ballot goes, and the first voter votes again. A
  player who left is no outcome. Alternatives: A, Resolve accepts a player
  who left with votes, B, Resolve refuses them and their votes stay, and C,
  one model rule for the outcome players of a vote. Reason: a new vote among
  the players in the game is fair, and no ballot then names a player who
  left.

Contract owners:

- The product spec at `docs/product.md`, and `docs/product/rounds.md`,
  `docs/product/clocks.md`, and `docs/product/multiplayer.md`.
- The mockup at `docs/mockups/index.html`.

## Design

The rules order of one agenda, from the research, and the stage that holds
each step:

| Rule step | Cards in this window | Stage |
| --- | --- | --- |
| The speaker reveals the agenda and reads every outcome. | None | Reveal |
| "When an agenda is revealed". | Veto, Quash, Political Favor, Political Secret | Reveal |
| Negotiation, which is not a formal step. | Trades, once per pair of players per agenda | Discuss |
| "After an agenda is revealed". It ends before the first vote. | Riders, Sanction, Keleres Rider, the Nekro prediction, Assassinate Representative, Hack Election | Riders and cards |
| Each player votes in order. | Predictive Intelligence, and Distinguished Councilor after the player's own vote | Voting |
| "After the speaker votes". | Bribery | Resolve |
| Count. On a tie or no votes, the speaker chooses. | None | Resolve |
| "When elected" and "when an outcome would be resolved". | Confusing Legal Text, Confounding Legal Text, Deadly Plot | Resolve |
| The outcome resolves, then predictions pay out. | Riders, Miscount Disclosed | Resolve |

After the second agenda, every player readies their planets. Then the round
ends.

### Stages and clocks

Each moment of an agenda belongs to one entry, as today.

- **Reveal.** The agenda starts here. The table taps the outcome kind, which
  moves the agenda to Discuss. Replace agenda is here.
- **Discuss.** A table tap moves the agenda from Discuss to Riders and
  cards.
- **Riders and cards.** The last call before the vote. The order controls
  are here. Open voting ends the stage.
- Reveal, Discuss, and Riders and cards share one discussion entry, as item
  6D says. The discussion limit, "Per agenda, before voting opens", covers
  all three. No entry kind is new.
- Skip shows from Reveal on, because Political Secret acts when the agenda
  is revealed.
- **Voting.** One vote entry for each voter, as today. The order controls stay
  available for voters who have not voted.
- **Resolve.** The table entry, as today. An admin device can still edit
  ballots. Resolve confirms the outcome. Resolve is available from every
  stage, as today, as item 5D says.

The outcome kind can change until voting opens. Design call, 2026-11-29: the
table can mis-tap the kind, and no ballot depends on it before the vote.

### Ballots and the count

- A ballot is an outcome and a whole number of votes from 1 up, or an
  abstain. A zero is an abstain, as the rules say.
- The outcomes are For and Against, a player in the game, or a typed name.
  Elect Player lists every player in the game, also a player who may not
  vote. A removed player is not in the list.
- The count gives the total of each outcome, the leading outcome, the number
  of abstains, and the number of voters still to vote. A tie gives no leader.
- A seated device enters the ballot of its own player on that player's vote,
  as item 1D says. An admin device can enter or edit any ballot until
  Resolve, for Distinguished Councilor, Bribery, and a mis-entry. A ballot
  edit is a third correction beside undo and the duration edit, so
  `docs/product/clocks.md` changes.
- The count joins typed names that differ only in letter case and spaces,
  and it shows the first spelling. Design call, 2026-11-29: a typo in case
  would split one outcome in two, and `src/model/seats.ts` already keys
  seat names with `trim()` and `toLocaleLowerCase()`.
- The vote number starts empty. Vote cast waits for an outcome and a
  number, or Abstain, which is a choice in the ballot. Design call,
  2026-11-29, from the mockup: each vote still ends with one tap.
- Representative Government needs no special support. Each voter enters 1.
  Design call, 2026-11-29: the app applies no agenda card effect.

### The voting order

- The order starts from `voteOrder` in `src/model/orders.ts`: the speaker's
  left first, clockwise, and the speaker last.
- When the Argent Flight is in the game, it votes first on each agenda in the
  agenda phase. When the Nekro Virus is in the game, it starts as skipped.
- The new `voteCast` names its voter. A version 7 game keeps the old order
  rule: its upgrade sets a per-game marker that turns the two faction rules
  off, as `windowEndsTurn` does for the reaction window. Design call,
  2026-11-29: without the marker, the faction rules would move the old votes
  of a version 7 game to other players.
- From Reveal on, an admin device can mark a voter who has not voted
  "Votes next", "Votes last", or "Skip", or take a skip back. "Votes last"
  puts the voter after the speaker, as the Thunder's Edge Hack Election says.
  Each control is one tap, and undo takes it back.
- The overrides belong to one agenda. The next agenda starts from the derived
  order again, with the two faction rules.
- When the current voter moves or is skipped, the vote clock moves to the new
  current voter, as for a seat move today.
- A speaker move and a seat move derive the order again. The overrides of the
  current agenda stay.
- The Change button of the outcome kind shows disabled on a device without
  admin, as every control that a device may not use does. Design call,
  2026-11-30: the mockup hid it, and no design call covered that.
- The order controls show on each row on an admin device, and not on a
  seated device. The current voter has no "Votes next". Before the vote,
  "Votes next" puts a voter first, also before the Argent Flight. A skipped
  voter and a player who left have no number and keep their rows. Design
  calls, 2026-11-29, from the mockup: the table is the authority, and the
  rows match the lobby rights.
- Design call, 2026-11-29: no "reverse the order" control. The Thunder's Edge
  box replaces the Codex I Hack Election with a card that says "you vote
  last". A table with the Codex I card uses "Votes next".

### Replace agenda, Vote again, and Resolve

- Replace agenda is available in Reveal, Discuss, and Riders and cards. It
  starts a new agenda with the same number in the Reveal stage. It clears the
  outcome kind, the skips, and the order overrides, and the faction rules
  apply again. The old agenda keeps its discussion time, and a new
  discussion entry opens for the new agenda, also from Riders and cards. The rules say that a replacement is a new agenda, so a Political
  Secret on the old agenda ends.
- Replace agenda and "Resolve now" sit on the agenda card, because both act
  on the whole agenda. "Resolve now" before an outcome kind shows the three
  kinds first. Design call, 2026-11-29, from the mockup.
- Resolve shows the count and the outcome choice in one list. Vote again
  waits until the table picks an outcome. Design call, 2026-11-29, from the
  mockup.
- The Resolve tap waits until an outcome is picked, as Vote cast waits for
  a full ballot. The suggestion starts picked. Design call, 2026-11-30: an
  agenda then always keeps its outcome, also after a tie.
- Resolve suggests the leading outcome. On a tie or with no votes, the table
  picks the speaker's choice. The table can pick any outcome, or "Discarded,
  no outcome" for Deadly Plot. The app keeps the outcome with the agenda.
- Vote again is a Resolve choice for an Elect Other agenda, for Miscount
  Disclosed. It starts an extra vote in the Reveal stage, with the same
  agenda number and a new vote number, so that the view keeps the two votes
  apart. It clears the skips and the order overrides, as Replace agenda
  does. The extra vote does not count toward the two agendas of the round.
  The table taps the outcome kind of the elected law in Reveal.
- After the second agenda, the Resolve panel shows "Ready your planets", and
  Resolve ends the round with no extra tap.

### Players who leave

A removed player drops from the voting order, as today. When the vote has a
ballot, the vote starts again, as the decision of 2026-11-30 on review finding
2 says. The time of the earlier votes stays. The remove dialog says so before
the table confirms. A game of an older build keeps its ballots, as its build
did. Design call, 2026-11-30: the restart also acts in Resolve, until the
table confirms the outcome, and on every outcome kind.

### Stored shape

The new actions carry ballots, outcome kinds, order overrides, and outcomes,
so the saved game moves to version 8. The upgrade from version 7 keeps every
older agenda as it was, and sets the marker that turns the faction order
rules off. An agenda from an older game has no ballots and no outcome. The room shape does not change. The wire shapes change, and the wire
has no upgrade, as `CLAUDE.md` says.

## Milestone 1: Mockups

Tags: mockup

Depends on: none

Update the Agenda Phase screen in `docs/mockups/index.html` for the five
stages, the ballots, the running count, the order controls, and Resolve. Draw
each state in the three frames: iPad, upright iPad, and phone. Keep the class
names in step with `src/styles/mockup/`.

- [x] Reveal: the agenda card with the outcome kind choice and Replace agenda.
- [x] Discuss: the discussion clock and its limit, the voting order, and
      Riders and cards.
- [x] Riders and cards: the discussion clock, the order with "Votes next",
      "Votes last", "Skip", the Argent and Nekro marks, and Open voting.
- [x] Voting on the table device: the current voter, the ballot entry for
      For/Against, Elect Player, and Elect Other, the abstain, and the
      running count in place of the Later panel.
- [x] Voting on a seated phone: the player's own ballot entry, the view
      while another player votes, and the view after its own vote.
- [x] Resolve: the count, the ballot edit on an admin device, the suggested
      outcome, the speaker's choice on a tie, the override list with
      "Discarded, no outcome", Vote again, Resolve before the vote, and
      "Ready your planets" after the second agenda.
- [x] Keep each page at five screens or fewer. Split the agenda states into
      linked states when a page needs more.
- [x] Open every changed state in a browser, in each frame. Save
      screenshots under `.context/agenda-vote-tally/`.
- [x] Update the design and the TODOs of this plan for each problem that the
      mockups show.

The mockup has nine agenda states: `agendaReveal`, `agendaDiscuss`,
`agendaRiders`, `agenda`, `agendaSeated`, `agendaSeatedVote`,
`agendaResolve`, `agendaTie`, and `agendaNoVote`. The screenshots are in
`.context/agenda-vote-tally/mockup/`. The table device shows the For/Against
ballot. The phone state `agendaSeatedVote` shows the Elect Other ballot, and
`agendaNoVote` shows the Elect Player list. `agendaSeated` shows the phone
after its own vote. The view before its own vote is the same without "Your
vote".

## Milestone 2: Documentation

Depends on: 1

State the stages, the tally, the order rules, and the rights as requirements.

- [x] Add an "Agenda phase" section to `docs/product/rounds.md`: the five
      stages, the ballots, the count, the voting order with the Argent and
      Nekro rules and the overrides, Replace agenda, Vote again, Resolve,
      and players who leave. Give each rejected alternative.
- [x] Update the round structure table, the voting order table, and the
      sentence "the app never asks anyone to re-order anything" in
      `docs/product/rounds.md`.
- [x] Update `docs/product.md`: the Agenda Phase row of the screen table,
      the MVP scope line "No agenda vote tally", and the `vote` entry of the
      data model sketch.
- [x] Update the rights table in `docs/product/multiplayer.md`: ballot edits
      on an admin device, and the table taps of the new stages.
- [x] Update `docs/product/clocks.md`: the new taps in the corrections
      list, and the ballot edit as a third correction.
- [x] Move the agenda rules to `docs/product/agenda.md`, and the rights
      table to `docs/product/who-may-tap-what.md`, so that `rounds.md` stays
      under the length target of the `documentation` skill.

`multiplayer.md` is now 270 lines. It was 303 lines before this change.

## Milestone 3: Model, stages and ballots

Depends on: 2

Add the five stages, the ballots, the count, and the stored version.

- [x] Capture `src/model/fixtures/game-v7.json` from the build before the
      change, and add a test that loads it.
- [x] Add the stages to the agenda state, and the actions for the outcome
      kind, Riders and cards, a ballot on Vote cast, and a ballot edit.
- [x] Add the count to the view: the total of each outcome, the leader, the
      abstains, and the voters still to vote. Join typed names by the seat
      name key.
- [x] Add the rights in `src/model/rights.ts`: own ballot on a seated
      device on its own vote, and ballot edits and table taps on an admin
      device.
- [x] Move the saved game to version 8, with the upgrade from version 7 and
      its marker for the old order rule.
- [x] Add Vitest tests: each stage move, each ballot kind, the count with a
      tie, typed names that differ in case, the rights, undo of each new tap, and one discussion entry from
      Reveal to Open voting.

## Milestone 4: Model, order and resolve

Depends on: 3

Add the order overrides, the faction rules, Replace agenda, Vote again, and
the outcome on Resolve.

- [x] Apply Argent first and Nekro skipped from the factions of the game.
- [x] Add "Votes next", "Votes last", "Skip", and its undo for the current
      agenda. Move the vote clock when the current voter changes.
- [x] Add Replace agenda and Vote again.
- [x] Add the outcome to Resolve, with the suggested outcome, the tie, and
      "Discarded, no outcome", from every stage.
- [x] Give each agenda vote a vote number, so that Vote again gets its own
      entries in the view.
- [x] Keep the row of a removed voter with a ballot in the view.
- [x] Add Vitest tests: each override, the faction rules, the version 7
      marker, a speaker move and a seat move during voting, a removed voter with a ballot, Replace
      agenda, Vote again, Resolve, and undo of each.

The model stores the version 8 game with the field `factionVoteRules`. The
upgrade from version 7 sets it to false. Until Milestone 5, the old screen
sends an abstain ballot on Vote cast and the leader on Resolve. The model
agent's break checks are in `.context/agenda-vote-tally/model-mutants/`.

Design calls of Milestones 3 and 4, 2026-11-30:

- A missing outcome kind can be set in any stage, for "Resolve now" before a
  kind and for an old game saved during a vote. A kind that is set cannot
  change after voting opens.
- During the vote, "Votes next" puts the voter right after the current
  voter. The newest "Votes next" goes first, and the newest "Votes last"
  goes last.
- Replace agenda clears the table skips and keeps the Nekro Virus skip,
  because its ability acts on every agenda.
- Resolve accepts a player who left, because a ballot cast before the player
  left can make them the leader.
- The reaction window code moved to `src/model/fold-reaction.ts`, with no
  change of behaviour, so that `fold-state.ts` stays short.
- Open voting from Reveal and Discuss stays valid until the new screen
  ships, because version 7 games and the old screen use it. Milestone 6
  makes it valid only in an older game.

## Milestone 5: Agenda screen

Tags: ui

Depends on: 1, 4

Build the agenda screen from the mockup, on the table device and on a seated
phone.

- [x] Update `src/ui/screens/AgendaScreen.tsx` for the five stages. Split it
      into components when it passes 200 lines.
- [x] Add the ballot entry, the running count, the order controls, and the
      Resolve choices.
- [x] Port the new mockup styles to `src/styles/mockup/`.
- [x] Search `src/ui/` and the mockup for text that states the old agenda
      flow.
- [x] Add the Argent Flight and Nekro Virus rules to the voting order help
      text on the Speaker & Seating screen.
- [x] Replace the placeholder abstain ballot and the placeholder Resolve
      outcome in `src/ui/GameScreen.tsx`.

The screen was driven through a real game on the dev server, as a table
device and as a seated phone. The screenshots and the driver are in
`.context/agenda-vote-tally/ui/` and `.context/agenda-vote-tally/ui-driver/`.

Design calls of Milestone 5, 2026-11-30:

- Change opens the three kinds in the stage panel, and its button reads
  Cancel while they show.
- A disabled `mini` button shows dimmed, for Change and the order controls.
- The vote number is a field in the stepper, so a tap opens the number keys.
- With no discussion limit, the clock reads "no limit set" and has no bar.
- The Resolve pick and the ballot drafts stay on each device. A reload picks
  the suggestion again.
- A typed name takes at most 60 characters.
- The Settings vote limit reads "Per player, casting a ballot", because the
  Argent Flight rule changes the order that the old text named.

## Milestone 6: Model, strict Open voting

Depends on: 5

- [x] Accept Open voting from Reveal and Discuss only in a game with
      `factionVoteRules` set to false, with a test.
- [x] Give the Speaker & Seating screen the order of a new agenda, with the
      Argent Flight first and no Nekro Virus, and show it in the mockup.
- [x] Change the two old vote texts of the mockup: the Settings vote limit
      and the Speaker & Seating help.

Design call, 2026-11-30: the agenda voting order on the Speaker & Seating
screen shows the order of a new agenda with the faction rules, because the
help text and `docs/product/rounds.md` state that order. Alternative: keep
the order around the table with the rules only in the help text. The list
and its help then disagreed.

## Milestone 7: Verification, commit, review, and pull request

Depends on: every other milestone

- [x] Run the targeted tests and the complete gate, `npm run check`.
- [x] Commit with Conventional Commits and push the branch.
- [x] Review the complete local diff against `origin/ben/dev` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record follow-up
      items under `plans/follow-ups/` for the rest, re-review once, and
      report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this plan,
      and the follow-up items that the change adds.

Review round 1 found findings 1 to 5. Round 2 reviewed the fix commit and
found findings 6 to 11. All are fixed except finding 2, which waits for
Benjamin. The findings file is
`.context/reviews/ben/agenda-vote-tally/findings.md`.

## Post-merge follow-up (non-blocking)

- [ ] Play one agenda phase on the preview with an iPad and two phones.
