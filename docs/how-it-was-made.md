# How it was made

Two agents and one person. The original game, all drawings, the sound and the booth page come from work with Claude. The modules that keep the clock, the score and the day were given to Junie, the JetBrains coding agent, running as a GitHub Action. This is the log, with what went wrong.

## Before the first task

`.junie/guidelines.md` says what the code must be like: the core never reads a clock or the page, every change in the core has a test, a test is never made weaker to get it to pass. The last rule comes from our first booth game, where a time limit in a test had quietly been loosened until it was green.

## Task 1: the clock and the score (`src/core/shift.js`)

The task described every method, the five tips and eleven tests. The answer came after two and a half minutes, all tests green. Reading it against the task showed three real mistakes that the green tests had missed:

1. During the walk from one street to the next, every home of the finished street was counted twice. On the screen the number would have jumped up and fallen back.
2. Moves were counted in every phase, not only at work. The test for the tips made its moves after the street was finished, which hid it.
3. The next street could begin before the walk was over.

**Second pass.** The list of mistakes went back to Junie. All three were repaired in the module. The test file, however, no longer parsed: a rewrite had stopped half way, `npm test` failed, and the run was still reported as a success.

So the tests were written again by hand, from the list in the task: a shift with exact numbers, every call in every phase in which it is not allowed. The module was tidied while they were green.

## Task 2: the list of the day and three skills (`src/core/day.js`, `src/core/skills.js`)

The idea in the task was to keep only one row per player and to compute the rest, so that the list, the town and the number of homes can never disagree. That part came back right, also the hard case of a player who fills one town and begins the next.

Wrong were:

1. "Who is right in front of me?" answered with the best player of the day. The test had only two players in the list, where both are the same person.
2. On a tie the later player got the better place.
3. Numbers without end (`1e999` in a damaged record) were let in.
4. `skills()` returned an object where the task asked for a list.

Repaired by hand. The new test plays 200 random shifts and checks that the place that was promised is the place that is given, and that the one above stands right in front.

## Task 3: a review of the page (`docs/review.md`)

Junie read the booth page, which it had not written, and looked for what goes wrong at a fair. Four findings:

| Finding | What we did |
|---|---|
| The laptop runs through the night: the first player of the morning is entered into yesterday's list | True, and we had missed it. Repaired, with a test that moves the clock from 23:59 to 9 in the morning. |
| No sound at the start | Not so: the song is only chosen there, the sound starts with the first touch. |
| No second screen in a browser without BroadcastChannel | Known and handled; the game goes on without it. |
| Clear the day if saving keeps failing | No. That would throw away the scores to protect the storage. |

One of four was worth having, and it would have hit every booth on its second day.

## What the tests of a whole day found

`tools/soak.mjs` sends players through the booth in fast motion. After about 80 players the browser tab died, with a small and steady memory in the script. The first suspect was the painting: every street came on four new full-size pictures. They are used again now, and the tab still died. Switching off one part after the other led to the sound, and from there to the test itself: it played the sounds of a whole day in ten minutes, the sound engine fell behind, and the unplayed sounds piled up. At normal speed nothing is left over (six cheers at once, again and again: 207 MB before and after). The test now runs without sound, and it prints the memory of the whole page, not only of the script.

`tools/trouble.mjs` holds the other cases: a second hand that grabs while the first one is dragging, a hand that grabs before the street stands still, an hour of sleep in the middle of a shift, a browser that forbids storage.

## What we take from it

- Green tests written by the same agent prove little. Reading the tests first is the quickest way to the mistakes.
- A task that names the tests it wants gets better code, even where the tests come back thinner than asked.
- "Success" at the end of a run is a claim. Run the tests yourself.
- A reviewer who has not written the code is worth it even at one hit in four.
