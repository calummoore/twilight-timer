# TI4 Nexus

A shared-table time tracker for **Twilight Imperium (4th Edition)**.

It sits on an iPad or a phone in the middle of the table, and on each
player's phone, and answers the question every TI4 group eventually asks:
*where did six hours go?*

---

## Goal

Twilight Imperium is long. Nobody disputes that. What groups actually disagree
about is **who** made it long — and without data, that argument is unwinnable and
mildly poisonous. TI4 Nexus replaces the argument with a record.

The app is a **chess clock for the action phase**, wrapped in enough of TI4's
round structure to know whose turn it is and when it's legal to pass.

### Design principles

1. **Recording instrument, not referee.** The app never takes an action out of a
   player's hands. Timers going over is information, not enforcement.
2. **Readable across a table.** Every primary number is legible from a metre
   away at an angle. Colour does the identification work; text is confirmation.
3. **One tap per turn.** The common case — "I'm done, next player" — is a single
   large target. Everything else is secondary.
4. **Mistakes are expected.** A shared screen in a room with six excited people
   gets mis-tapped. Undo is a permanent, first-class control.
5. **Tracking first, limits opt-in.** Time limits ship **off**. Groups that want
   them can turn them on per-timer.

---

## Non-goals

- **Not a rules engine.** It doesn't validate tactical actions, resolve combat,
  track resources, or know what's on the board.
- **Not a score tracker.** Victory points belong on the board. (Possible later,
  explicitly out of scope now.)
- **Not a replacement for the game.** If the app is wrong, the table is right.
  Every value is editable.

---

## Core concepts

The core concepts have their own pages:

- [Rounds and turn order](product/rounds.md): the round structure, seating
  and the speaker, factions, initiative order, passing, the agenda phase with
  its vote tally, and players who leave.
- [Agenda phase](product/agenda.md): the five stages of an agenda, the
  ballots and the count, the voting order and its controls, and Resolve.
- [Clocks and corrections](product/clocks.md): the reaction window, time
  limits and overtime, pauses, and corrections.
- [Multiplayer](product/multiplayer.md): the game on the server, join
  codes, table and seated devices, and who may tap what.
- [Who may tap what](product/who-may-tap-what.md): the rights of a seated
  device and an admin device for each tap.
- [New versions](product/versions.md): one version on the server and on
  every device, the reload after an update, and a game that the server
  cannot read.
- [Addresses](product/addresses.md): the address of each screen, Back, and
  the return to an open game.

---

## Screens

### Every device

Every device in a game shows the same screens, with the same information and
controls. It can be an iPad, a phone, or a computer. A device is a table
device or a seated device, and a control that the device may not use is
disabled, as [Multiplayer](product/multiplayer.md) says. Only the layout
changes. It follows the space that the app has, not the type of device. On a
narrow screen, the columns of a screen stack, and the screen scrolls.

Rejected: one fixed iPad layout, scaled to fit the window, because on a phone
its text and buttons are too small to read or tap. Rejected: separate phone and
iPad layouts, chosen by window size, because the two drift apart.

The top bar stays usable while a reaction window is open, as
[The reaction window](product/clocks.md#the-reaction-window) says. The pause overlay
and the confirmation dialogs cover the top bar, because they freeze the game or
wait for an answer.

| Screen              | Purpose                                                                 |
| ------------------- | ----------------------------------------------------------------------- |
| **Setup**           | Player count, names, colours, factions or open seats, expansions, random faction deal, seating order by ⠿ drag, speaker token |
| **Settings**        | Time limits, alarm, display options                                      |
| **Speaker & Seating** | Table ring; tap a seat to move the speaker, both orders re-derive; hold a seat or tap Re-order seats, then drag or tap to move a seat; remove a player who leaves |
| **Strategy Phase**  | Card selection in speaker order; sets initiative                         |
| **Action Phase**    | **The hero screen.** Active clock, initiative rail, End Turn             |
| ↳ *rail rows*       | Show each player's strategy cards; blue = still to play, grey ✓ = used   |
| **Action Overtime** | Same screen in its expired state — red, alarming, counting up            |
| **Reaction Window** | Overlay: window countdown, per-player done tiles, new speaker for Politics |
| **Game Paused**     | Overlay: pause clock, Pause or Rule check, rule-check time, Resume       |
| **Status Phase**    | Table timer + the seven status steps as a checklist                      |
| **Agenda Phase**    | Five stages per agenda: discussion clock, voting order with order controls, ballots with per-player vote clocks, running count, outcome at Resolve |
| **Round Summary**   | Per-player time this round, split by phase                               |
| **History & Undo**  | Action log; undo repeatedly to rewind, or edit any duration               |
| **Post-game Stats** | Totals, averages, longest turns, phase breakdown, overtime count, rule-check time |
| **Home**            | New game, join a game by code, recent games of this device               |
| **Claim seat**      | Which player this device is, with the seat's name, colour, and faction, or join as a table device |
| **Players & devices** | Join code, a link to open or copy, QR code, one row per seat with its device, its admin switch, and Edit; the lobby before Start game, with ⠿ drag and random factions on an admin device |

---

## Data model (sketch)

```
Game
  id, createdAt, config (TimeLimits), custodiansRemoved: bool
  players: Player[]
  rounds:  Round[]

Player
  id, name, colour, faction, seatIndex, isSpeaker

Round
  number
  strategyPicks:  { playerId, cardNumber }[]
  agendas:        Agenda[]
  phases:         PhaseLog[]

PhaseLog        // Strategy | Action | Status | Agenda
  phase, startedAt, endedAt
  entries: Entry[]

Entry           // one timed unit
  kind:     'turn' | 'reactionWindow' | 'discussion' | 'vote' | 'pick' | 'phase'
  playerId: string | null      // null for table-wide entries
  durationMs, limitMs | null, overtimeMs
  edited: bool                 // flagged if the duration was hand-edited

Agenda          // one vote on an agenda, timed by discussion and vote entries
  number, vote                 // Vote again adds a vote to the same number
  kind:     'forAgainst' | 'electPlayer' | 'electOther' | null
  ballots:  { playerId, outcome | 'abstain', votes }[]
  outcome:  string | 'discarded' | null   // null until Resolve

Action          // the undo log — append-only, state is a fold over this
  one action per game tap, as Corrections lists, with its time
```

Two rules make corrections tractable:

- **Durations are elapsed milliseconds**, never start/stop wall-clock pairs. An
  edit is a simple value change and the totals recompute cleanly.
- **State is never stored, only derived** by folding the action log. Undo is
  therefore a pop, not a patch — there is no way for the displayed state and the
  log to disagree.

---

## Requirements

### MVP scope

The first release builds the must-have list below, with this exception:

- No history list and no duration editing. Undo stays in the top bar.

From the should-have list, the MVP adds the pause.

### Must have (v1, iPad only)

- [ ] Setup: 3–8 players with name, colour, faction, seat order, speaker. The
      expansions in play limit the factions, and a random deal fills the seats
      without one. A seat can wait for its faction until the lobby, where its
      player or an admin device picks it.
- [ ] Speaker movable at any time; strategy pick and agenda voting orders derive
      from it automatically. Seats re-orderable as a correction.
- [ ] Remove a player who leaves the game, and keep their recorded time
- [ ] Strategy phase: assign cards 1–8, derive initiative order with the Naalu
      "0" token, handle two-cards-each at 3–4 players
- [ ] Action phase chess clock with one-tap End Turn
- [ ] Pass tracking with skip-on-pass and illegal-pass warning
- [ ] Reaction window with per-player done marking
- [ ] Status and agenda phase timing
- [ ] Agenda vote tally: a ballot on each vote, the running count, voting order
      changes for one agenda, and the outcome on Resolve
- [ ] Optional per-timer limits, soft expiry with alarm and overtime counting
- [ ] Repeatable undo over the action log, restoring elapsed time as well as state
- [ ] History list with per-entry undo and duration editing
- [ ] Round summary and post-game stats
- [ ] Screen stays awake; survives app backgrounding without losing time

### Should have

- [ ] The same screens on a phone, an iPad, and a computer, with a layout that
      follows the space
- [ ] Pause the whole game (food, rules argument, someone's on the phone), and
      time rule checks during a pause
- [ ] Export a game as JSON / CSV
- [ ] Game history across sessions

### Multiplayer

- [ ] Every game on the server, joined by a six-character code, a link, or a
      QR code
- [ ] Table devices and seated devices, with admin rights
- [ ] A seated device acts for its own player when the game waits for them
- [ ] Every device shows the same screens, with the controls it may not use
      disabled
- [ ] Every device runs the version of the server, and reloads by itself
      after an update
- [ ] A game that the server cannot read stays on the server, and every
      device in it says so

### Explicitly out of scope

- Victory point / objective tracking
- Rules validation of any kind
- Board state, units, resources, tech
- Remote play. A code works from anywhere, but the app is made for one room.

---

## Answered questions

- **Pausing the clock.** A pause charges nobody. The pause duration is logged
  separately, so the total game time still reconciles. Rejected: keeping the
  active player's clock running, because a break is not their turn.
  [Pauses](product/clocks.md#pauses) gives the rules, with rule checks.
- **Component actions during another player's turn.** Not tracked. The time is
  real, but attributing it costs more taps than it's worth.
- **7–8 player games.** Each player takes one card from the normal set of eight,
  as the [initiative table](product/rounds.md#initiative-order) says. No tie-breaking rule is needed.

---

## Mockups

Open [`mockups/index.html`](mockups/index.html) in a browser — it's a single
self-contained file with no dependencies. Load it on the actual iPad to check
legibility at real size and real viewing distance.

The prototype has live timers, so the action phase and reaction window can be
watched running rather than just looked at.

Each screen is drawn once and shown in three frames: an iPad, an upright
iPad, and a phone. Switch with the buttons above the screen, or open a link such
as `mockups/index.html#action/phone`. A control marked **Later** is designed but
is not in the app yet.
