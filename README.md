# Pocket Knights

[Play Pocket Knights](https://wenhaoli111.github.io/pocket-knights/)

Play chess against Pip the fox at three difficulty levels, play another person on the same screen, or solve 60 puzzles. The game supports touch, mouse and keyboard controls.

## Playing

- Tap a piece to see its legal moves and a short rule reminder. Dots mark open squares and rings mark captures. Tap a destination or drag the piece there.
- Try **Hint** for a suggested move or **Undo** to take back a turn.
- If a move would cause stalemate, try another move, ask for a hint, or play it anyway for a draw.
- At checkmate or stalemate, choose **Show why**. Tap a × beside the king to see what blocks that square. Tap the king to see whether it’s in check. **Result** brings back the final score and options.
- A win against Pip or in two-player mode launches fireworks and confetti accompanied by a short orchestral fanfare. Tap **More fireworks** for an encore. [Preview the celebration](https://wenhaoli111.github.io/pocket-knights/fireworks.html) without changing your saved game.
- Choose **New game** to switch sides or play with a friend.
- Open **History** with the clock at the top to see scores and the last ten results for each mode. Games against Pip show your wins, draws and losses. Two-player games track the winning color. Replacing a game after making a move saves it as unfinished and leaves the score unchanged. Undoing the last move of a finished game reopens it and removes the old result.
- Tap a game to replay it, step through the moves or drag the slider. **Show a missed checkmate** appears when there was a mate in one on your turn. The replay leaves the live board alone.
- After a game, choose **Try again with Pip** to practice a position from that game. Pip looks for a stalemate, a missed checkmate, a piece you could save, or a chance to practice escaping check. Practice takes place on a separate board.
- **Coach** has 18 short exercises for spotting loose pieces, getting out of check, and giving checkmate. Each skill shows how many exercises and game moments you’ve practiced. The first hint explains what to look for. **Show move** draws an arrow.
- Choose **Puzzles** for free pieces, knight forks and checkmates. Earn a star the first time you solve each puzzle.
- The first tap starts the instrumental background music. The speaker button mutes all audio. In **Settings**, turn game music (including the victory fanfare) and move sounds on or off separately.
- Captures sparkle, both pieces move during castling, a new piece gets a crown on promotion, and a king in check gets a pulse. The game respects the device’s Reduce Motion preference.
- Set an optional nickname in **Settings**. The nickname, current game and puzzle progress stay in browser storage on that device. The game has no accounts or analytics.

## Starting fresh

Game history starts empty. An older save offers a one-time choice to keep the board and stars or start fresh. **History → Erase all history → Erase & start fresh** clears saved games, current moves, puzzle stars and Coach progress in this copy of the game. It keeps your nickname and settings. Use the same browser or home-screen app where you played. No game records are sent to a server.

## Installing on an iPad

Open the site in Safari. From the Share menu, choose **Add to Home Screen**, turn on **Open as Web App** if offered, and tap **Add**. Open the new icon while online. Check for **Ready for offline play** in Settings. Enter the nickname in this installed app, which may have separate storage from Safari.

The game caches its art, fonts, music, chess engine, puzzles and interface. Clearing website data removes local saves. Reopen the game while online if the device clears its cache.

## Deployment

The static site lives in `docs/`. Use GitHub Pages with **Deploy from a branch**, the default branch and the `/docs` folder. No external build service or package installation is needed. The site and offline worker use relative paths. Increment the cache version in `docs/sw.js` when shipping updated files.

## Development

Run `npm test` with Node.js 22 or newer to check chess rules, computer moves, puzzle solutions, simulated offline requests, audio controls and animations. To preview the site locally, run `python3 -m http.server 8000 --directory docs` and open [the local server](http://localhost:8000/). HTTPS or localhost is required for offline storage.

## Credits

The original garden soundtrack and victory fanfare were created with Sound. The game includes [chess.js](docs/vendor/chess-LICENSE.txt) 1.4.0, [Fredoka](docs/vendor/fredoka-LICENSE.txt) and [Nunito](docs/vendor/nunito-LICENSE.txt). Their license notices are bundled in the vendor folder.

