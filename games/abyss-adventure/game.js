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
  warriorCombat: "assets/warrior-combat.png",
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
  x: 1200, y: 900,
  hp: 150, maxHP: 150,
  mp: 60, maxMP: 60,
  
  level: 1, exp: 0, nextExp: 100,
  killCount: 0,

  isDead: false, deathTimer: 0,
  invincibleTimer: 0,
  
  speed: 210, radius: 13,

  moving: false,
  facing: "down",
  combatState: false,
  
  combatTimer: 0,
  attackCooldown: 0, attackEffectTimer: 0,

  animation: "idle",
  frame: 0, frameTimer: 0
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

const enemyData = {
  slime: {
    name: "腐化史萊姆",
    maxHP: 40,
    attack: 5,
    speed: 65,
    radius: 13,
    color: "#83a94c",
    exp: 15
  },
  wolf: {
    name: "深淵狼",
    maxHP: 70,
    attack: 9,
    speed: 115,
    radius: 15,
    color: "#765d91",
    exp: 25
  },
  goblin: {
    name: "腐化哥布林",
    maxHP: 110,
    attack: 12,
    speed: 80,
    radius: 16,
    color: "#a16b50",
    exp: 35
  }
};

const enemies = [];
const projectiles = [];// 遠距離攻擊投射物

function gainExperience(amount) {
  player.exp += amount;

  while (player.exp >= player.nextExp) {
    player.exp -= player.nextExp;
    player.level++;

    player.nextExp = Math.floor(player.nextExp * 1.35);

    // 升級時提高基本屬性
    currentClass.maxHP += 15;
    currentClass.attack += 2;
    currentClass.defense += 1;

    player.maxHP = currentClass.maxHP;
    player.hp = player.maxHP;

    currentClass.maxMP += 5;

    player.maxMP = currentClass.maxMP;
    player.mp = Math.min(player.mp + 5, player.maxMP);
  }
}

// 統一處理敵人受到傷害
function damageEnemy(enemy, damage, knockbackX = 0, knockbackY = 0) {
  if (enemy.dead) return;

  enemy.hp -= damage;
  enemy.hitFlash = 0.12;

  // 擊退
  enemy.x += knockbackX;
  enemy.y += knockbackY;

  // 敵人死亡
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.dead = true;

    player.killCount++;

    gainExperience(enemyData[enemy.type].exp);
  }
}

function respawnPlayer() {
  player.x = world.width / 2;
  player.y = world.height / 2;

  player.hp = player.maxHP;
  player.isDead = false;
  player.deathTimer = 0;

  player.invincibleTimer = 3;

  player.combatState = false;
  player.combatTimer = 0;

  player.moving = false;
  player.facing = "down";

  joystick.active = false;
  joystick.pointerId = null;
  joystick.dx = 0;
  joystick.dy = 0;
}

function spawnEnemy(type, x, y) {
  const data = enemyData[type];

  enemies.push({
    type,
    x,
    y,
    hp: data.maxHP,
    maxHP: data.maxHP,
    radius: data.radius,
    attackTimer: 0,
    hitFlash: 0,
    dead: false
  });
}

function spawnForestEnemies() {
  enemies.length = 0;

  spawnEnemy("slime", 1050, 720);
  spawnEnemy("slime", 1380, 650);
  spawnEnemy("slime", 950, 1100);

  spawnEnemy("wolf", 1450, 950);
  spawnEnemy("wolf", 1650, 1150);

  spawnEnemy("goblin", 800, 1300);
  spawnEnemy("goblin", 1550, 550);
}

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

function triggerBasicAttack() {
  if (!gameStarted) return;
  if (player.isDead) return;
  if (player.attackCooldown > 0) return;

  // 進入戰鬥狀態
  player.combatState = true;
  player.combatTimer = 5;
  // 攻擊冷卻
  player.attackCooldown = 0.45;
  // 攻擊特效
  player.attackEffectTimer = 0.22;

  const directions = {
    up:    { x: 0, y: -1 },
    down:  { x: 0, y: 1 },
    left:  { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };

  const dir = directions[player.facing] || directions.down;

  // 劍士：近距離揮劍
  if (selectedClass === "warrior") {
    enemies.forEach(enemy => {
      if (enemy.dead) return;

      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;
      const distance = Math.hypot(dx, dy);

      const dot = dx * dir.x + dy * dir.y;

      if (
        distance <= 65 + enemy.radius &&
        dot > 0 &&
        dot / Math.max(distance, 1) > 0.35
      ) {
        damageEnemy(enemy, currentClass.attack, dir.x * 18, dir.y * 18);
      }
    });
    return;
  }

  // 法師：魔法彈
  if (selectedClass === "mage") {
    projectiles.push({
      type: "magic",
      x: player.x + dir.x * 22, y: player.y + dir.y * 22,
      vx: dir.x * 420, vy: dir.y * 420,
      radius: 9,
      damage: currentClass.attack,
      life: 1.5
    });
  }

  // 遊俠：箭矢
  if (selectedClass === "ranger") {
    projectiles.push({
      type: "arrow",
      x: player.x + dir.x * 22, y: player.y + dir.y * 22,
      vx: dir.x * 560, vy: dir.y * 560,
      radius: 5,
      damage: currentClass.attack,
      life: 1.2
    });
  }
}

function drawSwordSlashEffect(x, y) {
  if (player.attackEffectTimer <= 0) return;

  const directions = {
    up: -Math.PI / 2,
    right: 0,
    down: Math.PI / 2,
    left: Math.PI
  };

  const angle = directions[player.facing] ?? Math.PI / 2;

  const progress = player.attackEffectTimer / 0.22;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.globalAlpha = Math.min(1, progress);

  ctx.strokeStyle = "#dceeff";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.arc(0, -9, 31, -0.85, 0.85);
  ctx.stroke();

  ctx.strokeStyle = "#8fc9ff";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.arc(0, -9, 25, -0.7, 0.7);
  ctx.stroke();

  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawEnemy(enemy) {
  if (enemy.dead) return;
  const data = enemyData[enemy.type];
  ctx.save();

  // 受擊閃白
  ctx.fillStyle = enemy.hitFlash > 0 ? "#ffffff" : data.color;

  // 敵人身體
  ctx.beginPath();
  ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
  ctx.fill();

  // 眼睛
  ctx.fillStyle = "#251c29";
  ctx.beginPath();
  ctx.arc(enemy.x - 5, enemy.y - 3, 2, 0, Math.PI * 2);
  ctx.arc(enemy.x + 5, enemy.y - 3, 2, 0, Math.PI * 2);
  ctx.fill();

  // 生命值背景
  const barWidth = 34;
  const barY = enemy.y - enemy.radius - 10;

  ctx.fillStyle = "#261c25";
  ctx.fillRect(enemy.x - barWidth / 2, barY, barWidth, 5);

  // 生命值
  ctx.fillStyle = "#e75c61";
  ctx.fillRect(enemy.x - barWidth / 2, barY, barWidth * Math.max(0, enemy.hp / enemy.maxHP), 5);
  ctx.restore();
}

// 更新遠距離投射物
function updateProjectiles(deltaTime) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const projectile = projectiles[i];

    projectile.x += projectile.vx * deltaTime;
    projectile.y += projectile.vy * deltaTime;

    projectile.life -= deltaTime;

    // 超出時間或地圖範圍
    if (
      projectile.life <= 0 ||
      projectile.x < 0 ||
      projectile.x > world.width ||
      projectile.y < 0 ||
      projectile.y > world.height
    ) {
      projectiles.splice(i, 1);
      continue;
    }
    let hit = false;
    // 碰撞判定
    for (const enemy of enemies) {
      if (enemy.dead) continue;

      const dx = enemy.x - projectile.x;
      const dy = enemy.y - projectile.y;

      const distance = Math.hypot(dx, dy);

      if (distance <= enemy.radius + projectile.radius) {
        damageEnemy(enemy, projectile.damage);

        hit = true;
        break;
      }
    }
    // 命中後移除投射物
    if (hit) {
      projectiles.splice(i, 1);
    }
  }
}

// 繪製遠距離投射物
function drawProjectiles() {
  projectiles.forEach(projectile => {
    ctx.save();

    if (projectile.type === "magic") {
      // 魔法彈外圍光芒
      ctx.shadowBlur = 16;
      ctx.shadowColor = "#bd75ff";
      ctx.fillStyle = "#a95cff";
      ctx.beginPath();
      ctx.arc(
        projectile.x,
        projectile.y,
        projectile.radius,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // 魔法彈核心
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#f1d9ff";
      ctx.beginPath();
      ctx.arc(
        projectile.x,
        projectile.y,
        3.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    if (projectile.type === "arrow") {
      // 箭矢依飛行方向旋轉
      const angle = Math.atan2(
        projectile.vy,
        projectile.vx
      );
      ctx.translate(projectile.x, projectile.y);
      ctx.rotate(angle);

      // 箭桿
      ctx.strokeStyle = "#d8b77c";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();

      // 箭頭
      ctx.fillStyle = "#e5e7eb";
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(6, -4);
      ctx.lineTo(6, 4);
      ctx.closePath();
      ctx.fill();

      // 箭尾
      ctx.strokeStyle = "#f1e2c9";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -4);
      ctx.lineTo(-7, 0);
      ctx.lineTo(-10, 4);
      ctx.stroke();
    }

    ctx.restore();
  });
}

function updateEnemies(deltaTime) {
  if (player.isDead) return;
  enemies.forEach(enemy => {
    if (enemy.dead) return;

    const data = enemyData[enemy.type];

    enemy.hitFlash = Math.max(0, enemy.hitFlash - deltaTime);

    enemy.attackTimer = Math.max(0, enemy.attackTimer - deltaTime);

    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const distance = Math.hypot(dx, dy);

    const attackRange = player.radius + enemy.radius + 8;

    // 接近玩家後停止追蹤並攻擊
    if (distance > attackRange && distance > 0) {
      enemy.x += dx / distance * data.speed * deltaTime;
      enemy.y += dy / distance * data.speed * deltaTime;
    } else if (enemy.attackTimer <= 0) {
      player.combatState = true;
      player.combatTimer = 5;
      if (player.invincibleTimer <= 0) {
        player.hp = Math.max(0, player.hp - data.attack);

        if (player.hp <= 0) {
          player.isDead = true;
          player.deathTimer = 3;

          joystick.active = false;
          joystick.pointerId = null;
          joystick.dx = 0;
          joystick.dy = 0;
        }
      }

      enemy.attackTimer = 1.2;
    }
  });

  // 移除已死亡敵人
  for (let i = enemies.length - 1; i >= 0; i--) {
    if (enemies[i].dead) {
      enemies.splice(i, 1);
    }
  }
}

function drawPlayer(x, y) {
  const data = currentClass || classData[selectedClass];
  const isWarriorCombat = selectedClass === "warrior" && player.combatState;

  const image = isWarriorCombat ? spriteImages.warriorCombat : spriteImages[selectedClass];
  
  // 正式角色 Sprite Sheet
  if (
    image &&
    image.complete &&
    image.naturalWidth > 0 &&
    image.naturalHeight > 0
  ) {
    const config = animationConfig[player.animation];
    const column = player.frame % config.frames;
    const row = directionRows[player.facing];

    // 戰鬥素材與一般素材的格子尺寸不同
    const frameWidth = isWarriorCombat
      ? image.naturalWidth / 4
      : 128;

    const frameHeight = isWarriorCombat
      ? image.naturalHeight / 4
      : 128;

    // 戰鬥素材保持 3:2 比例，不拉伸
    const displayWidth = isWarriorCombat ? 96 : 64;
    const displayHeight = isWarriorCombat ? 64 : 64;

    ctx.drawImage(
      image,
      column * frameWidth,
      row * frameHeight,
      frameWidth,
      frameHeight,
      x - displayWidth / 2,
      y - displayHeight * 0.75,
      displayWidth,
      displayHeight
    );
    drawSwordSlashEffect(x, y);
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

  // 敵人
  enemies.forEach(enemy => {
    drawEnemy(enemy);
  });

  // 遠距離投射物
  drawProjectiles();
  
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
  
  // ========================
  // 玩家狀態 HUD
  // ========================

  // HP 數字：放在血條上方
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "12px Arial";
  ctx.fillText(`HP ${player.hp}/${player.maxHP}`, 15, 12);

  // HP 血條
  ctx.fillStyle = "#241b24";
  ctx.fillRect(15, 17, 160, 10);
  ctx.fillStyle = "#d84e59";
  ctx.fillRect(15, 17, 160 * (player.hp / player.maxHP), 10);
  ctx.strokeStyle = "#e5d6c5";
  ctx.strokeRect(15, 17, 160, 10);
  
  // MP 數字
  ctx.fillStyle = "#ffffff";
  ctx.fillText(`MP ${Math.floor(player.mp)}/${player.maxMP}`, 15, 44);

  // MP 血條
  ctx.fillStyle = "#241b24";
  ctx.fillRect(15, 49, 160, 8);
  ctx.fillStyle = "#4b9ee8";
  ctx.fillRect(15, 49, 160 * (player.mp / player.maxMP), 8);

  // 等級
  ctx.fillStyle = "#ffffff";
  ctx.font = "13px Arial";
  ctx.fillText(`Lv.${player.level}`, 15, 76);

  // 經驗值數字
  ctx.font = "12px Arial";
  ctx.fillText(`EXP ${player.exp} / ${player.nextExp}`, 15, 94);

  // 經驗值背景
  ctx.fillStyle = "#241b24";
  ctx.fillRect(15, 100, 160, 8);

  // 經驗值進度
  ctx.fillStyle = "#b58aff";
  const expPercent = Math.max(0, Math.min(1, player.exp / player.nextExp));
  ctx.fillRect(15, 100, 160 * expPercent, 8);

  // 擊殺數
  ctx.fillStyle = "#ffffff";
  ctx.fillText(`擊殺：${player.killCount}`, 15, 124);
  
  if (player.isDead) {
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(0, 0, width, height);

    ctx.textAlign = "center";
    ctx.fillStyle = "#f0d5d5";
    ctx.font = "bold 28px Arial";

    ctx.fillText("角色倒下了", width / 2, height / 2 - 10);

    ctx.font = "15px Arial";
    ctx.fillStyle = "#ffffff";

    ctx.fillText(`將於 ${Math.max(0, player.deathTimer).toFixed(1)} 秒後復活`, width / 2, height / 2 + 25);
  }
  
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
  // 死亡期間暫停玩家操作
  if (player.isDead) {
    player.deathTimer -= deltaTime;
    if (player.deathTimer <= 0) respawnPlayer();
    return;
  }
  // 無敵時間
  player.invincibleTimer = Math.max(0, player.invincibleTimer - deltaTime);
  
  // 攻擊冷卻
  player.attackCooldown = Math.max(0, player.attackCooldown - deltaTime);
  // 揮劍特效計時
  player.attackEffectTimer = Math.max(0, player.attackEffectTimer - deltaTime);
  // 戰鬥狀態持續時間
  if (player.combatTimer > 0) {
    player.combatTimer = Math.max(0, player.combatTimer - deltaTime);
  }
  // 4 秒沒有再次攻擊，自動離開戰鬥
  if (player.combatTimer <= 0) {
    player.combatState = false;
  }
  
  // ========================
  // MP 自動恢復系統
  // ========================
  // 戰鬥中恢復較慢
  const mpRegenRate = player.combatState ? 2.5 : 8;
  // 自動恢復 MP
  player.mp = Math.min(player.maxMP, player.mp + mpRegenRate * deltaTime);
  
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

  updateProjectiles(deltaTime);
  updateEnemies(deltaTime);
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
  
  player.maxHP = currentClass.maxHP;
  player.hp = player.maxHP;
  player.maxMP = currentClass.maxMP;
  player.mp = player.maxMP;

  spawnForestEnemies();

  player.speed = currentClass.speed;
  player.moving = false;
  player.facing = "down";
  player.combatState = false;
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
  if (!gameStarted) return;

  event.preventDefault();

  const pos = getPointerPosition(event);

  const distance = Math.hypot(
    pos.x - joystick.baseX,
    pos.y - joystick.baseY
  );

  // 左手：啟動移動搖桿
  if (
    !joystick.active &&
    distance <= joystick.radius + 25
  ) {
    joystick.active = true;
    joystick.pointerId = event.pointerId;

    canvas.setPointerCapture(event.pointerId);
    moveJoystick(pos);

    return;
  }

  // 右手：即使左手正在移動，也能發動攻擊
  if (
    joystick.active &&
    event.pointerId !== joystick.pointerId &&
    distance > joystick.radius + 25
  ) {
    triggerBasicAttack();
    return;
  }

  // 沒有使用搖桿時，點擊其他位置也能攻擊
  if (!joystick.active) {
    triggerBasicAttack();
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
canvas.addEventListener("lostpointercapture", event => {
  // 只有左手搖桿自己的觸控失去控制權時，才重設搖桿
  if (event.pointerId !== joystick.pointerId) {
    return;
  }
  joystick.active = false;
  joystick.pointerId = null;
  joystick.dx = 0;
  joystick.dy = 0;
});

window.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();

  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
    event.preventDefault();
  }
  if (key === " " || key === "j") {
    triggerBasicAttack();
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
