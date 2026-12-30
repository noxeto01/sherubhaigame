// Sheru Bhai: Royal City Rush — Lightweight 60fps HTML5 Canvas Action Game
// 100% original procedural sprites + local artwork. Zero external dependencies.

const STORAGE_KEY = "sheru_city_rush_v1";

export const CARS = [
  { id: "white-lambo", name: "Royal White Lambo", price: 0, body: "#f8f4e8", accent: "#f5b938", glow: "#ffd978", perk: "Balanced Boss Speed", magnet: 1, nitroRate: 1, startShield: false, coinBonus: 1 },
  { id: "gold-gt", name: "Gold Arabpati GT", price: 120, body: "#f5b938", accent: "#fff3c4", glow: "#ffe07d", perk: "Wider Coin Magnet", magnet: 1.55, nitroRate: 1.05, startShield: false, coinBonus: 1 },
  { id: "cyber-sheru", name: "Neon Cyber Sheru", price: 300, body: "#14e6ff", accent: "#f5b938", glow: "#4ff6ff", perk: "Fast Nitro Charge (+35%)", magnet: 1.2, nitroRate: 1.35, startShield: false, coinBonus: 1 },
  { id: "palace-truck", name: "Palace Monster 4x4", price: 550, body: "#22d97b", accent: "#ffd978", glow: "#52ffaa", perk: "Starts with Aura Shield!", magnet: 1.25, nitroRate: 1.1, startShield: true, coinBonus: 1.1 },
  { id: "trillion-hyper", name: "Trillionaire Hypercar", price: 900, body: "#ff3b6b", accent: "#ffd978", glow: "#ff7aa2", perk: "+25% Coins & Max Aura", magnet: 1.5, nitroRate: 1.3, startShield: true, coinBonus: 1.25 },
];

export const OUTFITS = [
  { id: "classic", name: "Classic White Suit", price: 0, icon: "🦁", badge: "#ffffff", ring: "#f5b938" },
  { id: "crown", name: "Gold Crown Boss", price: 80, icon: "👑", badge: "#ffd978", ring: "#ffae00" },
  { id: "shades", name: "Tactical Shades", price: 200, icon: "🕶️", badge: "#1e293b", ring: "#38bdf8" },
  { id: "maharaja", name: "Diamond Maharaja", price: 450, icon: "💎", badge: "#e0f2fe", ring: "#a855f7" },
];

const CATCHPHRASES = [
  "Meri boli, ek arab! 🦁",
  "Das hazaar crore? Double likho! 💸",
  "Arban kharban tarban! 👑",
  "Tadban tadban! 🔥",
  "Entry nahi, poora protocol! 🚁",
  "Ghop ghop dollar! 💵",
  "Aura +999999! ✨",
];

function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        coins: Number(p.coins) || 0,
        highScore: Number(p.highScore) || 0,
        bestDist: Number(p.bestDist) || 0,
        ownedCars: Array.isArray(p.ownedCars) && p.ownedCars.length ? p.ownedCars : ["white-lambo"],
        selectedCar: p.selectedCar || "white-lambo",
        ownedOutfits: Array.isArray(p.ownedOutfits) && p.ownedOutfits.length ? p.ownedOutfits : ["classic"],
        selectedOutfit: p.selectedOutfit || "classic",
        muted: Boolean(p.muted),
      };
    }
  } catch (_) {}
  return {
    coins: 0,
    highScore: 0,
    bestDist: 0,
    ownedCars: ["white-lambo"],
    selectedCar: "white-lambo",
    ownedOutfits: ["classic"],
    selectedOutfit: "classic",
    muted: false,
  };
}

function writeSave(s) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch (_) {}
}

class SoundFX {
  constructor(muted) {
    this.muted = muted;
    this.ctx = null;
  }
  _ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }
  tone(freq, dur = 0.08, type = "triangle", vol = 0.08, endFreq = null) {
    const ctx = this._ensure();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch (_) {}
  }
  coin(combo = 1) { this.tone(620 + Math.min(combo, 12) * 35, 0.07, "sine", 0.08, 920); }
  dollar() { this.tone(520, 0.09, "triangle", 0.1, 1040); }
  swoosh() { this.tone(240, 0.06, "sine", 0.05, 420); }
  powerup() {
    this.tone(440, 0.09, "triangle", 0.09);
    setTimeout(() => this.tone(660, 0.1, "triangle", 0.09), 70);
    setTimeout(() => this.tone(880, 0.16, "triangle", 0.1), 140);
  }
  nitro() { this.tone(160, 0.32, "sawtooth", 0.1, 520); }
  smash() { this.tone(140, 0.16, "square", 0.1, 55); }
  crash() { this.tone(120, 0.3, "sawtooth", 0.12, 38); }
  bossAlert() {
    this.tone(300, 0.14, "sawtooth", 0.08, 220);
    setTimeout(() => this.tone(300, 0.14, "sawtooth", 0.08, 220), 180);
  }
  unlock() {
    this.tone(523, 0.1, "triangle", 0.1);
    setTimeout(() => this.tone(659, 0.1, "triangle", 0.1), 90);
    setTimeout(() => this.tone(784, 0.12, "triangle", 0.1), 180);
    setTimeout(() => this.tone(1046, 0.22, "triangle", 0.11), 270);
  }
}

export function initRoyalCityRush(dom) {
  const canvas = dom.canvas;
  const ctx = canvas.getContext("2d");
  const W = 480;
  const H = 760;
  const ROAD_L = 68;
  const ROAD_W = 344;
  const LANE_W = ROAD_W / 4; // 86px
  const LANES = [0, 1, 2, 3].map((i) => ROAD_L + LANE_W * i + LANE_W / 2);

  let save = loadSave();
  const sfx = new SoundFX(save.muted);

  // Load cover image for share card
  const coverImg = new Image();
  coverImg.crossOrigin = "anonymous";
  coverImg.src = "/images/sheru-game-cover.jpg";

  // Game State
  let state = "menu"; // menu | playing | paused | gameover
  let rafId = null;
  let lastTs = 0;

  let score = 0;
  let dist = 0;
  let runCoins = 0;
  let combo = 0;
  let comboTimer = 0;
  let speed = 340; // px/sec
  let roadScroll = 0;
  let nitroCharge = 0; // 0..100
  let shieldTimer = 0;
  let doubleTimer = 0;
  let nitroTimer = 0;
  let shakeTimer = 0;
  let bossesBeaten = 0;
  let nextBossDist = 750;
  let nextPhraseDist = 250;

  const player = {
    lane: 1,
    x: LANES[1],
    y: H - 145,
    w: 50,
    h: 92,
    tilt: 0,
  };

  let obstacles = [];
  let items = [];
  let particles = [];
  let popups = [];
  let banner = { text: "", timer: 0 };
  let boss = null; // { y, targetY, x, timer, maxTime, attackCd, warningLanes: [], warningTimer: 0 }

  let spawnObsTimer = 0.8;
  let spawnItemTimer = 0.4;
  let spawnPowerTimer = 5.5;

  function activeCar() {
    return CARS.find((c) => c.id === save.selectedCar) || CARS[0];
  }
  function activeOutfit() {
    return OUTFITS.find((o) => o.id === save.selectedOutfit) || OUTFITS[0];
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  function showBanner(text, dur = 2.2) {
    banner.text = text;
    banner.timer = dur;
  }

  function addPopup(x, y, text, color = "#ffd978") {
    popups.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  function burst(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = 80 + Math.random() * 190;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 3 + Math.random() * 4,
        color,
        life: 0.4 + Math.random() * 0.3,
        maxLife: 0.7,
      });
    }
  }

  function updateHud() {
    dom.hudScore.textContent = Math.floor(score).toLocaleString("en-IN");
    dom.hudCoins.textContent = runCoins.toLocaleString("en-IN");
    dom.hudDist.textContent = Math.floor(dist) + "m";
    dom.nitroFill.style.width = Math.min(100, Math.round(nitroCharge)) + "%";
    if (nitroCharge >= 100 && nitroTimer <= 0 && state === "playing") {
      dom.nitroBtn.classList.add("ready");
      dom.nitroBtn.disabled = false;
    } else {
      dom.nitroBtn.classList.remove("ready");
      dom.nitroBtn.disabled = true;
    }
    dom.bankCoins.textContent = save.coins.toLocaleString("en-IN");
    dom.bestScore.textContent = save.highScore.toLocaleString("en-IN");
  }

  function renderGarage() {
    if (!dom.garageCars || !dom.garageOutfits) return;
    dom.garageCoins.textContent = save.coins.toLocaleString("en-IN");

    dom.garageCars.innerHTML = CARS.map((c) => {
      const owned = save.ownedCars.includes(c.id);
      const selected = save.selectedCar === c.id;
      const canBuy = save.coins >= c.price;
      const btnLabel = selected ? "✅ Equipped" : owned ? "Select" : "Unlock 🪙 " + c.price;
      const btnClass = selected ? "btn btn-outline btn-sm" : owned ? "btn btn-gold btn-sm" : canBuy ? "btn btn-gold btn-sm" : "btn btn-outline btn-sm";
      return `<div class="shop-item ${selected ? "equipped" : ""}">
        <div style="display:flex;align-items:center;gap:10px;">
          <span class="car-swatch" style="background:${c.body};border-color:${c.accent};"></span>
          <div>
            <strong style="color:#fbf6eb;font-size:0.94rem;">${c.name}</strong>
            <div style="font-size:0.78rem;color:#c9beaa;">${c.perk}</div>
          </div>
        </div>
        <button type="button" class="${btnClass}" data-car="${c.id}" ${!owned && !canBuy ? "disabled" : ""}>${btnLabel}</button>
      </div>`;
    }).join("");

    dom.garageOutfits.innerHTML = OUTFITS.map((o) => {
      const owned = save.ownedOutfits.includes(o.id);
      const selected = save.selectedOutfit === o.id;
      const canBuy = save.coins >= o.price;
      const btnLabel = selected ? "✅ Active" : owned ? "Wear" : "Unlock 🪙 " + o.price;
      const btnClass = selected ? "btn btn-outline btn-sm" : owned ? "btn btn-gold btn-sm" : canBuy ? "btn btn-gold btn-sm" : "btn btn-outline btn-sm";
      return `<div class="shop-item ${selected ? "equipped" : ""}">
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="font-size:1.5rem;">${o.icon}</span>
          <strong style="color:#fbf6eb;font-size:0.92rem;">${o.name}</strong>
        </div>
        <button type="button" class="${btnClass}" data-outfit="${o.id}" ${!owned && !canBuy ? "disabled" : ""}>${btnLabel}</button>
      </div>`;
    }).join("");
  }

  function startRun() {
    const car = activeCar();
    state = "playing";
    score = 0;
    dist = 0;
    runCoins = 0;
    combo = 0;
    comboTimer = 0;
    speed = 345;
    nitroCharge = 25;
    shieldTimer = car.startShield ? 7 : 0;
    doubleTimer = 0;
    nitroTimer = 0;
    shakeTimer = 0;
    bossesBeaten = 0;
    nextBossDist = 750;
    nextPhraseDist = 220;

    player.lane = 1;
    player.x = LANES[1];
    player.tilt = 0;

    obstacles = [];
    items = [];
    particles = [];
    popups = [];
    boss = null;
    spawnObsTimer = 0.7;
    spawnItemTimer = 0.25;
    spawnPowerTimer = 5.0;

    dom.menuOverlay.classList.add("hidden");
    dom.pauseOverlay.classList.add("hidden");
    dom.gameoverOverlay.classList.add("hidden");
    dom.garageOverlay.classList.add("hidden");
    dom.touchControls.classList.remove("hidden");

    showBanner("Meri boli, ek arab! FULL SPEED! 🦁🔥", 2.0);
    sfx.powerup();
    updateHud();
    lastTs = performance.now();
    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  function moveLane(dir) {
    if (state !== "playing") return;
    const next = Math.max(0, Math.min(3, player.lane + dir));
    if (next !== player.lane) {
      player.lane = next;
      player.tilt = dir * 0.24;
      sfx.swoosh();
    }
  }

  function triggerNitro() {
    if (state !== "playing" || nitroCharge < 100 || nitroTimer > 0) return;
    nitroCharge = 0;
    nitroTimer = 5.0;
    shakeTimer = 0.35;
    sfx.nitro();
    showBanner("🔥 NITRO PROTOCOL! DOUBLE SPEED!", 2.2);
    burst(player.x, player.y + 30, "#ff9900", 16);
    updateHud();
  }

  function pauseGame(reason) {
    if (state !== "playing") return;
    state = "paused";
    dom.pauseMsg.textContent = reason || "Game Paused — Sheru Bhai waiting!";
    dom.pauseOverlay.classList.remove("hidden");
  }

  function resumeGame() {
    if (state !== "paused") return;
    state = "playing";
    dom.pauseOverlay.classList.add("hidden");
    lastTs = performance.now();
  }

  function spawnObstacleWave() {
    // Pick 1 or 2 lanes max (never block all 4)
    const count = speed > 520 && Math.random() < 0.45 ? 2 : 1;
    const used = new Set();
    for (let i = 0; i < count; i++) {
      let lane = Math.floor(Math.random() * 4);
      while (used.has(lane)) lane = (lane + 1) % 4;
      used.add(lane);

      const roll = Math.random();
      let kind = "sedan";
      let w = 48, h = 84, spdMul = 0.48, color = "#3b82f6";
      if (roll < 0.28) {
        kind = "auto"; w = 44; h = 66; spdMul = 0.35; color = "#facc15";
      } else if (roll < 0.56) {
        kind = "goon"; w = 52; h = 92; spdMul = 0.56; color = "#1f2937";
      } else if (roll < 0.75) {
        kind = "barrier"; w = 62; h = 30; spdMul = 1.0; color = "#f97316";
      } else {
        color = Math.random() < 0.5 ? "#ef4444" : "#8b5cf6";
      }

      obstacles.push({
        kind,
        lane,
        x: LANES[lane],
        y: -110 - i * 40,
        w,
        h,
        spdMul,
        color,
        swerved: false,
        warnTimer: kind === "goon" ? 0.55 : 0,
        smashed: false,
        vx: 0,
        vy: 0,
        rot: 0,
      });
    }
  }

  function spawnCoinLine() {
    const lane = Math.floor(Math.random() * 4);
    const len = 3 + Math.floor(Math.random() * 3);
    const isDollar = Math.random() < 0.24;
    for (let i = 0; i < len; i++) {
      items.push({
        kind: isDollar && i === len - 1 ? "dollar" : "coin",
        lane,
        x: LANES[lane],
        y: -40 - i * 58,
        r: isDollar && i === len - 1 ? 18 : 14,
      });
    }
  }

  function spawnPowerup() {
    const lane = Math.floor(Math.random() * 4);
    const kinds = ["shield", "double", "nitro"];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    items.push({ kind, lane, x: LANES[lane], y: -50, r: 22 });
  }

  function startBoss() {
    boss = {
      x: W / 2,
      y: -110,
      targetY: 112,
      timer: 10.5,
      maxTime: 10.5,
      attackCd: 1.5,
      warningLanes: [],
      warningTimer: 0,
    };
    sfx.bossAlert();
    showBanner("⚠️ RIVAL TYCOON HELICOPTER! DODGE!", 2.5);
  }

  function endRun() {
    state = "gameover";
    sfx.crash();
    shakeTimer = 0.45;
    burst(player.x, player.y, "#ff5b5b", 20);

    const finalScore = Math.floor(score);
    const finalDist = Math.floor(dist);
    const isNewRecord = finalScore > save.highScore;

    save.coins += runCoins;
    if (finalScore > save.highScore) save.highScore = finalScore;
    if (finalDist > save.bestDist) save.bestDist = finalDist;
    writeSave(save);
    updateHud();

    dom.touchControls.classList.add("hidden");
    dom.gameoverOverlay.classList.remove("hidden");
    dom.goTitle.textContent = isNewRecord ? "👑 NEW HIGH SCORE!" : "🏁 RUN COMPLETE!";
    dom.goStats.textContent = `Score: ${finalScore.toLocaleString("en-IN")} • Distance: ${finalDist}m • Coins: +${runCoins} 🪙`;

    drawShareCard(finalScore, finalDist, runCoins, bossesBeaten, activeCar().name);
    const shareText = `Maine Sheru Bhai Royal City Rush mein ${finalScore.toLocaleString("en-IN")} score aur ${finalDist}m drive kiya! 🦁🏎️🔥 Tu mujhe hara ke dikha (No Download): https://sherubhai-boli.pages.dev/sheru-bhai-game-online/`;
    dom.goWaShare.href = "https://wa.me/?text=" + encodeURIComponent(shareText);
  }

  function drawShareCard(finalScore, finalDist, coinsEarned, bosses, carName) {
    const c = dom.shareCanvas;
    const g = c.getContext("2d");
    const S = 1080;

    const bg = g.createRadialGradient(S / 2, 260, 40, S / 2, S / 2, 760);
    bg.addColorStop(0, "#2f210b");
    bg.addColorStop(0.55, "#110d07");
    bg.addColorStop(1, "#070503");
    g.fillStyle = bg;
    g.fillRect(0, 0, S, S);

    // Cover banner
    if (coverImg.complete && coverImg.naturalWidth > 0) {
      g.save();
      g.beginPath();
      g.roundRect(64, 150, S - 128, 390, 26);
      g.clip();
      g.drawImage(coverImg, 64, 110, S - 128, 490);
      g.restore();
      g.strokeStyle = "#f5b938";
      g.lineWidth = 6;
      g.beginPath();
      g.roundRect(64, 150, S - 128, 390, 26);
      g.stroke();
    }

    // Outer gold border
    g.strokeStyle = "#f5b938";
    g.lineWidth = 14;
    g.strokeRect(24, 24, S - 48, S - 48);

    // Header pill
    g.fillStyle = "#f5b938";
    g.beginPath();
    g.roundRect(180, 56, 720, 66, 33);
    g.fill();
    g.fillStyle = "#160f04";
    g.font = "900 32px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("🦁 SHERU BHAI: ROYAL CITY RUSH 🏎️", S / 2, 100);

    // Score big
    g.fillStyle = "#c9beaa";
    g.font = "700 32px system-ui, sans-serif";
    g.fillText("MY HIGH SCORE", S / 2, 608);

    g.fillStyle = "#ffd978";
    g.font = "900 108px system-ui, sans-serif";
    g.fillText(finalScore.toLocaleString("en-IN"), S / 2, 718);

    // Stats row
    g.fillStyle = "rgba(245,185,56,0.14)";
    g.strokeStyle = "#f5b938";
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(74, 756, S - 148, 126, 20);
    g.fill();
    g.stroke();

    g.fillStyle = "#ffffff";
    g.font = "800 34px system-ui, sans-serif";
    g.fillText(`📏 ${finalDist}m   •   🪙 +${coinsEarned} Coins   •   🚁 ${bosses} Bosses`, S / 2, 814);
    g.fillStyle = "#f5b938";
    g.font = "700 28px system-ui, sans-serif";
    g.fillText(`Supercar: ${carName}  •  "Meri Boli, Ek Arab!"`, S / 2, 860);

    // Footer URL
    g.fillStyle = "#fbf6eb";
    g.font = "800 30px system-ui, sans-serif";
    g.fillText("Play Free (No Download): sherubhai-boli.pages.dev", S / 2, 984);
  }

  function update(dt) {
    const car = activeCar();
    const effSpeed = nitroTimer > 0 ? speed * 1.75 : speed;
    speed = Math.min(720, speed + dt * 9.5);

    roadScroll = (roadScroll + effSpeed * dt) % 64;
    dist += (effSpeed * dt) / 28;
    const scoreMul = (doubleTimer > 0 ? 2 : 1) * (1 + Math.min(combo, 15) * 0.1);
    score += (effSpeed * dt * 0.085) * scoreMul;

    if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
    if (doubleTimer > 0) doubleTimer = Math.max(0, doubleTimer - dt);
    if (nitroTimer > 0) nitroTimer = Math.max(0, nitroTimer - dt);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 0;
    }
    if (banner.timer > 0) banner.timer = Math.max(0, banner.timer - dt);

    // Milestone catchphrases
    if (dist >= nextPhraseDist && !boss) {
      nextPhraseDist += 320;
      showBanner(CATCHPHRASES[Math.floor(Math.random() * CATCHPHRASES.length)], 2.0);
    }

    // Trigger Boss every ~750m
    if (dist >= nextBossDist && !boss) {
      nextBossDist += 900;
      startBoss();
    }

    // Smooth player movement
    const targetX = LANES[player.lane];
    player.x += (targetX - player.x) * Math.min(1, dt * 16);
    player.tilt *= Math.pow(0.05, dt);

    // Nitro fire trail
    if (nitroTimer > 0 || Math.random() < 0.35) {
      particles.push({
        x: player.x + (Math.random() - 0.5) * 18,
        y: player.y + player.h / 2 + 4,
        vx: (Math.random() - 0.5) * 28,
        vy: 140 + Math.random() * 120,
        r: nitroTimer > 0 ? 6 : 3,
        color: nitroTimer > 0 ? "#ffae00" : "#ffd978",
        life: 0.22,
        maxLife: 0.22,
      });
    }

    // Boss logic
    if (boss) {
      boss.y += (boss.targetY - boss.y) * Math.min(1, dt * 4);
      boss.x = W / 2 + Math.sin(performance.now() * 0.0028) * 115;
      boss.timer -= dt;

      if (boss.warningTimer > 0) {
        boss.warningTimer -= dt;
        if (boss.warningTimer <= 0 && boss.warningLanes.length) {
          for (const l of boss.warningLanes) {
            obstacles.push({
              kind: "barrel",
              lane: l,
              x: LANES[l],
              y: boss.y + 40,
              w: 48,
              h: 48,
              spdMul: 1.05,
              color: "#ff4444",
              smashed: false,
              vx: 0,
              vy: 0,
              rot: 0,
            });
          }
          // Also drop a bonus briefcase in a safe lane!
          const safeLanes = [0, 1, 2, 3].filter((l) => !boss.warningLanes.includes(l));
          const bonusLane = safeLanes[Math.floor(Math.random() * safeLanes.length)];
          items.push({ kind: "briefcase", lane: bonusLane, x: LANES[bonusLane], y: boss.y + 30, r: 20 });
          boss.warningLanes = [];
        }
      } else {
        boss.attackCd -= dt;
        if (boss.attackCd <= 0) {
          boss.attackCd = 1.65;
          const l1 = Math.floor(Math.random() * 4);
          let l2 = Math.floor(Math.random() * 4);
          while (l2 === l1) l2 = (l2 + 1) % 4;
          boss.warningLanes = [l1, l2];
          boss.warningTimer = 0.72;
        }
      }

      if (boss.timer <= 0) {
        bossesBeaten++;
        const bonusCoins = 40;
        runCoins += bonusCoins;
        score += 2000;
        burst(boss.x, boss.y, "#ffd978", 24);
        sfx.unlock();
        showBanner("🏆 BOSS DEFEATED! +2,000 & +40 COINS! 👑", 2.6);
        addPopup(W / 2, 180, "+2000 BOSS BONUS!", "#ffd978");
        boss = null;
      }
    }

    // Spawners
    spawnObsTimer -= dt;
    if (spawnObsTimer <= 0 && !boss) {
      spawnObstacleWave();
      spawnObsTimer = Math.max(0.58, 1.32 - (speed - 340) / 700);
    }

    spawnItemTimer -= dt;
    if (spawnItemTimer <= 0) {
      spawnCoinLine();
      spawnItemTimer = 1.25 + Math.random() * 0.6;
    }

    spawnPowerTimer -= dt;
    if (spawnPowerTimer <= 0) {
      spawnPowerup();
      spawnPowerTimer = 7.5 + Math.random() * 3.5;
    }

    // Update obstacles
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      if (o.smashed) {
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.rot += dt * 10;
        if (o.y < -120 || o.y > H + 150) obstacles.splice(i, 1);
        continue;
      }

      o.y += effSpeed * o.spdMul * dt;

      // Goon SUV lane swerve
      if (o.kind === "goon" && !o.swerved && o.y > 140 && o.y < 340) {
        o.warnTimer -= dt;
        if (o.warnTimer <= 0) {
          o.swerved = true;
          const dir = o.lane === 0 ? 1 : o.lane === 3 ? -1 : Math.random() < 0.5 ? 1 : -1;
          o.lane += dir;
        }
      }
      if (o.kind === "goon") {
        o.x += (LANES[o.lane] - o.x) * Math.min(1, dt * 7);
      }

      // Collision check (generous arcade hitbox)
      const hitX = Math.abs(player.x - o.x) < (player.w + o.w) * 0.38;
      const hitY = Math.abs(player.y - o.y) < (player.h + o.h) * 0.4;
      if (hitX && hitY) {
        if (nitroTimer > 0 || shieldTimer > 0) {
          o.smashed = true;
          o.vx = (o.x >= player.x ? 1 : -1) * 420;
          o.vy = -380;
          shakeTimer = 0.2;
          score += 500;
          sfx.smash();
          burst(o.x, o.y, "#ffd978", 14);
          addPopup(o.x, o.y - 20, nitroTimer > 0 ? "+500 PROTOCOL SMASH!" : "+500 AURA SMASH!", "#ffd978");
          if (nitroTimer <= 0 && shieldTimer > 0) {
            shieldTimer = Math.max(0, shieldTimer - 2.5);
          }
        } else {
          endRun();
          return;
        }
      }

      if (o.y > H + 120) obstacles.splice(i, 1);
    }

    // Update collectibles & power-ups
    const magnetRange = 54 * car.magnet;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.y += effSpeed * 0.85 * dt;

      // Coin magnet pull
      if (it.kind === "coin" || it.kind === "dollar" || it.kind === "briefcase") {
        const dx = player.x - it.x;
        const dy = player.y - it.y;
        const d = Math.hypot(dx, dy);
        if (d < magnetRange + 35 && d > 1) {
          it.x += (dx / d) * 320 * dt;
          it.y += (dy / d) * 320 * dt;
        }
      }

      const d = Math.hypot(player.x - it.x, player.y - it.y);
      if (d < player.w * 0.65 + it.r) {
        const mul = (doubleTimer > 0 ? 2 : 1) * car.coinBonus;
        if (it.kind === "coin") {
          const gained = Math.max(1, Math.round(1 * mul));
          runCoins += gained;
          score += 25 * mul;
          combo++;
          comboTimer = 2.0;
          nitroCharge = Math.min(100, nitroCharge + 3.8 * car.nitroRate);
          sfx.coin(combo);
          burst(it.x, it.y, "#ffd978", 5);
        } else if (it.kind === "dollar" || it.kind === "briefcase") {
          const base = it.kind === "briefcase" ? 15 : 5;
          const gained = Math.round(base * mul);
          runCoins += gained;
          score += base * 40 * mul;
          combo += 2;
          comboTimer = 2.4;
          nitroCharge = Math.min(100, nitroCharge + 10 * car.nitroRate);
          sfx.dollar();
          burst(it.x, it.y, "#25d366", 10);
          addPopup(it.x, it.y, "+" + gained + " 💵", "#4ade80");
        } else if (it.kind === "shield") {
          shieldTimer = 8.0;
          sfx.powerup();
          showBanner("🛡️ AURA SHIELD ON! SMASH TRAFFIC!", 2.0);
          addPopup(it.x, it.y, "AURA SHIELD!", "#38bdf8");
        } else if (it.kind === "double") {
          doubleTimer = 8.5;
          sfx.powerup();
          showBanner("💸 DOUBLE LIKHO! 2x COINS & SCORE!", 2.0);
          addPopup(it.x, it.y, "2x DOUBLE LIKHO!", "#ffd978");
        } else if (it.kind === "nitro") {
          nitroCharge = 100;
          triggerNitro();
        }
        items.splice(i, 1);
        continue;
      }

      if (it.y > H + 60) items.splice(i, 1);
    }

    // Particles & Popups
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.y -= 55 * dt;
      p.life -= dt;
      if (p.life <= 0) popups.splice(i, 1);
    }

    updateHud();
  }

  function drawCarSprite(x, y, w, h, body, accent, isPlayer, tilt = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 4, -h / 2 + 6, w, h, 14);
    ctx.fill();

    // Headlight cones for player
    if (isPlayer) {
      const hl = ctx.createLinearGradient(0, -h / 2, 0, -h / 2 - 120);
      hl.addColorStop(0, "rgba(255,235,160,0.38)");
      hl.addColorStop(1, "rgba(255,235,160,0)");
      ctx.fillStyle = hl;
      ctx.beginPath();
      ctx.moveTo(-w * 0.35, -h / 2);
      ctx.lineTo(-w * 0.85, -h / 2 - 120);
      ctx.lineTo(w * 0.85, -h / 2 - 120);
      ctx.lineTo(w * 0.35, -h / 2);
      ctx.closePath();
      ctx.fill();
    }

    // Wheels
    ctx.fillStyle = "#111";
    ctx.fillRect(-w / 2 - 4, -h * 0.32, 6, 18);
    ctx.fillRect(w / 2 - 2, -h * 0.32, 6, 18);
    ctx.fillRect(-w / 2 - 4, h * 0.16, 6, 18);
    ctx.fillRect(w / 2 - 2, h * 0.16, 6, 18);

    // Main body
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 14);
    ctx.fill();

    // Racing stripe
    ctx.fillStyle = accent;
    ctx.fillRect(-5, -h / 2 + 4, 10, h - 8);

    // Windshield
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.roundRect(-w * 0.34, -h * 0.24, w * 0.68, h * 0.24, 6);
    ctx.fill();

    // Player Outfit Icon on roof
    if (isPlayer) {
      const outfit = activeOutfit();
      ctx.fillStyle = outfit.badge;
      ctx.strokeStyle = outfit.ring;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, h * 0.12, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = "16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(outfit.icon, 0, h * 0.13);
    }

    // Tail lights
    ctx.fillStyle = isPlayer ? "#ff2e4c" : "#fbbf24";
    ctx.fillRect(-w * 0.36, h / 2 - 5, 11, 4);
    ctx.fillRect(w * 0.36 - 11, h / 2 - 5, 11, 4);

    ctx.restore();
  }

  function draw() {
    ctx.save();
    if (shakeTimer > 0) {
      ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
    }

    // Sidewalks / Royal City Night Backdrop
    ctx.fillStyle = "#16110a";
    ctx.fillRect(0, 0, W, H);

    // City buildings & palms on left/right edges
    for (let y = (roadScroll * 2) % 128 - 128; y < H + 128; y += 128) {
      // Left palace block + palm
      ctx.fillStyle = "#241b0f";
      ctx.fillRect(8, y + 10, 46, 76);
      ctx.fillStyle = "rgba(245,185,56,0.35)";
      ctx.fillRect(16, y + 20, 10, 12);
      ctx.fillRect(34, y + 20, 10, 12);
      ctx.fillRect(16, y + 42, 10, 12);
      ctx.fillRect(34, y + 42, 10, 12);

      // Right palace block
      ctx.fillStyle = "#241b0f";
      ctx.fillRect(W - 54, y + 40, 46, 76);
      ctx.fillStyle = "rgba(245,185,56,0.35)";
      ctx.fillRect(W - 46, y + 52, 10, 12);
      ctx.fillRect(W - 28, y + 52, 10, 12);
      ctx.fillRect(W - 46, y + 74, 10, 12);
      ctx.fillRect(W - 28, y + 74, 10, 12);

      // Golden streetlights
      ctx.fillStyle = "#ffd978";
      ctx.beginPath();
      ctx.arc(ROAD_L - 8, y + 96, 4.5, 0, Math.PI * 2);
      ctx.arc(ROAD_L + ROAD_W + 8, y + 32, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Highway asphalt
    ctx.fillStyle = "#1d1b1a";
    ctx.fillRect(ROAD_L, 0, ROAD_W, H);

    // Gold glowing curbs
    ctx.fillStyle = "#f5b938";
    ctx.fillRect(ROAD_L - 4, 0, 4, H);
    ctx.fillRect(ROAD_L + ROAD_W, 0, 4, H);

    // Dashed lane dividers
    ctx.fillStyle = "rgba(255, 232, 165, 0.35)";
    for (let i = 1; i < 4; i++) {
      const lx = ROAD_L + LANE_W * i;
      for (let y = roadScroll - 64; y < H + 64; y += 64) {
        ctx.fillRect(lx - 2, y, 4, 34);
      }
    }

    // Boss warning lane flashes
    if (boss && boss.warningTimer > 0 && boss.warningLanes.length) {
      for (const l of boss.warningLanes) {
        const lx = ROAD_L + l * LANE_W;
        ctx.fillStyle = "rgba(255, 60, 60, " + (0.15 + Math.sin(performance.now() * 0.025) * 0.12) + ")";
        ctx.fillRect(lx, 0, LANE_W, H);
        ctx.fillStyle = "#ff5b5b";
        ctx.font = "900 28px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("⚠️", LANES[l], 210);
      }
    }

    // Collectibles & Power-ups
    for (const it of items) {
      ctx.save();
      ctx.translate(it.x, it.y);
      if (it.kind === "coin") {
        ctx.fillStyle = "#f5b938";
        ctx.strokeStyle = "#fff3c4";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, it.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#6e4300";
        ctx.font = "900 14px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("₹", 0, 1);
      } else if (it.kind === "dollar" || it.kind === "briefcase") {
        ctx.fillStyle = it.kind === "briefcase" ? "#f5b938" : "#22c55e";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-18, -13, 36, 26, 6);
        ctx.fill();
        ctx.stroke();
        ctx.font = "18px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(it.kind === "briefcase" ? "💼" : "💵", 0, 1);
      } else {
        const bgCol = it.kind === "shield" ? "#0ea5e9" : it.kind === "double" ? "#f5b938" : "#f97316";
        ctx.fillStyle = bgCol;
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, it.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = "22px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(it.kind === "shield" ? "🛡️" : it.kind === "double" ? "2×" : "🔥", 0, 1);
      }
      ctx.restore();
    }

    // Obstacles
    for (const o of obstacles) {
      if (o.kind === "barrier") {
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.rotate(o.rot);
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.roundRect(-o.w / 2, -o.h / 2, o.w, o.h, 6);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.fillRect(-o.w * 0.3, -o.h / 2, 10, o.h);
        ctx.fillRect(o.w * 0.12, -o.h / 2, 10, o.h);
        ctx.restore();
      } else if (o.kind === "barrel") {
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.rotate(o.rot);
        ctx.fillStyle = "#ef4444";
        ctx.strokeStyle = "#ffd978";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = "20px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🛢️", 0, 1);
        ctx.restore();
      } else {
        drawCarSprite(o.x, o.y, o.w, o.h, o.color, o.kind === "auto" ? "#16a34a" : o.kind === "goon" ? "#ef4444" : "#e2e8f0", false, o.rot);
        if (o.kind === "goon" && !o.swerved && o.y > 60) {
          ctx.fillStyle = "#ff5b5b";
          ctx.font = "900 20px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("⚠️", o.x, o.y - o.h / 2 - 8);
        }
      }
    }

    // Player Car
    const car = activeCar();
    drawCarSprite(player.x, player.y, player.w, player.h, car.body, car.accent, true, player.tilt);

    // Aura Shield ring
    if (shieldTimer > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.92)";
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(player.x, player.y, 58 + Math.sin(performance.now() * 0.015) * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Nitro speed lines
    if (nitroTimer > 0) {
      ctx.strokeStyle = "rgba(255, 217, 120, 0.45)";
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const sx = ROAD_L + ((i * 53 + performance.now() * 0.2) % ROAD_W);
        const sy = (performance.now() * 1.6 + i * 110) % H;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy + 70);
        ctx.stroke();
      }
    }

    // Boss Helicopter
    if (boss) {
      ctx.save();
      ctx.translate(boss.x, boss.y);
      ctx.fillStyle = "#1e1b18";
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-48, -24, 96, 48, 16);
      ctx.fill();
      ctx.stroke();
      ctx.font = "28px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🚁", 0, 2);
      // Spinning blades
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 4;
      const a = performance.now() * 0.03;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -66, Math.sin(a) * -12);
      ctx.lineTo(Math.cos(a) * 66, Math.sin(a) * 12);
      ctx.stroke();
      ctx.restore();

      // Boss survival bar
      const pct = Math.max(0, boss.timer / boss.maxTime);
      ctx.fillStyle = "rgba(0,0,0,0.7)";
      ctx.fillRect(90, 22, 300, 14);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(90, 22, 300 * pct, 14);
      ctx.strokeStyle = "#ffd978";
      ctx.lineWidth = 2;
      ctx.strokeRect(90, 22, 300, 14);
    }

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating popups
    for (const p of popups) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.font = "900 20px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;

    // Active powerup pills on canvas
    let pillY = boss ? 50 : 20;
    const drawPill = (label, col) => {
      ctx.fillStyle = "rgba(11,9,7,0.85)";
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(14, pillY, 170, 28, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = "800 13px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(label, 24, pillY + 18);
      pillY += 34;
    };
    if (shieldTimer > 0) drawPill("🛡️ AURA SHIELD " + shieldTimer.toFixed(1) + "s", "#38bdf8");
    if (doubleTimer > 0) drawPill("💸 2x DOUBLE " + doubleTimer.toFixed(1) + "s", "#ffd978");
    if (nitroTimer > 0) drawPill("🔥 NITRO " + nitroTimer.toFixed(1) + "s", "#ff9900");
    if (combo >= 3) drawPill("⚡ COMBO x" + combo, "#4ade80");

    // Catchphrase Banner
    if (banner.timer > 0) {
      ctx.fillStyle = "rgba(11,9,7,0.9)";
      ctx.strokeStyle = "#f5b938";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(44, 96, W - 88, 44, 22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffd978";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(banner.text, W / 2, 124);
    }

    ctx.restore();
  }

  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (state === "playing") {
      update(dt);
    }
    draw();
    rafId = requestAnimationFrame(loop);
  }

  // Controls: Keyboard
  window.addEventListener("keydown", (e) => {
    if (state === "playing") {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { e.preventDefault(); moveLane(-1); }
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { e.preventDefault(); moveLane(1); }
      else if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") { e.preventDefault(); triggerNitro(); }
      else if (e.key === "p" || e.key === "P" || e.key === "Escape") { pauseGame(); }
    } else if (state === "paused" && (e.key === "p" || e.key === "P" || e.key === "Escape" || e.key === " ")) {
      resumeGame();
    }
  });

  // Controls: Touch swipe & tap on canvas
  let touchStartX = 0;
  let touchStartY = 0;
  canvas.addEventListener("touchstart", (e) => {
    if (state !== "playing") return;
    const t = e.changedTouches[0];
    touchStartX = t.clientX;
    touchStartY = t.clientY;
  }, { passive: true });

  canvas.addEventListener("touchend", (e) => {
    if (state !== "playing") return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) {
      moveLane(dx > 0 ? 1 : -1);
    } else if (dy < -40 && Math.abs(dy) > Math.abs(dx)) {
      triggerNitro();
    } else {
      const rect = canvas.getBoundingClientRect();
      moveLane(t.clientX < rect.left + rect.width / 2 ? -1 : 1);
    }
  }, { passive: true });

  // On-screen thumb buttons
  dom.btnLeft.addEventListener("pointerdown", (e) => { e.preventDefault(); moveLane(-1); });
  dom.btnRight.addEventListener("pointerdown", (e) => { e.preventDefault(); moveLane(1); });
  dom.nitroBtn.addEventListener("click", triggerNitro);

  // Menu & Overlays
  dom.playBtn.addEventListener("click", startRun);
  dom.goRetryBtn.addEventListener("click", startRun);
  dom.resumeBtn.addEventListener("click", resumeGame);
  dom.pauseBtn.addEventListener("click", () => state === "playing" ? pauseGame() : state === "paused" && resumeGame());

  dom.openGarageBtn.addEventListener("click", () => {
    renderGarage();
    dom.garageOverlay.classList.remove("hidden");
  });
  dom.goGarageBtn.addEventListener("click", () => {
    renderGarage();
    dom.gameoverOverlay.classList.add("hidden");
    dom.garageOverlay.classList.remove("hidden");
  });
  dom.closeGarageBtn.addEventListener("click", () => {
    dom.garageOverlay.classList.add("hidden");
    if (state === "gameover") dom.menuOverlay.classList.remove("hidden");
  });

  // Shop clicks
  dom.garageOverlay.addEventListener("click", (e) => {
    const carBtn = e.target.closest("button[data-car]");
    if (carBtn) {
      const id = carBtn.dataset.car;
      const c = CARS.find((x) => x.id === id);
      if (!c) return;
      if (save.ownedCars.includes(id)) {
        save.selectedCar = id;
        sfx.swoosh();
      } else if (save.coins >= c.price) {
        save.coins -= c.price;
        save.ownedCars.push(id);
        save.selectedCar = id;
        sfx.unlock();
        if (window.showToast) window.showToast("Unlocked " + c.name + "! 🏎️👑");
      }
      writeSave(save);
      updateHud();
      renderGarage();
      return;
    }
    const outBtn = e.target.closest("button[data-outfit]");
    if (outBtn) {
      const id = outBtn.dataset.outfit;
      const o = OUTFITS.find((x) => x.id === id);
      if (!o) return;
      if (save.ownedOutfits.includes(id)) {
        save.selectedOutfit = id;
        sfx.swoosh();
      } else if (save.coins >= o.price) {
        save.coins -= o.price;
        save.ownedOutfits.push(id);
        save.selectedOutfit = id;
        sfx.unlock();
        if (window.showToast) window.showToast("Equipped " + o.name + "! 🦁");
      }
      writeSave(save);
      updateHud();
      renderGarage();
    }
  });

  // Mute toggle
  function syncMuteUI() {
    dom.muteBtn.textContent = save.muted ? "🔇" : "🔊";
    dom.muteBtn.setAttribute("aria-label", save.muted ? "Unmute sound" : "Mute sound");
  }
  syncMuteUI();
  dom.muteBtn.addEventListener("click", () => {
    save.muted = !save.muted;
    sfx.muted = save.muted;
    writeSave(save);
    syncMuteUI();
  });

  // Fullscreen toggle
  dom.fsBtn.addEventListener("click", () => {
    const el = dom.gameStage;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });

  // Auto-pause on tab hide / window blur
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state === "playing") pauseGame("Paused — Welcome back, Boss!");
  });
  window.addEventListener("blur", () => {
    if (state === "playing") pauseGame("Paused — Tap Resume to keep driving!");
  });

  // Share Card Download & Native Share
  dom.goDlBtn.addEventListener("click", () => {
    const a = document.createElement("a");
    a.download = "sheru-bhai-city-rush-score.png";
    a.href = dom.shareCanvas.toDataURL("image/png");
    a.click();
    if (window.showToast) window.showToast("Score Card PNG saved! 👑");
  });

  dom.goNativeShare.addEventListener("click", async () => {
    try {
      const blob = await new Promise((res) => dom.shareCanvas.toBlob(res, "image/png"));
      if (blob && navigator.canShare) {
        const file = new File([blob], "sheru-bhai-score.png", { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: "Sheru Bhai: Royal City Rush Score",
            text: "Beat my score in Sheru Bhai Game Online (No Download): https://sherubhai-boli.pages.dev/sheru-bhai-game-online/",
            files: [file],
          });
          return;
        }
      }
    } catch (_) {}
    dom.goDlBtn.click();
  });

  // Initial paint
  updateHud();
  draw();
  if (!rafId) rafId = requestAnimationFrame(loop);

  return { startRun, moveLane, triggerNitro, pauseGame, resumeGame, getState: () => ({ state, score, dist, runCoins, lane: player.lane, save }) };
}
