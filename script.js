const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const coinsEl = document.getElementById('coins');
const finalScoreEl = document.getElementById('final-score');
const selectedSkinLabel = document.getElementById('selected-skin-label');
const selectedEffectLabel = document.getElementById('selected-effect-label');
const menuCoinsEl = document.getElementById('menu-coins');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const mainMenuBtn = document.getElementById('mainMenuBtn');
const startScreen = document.getElementById('main-menu');
const gameOverScreen = document.getElementById('game-over-screen');
const hud = document.getElementById('hud');
const skinGrid = document.getElementById('skin-grid');
const shopEffectsContainer = document.getElementById('shop-effects');
const shopTabSkins = document.getElementById('shopTabSkins');
const shopTabEffects = document.getElementById('shopTabEffects');
const menuTabStart = document.getElementById('menuTabStart');
const menuTabStore = document.getElementById('menuTabStore');
const menuTabInventory = document.getElementById('menuTabInventory');
const menuStartSection = document.getElementById('menu-start');
const menuStoreSection = document.getElementById('menu-store');
const menuInventorySection = document.getElementById('menu-inventory');
const inventorySkinsGrid = document.getElementById('inventory-skins-grid');
const inventoryEffectsGrid = document.getElementById('inventory-effects-grid');

const GAME_WIDTH = 600;
const GAME_HEIGHT = 700;
const OBSTACLE_WIDTH = 60;
const OBSTACLE_GAP = 180;
const SPAWN_RATE = 1400;
const baseGameSpeed = 4.6;

const skins = [
  { id: 'blue', label: 'Neon Blue', color: '#72d6ff', price: 0, unlocked: true },
  { id: 'pink', label: 'Hot Pink', color: '#ff58d4', price: 0, unlocked: true },
  { id: 'green', label: 'Acid Green', color: '#70ff9f', price: 0, unlocked: true },
  { id: 'gold', label: 'Gold Spark', color: '#ffd66b', price: 0, unlocked: true },
];

const effects = [
  { id: 'none', label: 'Normal', color: '#ffffff', price: 0, unlocked: true },
  { id: 'flame', label: 'Alev Kuyruğu', color: '#ff9a72', price: 35, unlocked: false },
  { id: 'butterflies', label: 'Kelebek Tozu', color: '#ff98ea', price: 40, unlocked: false },
  { id: 'neon', label: 'Neon Parıltı', color: '#80ffe7', price: 45, unlocked: false },
];

let isPlaying = false;
let isGameOver = false;
let lastTime = 0;
let score = 0;
let highScore = 0;
let coins = 0;
let obstacleSpawnTimer = 0;
let speedMultiplier = 1.0;
let obstacles = [];
let boostLevel = 0;
let effectTimer = 0;
let effectMessage = '';
let selectedSkinId = 'blue';
let selectedEffectId = 'none';
let particles = [];
let testCoinsActive = false;

const player = {
  x: GAME_WIDTH * 0.2,
  y: GAME_HEIGHT / 2,
  radius: 18,
  hitboxRadius: 12,
  velocity: 0,
  gravity: 0.28,
  jumpStrength: -8,
  maxVelocity: 9,
  color: '#72d6ff',
  rotation: 0,
};

function resizeCanvas() {
  canvas.width = GAME_WIDTH;
  canvas.height = GAME_HEIGHT;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function getSkin(id) {
  return skins.find((skin) => skin.id === id) || skins[0];
}

function getEffect(id) {
  return effects.find((effect) => effect.id === id) || effects[0];
}

function updateHud() {
  scoreEl.textContent = score;
  highScoreEl.textContent = highScore;
  coinsEl.textContent = coins;
  menuCoinsEl.textContent = coins;
  selectedSkinLabel.textContent = getSkin(selectedSkinId).label;
  selectedEffectLabel.textContent = getEffect(selectedEffectId).label;
}

function updateSkinGrid() {
  skinGrid.innerHTML = skins
    .map((skin) => {
      const selected = skin.id === selectedSkinId;
      const status = skin.unlocked ? (selected ? 'Seçili' : 'Sahip') : `Kilidi aç ${skin.price} jeton`;
      return `
        <div class="skin-card${selected ? ' selected' : ''}" data-skin="${skin.id}">
          <h3>${skin.label}</h3>
          <div class="skin-swatch" style="background: ${skin.color}; height: 32px; border-radius: 999px;"></div>
          <div>${skin.unlocked ? 'Açık' : 'Kilidi kapalı'}</div>
          <button data-skin="${skin.id}">${status}</button>
        </div>
      `;
    })
    .join('');
}

function updateEffectStoreUI() {
  shopEffectsContainer.innerHTML = effects
    .map((effect) => {
      const selected = effect.id === selectedEffectId;
      const status = effect.unlocked ? 'Sahip' : `Kilidi aç ${effect.price} jeton`;
      return `
        <div class="effect-card${selected ? ' selected' : ''}" data-effect="${effect.id}">
          <h3>${effect.label}</h3>
          <div style="height: 34px; border-radius: 999px; background: ${effect.color};"></div>
          <div>${effect.unlocked ? 'Açık' : 'Kilidi kapalı'}</div>
          <button data-effect="${effect.id}">${status}</button>
        </div>
      `;
    })
    .join('');
}

function updateInventoryUI() {
  const ownedSkins = skins.filter((skin) => skin.unlocked).map((skin) => {
    const selected = skin.id === selectedSkinId;
    return `
      <div class="inventory-card${selected ? ' selected' : ''}" data-skin="${skin.id}">
        <h3>${skin.label}</h3>
        <div class="inventory-tag">Renk</div>
        <div style="height: 28px; border-radius: 999px; background: ${skin.color};"></div>
        <button data-skin="${skin.id}">${selected ? 'Seçili' : 'Seç'}</button>
      </div>
    `;
  });

  const ownedEffects = effects
    .filter((effect) => effect.unlocked)
    .map((effect) => {
      const selected = effect.id === selectedEffectId;
      return `
      <div class="inventory-card${selected ? ' selected' : ''}" data-effect="${effect.id}">
        <h3>${effect.label}</h3>
        <div class="inventory-tag">Animasyon</div>
        <div style="height: 28px; border-radius: 999px; background: ${effect.color};"></div>
        <button data-effect="${effect.id}">${selected ? 'Seçili' : 'Seç'}</button>
      </div>
    `;
    });

  if (ownedSkins.length === 0) {
    ownedSkins.push('<div class="inventory-card"><h3>Kayıp</h3><div class="inventory-tag">Açık renk yok</div></div>');
  }
  if (ownedEffects.length === 0) {
    ownedEffects.push('<div class="inventory-card"><h3>Henüz yok</h3><div class="inventory-tag">Açık efekt yok</div></div>');
  }

  inventorySkinsGrid.innerHTML = ownedSkins.join('');
  inventoryEffectsGrid.innerHTML = ownedEffects.join('');
}

function updateStoreUI() {
  updateSkinGrid();
  updateEffectStoreUI();
  updateInventoryUI();
}

function applySkin(id) {
  const skin = getSkin(id);
  selectedSkinId = skin.id;
  player.color = skin.color;
  updateHud();
  updateSkinGrid();
  showEffect(`Renk seçildi: ${skin.label}`);
}

function applyEffect(id) {
  const effect = getEffect(id);
  selectedEffectId = effect.id;
  updateHud();
  updateEffectStoreUI();
  updateInventoryUI();
  showEffect(`Animasyon seçildi: ${effect.label}`);
}

function showEffect(message) {
  effectMessage = message;
  effectTimer = 120;
}

function resetGame() {
  player.y = GAME_HEIGHT / 2;
  player.velocity = 0;
  player.rotation = 0;
  score = 0;
  isGameOver = false;
  obstacles = [];
  obstacleSpawnTimer = 0;
  speedMultiplier = 1.0;
  boostLevel = 0;
  effectTimer = 0;
  effectMessage = '';
  particles = [];
  updateHud();
}

function resetTestCoins() {
  if (testCoinsActive) {
    coins = 0;
    testCoinsActive = false;
    showEffect('Test jetonları sıfırlandı');
    updateHud();
  }
}

function showStartScreen() {
  startScreen.classList.remove('hidden');
  hud.classList.add('hidden');
  gameOverScreen.classList.add('hidden');
  setMenuTab('start');
  updateStoreUI();
}

function grantTestCoins() {
  if (!testCoinsActive) {
    coins += 150;
    testCoinsActive = true;
    showEffect('150 test jetonu verildi');
    updateHud();
    updateStoreUI();
  } else {
    showEffect('Test jetonları zaten aktif');
  }
}

function startGame() {
  resetGame();
  startScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  isPlaying = true;
  lastTime = performance.now();
  jump();
}

function backToMainMenu() {
  gameOverScreen.classList.add('hidden');
  resetTestCoins();
  showStartScreen();
}

function triggerGameOver() {
  isGameOver = true;
  isPlaying = false;
  hud.classList.add('hidden');
  gameOverScreen.classList.remove('hidden');
  finalScoreEl.textContent = score;
}

function spawnObstacle() {
  const minHeight = 50;
  const maxHeight = GAME_HEIGHT - OBSTACLE_GAP - minHeight;
  const topHeight = Math.floor(Math.random() * (maxHeight - minHeight + 1) + minHeight);
  obstacles.push({
    x: GAME_WIDTH,
    topHeight,
    bottomY: topHeight + OBSTACLE_GAP,
    width: OBSTACLE_WIDTH,
    passed: false,
  });
}

function circleRectCollide(circle, rx, ry, rw, rh) {
  let testX = circle.x;
  let testY = circle.y;
  if (circle.x < rx) testX = rx;
  else if (circle.x > rx + rw) testX = rx + rw;
  if (circle.y < ry) testY = ry;
  else if (circle.y > ry + rh) testY = ry + rh;
  const distX = circle.x - testX;
  const distY = circle.y - testY;
  const distance = Math.sqrt(distX * distX + distY * distY);
  return distance <= circle.hitboxRadius;
}

function jump() {
  if (!isPlaying || isGameOver) return;
  player.velocity = player.jumpStrength;
}

function spawnEffectParticle() {
  if (selectedEffectId === 'none') return;
  const effect = getEffect(selectedEffectId);
  const baseX = player.x - player.radius - 6;
  const baseY = player.y + (Math.random() - 0.5) * 32;
  const life = 18 + Math.floor(Math.random() * 18);
  const commonAlpha = 0.9;

  if (effect.id === 'flame') {
    const mainColor = `rgba(255, ${190 + Math.floor(Math.random() * 45)}, ${45 + Math.floor(Math.random() * 45)}, 1)`;
    const farX = player.x - player.radius - 18;
    const offsetY = (Math.random() - 0.5) * 14;
    const baseVx = -2.1 - Math.random() * 0.5;
    const baseVy = -1.75 - Math.random() * 0.7;
    for (let i = 0; i < 3; i += 1) {
      const segmentX = farX - i * 8;
      const segmentY = baseY + offsetY + i * 2.6;
      const segmentLife = life + 8 + i * 6;
      particles.push({
        type: 'flame',
        x: segmentX,
        y: segmentY,
        vx: baseVx + i * 0.08,
        vy: baseVy + i * 0.07,
        life: segmentLife,
        maxLife: segmentLife,
        size: 6 + Math.random() * 2.4 - i * 0.8,
        color: i === 0 ? mainColor : `rgba(255, ${170 + Math.floor(Math.random() * 50)}, ${65 + Math.floor(Math.random() * 35)}, ${0.9 - i * 0.15})`,
        alpha: commonAlpha - i * 0.1,
        swirl: Math.random() * Math.PI * 2,
        inner: i === 0,
        wavePhase: Math.random() * Math.PI * 2,
        waveSpeed: 0.18 + Math.random() * 0.08,
        waveRadius: 2 + i * 1.1,
        lengthFactor: 2 + i * 0.35,
        spiralPhase: Math.random() * Math.PI * 2,
        spiralSpeed: 0.2 + Math.random() * 0.08,
        spiralRadius: 2 + i * 0.9,
        spiralWeight: 0.28 - i * 0.04,
        spiralWeightY: 0.16 - i * 0.02,
      });
    }
    particles.push({
      type: 'smoke',
      x: farX - 8 + Math.random() * 10,
      y: baseY + offsetY + 12,
      vx: -1.0 - Math.random() * 0.35,
      vy: -0.06 - Math.random() * 0.08,
      life: life + 28,
      maxLife: life + 28,
      size: 10 + Math.random() * 6,
      color: 'rgba(225, 225, 235, 0.78)',
      alpha: 0.42,
      drift: Math.random() * 0.6 + 0.4,
      wavePhase: Math.random() * Math.PI * 2,
    });
    particles.push({
      type: 'ember',
      x: farX + 4 + Math.random() * 6,
      y: baseY + 6 + Math.random() * 4,
      vx: -1.1 - Math.random() * 0.7,
      vy: -0.7 - Math.random() * 0.5,
      life: Math.floor((life + 8) * 0.7),
      maxLife: Math.floor((life + 8) * 0.7),
      size: 2 + Math.random() * 1.8,
      color: 'rgba(255, 210, 120, 0.85)',
      alpha: 0.72,
    });
    particles.push({
      type: 'spark',
      x: farX + 2 + Math.random() * 5,
      y: baseY + 10,
      vx: -1.6 - Math.random() * 0.6,
      vy: -1.4 - Math.random() * 0.7,
      life: Math.floor((life + 8) * 0.5),
      maxLife: Math.floor((life + 8) * 0.5),
      size: 1 + Math.random() * 1.5,
      color: 'rgba(255, 226, 160, 0.92)',
      alpha: 0.8,
    });
  } else if (effect.id === 'butterflies') {
    const heartCount = 8;
    for (let i = 0; i < heartCount; i += 1) {
      const offsetX = i * 20;
      particles.push({
        type: 'heart',
        x: baseX - offsetX,
        y: baseY + (i - heartCount / 2) * 0.6,
        vx: -0.32 - Math.random() * 0.05,
        vy: (Math.random() - 0.5) * 0.05,
        life: life + i * 10,
        maxLife: life + i * 10,
        size: 10 - i * 0.6 + Math.random() * 0.8,
        color: `rgba(255, ${140 + Math.floor(Math.random() * 60)}, ${175 + Math.floor(Math.random() * 45)}, ${0.95 - i * 0.1})`,
        alpha: commonAlpha - i * 0.09,
        floatPhase: Math.random() * Math.PI * 2,
        floatSpeed: 0.02 + Math.random() * 0.02,
        spiralAngle: i * 0.6 + Math.random() * 0.4,
        spiralSpeed: 0.14 + Math.random() * 0.05,
        spiralRadius: 2 + i * 0.8,
      });
    }
  } else if (effect.id === 'neon') {
    particles.push({
      type: 'neon',
      x: baseX,
      y: baseY,
      vx: -5 - Math.random() * 1.2,
      vy: (Math.random() - 0.5) * 0.5,
      life,
      maxLife: life,
      size: 1.8 + Math.random() * 1.6,
      color: `rgba(120, 255, 230, 0.95)`,
      alpha: 0.95,
      length: 42 + Math.random() * 32,
      glow: 2.4 + Math.random() * 1.6,
      streaks: 1 + Math.floor(Math.random() * 2),
      offset: Math.random() * Math.PI * 0.5,
      tilt: player.velocity < 0 ? 1 : -1,
    });
  }
}

function updateParticles(deltaTime) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const particle = particles[i];
    const speedScale = deltaTime / 16.66;
    if (particle.type === 'flame') {
      particle.wavePhase += particle.waveSpeed * speedScale;
      particle.spiralPhase += particle.spiralSpeed * speedScale;
      const swirlOffset = Math.sin(particle.spiralPhase * 1.4) * (particle.spiralWeight || 0.28) * 4 * speedScale;
      particle.x += Math.cos(particle.wavePhase) * particle.waveRadius * 0.22 * speedScale + swirlOffset;
      particle.y += Math.sin(particle.wavePhase) * particle.waveRadius * 0.15 * speedScale;
      particle.x += particle.vx * speedScale;
      particle.y += particle.vy * speedScale * 0.92;
      particle.lengthFactor = Math.max(2.0, (particle.lengthFactor || 2) + 0.003 * speedScale);
    } else if (particle.type === 'heart') {
      particle.floatPhase += particle.floatSpeed * speedScale;
      particle.spiralAngle += particle.spiralSpeed * speedScale;
      particle.spiralRadius += 0.01 * speedScale;
      particle.x += Math.cos(particle.spiralAngle) * particle.spiralRadius * 0.35 * speedScale;
      particle.y += Math.sin(particle.spiralAngle) * particle.spiralRadius * 0.3 * speedScale;
      particle.x += particle.vx * speedScale;
      particle.y += particle.vy * speedScale;
      particle.y += Math.sin(particle.floatPhase) * 0.3 * speedScale;
    } else if (particle.type === 'smoke') {
      particle.wavePhase += 0.05 * speedScale;
      particle.x += particle.vx * speedScale + Math.cos(particle.wavePhase) * 0.15 * speedScale;
      particle.y += particle.vy * speedScale - particle.drift * 0.06 * speedScale;
      particle.vx -= 0.005 * speedScale;
      particle.vy -= 0.002 * speedScale;
    } else {
      particle.x += particle.vx * speedScale;
      particle.y += particle.vy * speedScale;
    }
    particle.life -= 1;
    if (particle.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

function drawParticles() {
  for (const particle of particles) {
    const alpha = (particle.life / particle.maxLife) * particle.alpha;
    ctx.globalAlpha = Math.max(alpha, 0);
    if (particle.type === 'flame') {
      const ratio = particle.life / particle.maxLife;
      const glow = particle.size * 2.1;
      const gradient = ctx.createRadialGradient(particle.x, particle.y, 0, particle.x, particle.y, glow);
      gradient.addColorStop(0, `rgba(255, 220, 140, ${alpha})`);
      gradient.addColorStop(0.18, `rgba(255, 160, 50, ${alpha * 0.95})`);
      gradient.addColorStop(0.4, `rgba(255, 120, 30, ${alpha * 0.85})`);
      gradient.addColorStop(0.65, `rgba(255, 100, 20, ${alpha * 0.65})`);
      gradient.addColorStop(0.85, `rgba(255, 170, 45, ${alpha * 0.5})`);
      gradient.addColorStop(1, 'rgba(255, 240, 130, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, glow, 0, Math.PI * 2);
      ctx.fill();
      ctx.closePath();

      const innerHue = ratio < 0.5 ? `rgba(255, ${130 + Math.floor(ratio * 120)}, 40, ${alpha})` : `rgba(255, ${180 + Math.floor((1 - ratio) * 60)}, 90, ${alpha * 0.8})`;
      ctx.fillStyle = innerHue;
      const flameHeight = particle.size * 2.2 * (particle.lengthFactor || 2.2);
      const flameOffset = Math.sin(particle.wavePhase * 1.5) * 1.1 * (particle.lengthFactor || 1.2);
      ctx.beginPath();
      ctx.moveTo(particle.x, particle.y);
      ctx.bezierCurveTo(
        particle.x + flameOffset * 0.9,
        particle.y - flameHeight * 0.32,
        particle.x + flameOffset * 1.5,
        particle.y - flameHeight * 0.62,
        particle.x,
        particle.y - flameHeight
      );
      ctx.bezierCurveTo(
        particle.x - flameOffset * 1.5,
        particle.y - flameHeight * 0.62,
        particle.x - flameOffset * 0.9,
        particle.y - flameHeight * 0.32,
        particle.x,
        particle.y
      );
      ctx.fill();
      ctx.closePath();

      ctx.fillStyle = `rgba(255, 255, 220, ${alpha * 0.6})`;
      ctx.beginPath();
      ctx.moveTo(particle.x, particle.y);
      ctx.bezierCurveTo(
        particle.x + flameOffset * 0.45,
        particle.y - flameHeight * 0.18,
        particle.x + flameOffset * 0.7,
        particle.y - flameHeight * 0.45,
        particle.x,
        particle.y - flameHeight * 0.82
      );
      ctx.bezierCurveTo(
        particle.x - flameOffset * 0.7,
        particle.y - flameHeight * 0.45,
        particle.x - flameOffset * 0.45,
        particle.y - flameHeight * 0.18,
        particle.x,
        particle.y
      );
      ctx.fill();
      ctx.closePath();

      if (particle.inner) {
        ctx.fillStyle = `rgba(255, 235, 160, ${alpha * 0.8})`;
        ctx.beginPath();
        ctx.ellipse(particle.x - 1, particle.y + 2, particle.size * 0.45, particle.size * 1.0, -particle.swirl, 0, Math.PI * 2);
        ctx.fill();
        ctx.closePath();
      }

      ctx.strokeStyle = `rgba(255, 120, 25, ${alpha * 0.3})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(particle.x + particle.size * 0.2, particle.y + particle.size * 0.3);
      ctx.lineTo(particle.x + (particle.vx * 4), particle.y + particle.vy * 7);
      ctx.stroke();
      ctx.closePath();
    } else if (particle.type === 'ember') {
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.closePath();
    } else if (particle.type === 'smoke') {
      const smokeAlpha = (particle.life / particle.maxLife) * particle.alpha;
      const smokeSize = particle.size * (1 + (1 - particle.life / particle.maxLife) * 0.6);
      ctx.fillStyle = `rgba(230, 230, 235, ${smokeAlpha * 0.55})`;
      ctx.beginPath();
      ctx.ellipse(particle.x, particle.y, smokeSize * 1.2, smokeSize * 0.7, particle.wavePhase || 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.closePath();
    } else if (particle.type === 'wind') {
      const baseY = particle.y;
      ctx.shadowBlur = particle.size * 3;
      ctx.shadowColor = particle.color;
      ctx.strokeStyle = `rgba(170, 230, 255, ${alpha * 0.8})`;
      ctx.lineWidth = 2.4;
      for (let line = 0; line < particle.lines; line += 1) {
        const lineOffset = (line - (particle.lines - 1) / 2) * 5;
        const curve = particle.length * (0.86 + line * 0.05);
        const midY = Math.sin(particle.offset + line * 0.7) * 14 * particle.sway + lineOffset;
        ctx.beginPath();
        ctx.moveTo(particle.x, baseY + lineOffset);
        ctx.bezierCurveTo(
          particle.x - curve * 0.25,
          baseY + lineOffset + midY * 0.22,
          particle.x - curve * 0.55,
          baseY + lineOffset + midY * 0.64,
          particle.x - curve,
          baseY + lineOffset + particle.vy * 16
        );
        ctx.stroke();
        ctx.closePath();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = `rgba(170, 230, 255, ${alpha * 0.45})`;
      ctx.beginPath();
      ctx.arc(particle.x - particle.length * 0.24, baseY + particle.vy * 9, particle.size * 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.closePath();
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.4})`;
      ctx.beginPath();
      ctx.arc(particle.x - particle.length * 0.5, baseY + particle.vy * 10, particle.size * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.closePath();
    } else if (particle.type === 'heart') {
      const heartSize = particle.size * 0.68;
      const x = particle.x;
      const y = particle.y;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.moveTo(x, y + heartSize / 2);
      ctx.bezierCurveTo(x - heartSize, y - heartSize / 3, x - heartSize * 1.25, y + heartSize * 0.8, x, y + heartSize * 1.4);
      ctx.bezierCurveTo(x + heartSize * 1.25, y + heartSize * 0.8, x + heartSize, y - heartSize / 3, x, y + heartSize / 2);
      ctx.fill();
      ctx.closePath();
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.35})`;
      ctx.beginPath();
      ctx.arc(x - heartSize * 0.3, y + heartSize * 0.1, heartSize * 0.18, 0, Math.PI * 2);
      ctx.arc(x + heartSize * 0.3, y + heartSize * 0.1, heartSize * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.closePath();
    } else if (particle.type === 'neon') {
      const tiltY = particle.tilt * 4;
      ctx.shadowBlur = particle.glow * 8;
      ctx.shadowColor = particle.color;
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = 2.6;
      for (let i = 0; i < particle.streaks; i += 1) {
        const offsetY = Math.sin(particle.offset + i * 0.6) * 4;
        const length = particle.length * (0.9 + i * 0.12);
        ctx.beginPath();
        ctx.moveTo(particle.x, particle.y + offsetY);
        ctx.lineTo(particle.x - length, particle.y + particle.vy * 10 + offsetY + tiltY);
        ctx.stroke();
        ctx.closePath();
      }
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.35})`;
      ctx.beginPath();
      ctx.moveTo(particle.x, particle.y);
      ctx.lineTo(particle.x - particle.length * 0.75, particle.y + particle.vy * 9 + tiltY);
      ctx.stroke();
      ctx.closePath();
      ctx.shadowBlur = 0;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.closePath();
    } else {
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.closePath();
    }
  }
  ctx.globalAlpha = 1;
}

function update(deltaTime) {
  if (!isPlaying || isGameOver) return;
  let timeScale = deltaTime / 16.66;
  if (timeScale > 5) timeScale = 5;
  player.velocity += player.gravity * timeScale;
  if (player.velocity > player.maxVelocity) player.velocity = player.maxVelocity;
  player.y += player.velocity * timeScale;
  player.rotation = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, player.velocity * 0.12));
  if (player.y + player.hitboxRadius >= GAME_HEIGHT) {
    player.y = GAME_HEIGHT - player.hitboxRadius;
    triggerGameOver();
  } else if (player.y - player.hitboxRadius <= 0) {
    player.y = player.hitboxRadius;
    player.velocity = 0;
  }
  if (speedMultiplier < 3.0) speedMultiplier += 0.00012 * timeScale;
  const currentSpawnRate = SPAWN_RATE / speedMultiplier;
  obstacleSpawnTimer += deltaTime;
  if (obstacleSpawnTimer > currentSpawnRate) {
    spawnObstacle();
    obstacleSpawnTimer = 0;
  }
  const currentSpeed = baseGameSpeed * speedMultiplier;
  for (let i = obstacles.length - 1; i >= 0; i -= 1) {
    const obs = obstacles[i];
    obs.x -= currentSpeed * timeScale;
    const hitTop = circleRectCollide(player, obs.x, 0, obs.width, obs.topHeight);
    const hitBottom = circleRectCollide(player, obs.x, obs.bottomY, obs.width, GAME_HEIGHT - obs.bottomY);
    if (hitTop || hitBottom) {
      triggerGameOver();
    }
    if (!obs.passed && player.x > obs.x + obs.width) {
      obs.passed = true;
      score += 1;
      let gained = 1;
      if (score % 10 === 0) {
        gained += 3;
        speedMultiplier += 0.08;
        boostLevel += 1;
        showEffect(`Bonus +${boostLevel * 8}% hız!`);
      }
      coins += gained;
      updateHud();
      scoreEl.textContent = score;
      if (score > highScore) {
        highScore = score;
        highScoreEl.textContent = highScore;
      }
    }
    if (obs.x + obs.width < 0) {
      obstacles.splice(i, 1);
    }
  }
  if (effectTimer > 0) {
    effectTimer -= 1;
  }
  spawnEffectParticle();
  updateParticles(deltaTime);
}

function draw() {
  ctx.fillStyle = '#071025';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.save();
  ctx.shadowBlur = 10;
  ctx.shadowColor = '#96c8ff';
  for (const obs of obstacles) {
    ctx.fillStyle = 'rgba(150, 200, 255, 0.2)';
    ctx.fillRect(obs.x, 0, obs.width, obs.topHeight);
    ctx.fillRect(obs.x, obs.bottomY, obs.width, GAME_HEIGHT - obs.bottomY);
    ctx.fillStyle = '#96c8ff';
    ctx.fillRect(obs.x, 0, 2, obs.topHeight);
    ctx.fillRect(obs.x + obs.width - 2, 0, 2, obs.topHeight);
    ctx.fillRect(obs.x, obs.topHeight - 2, obs.width, 2);
    ctx.fillRect(obs.x, obs.bottomY, 2, GAME_HEIGHT - obs.bottomY);
    ctx.fillRect(obs.x + obs.width - 2, obs.bottomY, 2, GAME_HEIGHT - obs.bottomY);
    ctx.fillRect(obs.x, obs.bottomY, obs.width, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(obs.x + 8, 0, 2, obs.topHeight - 8);
    ctx.fillRect(obs.x + 8, obs.bottomY + 8, 2, GAME_HEIGHT - obs.bottomY - 8);
  }
  ctx.restore();
  drawParticles();
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.rotation);
  ctx.shadowBlur = 14;
  ctx.shadowColor = player.color;
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fillStyle = player.color;
  ctx.fill();
  ctx.closePath();
  ctx.beginPath();
  ctx.arc(0, 0, player.hitboxRadius, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.closePath();
  ctx.restore();
  if (effectTimer > 0 && effectMessage) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(effectMessage, GAME_WIDTH / 2, 80);
  }
}

function gameLoop(timestamp) {
  const deltaTime = timestamp - lastTime;
  lastTime = timestamp;
  update(deltaTime);
  draw();
  requestAnimationFrame(gameLoop);
}

function setMenuTab(tab) {
  const tabs = [menuTabStart, menuTabStore, menuTabInventory];
  const sections = {
    start: menuStartSection,
    store: menuStoreSection,
    inventory: menuInventorySection,
  };
  tabs.forEach((button) => button.classList.remove('active'));
  Object.values(sections).forEach((section) => section.classList.add('hidden'));
  if (tab === 'start') {
    menuTabStart.classList.add('active');
    menuStartSection.classList.remove('hidden');
  } else if (tab === 'store') {
    menuTabStore.classList.add('active');
    menuStoreSection.classList.remove('hidden');
  } else if (tab === 'inventory') {
    menuTabInventory.classList.add('active');
    menuInventorySection.classList.remove('hidden');
  }
}

function setShopTab(tab) {
  const skinsSection = document.getElementById('shop-skins');
  const effectsSection = document.getElementById('shop-effects');
  shopTabSkins.classList.toggle('active', tab === 'skins');
  shopTabEffects.classList.toggle('active', tab === 'effects');
  skinsSection.classList.toggle('hidden', tab !== 'skins');
  effectsSection.classList.toggle('hidden', tab !== 'effects');
}

function handleInput(event) {
  if (!startScreen.classList.contains('hidden') || !gameOverScreen.classList.contains('hidden')) return;
  if (event.target.tagName === 'BUTTON') return;
  if (event.type === 'keydown' && event.code !== 'Space') return;
  if (isPlaying && !isGameOver) {
    jump();
    event.preventDefault();
  }
}

window.addEventListener('keydown', handleInput);
window.addEventListener('mousedown', handleInput);
window.addEventListener('touchstart', handleInput, { passive: false });

startBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  startGame();
});

mainMenuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  backToMainMenu();
});

menuTabStart.addEventListener('click', () => setMenuTab('start'));
menuTabStore.addEventListener('click', () => setMenuTab('store'));
menuTabInventory.addEventListener('click', () => setMenuTab('inventory'));
shopTabSkins.addEventListener('click', () => setShopTab('skins'));
shopTabEffects.addEventListener('click', () => setShopTab('effects'));

skinGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-skin]');
  if (!button) return;
  const skinId = button.dataset.skin;
  const skin = getSkin(skinId);
  if (skin.unlocked) {
    showEffect('Renk seçimi için envantere git');
  } else if (coins >= skin.price) {
    coins -= skin.price;
    skin.unlocked = true;
    showEffect(`Kilidi açıldı: ${skin.label}`);
    updateStoreUI();
  } else {
    showEffect('Yetersiz jeton');
  }
  updateHud();
});

shopEffectsContainer.addEventListener('click', (event) => {
  const button = event.target.closest('[data-effect]');
  if (!button) return;
  const effectId = button.dataset.effect;
  const effect = getEffect(effectId);
  if (effect.unlocked) {
    showEffect('Efekt seçimi için envantere git');
  } else if (coins >= effect.price) {
    coins -= effect.price;
    effect.unlocked = true;
    showEffect(`Efekt açıldı: ${effect.label}`);
    updateStoreUI();
  } else {
    showEffect('Yetersiz jeton');
  }
  updateHud();
});

menuInventorySection.addEventListener('click', (event) => {
  const skinButton = event.target.closest('[data-skin]');
  if (skinButton) {
    const skinId = skinButton.dataset.skin;
    applySkin(skinId);
    updateStoreUI();
    updateInventoryUI();
    updateHud();
    return;
  }

  const effectButton = event.target.closest('[data-effect]');
  if (effectButton) {
    const effectId = effectButton.dataset.effect;
    applyEffect(effectId);
    updateStoreUI();
    updateInventoryUI();
    updateHud();
  }
});

restartBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  gameOverScreen.classList.add('hidden');
  resetGame();
  startGame();
});

resetGame();
updateHud();
updateStoreUI();
showStartScreen();
requestAnimationFrame((time) => {
  lastTime = time;
  gameLoop(time);
});
