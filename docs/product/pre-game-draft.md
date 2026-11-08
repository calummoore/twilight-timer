# Pre-game draft

Status: Proposed. Host recovery uses a private host-resume link.

Part of the [TI4 Nexus product spec](../product.md). The game and timer are on the [Multiplayer](multiplayer.md) page.

## Goal

A host creates a game that stays available until the host archives or deletes it. A visitor opens the game invite, then chooses an open player slot or “Share device”. A claimed player makes a faction choice on their turn. Speaker is not part of the draft; the players decide it at the table on game day. The completed faction setup feeds the existing timer. Completing the draft does not start the timer.

The optional game date is information only. It does not expire the game or advance the draft.

## Current architecture

- The app uses React, TypeScript, and Vite. It runs as a Cloudflare Worker.
- The Worker routes game API requests to one Durable Object per six-character game code. The object stores one authoritative room value in persistent SQLite-backed storage. It applies model commands, checks the revision, saves, and broadcasts over WebSockets.
- The room stores `Setup`, the game after Start, device members, and a revision. `Setup` already stores seat IDs, names, colours, factions, expansions, time limits, and a Speaker seat ID.
- A device token in `localStorage` identifies one browser. It is not a user account. There is no login, account identity, email service, or authenticated game access today.
- The join code is currently the access path. Anyone with it can open the room. A device can claim a seat under the existing device rules.
- The pure game rules and command checks live in `src/model/`. `worker/` routes requests and runs the Durable Object. Existing tests are model tests.
- Start game converts the configured seats into players, copies `speakerId` into the game, and starts the strategy phase using server time. Draft completion can write factions into `Setup`; the host must set the Speaker in the lobby on game day before Start game.

The existing paths are [src/model/room.ts](../../src/model/room.ts), [src/model/room-storage.ts](../../src/model/room-storage.ts), [src/model/setup.ts](../../src/model/setup.ts), [src/model/room-seats.ts](../../src/model/room-seats.ts), [src/model/commands.ts](../../src/model/commands.ts), [worker/game-room.ts](../../worker/game-room.ts), and [worker/index.ts](../../worker/index.ts).

## Proposed scope

- Add a draft lobby for a future game. Keep the existing quick setup and non-draft lobby unchanged.
- Let the host set a game name, an optional date, 3–8 named player slots, and the faction pool. The host chooses either to arrange the draft order manually or to randomize it when starting the draft. Save the final order before the first pick and keep it fixed for that draft. Keep seat IDs stable so the timer can use them.
- Do not add account login in this feature. The invite opens a game-specific screen with open player slots and a “Share device” option. This is a role/slot selection, not identity verification.
- Generate a high-entropy, game-scoped invite link. The short join code alone is not authorization for draft data or draft actions. The host can rotate or revoke the invite.
- When a visitor claims an open player slot, issue a private, seat-scoped resume link or credential. It lets its holder return as that player from another device. Store only a hash on the server. Treat possession as authority: anyone who gets that private link can act as that player. The host can revoke or replace it.
- “Share device” joins as a table viewer. It cannot pick or use host controls. The game creator remains the host. Show the private host-resume link once when the game is created, with a copy action and a warning to store it safely. The link restores host access on another device. Anyone holding it gets full host control. The host can rotate the link; the server stores only its hash.
- Show each slot's claim status, the draft state, the current player, the required choice, available choices, completed choices, and chronological history.
- Store the draft with the game in its Durable Object. Treat the Durable Object as the authority. Do not copy authoritative state to `localStorage` or move the timer to a second database.
- Use the existing responsive screen patterns. The draft must work on a phone and show loading, empty, retry, stale-state, and permission-error states.
- Let the host archive or delete the game explicitly. Proposed archive behavior: hide it from active games but retain its data and make it read-only. Proposed delete behavior: permanently remove it only after confirmation. The date never archives or deletes it.

## Proposed data model

Keep the draft logic in pure model functions. Store it as part of the room, not as component state.

```text
Room (next room version)
  ...existing fields
  hostCredentialHash: secret hash
  gameName: string
  gameDate: ISO date | null
  archivedAt: timestamp | null
  invite: { tokenHash, enabled }
  draft: Draft | null

Draft
  status: setup | waitingForPlayers | ready | drafting | complete
  participants: [{ seatId, claimCredentialHash | null }]
  availableFactionIds: FactionId[]
  order: seatId[]
  orderMode: manual | random
  selections: [{ seatId, factionId }]
  currentSeatId: seatId | null
  history: DraftEvent[]
```

This is a shape sketch, not a committed schema. `seatId` refers to the matching `Setup.players` entry. A claim is a game-specific capability, not proof of a real-world identity. Each slot can have one active claim credential. The server can limit one browser token to one slot in a game, but it cannot enforce one slot per real person without accounts. A player returns on another device with their private resume link. Anyone with the general invite can see the game and claim an open slot, but cannot take a claimed slot. The host can revoke or reassign a claim.

On completion, the server writes each drafted faction to `Setup` in the same commit that marks the draft complete. It does not choose or write the Speaker. The game remains in the lobby until game day, when the host sets the Speaker at the table and explicitly starts the timer. Draft claim credentials remain separate from browser device membership. A player may later join the timer on a new device through the existing timer flow.

The room parser will need a version bump and an upgrade from the current room shape. Capture a fixture of the old room before changing it, and keep the existing game-version upgrade chain. The current storage rules require old rooms and nested games to remain readable.

## Draft states and permissions

| State | Meaning | Who may change it |
| --- | --- | --- |
| `setup` | The host edits the game, slots, faction pool, and order. | Host |
| `waitingForPlayers` | Setup is valid, but one or more slots are unclaimed. | Host may edit setup; invitees may claim an open slot. |
| `ready` | Every slot is claimed and setup passes validation. | Host may start the draft or correct a claim. |
| `drafting` | A player must make the current confirmed pick. | Only the credential holder for that slot may pick; host may undo or correct a claim. |
| `complete` | Every player has one faction. The Speaker is still undecided. Setup is ready for game day. | Host may set the Speaker and start the timer on game day, or archive the game. |

Only the host can edit configuration, change order, release or reassign a claim, undo a pick, archive, or delete. Ask for confirmation before undoing a pick or making a destructive change. A visitor can browse this game, claim only an open slot, and pick only for the claimed slot on its turn. A “Share device” visitor is read-only. The server checks every permission. UI button state is not a security check.

The invite grants access to this game only. It does not list or reveal other games. Use unguessable invite and player-resume secrets, and store only their hashes. Do not treat the existing six-character join code as a secret. Because access is based on secret links rather than accounts, the app cannot prove who a player is. The host controls mistakes by revoking and reissuing a claim.

## Faction draft rules

Speaker choice is out of scope for the draft. The players choose the Speaker together at the table on game day. The following faction-only sequence is proposed; it is a custom app workflow, not an official Twilight Imperium rule.

1. The host saves a unique list of available factions and chooses the order method. For manual order, the host arranges every player slot once. For random order, the server shuffles every slot when the host starts the draft. Save the resulting order before the first turn, and do not change it during the draft.
2. Each player gets exactly one turn in that order and selects exactly one available faction.
3. Each faction can be picked once. The server rejects a pick if the player claim, turn, revision, or faction is invalid.
4. The final pick and draft completion are one atomic change. Completion requires one faction per player and writes those faction assignments to `Setup`. It does not select Speaker or start the timer.

Each player gets one faction pick in the saved order. This is a custom app workflow, not an official Twilight Imperium rule.

## Persistence, concurrency, and history

- Every mutation is a server command with the revision and a unique request ID. The server verifies the game invite or private player credential, seat claim, current turn, revision, and choice availability before it changes state.
- Commit each confirmed pick as one durable operation: append the event, record the faction, and advance the turn or complete the draft. A rejected or repeated request cannot create a second pick.
- Serialize competing claim and pick requests in the game's Durable Object. The first valid claim wins. A losing claim receives the latest state and a useful error.
- A stale page cannot overwrite newer configuration or take an unavailable faction. Reload and retry from authoritative state.
- Keep history append-only for confirmed picks and host corrections. Undo-last-pick is a new history event that reverses the most recent active pick and restores that player's turn. It does not erase the original record.
- Host claim corrections during a draft must not silently change a completed pick. The host must undo affected picks first, with confirmation. Reassignment before draft start is allowed.
- No draft timeout exists. A player can leave the page for weeks. Reopening or refreshing loads the authoritative room. A player can return on another device by opening their private resume link.

## Updates and turn awareness

- Do not send email or add an email provider in this feature.
- The invite/resume link opens the latest authoritative state. The screen clearly shows whose turn it is and what they must pick.
- Provide a Share/Copy link action for players to send the game link through their own messaging app. The app does not send turn alerts or messages. Realtime updates may use the existing WebSocket, but correctness and the latest state must not depend on an open connection.

## Timer integration

- Draft completion copies faction IDs into the existing `Setup` fields. Preserve seat IDs, names, colours, expansions, and time limits. Do not make a draft Speaker choice.
- Show a completed summary and “Ready for game day”.
- On game day, the host chooses or confirms the Speaker in the existing pre-game lobby, then explicitly starts the game. The start path must require an explicit Speaker choice for draft games; a placeholder default must not silently become the Speaker. Draft completion never sends Start game.
- Keep the existing quick setup and lobby available. Games without `draft` continue to use the current behavior, including the existing random-faction and host-setup paths.
- After Start game, keep the existing timer behavior. The draft's player-resume credential does not replace the current device membership or timer permission model. A player still joins the timer through its existing claim flow.

## Smallest maintainable implementation

1. **Game-scoped access:** Generate invite, player-resume, and host-resume capabilities with high-entropy secrets. Validate them in the Worker and enforce their scope and permissions in the model. Store hashes only. Do not add account login.
2. **Model and storage:** Add the draft types, parser, reducer, permission checks, event history, and room upgrade. Test these without React. Use the existing Durable Object as the single writer and store.
3. **Worker commands:** Add create/lookup/invite and draft commands. Validate every command on the server. Persist changes before sending live updates.
4. **UI:** Add create-draft, invite/claim, draft, history, completed-summary, and host-control screens. Reuse existing routes, controls, responsive styles, connection state, and authoritative state subscription where possible.
5. **Timer handoff:** Add an explicit host Start game action from Ready for game day. Reuse `Setup` and `applyStart`; do not fork timer initialization.
6. **External setup:** Document secret generation, storage, rotation, and link revocation. No external auth or email provider is required.

No SQL schema or row-level policy is needed if the Durable Object remains authoritative. Its room parser, version upgrade, and model permission checks are the data schema and access policy. If the project chooses a separate database instead, define its migrations and row-level access policies before implementation rather than duplicating authority.

## Tests and acceptance

Add Vitest model tests for:

- Claim exclusivity per slot, including two competing claim attempts; a claim credential cannot act for another slot.
- Invite scope, player-resume-link scope, host-resume-link scope and rotation, host-only controls, viewer restrictions, and denial of actions by another player.
- Turn order, faction uniqueness, and exactly one faction per player.
- Stale revisions, duplicate request IDs, simultaneous picks, and unavailable factions.
- Undo history, turn restoration, and claim correction.
- Persistent complete and incomplete draft parsing, room upgrade fixtures, and preservation of old rooms and games.
- Completion updates factions in `Setup` but does not choose Speaker or create `Game`; the host chooses Speaker at the table and explicitly starts the game with the exact drafted factions and Speaker.

Manual acceptance must also verify a player can return from another device after weeks using their private resume link, phone layout and error/retry states, archive/delete confirmation, and unchanged behavior of the existing non-draft timer setup and start flow.

## Confirmed decisions

- **Host recovery:** Use a private host-resume link. Show it once when the game is created, with a copy action. It grants full host control on another device. Anyone holding it can edit setup, correct claims, undo picks, archive or delete the game, and start the timer. Store only its hash and let the host rotate it. The host must keep the link private.
- **Player access:** Use private, seat-scoped resume links as bearer credentials, without account login. Anyone holding a player's link can act as that player. The host may revoke and replace a claim.
- **Speaker:** Decide at the table on game day. Speaker is not part of the draft.
- **Draft order:** The host chooses manual order or randomization when starting the draft. The saved order stays fixed through the draft.

The proposed archive and delete behavior is safe by default: archive retains read-only data; delete is permanent and requires confirmation. Confirm a different retention policy only if required. Email notifications are out of scope; players use the invite or private resume link to check the latest draft state.
