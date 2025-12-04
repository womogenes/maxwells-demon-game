const $ = document.querySelector.bind(document);

// function setup() {
//   const canvas = createCanvas(800, 600);
//   canvas.parent($('main'));

//   noStroke();
//   fill(255);
// }

// function draw() {
//   background(0);
// }

const WIDTH = 800;
const HEIGHT = 600;
const WALL_SIZE = 20;
const NUM_BALLS = 1000;

// module aliases
const { Engine, Events, Vector, Render, Runner, Bodies, Body, Composite } =
  Matter;

// create an engine
const engine = Engine.create({
  gravity: { scale: 0 },
  constraintIterations: 2,
  positionIterations: 10,
  velocityIterations: 10,
});

// create a renderer
const render = Render.create({
  element: $('main'),
  engine: engine,
  options: {
    wireframes: false,
    wireframeStrokeStyle: '#00000000',
    background: '#ffffff',
    width: WIDTH,
    height: HEIGHT,
  },
});

// Create initial set of balls
const minSpeed = 0.1;
const speedThresh = 1;
const maxSpeed = 2;

const balls = [];
for (let i = 0; i < NUM_BALLS; i++) {
  // const x = Math.random() * (WIDTH / 2 - WALL_SIZE * 2) + WALL_SIZE;
  // const y = Math.random() * (HEIGHT - WALL_SIZE * 2) + WALL_SIZE;

  const x = Math.random() * (WIDTH - WALL_SIZE * 2) + WALL_SIZE;
  const y = Math.random() * (HEIGHT - WALL_SIZE * 2) + WALL_SIZE;

  const speed = Math.random() * (maxSpeed - minSpeed) + minSpeed;

  const ball = Bodies.circle(x, y, 5, {
    frictionAir: 0,
    restitution: 1,
    friction: 0,
    frictionStatic: 0,
    collisionFilter: {
      group: -1,
      category: 1,
      mask: 1,
    },
    render: {
      fillStyle: speed > speedThresh ? '#db5b3b' : '#5390db',
    },
  });

  const theta = Math.random() * (2 * Math.PI);

  Body.setVelocity(ball, {
    x: Math.cos(theta) * speed,
    y: Math.sin(theta) * speed,
  });

  balls.push(ball);
}

const wallOpts = {
  isStatic: true,
  restitution: 1,
  friction: 0,
  frictionStatic: 0,
  collisionFilter: {
    group: 0,
    category: 1,
    mask: 1,
  },
  inertia: Infinity,
  render: {
    fillStyle: '#d0d0d0',
  },
};
const walls = [
  Bodies.rectangle(
    WIDTH / 2,
    HEIGHT - WALL_SIZE / 2,
    WIDTH,
    WALL_SIZE,
    wallOpts
  ),
  Bodies.rectangle(WIDTH / 2, WALL_SIZE / 2, WIDTH, WALL_SIZE, wallOpts),
  Bodies.rectangle(WALL_SIZE / 2, HEIGHT / 2, WALL_SIZE, HEIGHT, wallOpts),
  Bodies.rectangle(
    WIDTH - WALL_SIZE / 2,
    HEIGHT / 2,
    WALL_SIZE,
    HEIGHT,
    wallOpts
  ),
  Bodies.rectangle(WIDTH / 2, HEIGHT / 4 - 10, WALL_SIZE, HEIGHT / 2, wallOpts),
  Bodies.rectangle(
    WIDTH / 2,
    (HEIGHT * 3) / 4 + 10,
    WALL_SIZE,
    HEIGHT / 2,
    wallOpts
  ),
];
const block = Bodies.rectangle(
  WIDTH / 2,
  HEIGHT / 2,
  WALL_SIZE,
  WALL_SIZE,
  wallOpts
);

Events.on(engine, 'collisionStart', (event) => {
  event.pairs.forEach((pair) => {
    const { bodyA, bodyB, collision } = pair;

    // identify the wall and the ball
    const wall = bodyA.collision?.group === 0 ? bodyA : bodyB;
    if (!wall) return;

    const ball = wall === bodyA ? bodyB : bodyA;
    if (!ball || !ball.position || !ball.velocity) return;

    const n = collision.normal; // normal vector (unit vector)
    const v = ball.velocity;

    // reflect v: v' = v - 2*(v·n)*n
    const dot = Vector.dot(v, n);
    const rx = v.x - 2 * dot * n.x;
    const ry = v.y - 2 * dot * n.y;

    Body.setVelocity(ball, { x: rx, y: ry });

    // small nudge out of the wall to prevent solver from re-correcting next frame
    Body.translate(ball, { x: n.x * 0.5, y: n.y * 0.5 });
  });
});

// add all of the bodies to the world
Composite.add(engine.world, [...balls, ...walls, block]);

// run the renderer
Render.run(render);

// create runner
const runner = Runner.create();

// run the engine
Runner.run(runner, engine);

window.setInterval(() => {
  let counts = [
    [0, 0],
    [0, 0],
  ];

  for (let ball of balls) {
    // console.log(ball.position);
    let colorIdx;
    if (ball.render.fillStyle == '#db5b3b') {
      colorIdx = 0;
    } else {
      colorIdx = 1;
    }
    let posIdx = ball.position.x < WIDTH / 2 ? 0 : 1;
    counts[colorIdx][posIdx]++;
  }

  let score = counts[0][1] + counts[1][0];
  // $('#entropy-counter').innerText = JSON.stringify(counts);
  $('#entropy-counter').innerText = `Score: ${score}/${NUM_BALLS}`;
}, 100);

let blocked = true;

window.onkeydown = (e) => {
  console.log(e.key);

  if (blocked) {
    Composite.remove(engine.world, [block]);
    blocked = false;
  } else {
    Composite.add(engine.world, block);
    blocked = true;
  }
};
