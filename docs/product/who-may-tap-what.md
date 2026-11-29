# Who may tap what

Part of the [TI4 Nexus product spec](../product.md).

A seated device acts for its player only, and only when the game waits for
that player. The table below gives the rule for each tap. The server applies
the same rules, so a tap outside the rights of a device does nothing,
whatever the device shows.

| Tap                                                                   | Seated device                                | Admin device                 |
| --------------------------------------------------------------------- | -------------------------------------------- | ---------------------------- |
| Pick a strategy card                                                  | When it is the player's pick                 | Any time                     |
| End turn, play a strategy card, pass                                  | On the player's turn                         | Any time                     |
| Mark done in a reaction window                                        | The player's own tile                        | Any tile                     |
| Mark all done, extend the window, choose the Politics speaker         | When the player played the card              | Any time                     |
| Cast a vote, with its ballot                                          | When it is the player's vote                 | Any time                     |
| Edit a ballot, or enter one in Resolve                                | No                                           | Any ballot, until Resolve    |
| Outcome kind, Riders and cards, open voting, resolve from any stage   | No                                           | Yes                          |
| Order controls, replace agenda, pick the outcome, vote again          | No                                           | Yes                          |
| Status steps, Custodians, next phase, next round                      | No                                           | Yes                          |
| Move the speaker, move the Naalu token, remove a player, end the game | No                                           | Yes                          |
| Move a seat                                                           | No                                           | Yes                          |
| Pause, resume, rule check, time limits                                | No                                           | Yes                          |
| Start game, from the lobby                                            | No                                           | Yes                          |
| Undo                                                                  | No                                           | Yes                          |
| Change own seat, become a table device                                | Yes                                          | Yes                          |
| Edit a seat: name, colour, faction                                    | Own seat, to a free colour or faction        | Any seat, and takes a value  |
| Random factions, and the speaker in the lobby                         | No                                           | Yes                          |
| Give or take admin                                                    | Give itself admin, while every admin is away | Yes, not from the last admin |

A viewer may only take a seat.

Rejected: shared taps for seated devices, such as the status checklist or
the next phase, because a seated device acts when it is the player's turn,
and an admin device is always in the game. Rejected: undo by a seated device
of its own last tap, because undo takes time back from the next player's
clock, and such a correction stays with the table.

A seated device enters a ballot only on its player's own vote, as
[Ballots and the count](agenda.md#ballots-and-the-count) says. Rejected: a
seated device that changes its own ballot after its vote, because after a vote
the rules let a player add votes only to their own outcome. Rejected: a seated
device that adds votes to its own outcome after its vote, because a seated
device acts only when the game waits for its player.

A control that the device may not use is disabled, not hidden, so every
device shows the same screens. A disabled main control names the player
that the game waits for. Rejected: hidden controls, because a player who
looks at another device would not find them.

The order controls on the rows of the agenda voting order show only on an
admin device, as the ⠿ handles of the lobby do. Rejected: disabled order
controls on every row of a device without admin, because the table is the
authority on the order, and the rows then match the rows of the lobby.
