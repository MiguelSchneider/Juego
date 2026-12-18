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

// The game is drawn in a space of WIDTH x HEIGHT units (30 per tile) whatever
// the size of the canvas on screen. The canvases have "resolution" pixels per
// unit, set by fitStage() from the size on screen, so the drawing is sharp.
const WIDTH = 300;
const HEIGHT = 480;
const MAX_RESOLUTION = 3;
var resolution = 1;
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
// Radius in canvas pixels of the ring round the launch point
const PAD_RADIUS = 19;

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
		],
		// ---- Second world: trampolines (5), ice (6) and spikes (7) ----
		// 20: Boing
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 3, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 4, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 4, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 4, 4, 4, 4, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, -1, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 5, 5, 0, 0, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		// 21: Over the wall
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 0, 0, 0, 0, 0, 3, 1], 
		 [1, 4, 0, 0, 0, 0, 0, 0, 4, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, -1, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 5, 0, 0, 0, 1, 0, 0, 5, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		// 22: Thin ice
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, -1, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 3, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 6, 0, 0, 0, 0, 3, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 6, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 3, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 6, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		// 23: Icebox
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 1, 1, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 1, 3, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 1, 6, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, -1, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		// 24: Ouch
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, -1, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 3, 0, 0, 0, 0, 3, 0, 1], 
		 [1, 0, 4, 0, 0, 0, 0, 4, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 3, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 4, 4, 4, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 7, 7, 7, 7, 7, 7, 7, 7, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		// 25: Hot floor
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 3, 0, 0, 0, 0, 3, 0, 1], 
		 [1, 0, 4, 0, 0, 0, 0, 4, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, -1, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 7, 7, 7, 5, 5, 7, 7, 7, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		// 26: Guarded
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, -1, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 7, 3, 7, 0, 0, 0, 0, 1], 
		 [1, 0, 4, 4, 4, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 7, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 3, 7, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 4, 4, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 3, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 4, 0, 0, 5, 5, 0, 0, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		// 27: Bridge
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, -1, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 2, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 2, 3, 1], 
		 [1, 0, 0, 0, 0, 0, 6, 6, 6, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 5, 5, 0, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		// 28: Pinball
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 3, 0, 0, 0, 0, 3, 0, 1], 
		 [1, 0, 6, 0, 0, 0, 0, 6, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 3, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 6, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, -1, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 5, 5, 7, 7, 7, 7, 5, 5, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		// 29: Grand finale
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 1, 1, 1, 0, 0, 1], 
		 [1, 0, 0, 0, 1, 3, 1, 0, 0, 1], 
		 [1, 0, 0, 0, 1, 6, 1, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, -1, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 3, 2, 0, 7, 1], 
		 [1, 0, 0, 0, 4, 4, 4, 0, 7, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 3, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 4, 7, 7, 5, 5, 7, 7, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],

		// ---- Bombs (8) and portals (9) ----
		// 30: Kaboom
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, -1, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 3, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 4, 4, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 8, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 2, 2, 2, 0, 0, 0, 0, 1], 
		 [1, 0, 2, 3, 2, 0, 0, 0, 0, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		// 31: Demolition
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, -1, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 3, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 6, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 8, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 4, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 8, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 2, 2, 2, 1], 
		 [1, 0, 0, 3, 0, 0, 2, 3, 2, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		// 32: Shortcut
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 9, 0, 1], 
		 [1, 3, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 4, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, -1, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 3, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 4, 0, 1], 
		 [1, 0, 9, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		],
		// 33: Locked room
		[
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 9, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 1, 0, 0, 3, 1], 
		 [1, 0, 0, 0, 0, 1, 1, 1, 1, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, -1, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 3, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 4, 0, 0, 0, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 0, 0, 0, 0, 9, 1], 
		 [1, 0, 0, 0, 0, 3, 0, 0, 0, 1], 
		 [1, 0, 0, 0, 4, 4, 4, 0, 0, 1], 
		 [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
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
			},
			// The three below do not move but are not part of the painted
			// background when they change (the trampoline moves, the ice breaks).
			// What they do to a ball is in touchSpecials().
			{
				type : "trampoline",
				group : "object",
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
				type : "ice",
				group : "object",
				imgsrc : "images/1.png",
				shape : "PolygonShape",
				imgObj :  null,
				imgsize : 30,
				bodysize : null,
				density:10,
				friction: 0.1,
				restitution: 0.4,
				dynamic : false
			},
			{
				type : "spikes",
				group : "background",
				imgsrc : "images/1.png",
				shape : "PolygonShape",
				imgObj :  null,
				imgsize : 30,
				bodysize : null,
				density:10,
				friction: 0.5,
				restitution: 0.2,
				dynamic : false
			},
			// A block that blows up when a ball touches it: see explode()
			{
				type : "bomb",
				group : "object",
				imgsrc : "images/1.png",
				shape : "PolygonShape",
				imgObj :  null,
				imgsize : 30,
				bodysize : null,
				density:10,
				friction: 0.5,
				restitution: 0.3,
				dynamic : true
			}
			);

// Code of a portal in the level data. It is not in gameObjects: a portal is
// not a Box2D body, only a place (see usePortals()).
const PORTAL = 9;

//////////////////////
//////////////////////
//
// IMAGES
//
//////////////////////
//////////////////////


// The static tiles are painted once per level on this canvas
var backgroundCanvas = document.createElement('canvas');
var backgroundContext = backgroundCanvas.getContext("2d");
var tilesCanvas = document.createElement('canvas');
var tilesContext = tilesCanvas.getContext("2d");

function setResolution(value) {
	resolution = value;
	var canvases = [canvasDebug, backgroundCanvas, tilesCanvas];
	for (var i = 0; i < canvases.length; i++) {
		canvases[i].width = Math.round(WIDTH * value);
		canvases[i].height = Math.round(HEIGHT * value);
	}
	// Resizing a canvas resets its context
	backgroundContext.setTransform(value, 0, 0, value, 0, 0);
	tilesContext.setTransform(value, 0, 0, value, 0, 0);
	if (typeof world != "undefined" && world) {
		createBackground();
		if (!running)
			draw();
	}
}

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
}

// The scenery behind a level: sky, a pale sun and two rows of hills. It is
// kept pale so the character, the stars and the dotted preview stand out.
// Hills and sun change a little from one level to the next.
function hills(ctx, base, height, phase, colour) {
	var w = WIDTH;
	ctx.fillStyle = colour;
	ctx.beginPath();
	ctx.moveTo(0, HEIGHT);
	for (var x = 0; x <= w; x += 6) {
		var y = base - height * (0.6 * Math.sin(x * 0.021 + phase) + 0.4 * Math.sin(x * 0.047 + phase * 2.3));
		ctx.lineTo(x, y);
	}
	ctx.lineTo(w, HEIGHT);
	ctx.closePath();
	ctx.fill();
}

const WORLD_2 = 20;   // index of the first level of the second world
const WORLD_3 = 30;   // index of the first level with bombs and portals

function drawScenery(ctx) {
	var w = WIDTH;
	var h = HEIGHT;

	// The levels of the second world (trampolines, ice, spikes) are at dusk
	var dusk = LEVEL >= WORLD_2;
	var sky = ctx.createLinearGradient(0, 0, 0, h);
	sky.addColorStop(0, dusk ? "#9DB2FF" : "#8ED6FF");
	sky.addColorStop(0.55, dusk ? "#D6C8FF" : "#C6EEF0");
	sky.addColorStop(1, dusk ? "#FFD9EC" : "#D2F5BC");
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h);

	// Sun: only a glow, on the left or on the right
	var sunX = LEVEL % 2 ? 78 : 222;
	var sun = ctx.createRadialGradient(sunX, 84, 0, sunX, 84, 95);
	sun.addColorStop(0, "rgba(255, 255, 235, 0.95)");
	sun.addColorStop(0.22, "rgba(255, 252, 215, 0.6)");
	sun.addColorStop(1, "rgba(255, 252, 215, 0)");
	ctx.fillStyle = sun;
	ctx.fillRect(0, 0, w, 190);

	hills(ctx, 356, 26, LEVEL * 1.7, dusk ? "#CDBBF5" : "#B4E8C4");
	hills(ctx, 398, 20, LEVEL * 2.9 + 1, dusk ? "#BBA6EE" : "#A2E2A0");
	hills(ctx, 436, 14, LEVEL * 0.9 + 4, dusk ? "#A992E4" : "#92DB88");
}

// Clouds drift slowly behind the tiles; drawn every frame
function drawCloud(ctx, x, y, size) {
	ctx.beginPath();
	ctx.ellipse(x, y, 22 * size, 9 * size, 0, 0, Math.PI * 2);
	ctx.ellipse(x - 9 * size, y - 6 * size, 10 * size, 8 * size, 0, 0, Math.PI * 2);
	ctx.ellipse(x + 6 * size, y - 9 * size, 12 * size, 10 * size, 0, 0, Math.PI * 2);
	ctx.fill();
}

function drawClouds(ctx) {
	var seconds = Date.now() / 1000;
	var span = WIDTH + 120;
	ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
	for (var i = 0; i < 4; i++) {
		var speed = 2.2 + i * 1.1;
		var x = (i * 97 + LEVEL * 53 + seconds * speed) % span - 60;
		drawCloud(ctx, x, 62 + i * 58 + (i % 2) * 14, 1.15 - i * 0.15);
	}
}

// Walls, floors and stars are drawn by code, after the old images, so they
// are sharp at any size. All three are drawn in a tile of 30 x 30 at (0, 0).
function polygon(ctx, points, colour) {
	ctx.fillStyle = colour;
	ctx.beginPath();
	for (var i = 0; i < points.length; i += 2)
		ctx.lineTo(points[i], points[i + 1]);
	ctx.closePath();
	ctx.fill();
}

function drawWallTile(ctx) {
	ctx.fillStyle = "#6E4E28";
	roundedRect(ctx, 0, 0, 30, 30, 3.5);
	ctx.fill();
	var earth = ctx.createLinearGradient(0, 0, 0, 30);
	earth.addColorStop(0, "#9A7646");
	earth.addColorStop(1, "#856238");
	ctx.fillStyle = earth;
	roundedRect(ctx, 1, 1, 28, 28, 3);
	ctx.fill();
	// A big pale stone, a dark pebble and two specks
	polygon(ctx, [12.5, 4, 27, 11, 21.5, 20, 12.5, 19], "#7C5A30");
	polygon(ctx, [11.5, 3.5, 26, 10.5, 20.5, 19.5, 11.5, 18.5], "#B08C5C");
	polygon(ctx, [5, 20.5, 8, 20, 9.5, 23.5, 8, 26.5, 5.5, 25.5, 4.5, 23], "#5E3F1C");
	polygon(ctx, [5, 5, 6.8, 5.4, 7, 9, 5.6, 8.6], "#AE8A5A");
	polygon(ctx, [23, 22.5, 25, 22.5, 26.5, 25, 24.5, 25.5], "#AE8A5A");
}

function drawFloorTile(ctx) {
	ctx.fillStyle = "#6A4826";
	roundedRect(ctx, 0, 0, 30, 30, 3.5);
	ctx.fill();
	ctx.fillStyle = "#8F6840";
	roundedRect(ctx, 1, 1, 28, 28, 3);
	ctx.fill();
	polygon(ctx, [12, 12.5, 22.5, 16, 13.5, 20.5], "#6F4A22");
	polygon(ctx, [4.5, 10, 6.5, 9.5, 5.8, 13.5, 4.2, 13], "#7A5530");
	polygon(ctx, [4.5, 23.5, 8.5, 23, 9, 25, 5, 25.8], "#A8845A");
	polygon(ctx, [23.5, 22.5, 26.5, 22, 27, 26, 22.5, 27], "#A8845A");
	polygon(ctx, [21, 5.5, 23.2, 5, 23.4, 8.6, 21.4, 9], "#A8845A");
	// Grass on top, dripping down
	ctx.save();
	roundedRect(ctx, 0, 0, 30, 30, 3.5);
	ctx.clip();
	ctx.fillStyle = "#4F9A1C";
	ctx.beginPath();
	ctx.moveTo(0, 0);
	ctx.lineTo(30, 0);
	ctx.lineTo(30, 9.5);
	ctx.quadraticCurveTo(27.5, 13.5, 25.5, 8.5);
	ctx.quadraticCurveTo(23.5, 4, 21, 7.5);
	ctx.quadraticCurveTo(19, 12.5, 16.5, 6.5);
	ctx.quadraticCurveTo(15, 3.5, 12.5, 8.5);
	ctx.quadraticCurveTo(10, 13.5, 7.5, 6.5);
	ctx.quadraticCurveTo(5.5, 3, 3.5, 7.5);
	ctx.quadraticCurveTo(1.5, 11, 0, 8.5);
	ctx.closePath();
	ctx.fill();
	ctx.translate(0, -1.4);
	ctx.fillStyle = "#74C02C";
	ctx.fill();
	ctx.restore();
}

// Spikes: a dark block bristling with metal points on its four sides
function drawSpikeTile(ctx) {
	ctx.lineJoin = 'round';
	for (var side = 0; side < 4; side++) {
		ctx.save();
		ctx.translate(15, 15);
		ctx.rotate(side * Math.PI / 2);
		for (var k = -1; k <= 1; k++) {
			var x = k * 8.6;
			ctx.beginPath();
			ctx.moveTo(x - 4.3, -8);
			ctx.lineTo(x, -15);
			ctx.lineTo(x + 4.3, -8);
			ctx.closePath();
			ctx.fillStyle = "#C3C9D6";
			ctx.fill();
			ctx.lineWidth = 0.8;
			ctx.strokeStyle = "#5A6074";
			ctx.stroke();
			// Light on one side of each point
			ctx.beginPath();
			ctx.moveTo(x - 2.6, -8.6);
			ctx.lineTo(x, -13.6);
			ctx.lineTo(x - 0.4, -8.6);
			ctx.closePath();
			ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
			ctx.fill();
		}
		ctx.restore();
	}
	var metal = ctx.createLinearGradient(0, 6, 0, 24);
	metal.addColorStop(0, "#6A7088");
	metal.addColorStop(1, "#3E4358");
	ctx.fillStyle = metal;
	roundedRect(ctx, 6.5, 6.5, 17, 17, 3);
	ctx.fill();
	ctx.lineWidth = 1;
	ctx.strokeStyle = "#2B2F40";
	ctx.stroke();
	// A red warning stud in the middle
	ctx.fillStyle = "#FF5A5F";
	ctx.beginPath();
	ctx.arc(15, 15, 3.2, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
	ctx.beginPath();
	ctx.arc(14, 14, 1.1, 0, Math.PI * 2);
	ctx.fill();
}

// Trampoline, centred on (0, 0): a base, two springs and a red pad on top.
// "press" is how far the pad is pushed down, in pixels (negative: thrown up).
function drawTrampoline(ctx, press) {
	var top = -14.5 + press;
	// Base
	ctx.fillStyle = "#4F5D80";
	roundedRect(ctx, -14, 9, 28, 6, 2.5);
	ctx.fill();
	ctx.fillStyle = "#6F7FA6";
	roundedRect(ctx, -14, 9, 28, 2.2, 1.1);
	ctx.fill();
	// Springs: zigzags between the pad and the base
	ctx.strokeStyle = "#8D97AD";
	ctx.lineWidth = 1.8;
	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';
	for (var side = -1; side <= 1; side += 2) {
		var from = top + 7;
		var coil = (9 - from) / 6;
		ctx.beginPath();
		ctx.moveTo(side * 7.5, from);
		for (var k = 1; k <= 6; k++)
			ctx.lineTo(side * 7.5 + (k % 2 ? 3.4 : -3.4) * (k < 6 ? 1 : 0), from + coil * k);
		ctx.stroke();
	}
	// Pad
	var pad = ctx.createLinearGradient(0, top, 0, top + 7);
	pad.addColorStop(0, "#FF7B6B");
	pad.addColorStop(1, "#E23D4E");
	ctx.fillStyle = pad;
	roundedRect(ctx, -14.5, top, 29, 7, 3.2);
	ctx.fill();
	ctx.lineWidth = 1;
	ctx.strokeStyle = "#A61F33";
	ctx.stroke();
	ctx.fillStyle = "#FFFFFF";
	roundedRect(ctx, -11, top + 1.4, 22, 1.7, 0.85);
	ctx.fill();
	ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
	for (var k = -1; k <= 1; k++) {
		// Little arrows pointing up
		ctx.beginPath();
		ctx.moveTo(k * 8 - 2, top + 5.8);
		ctx.lineTo(k * 8, top + 3.8);
		ctx.lineTo(k * 8 + 2, top + 5.8);
		ctx.closePath();
		ctx.fill();
	}
}

// Bomb, centred on (0, 0): a dark block with nervous eyes, a warning band
// and a fuse whose spark flickers. "lit" is true when it is about to go off.
function drawBomb(ctx, lit) {
	var now = Date.now();
	var body = ctx.createLinearGradient(0, -14, 0, 14);
	body.addColorStop(0, lit ? "#8A3B3B" : "#565B72");
	body.addColorStop(1, lit ? "#4A1C22" : "#262A38");
	roundedRect(ctx, -14.4, -14.4, 28.8, 28.8, 6);
	ctx.fillStyle = body;
	ctx.fill();
	ctx.lineWidth = 1.3;
	ctx.strokeStyle = "#15171F";
	ctx.stroke();
	// Shine
	ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
	roundedRect(ctx, -11, -12, 13, 4, 2);
	ctx.fill();
	// Warning band
	ctx.save();
	roundedRect(ctx, -13.6, 5.5, 27.2, 6, 1.5);
	ctx.clip();
	ctx.fillStyle = "#FFCB2E";
	ctx.fillRect(-14, 5.5, 28, 6);
	ctx.fillStyle = "#2B2E3A";
	for (var k = -3; k <= 3; k++) {
		ctx.beginPath();
		ctx.moveTo(k * 8 - 2, 11.5); ctx.lineTo(k * 8 + 2, 5.5); ctx.lineTo(k * 8 + 6, 5.5); ctx.lineTo(k * 8 + 2, 11.5);
		ctx.closePath();
		ctx.fill();
	}
	ctx.restore();
	// Eyes that look from side to side
	var look = 1.3 * Math.sin(now / 420);
	for (var side = -1; side <= 1; side += 2) {
		ctx.fillStyle = "#FFFFFF";
		ctx.beginPath();
		ctx.arc(side * 5.2, -2.5, lit ? 4.4 : 3.7, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = "#15171F";
		ctx.beginPath();
		ctx.arc(side * 5.2 + (lit ? 0 : look), -2.2, lit ? 1.3 : 1.8, 0, Math.PI * 2);
		ctx.fill();
	}
	// Fuse and its spark
	ctx.strokeStyle = "#C9A66B";
	ctx.lineWidth = 1.8;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(6, -14);
	ctx.quadraticCurveTo(8, -19, 12, -18);
	ctx.stroke();
	var flicker = 0.6 + 0.4 * Math.sin(now / 55);
	ctx.fillStyle = "rgba(255, 170, 50, " + (0.5 + 0.4 * flicker) + ")";
	ctx.beginPath();
	ctx.arc(12.5, -18, (lit ? 5 : 3.2) * flicker, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = "#FFF6C2";
	ctx.beginPath();
	ctx.arc(12.5, -18, 1.4, 0, Math.PI * 2);
	ctx.fill();
}

// The two portals: a dark hole with a glow and arcs of light turning round it
function drawPortals(ctx) {
	var turn = Date.now() / 1000;
	for (var i = 0; i < portals.length; i++) {
		var x = portals[i].x * SCALE;
		var y = portals[i].y * SCALE;
		var beat = 1 + 0.06 * Math.sin(turn * 3 + i * 2);
		ctx.save();
		ctx.translate(x, y);
		var glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 23);
		glow.addColorStop(0, "rgba(150, 110, 255, 0.75)");
		glow.addColorStop(1, "rgba(150, 110, 255, 0)");
		ctx.fillStyle = glow;
		ctx.beginPath();
		ctx.arc(0, 0, 23, 0, Math.PI * 2);
		ctx.fill();
		var hole = ctx.createRadialGradient(0, 0, 1, 0, 0, 12.5);
		hole.addColorStop(0, "#120A33");
		hole.addColorStop(0.75, "#3A2390");
		hole.addColorStop(1, "#7B5CFF");
		ctx.fillStyle = hole;
		ctx.beginPath();
		ctx.arc(0, 0, 12.5 * beat, 0, Math.PI * 2);
		ctx.fill();
		ctx.lineCap = 'round';
		for (var k = 0; k < 3; k++) {
			var from = turn * (2.2 + k * 0.7) * (k % 2 ? -1 : 1) + k * 2.1;
			ctx.strokeStyle = k == 1 ? "#7FE7FF" : (k ? "#FFFFFF" : "#C9B5FF");
			ctx.lineWidth = k == 2 ? 1.2 : 2;
			ctx.beginPath();
			ctx.arc(0, 0, (14.5 - k * 3.4) * beat, from, from + 2.2);
			ctx.stroke();
		}
		ctx.restore();
	}
}

// Ice, centred on (0, 0): a pale blue block you can almost see through
function drawIce(ctx) {
	var ice = ctx.createLinearGradient(-14, -14, 14, 14);
	ice.addColorStop(0, "rgba(214, 242, 255, 0.92)");
	ice.addColorStop(1, "rgba(120, 196, 245, 0.88)");
	roundedRect(ctx, -14.4, -14.4, 28.8, 28.8, 4);
	ctx.fillStyle = ice;
	ctx.fill();
	ctx.lineWidth = 1.3;
	ctx.strokeStyle = "#5AA9E0";
	ctx.stroke();
	// Reflections and a crack
	ctx.save();
	roundedRect(ctx, -13.6, -13.6, 27.2, 27.2, 3.4);
	ctx.clip();
	ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
	ctx.beginPath();
	ctx.moveTo(-14, -3); ctx.lineTo(-3, -14); ctx.lineTo(3, -14); ctx.lineTo(-14, 3);
	ctx.closePath();
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(-14, 9); ctx.lineTo(9, -14); ctx.lineTo(11.5, -14); ctx.lineTo(-14, 11.5);
	ctx.closePath();
	ctx.fill();
	ctx.restore();
	ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
	ctx.lineWidth = 1;
	ctx.lineJoin = 'round';
	ctx.beginPath();
	ctx.moveTo(4, 12); ctx.lineTo(7, 6); ctx.lineTo(5, 3); ctx.lineTo(10, -2);
	ctx.stroke();
}

// The star, centred on (0, 0): orange with a white rim, like a sticker
function drawStar(ctx) {
	ctx.beginPath();
	for (var i = 0; i < 10; i++) {
		var r = i % 2 ? 5.6 : 11.6;
		var a = -Math.PI / 2 + i * Math.PI / 5;
		ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r + 0.8);
	}
	ctx.closePath();
	ctx.lineJoin = 'round';
	ctx.strokeStyle = "rgba(120, 90, 40, 0.3)";
	ctx.lineWidth = 6;
	ctx.stroke();
	ctx.strokeStyle = "#FFFFFF";
	ctx.lineWidth = 4.6;
	ctx.stroke();
	var gold = ctx.createLinearGradient(0, -11, 0, 12);
	gold.addColorStop(0, "#FFCB1F");
	gold.addColorStop(1, "#F28A00");
	ctx.fillStyle = gold;
	ctx.strokeStyle = "#F09A00";
	ctx.lineWidth = 1.6;
	ctx.stroke();
	ctx.fill();
	// A glint
	ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
	ctx.beginPath();
	ctx.ellipse(-3.4, -2.6, 2.6, 1.3, -0.9, 0, Math.PI * 2);
	ctx.fill();
}

// Walls and floors do not move: they are painted once per level on their own canvas
function createBackground() {
	drawScenery(backgroundContext);

	var ctx = tilesContext;
	ctx.clearRect(0, 0, WIDTH, HEIGHT);
	for (var b = world.GetBodyList(); b; b = b.GetNext()) {
		var data = b.GetUserData();
		if (data && data.group == "background") {
			var x = (data.bodysize[0] - data.bodysize[2]) * SCALE;
			var y = (data.bodysize[1] - data.bodysize[3]) * SCALE;
			// A soft shadow under each tile lifts it off the scenery
			ctx.fillStyle = "rgba(30, 70, 60, 0.13)";
			ctx.fillRect(x + 2, y + 4, data.imgsize, data.imgsize);
		}
	}
	for (var b = world.GetBodyList(); b; b = b.GetNext()) {
		var data = b.GetUserData();
		if (data && data.group == "background") {
			var x = (data.bodysize[0] - data.bodysize[2]) * SCALE;
			var y = (data.bodysize[1] - data.bodysize[3]) * SCALE;
			ctx.save();
			ctx.translate(x, y);
			if (data.type == "floor")
				drawFloorTile(ctx);
			else if (data.type == "spikes")
				drawSpikeTile(ctx);
			else
				drawWallTile(ctx);
			ctx.restore();
		}
	}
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

// The other sounds are not files: they are short notes made with Web Audio.
// There are few of them on purpose, and the ones of the knocks are limited
// (see playBounce and playThud) so a pile of blocks falling is not a racket.

// One note that slides from one pitch to another and fades out.
//   type      "sine", "triangle"...
//   from, to  pitch at the start and at the end, in Hz
//   duration  seconds
//   volume    0 to 1; these sounds stay below 0.2
//   delay     seconds from now
function tone(type, from, to, duration, volume, delay) {
	if (!soundOn || !audioContext || audioContext.state != "running")
		return;
	try {
		var start = audioContext.currentTime + (delay || 0);
		var oscillator = audioContext.createOscillator();
		var gain = audioContext.createGain();
		oscillator.type = type;
		oscillator.frequency.setValueAtTime(from, start);
		oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
		gain.gain.setValueAtTime(0.0001, start);
		gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
		gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
		oscillator.connect(gain);
		gain.connect(audioContext.destination);
		oscillator.start(start);
		oscillator.stop(start + duration + 0.02);
	} catch (err) {}
}

// Pulling back: a soft click each time the power passes one of STRETCH_NOTCHES
// marks, higher the further it is pulled, like a rubber band being tightened
const STRETCH_NOTCHES = 8;
var stretchNotch = 0;

function playStretch(power) {
	var notch = Math.floor(power * STRETCH_NOTCHES + 0.001);
	if (notch > stretchNotch)
		tone("triangle", 210 + notch * 42, 240 + notch * 42, 0.06, 0.05);
	stretchNotch = notch;
}

// Letting go: a "boing" that goes up, higher and louder with the power
function playLaunch(power) {
	tone("sine", 170, 420 + 520 * power, 0.17, 0.09 + 0.09 * power);
	tone("triangle", 340, 840 + 1040 * power, 0.17, 0.03 + 0.03 * power);
}

// Counted in physics steps, so the limits do not depend on the frame rate
var soundStep = 0;
var lastBounceStep = -100;
var lastThudStep = -100;

// The character bouncing: a "bloop", softer for softer bounces.
// At most one every BOUNCE_SOUND_GAP steps.
const BOUNCE_SOUND_GAP = 6;

function playBounce(hit) {
	if (soundStep - lastBounceStep < BOUNCE_SOUND_GAP)
		return;
	lastBounceStep = soundStep;
	var strength = Math.min(1, hit / 22);
	tone("sine", 330 + 260 * strength, 170 + 90 * strength, 0.12, 0.05 + 0.12 * strength);
}

// A block knocked: a low, dull "thud". One for all the blocks every
// THUD_SOUND_GAP steps, and only for knocks that deserve it.
const THUD_SOUND_GAP = 10;
const THUD_HIT = 5;

function playThud(hit) {
	if (hit < THUD_HIT || soundStep - lastThudStep < THUD_SOUND_GAP)
		return;
	lastThudStep = soundStep;
	var strength = Math.min(1, hit / 20);
	tone("triangle", 150 + 40 * strength, 62, 0.16, 0.06 + 0.1 * strength);
}

// Trampoline: a springy "boing" that wobbles up
function playTrampoline() {
	tone("sine", 190, 620, 0.22, 0.14);
	tone("triangle", 380, 1240, 0.22, 0.05);
}

// Ice breaking: a short glassy "tink"
function playIce() {
	tone("triangle", 2300, 1500, 0.09, 0.09);
	tone("sine", 3100, 1900, 0.14, 0.06, 0.03);
	tone("triangle", 1700, 900, 0.16, 0.05, 0.06);
}

// The ball bursting on the spikes: a "pop" that drops
function playBurst() {
	tone("sine", 520, 90, 0.2, 0.17);
	tone("triangle", 900, 200, 0.08, 0.08);
}

// Bomb: a low thump with a short crack on top
function playBoom() {
	tone("sine", 170, 38, 0.38, 0.26);
	tone("triangle", 95, 30, 0.42, 0.16);
	tone("square", 320, 60, 0.09, 0.05);
}

// Portal: a quick "whoop" up and back
function playPortal() {
	tone("sine", 320, 980, 0.15, 0.09);
	tone("sine", 980, 520, 0.18, 0.06, 0.1);
}

// Level passed: four notes going up, after the sound of the last star
function playPassed() {
	var notes = [523, 659, 784, 1047];
	for (var i = 0; i < notes.length; i++)
		tone("triangle", notes[i], notes[i], i == notes.length - 1 ? 0.32 : 0.12, 0.11, 0.28 + i * 0.1);
}

// Level failed: two notes going down, the second one sagging
function playFailed() {
	tone("triangle", 330, 311, 0.22, 0.11, 0.05);
	tone("triangle", 247, 185, 0.45, 0.11, 0.3);
}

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

// The star of the menus, as an inline SVG so it is sharp at any size
var SVG_NS = "http://www.w3.org/2000/svg";
var STAR_PATH = "M12 2.2l3 6.3 6.9.9-5.1 4.8 1.3 6.8L12 17.7 5.9 21l1.3-6.8-5.1-4.8 6.9-.9z";
var LOCK_PATH = "M6 12V8a6 6 0 0 1 12 0v4h1.5A1.5 1.5 0 0 1 21 13.5V26.5A1.5 1.5 0 0 1 19.5 28h-15A1.5 1.5 0 0 1 3 26.5V13.5A1.5 1.5 0 0 1 4.5 12zm3 0h6V8a3 3 0 0 0-6 0z";

function svgIcon(path, viewBox, className) {
	var svg = document.createElementNS(SVG_NS, "svg");
	svg.setAttribute("viewBox", viewBox);
	svg.setAttribute("class", className);
	svg.setAttribute("aria-hidden", "true");
	var shape = document.createElementNS(SVG_NS, "path");
	shape.setAttribute("d", path);
	svg.appendChild(shape);
	return svg;
}

// MAX_BALLS stars, the first "score" of them lit
function fillStars(container, score) {
	while (container.firstChild)
		container.removeChild(container.firstChild);
	for (var i = 0; i < MAX_BALLS; i++)
		container.appendChild(svgIcon(STAR_PATH, "0 0 24 24", i < score ? "star on" : "star"));
}

// Pale stars that drift up behind every screen
function addSky() {
	var skies = document.querySelectorAll(".sky");
	for (var i = 0; i < skies.length; i++) {
		for (var j = 0; j < 12; j++) {
			var star = svgIcon(STAR_PATH, "0 0 24 24", "");
			var size = 14 + ((j * 37 + i * 11) % 30);
			star.style.width = size + "px";
			star.style.height = size + "px";
			star.style.left = ((j * 83 + i * 29) % 96) + "%";
			star.style.animationDuration = (11 + (j * 7) % 9) + "s";
			star.style.animationDelay = (-((j * 53 + i * 17) % 200) / 10) + "s";
			skies[i].appendChild(star);
		}
	}
}

// Levels are numbered from 1 for the player; everywhere else they are indexes from 0
function initMenu() {
	stopLoop();
	cancelDrag();

	var grid = document.getElementById("menu");
	while (grid.firstChild)
		grid.removeChild(grid.firstChild);

	var total = 0;
	for (var i = 0; i < Levels.length; i++) {
		var score = getScore(i);
		total += score;

		if (i == WORLD_2 || i == WORLD_3) {
			// A heading before the levels of the second world
			var heading = document.createElement('div');
			heading.className = "worldTitle";
			heading.textContent = i == WORLD_3 ? "New: bombs and portals" : "New: trampolines, ice and spikes";
			grid.appendChild(heading);
		}

		var tile = document.createElement('button');
		tile.type = "button";
		tile.className = "levelTile";
		tile.style.animationDelay = (i * 0.025) + "s";

		var number = document.createElement('span');
		number.className = "num";
		var stars = document.createElement('span');
		stars.className = "stars";

		if (isUnlocked(i)) {
			number.textContent = i + 1;
			fillStars(stars, score);
			if (score > 0)
				tile.classList.add('done');
			tile.setAttribute("aria-label", "Level " + (i + 1) + ", " + score + " of " + MAX_BALLS + " stars");
			(function (i) {
				tile.addEventListener('click', function(event) {
					event.preventDefault();
					runLevel(i);
				}, false);
			}(i));
		} else {
			number.appendChild(svgIcon(LOCK_PATH, "0 0 24 29", "lock"));
			fillStars(stars, 0);
			tile.classList.add('locked');
			tile.disabled = true;
			tile.setAttribute("aria-label", "Level " + (i + 1) + ", locked");
		}
		tile.appendChild(number);
		tile.appendChild(stars);
		grid.appendChild(tile);
	}

	var progress = document.getElementById("progress");
	progress.textContent = "";
	progress.appendChild(svgIcon(STAR_PATH, "0 0 24 24", "star on"));
	progress.appendChild(document.createTextNode(" " + total + " of " + (Levels.length * MAX_BALLS) + " stars"));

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

	// Every pair of bodies that starts touching during a step is noted, with
	// the direction from the first to the second; touchSpecials() reads the list
	touches = [];
	portals = [];
	var listener = new Box2D.Dynamics.b2ContactListener;
	listener.BeginContact = function (contact) {
		contact.GetWorldManifold(worldManifold);
		touches.push({
			a : contact.GetFixtureA().GetBody(),
			b : contact.GetFixtureB().GetBody(),
			nx : worldManifold.m_normal.x,
			ny : worldManifold.m_normal.y
		});
	};
	world.SetContactListener(listener);

	for(var i = 0; i < level.length; i++) {
		for(var j = 0; j < level[i].length; j++) {
			if (level[i][j] == -1) {
				ball.CenterX = j;
				ball.CenterY = i;
			}
			if (level[i][j] == PORTAL) {
				portals.push({ x : j + .5, y : i + .5 });
			} else if (level[i][j] > 0) {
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
				// So that the blocks do not all blink and look around at once
				NewData.faceOffset = (i * 31 + j * 17) * 137;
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
	celebrating = 0;
	particles = [];
	document.getElementById("level").textContent = "Level " + (LEVEL + 1);

	createLevel(Levels[LEVEL]);
	createBackground();
	showBalls();

	stars = countStars();
	startLoop();
	return true;
}

// TRAMPOLINE, ICE AND SPIKES
//
// What happens to a ball that has just touched one of them. Called once per
// step, after Box2D has resolved the collisions, so the ball has already
// bounced as it would off a wall.
//
// Trampoline: a ball that lands on its top is sent up at TRAMPOLINE_SPEED at
// least, however gently it fell. It does that TRAMPOLINE_BOUNCES times for
// each ball; after that it is "tired" and takes the bounce away instead.
// Without that limit a ball falling straight on it would bounce for ever and
// the level would never end.
//
// Ice: it holds whatever is on it until a ball hits it; then it breaks.
//
// Spikes: the ball that touches them bursts and is lost.
const TRAMPOLINE_SPEED = 21;      // tiles/s: it reaches about 11 tiles high
const TRAMPOLINE_BOUNCES = 3;
const TRAMPOLINE_TIRED = 0.3;     // part of the bounce that a tired one leaves
var touches = [];

function touchSpecials() {
	// Bombs lit by another explosion go off when their fuse runs out
	var lit = [];
	for (var b = world.GetBodyList(); b; b = b.GetNext()) {
		var fused = b.GetUserData();
		if (fused && fused.type == "bomb" && fused.fuse && !fused.exploded && --fused.fuse == 0)
			lit.push(b);
	}
	for (var i = 0; i < lit.length; i++)
		explode(lit[i]);

	for (var i = 0; i < touches.length; i++) {
		var touch = touches[i];
		var ballBody = touch.a;
		var other = touch.b;
		// Direction from the other body to the ball
		var nx = -touch.nx;
		var ny = -touch.ny;
		if (!(ballBody.GetUserData() && ballBody.GetUserData().type == "ball")) {
			ballBody = touch.b;
			other = touch.a;
			nx = touch.nx;
			ny = touch.ny;
		}
		var ballData = ballBody.GetUserData();
		var data = other.GetUserData();
		if (!ballData || ballData.type != "ball" || ballData.burst || !data)
			continue;
		var where = other.GetPosition();

		if (data.type == "spikes") {
			ballData.burst = true;
			var at = ballBody.GetPosition();
			splash(at.x * SCALE, at.y * SCALE);
			playBurst();
			world.DestroyBody(ballBody);
		} else if (data.type == "bomb" && !data.exploded) {
			explode(other);
		} else if (data.type == "ice" && !data.broken) {
			data.broken = true;
			shards(where.x * SCALE, where.y * SCALE);
			playIce();
			world.DestroyBody(other);
		} else if (data.type == "trampoline" && ny < -0.7) {
			var velocity = ballBody.GetLinearVelocity();
			var away = velocity.x * nx + velocity.y * ny;
			if (!ballData.bounces)
				ballData.bounces = {};
			var done = ballData.bounces[data.faceOffset] || 0;
			var wanted = away * TRAMPOLINE_TIRED;
			if (done < TRAMPOLINE_BOUNCES) {
				wanted = Math.max(away, TRAMPOLINE_SPEED);
				ballData.bounces[data.faceOffset] = done + 1;
				data.bounce = 1;
				data.bounceSteps = 0;
				playTrampoline();
			}
			ballBody.SetLinearVelocity(new b2Vec2(velocity.x + (wanted - away) * nx, velocity.y + (wanted - away) * ny));
		}
	}
}

// BOMB
//
// A block that explodes when a ball touches it. Everything loose within
// BOMB_RADIUS tiles (blocks, stars, balls, other bombs) is thrown away from
// it, harder the nearer it is; ice within reach breaks, and other bombs go
// off a moment later (BOMB_FUSE steps), so they chain. Walls do not shield.
// Nothing here is random: the same shot always gives the same result.
const BOMB_RADIUS = 3;       // tiles
const BOMB_SPEED = 17;       // tiles/s given to what is next to the bomb
const BOMB_FUSE = 9;         // steps between a blast and the next in a chain

function explode(bomb) {
	var bombData = bomb.GetUserData();
	if (bombData.exploded)
		return;
	bombData.exploded = true;
	var cx = bomb.GetPosition().x;
	var cy = bomb.GetPosition().y;
	var broken = [];
	for (var b = world.GetBodyList(); b; b = b.GetNext()) {
		var data = b.GetUserData();
		if (b == bomb || !data)
			continue;
		var dx = b.GetPosition().x - cx;
		var dy = b.GetPosition().y - cy;
		var distance = Math.sqrt(dx * dx + dy * dy);
		if (distance > BOMB_RADIUS)
			continue;
		if (data.type == "ice") {
			if (!data.broken) {
				data.broken = true;
				shards(b.GetPosition().x * SCALE, b.GetPosition().y * SCALE);
				broken.push(b);
			}
			continue;
		}
		if (b.GetType() != b2Body.b2_dynamicBody)
			continue;
		if (data.type == "bomb" && !data.exploded && !data.fuse)
			data.fuse = BOMB_FUSE;
		if (distance < 0.01) {
			dx = 0;
			dy = -1;
			distance = 1;
		}
		var push = BOMB_SPEED * (1 - 0.7 * Math.min(distance, BOMB_RADIUS) / BOMB_RADIUS);
		var velocity = b.GetLinearVelocity();
		b.SetAwake(true);
		// A little extra upwards, so things fly instead of scraping the floor
		b.SetLinearVelocity(new b2Vec2(velocity.x + dx / distance * push, velocity.y + dy / distance * push - push * 0.2));
		if (data.type != "ball")
			b.SetAngularVelocity(b.GetAngularVelocity() + (dx < 0 ? -4 : 4));
	}
	for (var i = 0; i < broken.length; i++)
		world.DestroyBody(broken[i]);
	world.DestroyBody(bomb);
	blast(cx * SCALE, cy * SCALE);
	playBoom();
}

// PORTALS
//
// A level has two portals or none. A ball whose centre comes within
// PORTAL_REACH of one appears on the other with the same velocity; only
// balls travel. The portal it came out of ignores it until it has left, and
// each ball can travel PORTAL_USES times: without that limit a ball falling
// from one portal into the other below it would fall for ever.
const PORTAL_REACH = 0.5;    // tiles
const PORTAL_USES = 6;
var portals = [];

function usePortals() {
	if (portals.length != 2)
		return;
	for (var b = world.GetBodyList(); b; b = b.GetNext()) {
		var data = b.GetUserData();
		if (!data || data.type != "ball" || data.burst)
			continue;
		var at = b.GetPosition();
		if (data.portalExit != null) {
			var exit = portals[data.portalExit];
			if ((at.x - exit.x) * (at.x - exit.x) + (at.y - exit.y) * (at.y - exit.y) < 1)
				continue;
			data.portalExit = null;
		}
		if ((data.portalUses || 0) >= PORTAL_USES)
			continue;
		for (var k = 0; k < 2; k++) {
			var dx = at.x - portals[k].x;
			var dy = at.y - portals[k].y;
			if (dx * dx + dy * dy >= PORTAL_REACH * PORTAL_REACH)
				continue;
			var out = portals[1 - k];
			puff(portals[k].x * SCALE, portals[k].y * SCALE);
			puff(out.x * SCALE, out.y * SCALE);
			b.SetPosition(new b2Vec2(out.x, out.y));
			data.portalExit = 1 - k;
			data.portalUses = (data.portalUses || 0) + 1;
			data.trail = [];
			playPortal();
			break;
		}
	}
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
// The bar always shows MAX_BALLS places: the balls left, then the used ones faded
function showBalls() {
	var ballDiv = document.getElementById("balls");
	ballDiv.innerHTML = "";
	var left = MAX_BALLS - launchedBalls;
	for (var i = 0; i < MAX_BALLS; i++) {
		// Drawn at twice its size on screen, so it is sharp on a phone
		var icon = document.createElement('canvas');
		icon.width = 68;
		icon.height = 68;
		var ctx = icon.getContext("2d");
		ctx.scale(2, 2);
		drawGota(ctx, 17, 17, i < left ? {} : { blink : true });
		if (i >= left)
			icon.className = "used";
		ballDiv.appendChild(icon);
	}
	ballDiv.setAttribute("aria-label", left + " of " + MAX_BALLS + " balls left");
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
	soundStep++;
	moveParticles();
	touches.length = 0;
	world.Step(STEP, 10, 10);
	world.ClearForces();
	touchSpecials();
	usePortals();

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
					data.happy = HAPPY_STEPS;
					var where = edge.other.GetPosition();
					sparks(where.x * SCALE, where.y * SCALE);
				}
			}
			animateBall(b, data);
		}
		if (data.type == "block")
			animateBlock(b, data);
		if (data.type == "trampoline" && data.bounce) {
			// Its pad swings after a bounce, less and less
			data.bounceSteps++;
			data.bounce *= 0.9;
			if (data.bounce < 0.03)
				data.bounce = 0;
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

	if (celebrating > 0) {
		// The level is won: a moment of party before the panel
		celebrating--;
		if (celebrating == 0)
			levelPassed();
	} else if (stars == 0) {
		celebrate();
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
	context.setTransform(resolution, 0, 0, resolution, 0, 0);
	context.clearRect(0, 0, WIDTH, HEIGHT);
	if (debug)
		world.DrawDebugData();
	else {
		context.drawImage(backgroundCanvas, 0, 0, WIDTH, HEIGHT);
		drawClouds(context);
		context.drawImage(tilesCanvas, 0, 0, WIDTH, HEIGHT);
		drawPortals(context);
	}

	drawSling();

	if (debug)
		return;

	var watched = fastestBall();
	var falling = fastestBlock();
	for (var b = world.GetBodyList(); b; b = b.GetNext()) {
		var data = b.GetUserData();
		if (!data)
			continue;
		var position = b.GetPosition();
		if (data.type == "ball") {
			drawBall(b, data);
			continue;
		}
		if (data.type == "block") {
			drawBlock(b, data, watched, falling);
			continue;
		}
		if (data.type == "bomb") {
			context.save();
			context.translate(position.x * SCALE, position.y * SCALE);
			context.rotate(b.GetAngle());
			drawBomb(context, !!data.fuse);
			context.restore();
			continue;
		}
		if (data.type == "trampoline" || data.type == "ice") {
			context.save();
			context.translate(position.x * SCALE, position.y * SCALE);
			if (data.type == "ice")
				drawIce(context);
			else
				drawTrampoline(context, data.bounce ? 5.5 * data.bounce * Math.cos(data.bounceSteps * 0.55) : 0);
			context.restore();
			continue;
		}
		if (data.type != "star")
			continue;

		// The star is alive: it glows, breathes, rocks and twinkles
		var beat = Date.now() / 1000 + (data.faceOffset || 0) * 0.0007;
		var pulse = Math.sin(beat * 3.4);
		context.save();
		context.translate(position.x * SCALE, position.y * SCALE);
		var halo = context.createRadialGradient(0, 0, 4, 0, 0, 21);
		halo.addColorStop(0, "rgba(255, 240, 150, " + (0.5 + 0.2 * pulse) + ")");
		halo.addColorStop(1, "rgba(255, 240, 150, 0)");
		context.fillStyle = halo;
		context.beginPath();
		context.arc(0, 0, 21, 0, Math.PI * 2);
		context.fill();
		context.rotate(b.GetAngle() + 0.13 * Math.sin(beat * 1.9));
		context.scale(1 + 0.06 * pulse, 1 + 0.06 * pulse);
		drawStar(context);
		// A glint that flashes on one of its points every few seconds
		var flash = (beat * 0.45) % 1;
		if (flash < 0.18) {
			var glint = Math.sin(flash / 0.18 * Math.PI);
			var r = 4.5 * glint;
			context.fillStyle = "rgba(255, 255, 255, " + glint + ")";
			context.translate(7, -7.5);
			context.rotate(beat);
			context.beginPath();
			context.moveTo(0, -r);
			context.quadraticCurveTo(0, 0, r, 0);
			context.quadraticCurveTo(0, 0, 0, r);
			context.quadraticCurveTo(0, 0, -r, 0);
			context.quadraticCurveTo(0, 0, 0, -r);
			context.fill();
		}
		context.restore();
	}
	drawParticles(context);
}

//////////////////////
//////////////////////
//
// THE CHARACTER
//
//////////////////////
//////////////////////

// The ball is "Gota", a drop of jelly drawn with canvas paths. For the physics
// it is still a circle of half a tile; only the drawing stretches and squashes.

// How long it smiles after collecting a star, in physics steps
const HAPPY_STEPS = 50;
// A change of speed above this (tiles per second, in one step) is a bounce
const BOUNCE_HIT = 3;

// Called once per physics step for every ball: notices bounces from the
// change of velocity and lets the squash and the smile fade
const TRAIL_SPEED = 9;       // tiles/s above which it leaves a trail
const TRAIL_LENGTH = 9;      // steps that the trail remembers

function animateBall(body, data) {
	var velocity = body.GetLinearVelocity();
	if (data.vx !== undefined) {
		// What changed besides gravity
		var ix = velocity.x - data.vx;
		var iy = velocity.y - data.vy - GRAVITY * STEP;
		var hit = Math.sqrt(ix * ix + iy * iy);
		if (hit > BOUNCE_HIT) {
			data.squash = Math.min(1, hit / 22);
			data.squashAngle = Math.atan2(iy, ix);
			playBounce(hit);
		}
	}
	data.vx = velocity.x;
	data.vy = velocity.y;
	// Where it has just been, while it goes fast: drawn as a trail
	if (!data.trail)
		data.trail = [];
	if (velocity.Length() > TRAIL_SPEED) {
		var at = body.GetPosition();
		data.trail.push(at.x * SCALE, at.y * SCALE);
		if (data.trail.length > TRAIL_LENGTH * 2)
			data.trail.splice(0, 2);
	} else if (data.trail.length)
		data.trail.splice(0, 2);
	data.squash = (data.squash || 0) * 0.86;
	if (data.happy > 0)
		data.happy--;
}

// True for a moment every few seconds
function blinking(offset) {
	return (Date.now() + offset) % 2900 < 130;
}

// A ball of the world, with the face its movement asks for
function drawBall(body, data) {
	var position = body.GetPosition();
	var velocity = body.GetLinearVelocity();
	var speed = velocity.Length();
	var flying = speed > 5;
	var look = {
		squash : data.squash || 0,
		squashAngle : data.squashAngle || 0,
		blink : blinking(data.blinkOffset || 0),
		// It leans a little into the direction it rolls
		lean : Math.max(-0.3, Math.min(0.3, velocity.x * 0.03))
	};
	if (speed > 0.5) {
		look.lookX = velocity.x / speed;
		look.lookY = velocity.y / speed;
	}
	if (flying) {
		look.stretch = Math.min(speed / MAX_LAUNCH_SPEED, 1) * 0.2;
		look.stretchAngle = Math.atan2(velocity.y, velocity.x);
	}
	look.mood = data.happy > 0 || celebrating > 0 ? "happy" : (flying ? "fly" : "idle");

	// Trail: drops of its own colour, smaller and fainter the older they are
	var trail = data.trail || [];
	for (var i = 0; i < trail.length; i += 2) {
		var age = (i + 2) / (trail.length + 2);
		context.fillStyle = "rgba(255, 214, 60, " + (0.32 * age) + ")";
		context.beginPath();
		context.arc(trail[i], trail[i + 1], 3 + 9 * age, 0, Math.PI * 2);
		context.fill();
	}
	drawGota(context, position.x * SCALE, position.y * SCALE, look);
}

// Scales the drawing along one direction, and the other way across it
function deform(ctx, angle, along, across) {
	ctx.rotate(angle);
	ctx.scale(along, across);
	ctx.rotate(-angle);
}

// Draws the character centred at (x, y), in canvas pixels. All of look is optional:
//   stretch, stretchAngle   longer along that direction (flying, pulled back)
//   squash, squashAngle     flatter along that direction (bounce, breathing)
//   lookX, lookY            unit vector the eyes look at
//   lean                    tilt in radians
//   blink                   eyes closed
//   mood                    "idle", "aim", "fly", "happy" or "sad"
function drawGota(ctx, x, y, look) {
	var mood = look.mood || "idle";
	var lookX = look.lookX || 0;
	var lookY = look.lookY || 0;

	ctx.save();
	ctx.translate(x, y);
	if (look.stretch)
		deform(ctx, look.stretchAngle || 0, 1 + look.stretch, 1 - look.stretch * 0.6);
	if (look.squash)
		deform(ctx, look.squashAngle || 0, 1 - 0.35 * look.squash, 1 + 0.3 * look.squash);
	if (look.lean)
		ctx.rotate(look.lean);

	// Body: a drop a little flatter underneath, as big as the circle of the physics
	var body = ctx.createLinearGradient(0, -15, 0, 15);
	body.addColorStop(0, "#FFE45C");
	body.addColorStop(1, "#FFC21A");
	ctx.beginPath();
	ctx.moveTo(-14.5, 3);
	ctx.bezierCurveTo(-15.5, -21, 15.5, -21, 14.5, 3);
	ctx.bezierCurveTo(14.5, 19, -14.5, 19, -14.5, 3);
	ctx.fillStyle = body;
	ctx.fill();
	ctx.lineWidth = 1.6;
	ctx.strokeStyle = "#C98A00";
	ctx.stroke();

	// Shine
	ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
	ctx.beginPath();
	ctx.ellipse(-6.5, -8.5, 3.4, 2.2, -0.6, 0, Math.PI * 2);
	ctx.fill();

	// Eyes
	ctx.lineCap = 'round';
	for (var side = -1; side <= 1; side += 2) {
		var ex = side * 5.4 + lookX * 1.6;
		var ey = -2 + lookY * 1.4;
		if (mood == "happy" || look.blink) {
			// Closed: an arch when happy, a line when blinking
			ctx.beginPath();
			if (mood == "happy")
				ctx.arc(ex, ey + 1, 2.8, Math.PI * 1.15, Math.PI * 1.85);
			else {
				ctx.moveTo(ex - 2.6, ey);
				ctx.lineTo(ex + 2.6, ey);
			}
			ctx.lineWidth = 1.7;
			ctx.strokeStyle = "#5A3A00";
			ctx.stroke();
			continue;
		}
		var size = mood == "aim" || mood == "fly" ? 3.7 : 3.3;
		ctx.beginPath();
		ctx.ellipse(ex, ey, size * 0.92, size, 0, 0, Math.PI * 2);
		ctx.fillStyle = "#FFFFFF";
		ctx.fill();
		ctx.lineWidth = 1;
		ctx.strokeStyle = "#5A3A00";
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(ex + lookX * 1.3, ey + lookY * 1.3, 1.7, 0, Math.PI * 2);
		ctx.fillStyle = "#2A1A00";
		ctx.fill();
	}

	// Mouth
	var my = 6 + lookY * 0.8;
	var mx = lookX * 1.2;
	ctx.lineWidth = 1.6;
	ctx.strokeStyle = "#7A3B00";
	ctx.fillStyle = "#7A3B00";
	ctx.beginPath();
	if (mood == "happy") {
		ctx.arc(mx, my - 2, 5.2, 0, Math.PI);
		ctx.closePath();
		ctx.fill();
	} else if (mood == "fly") {
		ctx.ellipse(mx, my + 0.5, 2.6, 3.3, 0, 0, Math.PI * 2);
		ctx.fill();
	} else if (mood == "aim") {
		ctx.arc(mx, my, 1.9, 0, Math.PI * 2);
		ctx.fill();
	} else if (mood == "sad") {
		ctx.arc(mx, my + 5, 4.6, Math.PI * 1.2, Math.PI * 1.8);
		ctx.stroke();
	} else {
		ctx.arc(mx, my - 3, 5, Math.PI * 0.2, Math.PI * 0.8);
		ctx.stroke();
	}
	ctx.restore();
}

//////////////////////
//////////////////////
//
// THE CHARACTER IN THE SCREENS
//
//////////////////////
//////////////////////

// Outside the levels the character is drawn on small canvases of index.html:
// the scene of the start screen (#heroCanvas) and the mascots of the other
// screens (canvas.mascot, with the mood in data-mood). One loop animates the
// ones that are on screen; it does nothing while a level is being played.

// A gold star for the scene of the start screen
function drawStarShape(ctx, x, y, radius, rotation) {
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(rotation);
	ctx.beginPath();
	for (var i = 0; i < 10; i++) {
		var r = i % 2 ? radius * 0.48 : radius;
		var a = -Math.PI / 2 + i * Math.PI / 5;
		ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
	}
	ctx.closePath();
	var gold = ctx.createLinearGradient(0, -radius, 0, radius);
	gold.addColorStop(0, "#FFE45C");
	gold.addColorStop(1, "#FFB300");
	ctx.fillStyle = gold;
	ctx.lineJoin = 'round';
	ctx.lineWidth = 2;
	ctx.strokeStyle = "#C77800";
	ctx.stroke();
	ctx.fill();
	ctx.restore();
}

// Start screen, 300 x 180: a little film of how to play, for ever. The
// character waits on the pad, a finger pulls it back (the strand stretches,
// the ring fills, the dotted line grows up to the star), lets go, it flies
// along that line, catches the star and lands on the grass.
const HERO_LOOP = 5.4;
const HERO_SIZE = 1.7;                    // the character, against its size in a level
const HERO_PAD = { x : 72, y : 92 };
const HERO_STAR = { x : 165, y : 42 };
const HERO_GROUND = 150;
// The flight, with t = 1 at the star: x = pad + 93 t, y = pad - 134.7 t + 84.7 t²
const HERO_VX = 93;
const HERO_VY = -134.7;
const HERO_G = 169.4;
const HERO_LANDING = 1.806;               // t when it reaches the grass
const HERO_PULL = 64;                     // how far the finger pulls, pixels
const HERO_STRETCH = 34;                  // how far the character follows it

function heroPoint(t, power) {
	return {
		x : HERO_PAD.x + HERO_VX * power * t,
		y : HERO_PAD.y + HERO_VY * power * t + 0.5 * HERO_G * t * t
	};
}

function drawHero(ctx, seconds) {
	var p = (seconds / HERO_LOOP) % 1;
	var speed = Math.sqrt(HERO_VX * HERO_VX + HERO_VY * HERO_VY);
	// Unit vector of the pull: opposite to the shot
	var pullX = -HERO_VX / speed;
	var pullY = -HERO_VY / speed;
	var rest = HERO_GROUND - 15 * HERO_SIZE;
	var landX = heroPoint(HERO_LANDING, 1).x;

	// When each part of the film happens, as a part of the loop
	var PULL = 0.10, HOLD = 0.36, GO = 0.46, LAND = 0.72, LEAVE = 0.88, BACK = 0.93;

	// 0 to 1: how far it is pulled back
	var power = 0;
	if (p >= PULL && p < HOLD) {
		power = (p - PULL) / (HOLD - PULL);
		power = power * power * (3 - 2 * power);
	} else if (p >= HOLD && p < GO)
		power = 1;
	var flight = p >= GO && p < LAND ? HERO_LANDING * (p - GO) / (LAND - GO) : -1;
	var caught = (flight >= 1 || p >= LAND) && p < 0.9;

	// Grass where it lands
	ctx.fillStyle = "#8A6239";
	roundedRect(ctx, 186, HERO_GROUND + 4, 104, 15, 7.5);
	ctx.fill();
	ctx.fillStyle = "#5FB12F";
	roundedRect(ctx, 182, HERO_GROUND - 2, 112, 11, 5.5);
	ctx.fill();

	// Pad: glow, ring, and the ring filling with the power
	var ring = 19 * HERO_SIZE * 0.92 + (power ? 0 : 1.5 * Math.sin(seconds * 2.2));
	ctx.save();
	ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
	ctx.beginPath();
	ctx.arc(HERO_PAD.x, HERO_PAD.y, ring + 6, 0, Math.PI * 2);
	ctx.fill();
	ctx.lineWidth = 5;
	ctx.strokeStyle = "rgba(62, 158, 54, 0.22)";
	ctx.beginPath();
	ctx.arc(HERO_PAD.x, HERO_PAD.y, ring, 0, Math.PI * 2);
	ctx.stroke();
	ctx.lineWidth = 3;
	ctx.strokeStyle = "#FFFFFF";
	ctx.stroke();
	if (power > 0) {
		ctx.lineWidth = 4.5;
		ctx.lineCap = 'round';
		ctx.strokeStyle = "rgb(" + powerColour(power) + ")";
		ctx.beginPath();
		ctx.arc(HERO_PAD.x, HERO_PAD.y, ring, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * power);
		ctx.stroke();
	}
	ctx.restore();

	// Dotted line: where the shot would go with this much power
	if (power > 0.08) {
		for (var i = 1; i <= 11; i++) {
			var dot = heroPoint(i * 0.1, power);
			if (dot.y > HERO_GROUND - 8)
				break;
			var fade = i / 11;
			ctx.fillStyle = "rgba(31, 77, 43, " + (0.3 - 0.15 * fade) + ")";
			ctx.beginPath();
			ctx.arc(dot.x + 0.8, dot.y + 1.2, 3.6 - 1.4 * fade, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = "rgba(255, 255, 255, " + (1 - 0.3 * fade) + ")";
			ctx.strokeStyle = "rgba(31, 77, 43, " + (0.5 - 0.25 * fade) + ")";
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.arc(dot.x, dot.y, 3.6 - 1.4 * fade, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
		}
	}

	// The star floats until it is caught, bursts, and a new one pops in for the next shot
	var starY = HERO_STAR.y + 3 * Math.sin(seconds * 3);
	if (!caught) {
		var grow = p >= 0.9 ? (p - 0.9) / 0.1 : 1;
		grow = grow + 0.35 * Math.sin(grow * Math.PI);
		drawStarShape(ctx, HERO_STAR.x, starY, 16 * grow, 0.12 * Math.sin(seconds * 2.2));
	} else if (flight >= 1) {
		var since = (flight - 1) / (HERO_LANDING - 1);
		ctx.save();
		ctx.strokeStyle = "rgba(255, 196, 0, " + (1 - since) + ")";
		ctx.lineWidth = 3;
		ctx.lineCap = 'round';
		for (var i = 0; i < 8; i++) {
			var a = i * Math.PI / 4;
			ctx.beginPath();
			ctx.moveTo(HERO_STAR.x + Math.cos(a) * (10 + 22 * since), HERO_STAR.y + Math.sin(a) * (10 + 22 * since));
			ctx.lineTo(HERO_STAR.x + Math.cos(a) * (18 + 30 * since), HERO_STAR.y + Math.sin(a) * (18 + 30 * since));
			ctx.stroke();
		}
		ctx.restore();
	}

	// The character
	var x = HERO_PAD.x;
	var y = HERO_PAD.y;
	var size = HERO_SIZE;
	var look = { lookX : 0.7, lookY : -0.6, blink : blinking(0) };
	if (p < GO) {
		x += pullX * HERO_STRETCH * power;
		y += pullY * HERO_STRETCH * power;
		if (power > 0) {
			look.mood = "aim";
			look.blink = false;
			look.stretch = 0.16 * power;
			look.stretchAngle = Math.atan2(pullY, pullX);
		} else {
			look.squash = 0.07 + 0.06 * Math.sin(seconds * 2.8);
			look.squashAngle = Math.PI / 2;
		}
	} else if (flight >= 0) {
		var at = heroPoint(flight, 1);
		x = at.x;
		y = at.y;
		var vy = HERO_VY + HERO_G * flight;
		look.stretch = 0.2;
		look.stretchAngle = Math.atan2(vy, HERO_VX);
		look.lookX = 1;
		look.lookY = vy < 0 ? -0.4 : 0.6;
		look.mood = flight >= 1 ? "happy" : "fly";
		look.blink = false;
	} else {
		// Landed: squashes, settles and smiles; then it goes and a new one pops in on the pad
		x = landX;
		y = rest;
		var settle = Math.min(1, (p - LAND) / 0.1);
		look.squash = 0.6 * (1 - settle) * Math.cos(settle * Math.PI * 1.5) + 0.07;
		look.squashAngle = Math.PI / 2;
		y += 8 * Math.max(0, look.squash - 0.07);
		look.mood = "happy";
		look.lookX = -0.5;
		look.lookY = 0;
		if (p >= BACK) {
			var pop = (p - BACK) / (1 - BACK);
			size = HERO_SIZE * (pop + 0.3 * Math.sin(pop * Math.PI));
			x = HERO_PAD.x;
			y = HERO_PAD.y;
			look = { lookX : 0.7, lookY : -0.6 };
		} else if (p >= LEAVE)
			size = HERO_SIZE * (1 - (p - LEAVE) / (BACK - LEAVE));
	}

	// Elastic strand from the pad to the character
	if (power > 0) {
		ctx.save();
		ctx.lineCap = 'round';
		ctx.lineWidth = 7 - 2.5 * power;
		ctx.strokeStyle = "rgb(" + powerColour(power) + ")";
		ctx.beginPath();
		ctx.moveTo(HERO_PAD.x, HERO_PAD.y);
		ctx.lineTo(x, y);
		ctx.stroke();
		ctx.restore();
	}

	// Shadow on the grass
	if (p >= LAND && p < BACK || flight > 1.35) {
		var near = flight > 0 ? (flight - 1.35) / (HERO_LANDING - 1.35) : size / HERO_SIZE;
		ctx.fillStyle = "rgba(20, 60, 20, " + (0.2 * near) + ")";
		ctx.beginPath();
		ctx.ellipse(landX, HERO_GROUND + 1, 22 * near, 4.5 * near, 0, 0, Math.PI * 2);
		ctx.fill();
	}

	if (size > 0.02) {
		ctx.save();
		ctx.translate(x, y);
		ctx.scale(size, size);
		drawGota(ctx, 0, 0, look);
		ctx.restore();
	}

	// The finger: goes down on the character, drags it back, and lifts
	var touch = 0;
	if (p >= PULL - 0.04 && p < GO + 0.04)
		touch = Math.min(1, (p - PULL + 0.04) / 0.04, (GO + 0.04 - p) / 0.04);
	if (touch > 0) {
		var fx = HERO_PAD.x + pullX * HERO_PULL * power;
		var fy = HERO_PAD.y + pullY * HERO_PULL * power;
		if (p >= GO) {
			fx = HERO_PAD.x + pullX * HERO_PULL;
			fy = HERO_PAD.y + pullY * HERO_PULL;
		}
		var press = 13 + 5 * (1 - touch);
		ctx.save();
		ctx.fillStyle = "rgba(255, 255, 255, " + (0.6 * touch) + ")";
		ctx.strokeStyle = "rgba(31, 77, 43, " + (0.45 * touch) + ")";
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.arc(fx, fy, press, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
		ctx.restore();
	}
}

// A mascot, 60 x 60
function drawMascot(ctx, mood, seconds) {
	var look = { blink : blinking(700), squashAngle : Math.PI / 2 };
	var y = 34;
	if (mood == "happy") {
		// Little jumps of joy
		var jump = Math.abs(Math.sin(seconds * 4.2));
		y -= 12 * jump;
		look.squash = 0.25 * (1 - jump) * (1 - jump);
		look.mood = "happy";
	} else if (mood == "sad") {
		look.squash = 0.2 + 0.03 * Math.sin(seconds * 2);
		look.mood = "sad";
		look.lookY = 1;
		look.lookX = 0.3 * Math.sin(seconds * 0.9);
		look.blink = false;
	} else {
		look.squash = 0.07 + 0.06 * Math.sin(seconds * 2.8);
		look.lookX = Math.sin(seconds * 0.8);
		look.lookY = 0.3 * Math.sin(seconds * 1.3);
	}
	ctx.save();
	ctx.translate(30, y);
	ctx.scale(1.45, 1.45);
	drawGota(ctx, 0, 0, look);
	ctx.restore();
}

function onScreen(element) {
	if (element.offsetParent === null)
		return false;
	return getComputedStyle(element).visibility != "hidden";
}

var heroCanvas = document.getElementById("heroCanvas");
var mascots = document.querySelectorAll("canvas.mascot");

function screensFrame(time) {
	requestFrame.call(window, screensFrame);
	if (running)
		return;
	var seconds = time / 1000;
	if (onScreen(heroCanvas)) {
		var ctx = heroCanvas.getContext("2d");
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, heroCanvas.width, heroCanvas.height);
		ctx.scale(heroCanvas.width / 300, heroCanvas.width / 300);
		drawHero(ctx, seconds);
		// The start screen covers the others
		return;
	}
	for (var i = 0; i < mascots.length; i++) {
		if (!onScreen(mascots[i]))
			continue;
		var c = mascots[i].getContext("2d");
		c.setTransform(1, 0, 0, 1, 0, 0);
		c.clearRect(0, 0, mascots[i].width, mascots[i].height);
		c.scale(mascots[i].width / 60, mascots[i].width / 60);
		drawMascot(c, mascots[i].getAttribute("data-mood"), seconds);
	}
}

//////////////////////
//////////////////////
//
// PARTICLES
//
//////////////////////
//////////////////////

// Sparks when a star is collected and confetti when the level is won. They
// are only drawn: Box2D knows nothing about them. Positions in pixels, speeds
// in pixels per second, life in physics steps. Emptied when a level starts.
const MAX_PARTICLES = 260;
var particles = [];

function addParticle(particle) {
	if (particles.length < MAX_PARTICLES)
		particles.push(particle);
}

// A star bursts: a ring that opens and sparks that fly out and fall
function sparks(x, y) {
	addParticle({ kind : "ring", x : x, y : y, vx : 0, vy : 0, gravity : 0, life : 16, span : 16 });
	for (var i = 0; i < 12; i++) {
		var angle = i * Math.PI / 6 + Math.random() * 0.4;
		var speed = 70 + Math.random() * 90;
		addParticle({
			kind : "spark", x : x, y : y,
			vx : Math.cos(angle) * speed, vy : Math.sin(angle) * speed - 30,
			gravity : 260, life : 26 + Math.floor(Math.random() * 12), span : 38,
			size : 2.2 + Math.random() * 2.2,
			colour : i % 3 ? "#FFC61A" : "#FFFFFF"
		});
	}
}

// Ice breaking: pale blue pieces that fly apart, turning
function shards(x, y) {
	for (var i = 0; i < 11; i++) {
		var angle = Math.random() * Math.PI * 2;
		var speed = 50 + Math.random() * 110;
		addParticle({
			kind : "shard", x : x + (Math.random() - 0.5) * 16, y : y + (Math.random() - 0.5) * 16,
			vx : Math.cos(angle) * speed, vy : Math.sin(angle) * speed - 50,
			gravity : 420, life : 40, span : 40,
			size : 3 + Math.random() * 4,
			turn : Math.random() * 6, spin : (Math.random() - 0.5) * 0.6,
			colour : i % 3 ? "#BFE8FF" : "#FFFFFF"
		});
	}
}

// The ball bursting: drops of jelly in every direction
function splash(x, y) {
	addParticle({ kind : "ring", x : x, y : y, vx : 0, vy : 0, gravity : 0, life : 14, span : 14 });
	for (var i = 0; i < 14; i++) {
		var angle = i * Math.PI / 7 + Math.random() * 0.4;
		var speed = 60 + Math.random() * 120;
		addParticle({
			kind : "drop", x : x, y : y,
			vx : Math.cos(angle) * speed, vy : Math.sin(angle) * speed - 40,
			gravity : 420, life : 34, span : 34,
			size : 2 + Math.random() * 3,
			colour : i % 4 ? "#FFD63C" : "#FFE98A"
		});
	}
}

// A bomb going off: a flash, a ring, and embers and smoke in every direction
function blast(x, y) {
	addParticle({ kind : "flash", x : x, y : y, vx : 0, vy : 0, gravity : 0, life : 16, span : 16, size : 62, colour : "255, 214, 110" });
	addParticle({ kind : "ring", x : x, y : y, vx : 0, vy : 0, gravity : 0, life : 16, span : 16 });
	for (var i = 0; i < 22; i++) {
		var angle = i * Math.PI / 11 + Math.random() * 0.3;
		var speed = 90 + Math.random() * 190;
		addParticle({
			kind : "drop", x : x, y : y,
			vx : Math.cos(angle) * speed, vy : Math.sin(angle) * speed - 30,
			gravity : 300, life : 30 + Math.random() * 14, span : 44,
			size : 2.5 + Math.random() * 3.5,
			colour : i % 3 == 0 ? "#5B5F70" : (i % 3 == 1 ? "#FF9A3C" : "#FFD63C")
		});
	}
}

// A portal swallowing or returning a ball: a small violet flash
function puff(x, y) {
	addParticle({ kind : "flash", x : x, y : y, vx : 0, vy : 0, gravity : 0, life : 14, span : 14, size : 30, colour : "170, 140, 255" });
	for (var i = 0; i < 8; i++) {
		var angle = i * Math.PI / 4;
		addParticle({
			kind : "drop", x : x, y : y,
			vx : Math.cos(angle) * 70, vy : Math.sin(angle) * 70,
			gravity : 0, life : 18, span : 18, size : 2.4,
			colour : i % 2 ? "#B9A2FF" : "#7FE7FF"
		});
	}
}

// Paper falling from the top over the whole level
const CONFETTI_COLOURS = ["#FF5A5F", "#FFC61A", "#4CC3FF", "#7AD860", "#C77DFF", "#FFFFFF"];

function confetti() {
	for (var i = 0; i < 90; i++) {
		addParticle({
			kind : "paper",
			x : 25 + Math.random() * (WIDTH - 50), y : -10 - Math.random() * 170,
			vx : (Math.random() - 0.5) * 70, vy : 110 + Math.random() * 110,
			gravity : 60, life : 200, span : 200,
			size : 4 + Math.random() * 3,
			turn : Math.random() * Math.PI * 2, spin : (Math.random() - 0.5) * 0.5,
			colour : CONFETTI_COLOURS[i % CONFETTI_COLOURS.length]
		});
	}
}

// Once per physics step
function moveParticles() {
	for (var i = particles.length - 1; i >= 0; i--) {
		var p = particles[i];
		p.life--;
		if (p.life <= 0 || p.y > HEIGHT + 20) {
			particles.splice(i, 1);
			continue;
		}
		p.vy += p.gravity * STEP;
		if (p.kind == "shard")
			p.turn += p.spin;
		if (p.kind == "paper") {
			// Paper flutters: it sways and the air holds it
			p.turn += p.spin;
			p.vx += Math.sin(p.turn * 0.7) * 4;
			p.vy = Math.min(p.vy, 190);
		}
		p.x += p.vx * STEP;
		p.y += p.vy * STEP;
	}
}

function drawParticles(ctx) {
	for (var i = 0; i < particles.length; i++) {
		var p = particles[i];
		var left = p.life / p.span;
		if (p.kind == "ring") {
			ctx.strokeStyle = "rgba(255, 220, 90, " + left + ")";
			ctx.lineWidth = 3 * left + 0.5;
			ctx.beginPath();
			ctx.arc(p.x, p.y, 10 + 22 * (1 - left), 0, Math.PI * 2);
			ctx.stroke();
		} else if (p.kind == "spark") {
			// A little four-pointed star that shrinks
			var r = p.size * (0.4 + 0.6 * left);
			ctx.fillStyle = p.colour;
			ctx.globalAlpha = Math.min(1, left * 2);
			ctx.beginPath();
			ctx.moveTo(p.x, p.y - r * 1.8);
			ctx.quadraticCurveTo(p.x, p.y, p.x + r * 1.8, p.y);
			ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + r * 1.8);
			ctx.quadraticCurveTo(p.x, p.y, p.x - r * 1.8, p.y);
			ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - r * 1.8);
			ctx.fill();
			ctx.globalAlpha = 1;
		} else if (p.kind == "flash") {
			// A disc of light that grows as it fades
			ctx.fillStyle = "rgba(" + p.colour + ", " + (0.75 * left) + ")";
			ctx.beginPath();
			ctx.arc(p.x, p.y, p.size * (1 - 0.6 * left), 0, Math.PI * 2);
			ctx.fill();
		} else if (p.kind == "drop") {
			ctx.fillStyle = p.colour;
			ctx.globalAlpha = Math.min(1, left * 3);
			ctx.beginPath();
			ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * left), 0, Math.PI * 2);
			ctx.fill();
			ctx.globalAlpha = 1;
		} else if (p.kind == "shard") {
			ctx.save();
			ctx.translate(p.x, p.y);
			ctx.rotate(p.turn);
			ctx.globalAlpha = Math.min(1, left * 3);
			ctx.fillStyle = p.colour;
			ctx.beginPath();
			ctx.moveTo(-p.size, p.size * 0.6);
			ctx.lineTo(p.size * 0.2, -p.size);
			ctx.lineTo(p.size, p.size * 0.5);
			ctx.closePath();
			ctx.fill();
			ctx.restore();
		} else {
			// A piece of paper seen more or less edge-on as it turns
			ctx.save();
			ctx.translate(p.x, p.y);
			ctx.rotate(p.turn);
			ctx.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(p.turn * 1.7)));
			ctx.globalAlpha = Math.min(1, left * 4);
			ctx.fillStyle = p.colour;
			ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
			ctx.restore();
		}
	}
}

//////////////////////
//////////////////////
//
// THE BLOCKS
//
//////////////////////
//////////////////////

// The blocks are drawn with canvas paths too (they used to be images/2.png),
// so their faces can move: they blink and look around, follow the ball with
// their eyes, scream when they fall, wince when something hits them and get
// dizzy when they spin.

// How long a block winces after a hit, in physics steps
const OUCH_STEPS = 35;

// The blocks are jelly, but only to the eye: for Box2D they stay rigid boxes.
// A knock squashes the drawing along the direction of the blow, and a damped
// spring makes it bounce back, overshoot and settle. "squash" is the part of
// its size that it loses along that direction (negative: it is stretched).
const JELLY_HIT = 1;          // change of speed, tiles/s, that is felt at all
const JELLY_FULL_HIT = 16;    // the one that squashes it as far as it goes
const JELLY_MAX = 0.36;
const JELLY_SPRING = 0.11;    // pull back to its shape, per step
const JELLY_DAMPING = 0.1;    // how fast the wobble dies

// Called once per physics step for every block, like animateBall()
function animateBlock(body, data) {
	var velocity = body.GetLinearVelocity();
	if (data.vx !== undefined) {
		var ix = velocity.x - data.vx;
		var iy = velocity.y - data.vy - GRAVITY * STEP;
		var hit = Math.sqrt(ix * ix + iy * iy);
		if (hit > BOUNCE_HIT) {
			data.ouch = OUCH_STEPS;
			playThud(hit);
		}
		if (hit > JELLY_HIT) {
			var amount = JELLY_MAX * Math.min(1, hit / JELLY_FULL_HIT);
			// A weaker knock does not interrupt a bigger wobble
			if (amount > Math.abs(data.squash || 0)) {
				data.squash = amount;
				data.squashSpeed = 0;
				data.squashAngle = Math.atan2(iy, ix);
			}
		}
	}
	data.vx = velocity.x;
	data.vy = velocity.y;
	if (data.squash) {
		data.squashSpeed = (data.squashSpeed || 0) * (1 - JELLY_DAMPING) - JELLY_SPRING * data.squash;
		data.squash += data.squashSpeed;
		if (Math.abs(data.squash) < 0.004 && Math.abs(data.squashSpeed) < 0.004)
			data.squash = 0;
	}
	if (data.ouch > 0)
		data.ouch--;
}

// The block the others worry about: the fastest one that is moving, or null
function fastestBlock() {
	var best = null;
	var bestSpeed = 2;
	for (var b = world.GetBodyList(); b; b = b.GetNext()) {
		var data = b.GetUserData();
		if (data && data.type == "block") {
			var speed = b.GetLinearVelocity().Length();
			if (speed > bestSpeed) {
				bestSpeed = speed;
				best = b;
			}
		}
	}
	return best;
}

// The ball the blocks look at: the fastest one that is moving, or null
function fastestBall() {
	var best = null;
	var bestSpeed = 0.5;
	for (var b = world.GetBodyList(); b; b = b.GetNext()) {
		var data = b.GetUserData();
		if (data && data.type == "ball") {
			var speed = b.GetLinearVelocity().Length();
			if (speed > bestSpeed) {
				bestSpeed = speed;
				best = b.GetPosition();
			}
		}
	}
	return best;
}

function roundedRect(ctx, x, y, width, height, radius) {
	ctx.beginPath();
	ctx.moveTo(x + radius, y);
	ctx.arcTo(x + width, y, x + width, y + height, radius);
	ctx.arcTo(x + width, y + height, x, y + height, radius);
	ctx.arcTo(x, y + height, x, y, radius);
	ctx.arcTo(x, y, x + width, y, radius);
	ctx.closePath();
}

function drawBlock(body, data, watched, falling) {
	var position = body.GetPosition();
	var angle = body.GetAngle();
	var velocity = body.GetLinearVelocity();
	var now = Date.now() + (data.faceOffset || 0);

	var mood = "idle";
	if (data.ouch > 0)
		mood = "ouch";
	else if (Math.abs(body.GetAngularVelocity()) > 4)
		mood = "dizzy";
	else if (velocity.Length() > 2)
		mood = "scared";
	else if (celebrating > 0)
		mood = "happy";
	else if (falling && falling !== body) {
		// One of the others is falling: it cannot take its eyes off it
		mood = "worried";
		watched = falling.GetPosition();
	}

	// Where the eyes look, in the block's own frame (it may be tilted)
	var gazeX = Math.sin(now / 1700);
	var gazeY = 0.4 * Math.sin(now / 2300);
	if (mood == "dizzy") {
		gazeX = Math.cos(now / 70);
		gazeY = Math.sin(now / 70);
	} else if (watched) {
		var dx = watched.x - position.x;
		var dy = watched.y - position.y;
		var distance = Math.sqrt(dx * dx + dy * dy) || 1;
		gazeX = (dx * Math.cos(angle) + dy * Math.sin(angle)) / distance;
		gazeY = (-dx * Math.sin(angle) + dy * Math.cos(angle)) / distance;
	}
	var blink = mood == "idle" && now % 3400 < 140;

	var ctx = context;
	ctx.save();
	ctx.translate(position.x * SCALE, position.y * SCALE);
	// It jumps for joy, each one at its own moment (only the drawing moves)
	var joy = mood == "happy" ? Math.abs(Math.sin(now / 130)) : 0;
	if (joy)
		ctx.translate(0, -4.5 * joy);
	// Jelly: thinner along the blow and fatter across it, keeping its volume
	if (data.squash) {
		var along = 1 - Math.max(-JELLY_MAX, Math.min(JELLY_MAX, data.squash));
		ctx.rotate(data.squashAngle);
		ctx.scale(along, 1 / along);
		ctx.rotate(-data.squashAngle);
	}
	ctx.rotate(angle);

	// Body
	var fill = ctx.createLinearGradient(0, -15, 0, 15);
	fill.addColorStop(0, "#FFC02E");
	fill.addColorStop(1, "#F08A00");
	roundedRect(ctx, -14.4, -14.4, 28.8, 28.8, 4.5);
	ctx.fillStyle = fill;
	ctx.fill();
	ctx.lineWidth = 1.2;
	ctx.strokeStyle = "#B85F00";
	ctx.stroke();
	// Light along the top, a few freckles
	roundedRect(ctx, -11.5, -12.6, 23, 3.6, 1.8);
	ctx.fillStyle = "rgba(255, 240, 170, 0.6)";
	ctx.fill();
	ctx.fillStyle = "rgba(190, 90, 0, 0.45)";
	var freckles = [-11, 1, -9.5, 8, -11.5, 11, 11, 2, 10, 11.5, -4, 12.5];
	for (var i = 0; i < freckles.length; i += 2) {
		ctx.beginPath();
		ctx.arc(freckles[i], freckles[i + 1], 0.8, 0, Math.PI * 2);
		ctx.fill();
	}

	// Eyes
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	for (var side = -1; side <= 1; side += 2) {
		var ex = side * 5.6;
		var ey = -3.6;
		if (mood == "ouch") {
			// Shut tight: > <
			ctx.beginPath();
			ctx.moveTo(ex - side * 3, ey - 2.8);
			ctx.lineTo(ex + side * 1.8, ey);
			ctx.lineTo(ex - side * 3, ey + 2.8);
			ctx.lineWidth = 1.8;
			ctx.strokeStyle = "#3A1A00";
			ctx.stroke();
			continue;
		}
		if (mood == "happy") {
			// Shut with joy: ^ ^
			ctx.beginPath();
			ctx.arc(ex, ey + 1.6, 3.6, Math.PI * 1.12, Math.PI * 1.88);
			ctx.lineWidth = 1.9;
			ctx.strokeStyle = "#3A1A00";
			ctx.stroke();
			continue;
		}
		if (blink) {
			ctx.beginPath();
			ctx.moveTo(ex - 3.6, ey);
			ctx.lineTo(ex + 3.6, ey);
			ctx.lineWidth = 1.8;
			ctx.strokeStyle = "#3A1A00";
			ctx.stroke();
			continue;
		}
		var eye = mood == "scared" ? 5.2 : (mood == "worried" ? 5 : 4.6);
		var pupil = mood == "scared" ? 1.5 : (mood == "worried" ? 1.8 : 2.2);
		if (mood == "worried") {
			// Eyebrows up in the middle
			ctx.beginPath();
			ctx.moveTo(ex - side * 2.4, ey - 7.9);
			ctx.lineTo(ex + side * 3.2, ey - 6.2);
			ctx.lineWidth = 1.5;
			ctx.strokeStyle = "#8A4A00";
			ctx.stroke();
		}
		ctx.beginPath();
		ctx.arc(ex, ey, eye, 0, Math.PI * 2);
		ctx.fillStyle = "#FFFFFF";
		ctx.fill();
		ctx.lineWidth = 0.9;
		ctx.strokeStyle = "#8A4A00";
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(ex + gazeX * (eye - pupil - 0.9), ey + gazeY * (eye - pupil - 0.9), pupil, 0, Math.PI * 2);
		ctx.fillStyle = "#1A0E00";
		ctx.fill();
	}

	// Mouth
	ctx.lineWidth = 1.1;
	ctx.strokeStyle = "#7A0C10";
	if (mood == "scared") {
		// A scream
		ctx.beginPath();
		ctx.ellipse(0, 7.6, 4.6, 4.8, 0, 0, Math.PI * 2);
		ctx.fillStyle = "#9E1015";
		ctx.fill();
		ctx.stroke();
		ctx.beginPath();
		ctx.ellipse(0, 10, 2.6, 1.8, 0, 0, Math.PI * 2);
		ctx.fillStyle = "#E8555A";
		ctx.fill();
	} else if (mood == "ouch") {
		// Clenched teeth
		roundedRect(ctx, -7, 4.6, 14, 5.4, 1.6);
		ctx.fillStyle = "#FFFFFF";
		ctx.fill();
		ctx.stroke();
		ctx.beginPath();
		for (var t = -3.5; t <= 3.5; t += 3.5) {
			ctx.moveTo(t, 4.6);
			ctx.lineTo(t, 10);
		}
		ctx.moveTo(-7, 7.3);
		ctx.lineTo(7, 7.3);
		ctx.lineWidth = 0.8;
		ctx.stroke();
	} else if (mood == "happy") {
		// A big open laugh, and two little hands that clap under it
		ctx.beginPath();
		ctx.arc(0, 4.6, 6.4, 0, Math.PI);
		ctx.closePath();
		ctx.fillStyle = "#9E1015";
		ctx.fill();
		ctx.stroke();
		ctx.beginPath();
		ctx.ellipse(0, 9.2, 3.2, 1.6, 0, 0, Math.PI * 2);
		ctx.fillStyle = "#E8555A";
		ctx.fill();
		roundedRect(ctx, -4.6, 4.6, 9.2, 2, 0.8);
		ctx.fillStyle = "#FFFFFF";
		ctx.fill();
		var apart = 1.6 + 4.2 * Math.abs(Math.sin(now / 95));
		for (var hand = -1; hand <= 1; hand += 2) {
			ctx.beginPath();
			ctx.arc(hand * (apart + 2.4), 12.6, 2.6, 0, Math.PI * 2);
			ctx.fillStyle = "#FFB52A";
			ctx.fill();
			ctx.lineWidth = 1;
			ctx.strokeStyle = "#B85F00";
			ctx.stroke();
		}
	} else if (mood == "worried") {
		// A small "oh"
		ctx.beginPath();
		ctx.ellipse(0, 7.8, 2.6, 3, 0, 0, Math.PI * 2);
		ctx.fillStyle = "#9E1015";
		ctx.fill();
		ctx.stroke();
	} else if (mood == "dizzy") {
		// A wavy line
		ctx.beginPath();
		ctx.moveTo(-6, 8);
		ctx.quadraticCurveTo(-3, 5, 0, 8);
		ctx.quadraticCurveTo(3, 11, 6, 8);
		ctx.lineWidth = 1.7;
		ctx.stroke();
	} else {
		// The wide grin of the original, breathing a little
		var open = 6.4 + 0.7 * Math.sin(now / 520);
		roundedRect(ctx, -8.2, 4, 16.4, open, 2.4);
		ctx.fillStyle = "#C4161C";
		ctx.fill();
		ctx.stroke();
		roundedRect(ctx, -7, 4.7, 14, 2.5, 1);
		ctx.fillStyle = "#FFFFFF";
		ctx.fill();
	}
	ctx.restore();
}

// The launcher is not an object: it is a glowing pad where the next ball
// waits, and while the player pulls, an elastic strand of the ball's own
// colour that stretches from the pad to the ball and heats up with the power.

// From the yellow of the ball to a hot orange, as "r, g, b"
function powerColour(power) {
	var r = 255;
	var g = Math.round(210 - 125 * power);
	var b = Math.round(30 + 10 * power);
	return r + ", " + g + ", " + b;
}

// The pad: a soft glow and a ring that breathes. With power, the ring fills
// up clockwise in the colour of the shot.
function drawPad(cx, cy, power) {
	var breath = power === null ? Math.sin(Date.now() / 450) : 0;
	var radius = PAD_RADIUS + 1.2 * breath;

	context.save();
	var glow = context.createRadialGradient(cx, cy, 4, cx, cy, radius + 9);
	glow.addColorStop(0, "rgba(255, 255, 255, 0.6)");
	glow.addColorStop(0.7, "rgba(255, 255, 255, 0.22)");
	glow.addColorStop(1, "rgba(255, 255, 255, 0)");
	context.fillStyle = glow;
	context.beginPath();
	context.arc(cx, cy, radius + 9, 0, Math.PI * 2);
	context.fill();

	context.lineWidth = 2.5;
	context.strokeStyle = "rgba(255, 255, 255, " + (0.75 + 0.15 * breath) + ")";
	context.beginPath();
	context.arc(cx, cy, radius, 0, Math.PI * 2);
	context.stroke();

	if (power !== null) {
		context.lineWidth = 3.5;
		context.lineCap = 'round';
		context.strokeStyle = "rgb(" + powerColour(power) + ")";
		context.beginPath();
		context.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * power);
		context.stroke();
	}
	context.restore();
}

// At rest: the pad and, if there is a ball left to launch, that ball on it
function drawLauncherAtRest() {
	var cx = ball.CenterX * SCALE;
	var cy = ball.CenterY * SCALE;
	drawPad(cx, cy, null);
	if (launchedBalls < MAX_BALLS && !debug) {
		// It breathes while it waits
		var breath = Math.sin(Date.now() / 450);
		drawGota(context, cx, cy, {
			squash : 0.06 + 0.06 * breath,
			squashAngle : Math.PI / 2,
			blink : blinking(0)
		});
	}
}

// While dragging: the pad with its power ring, the dotted line of the flight,
// the elastic strand and the ball pulled back
function drawSling() {
	var shot = launchVelocity();
	if (!shot) {
		drawLauncherAtRest();
		return;
	}

	var cx = ball.CenterX * SCALE;
	var cy = ball.CenterY * SCALE;
	var speed = Math.sqrt(shot.x * shot.x + shot.y * shot.y);
	// Unit vector of the launch, and its perpendicular
	var ux = shot.x / speed;
	var uy = shot.y / speed;
	var nx = -uy;
	var ny = ux;

	// The ball goes back, away from where it will fly
	var stretch = shot.power * MAX_STRETCH;
	var bx = cx - ux * stretch;
	var by = cy - uy * stretch;

	drawPad(cx, cy, shot.power);

	// Dotted line: the same arithmetic as Box2D (speed first, then position)
	var x = ball.CenterX;
	var y = ball.CenterY;
	var vx = shot.x;
	var vy = shot.y;
	var obstacles = solidBodies();
	var travelled = false;
	context.save();
	for (var i = 1; i <= PREVIEW_STEPS; i++) {
		vy += GRAVITY * STEP;
		x += vx * STEP;
		y += vy * STEP;
		// The line goes into a portal and comes out of the other
		for (var k = 0; k < 2 && portals.length == 2 && !travelled; k++) {
			if ((x - portals[k].x) * (x - portals[k].x) + (y - portals[k].y) * (y - portals[k].y) < PORTAL_REACH * PORTAL_REACH) {
				x = portals[1 - k].x;
				y = portals[1 - k].y;
				travelled = true;
			}
		}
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

	// The strand: as wide as the ball where it holds it, a point at the pad,
	// and thinner in the middle the more it is stretched
	var colour = powerColour(shot.power);
	var waist = 8 - 5 * shot.power;
	var mx = (bx + cx) / 2;
	var my = (by + cy) / 2;
	context.save();
	var fill = context.createLinearGradient(bx, by, cx, cy);
	fill.addColorStop(0, "rgba(" + colour + ", 0.95)");
	fill.addColorStop(1, "rgba(" + colour + ", 0.35)");
	context.fillStyle = fill;
	context.beginPath();
	context.moveTo(bx + nx * 13, by + ny * 13);
	context.quadraticCurveTo(mx + nx * waist, my + ny * waist, cx + nx * 2, cy + ny * 2);
	context.lineTo(cx - nx * 2, cy - ny * 2);
	context.quadraticCurveTo(mx - nx * waist, my - ny * waist, bx - nx * 13, by - ny * 13);
	context.closePath();
	context.fill();

	// A halo of the same colour round the ball
	context.strokeStyle = "rgba(" + colour + ", 0.55)";
	context.lineWidth = 3 + 3 * shot.power;
	context.beginPath();
	context.arc(bx, by, 16.5, 0, Math.PI * 2);
	context.stroke();
	context.restore();

	// Pulled back: it stretches towards the pad and looks where it will fly
	if (!debug) {
		drawGota(context, bx, by, {
			stretch : 0.22 * shot.power,
			stretchAngle : Math.atan2(uy, ux),
			lookX : ux,
			lookY : uy,
			mood : "aim"
		});
	}
}

// Centres (in tiles) of everything a ball bounces on: walls, floors and blocks
function solidBodies() {
	var list = [];
	for (var b = world.GetBodyList(); b; b = b.GetNext()) {
		var data = b.GetUserData();
		if (data && data.type != "star" && data.type != "ball")
			list.push(b.GetPosition());
	}
	return list;
}

// Does a ball centred at (x, y) touch one of them, or leave the level?
function hitsSolid(list, x, y) {
	if (x < 0 || y < 0 || x > WIDTH / SCALE || y > HEIGHT / SCALE)
		return true;
	for (var i = 0; i < list.length; i++) {
		var dx = Math.max(Math.abs(x - list[i].x) - 0.5, 0);
		var dy = Math.max(Math.abs(y - list[i].y) - 0.5, 0);
		if (dx * dx + dy * dy < 0.25)
			return true;
	}
	return false;
}

// 3 stars with the first ball, 1 with the last one
function ratingNow() {
	return Math.max(1, Math.min(MAX_BALLS, MAX_BALLS - launchedBalls + 1));
}

// The last star has just been collected. The game goes on for CELEBRATE_STEPS
// (confetti, the blocks cheer) and then levelPassed() shows the panel. The
// result is saved now, in case the player leaves for the menu meanwhile.
const CELEBRATE_STEPS = 105;
var celebrating = 0;

function celebrate() {
	celebrating = CELEBRATE_STEPS;
	cancelDrag();
	// The best result is kept
	if (ratingNow() > getScore(LEVEL))
		setScore(LEVEL, ratingNow());
	confetti();
	playPassed();
}

function levelPassed() {
	stopLoop();
	cancelDrag();
	draw();

	// The stars of this attempt
	fillStars(document.getElementById("rating"), ratingNow());
	document.getElementById("passedLevel").style.visibility = '';
	document.getElementById("passedLevel_info").classList.add('info_move');
}

function levelFailed() {
	stopLoop();
	cancelDrag();
	draw();
	playFailed();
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
	return running && celebrating == 0 && launchedBalls < MAX_BALLS;
}

// From a position of the page to the pixels of the canvas, whatever its size on screen
function canvasPoint(clientX, clientY) {
	var rect = canvasDebug.getBoundingClientRect();
	if (!rect.width || !rect.height)
		return null;
	return {
		x : (clientX - rect.left) * WIDTH / rect.width,
		y : (clientY - rect.top) * HEIGHT / rect.height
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
	if (dragActive && canLaunch()) {
		var shot = launchVelocity();
		playStretch(shot ? shot.power : 0);
	}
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
	stretchNotch = 0;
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
		type : "ball",
		// Each one blinks at its own moment
		blinkOffset : launchedBalls * 900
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
	if (shot) {
		launchBall(shot.x, shot.y);
		playLaunch(shot.power);
	}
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
	var scale = Math.min(viewWidth / WIDTH, (viewHeight - HEAD_HEIGHT) / HEIGHT);
	if (!(scale > 0))
		return;
	var width = Math.floor(WIDTH * scale);
	var height = Math.floor(HEIGHT * scale);

	stage.style.width = width + "px";
	stage.style.height = (height + HEAD_HEIGHT) + "px";
	stage.style.left = Math.round((viewWidth - width) / 2) + "px";
	stage.style.top = Math.round((viewHeight - height - HEAD_HEIGHT) / 2) + "px";

	// As many pixels as the screen has, in steps of a quarter so it rarely changes
	var wanted = scale * (window.devicePixelRatio || 1);
	wanted = Math.max(1, Math.min(MAX_RESOLUTION, Math.ceil(wanted * 4) / 4));
	if (wanted != resolution)
		setResolution(wanted);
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
addSky();
requestFrame.call(window, screensFrame);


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
