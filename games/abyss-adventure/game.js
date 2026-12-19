const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const startButton = document.getElementById("startButton");
const gameMenu = document.getElementById("game-menu");

canvas.style.touchAction = "none";

let gameStarted = false;
let lastTime = 0;

const world = {
  width: 2400,
  height: 1800
};

const player = {
  x: 1200,
  y: 900,
  speed: 230,
  radius: 13
};

const camera = { x: 0, y: 0 };

const keys = {};
const joystick = {
  active: false,
  pointerId: null,
  dx: 0,
  dy: 0,
  baseX: 85,
  baseY: 0,
  knobX: 0,
  knobY: 0,
  radius: 48
};

const trees = [];

for (let i = 0; i < 100; i++) {
  const x = 100 + ((i * 197) % 2200);
  const y = 100 + ((i * 311) % 1600);

  trees.push({
    x,
    y,
    size: 35 + (i % 4) * 10
  });
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;

  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  joystick.baseY = rect.height - 85;

  if (gameStarted) {
    drawGame();
  } else {
    drawTitleScreen();
  }
}

function getSize() {
  return {
    width: canvas.clientWidth,
    height: canvas.clientHeight
  };
}

function drawTitleScreen() {
  const { width, height } = getSize();

  ctx.clearRect(0, 0, width, height);

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#263b43");
  gradient.addColorStop(0.5, "#142b32");
  gradient.addColorStop(1, "#080d1c");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.textAlign = "center";
  ctx.fillStyle = "#b7c8bb";
  ctx.font = "bold 24px Arial";
  ctx.fillText("迷霧森林", width / 2, height / 2);

  ctx.font = "14px Arial";
  ctx.fillStyle = "#829b91";
  ctx.fillText("THE MISTY FOREST", width / 2, height / 2 + 30);
}

function drawTree(x, y, size) {
  ctx.fillStyle = "#18231f";
  ctx.fillRect(x - size * 0.12, y, size * 0.24, size * 0.8);

  ctx.fillStyle = "#315346";
  ctx.beginPath();
  ctx.arc(x, y - size * 0.12, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#426b55";
  ctx.beginPath();
  ctx.arc(x - size * 0.16, y - size * 0.22, size * 0.27, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(x, y) {
  // 角色陰影
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(x, y + 13, 13, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // 角色身體
  ctx.fillStyle = "#7358ad";
  ctx.fillRect(x - 9, y - 5, 18, 22);

  // 角色頭部
  ctx.fillStyle = "#e4c6a4";
  ctx.beginPath();
  ctx.arc(x, y - 13, 9, 0, Math.PI * 2);
  ctx.fill();

  // 頭髮
  ctx.fillStyle = "#30243e";
  ctx.beginPath();
  ctx.arc(x, y - 17, 9, Math.PI, Math.PI * 2);
  ctx.fill();
}

function drawJoystick() {
  const { width, height } = getSize();

  joystick.baseX = 85;
  joystick.baseY = height - 85;

  const knobX = joystick.active
    ? joystick.knobX
    : joystick.baseX;

  const knobY = joystick.active
    ? joystick.knobY
    : joystick.baseY;

  ctx.globalAlpha = 0.65;

  ctx.beginPath();
  ctx.arc(
    joystick.baseX,
    joystick.baseY,
    joystick.radius,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = "#111827";
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = "#a58bd4";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(knobX, knobY, 22, 0, Math.PI * 2);
  ctx.fillStyle = "#b99aff";
  ctx.fill();

  ctx.strokeStyle = "#eee5ff";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.globalAlpha = 1;
}

function drawGame() {
  const { width, height } = getSize();

  ctx.clearRect(0, 0, width, height);

  // 森林背景
  ctx.fillStyle = "#20372e";
  ctx.fillRect(0, 0, width, height);

  // 計算鏡頭位置
  camera.x = Math.max(
    0,
    Math.min(
      player.x - width / 2,
      world.width - width
    )
  );

  camera.y = Math.max(
    0,
    Math.min(
      player.y - height / 2,
      world.height - height
    )
  );

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  // 地面
  ctx.fillStyle = "#293e32";
  ctx.fillRect(0, 0, world.width, world.height);

  // 森林道路
  ctx.beginPath();
  ctx.moveTo(1100, 1800);
  ctx.quadraticCurveTo(1450, 1100, 1150, 0);
  ctx.strokeStyle = "#766b50";
  ctx.lineWidth = 170;
  ctx.stroke();

  // 樹木
  trees.forEach(tree => {
    drawTree(tree.x, tree.y, tree.size);
  });

  // 玩家
  drawPlayer(player.x, player.y);

  ctx.restore();

  // 迷霧效果
  const mist = ctx.createLinearGradient(0, 0, 0, height);
  mist.addColorStop(0, "rgba(190,210,200,0.08)");
  mist.addColorStop(1, "rgba(190,210,200,0)");

  ctx.fillStyle = mist;
  ctx.fillRect(0, 0, width, height);

  // 操作提示
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "12px Arial";
  ctx.textAlign = "right";
  ctx.fillText("探索迷霧森林", width - 15, 25);

  drawJoystick();
}

function update(deltaTime) {
  let dx = 0;
  let dy = 0;

  if (keys["w"] || keys["arrowup"]) dy -= 1;
  if (keys["s"] || keys["arrowdown"]) dy += 1;
  if (keys["a"] || keys["arrowleft"]) dx -= 1;
  if (keys["d"] || keys["arrowright"]) dx += 1;

  dx += joystick.dx;
  dy += joystick.dy;

  const length = Math.hypot(dx, dy);

  if (length > 1) {
    dx /= length;
    dy /= length;
  }

  player.x += dx * player.speed * deltaTime;
  player.y += dy * player.speed * deltaTime;

  player.x = Math.max(
    player.radius,
    Math.min(world.width - player.radius, player.x)
  );

  player.y = Math.max(
    player.radius,
    Math.min(world.height - player.radius, player.y)
  );
}

function gameLoop(timestamp) {
  if (!gameStarted) return;

  const deltaTime = lastTime
    ? Math.min((timestamp - lastTime) / 1000, 0.05)
    : 0;

  lastTime = timestamp;

  update(deltaTime);
  drawGame();

  requestAnimationFrame(gameLoop);
}

function startGame() {
  if (gameStarted) return;

  gameStarted = true;
  gameMenu.style.display = "none";

  lastTime = 0;
  requestAnimationFrame(gameLoop);
}

function getPointerPosition(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };
}

canvas.addEventListener("pointerdown", event => {
  if (!gameStarted || joystick.active) return;

  const pos = getPointerPosition(event);

  const distance = Math.hypot(
    pos.x - joystick.baseX,
    pos.y - joystick.baseY
  );

  if (distance <= joystick.radius + 25) {
    joystick.active = true;
    joystick.pointerId = event.pointerId;

    canvas.setPointerCapture(event.pointerId);
    moveJoystick(pos);
  }
});

function moveJoystick(pos) {
  const dx = pos.x - joystick.baseX;
  const dy = pos.y - joystick.baseY;

  const distance = Math.hypot(dx, dy);
  const maxDistance = joystick.radius;

  const scale = distance > maxDistance
    ? maxDistance / distance
    : 1;

  joystick.knobX = joystick.baseX + dx * scale;
  joystick.knobY = joystick.baseY + dy * scale;

  joystick.dx = (joystick.knobX - joystick.baseX) / maxDistance;
  joystick.dy = (joystick.knobY - joystick.baseY) / maxDistance;
}

canvas.addEventListener("pointermove", event => {
  if (!joystick.active || event.pointerId !== joystick.pointerId) {
    return;
  }

  moveJoystick(getPointerPosition(event));
});

function releaseJoystick(event) {
  if (!joystick.active) return;
  if (event.pointerId !== joystick.pointerId) return;

  joystick.active = false;
  joystick.pointerId = null;
  joystick.dx = 0;
  joystick.dy = 0;
}

canvas.addEventListener("pointerup", releaseJoystick);
canvas.addEventListener("pointercancel", releaseJoystick);
canvas.addEventListener("lostpointercapture", () => {
  joystick.active = false;
  joystick.pointerId = null;
  joystick.dx = 0;
  joystick.dy = 0;
});

window.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();

  if (
    ["arrowup", "arrowdown", "arrowleft", "arrowright", " "]
      .includes(key)
  ) {
    event.preventDefault();
  }

  keys[key] = true;
});

window.addEventListener("keyup", event => {
  keys[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
  Object.keys(keys).forEach(key => {
    keys[key] = false;
  });

  joystick.active = false;
  joystick.pointerId = null;
  joystick.dx = 0;
  joystick.dy = 0;
});

startButton.addEventListener("click", startGame);
window.addEventListener("resize", resizeCanvas);

resizeCanvas();
