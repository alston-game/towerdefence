
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const startButton = document.getElementById("startButton");
const gameMenu = document.getElementById("game-menu");

let gameStarted = false;
let animationId = null;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;

  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (gameStarted) {
    drawForest();
  } else {
    drawTitleScreen();
  }
}

function drawTitleScreen() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  ctx.clearRect(0, 0, width, height);

  const gradient = ctx.createLinearGradient(
    0, 0, width, height
  );

  gradient.addColorStop(0, "#263b43");
  gradient.addColorStop(0.5, "#142b32");
  gradient.addColorStop(1, "#080d1c");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#b7c8bb";
  ctx.font = "bold 24px Arial";
  ctx.textAlign = "center";
  ctx.fillText(
    "迷霧森林",
    width / 2,
    height / 2
  );

  ctx.font = "14px Arial";
  ctx.fillStyle = "#829b91";
  ctx.fillText(
    "THE MISTY FOREST",
    width / 2,
    height / 2 + 30
  );
}

function drawForest() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  ctx.clearRect(0, 0, width, height);

  // 森林背景
  const gradient = ctx.createLinearGradient(
    0, 0, 0, height
  );

  gradient.addColorStop(0, "#263f3b");
  gradient.addColorStop(0.55, "#182f2c");
  gradient.addColorStop(1, "#101d20");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // 地面
  ctx.fillStyle = "#263c32";
  ctx.fillRect(
    0,
    height * 0.58,
    width,
    height * 0.42
  );

  // 森林中的樹木
  const trees = [
    [0.12, 0.25, 1],
    [0.28, 0.18, 0.8],
    [0.78, 0.2, 1.1],
    [0.92, 0.32, 0.9],
    [0.08, 0.72, 0.75],
    [0.88, 0.75, 0.8]
  ];

  trees.forEach(([x, y, scale]) => {
    drawTree(
      width * x,
      height * y,
      scale * Math.min(width, height) / 180
    );
  });

  // 森林道路
  ctx.beginPath();
  ctx.moveTo(width * 0.42, height);
  ctx.quadraticCurveTo(
    width * 0.58,
    height * 0.65,
    width * 0.48,
    height * 0.35
  );

  ctx.strokeStyle = "#766b50";
  ctx.lineWidth = Math.max(35, width * 0.07);
  ctx.stroke();

  // 霧氣
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = `rgba(190, 210, 200, ${0.025 + i * 0.008})`;
    ctx.beginPath();
    ctx.ellipse(
      width * (0.15 + i * 0.18),
      height * (0.35 + (i % 2) * 0.3),
      width * 0.16,
      height * 0.08,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // 玩家暫時位置
  drawPlayer(width / 2, height * 0.72);
}

function drawTree(x, y, size) {
  ctx.fillStyle = "#18231f";
  ctx.fillRect(
    x - size * 0.12,
    y,
    size * 0.24,
    size * 0.8
  );

  ctx.fillStyle = "#315346";

  ctx.beginPath();
  ctx.arc(
    x,
    y - size * 0.12,
    size * 0.48,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.fillStyle = "#426b55";

  ctx.beginPath();
  ctx.arc(
    x - size * 0.16,
    y - size * 0.22,
    size * 0.27,
    0,
    Math.PI * 2
  );
  ctx.fill();
}

function drawPlayer(x, y) {
  // 角色陰影
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(
    x,
    y + 13,
    13,
    6,
    0,
    0,
    Math.PI * 2
  );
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

function gameLoop() {
  if (!gameStarted) return;

  drawForest();

  animationId = requestAnimationFrame(gameLoop);
}

function startGame() {
  if (gameStarted) return;

  gameStarted = true;
  gameMenu.style.display = "none";

  gameLoop();
}

startButton.addEventListener("click", startGame);

window.addEventListener("resize", resizeCanvas);

resizeCanvas();
