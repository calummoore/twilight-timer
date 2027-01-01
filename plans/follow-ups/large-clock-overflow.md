# The large clock overflows its card

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2027-01-01, from the branch `battle-timer`.
- **Location:** `.bigclock` in `src/styles/mockup/action.css`, its narrow sizes in `src/styles/mockup/responsive.css`, and the same rules in `docs/mockups/index.html`.
- **Reason:** The turn clock had this problem before battles, so the fix does not belong to the battle timer.

- **Background:** The action screen shows one large clock in a card, with the turn order beside it in a column of 428 px. The clock counts the turn, or the battle while one runs. Above 900 px of window width, its text is 186 px high at every width, unless the window is 700 px high or less. At 900 px and below, the turn order goes under the card, and the size follows the width, up to 186 px.
- **Problem:** Just above 900 px, the card is narrower than the text. In a window about 901 to 997 px wide, a clock of 10:00 or more is cut off: at 950 px, 59:59 is 479 px wide and the card is 460 px. A clock of an hour or more is cut off up to about 1129 px. The review measured this in Chromium on 2027-01-01. The exact widths depend on the font of the device.
- **Impact if no action:** The edges of the clock are cut off in a long turn or battle, in a window of these widths. An iPad on its side at 1024 px shows it only from one hour on.
- **Root question:** How does the large clock stay whole at each width and each length of time?
- **Options:**
  - **A.** Let the clock size follow the window width above 900 px too, with a `clamp`, so that 59:59 always fits. An hour-long clock can still be too wide. Effort: Small.
  - **B.** Do A, and give a clock of an hour or more its own class with a smaller size. Short times keep their size on a wide window. Effort: Small.
- **Left out:** Only a smaller size from one hour on, because it does not fix the clock from 10:00. Hours and minutes with no seconds, because a clock that does not move each second looks stopped.
- **Wider fix:** None. Only this clock has a fixed size this large.
- **Previous examples:** None found.
- **Recommendation:** B. It fixes both cases, and most clocks stay as large as they are now.
- **Action:** fix after merge, apply B, because only some window widths show the problem and it does not get harder to fix.
