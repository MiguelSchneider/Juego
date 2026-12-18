# Bouncer

A small physics puzzle game for the phone: launch Gota, a bouncy drop of jelly, and collect all the stars.

**Play it now: <https://miguelschneider.github.io/Juego/>**

It is made for a mobile phone held upright. Open the link in your phone's browser and play with your finger. It also works with a mouse in a desktop browser.

## How to play

- The next ball waits on a glowing ring. Put your finger anywhere on the screen and pull back, away from where you want the ball to go: you do not need to touch the ball.
- While you pull, the ball stretches back from the ring, the ring fills up with the power of the shot and a dotted line shows the path the ball will follow. The further you pull, the faster the ball.
- Lift your finger to launch. To cancel a shot, bring the finger back to where it started before lifting it.
- A star is collected when a ball touches it. Collect every star to pass the level.
- You have three balls per level. The fewer you use, the better the rating: three stars with the first ball, two with the second, one with the third.
- The level is lost when the three balls have been launched, everything has stopped moving and stars remain. Use the restart button at the top to try again, or the menu button to choose another level.

There are 20 levels. Walls are bouncy, grass floors are not, the orange blocks can be pushed around, and stars fall if whatever holds them is knocked away.

## Play on your phone

1. Open <https://miguelschneider.github.io/Juego/> on the phone.
2. Optional: add it to the home screen so it opens full screen like an app.
   - iPhone (Safari): Share, then "Add to Home Screen".
   - Android (Chrome): menu, then "Add to Home screen".
3. After the first visit the game is stored on the phone and can be played without a connection. When the game is updated, the new version appears the second time you open it.

Your progress (the rating of each level) is kept in the browser of the device you play on.

## Run it locally

The game is a static web page with no build step. Serve the folder over HTTP and open it:

```
python3 -m http.server 8000
```

Then go to <http://localhost:8000/>.

## How it is built

Plain JavaScript and an HTML canvas, with [Box2dWeb](https://github.com/hecht-software/box2dweb) for the physics. All the game code is in `scripts/game.js`, including the levels, which are 16 × 10 grids of numbers:

| Code | Meaning |
|---|---|
| `-1` | where the ball is launched from |
| `0` | empty |
| `1` | wall (bouncy) |
| `2` | block (can be pushed) |
| `3` | star |
| `4` | floor (not bouncy) |

While the levels are being developed, every level can be opened from the menu (`unlockAllLevels` at the top of `scripts/game.js`). Set it to `false` to require each level to be passed before the next one can be played.

A service worker (`sw.js`) stores the files for offline play.
