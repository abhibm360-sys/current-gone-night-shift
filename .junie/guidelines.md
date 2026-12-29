# Current Gone! Night Shift: rules for the code

A booth game for strangers. The power is out. A player has ninety seconds to untangle the wires of one small street after another. Every home that gets its light back counts.

- `src/core` is the game without a screen. It never touches the page, the clock or random numbers of its own: time and seeds come in as arguments, so a shift can be repeated exactly in a test.
- `src/view` draws and plays sound from a state it is given. It never decides anything about the game.
- `src/main.js` is the booth loop. A player may walk away at any moment, so every phase must end by itself.
- No runtime dependencies, no network, no account. After the build the game is one HTML file that opens from disk.
- Storage may be full, missing or broken. The game goes on in memory.
- Names are typed by strangers and shown on a big screen: they go into the page as text, never as HTML.
- Comments say why, in plain words. No em dashes.
- Every change in `src/core` needs a test in `test/`. `npm test` must pass.
- Never make a test weaker to get it to pass. If a limit in the task is wrong, say so in your summary instead.
- Keep a change small. Do not reformat files you do not need to touch.
