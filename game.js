const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("bestScore");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const restartBtn = document.getElementById("restartBtn");
const padButtons = document.querySelectorAll("[data-direction]");

const GRID_SIZE = 20;
const TILE_SIZE = canvas.width / GRID_SIZE;
const BASE_SPEED = 120;
const MIN_SPEED = 70;
const SCORE_PER_FOOD = 10;
const STORAGE_KEY = "neon-snake-best-score";

const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 }
};

let snake;
let food;
let direction;
let nextDirection;
let score;
let bestScore;
let gameState;
let moveTimer;
let foodPulse;

function init() {
  bestScore = Number(localStorage.getItem(STORAGE_KEY)) || 0;
  bestScoreEl.textContent = bestScore;
  resetGame("idle");
  bindEvents();
  draw();
}

function bindEvents() {
  startBtn.addEventListener("click", startGame);
  pauseBtn.addEventListener("click", togglePause);
  restartBtn.addEventListener("click", restartGame);

  document.addEventListener("keydown", handleKeyDown);

  padButtons.forEach((button) => {
    button.addEventListener("click", () => {
      requestDirection(button.dataset.direction);
    });
  });
}

function resetGame(state) {
  snake = [
    { x: 8, y: 10 },
    { x: 7, y: 10 },
    { x: 6, y: 10 }
  ];
  direction = DIRECTIONS.right;
  nextDirection = DIRECTIONS.right;
  score = 0;
  foodPulse = 0;
  gameState = state;
  food = createFood();
  updateScore();
  updateControls();
}

function startGame() {
  if (gameState === "running") {
    return;
  }

  if (gameState === "idle" || gameState === "gameover") {
    resetGame("running");
  } else {
    gameState = "running";
  }

  hideOverlay();
  updateControls();
  startLoop();
}

function restartGame() {
  stopLoop();
  resetGame("running");
  hideOverlay();
  draw();
  startLoop();
}

function togglePause() {
  if (gameState === "running") {
    gameState = "paused";
    stopLoop();
    showOverlay("已暂停", "点击继续按钮，或按空格键继续游戏。");
  } else if (gameState === "paused") {
    gameState = "running";
    hideOverlay();
    startLoop();
  }

  updateControls();
}

function startLoop() {
  stopLoop();
  moveTimer = window.setInterval(gameStep, getCurrentSpeed());
}

function stopLoop() {
  if (moveTimer) {
    window.clearInterval(moveTimer);
    moveTimer = null;
  }
}

function gameStep() {
  direction = nextDirection;

  const head = snake[0];
  const nextHead = {
    x: head.x + direction.x,
    y: head.y + direction.y
  };

  if (hasWallCollision(nextHead) || hasSelfCollision(nextHead)) {
    endGame();
    return;
  }

  snake.unshift(nextHead);

  if (nextHead.x === food.x && nextHead.y === food.y) {
    score += SCORE_PER_FOOD;
    updateScore();
    food = createFood();
    restartLoopForSpeedChange();
  } else {
    snake.pop();
  }

  draw();
}

function restartLoopForSpeedChange() {
  if (gameState === "running") {
    startLoop();
  }
}

function getCurrentSpeed() {
  const speedReduction = Math.floor(score / 50) * 8;
  return Math.max(MIN_SPEED, BASE_SPEED - speedReduction);
}

function createFood() {
  let candidate;

  do {
    candidate = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE)
    };
  } while (snake.some((segment) => segment.x === candidate.x && segment.y === candidate.y));

  return candidate;
}

function hasWallCollision(position) {
  return (
    position.x < 0 ||
    position.x >= GRID_SIZE ||
    position.y < 0 ||
    position.y >= GRID_SIZE
  );
}

function hasSelfCollision(position) {
  return snake.some((segment) => segment.x === position.x && segment.y === position.y);
}

function endGame() {
  gameState = "gameover";
  stopLoop();
  saveBestScore();
  showOverlay("游戏结束", `本局得分 ${score}，点击重新开始再来一局。`);
  updateControls();
  draw();
}

function saveBestScore() {
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(STORAGE_KEY, String(bestScore));
    bestScoreEl.textContent = bestScore;
  }
}

function updateScore() {
  scoreEl.textContent = score;
}

function updateControls() {
  startBtn.disabled = gameState === "running";
  pauseBtn.disabled = gameState === "idle" || gameState === "gameover";
  pauseBtn.textContent = gameState === "paused" ? "继续" : "暂停";
}

function handleKeyDown(event) {
  const keyMap = {
    ArrowUp: "up",
    KeyW: "up",
    ArrowDown: "down",
    KeyS: "down",
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right"
  };

  if (keyMap[event.code]) {
    event.preventDefault();
    requestDirection(keyMap[event.code]);
    return;
  }

  if (event.code === "Space") {
    event.preventDefault();
    if (gameState === "idle" || gameState === "gameover") {
      startGame();
    } else {
      togglePause();
    }
  }
}

function requestDirection(directionName) {
  if (!DIRECTIONS[directionName]) {
    return;
  }

  const requested = DIRECTIONS[directionName];

  // 阻止蛇在同一步内直接反向，避免立即撞到自己。
  if (requested.x + direction.x === 0 && requested.y + direction.y === 0) {
    return;
  }

  nextDirection = requested;
}

function showOverlay(title, text) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlay.classList.add("is-visible");
}

function hideOverlay() {
  overlay.classList.remove("is-visible");
}

function draw() {
  drawBoard();
  drawFood();
  drawSnake();

  if (gameState !== "running") {
    foodPulse += 0.18;
  }
}

function drawBoard() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#081424";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(148, 186, 210, 0.08)";
  ctx.lineWidth = 1;

  for (let i = 1; i < GRID_SIZE; i += 1) {
    const position = i * TILE_SIZE;
    ctx.beginPath();
    ctx.moveTo(position, 0);
    ctx.lineTo(position, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, position);
    ctx.lineTo(canvas.width, position);
    ctx.stroke();
  }
}

function drawSnake() {
  snake.forEach((segment, index) => {
    const isHead = index === 0;
    const inset = isHead ? 3 : 4;
    const x = segment.x * TILE_SIZE + inset;
    const y = segment.y * TILE_SIZE + inset;
    const size = TILE_SIZE - inset * 2;

    ctx.fillStyle = isHead ? "#7dff9e" : "#18d2a0";
    ctx.shadowColor = isHead ? "rgba(125, 255, 158, 0.55)" : "rgba(24, 210, 160, 0.28)";
    ctx.shadowBlur = isHead ? 18 : 10;
    roundRect(x, y, size, size, 7);
    ctx.fill();

    if (isHead) {
      drawSnakeEyes(segment);
    }
  });

  ctx.shadowBlur = 0;
}

function drawSnakeEyes(head) {
  const centerX = head.x * TILE_SIZE + TILE_SIZE / 2;
  const centerY = head.y * TILE_SIZE + TILE_SIZE / 2;
  const eyeOffsetX = direction.y !== 0 ? 7 : direction.x * 5;
  const eyeOffsetY = direction.x !== 0 ? 7 : direction.y * 5;

  ctx.fillStyle = "#06111b";
  ctx.beginPath();
  ctx.arc(centerX + eyeOffsetX, centerY - eyeOffsetY, 2.4, 0, Math.PI * 2);
  ctx.arc(centerX - eyeOffsetX, centerY + eyeOffsetY, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawFood() {
  foodPulse += 0.16;
  const pulse = Math.sin(foodPulse) * 2;
  const centerX = food.x * TILE_SIZE + TILE_SIZE / 2;
  const centerY = food.y * TILE_SIZE + TILE_SIZE / 2;
  const radius = TILE_SIZE * 0.28 + pulse;

  ctx.shadowColor = "rgba(255, 85, 120, 0.72)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#ff5578";
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.beginPath();
  ctx.arc(centerX - 4, centerY - 5, 3, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

init();
