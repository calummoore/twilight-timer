# TI4 Nexus

A shared-table time tracker for Twilight Imperium 4th Edition. The game lives
on the server, and every device at the table joins it with a six-character
code: the iPad in the middle of the table, a laptop at the side, and the
phones of the players. It is a chess clock for the action phase, with enough
of the round structure to know whose turn it is. The repository is
`twilight-timer`.

Each push to `main` deploys the app to the Cloudflare Worker `twilight-timer`
in the futex account. The app opens at https://ti4.nexus; see
[Custom domain](#custom-domain). Each pull request gets a preview link; see
[Pull request previews](#pull-request-previews).

## Key features

- Setup for 3 to 8 players: name, colour, faction from the official list, seat,
  and the speaker. A row moves by its ⠿ handle. The table chooses its
  expansions, and one tap deals random factions to the empty seats. A seat
  can stay without a faction until the lobby, where its player picks it.
- Strategy picks in speaker order, with trade goods on unpicked cards. With 3
  or 4 players, each player picks two cards, and the lower card sets their
  place in the turn order.
- The action-phase chess clock: End Turn, the strategic action, and Pass.
- A battle clock in a turn. Start battle stops the turn clock, and End battle
  resumes it, so the stats show battle time apart from turn time.
- The Naalu "0" token puts the Naalu player first. Gift of Prescience can move
  it for one round.
- A reaction window for secondary abilities that is charged to nobody.
  Closing it ends the turn. For Politics, it also asks for the new speaker.
- The status checklist, and clocks for agenda discussion and each vote.
- The table can remove a player who leaves mid-game. Their recorded time
  stays in the stats.
- An admin device can move seats when the ring does not match the table: a
  long press on a seat, or Re-order seats, starts re-order mode. A drag or two
  taps move a seat, and the seats between shift into the gap. Undo takes a
  move back.
- Optional time limits with overtime and an alarm.
- An optional chess clock: one total time for each player for the whole game.
- Undo that also restores time, a pause that can time rule checks, a round
  summary, and game stats.
- Each game lives on the server under a join code, with a QR code and a link
  to open or copy.
  Every device shows every tap at once, and a reload returns to the game.
  After an update of the app, every open device reloads into its game.
- Each screen has its own address, such as `/new` or `/game/<code>/players`,
  so Back, a reload, and a link open the same screen. See
  [Addresses](docs/product/addresses.md).
- A phone takes the seat of its player, sets the seat's name, colour, and
  faction as it does, and taps for that player when the game waits for
  them: their pick, their turn, their tile in a reaction window, and their
  vote. A control that the device may not use is off, and
  names the player that the game waits for.
- An admin device taps for every player. After Create game, the device
  takes a seat or the table on the claim screen, and is the first admin
  either way. It gives admin to other devices with a switch. A table device
  without admin is a viewer. While every admin device is away, a seated
  device can take admin, so the table can finish the game. In the lobby, an
  admin device edits any seat, moves seats by drag, and deals random
  factions to the empty seats.
- Home lists the recent games of the device.
- The screen stays awake, and the same screens show on a phone, an iPad, and
  a computer, arranged for the space.

## Docs

- [Product spec](docs/product.md): requirements, decisions, and the MVP scope.
- [Mockup](docs/mockups/index.html): open it in a browser. It draws each
  screen once, in an iPad, an upright iPad, and a phone frame. A link such as
  `#action/phone` opens one frame. **Later** marks a control that is not built.
- [Plans](plans/)

## Get started

The app needs Node 24, as `.nvmrc` says.

```sh
npm install
npm run dev     # opens on http://localhost:5173
npm run check   # lint, format check, unit tests, and build
```

`npm run dev` also runs the Worker and its Durable Objects in the Workers
runtime, through `@cloudflare/vite-plugin`. The games of the dev server stay
in `.wrangler/state/`. After a change to `wrangler.jsonc`, run
`npm run types` to write `worker-configuration.d.ts` again, and commit it.

## Deploy

The GitHub Actions workflow `.github/workflows/ci.yml` runs `npm run check` on
every pull request and on every push to `main`. On a push to `main`, it then
runs `npm run deploy`. The deploy uploads the Worker, its Durable Object
migrations, and the static assets in one step.

Each build gets a build id: the first seven characters of `GITHUB_SHA` in
CI, else a timestamp of the build. The page and the Worker of one build
carry the same id. After a deploy, an open page of the old build reloads
once and returns to its game, as
[New versions](docs/product/versions.md) says. A local build
gets a new id each time, and `npm run dev` keeps one id while it runs.

`wrangler.jsonc` configures the Worker: the entry `worker/index.ts`, the
Durable Object binding `GAMES` with its migrations, and the assets. The
Worker answers `/api/` first, and every other path is a static asset. The
build writes the Worker to `dist/twilight_timer/` and the client to
`dist/client/`, with the configuration that the deploy reads,
`dist/twilight_timer/wrangler.json`. Each game is one Durable Object with the
SQLite storage backend, which the Workers Free plan allows. A new Durable
Object class, or a renamed one, needs a new entry under `migrations`.

One-time setup:

1. In the futex Cloudflare account, create an API token from the "Edit
   Cloudflare Workers" template. Under "Zone Resources", include the
   `ti4.nexus` zone.
2. Run `gh secret set CLOUDFLARE_API_TOKEN -R calummoore/twilight-timer` and
   paste the token.
3. Run `gh variable set CLOUDFLARE_ACCOUNT_ID -R calummoore/twilight-timer --body <account-id>`.

If the first deploy fails with "You need to register a workers.dev
subdomain", open Workers & Pages in the Cloudflare dashboard once. Then rerun
the workflow.

To deploy by hand, run `npx wrangler login`, then `npm run build` and
`npm run deploy`.

### Custom domain

Cal bought `ti4.nexus` through Cloudflare on 2026-10-25 as the domain of the
app. The `routes` entry in `wrangler.jsonc` makes it a Custom Domain of the
Worker. Each deploy attaches the domain. Cloudflare makes its DNS record and
its certificate.

- The `ti4.nexus` zone must be in the futex account, with the Worker.
- The API token needs the permission Zone > Workers Routes > Edit on the
  `ti4.nexus` zone. Without it, the deploy job fails at the Custom Domain
  step. The new version is then live only at the workers.dev URL.
- While `wrangler.jsonc` names at least one Custom Domain, each deploy
  removes the Custom Domains that it does not name. Add a domain in
  `wrangler.jsonc`, not in the dashboard.
- A deploy never removes the last Custom Domain. When you remove the last
  domain from `wrangler.jsonc`, also remove it in the Cloudflare dashboard.
- Do not add a DNS record for `ti4.nexus` by hand. In CI, Wrangler replaces
  a record that conflicts with the Custom Domain.
- `"workers_dev": true` keeps https://twilight-timer.futex.workers.dev on.
  When a route is set, Wrangler turns that URL off unless the setting is
  true.
- A game is on the server, so its code opens it at either address. The
  browser keeps its recent games for each origin, so the list at the
  workers.dev URL differs from the list at `ti4.nexus`.

### Pull request previews

The same workflow gives each pull request a preview. Its `preview` job builds
the pull request head commit of each run. A rerun builds the same commit
again. Then the job runs `wrangler preview --name pr-<number>`, with the
configuration that the build wrote. This makes or updates a Workers Preview of
the build under the same Worker. Production does not change.

The preview opens at `https://pr-<number>-twilight-timer.futex.workers.dev`.
A bot comment on the pull request gives this link and a link to the exact
commit. Each successful preview run updates the comment.

When the pull request closes, also by a merge, the `cleanup` job runs
`wrangler preview delete`. Then it edits the comment to say that the preview
is deleted. If the pull request opens again, the next run makes a new preview.

- Workers Previews is an open beta of Cloudflare. A failed preview fails only
  the `Preview` check. It does not stop the deploy of `main`.
- Pull requests from forks get no preview, because their runs get no secrets.
  A run without the Cloudflare secrets skips the preview or the cleanup with a
  warning.
- Package code from a pull request runs before review in the same job as the
  upload step, which holds `CLOUDFLARE_API_TOKEN`. Cal accepted this risk on
  2026-10-23. The `cleanup` job installs from the default branch, so it runs
  no pull request code.
- A preview has its own origin, so it keeps its own recent games. It also
  gets its own Durable Objects, from the `previews` block of
  `wrangler.jsonc`, so a preview never sees a production game.
- Previews stay on workers.dev. `preview_urls` controls them, apart from
  `workers_dev` and the Custom Domain.
- Workers Previews need Preview URLs on the Worker. `"preview_urls": true` in
  `wrangler.jsonc` keeps them on at each deploy. `wrangler preview` also needs
  the `previews` block in `wrangler.jsonc`.
- Cal chose Workers Previews on 2026-10-25, so that CI can delete each
  preview. Rejected: aliases from `wrangler versions upload`, because
  Cloudflare cannot delete them. The alias previews of pull requests #4 and #6
  to #15 stay online for this reason.

## Key code

Every stored shape has its own version and its own upgrade chain, which
runs when the shape is read. The page and the server send each other only
the shapes of one build. `AGENTS.md` gives the rules under Stored shapes and
versions.

- `src/model/` holds the game as a pure fold over an append-only action log.
  - `types.ts`: the actions, the stored game, and the timed entries.
  - `factions.ts`: the official factions and the ids that saved games store,
    and the expansion of each faction.
  - `deal.ts`: the factions in play for the chosen expansions, the choices
    of one seat, and the random deal for the empty seats.
  - `seats.ts`: the rules of the seats before Start game: the default name
    of a seat, unique names, a free or taken colour and faction, the first
    free colour, a seat move with `list-move.ts`, the deal of the lobby,
    and the seats as players.
  - `fold.ts` and `fold-state.ts`: the phase state machine and the clocks.
    `fold-battle.ts` starts and ends a battle, `fold-orders.ts` finds who
    acts next, `fold-removal.ts` takes out a player who leaves, and
    `fold-seats.ts` moves a seat on the ring.
  - `ring.ts`: the players of a running game in ring order, as the seat
    moves left it, for the screens outside the game.
  - `derive.ts` and `view.ts`: what each screen shows at a given time.
  - `commands.ts`: start, act, undo, pause, the pause reason, resume, and
    limit changes.
  - `stats.ts`: round and game stats.
  - `chess-clock.ts`: what uses a player's chess clock, the time used, the
    limits that it replaces, and the overtime past it.
  - `pauses.ts`: the open pause, and the time and the count of rule checks,
    which count as game time.
  - `storage.ts`: the settings in `localStorage`.
  - `parse.ts` and `parse-parts.ts`: the parsers of the settings and of a
    stored game. The parser reads a game of version 6 to 9.
  - `device-store.ts`: the token of the browser, and its open and recent
    games.
  - `routes.ts`: the address of each screen, the join link, the game that a
    new visit to Home opens, and the screen that a game address shows to a
    device that joined or not.
  - `connection.ts`: the offset to the server clock, the waits between the
    tries after a lost connection, and the reload guard of a page of another
    build.
  - `code.ts`: the join codes.
  - `devices.ts`: the devices of a game, the seat takeover, and the
    last-admin rule.
  - `rights.ts`: who may tap what. The server and the screens call it.
  - `protocol.ts`: the messages between a device and the server, with their
    parsers. `parse-command.ts` reads each command. Every message from the
    server, and the hello of a page, names its build first.
  - `receive.ts`: what the server does with each message of a device: a
    hello or a command of another build gets the outdated message. It also
    reads Create game: the server creates every game whose setup it can
    read, and answers outdated when it cannot read the setup of another
    build.
  - `room.ts` and `setup.ts`: one game on the server and its reducer.
    `room-seats.ts` applies the commands that change the seats: a claim
    with values, an edit, a seat move, the deal, and Start game.
    `room-storage.ts` reads its stored shape, with the upgrade chain of the
    room, into no room, a room, or a room that cannot be read.
  - `fixtures/`: the stored shapes of game versions 6 and 7 and room
    versions 1 and 2, as their builds wrote them. Each version bump adds a fixture of
    the old shape. `fixtures.test.ts` loads each one and checks its clocks.
- `worker/` holds the Worker.
  - `index.ts`: the routes. `POST /api/games` creates a game from a setup,
    `GET /api/games/<code>` looks a code up, and
    `GET /api/games/<code>/socket` opens the socket of a game. Every answer
    names the build of the server.
  - `game-room.ts`: the Durable Object of one game. It applies each command
    with the model and its own clock, saves the room, and sends the state to
    every socket. Its sockets use the WebSocket Hibernation API. It never
    stores a new room over one that it cannot read.
- `src/App.tsx` shows the screen of the address: Home, the setup, or the
  game of one code. `src/ui/useRoute.ts` keeps the address, the screen, and
  the history of the browser in step.
- `src/build.ts` holds the build id, which `vite.config.ts` puts into the
  page and the Worker.
- `src/ui/useGameClient.ts` holds the game of one code for the screens.
  `src/ui/gameSocket.ts` owns its socket: hello, the state, the server
  clock, pings, the reconnect, and the reload of a page of another build.
  `src/ui/api.ts` creates a game and looks a code up.
  `src/ui/reload.ts` reloads a page of another build once, with its guard
  in `sessionStorage`. The socket and Create game call it.
- `src/ui/RoomScreen.tsx` shows one game: the opening line, the lobby, or the
  running game with Players & devices over it.
- `src/ui/GameScreen.tsx` connects the model to the screens. Every control
  asks `src/ui/rights.ts`, which calls the rights of the model.
- `src/ui/screens/` has one component per screen. `SeatRing.tsx` holds the
  ring of Speaker & Seating, with re-order mode.
- `src/ui/useDragReorder.ts` drags an item to the place of another, with a
  finger, a pen, or a mouse, after a long press or at once. The screen says
  where the other items go: the seats between on the ring, or the rows between
  in the seat list of the setup, `SetupSeatList.tsx`.
- `src/ui/Stage.tsx` is the app root: it fills the window's safe area and is a
  CSS size container.
- `src/styles/mockup/` holds the CSS ported from the mockup.
  `responsive.css` holds the container queries that arrange each screen for
  the space, and `layout.css` holds the layout helpers that the screens use.
  `src/styles/app.css` and `src/styles/screens.css` hold app-only styles.
