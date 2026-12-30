# Current Gone! Night Shift

A booth game. The power is out and you are on duty: drag the junction boxes until no wires touch, and the homes on the street get their light back. Then the next street, a little bigger. How many homes can you light in ninety seconds?

There is no menu and no tutorial. While nobody plays, the booth repairs streets by itself, so whoever stands in the queue has already seen how it works. Touching a box starts the shift.

## What the crowd sees

- **The town.** The second screen shows a whole town on a hill, a thousand dark homes. Every home a player lights gets its window there, and with the light the house gets its colour back. By the afternoon the hill is bright. The player who lights the last home gets the fireworks, and the next town is waiting.
- **Your corner.** After the shift three letters go up over the houses you lit, and the neighbours are the people who stood in front of you in the queue.
- **The street plays along.** Every home is a sound: a ceiling fan, a sitar lesson, a pressure cooker, somebody's radio. The streets you finished keep humming behind you, so a good shift ends with the whole band.
- **Morning comes.** The sky gets lighter as the clock runs down.

## What it trains

Reading a mess and deciding what to move first, with the clock running. The card after the shift has three numbers:

| | Measured by |
|---|---|
| Eye | seconds between a new street and the first grab |
| Plan | moves for one home |
| Hand | homes per minute |

and one tip that fits the shift.

Every day has its own streets, the same for everybody, so the list of the day is fair. Each street is built backwards from an answer that works.

## Run a booth

You need one laptop with a mouse or a touch screen. A second monitor is optional, and so is the network: after the build the whole game is one HTML file that opens from disk.

1. `npm install`, then `npm run build`.
2. Open `dist/index.html` in Chrome or Edge.
3. Hold **Booth** in the corner for a second (a click does nothing, so that players stay out). There you find the sound, full screen, and the town for the second screen.
4. Drag the town window to the second monitor.

A visit takes about two and a half minutes. Between players nothing has to be done: if somebody walks away, the booth takes over again after 14 seconds, and a card nobody signs is signed after 40.

At the end of the day, **Save today's shifts as a file** writes a CSV. Three initials are all the game ever asks for, and they stay in that browser. At midnight the town goes dark by itself.

## At home

The same game has a second edition for one player with a phone, `dist/home/index.html`: a shift takes one minute, there is no queue and no list, and the town keeps the light of every shift you play. Every home pays a wage, and the depot sells six things for it: overtime, better pay, a helper who puts the first boxes right, rubber tape for wires that may touch, a fuse that gives back a second for every street, and more homes in every street. Held upright, both editions build streets of their own: three houses side by side with taller floors, and the whole sky above them for the wires.

## Code

No engine and no runtime dependency: canvas, Web Audio and plain JavaScript modules. All pictures and sounds are made in code. The fonts and the bundler are the only packages.

```
src/core/   the game without a screen: wires, streets, the clock, the list of the day
src/view/   drawing and sound
src/main.js the booth loop
test/       tests for src/core
tools/      build, a real-mouse round, the booth tests, pictures
```

| Command | What it does |
|---|---|
| `npm test` | checks, among other things, 1,400 streets with their answers, wide and upright, the clock in every phase, damaged storage |
| `npm run build` | writes `dist/index.html` for the booth and `dist/home/index.html` for a phone |
| `node tools/play.mjs 0.4 board` | plays a full shift in a browser with a real mouse, with the second screen open |
| `node tools/trouble.mjs` | two hands at once, a grab that comes too early, midnight, a laptop that slept, no storage, the player who fills the town |
| `node tools/phone.mjs` | plays one shift of the home edition on an upright phone, with a picture of every screen |
| `node tools/soak.mjs 200` | sends 200 players of different skill through the booth, some of whom walk off |
| `node tools/loud.mjs` | measures the music from the second street to the fourteenth |
| `node tools/pictures.mjs` | pictures of the town at different hours, the card, other screen sizes |
| `node tools/film.mjs` | the film: a made-up hand plays a shift, frame by frame, with the game's own sound (needs ffmpeg) |

The last booth test: 200 players, about seven hours of booth time, 26 of them gone in the middle of a shift, no errors, the longest visit 155 seconds, the memory of the page level at about 300 MB.

For testing, `?day=2027-01-13` opens the streets of another day and `?board=1` opens the town.

## Where it comes from

Current Gone! is our quiet puzzle game about one street and its ten evenings. Night Shift takes its wires, houses and sounds, and builds a different game around them: a clock, streets without end, a town that everybody at the booth lights together.

The log of the work with Junie, the JetBrains coding agent, is in [docs/how-it-was-made.md](docs/how-it-was-made.md), mistakes included.

## Licence

MIT, see [LICENSE](LICENSE). The typefaces are Shrikhand and Mukta, under the SIL Open Font License.
