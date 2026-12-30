# Game Night

Thirteen party games for 2 or more people. The TV shows the game, phones are the controllers, and nobody installs anything.

**Play:** open the site on the TV, choose *This is the TV*, then *Start the show*. Everyone scans the QR code. Anyone can pick a game.

| Game | New Year's name |
|---|---|
| Countdown | Countdown |
| Who Knows Who? | Resolutions & Regrets |
| Doodle Telephone | Draw the Year |
| Trivia Showdown | The Year in Review |
| Buzz In! | Buzz In! |
| Team Heist | Save the Ball Drop |
| 2027 Predictions | 2027 Predictions |
| Punchline Party, The Impostor, Emoji Charades, Closest Wins, Hot Potato, Majority Rules | same names |

## Setup (once)

Paste `firestore.rules` into Firebase console > Firestore Database > Rules, then Publish. The file covers both this app and christmas-games, which share a Firebase project, so always publish the whole file.

## Good to know

- **Controller on the TV:** D-pad or stick to move, ✕ to choose, ○ to go back, OPTIONS for the menu (skip, end, options, players, reset, close the room). Arrow keys, Enter, Esc and Tab do the same.
- **Controllers on a Steam Deck:** in Desktop Mode, run `curl -fsSL https://joeypagaduan.github.io/game-night/deck/setup.sh | bash`, restart, then pick the *Game Night* layout under the game's controller settings, once per controller. The layouts send keys, so they work even when Chrome doesn't notice a controller. `deck/make-layouts.py` writes them.
- **Options** (TV only): New Year's or anytime mode, game length, time to answer, who picks games, who chooses trivia categories, colors, text size, animations, music, voice and sound volume.
- **The host** is the first person to join. Their **⋯** button has the TV's controls: pause, skip, end, options, players, reset and close the room. Only the New Year's mode is left to the TV. If the host leaves, the next person takes over; the host or the TV can also hand it on.
- **Moving up and down**: wherever scores are shown, the points land first, then names slide to their new places with ▲ or ▼. That covers leaderboards, Buzz In!'s score row, final results and tonight's standings, which follow every game
- **Reviews**: after each review but the last, an animated leaderboard shows the scores (not in Buzz In!, which has scores on its question board). The host's phone and the TV have a Normal / Fast switch (Review speed) during every review.
- **A planned game night:** on the TV's start screen (or in the lobby), *Plan a game night* sets which games are played and in what order. It's saved on that device. Standings show after every game, games not yet played can still be changed, and the champion is crowned after the last one. A tie for first goes to a sudden-death Countdown between the tied players.
- **Ending a game early** keeps the points so far: stars go out by the current places and the night moves on. If nobody has scored yet, nothing counts and a planned game stays next in line.
- **The awards** give every player a moment, from last place to first: participation trophies, medals and a podium for the top three, then the champion.
- **Buzz In!** scoring: questions are worth 100 to 400. Typing the answer doubles it; a wrong answer costs the question's value. Tapping the buzzer before it opens locks it for 0.25 seconds, and every tap while it's locked starts that again. Typed answers forgive capitals, accents, small typos and spelled-out numbers. Like every game, only your place at the end earns stars.
- **The voice:** the TV reads the questions aloud in both trivia games, Closest Wins, Majority Rules and Punchline Party, and nobody can buzz, answer or vote until it finishes. It also reads Hot Potato's categories, announces each game, counts down the last three seconds when someone hasn't answered, and introduces the winners at the awards. The clips are in `voice/`, made ahead of time by `tools/voice.mjs`; run that again after adding or changing questions, game names or `js/content/host.js` (`tools/spoken.mjs` has the pronunciation fixes). A question without a clip is shown silently, for the usual reading time. *Announcer voice* in Options sets the volume or turns it off.
- **Trivia categories:** by default, both trivia games start with everyone adding a category to the pool, in the order they joined. With few players, some choose twice. The host can switch to random categories on the how-to-play screen (their phone or the TV) or in Options. Buzz In! always has the same number of questions: with more topics than usual, some squares start out empty. With more than six topics, six are drawn.
- **No repeats:** the TV's browser remembers which questions it has asked, across both trivia games and from one night to the next, and only brings them back once the rest of that category has been used, longest ago first. The other games' prompts work the same way.
- **Two players:** Punchline Party, The Impostor, Emoji Charades and Majority Rules (like Doodle Telephone) become team games, so both players get the same stars. In Punchline Party you try to beat the game's own answers; in The Impostor you work out whether you have the same word.
- **The Impostor:** 100 for voting for the impostor, 200 for an impostor who isn't the most-voted (a tie counts as getting away), 100 for a caught impostor who picks the right word.
- **Hot Potato:** the TV never shows how long is left. With three or more players, more than half of the others (the one now holding it counts) can send it back for a bad answer. Everyone but the holder gets 50.
- Other phones can leave, or ask the host to end the game or remove someone.
- The TV shows who has locked in, and who has dropped out (locked their phone, switched apps, lost connection or left).
- If the TV page reloads, *Back to room* carries on where it was. Phones rejoin by themselves.
- On December 31 the TV counts down to midnight by its own clock, and pauses whatever game is on.
- Try it offline with `?demo`: `/?demo#/tv` in one tab, then the join link in other tabs of the same browser. `?demo&midnight=30#/tv` pretends midnight is 30 seconds away.

## Code

`js/engine.js` runs the night (players, phases, timers, scores) and has no page code. Each file in `js/games/` is one game: its rules, its TV screens and its phone screens. Questions are in `js/content/`; the trivia bank is plain text in `js/content/bank/` (the format is explained in `js/content/quiz.js`), and the six newest games' prompts are plain text in the same way (the first line of each file explains it). `js/host.js` is the TV, `js/plan.js` the game night planner, `js/phone.js` a phone, `js/fb.js` Firebase, `js/mockfb.js` demo mode. Tests play every game with pretend players: `npm test`.

## Phones that lag

- Phones listen for updates through Firebase. If that goes quiet, or the time is up and nothing changed, the phone fetches the room itself (`peek` in `js/fb.js`), and anything it sends that isn't confirmed in 1.5 seconds goes out a second way. iPhones look more often and use Firebase's long-polling mode.
- The TV only stops waiting for phones that are locked, closed or gone. Someone who's just slow always gets their full time. **Skip ahead** in the menu moves on without them.
- Full screen: the button next to ⋯, and automatically after joining on Android. iPhones only allow it from the Home Screen (Share, then Add to Home Screen).
