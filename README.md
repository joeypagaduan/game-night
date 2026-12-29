# Game Night

Six party games for 2 or more people. The TV shows the game, phones are the controllers, and nobody installs anything.

**Play:** open the site on the TV, choose *This is the TV*, then *Start the show*. Everyone scans the QR code. Anyone can pick a game.

| Game | New Year's name |
|---|---|
| Countdown | Countdown |
| Who Knows Who? | Resolutions & Regrets |
| Doodle Telephone | Draw the Year |
| Trivia Showdown | The Year in Review |
| Team Heist | Save the Ball Drop |
| 2027 Predictions | 2027 Predictions |

## Setup (once)

Paste `firestore.rules` into Firebase console > Firestore Database > Rules, then Publish. The file covers both this app and christmas-games, which share a Firebase project, so always publish the whole file.

## Good to know

- The **⋯** button on any phone can skip ahead, pause, end the game or remove a player. Moving the mouse on the TV shows the same controls.
- If the TV page reloads, *Back to room* carries on where it was. Phones rejoin by themselves.
- On December 31 the TV counts down to midnight by its own clock, and pauses whatever game is on.
- Try it offline with `?demo`: `/?demo#/tv` in one tab, then the join link in other tabs of the same browser. `?demo&midnight=30#/tv` pretends midnight is 30 seconds away.

## Code

`js/engine.js` runs the night (players, phases, timers, scores) and has no page code. Each file in `js/games/` is one game: its rules, its TV screens and its phone screens. Questions are in `js/content/`. `js/host.js` is the TV, `js/phone.js` a phone, `js/fb.js` Firebase, `js/mockfb.js` demo mode. Tests play every game with pretend players: `npm test`.
