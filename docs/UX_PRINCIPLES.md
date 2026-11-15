# UX and animation principles, applied

Each of the 20 principles was checked against the app. Applied means changed in this pass; Already means it was
already true; Not applied has a reason.

| # | Principle | Status | Where |
|---|---|---|---|
| 1 | Squash and stretch | Applied | The +1 button squashes on press and springs back with a small overshoot |
| 2 | Anticipation | Applied | Dialogs and the export menu rise and fade in instead of appearing instantly |
| 3 | Staging the focus | Applied | Dialogs move focus to their first field, keep Tab inside, and return focus to the opener |
| 4 | Pose to pose | Applied | Controls have clear states: idle, hover, pressed, working ("Saving…"), done ("Copied ✓") |
| 5 | Follow through | Applied | Spring release on +1; a title you finish flashes its row |
| 6 | Slow in and slow out | Already | One easing curve (`--ease`); all new motion uses it |
| 7 | Moving in arcs | Not applied | Nothing travels between two points on screen |
| 8 | Secondary action | Applied | Row flash on completion; "Copied ✓" next to the toast |
| 9 | Snappy timing | Applied | New feedback runs 140 to 220 ms; taps already skip the browser delay |
| 10 | Exaggerated feedback | Applied | Strong press scale on +1; completion flash |
| 11 | Solid drawing in 3D | Not applied | Flat design on purpose; floating panels share one shadow |
| 12 | Overall appeal | Already | Consistent focus ring, hover states and motion values |
| 13 | Fitts's law | Applied | The most used control (+1) is first on each row; touch targets below |
| 14 | Bigger hit areas | Applied | On touch screens chips, small buttons, reorder and rewatch buttons are at least 44 px; menu items 48 px |
| 15 | Hick's law | Applied | My List toolbar: 7 buttons became 5 (three exports in one menu) |
| 16 | Miller's law | Applied | Genre chips: 17 became 8 plus "+9 more"; the selected genre always stays visible |
| 17 | Doherty threshold | Applied | Placeholders instead of "Loading…" text on My lists, Discover, list and profile pages |
| 18 | Postel's law | Applied | Log in with email or username; AniList field accepts @name or a pasted profile link |
| 19 | Jakob's law | Already | Familiar patterns: logo goes home, back arrow, a ▾ button that opens a menu |
| 20 | Frequency of use | Applied | Add to list shows recently used lists first; rare actions (export) tucked into a menu |

Motion respects `prefers-reduced-motion`.
