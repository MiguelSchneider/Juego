var debug = false;

// Development: every level can be played from the menu. Set it to false to
// require the previous level to be passed before a level can be played.
var unlockAllLevels = true;

// Shortcuts Box2dWeb

var b2Vec2 = Box2D.Common.Math.b2Vec2, 
b2BodyDef = Box2D.Dynamics.b2BodyDef, 
b2Body = Box2D.Dynamics.b2Body, 
b2FixtureDef = Box2D.Dynamics.b2FixtureDef, 
b2World = Box2D.Dynamics.b2World, 
b2PolygonShape = Box2D.Collision.Shapes.b2PolygonShape, 
b2CircleShape = Box2D.Collision.Shapes.b2CircleShape, 
b2DebugDraw = Box2D.Dynamics.b2DebugDraw;

// Canvas
var canvasDebug = document.getElementById('canvasDebug');
var context = canvasDebug.getContext("2d");
var debugDraw = new b2DebugDraw();

// Physics steps per second, and the fixed time step
const FPS = 60;
const STEP = 1 / FPS;

// Pixels per Box2D unit (one tile)
const SCALE = 30;

const MAX_BALLS = 3;

// Slingshot. The finger pulls back anywhere on the screen: what counts is how
// far it travels from where it went down, not where that was. A pull of MAX_PULL
// canvas pixels or more launches at MAX_LAUNCH_SPEED; one shorter than MIN_PULL
// launches nothing, which is how a shot is cancelled.
// MAX_PULL is shorter than the distance from any launch point to the edge of
// the canvas (launch points are at least 3 tiles, 90 pixels, from every edge),
// so a player who grabs the ball itself can still pull to full power in any
// direction.
const MAX_PULL = 80;
const MIN_PULL = 10;
const MAX_LAUNCH_SPEED = 30;

// How far the ball is drawn pulled back at full stretch, in canvas pixels.
// Much less than the pull of the finger, so it fits next to a wall.
const MAX_STRETCH = 48;
// The fork of the slingshot, in canvas pixels from the launch point: its two
// tips (where the rubber bands are tied) are FORK_HALF_WIDTH to each side and
// FORK_TIP_Y above. It fits in the four empty cells around the launch point.
const FORK_HALF_WIDTH = 18;
const FORK_TIP_Y = -7;
// Half the angle of the leather pouch around the back of the ball
const POUCH_ANGLE = 0.75;

// The dotted line shows this many physics steps of the flight, or less if it
// reaches a wall or a block first
const PREVIEW_STEPS = 45;
const PREVIEW_DOT_EVERY = 3;

const GRAVITY = 20;

// How long everything must stay still before the level counts as failed
const STOPPED_STEPS_TO_FAIL = FPS / 2;

// A body that stays within this distance (in tiles) is considered still
const REST_DISTANCE = 0.1;

// A body that touches something loses speed on every step when it is slow:
// below BOUNCE_SPEED along the normal of the contact, below ROLL_SPEED in any direction
const BOUNCE_SPEED = 4;
const BOUNCE_FACTOR = 0.7;
const ROLL_SPEED = 2;
const ROLL_FACTOR = 0.985;

// Height in CSS pixels of the bar above the canvas (matches #head in index.html)
const HEAD_HEIGHT = 44;

var world = null;
var running = false;

var LEVEL = 0;
var stars = 0;
var launchedBalls = 0;
var stoppedSteps = 0;

// Launch point of the current level, in tiles
var ball={
	CenterX:null,
	CenterY:null
}

// While dragging, in canvas pixels: where the finger went down and where it is
var dragStartX = null;
var dragStartY = null;
var posXf = null;
var posYf = null;


// -1: Initial position of launching ball
// 0: white space
// 1: wall
// 2: block
// 3: stars
// 4: floor

const Levels = new Array (
		[


		
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, -1, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 3, 0, 0, 0, 0, 1], 
		 [1, 4, 4, 4, 4, 4, 4, 4, 4, 1]
		],

		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, -1, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 2, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 3, 0, 0, 0, 2, 0, 2, 1], 
		 [1, 0, 4, 0, 2, 0, 2, 0, 2, 1], 
		 [1, 0, 0, 0, 2, 0, 4, 4, 4, 1], 
		 [1, 0, 0, 0, 2, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 4, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],

		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 3, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 4, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 3, 0, 0, 0, 2, 0, 2, 1], 
		 [1, 0, 4, 0, 0, 0, 2, 0, 2, 1], 
		 [1, 0, 0, 0, 0, 0, 4, 4, 4, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, -1, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 1, 1, 4, 4, 4, 1, 1, 1, 1]
		],

		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, -1, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 2, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 0, 2, 1], 
		 [1, 0, 0, 0, 2, 0, 2, 0, 2, 1], 
		 [1, 0, 0, 0, 2, 0, 4, 4, 4, 1], 
		 [1, 0, 0, 0, 2, 0, 0, 0, 0, 1], 
		 [1, 0, 3, 0, 4, 0, 0, 0, 0, 1], 
		 [1, 0, 2, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 2, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 4, 4, 4, 4, 4, 4, 4, 4, 1]
		]
		,

		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, -1, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 2, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 3, 0, 0, 0, 0, 0, 2, 1], 
		 [1, 4, 4, 0, 0, 0, 0, 3, 2, 1], 
		 [1, 0, 0, 0, 0, 0, 4, 4, 4, 1], 
		 [1, 0, 0, 0, 2, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 4, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 3, 3, 3, 3, 3, 0, 0, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, -1, 0, 1], 
		 [1, 0, 0, 0, 2, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 4, 4, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 3, 0, 0, 0, 0, 0, 2, 1], 
		 [1, 4, 4, 0, 0, 0, 0, 3, 2, 1], 
		 [1, 0, 0, 0, 2, 0, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 2, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 1, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 3, 2, 2, 3, 3, 0, 0, 1], 
		 [1, 4, 4, 4, 4, 1, 1, 1, 1, 1]
		],
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 1, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 1, 0, 3, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 1, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 1, 4, 4, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 4, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 4, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, -1, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 3, 0, 3, 0, 3, 0, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 1, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 1, 0, 3, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 1, 0, 0, -1, 0, 1], 
		 [1, 0, 0, 0, 1, 1, 1, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 1, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 1, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 3, 0, 3, 0, 3, 0, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 3, 3, 3, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 3, 3, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 3, 3, 0, 0, 0, 0, 0, 1], 
		 [1, 2, 2, 2, 0, 0, 0, 0, 0, 1], 
		 [1, 2, 0, 2, 0, 0, 0, 0, 0, 1], 
		 [1, 2, 0, 2, 0, 0, 0, -1, 0, 1], 
		 [1, 2, 0, 2, 0, 0, 0, 0, 0, 1], 
		 [1, 4, 4, 4, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 3, 3, 3, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 2, 2, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 0, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 0, 0, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 0, 3, 0, 0, 0, 0, 1], 
		 [1, 1, 0, 0, 1, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 3, 2, 3, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 2, 2, 1], 
		 [1, 0, 0, -1, 0, 0, 2, 3, 2, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 4, 4, 4, 4, 4, 4, 4, 1, 1]
		],
		// 10: Columns
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, -1, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 3, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 1, 1], 
		 [1, 0, 0, 0, 0, 3, 0, 0, 1, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 1, 1], 
		 [1, 0, 3, 0, 0, 1, 0, 0, 1, 1], 
		 [1, 0, 1, 0, 0, 1, 0, 0, 1, 1], 
		 [1, 0, 1, 0, 0, 1, 0, 0, 1, 1], 
		 [1, 0, 1, 0, 0, 1, 0, 0, 1, 1], 
		 [1, 4, 4, 4, 4, 4, 4, 4, 4, 1]
		],
		// 11: The pit
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, -1, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 4, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 2, 0, 0, 2, 0, 0, 1], 
		 [1, 4, 4, 4, 0, 0, 4, 4, 4, 1], 
		 [1, 4, 4, 4, 0, 0, 4, 4, 4, 1], 
		 [1, 4, 4, 4, 3, 3, 4, 4, 4, 1], 
		 [1, 4, 4, 4, 4, 4, 4, 4, 4, 1]
		],
		// 12: Over the wall
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 3, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 4, 1], 
		 [1, 0, 0, -1, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 3, 3, 0, 1], 
		 [1, 4, 4, 4, 4, 4, 4, 4, 4, 1]
		],
		// 13: Stairs
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, -1, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 4, 4, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 3, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 4, 4, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 3, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 4, 4, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 3, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 4, 4, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 4, 4, 4, 4, 4, 4, 4, 4, 1]
		],
		// 14: Tower
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, -1, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 3, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 3, 2, 3, 0, 1], 
		 [1, 0, 0, 0, 0, 2, 2, 2, 0, 1], 
		 [1, 0, 0, 0, 0, 2, 2, 2, 0, 1], 
		 [1, 0, 0, 0, 0, 2, 2, 2, 0, 1], 
		 [1, 0, 0, 0, 0, 2, 2, 2, 0, 1], 
		 [1, 4, 4, 4, 4, 4, 4, 4, 4, 1]
		],
		// 15: Shelves
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, -1, 0, 0, 0, 1], 
		 [1, 3, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 4, 4, 4, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 3, 1], 
		 [1, 0, 0, 0, 0, 0, 4, 4, 4, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 4, 4, 4, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 3, 1], 
		 [1, 0, 0, 0, 0, 0, 4, 4, 4, 1], 
		 [1, 4, 4, 4, 4, 4, 4, 4, 4, 1]
		],
		// 16: Attic
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 3, 3, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 4, 4, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 0, 0, 0, 0, 0, 3, 1], 
		 [1, 4, 0, 0, 0, 0, 0, 0, 4, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, -1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 4, 4, 4, 4, 4, 4, 4, 4, 1]
		],
		// 17: Rampart
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, -1, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 0, 3, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 4, 4, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 3, 3, 1], 
		 [1, 4, 4, 4, 4, 4, 4, 4, 4, 1]
		],
		// 18: Tunnel
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, -1, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 1, 1, 1, 0, 0, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 0, 0, 0, 0, 0, 3, 1], 
		 [1, 4, 4, 0, 0, 0, 0, 4, 4, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 3, 3, 0, 0, 0, 1], 
		 [1, 4, 4, 4, 4, 4, 4, 4, 4, 1]
		],
		// 19: Finale
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, -1, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 3, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 4, 4, 4, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 4, 4, 4, 4, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 4, 0, 0, 0, 0, 2, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 3, 2, 3, 0, 1], 
		 [1, 0, 0, 0, 0, 2, 2, 2, 0, 1], 
		 [1, 3, 0, 0, 0, 2, 2, 2, 0, 1], 
		 [1, 4, 4, 4, 4, 4, 4, 4, 4, 1]
		]

);

var gameObjects = new Array (
			{
				type : "wall",
				group : "background",
				imgsrc : "images/1.png",
				shape : "PolygonShape",
				imgObj :  null,
				imgsize : 30,
				bodysize : null,
				density:10,
				friction: 0.5,
				restitution: 0.9,
				dynamic : false
			},
			{
				type : "block",
				group : "object",
				imgsrc : "images/2.png",
				shape : "PolygonShape",
				imgObj : null,				
				imgsize : 30,
				bodysize : null,
				density:10,
				friction: 0.5,
				restitution: 0.9,
				dynamic : true
			},
			{
				type : "star",
				group : "object",
				imgsrc : "images/3.png",
				shape : "PolygonShape",
				imgObj : null,
				imgsize : 30,
				bodysize : null,
				density:0,
				friction: 0.1,
				restitution: 0.1,
				dynamic : true
			},
			{
				type : "floor",
				group : "background",
				imgsrc : "images/3.1_30x30.png",
				shape : "PolygonShape",
				imgObj :  null,
				imgsize : 30,
				bodysize : null,
				density:10,
				friction: 0.5,
				restitution: 0.2,
				dynamic : false
			}
			);

//////////////////////
//////////////////////
//
// IMAGES
//
//////////////////////
//////////////////////

var ballImage = new Image();

// The static tiles are painted once per level on this canvas
var backgroundCanvas = document.createElement('canvas');
backgroundCanvas.width = canvasDebug.width;
backgroundCanvas.height = canvasDebug.height;
var backgroundContext = backgroundCanvas.getContext("2d");

function imageReady(img) {
	return img && img.complete && img.naturalWidth > 0;
}

function loadImages() {
	function loaded() {
		// A level may have been built before its images arrived
		if (world)
			createBackground();
	}

	for (var i = 0; i < gameObjects.length; i++) {
		var img = new Image();
		img.onload = loaded;
		img.src = gameObjects[i].imgsrc;
		gameObjects[i].imgObj = img;
	}
	ballImage.onload = loaded;
	ballImage.src = "images/emotion.png";
}

function createBackground() {
	var ctx = backgroundContext;
	ctx.clearRect(0, 0, backgroundCanvas.width, backgroundCanvas.height);
	ctx.fillStyle = '#aaFFaa';
	ctx.fillRect(0, 0, backgroundCanvas.width, backgroundCanvas.height);

	for (var b = world.GetBodyList(); b; b = b.GetNext()) {
		var data = b.GetUserData();
		if (data && data.group == "background" && imageReady(data.imgObj)) {
			var x = (data.bodysize[0] - data.bodysize[2]) * SCALE;
			var y = (data.bodysize[1] - data.bodysize[3]) * SCALE;
			ctx.drawImage(data.imgObj, x, y, data.imgsize, data.imgsize);
		}
	}

	// The wooden fork of the slingshot, where the ball is launched from
	if (ball.CenterX !== null)
		drawFork(ctx, ball.CenterX * SCALE, ball.CenterY * SCALE);
}

debugDraw.SetSprite(context);
debugDraw.SetDrawScale(SCALE);
debugDraw.SetFillAlpha(0.3);
debugDraw.SetLineThickness(1.0);
debugDraw.SetFlags(b2DebugDraw.e_shapeBit | b2DebugDraw.e_jointBit);


//////////////////////
//////////////////////
//
// AUDIO
//
//////////////////////
//////////////////////

var audioControl = document.getElementById("menuAudio");
var audioStar = document.getElementById("starAudio");

var musicWanted = false;

// The player can switch all the sound off with the speaker button.
// The choice is kept in localStorage["sound"] ("off" when muted).
var soundOn = true;
try {
	soundOn = localStorage.getItem("sound") != "off";
} catch (err) {}
var audioContext = null;
var starBuffer = null;
var starBufferRequested = false;

function playMusic() {
	musicWanted = true;
	if (!soundOn)
		return;
	audioControl.loop = true;
	try {
		var p = audioControl.play();
		// Browsers refuse to play until the first touch or click: we retry then
		if (p && p.catch)
			p.catch(function() {});
	} catch (err) {}
}

function stopMusic() {
	musicWanted = false;
	audioControl.pause();
}

function loadStarBuffer() {
	if (starBufferRequested)
		return;
	starBufferRequested = true;
	var url = audioStar.canPlayType('audio/mpeg') ? "audio/star.mp3" : "audio/star.ogg";
	try {
		var request = new XMLHttpRequest();
		request.open("GET", url, true);
		request.responseType = "arraybuffer";
		request.onload = function() {
			if (!request.response)
				return;
			try {
				audioContext.decodeAudioData(request.response, function(buffer) {
					starBuffer = buffer;
				}, function() {});
			} catch (err) {}
		};
		request.send();
	} catch (err) {}
}

// Sound can only start from a touch or a click, above all on iPhone.
// Every one of them is used to switch the audio on.
function unlockAudio() {
	var AudioContextClass = window.AudioContext || window.webkitAudioContext;
	if (AudioContextClass) {
		try {
			if (!audioContext)
				audioContext = new AudioContextClass();
			if (audioContext.state != "running" && audioContext.resume) {
				var p = audioContext.resume();
				if (p && p.catch)
					p.catch(function() {});
			}
			loadStarBuffer();
		} catch (err) {}
	}
	if (soundOn && musicWanted && audioControl.paused)
		playMusic();
}

function showSound() {
	var buttons = document.querySelectorAll(".soundButton");
	for (var i = 0; i < buttons.length; i++) {
		if (soundOn)
			buttons[i].classList.remove("muted");
		else
			buttons[i].classList.add("muted");
		buttons[i].setAttribute("aria-label", soundOn ? "Sound on: switch off" : "Sound off: switch on");
	}
}

// Button of index.html
function toggleSound() {
	soundOn = !soundOn;
	try {
		localStorage.setItem("sound", soundOn ? "on" : "off");
	} catch (err) {}
	showSound();
	if (!soundOn)
		audioControl.pause();
	else if (musicWanted)
		playMusic();
}

showSound();

document.addEventListener('touchend', unlockAudio, true);
document.addEventListener('mousedown', unlockAudio, true);
document.addEventListener('click', unlockAudio, true);

function playStarSound() {
	if (!soundOn)
		return;
	if (audioContext && starBuffer && audioContext.state == "running") {
		try {
			var source = audioContext.createBufferSource();
			source.buffer = starBuffer;
			source.connect(audioContext.destination);
			source.start(0);
			return;
		} catch (err) {}
	}
	try {
		audioStar.currentTime = 0;
		var p = audioStar.play();
		if (p && p.catch)
			p.catch(function() {});
	} catch (err) {}
}

document.addEventListener('visibilitychange', function() {
	if (document.hidden) {
		audioControl.pause();
	} else if (musicWanted) {
		playMusic();
	}
});


//////////////////////
//////////////////////
//
// PROGRESS
//
//////////////////////
//////////////////////

// localStorage[level] holds the best result of a level: 1 to 3 stars

function getScore(level) {
	try {
		var value = parseInt(localStorage.getItem(String(level)), 10);
		if (isNaN(value))
			return 0;
		return Math.max(0, Math.min(MAX_BALLS, value));
	} catch (err) {
		return 0;
	}
}

function setScore(level, value) {
	try {
		localStorage.setItem(String(level), String(value));
	} catch (err) {}
}

function isUnlocked(level) {
	return unlockAllLevels || level == 0 || getScore(level) > 0 || getScore(level - 1) > 0;
}


//////////////////////
//////////////////////
//
// PANELS AND MENU
//
//////////////////////
//////////////////////

function hidePanels() {
	document.getElementById("main").style.display = 'none';
	document.getElementById("menuPanel").style.visibility = 'hidden';
	document.getElementById("passedLevel").style.visibility = 'hidden';
	document.getElementById("passedLevel_info").classList.remove('info_move');
	document.getElementById("failedLevel").style.display = 'none';
	document.getElementById("final").style.display = 'none';
}

function initMenu() {
	stopLoop();
	cancelDrag();

	var initMenuDiv = document.getElementById("menu");
	while (initMenuDiv.firstChild) {
		initMenuDiv.removeChild(initMenuDiv.firstChild);
	}

	var ul = null;
	for (var i = 0; i < Levels.length; i++) {
		if ((i % 3) == 0) {
			ul = document.createElement('ul');
			ul.classList.add('mini_level');
			initMenuDiv.appendChild(ul);
		}
		var li = document.createElement('li');
		var p = document.createElement('p');
		p.textContent = i;
		li.appendChild(p);

		if (isUnlocked(i)) {
			(function (i) {
				li.addEventListener('click', function(event) {
					event.preventDefault();
					runLevel(i);
				}, false);
			}(i));

			var score = getScore(i);
			for (var j = 0; j < score; j++) {
				var img = document.createElement('img');
				img.src = "images/star_result_small.png";
				li.appendChild(img);
			}
			li.classList.add('unlocked');
		}
		ul.appendChild(li);
	}

	document.getElementById("menuPanel").style.visibility = '';
	playMusic();
}

// Buttons of index.html

function startGame() {
	document.getElementById("main").style.display = 'none';
}

function restartLevel() {
	runLevel(LEVEL);
}

function nextLevel() {
	if (LEVEL + 1 < Levels.length) {
		runLevel(LEVEL + 1);
	} else {
		hidePanels();
		document.getElementById("final").style.display = '';
	}
}

function playAgain() {
	runLevel(0);
}


//////////////////////
//////////////////////
//
// CREATE LEVEL
//
//////////////////////
//////////////////////

function createLevel(level) {

	function clone(obj) {
	    if (null == obj || "object" != typeof obj) return obj;
	    var copy = {};
	    for (var attr in obj) {
	        if (obj.hasOwnProperty(attr)) copy[attr] = obj[attr];
	    }
	    return copy;
	}

	// A new world for every level: nothing of the previous one is left behind
	world = new b2World(new b2Vec2(0, GRAVITY), true);
	if (debug)
		world.SetDebugDraw(debugDraw);

	for(var i = 0; i < level.length; i++) {
		for(var j = 0; j < level[i].length; j++) {
			if (level[i][j] == -1) {
				ball.CenterX = j;
				ball.CenterY = i;
			}
			if (level[i][j] > 0) {
				var gameObject = gameObjects[level[i][j]-1];

				var wallDef = new b2BodyDef;
				if (gameObject.dynamic)
					wallDef.type = b2Body.b2_dynamicBody;
				else
					wallDef.type = b2Body.b2_staticBody;
				wallDef.position.Set(j+.5, i+.5);

				var fixture = new b2FixtureDef;
				fixture.shape = new b2PolygonShape;
				fixture.shape.SetAsBox(.5, .5);
				fixture.density = gameObject.density;
				fixture.friction = gameObject.friction;
				fixture.restitution = gameObject.restitution;

				var NewData = clone(gameObject);
				NewData.bodysize = new Array(j+.5, i+.5, .5, .5);
				wallDef.userData = NewData;

				var wall = world.CreateBody(wallDef);
				wall.CreateFixture(fixture);
			}
		}
	}
}

function runLevel(Next_Level) {
	stopLoop();
	cancelDrag();
	hidePanels();
	stopMusic();

	LEVEL = Next_Level;
	launchedBalls = 0;
	stoppedSteps = 0;
	document.getElementById("level").innerHTML = "Level: " + LEVEL;

	createLevel(Levels[LEVEL]);
	createBackground();
	showBalls();

	stars = countStars();
	startLoop();
	return true;
}

function countStars() {
	var count = 0;
	for (var b = world.GetBodyList(); b; b = b.GetNext()) {
		var data = b.GetUserData();
		if (data && data.type == "star")
			count++;
	}
	return count;
}

// The balls that are left to launch
function showBalls() {
	var ballDiv = document.getElementById("balls");
	ballDiv.innerHTML = "";
	for (var i = 0; i < MAX_BALLS - launchedBalls; i++) {
		var im = new Image;
		im.src = "images/emotion.png";
		ballDiv.appendChild(im);
	}
}


//////////////////////
//////////////////////
//
// LOOP
//
//////////////////////
//////////////////////

var frameRequest = null;
var lastFrameTime = null;
var pendingTime = 0;

var requestFrame = window.requestAnimationFrame || window.webkitRequestAnimationFrame ||
	function(callback) { return setTimeout(function() { callback(Date.now()); }, 1000 / FPS); };
var cancelFrame = window.cancelAnimationFrame || window.webkitCancelAnimationFrame || clearTimeout;

function startLoop() {
	stopLoop();
	running = true;
	lastFrameTime = null;
	pendingTime = 0;
	frameRequest = requestFrame.call(window, loop);
}

function stopLoop() {
	running = false;
	if (frameRequest !== null)
		cancelFrame.call(window, frameRequest);
	frameRequest = null;
}

// The screen sets the pace of the drawing, but the physics always advance
// in steps of 1/FPS, so the game runs at the same speed on every device.
function loop(time) {
	frameRequest = requestFrame.call(window, loop);

	if (lastFrameTime === null)
		lastFrameTime = time;
	var elapsed = (time - lastFrameTime) / 1000;
	lastFrameTime = time;

	// Coming back from the background, or a very slow frame
	if (elapsed < 0) elapsed = 0;
	if (elapsed > 0.1) elapsed = 0.1;
	// A 60Hz screen: exactly one step per frame
	if (Math.abs(elapsed - STEP) < 0.003) elapsed = STEP;

	pendingTime += elapsed;
	while (running && pendingTime >= STEP - 0.0001) {
		pendingTime -= STEP;
		step();
	}
	if (running)
		draw();
}

function step() {
	world.Step(STEP, 10, 10);
	world.ClearForces();

	var collected = [];
	var allStopped = true;
	stars = 0;

	for (var b = world.GetBodyList(); b; b = b.GetNext()) {
		var data = b.GetUserData();
		if (!data)
			continue;

		if (data.type == "star" && !data.collected)
			stars++;

		if (data.type == "ball") {
			for (var edge = b.GetContactList(); edge; edge = edge.next) {
				var otherData = edge.other.GetUserData();
				if (otherData && otherData.type == "star" && !otherData.collected && edge.contact.IsTouching()) {
					otherData.collected = true;
					collected.push(edge.other);
				}
			}
		}

		// A body is moving when it gets away from the place where it was last seen.
		// Its speed is no use here: a ball lying on a wall never stops trembling.
		if (b.GetType() != b2Body.b2_staticBody) {
			slowDown(b);

			var position = b.GetPosition();
			var dx = position.x - data.restX;
			var dy = position.y - data.restY;
			if (data.restX === undefined || dx * dx + dy * dy > REST_DISTANCE * REST_DISTANCE) {
				data.restX = position.x;
				data.restY = position.y;
				allStopped = false;
			}
		}
	}

	// The stars are removed once the list of bodies has been read
	for (var i = 0; i < collected.length; i++) {
		world.DestroyBody(collected[i]);
	}
	if (collected.length > 0) {
		stars = countStars();
		playStarSound();
	}

	stoppedSteps = allStopped ? stoppedSteps + 1 : 0;

	if (stars == 0) {
		levelPassed();
	} else if (launchedBalls >= MAX_BALLS && stoppedSteps >= STOPPED_STEPS_TO_FAIL) {
		levelFailed();
	}
}

// Two things Box2D does not do by itself, and without them a level may never end:
// - a ball, a star or a block that lands on a bouncy wall keeps hopping a few
//   pixels for ever, so slow bounces lose part of their speed along the normal
//   of the contact;
// - there is no rolling resistance, so a slow ball that rolls loses speed too.
// Anything that moves fast is not touched.
var worldManifold = new Box2D.Collision.b2WorldManifold();

function slowDown(body) {
	if (!body.IsAwake())
		return;
	var velocity = body.GetLinearVelocity();
	var speed2 = velocity.LengthSquared();
	if (speed2 > BOUNCE_SPEED * BOUNCE_SPEED || speed2 < 0.0001)
		return;

	var vx = velocity.x;
	var vy = velocity.y;
	var touching = false;
	for (var edge = body.GetContactList(); edge; edge = edge.next) {
		if (!edge.contact.IsTouching())
			continue;
		touching = true;
		edge.contact.GetWorldManifold(worldManifold);
		var normal = worldManifold.m_normal;
		var along = vx * normal.x + vy * normal.y;
		vx -= normal.x * along * (1 - BOUNCE_FACTOR);
		vy -= normal.y * along * (1 - BOUNCE_FACTOR);
	}
	if (!touching)
		return;

	if (speed2 < ROLL_SPEED * ROLL_SPEED) {
		vx *= ROLL_FACTOR;
		vy *= ROLL_FACTOR;
		body.SetAngularVelocity(body.GetAngularVelocity() * ROLL_FACTOR);
	}
	body.SetLinearVelocity(new b2Vec2(vx, vy));
}

function draw() {
	context.clearRect(0, 0, canvasDebug.width, canvasDebug.height);
	if (debug)
		world.DrawDebugData();
	else
		context.drawImage(backgroundCanvas, 0, 0);

	drawSling();

	if (debug)
		return;

	for (var b = world.GetBodyList(); b; b = b.GetNext()) {
		var data = b.GetUserData();
		if (!data)
			continue;
		var img = null;
		if (data.type == "ball")
			img = ballImage;
		else if (data.group == "object")
			img = data.imgObj;
		if (!imageReady(img))
			continue;

		var position = b.GetPosition();
		context.save();
		context.translate(position.x * SCALE, position.y * SCALE);
		context.rotate(b.GetAngle());
		context.drawImage(img, -15, -15, 30, 30);
		context.restore();
	}
}

// A line drawn twice, dark and wide and then lighter and narrower, so it has an edge
function strokeTwice(ctx, width, dark, light) {
	ctx.lineWidth = width;
	ctx.strokeStyle = dark;
	ctx.stroke();
	ctx.lineWidth = Math.max(width - 2.2, 0.8);
	ctx.strokeStyle = light;
	ctx.stroke();
}

// The fork: a U that holds the ball, on a short handle. Painted once per level
// on the background.
function drawFork(ctx, cx, cy) {
	var w = FORK_HALF_WIDTH;
	ctx.save();
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';

	ctx.beginPath();
	ctx.moveTo(cx - w, cy + FORK_TIP_Y);
	ctx.lineTo(cx - w, cy + 4);
	ctx.quadraticCurveTo(cx - w, cy + 19, cx, cy + 19);
	ctx.quadraticCurveTo(cx + w, cy + 19, cx + w, cy + 4);
	ctx.lineTo(cx + w, cy + FORK_TIP_Y);
	ctx.moveTo(cx, cy + 19);
	ctx.lineTo(cx, cy + 27);
	strokeTwice(ctx, 6.5, "#5B3413", "#B97A3C");

	// A streak of light along the left side of the wood
	ctx.beginPath();
	ctx.moveTo(cx - w - 0.8, cy + FORK_TIP_Y + 2);
	ctx.lineTo(cx - w - 0.8, cy + 5);
	ctx.moveTo(cx - 0.8, cy + 21);
	ctx.lineTo(cx - 0.8, cy + 26);
	ctx.lineWidth = 1.2;
	ctx.strokeStyle = "rgba(255, 226, 170, 0.75)";
	ctx.stroke();

	// The bindings of the rubber bands on both tips
	ctx.beginPath();
	ctx.moveTo(cx - w, cy + FORK_TIP_Y);
	ctx.lineTo(cx - w, cy + FORK_TIP_Y + 3);
	ctx.moveTo(cx + w, cy + FORK_TIP_Y);
	ctx.lineTo(cx + w, cy + FORK_TIP_Y + 3);
	ctx.lineWidth = 7.5;
	ctx.strokeStyle = "#3A1E0C";
	ctx.stroke();
	ctx.restore();
}

function drawRubber(x1, y1, x2, y2, width) {
	context.beginPath();
	context.moveTo(x1, y1);
	context.lineTo(x2, y2);
	strokeTwice(context, width, "#2E1606", "#8A4A24");
}

// The slingshot at rest: the slack rubber band and, if there is a ball left
// to launch, that ball sitting in the fork
function drawSlingAtRest() {
	var cx = ball.CenterX * SCALE;
	var cy = ball.CenterY * SCALE;
	var loaded = launchedBalls < MAX_BALLS;

	context.save();
	context.lineCap = 'round';
	context.beginPath();
	context.moveTo(cx - FORK_HALF_WIDTH, cy + FORK_TIP_Y + 1);
	// It hangs when it is empty, and goes round the back of the ball when it is not
	context.quadraticCurveTo(cx, cy + (loaded ? -4 : 9), cx + FORK_HALF_WIDTH, cy + FORK_TIP_Y + 1);
	strokeTwice(context, 4, "#2E1606", "#8A4A24");
	context.restore();

	if (loaded && !debug && imageReady(ballImage))
		context.drawImage(ballImage, cx - 15, cy - 15, 30, 30);
}

// The stretched slingshot and the dotted line of the flight, while dragging
function drawSling() {
	var shot = launchVelocity();
	if (!shot) {
		drawSlingAtRest();
		return;
	}

	var cx = ball.CenterX * SCALE;
	var cy = ball.CenterY * SCALE;
	var speed = Math.sqrt(shot.x * shot.x + shot.y * shot.y);
	// Unit vector of the launch
	var ux = shot.x / speed;
	var uy = shot.y / speed;

	// The ball goes back, away from where it will fly
	var stretch = shot.power * MAX_STRETCH;
	var bx = cx - ux * stretch;
	var by = cy - uy * stretch;

	// Dotted line: the same arithmetic as Box2D (speed first, then position)
	var x = ball.CenterX;
	var y = ball.CenterY;
	var vx = shot.x;
	var vy = shot.y;
	var obstacles = solidBodies();
	context.save();
	for (var i = 1; i <= PREVIEW_STEPS; i++) {
		vy += GRAVITY * STEP;
		x += vx * STEP;
		y += vy * STEP;
		if (hitsSolid(obstacles, x, y))
			break;
		if (i % PREVIEW_DOT_EVERY == 0) {
			var fade = i / PREVIEW_STEPS;
			var radius = 4 - 2.2 * fade;
			// A soft shadow under each dot, so they read on any background
			context.fillStyle = "rgba(40, 70, 40, " + (0.35 - 0.2 * fade) + ")";
			context.beginPath();
			context.arc(x * SCALE + 1, y * SCALE + 1.5, radius, 0, Math.PI * 2);
			context.fill();
			context.fillStyle = "rgba(255, 255, 255, " + (1 - 0.45 * fade) + ")";
			context.beginPath();
			context.arc(x * SCALE, y * SCALE, radius, 0, Math.PI * 2);
			context.fill();
		}
	}
	context.restore();

	// The pouch goes round the back of the ball; a rubber band runs from each
	// end of it to a tip of the fork. They get thinner as they stretch.
	var back = Math.atan2(-uy, -ux);
	var e1x = bx + Math.cos(back + POUCH_ANGLE) * 15;
	var e1y = by + Math.sin(back + POUCH_ANGLE) * 15;
	var e2x = bx + Math.cos(back - POUCH_ANGLE) * 15;
	var e2y = by + Math.sin(back - POUCH_ANGLE) * 15;
	var leftX = cx - FORK_HALF_WIDTH;
	var rightX = cx + FORK_HALF_WIDTH;
	var tipY = cy + FORK_TIP_Y + 1;
	// Each end goes to the tip that keeps the bands from crossing
	var straight = Math.abs(e1x - leftX) + Math.abs(e2x - rightX);
	var crossed = Math.abs(e2x - leftX) + Math.abs(e1x - rightX);
	if (crossed < straight) {
		var t = e1x; e1x = e2x; e2x = t;
		t = e1y; e1y = e2y; e2y = t;
	}
	var width = 4.6 - 1.6 * shot.power;

	context.save();
	context.lineCap = 'round';
	drawRubber(leftX, tipY, e1x, e1y, width);
	drawRubber(rightX, tipY, e2x, e2y, width);

	if (!debug && imageReady(ballImage))
		context.drawImage(ballImage, bx - 15, by - 15, 30, 30);

	// Leather pouch
	context.beginPath();
	context.arc(bx, by, 15.5, back - POUCH_ANGLE, back + POUCH_ANGLE);
	strokeTwice(context, 6, "#3A1E0C", "#7A4A22");
	context.restore();
}

// Centres (in tiles) of everything a ball bounces on: walls, floors and blocks
function solidBodies() {
	var list = [];
	for (var b = world.GetBodyList(); b; b = b.GetNext()) {
		var data = b.GetUserData();
		if (data && (data.type == "wall" || data.type == "floor" || data.type == "block"))
			list.push(b.GetPosition());
	}
	return list;
}

// Does a ball centred at (x, y) touch one of them, or leave the level?
function hitsSolid(list, x, y) {
	if (x < 0 || y < 0 || x > canvasDebug.width / SCALE || y > canvasDebug.height / SCALE)
		return true;
	for (var i = 0; i < list.length; i++) {
		var dx = Math.max(Math.abs(x - list[i].x) - 0.5, 0);
		var dy = Math.max(Math.abs(y - list[i].y) - 0.5, 0);
		if (dx * dx + dy * dy < 0.25)
			return true;
	}
	return false;
}

function levelPassed() {
	stopLoop();
	cancelDrag();
	draw();

	// 3 stars with the first ball, 1 with the last one. The best result is kept.
	var score = Math.max(1, Math.min(MAX_BALLS, MAX_BALLS - launchedBalls + 1));
	if (score > getScore(LEVEL))
		setScore(LEVEL, score);

	document.getElementById("passedLevel").style.visibility = '';
	document.getElementById("passedLevel_info").classList.add('info_move');
}

function levelFailed() {
	stopLoop();
	cancelDrag();
	draw();
	document.getElementById("failedLevel").style.display = '';
}


//////////////////////
//////////////////////
//
// TOUCH AND MOUSE EVENTS
//
//////////////////////
//////////////////////

// Nothing is launched until the finger (or the mouse with its button down) moves
var dragActive = false;
var dragStarted = false;
var dragTouchId = null;

function canLaunch() {
	return running && launchedBalls < MAX_BALLS;
}

// From a position of the page to the pixels of the canvas, whatever its size on screen
function canvasPoint(clientX, clientY) {
	var rect = canvasDebug.getBoundingClientRect();
	if (!rect.width || !rect.height)
		return null;
	return {
		x : (clientX - rect.left) * canvasDebug.width / rect.width,
		y : (clientY - rect.top) * canvasDebug.height / rect.height
	};
}

// Where the drag starts
function setDragStart(clientX, clientY) {
	var point = canvasPoint(clientX, clientY);
	dragStartX = point ? point.x : null;
	dragStartY = point ? point.y : null;
}

// Where the finger is now
function setAim(clientX, clientY) {
	var point = canvasPoint(clientX, clientY);
	if (!point)
		return;
	posXf = point.x;
	posYf = point.y;
}

// The shot the current drag would give: velocity in tiles per second and
// power from 0 to 1. Null when there is no drag or it is too short.
// The ball flies opposite to the pull, as with a slingshot.
function launchVelocity() {
	if (dragStartX === null || posXf === null)
		return null;
	var dx = dragStartX - posXf;
	var dy = dragStartY - posYf;
	var pull = Math.sqrt(dx * dx + dy * dy);
	if (pull < MIN_PULL)
		return null;
	var power = Math.min(pull, MAX_PULL) / MAX_PULL;
	return {
		x : dx / pull * power * MAX_LAUNCH_SPEED,
		y : dy / pull * power * MAX_LAUNCH_SPEED,
		power : power
	};
}

function cancelDrag() {
	dragActive = false;
	dragStarted = false;
	dragTouchId = null;
	dragStartX = null;
	dragStartY = null;
	posXf = null;
	posYf = null;
	window.removeEventListener('mousemove', mouseMove, false);
	window.removeEventListener('mouseup', mouseUp, false);
}

// vx, vy: velocity in tiles per second
function launchBall(vx, vy) {
	var ballDef = new b2BodyDef;
	ballDef.type = b2Body.b2_dynamicBody;
	ballDef.position.Set(ball.CenterX, ball.CenterY);
	// Fast balls must not go through the blocks
	ballDef.bullet = true;
	ballDef.userData = {
		imgsrc : 'images/emotion.png',
		type : "ball"
	};

	var fixture = new b2FixtureDef;
	fixture.density = 10;
	fixture.friction = 0.5;
	fixture.restitution = 0.3;
	fixture.shape = new b2CircleShape(15 / SCALE);

	var newBall = world.CreateBody(ballDef);
	newBall.CreateFixture(fixture);
	newBall.SetLinearVelocity(new b2Vec2(vx, vy));

	launchedBalls++;
	stoppedSteps = 0;
	showBalls();
}

function endDrag() {
	var shot = dragActive && dragStarted && canLaunch() ? launchVelocity() : null;
	if (shot)
		launchBall(shot.x, shot.y);
	cancelDrag();
}

function findTouch(touches) {
	for (var i = 0; i < touches.length; i++) {
		if (touches[i].identifier === dragTouchId)
			return touches[i];
	}
	return null;
}

function touchStart(e) {
	e.preventDefault();
	if (dragActive || !canLaunch())
		return;
	dragActive = true;
	dragStarted = false;
	dragTouchId = e.changedTouches[0].identifier;
	setDragStart(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
}

function touchMove(e) {
	e.preventDefault();
	var touch = dragActive ? findTouch(e.changedTouches) : null;
	if (!touch)
		return;
	dragStarted = true;
	setAim(touch.clientX, touch.clientY);
}

function touchEnd(e) {
	e.preventDefault();
	var touch = dragActive ? findTouch(e.changedTouches) : null;
	if (!touch)
		return;
	if (dragStarted)
		setAim(touch.clientX, touch.clientY);
	endDrag();
}

function touchCancel(e) {
	if (dragActive && findTouch(e.changedTouches))
		cancelDrag();
}

function mouseDown(e) {
	e.preventDefault();
	if (e.button !== 0 || dragActive || !canLaunch())
		return;
	dragActive = true;
	dragStarted = false;
	setDragStart(e.clientX, e.clientY);
	// The drag goes on, and can end, outside the canvas
	window.addEventListener('mousemove', mouseMove, false);
	window.addEventListener('mouseup', mouseUp, false);
}

function mouseMove(e) {
	if (!dragActive || dragTouchId !== null)
		return;
	e.preventDefault();
	dragStarted = true;
	setAim(e.clientX, e.clientY);
}

function mouseUp(e) {
	if (!dragActive || dragTouchId !== null)
		return;
	e.preventDefault();
	if (dragStarted)
		setAim(e.clientX, e.clientY);
	endDrag();
}

var activeListener = { passive: false };

canvasDebug.addEventListener('touchstart', touchStart, activeListener);
canvasDebug.addEventListener('touchmove', touchMove, activeListener);
canvasDebug.addEventListener('touchend', touchEnd, activeListener);
canvasDebug.addEventListener('touchcancel', touchCancel, activeListener);

canvasDebug.addEventListener('mousedown', mouseDown, false);

// No pinch zoom, no scrolling of the page and no long-press menu on iPhone
document.addEventListener('gesturestart', function(e) { e.preventDefault(); }, activeListener);
document.addEventListener('touchmove', function(e) {
	if (!e.target.closest || !e.target.closest('#menu'))
		e.preventDefault();
}, activeListener);
document.addEventListener('contextmenu', function(e) { e.preventDefault(); }, false);
window.addEventListener('blur', cancelDrag, false);


//////////////////////
//////////////////////
//
// LAYOUT
//
//////////////////////
//////////////////////

// The game keeps its proportions and takes as much of the screen as it can
function fitStage() {
	var stage = document.getElementById("stage");
	var viewWidth = window.innerWidth;
	var viewHeight = window.innerHeight;
	var scale = Math.min(viewWidth / canvasDebug.width, (viewHeight - HEAD_HEIGHT) / canvasDebug.height);
	if (!(scale > 0))
		return;
	var width = Math.floor(canvasDebug.width * scale);
	var height = Math.floor(canvasDebug.height * scale);

	stage.style.width = width + "px";
	stage.style.height = (height + HEAD_HEIGHT) + "px";
	stage.style.left = Math.round((viewWidth - width) / 2) + "px";
	stage.style.top = Math.round((viewHeight - height - HEAD_HEIGHT) / 2) + "px";
}

window.addEventListener('resize', fitStage, false);
window.addEventListener('orientationchange', function() {
	fitStage();
	// iPhone reports the new size a moment after it rotates
	setTimeout(fitStage, 300);
}, false);


//////////////////////
//////////////////////
//
// START
//
//////////////////////
//////////////////////

fitStage();
loadImages();


//////////////////////
//////////////////////
//
// OFFLINE
//
//////////////////////
//////////////////////

// sw.js keeps a copy of the game on the device so it can be played without
// connection. Browsers only allow it over https. It is left out on localhost,
// where it would get in the way of seeing changes (add "?sw" to the address
// to try it there).
var isLocal = location.hostname == 'localhost' || location.hostname == '127.0.0.1';
if ('serviceWorker' in navigator && (!isLocal || /[?&]sw\b/.test(location.search))) {
	window.addEventListener('load', function() {
		navigator.serviceWorker.register('sw.js').catch(function() {});
	});
}
