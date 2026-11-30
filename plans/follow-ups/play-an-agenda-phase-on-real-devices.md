# Play an agenda phase on real devices

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-11-30, from `ben/agenda-vote-tally`, its post-merge task.
- **Location:** None.
- **Reason:** The agenda vote tally was checked only in headless Chrome, not on an iPad and phones at a table.

- **Background:** The agenda phase now has five stages, a ballot on each vote, a running count, order controls, Replace agenda, Vote again, and Resolve with an outcome. A seated phone enters its own ballot on its own vote.
- **Task:** Play one agenda phase on the deployed preview with an iPad as the table device and two phones as seated devices. Cast a ballot from a phone, edit a ballot on the iPad, use Votes last and Skip, resolve a tie, and remove a player during a vote.
- **Impact if no action:** A layout or touch problem on a real device can reach the table unseen.
- **Needs:** The merged change on a preview or production, an iPad, and two phones.
- **Done when:** One agenda phase is played to the end on the three devices, and each problem found has its own follow-up item.
