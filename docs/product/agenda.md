# Agenda phase

Part of the [TI4 Nexus product spec](../product.md).

Each agenda phase has two agendas. For each agenda, the app times the
discussion and each vote, counts the ballots, and keeps the outcome. The table
plays the cards, and the app applies no card effect. The app applies two
faction rules to the voting order, as [The voting order](#the-voting-order)
says. Rejected: a count that applies the rules of the cards and the factions,
such as the extra votes of the Argent Flight, because if the app is wrong, the
table is right.

The app counts only the votes of the agenda phase. It has no secret ballot,
for the galactic event Hidden Agenda, and no vote in the action phase, for the
Keleres technology Executive Order.

## Stages and clocks

Each agenda has five stages, in the order of the TI4 rules, and starts in
Reveal. A strip on the agenda card shows the stages.

1. **Reveal.** The speaker reads the agenda and its outcomes aloud. The players
   play the cards that act when an agenda is revealed, such as Veto. The table
   taps the kind of outcome that the card shows: For / Against, Elect Player,
   or Elect Other. The tap moves the agenda to Discuss.
2. **Discuss.** The players negotiate and trade. The table taps **Riders and
   cards** when the deals are done.
3. **Riders and cards.** The last call before the first vote, for riders and
   the other cards that act after an agenda is revealed. The table taps **Open
   voting** when nobody plays another card.
4. **Voting.** Each voter casts a ballot, in the voting order.
5. **Resolve.** The table confirms the outcome. Then the table resolves the
   card.

One discussion clock runs from Reveal until Open voting. So the agenda
discussion limit covers all the time before the vote, as the Settings screen
says. The stats count the time of Riders and cards as discussion time. Open
voting stops the discussion clock and starts the vote clock of the first voter.
After the last vote, the agenda moves to Resolve. The time in Resolve is table
time, which the app charges to nobody. Rejected: a clock of its own for Riders
and cards, with or without a limit of its own, because the discussion limit
then no longer covers all the time before the vote.

Rejected: three stages with a prompt text for the cards, and four stages with
Discuss and Riders and cards in one, because the five stages follow the order
of the rules, and the rules need a last call for riders before the first vote.

Until voting opens, **Change** on the kind fixes a mis-tap, because no ballot
depends on the kind before the vote. The app keeps no card names. Rejected: a
pick of the agenda card from a list of every agenda card, with or without the
kind, because the kind is enough for the count, and a card list is extra scope.

## Ballots and the count

Each Vote cast carries a ballot: an outcome and a whole number of votes, or
**Abstain**. A ballot of zero votes is an abstain, as the rules say. The
outcomes follow the kind:

- **For / Against**: For and Against.
- **Elect Player**: every player in the game, also a player who may not vote.
- **Elect Other**: a name that a voter types, such as a planet, a law, or an
  objective. Later voters can tap a name that an earlier ballot holds. Each
  name shows its votes so far.

The number of votes starts empty. Vote cast waits until the ballot has an
outcome and a number, or Abstain. Then Vote cast records the ballot, ends the
vote clock, and starts the vote clock of the next voter. So one tap ends each
vote.

The count shows the total of each outcome, the leading outcome, the number of
abstains, and the number of voters still to vote. A tie gives no leader. Every
device shows the same count. Each row of the voting order shows the ballot of
its voter and the time of the vote.

The count joins typed names that differ only in letter case, or in spaces at
the start or the end, as the name check of [Seats](multiplayer.md#seats) does.
It shows the first spelling. So a typo in case does not split one outcome in
two.

A voter enters the votes that the cards give, because the app applies no card
effect. For example, under Representative Government, each voter enters 1.

A seated device enters the ballot of its player on that player's vote. After a
vote, only an admin device changes the ballot, for example for Distinguished
Councilor, Bribery, or a mis-entry. In Resolve, an admin device also enters a
ballot for a voter who has none. The ballots stay open until the Resolve tap.
[Who may tap what](who-may-tap-what.md) gives the rights, and
[Corrections](clocks.md#corrections) gives the edit.

Rejected: only the total of each outcome, typed at Resolve, because about half
of games need who voted for what. Rejected: an optional ballot, because a vote
without a ballot loses who voted for what, and Vote cast is one tap also with a
ballot.

## The voting order

The voting order of each agenda starts from the ring: the speaker's left
first, clockwise, and the speaker last. Two faction rules then apply on every
agenda of the agenda phase:

- When the Argent Flight is in the game, it votes first, as its ability Zeal
  says.
- When the Nekro Virus is in the game, it starts as skipped, because its
  ability Galactic Threat says that it cannot vote.

From Reveal until Resolve, an admin device has order controls on the row of
each voter who has not voted:

- **Votes next** puts the voter directly after the current voter. Before
  voting opens, it puts the voter first, also before the Argent Flight. The
  current voter has no Votes next.
- **Votes last** puts the voter after the speaker, as the Thunder's Edge Hack
  Election says.
- **Skip** takes the voter out of the vote, for example for Political Secret.
  **Add back** takes a skip back, also the skip of the Nekro Virus.

The controls start in Reveal, because Political Secret acts when the agenda is
revealed. Each control is one tap in the log, and undo takes it back. The order
changes belong to one agenda. The next agenda starts again from the ring, with
the two faction rules.

When the current voter moves or is skipped, the vote clock of that voter
stops, and the vote clock of the new current voter starts, as for a seat move.
A speaker move or a seat move derives the order again. The order changes of
the current agenda stay. A player who leaves drops out of the order. When
the vote has a ballot, it starts again, as
[Players who leave](rounds.md#players-who-leave) says.

The row of each voter that a rule or a control moved or skipped says why. A
skipped voter keeps their row at the end of the order, with no number. A skip
does not record the card that caused it. The app also keeps no prediction and
no rider. Only an admin device shows the order controls, as
[Who may tap what](who-may-tap-what.md) says.

Rejected: only the order controls, because Zeal and Galactic Threat act on
every agenda. Rejected: a button for each card that changes the order, because
the order controls cover every other card. Rejected: a control that reverses
the order, for the Codex I Hack Election, because the Thunder's Edge box
replaces that card with one that says "you vote last", and a table with the
Codex I card uses Votes next. Rejected: keeping the predicted outcome, or the
rider card and its reward, because the app counts votes and keeps the order,
and predictions can come later.

A game saved by a build without the two faction rules keeps them off for the
whole game, because the votes in its log follow the order from the speaker's
left. The agendas that such a build recorded have no ballots and no outcome.

## Replace agenda, Vote again, and Resolve

**Replace agenda** on the agenda card is for Veto, Quash, and Political Favor.
It is available in Reveal, Discuss, and Riders and cards. It starts a new
agenda with the same number in Reveal. The new agenda has no kind, no skips,
and no order changes, and the two faction rules apply again. The old agenda
keeps its discussion time, and the new agenda starts its own discussion clock.
The rules make the replacement a new agenda, so a Political Secret on the old
agenda ends.

**Resolve now** on the agenda card goes to Resolve from every other stage, for
an agenda with no vote, such as one that Committee Formation decides. In Voting,
it ends the vote early. When the table has not tapped a kind, Resolve shows the
three kinds first, and the outcomes follow the kind.

Resolve shows the count and the outcomes in one list. The app suggests the
leading outcome, and the Resolve tap confirms it. On a tie or with no votes, the
app suggests nothing, and the table taps the speaker's choice, as the rules say.
The table can also tap any other outcome, a new name on Elect Other, or
**Discarded, no outcome**, for Deadly Plot. The Resolve tap waits until an
outcome is picked, as Vote cast waits for a full ballot. The suggestion starts
picked, so a clear lead takes one tap. The app keeps the outcome with the
agenda. Rejected: a Resolve tap with no outcome, because the agenda would then
lose its result after a tie. The Resolve tap of the first agenda starts the second agenda.

**Vote again** is a Resolve choice on an Elect Other agenda, for Miscount
Disclosed, which puts the law that it elects to a new vote. Vote again waits
until an outcome is picked, also the suggestion. Discarded, no outcome, elects
no law, so Vote again stays off. Vote again keeps the outcome for this vote, and
starts the next vote of the same agenda, such as vote 2, in Reveal. There the
table taps the kind of the elected law. The new vote has its own discussion
clock, no skips, and no order changes, and the two faction rules apply again.
The new vote is not one of the two agendas of the round.

In Resolve of the second agenda, the panel says **Ready your planets**: every
player readies their planets. The Resolve tap then ends the round, and Vote
again starts a new vote instead. The reminder needs no tap.

Rejected: an agenda phase without Replace agenda and Vote again, because
without them the kept agendas do not match the cards after Veto, Quash,
Political Favor, or Miscount Disclosed.
