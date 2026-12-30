// Sheru Bhai City 3D — Low-Poly Open-World Three.js Action Game
// 100% original procedural low-poly models, kid-safe, tree-shaken Three.js.

import {
  Scene,
  Color,
  FogExp2,
  PerspectiveCamera,
  WebGLRenderer,
  HemisphereLight,
  DirectionalLight,
  Group,
  Mesh,
  InstancedMesh,
  Object3D,
  BoxGeometry,
  CylinderGeometry,
  SphereGeometry,
  ConeGeometry,
  PlaneGeometry,
  TorusGeometry,
  MeshLambertMaterial,
  MeshBasicMaterial,
  CanvasTexture,
  Vector3,
  MathUtils,
} from "three";

const SAVE_KEY = "sheru_city_3d_v1";

export const VEHICLES = [
  { id: "supercar", name: "White-Gold Supercar", price: 0, maxSpeed: 38, accel: 26, turn: 2.35, color: 0xfaf6eb, accent: 0xf5b938, desc: "Fast & sleek royal drift car" },
  { id: "bike", name: "Royal Desi Bike", price: 150, maxSpeed: 42, accel: 32, turn: 2.9, color: 0xf5b938, accent: 0xffffff, desc: "Super agile + wheelie boost!" },
  { id: "jeep", name: "Maharaja Gold 4x4", price: 350, maxSpeed: 35, accel: 24, turn: 2.15, color: 0xffc83d, accent: 0x1e293b, desc: "Heavy royal SUV + mega bounce" },
];

const MISSIONS = [
  { id: "bags", name: "Money Bag Rush", desc: "Collect 5 Golden Money Bags in 45s!", reward: 120, time: 45 },
  { id: "race", name: "Rival Checkpoint Race", desc: "Hit all 5 glowing checkpoints in 45s!", reward: 150, time: 45 },
  { id: "goons", name: "Escape the Goons!", desc: "Outdrive the Black Goon SUVs for 20s!", reward: 180, time: 20 },
  { id: "boli", name: "Auction Boli Delivery", desc: "Deliver the Ek Arab Briefcase to Auction House!", reward: 160, time: 40 },
];

const SIGNBOARDS = [
  { title: "SHARMA CHAI", sub: "& SAMOSA CORNER", bg: "#f59e0b", fg: "#181004" },
  { title: "ROYAL JEWELLERS", sub: "24K GOLD • असली सोना", bg: "#7f1d1d", fg: "#ffd978" },
  { title: "DESI DHABA", sub: "GARAM PARATHA", bg: "#065f46", fg: "#fef3c7" },
  { title: "BOLLYWOOD CINEMA", sub: "HOUSEFULL 3D", bg: "#312e81", fg: "#fde047" },
  { title: "SHERU MOTORS", sub: "SUPERCAR PROTOCOL", bg: "#111827", fg: "#f5b938" },
  { title: "MUMBAI KULFII", sub: "THANDA THANDA", bg: "#be185d", fg: "#fff7ed" },
];

const CATCHPHRASES = [
  "Meri boli, ek arab! 🦁👑",
  "Das hazaar crore? Double likho! 💸",
  "Entry nahi, poora protocol! 🏎️",
  "Arban kharban tarban! ✨",
  "Tadban tadban! 🔥",
];

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        coins: Number(p.coins) || 0,
        missionsDone: Number(p.missionsDone) || 0,
        ownedVehicles: Array.isArray(p.ownedVehicles) && p.ownedVehicles.length ? p.ownedVehicles : ["supercar"],
        selectedVehicle: p.selectedVehicle || "supercar",
        quality: p.quality === "low" ? "low" : "high",
        muted: Boolean(p.muted),
      };
    }
  } catch (_) {}
  return {
    coins: 0,
    missionsDone: 0,
    ownedVehicles: ["supercar"],
    selectedVehicle: "supercar",
    quality: "high",
    muted: false,
  };
}

function persistSave(s) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (_) {}
}

class CitySFX {
  constructor(muted) { this.muted = muted; this.ctx = null; }
  _ac() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    return this.ctx;
  }
  beep(freq, dur = 0.09, type = "triangle", vol = 0.08, endFreq = null) {
    const ac = this._ac();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, ac.currentTime + dur);
      g.gain.setValueAtTime(vol, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch (_) {}
  }
  coin() { this.beep(720, 0.09, "sine", 0.09, 1080); }
  horn() {
    this.beep(390, 0.14, "sawtooth", 0.07);
    this.beep(490, 0.14, "sawtooth", 0.06);
    setTimeout(() => { this.beep(390, 0.18, "sawtooth", 0.07); this.beep(490, 0.18, "sawtooth", 0.06); }, 180);
  }
  boost() { this.beep(180, 0.24, "sawtooth", 0.08, 460); }
  jump() { this.beep(260, 0.14, "sine", 0.07, 520); }
  bump() { this.beep(110, 0.12, "square", 0.07, 60); }
  win() {
    this.beep(523, 0.1, "triangle", 0.1);
    setTimeout(() => this.beep(659, 0.1, "triangle", 0.1), 100);
    setTimeout(() => this.beep(784, 0.14, "triangle", 0.11), 200);
    setTimeout(() => this.beep(1046, 0.24, "triangle", 0.12), 320);
  }
}

function makeSignTexture(title, sub, bg, fg) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 96;
  const g = c.getContext("2d");
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 96);
  g.strokeStyle = "#ffd978";
  g.lineWidth = 6;
  g.strokeRect(4, 4, 248, 88);
  g.fillStyle = fg;
  g.font = "900 26px system-ui, sans-serif";
  g.textAlign = "center";
  g.fillText(title, 128, 44, 234);
  g.font = "700 16px system-ui, sans-serif";
  g.fillText(sub, 128, 72, 234);
  const tex = new CanvasTexture(c);
  return tex;
}

function buildSheruCharacter() {
  const root = new Group();
  const whiteSuit = new MeshLambertMaterial({ color: 0xfbf8f1 });
  const goldMat = new MeshLambertMaterial({ color: 0xf5b938 });
  const maneMat = new MeshLambertMaterial({ color: 0xf3d28c });
  const darkMat = new MeshLambertMaterial({ color: 0x111827 });

  // Torso (White suit jacket)
  const torso = new Mesh(new BoxGeometry(0.95, 1.15, 0.55), whiteSuit);
  torso.position.y = 1.45;
  root.add(torso);

  // Gold Chain
  const chain = new Mesh(new TorusGeometry(0.28, 0.06, 6, 12), goldMat);
  chain.position.set(0, 1.82, 0.22);
  chain.rotation.x = 0.35;
  root.add(chain);

  // Head + Mane
  const head = new Mesh(new BoxGeometry(0.76, 0.72, 0.72), whiteSuit);
  head.position.y = 2.42;
  root.add(head);

  const mane = new Mesh(new SphereGeometry(0.55, 8, 6), maneMat);
  mane.position.set(0, 2.44, -0.08);
  mane.scale.set(1.05, 1.05, 0.85);
  root.add(mane);

  // Sunglasses (facing +Z local forward)
  const shades = new Mesh(new BoxGeometry(0.68, 0.2, 0.12), darkMat);
  shades.position.set(0, 2.48, 0.36);
  root.add(shades);

  // Arms & Legs for simple walk animation
  const armGeo = new BoxGeometry(0.26, 0.9, 0.28);
  const legGeo = new BoxGeometry(0.32, 0.9, 0.34);
  const leftArm = new Mesh(armGeo, whiteSuit);
  leftArm.position.set(-0.64, 1.45, 0);
  const rightArm = new Mesh(armGeo, whiteSuit);
  rightArm.position.set(0.64, 1.45, 0);
  const leftLeg = new Mesh(legGeo, whiteSuit);
  leftLeg.position.set(-0.24, 0.45, 0);
  const rightLeg = new Mesh(legGeo, whiteSuit);
  rightLeg.position.set(0.24, 0.45, 0);

  root.add(leftArm, rightArm, leftLeg, rightLeg);
  root.userData = { leftArm, rightArm, leftLeg, rightLeg };
  return root;
}

function buildPlayerVehicle(spec) {
  const g = new Group();
  const bodyMat = new MeshLambertMaterial({ color: spec.color });
  const accMat = new MeshLambertMaterial({ color: spec.accent });
  const glassMat = new MeshLambertMaterial({ color: 0x0f172a });
  const wheelMat = new MeshLambertMaterial({ color: 0x111111 });
  const glowHead = new MeshBasicMaterial({ color: 0xfff3b0 });
  const glowTail = new MeshBasicMaterial({ color: 0xff3b3b });

  if (spec.id === "bike") {
    const frame = new Mesh(new BoxGeometry(0.75, 0.75, 2.7), bodyMat);
    frame.position.y = 0.75;
    g.add(frame);
    const seat = new Mesh(new BoxGeometry(0.6, 0.25, 1.1), glassMat);
    seat.position.set(0, 1.2, -0.35);
    g.add(seat);
    const bar = new Mesh(new BoxGeometry(1.3, 0.12, 0.12), accMat);
    bar.position.set(0, 1.45, 0.9);
    g.add(bar);
    const wGeo = new CylinderGeometry(0.45, 0.45, 0.3, 10);
    wGeo.rotateZ(Math.PI / 2);
    const fw = new Mesh(wGeo, wheelMat); fw.position.set(0, 0.45, 1.15);
    const rw = new Mesh(wGeo, wheelMat); rw.position.set(0, 0.45, -1.15);
    g.add(fw, rw);
    const hl = new Mesh(new SphereGeometry(0.22, 6, 6), glowHead);
    hl.position.set(0, 1.15, 1.38);
    g.add(hl);
  } else {
    const isJeep = spec.id === "jeep";
    const h = isJeep ? 1.05 : 0.72;
    const base = new Mesh(new BoxGeometry(2.3, h, 4.7), bodyMat);
    base.position.y = isJeep ? 0.95 : 0.72;
    g.add(base);

    const stripe = new Mesh(new BoxGeometry(0.55, 0.06, 4.65), accMat);
    stripe.position.y = isJeep ? 1.5 : 1.1;
    g.add(stripe);

    const cabin = new Mesh(new BoxGeometry(1.9, isJeep ? 0.95 : 0.65, isJeep ? 2.5 : 2.1), glassMat);
    cabin.position.set(0, isJeep ? 1.85 : 1.32, isJeep ? -0.2 : -0.3);
    g.add(cabin);

    if (!isJeep) {
      const spoiler = new Mesh(new BoxGeometry(2.25, 0.14, 0.42), accMat);
      spoiler.position.set(0, 1.35, -2.15);
      g.add(spoiler);
    }

    const hl1 = new Mesh(new BoxGeometry(0.45, 0.2, 0.1), glowHead);
    hl1.position.set(-0.72, 0.78, 2.36);
    const hl2 = hl1.clone(); hl2.position.x = 0.72;
    const tl1 = new Mesh(new BoxGeometry(0.5, 0.2, 0.1), glowTail);
    tl1.position.set(-0.72, 0.78, -2.36);
    const tl2 = tl1.clone(); tl2.position.x = 0.72;
    g.add(hl1, hl2, tl1, tl2);

    const wGeo = new CylinderGeometry(isJeep ? 0.56 : 0.44, isJeep ? 0.56 : 0.44, 0.36, 10);
    wGeo.rotateZ(Math.PI / 2);
    const wheelPos = [[-1.18, 0.45, 1.45], [1.18, 0.45, 1.45], [-1.18, 0.45, -1.45], [1.18, 0.45, -1.45]];
    for (const [wx, wy, wz] of wheelPos) {
      const w = new Mesh(wGeo, wheelMat);
      w.position.set(wx, wy, wz);
      g.add(w);
    }
  }

  // Sheru Bhai seated head silhouette inside/on vehicle
  const driverHead = new Mesh(new SphereGeometry(0.36, 7, 6), new MeshLambertMaterial({ color: 0xfbf8f1 }));
  driverHead.position.set(0, spec.id === "bike" ? 1.85 : 1.5, spec.id === "bike" ? -0.1 : -0.15);
  g.add(driverHead);

  return g;
}

function buildTrafficMesh(kind) {
  const g = new Group();
  if (kind === "auto") {
    const body = new Mesh(new BoxGeometry(1.6, 0.9, 2.6), new MeshLambertMaterial({ color: 0x16a34a }));
    body.position.y = 0.75;
    const top = new Mesh(new BoxGeometry(1.5, 0.85, 2.1), new MeshLambertMaterial({ color: 0xfacc15 }));
    top.position.set(0, 1.55, -0.15);
    g.add(body, top);
  } else {
    const colors = [0x3b82f6, 0xef4444, 0x10b981, 0xf97316, 0xa855f7];
    const col = kind === "goon" ? 0x111827 : colors[Math.floor(Math.random() * colors.length)];
    const body = new Mesh(new BoxGeometry(2.1, 0.85, 4.1), new MeshLambertMaterial({ color: col }));
    body.position.y = 0.72;
    const cab = new Mesh(new BoxGeometry(1.75, 0.65, 2.0), new MeshLambertMaterial({ color: 0x1e293b }));
    cab.position.set(0, 1.38, -0.15);
    g.add(body, cab);
    if (kind === "goon") {
      const siren = new Mesh(new BoxGeometry(0.8, 0.2, 0.3), new MeshBasicMaterial({ color: 0xff5b5b }));
      siren.position.set(0, 1.8, 0);
      g.add(siren);
    }
  }
  return g;
}

export function initSheruCity3D(dom) {
  let save = loadSave();
  const sfx = new CitySFX(save.muted);

  // Renderer
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas: dom.canvas, antialias: save.quality === "high", powerPreference: "high-performance" });
  } catch (err) {
    dom.errorBox.textContent = "WebGL is not supported on this device/browser. Try our 2D Royal City Rush game instead!";
    dom.errorBox.classList.remove("hidden");
    return null;
  }

  const scene = new Scene();
  scene.background = new Color(0x281833); // Warm sunset twilight
  scene.fog = new FogExp2(0x281833, save.quality === "low" ? 0.0085 : 0.0052);

  const camera = new PerspectiveCamera(62, 16 / 9, 0.5, 240);

  function applyQuality(q) {
    save.quality = q;
    persistSave(save);
    const maxDpr = q === "low" ? 1.0 : 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    scene.fog.density = q === "low" ? 0.0085 : 0.0052;
    dom.qualityBtn.textContent = q === "low" ? "⚡ Low" : "✨ High";
  }

  function resize() {
    const rect = dom.canvasBox.getBoundingClientRect();
    const w = Math.max(240, rect.width);
    const h = Math.max(200, rect.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  applyQuality(save.quality);
  resize();
  window.addEventListener("resize", resize);

  // Lighting (fast Hemisphere + Sun Directional, zero shadow maps for mobile speed)
  const hemi = new HemisphereLight(0xffcf87, 0x261c36, 1.15);
  scene.add(hemi);
  const sun = new DirectionalLight(0xffe1a8, 1.25);
  sun.position.set(70, 110, 50);
  scene.add(sun);

  // Ground plane
  const ground = new Mesh(new PlaneGeometry(360, 360), new MeshLambertMaterial({ color: 0x3b352e }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Roads (4x4 grid at -90, -30, 30, 90)
  const ROAD_COORDS = [-90, -30, 30, 90];
  const ROAD_W = 14;
  const roadMat = new MeshLambertMaterial({ color: 0x232226 });
  const dashMat = new MeshBasicMaterial({ color: 0xfde68a });

  for (const c of ROAD_COORDS) {
    const rx = new Mesh(new PlaneGeometry(260, ROAD_W), roadMat);
    rx.rotation.x = -Math.PI / 2;
    rx.position.set(0, 0.02, c);
    scene.add(rx);

    const rz = new Mesh(new PlaneGeometry(ROAD_W, 260), roadMat);
    rz.rotation.x = -Math.PI / 2;
    rz.position.set(c, 0.03, 0);
    scene.add(rz);

    // Center golden lane stripe
    const sx = new Mesh(new PlaneGeometry(250, 0.35), dashMat);
    sx.rotation.x = -Math.PI / 2;
    sx.position.set(0, 0.04, c);
    scene.add(sx);

    const sz = new Mesh(new PlaneGeometry(0.35, 250), dashMat);
    sz.rotation.x = -Math.PI / 2;
    sz.position.set(c, 0.045, 0);
    scene.add(sz);
  }

  // Colliders list for buildings
  const colliders = [];
  function addCollider(cx, cz, w, d) {
    colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 });
  }

  // Landmark 1: SHERU PALACE at (0, -60)
  const palace = new Group();
  const marbleMat = new MeshLambertMaterial({ color: 0xfaf5eb });
  const goldMat = new MeshLambertMaterial({ color: 0xf5b938 });
  const palBase = new Mesh(new BoxGeometry(30, 11, 20), marbleMat);
  palBase.position.set(0, 5.5, -60);
  palace.add(palBase);
  const mainDome = new Mesh(new SphereGeometry(6.5, 12, 8), goldMat);
  mainDome.position.set(0, 12.5, -60);
  palace.add(mainDome);
  for (const [tx, tz] of [[-13, -52], [13, -52], [-13, -68], [13, -68]]) {
    const t = new Mesh(new CylinderGeometry(2.1, 2.3, 14, 8), marbleMat);
    t.position.set(tx, 7, tz);
    const d = new Mesh(new SphereGeometry(2.5, 8, 6), goldMat);
    d.position.set(tx, 14.5, tz);
    palace.add(t, d);
  }
  const palSign = new Mesh(new PlaneGeometry(14, 4.5), new MeshBasicMaterial({ map: makeSignTexture("SHERU PALACE", "ROYAL MANSION HQ", "#161005", "#ffd978") }));
  palSign.position.set(0, 8.8, -49.8);
  palace.add(palSign);
  scene.add(palace);
  addCollider(0, -60, 31, 21);

  // Landmark 2: SHERU AUCTION HOUSE at (60, 60)
  const auctionHall = new Group();
  const hallBody = new Mesh(new BoxGeometry(28, 12, 22), new MeshLambertMaterial({ color: 0x7f1d1d }));
  hallBody.position.set(60, 6, 60);
  const hallDome = new Mesh(new ConeGeometry(9, 7, 8), goldMat);
  hallDome.position.set(60, 15.5, 60);
  const hallSign = new Mesh(new PlaneGeometry(15, 4.8), new MeshBasicMaterial({ map: makeSignTexture("AUCTION HOUSE", "MERI BOLI EK ARAB!", "#f5b938", "#160f04") }));
  hallSign.position.set(60, 9.2, 48.8);
  hallSign.rotation.y = Math.PI;
  auctionHall.add(hallBody, hallDome, hallSign);
  scene.add(auctionHall);
  addCollider(60, 60, 29, 23);

  // Procedural Low-Poly Indian Shops & Buildings in other city blocks
  const BLOCK_CENTERS = [-60, 0, 60];
  const PALETTE = [0xe07a5f, 0xf2cc8f, 0x2a9d8f, 0xe76f51, 0x9b5de5, 0xf4a261, 0x457b9d, 0xd4a373];
  const signTexList = SIGNBOARDS.map((s) => makeSignTexture(s.title, s.sub, s.bg, s.fg));
  let bIdx = 0;

  for (const bx of BLOCK_CENTERS) {
    for (const bz of BLOCK_CENTERS) {
      if ((bx === 0 && bz === -60) || (bx === 60 && bz === 60)) continue;
      // 2 buildings per block
      for (const offset of [-10, 10]) {
        const w = 15 + ((bIdx * 5) % 6);
        const d = 15 + ((bIdx * 7) % 5);
        const h = 9 + ((bIdx * 11) % 16);
        const cx = bx + offset;
        const cz = bz + (offset > 0 ? 7 : -7);
        const col = PALETTE[bIdx % PALETTE.length];

        const mesh = new Mesh(new BoxGeometry(w, h, d), new MeshLambertMaterial({ color: col }));
        mesh.position.set(cx, h / 2, cz);
        scene.add(mesh);

        // Roof gold trim
        const trim = new Mesh(new BoxGeometry(w + 0.5, 0.7, d + 0.5), goldMat);
        trim.position.set(cx, h + 0.35, cz);
        scene.add(trim);

        // Hindi/Hinglish shop signboard on front face
        const sign = new Mesh(new PlaneGeometry(8.5, 3.2), new MeshBasicMaterial({ map: signTexList[bIdx % signTexList.length] }));
        sign.position.set(cx, 4.2, cz + d / 2 + 0.15);
        scene.add(sign);

        addCollider(cx, cz, w + 0.6, d + 0.6);
        bIdx++;
      }
    }
  }

  // Instanced Palm Trees & Streetlights (4 draw calls total!)
  const palmPositions = [];
  const lightPositions = [];
  for (const c of ROAD_COORDS) {
    for (let k = -110; k <= 110; k += 36) {
      if (ROAD_COORDS.some((rc) => Math.abs(rc - k) < 12)) continue;
      palmPositions.push([c + 9.5, k]);
      lightPositions.push([c - 8.5, k + 12]);
    }
  }
  const dummy = new Object3D();
  const trunkInst = new InstancedMesh(new CylinderGeometry(0.32, 0.5, 7, 6), new MeshLambertMaterial({ color: 0x7c4a2d }), palmPositions.length);
  const frondInst = new InstancedMesh(new ConeGeometry(2.8, 3.4, 6), new MeshLambertMaterial({ color: 0x22c55e }), palmPositions.length);
  palmPositions.forEach(([x, z], i) => {
    dummy.position.set(x, 3.5, z); dummy.updateMatrix(); trunkInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 7.6, z); dummy.updateMatrix(); frondInst.setMatrixAt(i, dummy.matrix);
  });
  scene.add(trunkInst, frondInst);

  const poleInst = new InstancedMesh(new CylinderGeometry(0.14, 0.18, 8, 5), new MeshLambertMaterial({ color: 0x475569 }), lightPositions.length);
  const bulbInst = new InstancedMesh(new SphereGeometry(0.45, 6, 5), new MeshBasicMaterial({ color: 0xffe58f }), lightPositions.length);
  lightPositions.forEach(([x, z], i) => {
    dummy.position.set(x, 4, z); dummy.updateMatrix(); poleInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 8.2, z); dummy.updateMatrix(); bulbInst.setMatrixAt(i, dummy.matrix);
  });
  scene.add(poleInst, bulbInst);

  // Player Character + Vehicle
  const sheruMesh = buildSheruCharacter();
  scene.add(sheruMesh);

  let vehicleSpec = VEHICLES.find((v) => v.id === save.selectedVehicle) || VEHICLES[0];
  let vehicleMesh = buildPlayerVehicle(vehicleSpec);
  scene.add(vehicleMesh);

  const player = {
    x: -6,
    y: 0,
    z: -32,
    vy: 0,
    rot: 0,
    inCar: false,
    speed: 0,
    walkPhase: 0,
  };
  const carState = {
    x: 2,
    z: -30,
    rot: Math.PI / 2,
    speed: 0,
  };

  function swapVehicle(id) {
    const spec = VEHICLES.find((v) => v.id === id) || VEHICLES[0];
    vehicleSpec = spec;
    const oldPos = vehicleMesh.position.clone();
    const oldRot = vehicleMesh.rotation.y;
    scene.remove(vehicleMesh);
    vehicleMesh = buildPlayerVehicle(spec);
    vehicleMesh.position.copy(oldPos);
    vehicleMesh.rotation.y = oldRot;
    scene.add(vehicleMesh);
  }

  // Ambient Traffic AI (10 cars/autos)
  const traffic = [];
  for (let i = 0; i < 10; i++) {
    const axis = i % 2 === 0 ? "x" : "z";
    const road = ROAD_COORDS[i % ROAD_COORDS.length];
    const dir = i % 4 < 2 ? 1 : -1;
    const laneOffset = dir * 3.2;
    const mesh = buildTrafficMesh(i % 3 === 0 ? "auto" : "car");
    scene.add(mesh);
    traffic.push({
      mesh,
      axis,
      road,
      dir,
      x: axis === "x" ? -100 + i * 22 : road + laneOffset,
      z: axis === "z" ? -100 + i * 22 : road + laneOffset,
      speed: 11 + (i % 4) * 2.5,
    });
  }

  // Active Mission State
  let mission = null; // { def, timer, step, targets: [{x,z,mesh,collected}], goons: [{x,z,rot,mesh}], rival: null }
  const missionGroup = new Group();
  scene.add(missionGroup);

  function clearMission() {
    while (missionGroup.children.length) missionGroup.remove(missionGroup.children[0]);
    mission = null;
    dom.missionHud.classList.add("hidden");
  }

  function makeBeacon(x, z, color = 0xf5b938, kind = "bag") {
    const g = new Group();
    const beam = new Mesh(new CylinderGeometry(1.4, 1.4, 24, 8, 1, true), new MeshBasicMaterial({ color, transparent: true, opacity: 0.24 }));
    beam.position.y = 12;
    g.add(beam);
    const ring = new Mesh(new TorusGeometry(2.6, 0.28, 6, 16), new MeshBasicMaterial({ color }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.4;
    g.add(ring);
    const core = new Mesh(kind === "bag" ? new BoxGeometry(1.6, 1.6, 1.6) : new SphereGeometry(1.1, 8, 6), new MeshLambertMaterial({ color: 0xffd978 }));
    core.position.y = 2.2;
    g.add(core);
    g.position.set(x, 0, z);
    missionGroup.add(g);
    return { x, z, mesh: g, core, collected: false };
  }

  function startMission(missionId) {
    clearMission();
    const def = MISSIONS.find((m) => m.id === missionId) || MISSIONS[0];
    mission = { def, timer: def.time, targets: [], goons: [], pickedUp: false };

    if (def.id === "bags") {
      const pts = [[30, -30], [90, -30], [90, 30], [-30, 30], [-90, -30]];
      mission.targets = pts.map(([x, z]) => makeBeacon(x, z, 0xf5b938, "bag"));
    } else if (def.id === "race") {
      const pts = [[30, -30], [30, 30], [-30, 30], [-30, -30], [0, -30]];
      mission.targets = pts.map(([x, z]) => makeBeacon(x, z, 0x22d3ee, "cp"));
      mission.targets.forEach((t, idx) => { t.mesh.visible = idx === 0; });
    } else if (def.id === "goons") {
      for (let i = 0; i < 2; i++) {
        const gm = buildTrafficMesh("goon");
        const gx = (player.inCar ? carState.x : player.x) + (i === 0 ? 34 : -34);
        const gz = (player.inCar ? carState.z : player.z) + 26;
        gm.position.set(gx, 0, gz);
        missionGroup.add(gm);
        mission.goons.push({ x: gx, z: gz, rot: 0, mesh: gm });
      }
    } else if (def.id === "boli") {
      mission.targets = [
        makeBeacon(0, -44, 0xf5b938, "bag"),
        makeBeacon(60, 44, 0x25d366, "cp"),
      ];
      mission.targets[1].mesh.visible = false;
    }

    dom.missionHud.classList.remove("hidden");
    dom.missionTitle.textContent = "🎯 " + def.name;
    dom.missionDesc.textContent = def.desc;
    showBanner("🎯 MISSION: " + def.name + "!", 2.2);
    sfx.boost();
  }

  function completeMission(won) {
    if (!mission) return;
    const def = mission.def;
    clearMission();
    if (won) {
      save.coins += def.reward;
      save.missionsDone++;
      persistSave(save);
      sfx.win();
      showBanner("🏆 " + def.name + " COMPLETE! +" + def.reward + " 🪙", 3.0);
      syncHud();
    } else {
      sfx.bump();
      showBanner("⏱️ Time Up! Tap 🎯 Mission to retry!", 2.4);
    }
  }

  // Catchphrase banner
  let bannerTimer = 0;
  function showBanner(msg, dur = 2.2) {
    dom.banner.textContent = msg;
    dom.banner.classList.remove("hidden");
    bannerTimer = dur;
  }

  // Input State (Keyboard + Virtual Joystick + Action Buttons)
  const keys = {};
  const joy = { x: 0, y: 0, active: false, id: null };
  let boostTimer = 0;

  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (state !== "playing") return;
    if (e.code === "KeyE") toggleVehicle();
    else if (e.code === "KeyH") { sfx.horn(); showBanner(CATCHPHRASES[Math.floor(Math.random() * CATCHPHRASES.length)], 1.6); }
    else if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") doBoostOrJump();
    else if (e.code === "KeyM") startNextMission();
    else if (e.code === "KeyP" || e.code === "Escape") pauseGame();
  });
  window.addEventListener("keyup", (e) => { keys[e.code] = false; });

  // Virtual Joystick pointer events
  const joyMax = 42;
  function updateJoy(clientX, clientY) {
    const rect = dom.joyBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > joyMax) { dx = (dx / dist) * joyMax; dy = (dy / dist) * joyMax; }
    joy.x = dx / joyMax;
    joy.y = dy / joyMax;
    dom.joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  dom.joyBase.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    joy.active = true;
    joy.id = e.pointerId;
    dom.joyBase.setPointerCapture(e.pointerId);
    updateJoy(e.clientX, e.clientY);
  });
  dom.joyBase.addEventListener("pointermove", (e) => {
    if (!joy.active || e.pointerId !== joy.id) return;
    updateJoy(e.clientX, e.clientY);
  });
  function resetJoy() {
    joy.active = false; joy.id = null; joy.x = 0; joy.y = 0;
    dom.joyKnob.style.transform = "translate(0px, 0px)";
  }
  dom.joyBase.addEventListener("pointerup", resetJoy);
  dom.joyBase.addEventListener("pointercancel", resetJoy);

  function toggleVehicle() {
    if (player.inCar) {
      player.inCar = false;
      player.x = carState.x + Math.cos(carState.rot) * 3.2;
      player.z = carState.z - Math.sin(carState.rot) * 3.2;
      player.rot = carState.rot;
      sheruMesh.visible = true;
      dom.btnCar.textContent = "🚗 Drive";
      sfx.jump();
    } else {
      const d = Math.hypot(player.x - carState.x, player.z - carState.z);
      if (d > 10) {
        // Protocol summon right beside Sheru Bhai!
        carState.x = player.x + 2.5;
        carState.z = player.z;
        carState.rot = player.rot;
        showBanner("🚗 " + vehicleSpec.name + " Summoned! Full Protocol!", 1.8);
      }
      player.inCar = true;
      sheruMesh.visible = false;
      dom.btnCar.textContent = "🚶 Exit";
      sfx.boost();
    }
  }

  function doBoostOrJump() {
    if (player.inCar) {
      boostTimer = 1.4;
      sfx.boost();
      showBanner("🔥 DOUBLE LIKHO TURBO!", 1.2);
    } else if (player.y <= 0.05) {
      player.vy = 11.5;
      sfx.jump();
    }
  }

  let missionIdx = 0;
  function startNextMission() {
    const m = MISSIONS[missionIdx % MISSIONS.length];
    missionIdx++;
    startMission(m.id);
  }

  dom.btnCar.addEventListener("click", toggleVehicle);
  dom.btnBoost.addEventListener("click", doBoostOrJump);
  dom.btnHorn.addEventListener("click", () => { sfx.horn(); showBanner(CATCHPHRASES[Math.floor(Math.random() * CATCHPHRASES.length)], 1.6); });
  dom.btnMission.addEventListener("click", startNextMission);

  // Collide circle against AABB buildings
  function resolveCollisions(pos, radius) {
    pos.x = MathUtils.clamp(pos.x, -122, 122);
    pos.z = MathUtils.clamp(pos.z, -122, 122);
    for (const b of colliders) {
      const cx = MathUtils.clamp(pos.x, b.minX, b.maxX);
      const cz = MathUtils.clamp(pos.z, b.minZ, b.maxZ);
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < radius * radius) {
        const d = Math.sqrt(d2) || 0.001;
        const push = radius - d;
        pos.x += (dx / d) * push;
        pos.z += (dz / d) * push;
        return true;
      }
    }
    return false;
  }

  // Minimap render
  const mmCtx = dom.minimap.getContext("2d");
  function drawMinimap() {
    const S = 110;
    mmCtx.fillStyle = "rgba(15, 11, 8, 0.88)";
    mmCtx.fillRect(0, 0, S, S);
    const mapX = (x) => ((x + 130) / 260) * S;
    const mapZ = (z) => ((z + 130) / 260) * S;

    // Roads
    mmCtx.strokeStyle = "rgba(245, 185, 56, 0.35)";
    mmCtx.lineWidth = 4;
    for (const c of ROAD_COORDS) {
      const p = mapX(c);
      mmCtx.beginPath(); mmCtx.moveTo(p, 0); mmCtx.lineTo(p, S); mmCtx.stroke();
      mmCtx.beginPath(); mmCtx.moveTo(0, p); mmCtx.lineTo(S, p); mmCtx.stroke();
    }

    // Palace (P) & Auction (A)
    mmCtx.fillStyle = "#ffd978";
    mmCtx.fillRect(mapX(0) - 4, mapZ(-60) - 4, 8, 8);
    mmCtx.fillStyle = "#ef4444";
    mmCtx.fillRect(mapX(60) - 4, mapZ(60) - 4, 8, 8);

    // Mission targets & goons
    if (mission) {
      for (const t of mission.targets) {
        if (!t.collected && t.mesh.visible) {
          mmCtx.fillStyle = "#25d366";
          mmCtx.beginPath(); mmCtx.arc(mapX(t.x), mapZ(t.z), 4.5, 0, Math.PI * 2); mmCtx.fill();
        }
      }
      for (const g of mission.goons) {
        mmCtx.fillStyle = "#ff4444";
        mmCtx.beginPath(); mmCtx.arc(mapX(g.x), mapZ(g.z), 3.8, 0, Math.PI * 2); mmCtx.fill();
      }
    }

    // Player dot
    const px = player.inCar ? carState.x : player.x;
    const pz = player.inCar ? carState.z : player.z;
    mmCtx.fillStyle = "#ffffff";
    mmCtx.beginPath(); mmCtx.arc(mapX(px), mapZ(pz), 4, 0, Math.PI * 2); mmCtx.fill();
  }

  // Share Card (1080x1080 PNG)
  const coverImg = new Image();
  coverImg.crossOrigin = "anonymous";
  coverImg.src = "/images/sheru-city-3d-cover.jpg";

  function drawShareCard() {
    const c = dom.shareCanvas;
    const g = c.getContext("2d");
    const S = 1080;
    const grad = g.createRadialGradient(S / 2, 240, 40, S / 2, S / 2, 740);
    grad.addColorStop(0, "#2f1f14");
    grad.addColorStop(1, "#090705");
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);

    if (coverImg.complete && coverImg.naturalWidth > 0) {
      g.save();
      g.beginPath(); g.roundRect(64, 148, S - 128, 410, 26); g.clip();
      g.drawImage(coverImg, 64, 120, S - 128, 470);
      g.restore();
      g.strokeStyle = "#f5b938"; g.lineWidth = 6;
      g.beginPath(); g.roundRect(64, 148, S - 128, 410, 26); g.stroke();
    }

    g.strokeStyle = "#f5b938"; g.lineWidth = 14;
    g.strokeRect(24, 24, S - 48, S - 48);

    g.fillStyle = "#f5b938";
    g.beginPath(); g.roundRect(170, 56, 740, 66, 33); g.fill();
    g.fillStyle = "#160f04";
    g.font = "900 32px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("🦁 SHERU BHAI CITY 3D • OPEN WORLD 🏎️", S / 2, 100);

    g.fillStyle = "#ffd978";
    g.font = "900 84px system-ui, sans-serif";
    g.fillText("🪙 " + save.coins.toLocaleString("en-IN") + " COINS", S / 2, 680);

    g.fillStyle = "#ffffff";
    g.font = "800 36px system-ui, sans-serif";
    g.fillText(`🎯 Missions Done: ${save.missionsDone}   •   🚗 ${vehicleSpec.name}`, S / 2, 760);

    g.fillStyle = "#f5b938";
    g.font = "800 32px system-ui, sans-serif";
    g.fillText('"Entry nahi, poora protocol hai bhai!"', S / 2, 845);

    g.fillStyle = "#fbf6eb";
    g.font = "800 30px system-ui, sans-serif";
    g.fillText("Play Free 3D Game: sherubhai-boli.pages.dev/sheru-bhai-city-3d/", S / 2, 960);

    const txt = `Main Sheru Bhai City 3D (Open World) khel raha hoon — ${save.coins} Coins & ${save.missionsDone} Missions done! 🦁🏎️ Bina download khelo: https://sherubhai-boli.pages.dev/sheru-bhai-city-3d/`;
    dom.waShare.href = "https://wa.me/?text=" + encodeURIComponent(txt);
  }

  function syncHud() {
    dom.hudCoins.textContent = save.coins.toLocaleString("en-IN");
    dom.hudMissions.textContent = String(save.missionsDone);
    if (dom.garageList) {
      dom.garageList.innerHTML = VEHICLES.map((v) => {
        const owned = save.ownedVehicles.includes(v.id);
        const eq = save.selectedVehicle === v.id;
        const canBuy = save.coins >= v.price;
        const lbl = eq ? "✅ Active" : owned ? "Select" : "Unlock 🪙 " + v.price;
        return `<div class="shop-row">
          <div><strong style="color:#fff;">${v.name}</strong><div style="font-size:0.78rem;color:#c9beaa;">${v.desc}</div></div>
          <button type="button" class="btn ${eq ? "btn-outline" : "btn-gold"} btn-sm" data-veh="${v.id}" ${!owned && !canBuy ? "disabled" : ""}>${lbl}</button>
        </div>`;
      }).join("");
    }
  }

  dom.garageList.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-veh]");
    if (!btn) return;
    const id = btn.dataset.veh;
    const v = VEHICLES.find((x) => x.id === id);
    if (!v) return;
    if (save.ownedVehicles.includes(id)) {
      save.selectedVehicle = id;
      swapVehicle(id);
    } else if (save.coins >= v.price) {
      save.coins -= v.price;
      save.ownedVehicles.push(id);
      save.selectedVehicle = id;
      swapVehicle(id);
      sfx.win();
    }
    persistSave(save);
    syncHud();
  });

  // Pause, Quality, Mute, Fullscreen, Share
  let state = "playing";
  function pauseGame(msg) {
    if (state !== "playing") return;
    state = "paused";
    drawShareCard();
    dom.pauseMsg.textContent = msg || "Paused — Sheru Bhai City 3D";
    dom.pauseOverlay.classList.remove("hidden");
  }
  function resumeGame() {
    state = "playing";
    dom.pauseOverlay.classList.add("hidden");
    lastTs = performance.now();
  }

  dom.pauseBtn.addEventListener("click", () => state === "playing" ? pauseGame() : resumeGame());
  dom.resumeBtn.addEventListener("click", resumeGame);
  dom.qualityBtn.addEventListener("click", () => applyQuality(save.quality === "high" ? "low" : "high"));
  dom.muteBtn.textContent = save.muted ? "🔇" : "🔊";
  dom.muteBtn.addEventListener("click", () => {
    save.muted = !save.muted;
    sfx.muted = save.muted;
    persistSave(save);
    dom.muteBtn.textContent = save.muted ? "🔇" : "🔊";
  });
  dom.fsBtn.addEventListener("click", () => {
    if (!document.fullscreenElement && dom.stage.requestFullscreen) dom.stage.requestFullscreen().catch(() => {});
    else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  });
  dom.dlCardBtn.addEventListener("click", () => {
    const a = document.createElement("a");
    a.download = "sheru-bhai-city-3d.png";
    a.href = dom.shareCanvas.toDataURL("image/png");
    a.click();
    if (window.showToast) window.showToast("3D Score Card PNG saved! 👑");
  });

  document.addEventListener("visibilitychange", () => { if (document.hidden && state === "playing") pauseGame("Auto-paused while tab was hidden"); });
  window.addEventListener("blur", () => { if (state === "playing") pauseGame("Paused — Tap Resume to continue"); });

  // Main Loop & FPS Monitor
  let lastTs = performance.now();
  let fpsFrames = 0;
  let fpsAccum = 0;
  let currentFps = 60;
  let lowFpsSeconds = 0;
  const camTarget = new Vector3();

  function step(dt) {
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) dom.banner.classList.add("hidden");
    }
    if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);

    // Unified input axes (-1..1)
    let ix = joy.x;
    let iy = joy.y;
    if (keys["KeyA"] || keys["ArrowLeft"]) ix = -1;
    if (keys["KeyD"] || keys["ArrowRight"]) ix = 1;
    if (keys["KeyW"] || keys["ArrowUp"]) iy = -1;
    if (keys["KeyS"] || keys["ArrowDown"]) iy = 1;

    if (player.inCar) {
      const throttle = -iy; // Up = forward
      const maxS = vehicleSpec.maxSpeed * (boostTimer > 0 ? 1.45 : 1);
      if (Math.abs(throttle) > 0.1) {
        carState.speed += throttle * vehicleSpec.accel * dt;
      } else {
        carState.speed *= Math.pow(0.18, dt);
      }
      carState.speed = MathUtils.clamp(carState.speed, -14, maxS);

      if (Math.abs(carState.speed) > 0.6) {
        const dirSign = carState.speed >= 0 ? 1 : -1;
        carState.rot -= ix * vehicleSpec.turn * dt * dirSign * Math.min(1, Math.abs(carState.speed) / 10);
      }

      carState.x += Math.sin(carState.rot) * carState.speed * dt;
      carState.z += Math.cos(carState.rot) * carState.speed * dt;
      if (resolveCollisions(carState, 2.0)) {
        carState.speed *= -0.35;
        sfx.bump();
      }
      vehicleMesh.position.set(carState.x, 0, carState.z);
      vehicleMesh.rotation.y = carState.rot;
      // Drift lean
      vehicleMesh.rotation.z = MathUtils.lerp(vehicleMesh.rotation.z, -ix * 0.08 * Math.min(1, Math.abs(carState.speed) / 20), dt * 8);
      dom.hudSpeed.textContent = Math.round(Math.abs(carState.speed) * 3.2) + " km/h";
    } else {
      const moveMag = Math.min(1, Math.hypot(ix, iy));
      const walkSpeed = 13.5;
      if (moveMag > 0.1) {
        // Move relative to camera forward/right
        player.rot = Math.atan2(ix, iy);
        player.x += Math.sin(player.rot) * walkSpeed * moveMag * dt;
        player.z += Math.cos(player.rot) * walkSpeed * moveMag * dt;
        resolveCollisions(player, 0.85);
        player.walkPhase += dt * 11 * moveMag;
      } else {
        player.walkPhase = 0;
      }
      // Gravity / jump
      player.vy -= 28 * dt;
      player.y = Math.max(0, player.y + player.vy * dt);
      if (player.y === 0) player.vy = 0;

      sheruMesh.position.set(player.x, player.y, player.z);
      sheruMesh.rotation.y = player.rot;
      const swing = Math.sin(player.walkPhase) * 0.6;
      sheruMesh.userData.leftArm.rotation.x = swing;
      sheruMesh.userData.rightArm.rotation.x = -swing;
      sheruMesh.userData.leftLeg.rotation.x = -swing;
      sheruMesh.userData.rightLeg.rotation.x = swing;

      vehicleMesh.position.set(carState.x, 0, carState.z);
      vehicleMesh.rotation.y = carState.rot;
      dom.hudSpeed.textContent = "On Foot";
    }

    // Update Ambient Traffic
    const px = player.inCar ? carState.x : player.x;
    const pz = player.inCar ? carState.z : player.z;
    for (const t of traffic) {
      if (t.axis === "x") {
        t.x += t.dir * t.speed * dt;
        if (t.x > 125) t.x = -125;
        if (t.x < -125) t.x = 125;
        t.mesh.rotation.y = t.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        t.z += t.dir * t.speed * dt;
        if (t.z > 125) t.z = -125;
        if (t.z < -125) t.z = 125;
        t.mesh.rotation.y = t.dir > 0 ? 0 : Math.PI;
      }
      t.mesh.position.set(t.x, 0, t.z);

      // Gentle cartoon bounce if bumped
      const d = Math.hypot(px - t.x, pz - t.z);
      if (d < 3.2) {
        if (player.inCar) carState.speed *= -0.45;
        sfx.bump();
      }
    }

    // Update Mission
    if (mission) {
      mission.timer -= dt;
      dom.missionTimer.textContent = Math.max(0, mission.timer).toFixed(1) + "s";

      if (mission.def.id === "bags") {
        let rem = 0;
        for (const t of mission.targets) {
          if (t.collected) continue;
          t.core.rotation.y += dt * 2.5;
          if (Math.hypot(px - t.x, pz - t.z) < 4.5) {
            t.collected = true;
            t.mesh.visible = false;
            sfx.coin();
            showBanner("💰 Money Bag Collected!", 1.2);
          } else rem++;
        }
        dom.missionDesc.textContent = `Bags left: ${rem} / 5`;
        if (rem === 0) completeMission(true);
        else if (mission.timer <= 0) completeMission(false);
      } else if (mission.def.id === "race") {
        const nextIdx = mission.targets.findIndex((t) => !t.collected);
        if (nextIdx === -1) {
          completeMission(true);
        } else {
          const cur = mission.targets[nextIdx];
          cur.core.rotation.y += dt * 3;
          if (Math.hypot(px - cur.x, pz - cur.z) < 5.5) {
            cur.collected = true;
            cur.mesh.visible = false;
            sfx.coin();
            if (nextIdx + 1 < mission.targets.length) mission.targets[nextIdx + 1].mesh.visible = true;
          }
          dom.missionDesc.textContent = `Checkpoint ${nextIdx + 1} / 5`;
          if (mission.timer <= 0) completeMission(false);
        }
      } else if (mission.def.id === "goons") {
        for (const g of mission.goons) {
          const dx = px - g.x;
          const dz = pz - g.z;
          const d = Math.hypot(dx, dz) || 1;
          g.rot = Math.atan2(dx, dz);
          g.x += (dx / d) * 20 * dt;
          g.z += (dz / d) * 20 * dt;
          resolveCollisions(g, 1.8);
          g.mesh.position.set(g.x, 0, g.z);
          g.mesh.rotation.y = g.rot;
          if (d < 3.4) {
            // Bump push away
            if (player.inCar) carState.speed *= 0.6;
            sfx.bump();
          }
        }
        dom.missionDesc.textContent = "Keep driving! Lose the Goon SUVs!";
        if (mission.timer <= 0) completeMission(true);
      } else if (mission.def.id === "boli") {
        if (!mission.pickedUp) {
          const bag = mission.targets[0];
          bag.core.rotation.y += dt * 2.5;
          if (Math.hypot(px - bag.x, pz - bag.z) < 4.5) {
            mission.pickedUp = true;
            bag.collected = true;
            bag.mesh.visible = false;
            mission.targets[1].mesh.visible = true;
            sfx.coin();
            showBanner("💼 Briefcase Got! Rush to Auction House!", 2.2);
          }
          dom.missionDesc.textContent = "1. Grab Briefcase at Sheru Palace";
        } else {
          const drop = mission.targets[1];
          drop.core.rotation.y += dt * 3;
          if (Math.hypot(px - drop.x, pz - drop.z) < 6.0) {
            completeMission(true);
          }
          dom.missionDesc.textContent = "2. Deliver to Sheru Auction House (SE)!";
        }
        if (mission && mission.timer <= 0) completeMission(false);
      }
    }

    // Smooth Third-Person Follow Camera
    const targetRot = player.inCar ? carState.rot : 0;
    const distBack = player.inCar ? 13.5 : 10.5;
    const heightUp = player.inCar ? 6.8 : 6.2;
    const desiredX = px - Math.sin(targetRot) * distBack;
    const desiredZ = pz - Math.cos(targetRot) * distBack;

    camera.position.x = MathUtils.lerp(camera.position.x, desiredX, Math.min(1, dt * 6));
    camera.position.y = MathUtils.lerp(camera.position.y, heightUp + player.y * 0.5, Math.min(1, dt * 6));
    camera.position.z = MathUtils.lerp(camera.position.z, desiredZ, Math.min(1, dt * 6));
    camTarget.set(px, 2.0 + player.y * 0.4, pz);
    camera.lookAt(camTarget);

    drawMinimap();
  }

  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    fpsFrames++;
    fpsAccum += dt;
    if (fpsAccum >= 1.0) {
      currentFps = Math.round(fpsFrames / fpsAccum);
      dom.hudFps.textContent = currentFps + " FPS";
      if (currentFps < 22 && save.quality === "high") {
        lowFpsSeconds++;
        if (lowFpsSeconds >= 3) {
          applyQuality("low");
          showBanner("⚡ Auto-switched to Low Quality for smoother FPS", 2.0);
        }
      } else {
        lowFpsSeconds = 0;
      }
      fpsFrames = 0;
      fpsAccum = 0;
    }

    if (state === "playing") step(dt);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  syncHud();
  showBanner("🦁 Welcome to Sheru Bhai City 3D! Tap 🚗 to Drive!", 2.8);
  requestAnimationFrame(loop);

  return {
    toggleVehicle,
    startMission,
    startNextMission,
    doBoostOrJump,
    pauseGame,
    resumeGame,
    getState: () => ({
      state,
      inCar: player.inCar,
      x: Math.round(player.inCar ? carState.x : player.x),
      z: Math.round(player.inCar ? carState.z : player.z),
      speed: Math.round(Math.abs(carState.speed) * 3.2),
      fps: currentFps,
      mission: mission ? mission.def.id : null,
      coins: save.coins,
      quality: save.quality,
    }),
  };
}
