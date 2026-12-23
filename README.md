# Codebreaker Challenge · The Last Transmission

A research balloon has one last chance to send a storm photograph. In this English activity for grades 10–11, teams repair a radio signal, steer a relay drone and send a coded request for the image. Students manipulate bits directly in puzzle 2. The other five answers use letters. Teams of four or five share a laptop, tablet or phone. A teacher starts a 10-minute round and can project the countdown and standings.

[Student entry](docs/Join.png) · [Puzzle](docs/Puzzle.png) · [How it works](docs/Knowledge.png) · [Teacher dashboard](docs/Teacher.png) · [Teacher preview](docs/Preview.png) · [Projector standings](docs/Projector.png)

Share the [student link](https://codebreaker-challenge.zhutaosx.workers.dev/) with teams. This repository contains the puzzle generators, answer checks and worked examples. Each session creates fresh puzzles on the server. Anyone who reads the source can learn the methods, so remind teams to use only the help in the app during the round.

The teacher key, team records and scores stay outside Git. The screenshots and test fixtures use sample data. Keep your own `.dev.vars`, database exports and team codes private.

## Preview all six puzzles

Open [Puzzle preview](https://codebreaker-challenge.zhutaosx.workers.dev/#teacher/preview) or select **Preview puzzles** on the teacher dashboard. Sign in with the usual teacher key. No class needs to be open.

- Choose any of the six numbers to jump to that puzzle. You can also use **Previous** and **Next puzzle**.
- Each question includes **How it works** directly below the prompt. This explanation and example are always visible, just as they are for students.
- Try the student controls, check an answer, or use **Show hint** and **Show solution**. The worked solution applies to your current sample.
- Draft answers stay in the tab while you switch puzzles. **New sample** replaces the whole set. Refreshing the page or leaving preview clears the sample.
- **Back to dashboard** returns to your class. Preview does not create a room, use a team code, start or stop a timer, or record student scores. An already running class keeps its original deadline. Keep the projector on the separate **Projector** tab when you are viewing solutions.

## Start a class on the live site

Open the [teacher dashboard](https://codebreaker-challenge.zhutaosx.workers.dev/#teacher) and sign in with your existing teacher key. Choose **New session**. Distribute the private team codes and project the session QR. The [student link](https://codebreaker-challenge.zhutaosx.workers.dev/) is also suitable for a class page. A team needs both a session code and its own private code to enter.

All newly created sessions and teacher previews use the six challenges below. A session keeps the set assigned when it was created, even if it is still in the lobby. To run this round, create a new session and use its new codes. A team in a saved lobby sees the guide for its own round. The teacher key and database are separate from this source package.

## Run a private rehearsal

Use Git, Node.js 24 LTS and npm. To run a local copy, clone the repository and start the preview.

```sh
git clone https://github.com/Legitao/Cipher-Puzzle.git
cd Cipher-Puzzle
npm ci
npm run preview
```

This generates a private local teacher key on first use, applies the migrations to a local D1 simulation, builds the app and starts a preview at [127.0.0.1:4173](http://127.0.0.1:4173). If the CLI prompts about the local migrations, accept to initialize the local tables. No Cloudflare login is needed. Keep the process running during the rehearsal. Stop it with Ctrl+C.

1. Open [Teacher dashboard](http://127.0.0.1:4173/#teacher) in your regular browser. Open the hidden file `.dev.vars` in the project directory. Copy only the value following `TEACHER_KEY=` into the sign-in form. Keep the file and your teacher browser private.
2. Select **New session** and choose the number of teams. One session supports 1–32 teams. The lobby opens immediately.
3. Open **Team codes** and print cards before anyone joins. Only available tickets are printed. Each team gets one card. Keep this panel off the projector.
4. Open **Projector** on a second display, or share only the projector tab. It shows the common session code and a locally generated QR. The QR contains the join URL and the session code. It never contains a private team code.
5. On the **same computer**, open the [student screen](http://127.0.0.1:4173) in a private window or another browser profile. Enter the session code, an unused team code and a team nickname. Use a separate browser profile for each team. Tabs in the same profile share a team cookie.
6. Check the lobby, then select **Start session** and confirm. Starting closes registration. Students receive their first puzzle automatically. The projector shows up to eight ranked teams at once and rotates larger lists every eight seconds. Pause or page manually as needed.
7. The session closes after ten minutes. **End session** closes it early. Select **New session** for the next class. Previous sessions remain in the dashboard selector until a teacher deletes them. Sign out after use.

The local server is loopback-only. A QR generated during a local rehearsal points to the computer's own loopback address and will not connect a separate phone. Use browser emulation for the rehearsal. Keep development and preview servers private. For a multi-device rehearsal use a new session on the live site.

## Running the activity

Before the round, students can review the **CS guide** on the join screen or in the lobby.

During the round, students see the question first, followed by **How it works** and the puzzle data. Each explanation introduces the terms students need and shows a small example using separate data. It costs no points. Students can still request one optional hint for 2 points per puzzle.

Students may use scratch paper throughout. No online searches. Rotate reading, decoding, checking and typing roles after each solve. A fifth team member can record the steps or keep time.

A correct answer unlocks the next puzzle. These suggested times include all ten minutes.

| Stage | What the team does | Suggested time |
| --- | --- | --- |
| 1. Identify the station | Use the Morse chart to read a four-letter call sign. Give one signal group to each member. | 1 min |
| 2. Repair the signal | Rotate the incoming signal two places, then apply the XOR mask. Set both rows of switches to receive the field report. | 2 min |
| 3. Scramble the report | Write the eight-letter report in a zigzag on three rails, then read the top, middle and bottom rows. | 1½ min |
| 4. Send a coded reply | Apply the given Caesar shift to the call sign from the first puzzle. Continue at A after Z. | 1½ min |
| 5. Guide the relay drone | Follow six instructions relative to the drone’s current heading on a 5 × 5 map. Select the six squares it visits. | 2 min |
| 6. Request the storm photo | Shift the photo ID, then send its letters in two-rail order. A correct answer reveals the photograph. | 2 min |

The call sign reappears in puzzle 4. Puzzle 3 shows the field report received after puzzle 2, so teams can hand over the device after each puzzle. Letter case and spaces do not affect grading. On a laptop, press Enter to submit a text answer.

In puzzle 2, work as a team. Have one student move the highlighted pair to the opposite end without reversing it, and another check the rotation. The remaining students can each apply the mask to half of the rotated row. A 0 copies that column unchanged and a 1 flips it. Select **Check signal** when both rows are ready. The two rows are checked together and count as one puzzle. The hint shows the rotated row and the first flip.

Tap or click a switch to toggle it, or use the arrow keys and Space. On a keyboard you can also type 0 and 1 to set successive switches. **Reset** clears both rows. A refresh in the same tab keeps partial work when session storage is available. A replacement device keeps the question and score but starts with empty switches.

In puzzle 5, select the landing squares in order by tapping them or using the arrow keys and Space. The next command is highlighted. **Undo** removes the last move and **Reset** clears the route. Selecting a square already on the route removes it and all later moves. An unfinished route survives a refresh in the same tab if session storage is available. It stays on that device.

For a quick debrief, ask which steps changed the letters and which changed their order. Morse represents letters with short and long signals. A bit rotation changes positions. An XOR mask flips selected bits. A Caesar shift substitutes letters. The rail fence rearranges them. Both historical ciphers are for classroom practice and are unsuitable for protecting private data.

- Earn 10 points per solve, up to 60. Each optional hint costs 2 points immediately, even if the puzzle remains unsolved. Three consecutive wrong answers on a puzzle trigger a five-second cooldown. Wrong answers cost no points.
- When the round closes, the teacher dashboard and each team's results screen convert the score to final points: 0 or below gives 1, 1–22 gives 2, 23–37 gives 3, 38–52 gives 4 and 53–60 gives 5. The first team to finish all six puzzles gets 1 bonus point, whatever its score. Teams that finish in the same second share the bonus. The cutoffs are in `finalPoints` in `src/standings.js`.
- Highest score wins. Ties go to the faster finish in whole seconds. Teams tied on both measures share a rank. Non-finishers keep their points.
- The shared server deadline is authoritative. A refresh or laptop sleep does not extend the round. A network interruption can delay the display or a submission. The server must receive and accept the answer before time runs out.
- To recover from a lost device, open **Team codes** privately, choose the refresh icon for the team and confirm **Replace code**. The old device loses access. Rejoin with the original nickname, session code and new team code. Puzzles, hints, score and deadline are preserved.
- A single-use ticket should be kept private until claimed. If a ticket leaks before registration, replace it. If a team is missing from the lobby, resolve that before starting. An unused seat cannot join after the start.

## Architecture and limits

- React and Vite build static assets with locally bundled fonts, illustrations, icons and QR generation. The Cloudflare Vite plugin and the Cloudflare CLI build the Worker. `cloudflare.config.ts` declares the Worker, its D1 binding `DB` and the `TEACHER_KEY` secret. No deployment script is included.
- `server/puzzles.js` generates six puzzles per ticket. Each stage has a distinct complete answer for each team in a session, for up to 32 teams. The server draws different call signs, reports, routes and photo IDs for every team. In puzzle 2, incoming signals, rotated rows and corrected signals are each distinct within a class. Each row has four 1s, so teams need the same number of switch changes. At least one 1 wraps around, and left and right rotations always give different rows. Reports have eight letters. Drone routes include two forward moves and two turns each way, and never start facing up. Each turn includes a move. All six destinations are distinct and stay on the 5 × 5 map. The final key is different from the earlier Caesar shift, and the two rails in puzzle 6 always change the shifted ID. Methods and individual examples can recur across sessions.
- The teacher-only `/api/teacher/preview` endpoint generates independent examples and explanations in memory. The authenticated teacher browser checks preview answers locally. Classroom answers are checked by the Worker.
- `server/worker.js` sends a registered team only its current puzzle during active play. The server records progress, hints and deadlines in D1. Conditional writes prevent stale or duplicate submissions from advancing twice. The projector API omits private tickets and puzzles. Teacher and team sessions use separate HTTP-only, same-site cookies. Teacher login attempts are throttled. Sign-in expires after eight hours.
- The public link alone does not reveal a puzzle set. No app can prevent students from sharing a screenshot, a solving method or an unused ticket. Supervision still matters.
- Use team nicknames. A teacher can delete a closed session to remove its team rows and puzzles. No student email or account is required. Closing a session does not erase results.
- The app needs a live connection. A separate Cloudflare installation needs its own D1 database with both migrations and a high-entropy teacher secret. Keep the local secret, test database IDs and simulation state out of production. Run a fresh production build before any future release. No remote resources are configured by the local scripts.

## Image credit

The mission is fictional. The photograph displayed after recovery is [Hurricane Isabel, ISS007-E-14750](https://images.nasa.gov/details/iss007e14750), photographed by NASA’s Expedition 7 crew aboard the International Space Station. It is stored locally to avoid external requests during class.

## Development and verification

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local development server on port 5173, including local setup |
| `npm run preview` | Fresh local build and preview on port 4173 |
| `npm run build` | Production build in `.cloudflare/output/v1` with separate client and Worker output |
| `npm run format:check` | Check source formatting |
| `npm test` | Independent puzzle verification, ranking, local Worker and D1 integration tests |
| `npm run test:e2e` | Launch an isolated local preview and exercise Chromium browser flows |
| `npm run test:duration` | Real ten-minute boundary test in a separate local Worker and database |

Stop any running preview before starting the browser tests. They use `/usr/bin/chromium` if present. Otherwise use `npx playwright install chromium` or set `CHROMIUM_PATH` to an installed Chromium executable. The tests use separate local D1 state. Setting `SHOTS` to a directory also captures example screenshots and print proofs with disposable test data.
