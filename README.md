<h1 align="center">
  <img src="images/icons/Icon.png" width="96" alt=""><br>
  Bouncer
</h1>

<p align="center">
  A small physics puzzle game for the phone:<br>
  fling <b>Gota</b>, a bouncy drop of jelly, and grab every star.
</p>

<p align="center">
  <a href="https://miguelschneider.github.io/Juego/"><b>▶ Play it now: miguelschneider.github.io/Juego</b></a>
</p>

<p align="center">
  <img src="docs/how-to-play.png" width="450" alt="Gota is pulled back from its ring, a dotted line shows the path to a star, and it is launched along it">
</p>

It is made for a mobile phone held upright. Open the link in your phone's browser and play with your finger. It also works with a mouse in a desktop browser. There is nothing to install and it is free.

## What it looks like

| Start | Choose a level | Aim and shoot | Level passed |
|:---:|:---:|:---:|:---:|
| <img src="docs/start.png" width="190" alt="Start screen: a little film of how to play, the three instructions and the Play button"> | <img src="docs/levels.png" width="190" alt="The first page of levels: a card for the Meadow and another for Block Hills, each with a picture of the world and its ten levels with the stars won"> | <img src="docs/level.png" width="190" alt="A level with jelly blocks looking scared at the ball while a shot is being aimed"> | <img src="docs/passed.png" width="190" alt="Well done card with three stars"> |

A whole shot, from pulling back to the last star. Watch the blocks while the shot is aimed:

<p align="center">
  <img src="docs/gameplay.png" width="300" alt="A level being played: the shot is aimed while the blocks watch in fear, Gota is launched, bounces off the walls and collects the star">
</p>

- **Gota** stretches when it flies, squashes when it bounces and smiles when it gets a star.
- **The orange blocks** are made of jelly. They follow the ball with their eyes while you aim, more and more afraid the harder you pull; they scream when they fall, wobble when they are hit and cheer when you win.
- **80 levels in 8 worlds** (and a ninth that is growing), with walls that bounce, grass that does not, and stars that fall if you knock away what holds them. Each world brings a new piece: blocks, trampolines, ice, bombs, spikes and portals.
- Stars that glow and twinkle, a trail behind a fast ball, sparks, and confetti that rains when you win and piles up on the floor and the blocks like snow.
- Sound effects and music, with a button to switch them off.

## The worlds

The levels are chosen from a menu of four pages, two worlds on each. Swipe sideways to turn the page (or use the arrows). Every world has its own sky and hills, in the menu and in its levels.

| Worlds 1 and 2 | Worlds 5 and 6 | Worlds 7 and 8 |
|:---:|:---:|:---:|
| <img src="docs/levels.png" width="220" alt="Menu page with the Meadow and Block Hills"> | <img src="docs/worlds-5-6.png" width="220" alt="Menu page with Boom Canyon, whose picture shows a bomb, and Thorn Woods, with a block of spikes"> | <img src="docs/worlds-7-8.png" width="220" alt="Menu page with Portal Night, whose picture shows a portal, and Grand Tour, with a block, a bomb and a portal"> |

Some of the pieces at work:

| Ice | Bombs | Portals |
|:---:|:---:|:---:|
| <img src="docs/ice.png" width="240" alt="The ball breaks the ice that closes a box and takes the star inside"> | <img src="docs/bomb.png" width="240" alt="The ball sets off a row of bombs that blow a pile of blocks away from a star"> | <img src="docs/portal.png" width="240" alt="The ball goes into a portal, comes out of the other and collects two stars at night"> |

## How to play

- The next ball waits on a glowing ring. Put your finger anywhere on the screen and pull back, away from where you want the ball to go: you do not need to touch the ball.
- While you pull, the ball stretches back from the ring, the ring fills up with the power of the shot and a dotted line shows the path the ball will follow. The further you pull, the faster the ball.
- Lift your finger to launch. To cancel a shot, bring the finger back to where it started before lifting it.
- A star is collected when a ball touches it. Collect every star to pass the level.
- You have three balls per level. The fewer you use, the better the rating: three stars with the first ball, two with the second, one with the third.
- The level is lost when the three balls have been launched, everything has stopped moving and stars remain. Use the restart button at the top to try again, or the menu button to choose another level.

There are 80 levels in 8 worlds of 10. Each world brings one new piece and opens when you have enough stars from the worlds before it (12 for each of them), so it pays to go back and win a level with fewer balls. Before the first level of a world a short animation shows what its new piece does. A level that cannot be won with a single ball gives you a fourth one, so three stars are always within reach. The best rating of each level is the one that counts: playing it again and doing worse does not lose stars. Walls are bouncy, grass floors are not, the orange blocks can be pushed around, and stars fall if whatever holds them is knocked away.

| World | New piece |
|---|---|
| 1 Meadow | walls, grass and stars |
| 2 Block Hills | blocks |
| 3 Bouncy Valley | trampolines |
| 4 Frozen Peaks | ice |
| 5 Boom Canyon | bombs |
| 6 Thorn Woods | spikes |
| 7 Portal Night | portals |
| 8 Grand Tour | everything at once |
| 9 Stardust Lab | hand-made levels, drawn with the level editor (still growing) |

The pieces:

- **Trampoline:** a ball that lands on it is thrown high up, however gently it fell. Each trampoline works once: after its jump the springs give way and it stays down, so every jump has to be used well.
- **Ice:** it holds whatever is on it until a ball hits it; then it breaks and what it held falls.
- **Spikes:** a ball that touches them bursts and is lost.
- **Bomb:** it explodes when a ball touches it and throws away every block, star and ball near it. It breaks ice and sets off other bombs.
- **Portals:** they come in pairs. A ball that goes into one comes out of the other at the same speed and in the same direction; the dotted line shows it.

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
| `5` | trampoline |
| `6` | ice (breaks when a ball hits it) |
| `7` | spikes (burst the ball) |
| `8` | bomb (explodes when a ball touches it) |
| `9` | portal (two per level, or none) |

While the levels are being developed, every level can be opened from the menu (`unlockAllLevels` at the top of `scripts/game.js`). Set it to `false` so that worlds and levels have to be earned; meanwhile, opening the game with `?locked` at the end of the address plays with the locks on.

A service worker (`sw.js`) stores the files for offline play.

## Level editor

Open [`editor.html`](https://miguelschneider.github.io/Juego/editor.html) (or `http://localhost:8000/editor.html` when running locally) to make levels in the browser:

- **Pieces:** click one and paint on the level, or drag it there. With Move, drag what is on the level to another place; drop it outside to delete it.
- **Play it:** the level is playable at once, next to the drawing.
- **Measure difficulty:** tries 216 shots and says how many win, the measure used to put the levels of the game in order; "Watch a winning shot" replays one.
- **Suggest small changes:** for a level that cannot be won with one ball, tries taking away or moving each piece one cell and lists the changes that make it winnable with one, each with a button to apply it.
- **Code:** the level as the array that goes in `Levels`, in `scripts/game.js`. Copy it from there, or paste the array of an existing level and import it. Any level of the game can also be loaded from the list at the top.

It warns when a level breaks one of the rules (an open border, a star with nothing under it, the launch point too near an edge).
