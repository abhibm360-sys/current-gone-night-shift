# Code Review: Night Shift Booth

This review assesses the application's reliability for use in a public, unattended setting (a fair). The focus is on handling interruptions, power management, and visitor behavior, rather than coding style.

## Findings

1.  **file and function:** `src/main.js`, `Booth` constructor (line 34).
    **steps:** Page loads initially.
    **visitor sees:** No audio playing.
    **confidence:** Certain.
    **smallest repair:** Defer `this.sound.play(3)` until after the first `pointerdown` event on the document or canvas.

2.  **file and function:** `src/main.js`, `Booth.attract()` (lines 40-41).
    **steps:** Game left running through midnight.
    **visitor sees:** Old date's leaderboard and data until someone triggers the `attract` phase (e.g., after a shift ends).
    **confidence:** Likely.
    **smallest repair:** Call `today()` inside `step(dt)` when the phase is `attract` to proactively refresh the `Day` data.

3.  **file and function:** `src/main.js`, `Booth` constructor (line 18).
    **steps:** Browser does not support `BroadcastChannel`.
    **visitor sees:** The second screen will never receive updates.
    **confidence:** Certain.
    **smallest repair:** Provide a fallback for `wire` (e.g., `null` or a mock object) and ensure `tell()` handles `wire` not being a `BroadcastChannel`.

4.  **file and function:** `src/core/day.js`, `Day.save()` (line 26).
    **steps:** Local storage quota is exceeded due to a massive number of players/records over a long period.
    **visitor sees:** New scores are not saved, but the game continues working in memory.
    **confidence:** Likely.
    **smallest repair:** Implement a `Day.clear()` if `localStorage.setItem` fails consistently over a period of time, or inform the user that saving is unavailable.

## Checked and fine
- IDLE timeout: The `Booth` class correctly handles idle timeouts to return to the `attract` phase, preventing the game from being stuck in a work or card phase.
- Clock drift: `step(dt)` correctly handles large time jumps from laptop sleep by limiting `dt` to 0.05 seconds.
- Storage: `localStorage` is checked for availability using a test item in `src/main.js`.
