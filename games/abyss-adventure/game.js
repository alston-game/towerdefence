const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const startButton = document.getElementById("startButton");
const classData = {
  warrior: {
    name: "劍士",
    description: "擅長近距離戰鬥，擁有較高的生命與防禦能力。",
    maxHP: 150,
    maxMP: 60,
    attack: 15,
    defense: 12,
    speed: 210,
    weapon: "長劍",
    bodyColor: "#5276a8",
    hairColor: "#30243e",
    weaponColor: "#dce8f5"
  },

  mage: {
    name: "法師",
    description: "操縱魔法力量，擁有強大的遠距離攻擊能力。",
    maxHP: 90,
    maxMP: 150,
    attack: 20,
    defense: 4,
    speed: 195,
    weapon: "魔法杖",
    bodyColor: "#8052b5",
    hairColor: "#29213d",
    weaponColor: "#c59cff"
  },

  ranger: {
    name: "遊俠",
    description: "擅長遠程攻擊，移動靈活，能快速應對敵人。",
    maxHP: 110,
    maxMP: 100,
    attack: 17,
    defense: 7,
    speed: 235,
    weapon: "長弓",
    bodyColor: "#3d8960",
    hairColor: "#302b24",
    weaponColor: "#c7a36b"
  }
};

let selectedClass = "warrior";
let currentClass = null;

// 角色動畫設定
const animationConfig = {
  idle: {
    frames: 1,
    speed: 1
  },

  walk: {
    frames: 4,
    speed: 8
  }
};

// 四方向在 Sprite Sheet 中的列順序
const directionRows = {
  up: 0,
  right: 1,
  down: 2,
  left: 3
};

// 各職業的動畫素材路徑
const spriteSources = {
  warrior: "assets/warrior-walk.png",
  mage: "assets/mage-walk.png",
  ranger: "assets/ranger-walk.png"
};

const spriteImages = {};

Object.entries(spriteSources).forEach(([job, path]) => {
  const image = new Image();

  image.onload = () => {
    spriteImages[job] = image;
  };

  image.onerror = () => {
    console.log(job + " 動畫素材尚未安裝，使用程式繪製角色。");
  };

  image.src = path;
});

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
  speed: 210,
  radius: 13,

  moving: false,
  facing: "down",

  animation: "idle",
  frame: 0,
  frameTimer: 0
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

function drawWarriorSword(x, y, facing, layer = "front") {
  const anchors = {
    up:    { x: 11, y: -17, angle: -Math.PI / 2 },
    right: { x: 13, y: -9, angle: 0 },
    down:  { x: -11, y: -9, angle: Math.PI / 2 },
    left:  { x: -13, y: -9, angle: Math.PI }
  };

  const hand = anchors[facing] || anchors.down;

  ctx.save();
  ctx.translate(x + hand.x, y + hand.y);
  ctx.rotate(hand.angle);

  // 劍柄：深色包覆與金屬末端
  ctx.fillStyle = "#49352b";
  ctx.fillRect(-7, -2, 12, 4);

  ctx.fillStyle = "#c49a53";
  ctx.fillRect(-8, -3, 3, 6);

  // 護手
  ctx.fillStyle = "#aebdca";
  ctx.fillRect(3, -7, 3, 14);

  ctx.fillStyle = "#edf5ff";
  ctx.fillRect(4, -6, 2, 12);

  // 筆直的金屬劍身
  ctx.fillStyle = "#899baa";
  ctx.beginPath();
  ctx.moveTo(6, -3);
  ctx.lineTo(34, -2);
  ctx.lineTo(39, 0);
  ctx.lineTo(34, 2);
  ctx.lineTo(6, 3);
  ctx.closePath();
  ctx.fill();

  // 劍身中央金屬高光
  ctx.fillStyle = "#f0f6ff";
  ctx.beginPath();
  ctx.moveTo(7, -1);
  ctx.lineTo(35, -1);
  ctx.lineTo(39, 0);
  ctx.lineTo(7, 0);
  ctx.closePath();
  ctx.fill();

  // 劍身另一側的暗面
  ctx.strokeStyle = "#526578";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(7, 2);
  ctx.lineTo(34, 2);
  ctx.stroke();

  ctx.restore();
}

// 右手手甲覆蓋握柄，營造握劍效果
function drawWarriorSwordHand(x, y, facing) {
  const anchors = {
    up:    { x: 11, y: -17 },
    right: { x: 13, y: -9 },
    down:  { x: -11, y: -9 },
    left:  { x: -13, y: -9 }
  };

  const hand = anchors[facing] || anchors.down;

  ctx.save();
  ctx.translate(x + hand.x, y + hand.y);

  ctx.fillStyle = "#7890a8";
  ctx.beginPath();
  ctx.ellipse(0, 0, 4, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#dce8f5";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

function drawPlayer(x, y) {
  const data = currentClass || classData[selectedClass];
  const image = spriteImages[selectedClass];

  // 正式 Sprite Sheet 播放
  if (
    image &&
    image.complete &&
    image.naturalWidth >= 512 &&
    image.naturalHeight >= 512
  ) {
    const config = animationConfig[player.animation];
    const column = player.frame % config.frames;
    const row = directionRows[player.facing];

    const frameSize = 128;
    const displaySize = 64;

    // 面朝上時，先畫身後的劍
    if (selectedClass === "warrior" && player.facing === "up") {
      drawWarriorSword(x, y, player.facing);
    }
    // 繪製角色本體
    ctx.drawImage(
      image,
      column * frameSize, row * frameSize,
      frameSize, frameSize,
      x - displaySize / 2, y - displaySize * 0.75,
      displaySize, displaySize
    );
    // 其他方向的劍畫在角色前方
    if (selectedClass === "warrior" && player.facing !== "up") {
      drawWarriorSword(x, y, player.facing);
    }
    // 最後繪製右手手甲，覆蓋握柄
    if (selectedClass === "warrior") {
      drawWarriorSwordHand(x, y, player.facing);
    }

    // 劍士手持長劍
    if (selectedClass === "warrior") {
      const swordDirections = {
        up:    { x: -10, y: -2, angle: -Math.PI / 2 },
        right: { x: 10, y: 8, angle: 0 },
        down:  { x: 10, y: 2, angle: Math.PI / 2 },
        left:  { x: -10, y: 8, angle: Math.PI }
      };

      const sword = swordDirections[player.facing];

      ctx.save();
      ctx.translate(x + sword.x, y + sword.y);
      ctx.rotate(sword.angle);

      // 劍柄
      ctx.fillStyle = "#80552f";
      ctx.fillRect(-4, -2, 9, 4);

      // 劍格
      ctx.fillStyle = "#d6b66d";
      ctx.fillRect(3, -6, 3, 12);

      // 劍身
      ctx.fillStyle = "#dce8f5";
      ctx.beginPath();
      ctx.moveTo(6, -3);
      ctx.lineTo(27, 0);
      ctx.lineTo(6, 3);
      ctx.closePath();
      ctx.fill();

      // 劍身高光
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(8, -1);
      ctx.lineTo(24, 0);
      ctx.stroke();

      ctx.restore();
    }

    return;
  }

  // 方向設定
  const directions = {
    up:    { x: 0, y: -1 },
    down:  { x: 0, y: 1 },
    left:  { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };

  const dir = directions[player.facing] || directions.down;

  const bob = player.moving
    ? Math.sin(Date.now() / 90) * 2
    : Math.sin(Date.now() / 400);

  y += bob;

  // 角色陰影
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(x, y + 13, 13, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // 身體
  ctx.fillStyle = data.bodyColor;
  ctx.fillRect(x - 9, y - 5, 18, 22);

  // 頭部
  ctx.fillStyle = "#e4c6a4";
  ctx.beginPath();
  ctx.arc(x, y - 13, 9, 0, Math.PI * 2);
  ctx.fill();

  // 頭髮
  ctx.fillStyle = data.hairColor;
  ctx.beginPath();
  ctx.arc(x, y - 17, 9, Math.PI, Math.PI * 2);
  ctx.fill();

  // 臉部方向
  if (player.facing === "down") {
    // 面向下方：顯示雙眼
    ctx.fillStyle = "#30243e";
    ctx.fillRect(x - 4, y - 12, 2, 2);
    ctx.fillRect(x + 2, y - 12, 2, 2);
  }

  if (player.facing === "up") {
    // 面向上方：以頭髮和後腦勺呈現
    ctx.fillStyle = data.hairColor;
    ctx.beginPath();
    ctx.arc(x, y - 18, 8, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  if (player.facing === "left") {
    ctx.fillStyle = "#30243e";
    ctx.fillRect(x - 7, y - 14, 2, 3);
  }

  if (player.facing === "right") {
    ctx.fillStyle = "#30243e";
    ctx.fillRect(x + 5, y - 14, 2, 3);
  }

  // 職業武器：依面向旋轉
  ctx.save();
  ctx.translate(x, y);

  const angle = Math.atan2(dir.y, dir.x);
  ctx.rotate(angle);

  if (selectedClass === "warrior") {
    // 長劍
    ctx.strokeStyle = data.weaponColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(8, -5);
    ctx.lineTo(23, -5);
    ctx.stroke();

    ctx.strokeStyle = "#80613c";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(7, -9);
    ctx.lineTo(7, -1);
    ctx.stroke();
  }

  if (selectedClass === "mage") {
    // 魔法杖
    ctx.strokeStyle = data.weaponColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(24, 0);
    ctx.stroke();

    ctx.fillStyle = "#d6a5ff";
    ctx.beginPath();
    ctx.arc(25, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (selectedClass === "ranger") {
    // 長弓
    ctx.strokeStyle = data.weaponColor;
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    ctx.arc(12, 0, 12, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();

    ctx.strokeStyle = "#e8d9b9";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(12, -12);
    ctx.lineTo(12, 12);
    ctx.stroke();
  }

  ctx.restore();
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

function updatePlayerAnimation(deltaTime, dx, dy) {
  const isMoving = Math.hypot(dx, dy) > 0.05;

  const nextAnimation = isMoving ? "walk" : "idle";

  player.moving = isMoving;

  // 動畫狀態改變時，重設影格
  if (player.animation !== nextAnimation) {
    player.animation = nextAnimation;
    player.frame = 0;
    player.frameTimer = 0;
  }

  // 判斷角色面向
  if (isMoving) {
    if (Math.abs(dx) > Math.abs(dy)) {
      player.facing = dx > 0 ? "right" : "left";
    } else {
      player.facing = dy > 0 ? "down" : "up";
    }
  }

  // 停止時固定第一格
  if (!isMoving) {
    player.frame = 0;
    player.frameTimer = 0;
    return;
  }

  // 播放四格行走動畫
  const config = animationConfig.walk;
  const frameDuration = 1 / config.speed;

  player.frameTimer += deltaTime;

  while (player.frameTimer >= frameDuration) {
    player.frameTimer -= frameDuration;
    player.frame = (player.frame + 1) % config.frames;
  }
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

  updatePlayerAnimation(deltaTime, dx, dy);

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

function updateClassDetails() {
  const data = classData[selectedClass];

  document.getElementById("class-name").textContent = data.name;

  document.getElementById("class-description").textContent =
    data.description;

  document.getElementById("class-stats").innerHTML = `
    <span>生命 HP：${data.maxHP}</span>
    <span>魔力 MP：${data.maxMP}</span>
    <span>攻擊力：${data.attack}</span>
    <span>防禦力：${data.defense}</span>
    <span>移動速度：${data.speed}</span>
  `;

  document.getElementById("class-weapon").textContent =
    "初始武器：" + data.weapon;

  document.querySelectorAll(".class-card").forEach(card => {
    card.classList.toggle(
      "selected",
      card.dataset.class === selectedClass
    );
  });
}

document.querySelectorAll(".class-card").forEach(card => {
  card.addEventListener("click", () => {
    selectedClass = card.dataset.class;
    updateClassDetails();
  });
});

updateClassDetails();

function startGame() {
  if (gameStarted) return;

  currentClass = { ...classData[selectedClass] };

  player.speed = currentClass.speed;
  player.moving = false;
  player.facing = "down";
  player.animation = "idle";
  player.frame = 0;
  player.frameTimer = 0;

  // 從各職業資料初始化角色位置
  player.x = world.width / 2;
  player.y = world.height / 2;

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
