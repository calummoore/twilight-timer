# A limit change in the lobby overwrites the device's expansions

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2027-01-01, from the branch `chess-clock`.
- **Location:** `onLimits` and the lobby's `SettingsScreen` in `src/ui/RoomScreen.tsx`.
- **Reason:** The lobby had this problem before the chess clock, so the fix does not belong to that change.

- **Background:** Each device keeps its own settings for its next setup: the time limits, the expansions in play, the alarm, and the display. The lobby is the screen before Start game. An admin device can open the settings there and change the time limits of the game. The device then keeps those limits for its next setup too.
- **Problem:** The lobby hands the whole setup of the game to the settings screen as its limits. A change of a limit then copies every field of the setup to the settings of the device, also the expansions. The review read this in the code and did not run it.
- **Impact if no action:** A device that joined a game with other expansions offers those in its next setup.
- **Root question:** What does a limit change in the lobby save on the device?
- **Options:**
  - **A.** Hand only the limit fields of the setup to the settings screen. Effort: Small.
- **Left out:** A filter when the device saves its settings, because the wrong fields would still reach the settings in use.
- **Wider fix:** None. Only the lobby passes a larger object as the limits.
- **Previous examples:** None found.
- **Recommendation:** A. It removes the extra fields at their source.
- **Action:** fix after merge, apply A, because the problem is rare and does not get harder to fix.
