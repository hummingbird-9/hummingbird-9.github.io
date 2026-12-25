(() => {
  'use strict';

  const scriptSrc = document.currentScript?.src || '';
  const SNOW_FOLDER_URL = scriptSrc
    ? new URL('.', scriptSrc).href
    : new URL('events/winter/', location.href).href;

  window.HBSnowingLakeLogoSnow = function startLogoSnow() {
    const heroLogo = document.querySelector('.home-hero-logo');
    const logoImage = heroLogo?.querySelector('.brand-logo') || null;

    const canvas = document.createElement('canvas');
    canvas.id = 'hbLogoSnowCanvas';
    canvas.className = 'hb-logo-snow-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) { canvas.remove(); return null; }

    const TAU = Math.PI * 2;
    const LOGO_COL = 2;
    const GROUND_COL = 4;
    const LOGO_THIN = 10;
    const LOGO_MOUND_MAX = 46;
    const LOGO_MOUND_GROWTH = 0.022;
    const TAB_COL = 2;
    const TAB_THIN = 4.5;
    const TAB_MOUND_MAX = 15;
    const TAB_MOUND_GROWTH = 0.03;
    const SNOW_REFILL = 2.2;
    const SLOPE = 2.2;
    const START_TRAVEL = 50;
    const START_AREA = 80;
    const LAYER = 3.5;
    const LAYER_PER_R = 0.07;
    const SLOW = 600;
    const BRUSH = 9;
    const GRAVITY = 1500;
    const KNOCK = 450;
    const SHATTER = 1500;
    const IDLE_MELT = 35;
    const MAX_BALLS = 14;
    const MAX_LUMPS = 220;
    const STACK_SINK = 0.2;
    const ABSORB_RATIO = 1.15;
    const BRIDGE_RATIO = 1.2;
    const BRIDGE_MIN_RADIUS = 8.5;
    const SMASH_RADIUS = 36;
    const GROUND_SMASH_SPEED = 40;
    const HIGH_BOUNCE_SPEED = 520;
    const HIGH_GROUND_SPEED = 380;
    const FLIP_FRAMES = [[0, -0.4], [0.12, -0.55], [0.28, 1.3], [0.36, 1.45], [0.47, 1.5], [0.62, 4], [0.72, 4.5], [0.86, 6.6], [0.94, 6.283], [1, 6.283]];
    const FLIP_HOP_FRAMES = [[0, 0], [0.1, 0.02], [0.3, 0.3], [0.4, 0.34], [0.45, 0.3], [0.5, 0.32], [0.8, 0.16], [0.9, 0.01], [0.96, -0.03], [1, 0]];
    const JUMP_FRAMES = [[0, 0], [0.16, 0.36], [0.2, 0.37], [0.24, 0.34], [0.3, 0.36], [0.36, 0.33], [0.46, 0], [1, 0]];
    const JUMP_SX = [[0, 1.55], [0.06, 1.32], [0.16, 0.9], [0.28, 1], [0.44, 1], [0.46, 1.8], [0.52, 1.72], [0.66, 1.4], [0.8, 1.06], [0.9, 0.95], [1, 1]];
    const JUMP_SY = [[0, 0.42], [0.06, 0.68], [0.16, 1.12], [0.28, 1], [0.44, 0.96], [0.46, 0.3], [0.52, 0.34], [0.66, 0.62], [0.8, 0.92], [0.9, 1.05], [1, 1]];
    const RISE_FRAMES = [[0, 0], [0.16, 0.14], [0.3, 0.14], [0.46, 0.5], [0.58, 0.5], [0.7, 0.86], [0.82, 0.86], [1, 1]];
    const SNOWMAN3D_VERSION = '20261225-winter-v5';
    const BURROW_EXTRA_MIN = 0.88;
    const BURROW_EXTRA_RANGE = 0.14;
    const HIDE_HOLD_MIN = 3.4;
    const HIDE_HOLD_RANGE = 1.2;
    const CLIMB_MIN = 0.16;
    const CLIMB_MAX = 0.96;
    const CLIMB_SPEED = 2.2;
    const GRAVE_DELAY = 0.9;
    const NEWCOMER_DELAY = 2.0;
    const SWARM_DURATION = 16;

    const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
    const radiusOf = area => Math.sqrt(Math.max(0, area) / Math.PI);
    const seed = Math.random() * 1000;

    function hash(n) {
      const value = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return value - Math.floor(value);
    }

    function noise1(x) {
      const whole = Math.floor(x);
      const fraction = x - whole;
      const smooth = fraction * fraction * (3 - 2 * fraction);
      return hash(whole) * (1 - smooth) + hash(whole + 1) * smooth;
    }

    let width = 1;
    let height = 1;
    let ratio = 1;
    let stopped = false;
    let frame = 0;
    let last = 0;
    let pausedFrame = false;
    let clearedWhilePaused = false;
    let logoBed = null;
    let groundBed = null;
    let tabBeds = [];
    let nextTabBedId = 1;
    let pieces = [];
    let puffs = [];
    let snowman = null;
    let shakeTime = 0;
    let clock = 0;
    let snowmanCanvas = null;
    let snowmanRenderer = null;
    let snowballCanvas = null;
    let snowballRenderer = null;
    let snowmanLoading = false;
    let newcomerAssetsStarted = false;
    let graveState = null;
    let flowerStates = [];
    let burrowSpace = null;
    let swarm = null;
    let snowmanPpu = 204;
    let snowmanW = 240;
    let snowmanH = 300;
    let snowmanModelKind = '';
    let crucifixState = null;
    let reviveGold = null;
    let surfaceScanAt = 0;
    let surfaceCandidates = [];
    let activeSurfaceEls = [];
    let surfaceBedOf = new Map();
    let balls = [];
    let lumps = [];
    let nextId = 1;
    let held = null;
    let activePointerId = null;
    const heldGrip = { x: 0, y: 0 };
    let lastPointer = null;
    let travel = 0;
    let sweepSpeed = 0;
    let logoDown = null;
    let logoDragged = false;
    let suppressClick = false;
    let suppressClickTimer = 0;
    let pointerPressed = false;
    let cursorValue = '';

    // ---------- Snow beds ----------
    // A bed is a row of columns. `base` is the top outline of the logo (or the
    // bottom of the screen for the landing floor), and `depth` is snow lying above it.
    function buildLogoBed() {
      if (!logoImage || !logoImage.complete || !logoImage.naturalWidth) return null;
      const rect = logoImage.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const maskWidth = Math.max(1, Math.round(rect.width));
      const maskHeight = Math.max(1, Math.round(rect.height));
      const mask = document.createElement('canvas');
      mask.width = maskWidth;
      mask.height = maskHeight;
      const maskCtx = mask.getContext('2d', { willReadFrequently: true });
      if (!maskCtx) return null;
      maskCtx.clearRect(0, 0, maskWidth, maskHeight);
      maskCtx.drawImage(logoImage, 0, 0, maskWidth, maskHeight);
      let pixels;
      try {
        pixels = maskCtx.getImageData(0, 0, maskWidth, maskHeight).data;
      } catch (_) {
        return null;
      }

      const cols = Math.ceil(rect.width / LOGO_COL) + 1;
      const rawTop = new Int32Array(cols).fill(-1);
      for (let i = 0; i < cols; i++) {
        const px0 = Math.min(maskWidth - 1, Math.floor(i * LOGO_COL));
        const px1 = Math.min(maskWidth - 1, Math.ceil((i + 1) * LOGO_COL) - 1);
        for (let y = 0; y < maskHeight; y++) {
          let found = false;
          for (let x = px0; x <= px1; x++) {
            if (pixels[(y * maskWidth + x) * 4 + 3] > 36) { found = true; break; }
          }
          if (found) { rawTop[i] = y; break; }
        }
      }

      // Join the small gaps between letters so snow can bridge them.
      const top = rawTop.slice();
      let cursor = 0;
      while (cursor < cols) {
        if (top[cursor] >= 0) { cursor++; continue; }
        let gapEnd = cursor;
        while (gapEnd < cols && top[gapEnd] < 0) gapEnd++;
        const left = cursor - 1;
        const right = gapEnd;
        if (left >= 0 && right < cols && gapEnd - cursor <= 5 && Math.abs(top[left] - top[right]) <= 14) {
          for (let k = cursor; k < gapEnd; k++) {
            const blend = (k - left) / (right - left);
            top[k] = Math.round(top[left] + (top[right] - top[left]) * blend);
          }
        }
        cursor = gapEnd;
      }

      const bed = {
        id: 'logo',
        seed: 0,
        thin: LOGO_THIN,
        moundMax: LOGO_MOUND_MAX,
        moundGrowth: LOGO_MOUND_GROWTH,
        col: LOGO_COL,
        cols,
        x0: rect.left,
        y0: rect.top,
        base: new Float32Array(cols),
        depth: new Float32Array(cols),
        full: new Float32Array(cols),
        mound: new Float32Array(cols),
        shape: new Float32Array(cols),
        active: new Uint8Array(cols)
      };

      let pos = 0;
      while (pos < cols) {
        if (top[pos] < 0) { pos++; continue; }
        let end = pos;
        while (end + 1 < cols && top[end + 1] >= 0) end++;
        for (let k = pos; k <= end; k++) {
          const edge = Math.min(1, (k - pos + 1) / 4.5, (end - k + 1) / 4.5);
          const easedEdge = edge * edge * (3 - 2 * edge);
          const x = k * LOGO_COL;
          const undulation = 0.82 + 0.22 * noise1(seed + x / 46) + 0.08 * noise1(seed * 1.7 + x / 15);
          const moundNoise = Math.max(0, noise1(seed * 2.3 + x / 64) - 0.28);
          const shape = Math.max(0, easedEdge * undulation);
          const mound = (3.5 + moundNoise * 8) * easedEdge;
          bed.active[k] = 1;
          bed.base[k] = top[k];
          bed.shape[k] = shape;
          bed.mound[k] = mound;
          bed.full[k] = shape * (LOGO_THIN + mound);
          bed.depth[k] = bed.full[k];
        }
        pos = end + 1;
      }
      return bed;
    }

    // The bottom edge is a solid landing floor with no snow pile. Balls and
    // lumps fall onto it, but no snow builds up there.
    function buildGroundBed() {
      const cols = Math.ceil(width / GROUND_COL) + 1;
      return {
        id: 'ground',
        col: GROUND_COL,
        cols,
        x0: 0,
        y0: height,
        floor: true,
        base: new Float32Array(cols),
        depth: new Float32Array(cols),
        full: new Float32Array(cols),
        mound: new Float32Array(cols),
        shape: new Float32Array(cols),
        active: new Uint8Array(cols).fill(1)
      };
    }

    function baseAt(bed, index) { return bed.y0 + bed.base[index]; }
    function surfaceAt(bed, index) { return bed.y0 + bed.base[index] - bed.depth[index]; }
    function columnX(bed, index) { return bed.x0 + (index + 0.5) * bed.col; }
    function colIndex(bed, x) { return clamp(Math.floor((x - bed.x0) / bed.col), 0, bed.cols - 1); }

    function sampleBed(bed, x) {
      if (!bed) return null;
      const index = Math.floor((x - bed.x0) / bed.col);
      if (index < 0 || index >= bed.cols || !bed.active[index]) return null;
      return {
        idx: index,
        base: bed.y0 + bed.base[index],
        surf: bed.y0 + bed.base[index] - bed.depth[index],
        depth: bed.depth[index]
      };
    }

    function allBeds() {
      const list = [];
      if (logoBed) list.push(logoBed);
      for (const bed of tabBeds) list.push(bed);
      if (groundBed) list.push(groundBed);
      return list;
    }

    function bedById(id) {
      if (id === 'logo') return logoBed;
      if (id === 'ground') return groundBed;
      return tabBeds.find(bed => bed.id === id) || null;
    }

    // ---------- Surface snow beds ----------
    function surfaceElements() {
      const groups = [
        '#siteHeader .site-header-actions a.site-tab',
        '.search-bar, .settings-search',
        '.release-note, .game-card',
        'button, a.utility-btn, select.utility-btn'
      ];
      const list = [];
      const seen = new Set();
      for (const selector of groups) {
        let nodes;
        try { nodes = document.querySelectorAll(selector); } catch (_) { continue; }
        for (const el of nodes) {
          if (seen.has(el)) continue;
          if (el.closest('#hbLogoSnowCanvas, #hbSnowball3D, #hbSnowman3D, .hb-winter-prop-canvas, #hbMovingBackground, #hbHummingbirdSwarm')) continue;
          seen.add(el);
          list.push(el);
        }
      }
      return list;
    }

    function surfaceCol(rect) {
      return Math.max(TAB_COL, Math.ceil(rect.width / 300) * 2);
    }

    function layoutTabBed(bed, rect) {
      const col = surfaceCol(rect);
      const cols = Math.max(1, Math.ceil(rect.width / col) + 1);
      bed.col = col;
      bed.cols = cols;
      bed.x0 = rect.left;
      bed.y0 = rect.top;
      bed.width = rect.width;
      bed.base = new Float32Array(cols);
      bed.depth = new Float32Array(cols);
      bed.full = new Float32Array(cols);
      bed.mound = new Float32Array(cols);
      bed.shape = new Float32Array(cols);
      bed.active = new Uint8Array(cols);
      for (let k = 0; k < cols; k++) {
        const x = k * col;
        const edge = Math.min(1, (x + col) / 10, (rect.width - x + col) / 10);
        const eased = edge * edge * (3 - 2 * edge);
        const undulation = 0.8 + 0.25 * noise1(seed + x / 19 + bed.seed) + 0.1 * noise1(seed * 1.9 + x / 7 + bed.seed);
        const moundNoise = Math.max(0, noise1(seed * 2.7 + x / 24 + bed.seed) - 0.22);
        const shape = Math.max(0, eased * undulation);
        const mound = (1.5 + moundNoise * 5) * eased;
        bed.active[k] = 1;
        bed.base[k] = 0;
        bed.shape[k] = shape;
        bed.mound[k] = mound;
        bed.full[k] = shape * (TAB_THIN + mound);
        bed.depth[k] = bed.full[k];
      }
    }

    function createTabBed(el, rect) {
      const bed = {
        id: 'surface-' + nextTabBedId++,
        el,
        isTab: Boolean(el.matches('#siteHeader .site-header-actions a.site-tab')),
        floor: false,
        col: TAB_COL,
        cols: 0,
        x0: rect.left,
        y0: rect.top,
        width: rect.width,
        thin: TAB_THIN,
        moundMax: TAB_MOUND_MAX,
        moundGrowth: TAB_MOUND_GROWTH,
        seed: Math.random() * 500,
        base: null,
        depth: null,
        full: null,
        mound: null,
        shape: null,
        active: null
      };
      layoutTabBed(bed, rect);
      return bed;
    }

    function scanSurfaces() {
      surfaceCandidates = surfaceElements();
      const active = [];
      for (const el of surfaceCandidates) {
        if (!el.isConnected) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 24 || rect.height < 12) continue;
        if (rect.bottom < 2 || rect.top > height - 2 || rect.right < 2 || rect.left > width - 2) continue;
        active.push(el);
        if (active.length >= 36) break;
      }
      activeSurfaceEls = active;
    }

    function syncTabBeds() {
      const now = performance.now();
      if (now - surfaceScanAt > 500 || !activeSurfaceEls.length) {
        surfaceScanAt = now;
        scanSurfaces();
      }
      const present = new Set();
      for (const el of activeSurfaceEls) {
        if (!el.isConnected) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 24 || rect.height < 12) continue;
        if (rect.bottom < 2 || rect.top > height - 2) continue;
        present.add(el);
        let bed = surfaceBedOf.get(el);
        if (!bed) {
          bed = createTabBed(el, rect);
          surfaceBedOf.set(el, bed);
          tabBeds.push(bed);
          continue;
        }
        if (bed.gone) {
          bed.gone = false;
          tabBeds.push(bed);
        }
        const col = surfaceCol(rect);
        if (col !== bed.col || Math.abs(rect.width - bed.width) > 2 || !bed.active[0]) {
          layoutTabBed(bed, rect);
        } else {
          bed.x0 = rect.left;
          bed.y0 = rect.top;
        }
      }
      let removed = false;
      for (const bed of tabBeds) {
        if (!present.has(bed.el) || !bed.el.isConnected) {
          bed.gone = true;
          removed = true;
        }
      }
      if (removed) tabBeds = tabBeds.filter(bed => !bed.gone);
      for (const el of Array.from(surfaceBedOf.keys())) {
        if (!el.isConnected) {
          const old = surfaceBedOf.get(el);
          surfaceBedOf.delete(el);
          tabBeds = tabBeds.filter(bed => bed !== old);
        }
      }
    }

    function heap(bed, at, area, spread, over = 0) {
      if (!bed || !(area > 0.01)) return;
      const low = -spread;
      const high = spread;
      let weight = 0;
      for (let d = low; d <= high; d++) weight += 1 - Math.abs(d) / (spread + 1);
      for (let d = low; d <= high; d++) {
        const i = at + d;
        if (i < 0 || i >= bed.cols || !bed.active[i]) continue;
        const share = (area / bed.col) * ((1 - Math.abs(d) / (spread + 1)) / weight);
        const target = bed.full[i] + over * Math.max(0.35, bed.shape[i]);
        bed.depth[i] = Math.min(Math.max(bed.depth[i], target), bed.depth[i] + share);
      }
    }

    function settleBed(bed, dt) {
      const k = Math.min(0.25, dt * 4);
      for (let i = 1; i < bed.cols; i++) {
        if (!bed.active[i] || !bed.active[i - 1]) continue;
        const diff = bed.depth[i] - bed.depth[i - 1];
        const extra = Math.abs(diff) - SLOPE * (bed.col / 2);
        if (extra <= 0.04) continue;
        const move = Math.sign(diff) * extra * k * 0.55;
        bed.depth[i] = Math.max(0, bed.depth[i] - move);
        bed.depth[i - 1] = Math.max(0, bed.depth[i - 1] + move);
      }
    }

    function updateSnow(dt) {
      const beds = logoBed ? [logoBed, ...tabBeds] : tabBeds.slice();
      for (const bed of beds) {
        for (let i = 0; i < bed.cols; i++) {
          if (!bed.active[i]) continue;
          if (bed.depth[i] >= bed.full[i] - 0.75 && bed.mound[i] < bed.moundMax) {
            const rate = bed.moundGrowth * (0.35 + 0.9 * noise1(seed * 3 + i * 0.061 + bed.seed)) * bed.shape[i];
            const next = Math.min(bed.moundMax, bed.mound[i] + rate * dt);
            const delta = next - bed.mound[i];
            if (delta > 0) {
              const oldFull = bed.full[i];
              bed.mound[i] = next;
              bed.full[i] = bed.shape[i] * (bed.thin + next);
              if (bed.depth[i] >= oldFull - 0.75) bed.depth[i] += bed.full[i] - oldFull;
            }
          }
          if (bed.depth[i] < bed.full[i]) {
            bed.depth[i] = Math.min(bed.full[i], bed.depth[i] + SNOW_REFILL * (0.35 + bed.shape[i]) * dt);
          }
        }
        settleBed(bed, dt);
      }
    }

    // Push snow out of the pointer's path and pile it just ahead, where it slides back down.
    function plough(bed, x0, x1, y, brush, ball = null) {
      if (!bed) return 0;
      const minX = Math.min(x0, x1);
      const maxX = Math.max(x0, x1);
      const c0 = Math.max(0, Math.floor((minX - brush - bed.x0) / bed.col));
      const c1 = Math.min(bed.cols - 1, Math.floor((maxX + brush - bed.x0) / bed.col));
      let carried = 0;
      for (let i = c0; i <= c1; i++) {
        if (!bed.active[i]) continue;
        const cx = columnX(bed, i);
        const offset = cx < minX ? minX - cx : cx > maxX ? cx - maxX : 0;
        if (offset > brush) continue;
        const reach = Math.sqrt(Math.max(0, brush * brush - offset * offset));
        const keep = clamp(baseAt(bed, i) - y - reach, 0, bed.depth[i]);
        if (bed.depth[i] > keep) {
          carried += bed.depth[i] - keep;
          bed.depth[i] = keep;
        }
      }
      if (carried <= 0.02) return 0;
      let area = carried * bed.col;
      if (ball && !ball.gone) {
        ball.area += area;
        ball.r = radiusOf(ball.area);
        area = 0;
        syncChildren(topParent(ball));
      }
      if (area > 0.3) {
        const dir = Math.sign(x1 - x0);
        const spread = Math.max(3, Math.round(brush / (bed.col * 2)));
        if (dir) {
          heap(bed, colIndex(bed, x1 + dir * (brush + 6)), area, spread, 10);
        } else {
          heap(bed, colIndex(bed, x1 - brush - 6), area / 2, spread, 10);
          heap(bed, colIndex(bed, x1 + brush + 6), area / 2, spread, 10);
        }
      }
      return carried;
    }

    // Pick up the top layer of snow from every column a rolling ball crosses.
    function gatherBall(ball, bed, x0, x1, heldMode) {
      const dir = Math.sign(x1 - x0);
      if (!dir) return true;
      let i = Math.floor((x0 - bed.x0) / bed.col);
      const end = Math.floor((x1 - bed.x0) / bed.col);
      let guard = 0;
      while (i !== end && guard++ < 4000) {
        i += dir;
        if (i < 0 || i >= bed.cols || !bed.active[i]) continue;
        const layer = Math.min(bed.depth[i], LAYER + ball.r * LAYER_PER_R);
        if (layer <= 0.001) break;
        bed.depth[i] = Math.max(0, bed.depth[i] - layer);
        ball.area += layer * bed.col;
        ball.r = radiusOf(ball.area);
      }
      syncChildren(ball);
      return true;
    }

    function bridgeBed(bed, x, r) {
      if (!bed || !bed.isTab) return null;
      const aLeft = bed.x0;
      const aRight = bed.x0 + (bed.cols - 1) * bed.col;
      for (const other of tabBeds) {
        if (other === bed || !other.isTab || !other.active || !other.active[0]) continue;
        if (Math.abs(other.y0 - bed.y0) > 8) continue;
        const bLeft = other.x0;
        const bRight = other.x0 + (other.cols - 1) * other.col;
        let gap;
        if (bLeft >= aRight) {
          gap = bLeft - aRight;
          if (x < aRight - 1 || x > bLeft + 2) continue;
        } else if (bRight <= aLeft) {
          gap = aLeft - bRight;
          if (x > aLeft + 1 || x < bRight - 2) continue;
        } else {
          continue;
        }
        if (gap > 30 || r < BRIDGE_MIN_RADIUS || r < gap * BRIDGE_RATIO) continue;
        return other;
      }
      return null;
    }

    function rollBall(root, dx) {
      if (!dx || root.gone) return false;
      const bed = bedById(root.bedId);
      if (!bed) { root.mode = 'air'; root.bedId = null; root.vy = 0; return false; }
      if (!gatherBall(root, bed, root.x, root.x + dx, false)) return false;
      root.x += dx;
      root.spin += dx / root.r;
      root.idle = 0;
      let sample = sampleBed(bed, root.x);
      if (!sample) {
        const across = bridgeBed(bed, root.x, root.r);
        if (across) {
          root.bedId = across.id;
          root.x = clamp(root.x, across.x0 + 0.5, across.x0 + (across.cols - 1) * across.col - 0.5);
          sample = sampleBed(across, root.x);
        }
      }
      if (!sample) {
        root.mode = 'air';
        root.bedId = null;
        root.vy = 0;
        return true;
      }
      root.y = sample.surf - root.r;
      groundHitSnowman(root, dx);
      syncChildren(root);
      return true;
    }

    function spray(x, y, area, speed, spread) {
      const count = clamp(Math.round(area / 50), 3, 16);
      for (let n = 0; n < count; n++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * spread;
        const velocity = speed * (0.4 + Math.random() * 0.8);
        const share = (area / count) * (0.6 + Math.random() * 0.8);
        lumps.push({
          x, y,
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity,
          area: share,
          r: Math.max(1.4, radiusOf(share) * 0.8),
          done: false
        });
      }
      if (lumps.length > MAX_LUMPS) lumps.splice(0, lumps.length - MAX_LUMPS);
    }

    function bedBelow(x, y) {
      for (const bed of allBeds()) {
        const sample = sampleBed(bed, x);
        if (sample && sample.surf >= y - 4) return bed;
      }
      return null;
    }

    function meltBall(ball, bed, dt) {
      const amount = Math.min(ball.area, Math.max(30, ball.area) * dt * 1.2);
      heap(bed, colIndex(bed, ball.x), amount * 0.8, Math.max(4, Math.round((ball.r * 1.6) / bed.col)), 4);
      ball.area -= amount;
      ball.r = radiusOf(ball.area);
      if (ball.r < 2.6) { removeRoot(ball); return; }
      const sample = sampleBed(bed, ball.x);
      if (sample) ball.y = sample.surf - ball.r;
      syncChildren(ball);
    }

    function stepLumps(dt) {
      for (const lump of lumps) {
        if (lump.done) continue;
        const previousY = lump.y;
        lump.vy += GRAVITY * dt;
        lump.x += lump.vx * dt;
        lump.y += lump.vy * dt;
        if (lump.x < -20 || lump.x > width + 20 || lump.y > height + 30) { lump.done = true; continue; }
        if (lump.vy <= 0) continue;
        for (const bed of allBeds()) {
          if (!bed) continue;
          const sample = sampleBed(bed, lump.x);
          if (!sample) continue;
          if (previousY - lump.r <= sample.surf + 4 && lump.y + lump.r >= sample.surf) {
            heap(bed, sample.idx, lump.area, 2, 3);
            lump.done = true;
            break;
          }
        }
      }
      lumps = lumps.filter(lump => !lump.done);
    }

    // ---------- Snowballs and snowmen ----------
    function roots() {
      return balls.filter(ball => !ball.parent && !ball.gone);
    }

    function makeBall(x, y, area, fields = {}) {
      const ball = {
        id: nextId++, x, y, area, r: radiusOf(area), vx: 0, vy: 0, spin: 0,
        idle: 0, damage: 0, mode: 'bed', bedId: null, parent: null, children: [],
        offsetX: 0, movedAt: 0, gone: false, ...fields
      };
      balls.push(ball);
      return ball;
    }

    function topParent(ball) {
      let current = ball;
      while (current.parent) current = current.parent;
      return current;
    }

    function chainOf(root) {
      const list = [];
      let current = root;
      let guard = 0;
      while (current && guard++ < 16) {
        list.push(current);
        current = current.children[0] || null;
      }
      return list;
    }

    function syncChildren(parent) {
      if (!parent) return;
      for (const child of parent.children) {
        const distance = parent.r + child.r - Math.min(parent.r, child.r) * STACK_SINK;
        const reach = (parent.r + child.r) * 0.36;
        child.offsetX = clamp(child.offsetX, -reach, reach);
        child.x = parent.x + child.offsetX;
        child.y = parent.y - Math.sqrt(Math.max(0, distance * distance - child.offsetX * child.offsetX));
        syncChildren(child);
      }
    }

    function detachFromParent(ball) {
      if (!ball.parent) return;
      const parent = ball.parent;
      parent.children = parent.children.filter(child => child !== ball);
      ball.parent = null;
      syncChildren(parent);
    }

    function removeRoot(ball) {
      const root = topParent(ball);
      const removed = new Set(chainOf(root));
      for (const part of removed) part.gone = true;
      balls = balls.filter(part => !removed.has(part));
      if (held && removed.has(held)) {
        held = null;
        activePointerId = null;
        setCursor('');
      }
    }

    function shatterRoot(root, heapBed) {
      if (!root || root.gone) return;
      const parts = chainOf(root);
      const area = parts.reduce((sum, part) => sum + part.area, 0);
      const x = root.x;
      const y = root.y;
      let remaining = area;
      if (heapBed) {
        const sample = sampleBed(heapBed, x);
        if (sample) {
          heap(heapBed, sample.idx, area * 0.85, Math.max(3, Math.round((root.r * 1.4) / heapBed.col)), 120);
          remaining *= 0.15;
        }
      }
      if (remaining > 0.5) spray(x, y, remaining, 320 + root.r * 3.5, 1.5);
      removeRoot(root);
      travel = -40;
    }

    function attachToStack(otherRoot, ball, dx) {
      const otherChain = chainOf(otherRoot);
      const top = otherChain[otherChain.length - 1];
      const total = otherChain.length + chainOf(ball).length;
      if (total > 3) return false;
      detachFromParent(ball);
      ball.parent = top;
      ball.mode = 'stacked';
      ball.bedId = null;
      ball.vx = 0;
      ball.vy = 0;
      ball.idle = 0;
      ball.offsetX = dx;
      top.children.push(ball);
      syncChildren(otherRoot);
      return true;
    }

    function collapseSnowman(otherRoot, incomingRoot) {
      const bed = otherRoot.mode === 'bed' ? bedById(otherRoot.bedId) : bedBelow(otherRoot.x, otherRoot.y);
      shatterRoot(otherRoot, bed);
      shatterRoot(incomingRoot, null);
    }

    function tryStack(root, prevBottom) {
      if (root.vy <= 0) return false;
      for (const other of roots()) {
        if (other === root || other.gone || other.mode !== 'bed') continue;
        const otherChain = chainOf(other);
        const top = otherChain[otherChain.length - 1];
        const dx = root.x - top.x;
        if (Math.abs(dx) > (root.r + top.r) * 0.55) continue;
        const trigger = top.y - top.r * 0.32;
        if (!(prevBottom <= trigger && root.y + root.r >= trigger)) continue;
        const impact = root.vy;
        const rootChainLength = chainOf(root).length;
        const soloStack = otherChain.length === 1 && rootChainLength === 1;
        if (soloStack && impact <= 720 && root.r >= top.r * ABSORB_RATIO) {
          // A bigger falling snowball swallows the smaller one and keeps falling.
          root.area += top.area;
          root.r = radiusOf(root.area);
          removeRoot(top);
          syncChildren(root);
          root.idle = 0;
          return true;
        }
        if (soloStack && impact <= 720 && top.r >= root.r * ABSORB_RATIO) {
          // A bigger resting snowball swallows the smaller one that fell onto it.
          top.area += root.area;
          top.r = radiusOf(top.area);
          const topBed = bedById(other.bedId);
          if (topBed) {
            const sample = sampleBed(topBed, top.x);
            if (sample) top.y = sample.surf - top.r;
          }
          removeRoot(root);
          if (!top.gone) { syncChildren(top); top.idle = 0; }
          return true;
        }
        if (otherChain.length + rootChainLength > 3) {
          collapseSnowman(other, root);
          return true;
        }
        if (impact > 720) {
          root.y = trigger - root.r;
          root.vy = -Math.abs(impact) * 0.22;
          root.vx *= 0.6;
          root.damage += 0.15;
          return true;
        }
        if (root.r > top.r * 0.96 || Math.abs(dx) > (root.r + top.r) * 0.42) {
          root.y = trigger - root.r;
          root.vy = -Math.abs(impact) * 0.18;
          root.vx = root.vx * 0.35 + (dx >= 0 ? 1 : -1) * Math.max(60, Math.abs(root.vx) * 0.5);
          return true;
        }
        root.y = trigger - root.r;
        attachToStack(other, root, dx);
        return true;
      }
      return false;
    }

    function landOnBed(root, bed, impact) {
      if (root.gone) return;
      if (impact > SHATTER) { shatterRoot(root, bed); return; }
      if (impact > KNOCK) {
        const hit = (impact - KNOCK) / (SHATTER - KNOCK);
        root.damage += hit;
        const shed = root.area * Math.min(0.45, 0.06 + 0.3 * hit);
        spray(root.x, root.y + root.r * 0.6, shed, impact * 0.35, 0.5 + hit);
        root.area -= shed;
        root.r = radiusOf(root.area);
        if (root.damage >= 1 || root.r < 4) { shatterRoot(root, bed); return; }
        root.vy = -impact * 0.28;
        root.vx *= 0.7;
        if (-root.vy > 120) return;
      }
      const sample = sampleBed(bed, root.x);
      if (!sample) {
        root.mode = 'air';
        root.bedId = null;
        root.vy = Math.max(root.vy, 0);
        return;
      }
      root.mode = 'bed';
      root.bedId = bed.id;
      root.vy = 0;
      root.vx *= 0.6;
      root.idle = 0;
      root.y = sample.surf - root.r;
      syncChildren(root);
    }

    function keyframes(t, frames) {
      if (t <= frames[0][0]) return frames[0][1];
      for (let i = 1; i < frames.length; i++) {
        if (t <= frames[i][0]) {
          const a = frames[i - 1];
          const b = frames[i];
          return a[1] + (b[1] - a[1]) * ((t - a[0]) / Math.max(0.0001, b[0] - a[0]));
        }
      }
      return frames[frames.length - 1][1];
    }

    const SNOWMAN_DEAD_KEY = 'hummingbird_winter_snowman_dead_v1';

    function readSnowmanDeath() {
      try {
        const raw = localStorage.getItem(SNOWMAN_DEAD_KEY);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data || typeof data.xf !== 'number' || !Number.isFinite(data.xf)) return null;
        if (typeof data.path !== 'string' || !data.path) return null;
        return { xf: clamp(data.xf, 0, 1), path: data.path, props: Boolean(data.props) };
      } catch (_) {
        return null;
      }
    }

    function saveSnowmanDeath(xf, props) {
      try {
        localStorage.setItem(SNOWMAN_DEAD_KEY, JSON.stringify({ xf: clamp(xf, 0, 1), path: location.pathname, props: Boolean(props), at: Date.now() }));
      } catch (_) {}
    }

    function clearSnowmanDeath() {
      try { localStorage.removeItem(SNOWMAN_DEAD_KEY); } catch (_) {}
    }

    function isReloadOfPage(path) {
      if (!path || path !== location.pathname) return false;
      try {
        const entry = performance.getEntriesByType('navigation')[0];
        if (entry && entry.type === 'reload') return true;
      } catch (_) {}
      return false;
    }

    function makeSnowman() {
      return {
        x: snowmanX(),
        homeX: snowmanX(),
        side: 1,
        stage: 'original',
        broken: false,
        breakAt: 0,
        graveAt: 0,
        newcomerAt: 0,
        graveX: 0,
        graveDocY: 0,
        deathSide: 1,
        newcomerFromX: 0,
        newcomerTargetX: 0,
        walkT: 0,
        walkDur: 2,
        walkBob: 0,
        walkRock: 0,
        placeT: 0,
        placeDur: 0.55,
        jumpAroundT: 0,
        jumpAroundDur: 1.5,
        placerHomeX: 0,
        leaveDir: 1,
        reviveT: 0,
        reviveDur: 3.6,
        reviveX: 0,
        reviveDocY: 0,
        reviveMode: '',
        reviveDone: false,
        yaw: 0.7,
        jumpY: 0,
        jumpT: -1,
        jumpDur: 0.62,
        hide: 0,
        hideMode: 'none',
        burrowed: false,
        burrowMode: '',
        burrow: 0,
        climbY: 0,
        climbTarget: 0,
        climbNextAt: 0,
        climbDodgeAt: 0,
        sinkFromDocY: 0,
        sinkFromScreenY: 0,
        sinkToScreenY: 0,
        burrowDocY: 0,
        burrowFromScrollY: 0,
        burrowExtra: 0,
        sinkDur: 0.34,
        hideHold: 0,
        riseT: 0,
        riseDur: 2.1,
        riseFromClimb: 0,
        lookedHold: false,
        dodgeLockUntil: 0,
        flipT: -1,
        flipDur: 0.95,
        flipPitch: 0,
        flipY: 0,
        wobble: 0,
        wobbleV: 0,
        squashX: 1,
        squashY: 1,
        dodgeAt: -1,
        dodgeKind: '',
        dodgeFromX: 0,
        dodgeToX: 0,
        dodgeT: 0,
        dodgeDur: 0.38,
        dodgeDir: 0,
        showKind: '',
        showT: 0,
        showDur: 0,
        nextShowAt: 1.2,
        swarmAt: 0,
        swarmStarted: false
      };
    }

    function loadScriptOnce(src) {
      return new Promise(resolve => {
        const existing = Array.from(document.scripts).find(script => script.src === src);
        if (existing) {
          if (existing.dataset.hbLoaded === '1') { resolve(); return; }
          existing.addEventListener('load', () => resolve(), { once: true });
          existing.addEventListener('error', () => resolve(), { once: true });
          return;
        }
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.addEventListener('load', () => { script.dataset.hbLoaded = '1'; resolve(); }, { once: true });
        script.addEventListener('error', () => resolve(), { once: true });
        document.head.appendChild(script);
      });
    }

    function initSnowman3D() {
      if (snowmanLoading || (snowmanRenderer && snowballRenderer) || !snowman) return;
      snowmanLoading = true;
      const base = new URL('snowman/', SNOW_FOLDER_URL).href;
      Promise.all([
        loadScriptOnce(new URL('snowman-model.js?v=' + SNOWMAN3D_VERSION, base).href),
        loadScriptOnce(new URL('snowman3d.js?v=' + SNOWMAN3D_VERSION, base).href),
        loadScriptOnce(new URL('snowball3d.js?v=' + SNOWMAN3D_VERSION, base).href)
      ]).then(() => {
        if (stopped) return;
        if (!snowmanRenderer && window.HBSnowmanModel && window.HBSnowman3D) {
          const surface = document.createElement('canvas');
          surface.id = 'hbSnowman3D';
          surface.setAttribute('aria-hidden', 'true');
          document.body.appendChild(surface);
          const renderer = window.HBSnowman3D.create(surface, window.HBSnowmanModel, base, () => {
            if (!stopped) drawSnowman3D();
          }, { whiten: 0.62 });
          if (renderer) {
            snowmanCanvas = surface;
            snowmanRenderer = renderer;
            snowmanModelKind = 'original';
          } else {
            surface.remove();
          }
        }
        if (!snowballRenderer && window.HBSnowball3D) {
          const ballSurface = document.createElement('canvas');
          ballSurface.id = 'hbSnowball3D';
          ballSurface.setAttribute('aria-hidden', 'true');
          const ballRenderer = window.HBSnowball3D.create(ballSurface);
          if (ballRenderer) {
            if (snowmanCanvas) document.body.insertBefore(ballSurface, snowmanCanvas);
            else document.body.appendChild(ballSurface);
            snowballCanvas = ballSurface;
            snowballRenderer = ballRenderer;
          }
        }
        layoutSnowmanCanvas();
      });
    }

    function snowmanActive() {
      return Boolean(snowman && !snowman.broken && (snowman.stage === 'original' || snowman.stage === 'new'));
    }

    function snowmanHittable() {
      if (!snowman || snowman.broken) return false;
      return snowman.stage === 'original' || snowman.stage === 'new' || snowman.stage === 'placer-leave';
    }

    function wallInsetX() {
      return Math.max(58, Math.min(96, width * 0.14));
    }

    function snowmanX(side = 1) {
      const inset = wallInsetX();
      return side < 0 ? inset : width - inset;
    }

    function wallTargetX(side) {
      return snowmanX(side);
    }

    function snowmanFootOffset() {
      return snowmanPpu * 0.07;
    }

    function easeOutBack(t) {
      const value = clamp(t, 0, 1);
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(value - 1, 3) + c1 * Math.pow(value - 1, 2);
    }

    function snowmanBaseY() {
      const s = snowman;
      if (!s) return height;
      const foot = snowmanFootOffset();
      if (s.stage === 'reviving' || s.stage === 'cataclysm' || s.stage === 'revive-wait') {
        return s.reviveDocY - window.scrollY;
      }
      let baseY = height - foot;
      if (s.burrowed) {
        if (s.burrowMode === 'under') {
          if (s.hideMode === 'sinking') {
            const t = clamp(s.burrow, 0, 1);
            const eased = t * t * (3 - 2 * t);
            baseY = s.sinkFromScreenY + (s.sinkToScreenY - s.sinkFromScreenY) * eased;
          } else if (s.hideMode === 'hidden') {
            baseY = height + snowmanH + snowmanPpu * 0.15;
          }
        } else if (s.hideMode === 'sinking') {
          const t = clamp(s.burrow, 0, 1);
          const eased = t * t * (3 - 2 * t);
          baseY = s.sinkFromDocY + (s.burrowDocY - s.sinkFromDocY) * eased - window.scrollY;
        } else if (s.hideMode === 'hidden') {
          baseY = s.burrowDocY - window.scrollY;
        }
      }
      return baseY - (s.climbY || 0) * snowmanPpu;
    }

    function removeBurrowSpace() {
      burrowSpace?.remove();
      burrowSpace = null;
    }

    function startBurrow() {
      const s = snowman;
      if (!s || s.hideMode !== 'none') return;
      const foot = snowmanFootOffset();
      const sinkDocY = window.scrollY + height - foot;
      const docBottom = document.documentElement.scrollHeight - foot - 2;
      const room = docBottom - sinkDocY;
      const wanted = Math.round(height * (BURROW_EXTRA_MIN + Math.random() * BURROW_EXTRA_RANGE));
      s.burrowFromScrollY = window.scrollY;
      s.burrowExtra = 0;
      s.sinkFromDocY = sinkDocY;
      s.sinkFromScreenY = height - foot;
      if (room > 80) {
        s.burrowMode = 'page';
        s.burrowExtra = Math.min(wanted, room);
        s.burrowDocY = sinkDocY + s.burrowExtra;
        s.sinkToScreenY = height - foot + s.burrowExtra;
      } else {
        s.burrowMode = 'under';
        s.burrowDocY = sinkDocY;
        s.sinkToScreenY = height + snowmanH + snowmanPpu * 0.15;
      }
      s.hideMode = 'sinking';
      s.burrowed = true;
      s.burrow = 0;
      s.hide = 0;
      s.sinkDur = 0.34;
      s.climbY = 0;
      s.climbTarget = 0;
      s.side = s.x >= width / 2 ? 1 : -1;
      s.jumpT = -1;
      s.jumpY = 0;
      s.flipT = -1;
      s.flipPitch = 0;
      s.flipY = 0;
      s.dodgeAt = -1;
      s.dodgeKind = '';
      s.dodgeDir = 0;
      s.dodgeToX = s.x;
      s.showKind = '';
      s.showT = 0;
      s.wobble = 0;
      s.wobbleV = 0;
      s.lookedHold = false;
    }

    function finishClimb() {
      const s = snowman;
      s.hideMode = 'none';
      s.hide = 0;
      s.burrow = 0;
      s.burrowed = false;
      s.burrowMode = '';
      s.climbY = 0;
      s.climbTarget = 0;
      s.side = s.x >= width / 2 ? 1 : -1;
      s.x = wallTargetX(s.side);
      s.homeX = s.x;
      removeBurrowSpace();
      s.wobble = 0;
      s.wobbleV = 0;
      s.squashX = 0.88;
      s.squashY = 1.14;
      s.nextShowAt = clock + 1.4;
      s.hideHold = 0;
      s.riseT = 0;
      s.lookedHold = false;
      s.dodgeDir = 0;
      s.dodgeToX = s.x;
      s.dodgeLockUntil = clock + 0.9;
    }

    function climbThreat() {
      const s = snowman;
      if (!s || !snowmanActive()) return null;
      if (clock < (s.dodgeLockUntil || 0)) return null;
      const ppu = snowmanPpu;
      const baseY = snowmanBaseY();
      const cx = s.x;
      const cy = baseY - ppu * 0.52;
      const bodyR = ppu * 0.3;
      let best = null;
      for (const root of roots()) {
        if (root.gone || root.parent) continue;
        const r = root.r;
        if (r < SMASH_RADIUS) continue;
        if (root.mode === 'air') {
          if (root.vy <= 0) continue;
          const dy = cy - root.y;
          const tti = dy / Math.max(80, root.vy);
          if (tti < -0.05 || tti > 0.62) continue;
          const px = root.x + root.vx * Math.max(0, tti);
          if (Math.abs(px - cx) > r + bodyR + 16) continue;
          if (!best || tti < best.tti) best = { tti, x: px, y: cy, r, mode: 'air' };
        } else if (root.mode === 'bed' && root.bedId === 'ground' && s.climbY < 0.86) {
          const speed = root.groundSpeed || 0;
          const dir = root.groundDir || 0;
          if (speed < 24 || dir === 0) continue;
          const dist = cx - root.x;
          if (dist * dir <= 0) continue;
          const gap = Math.abs(dist) - r - bodyR;
          const ttc = gap / speed;
          if (ttc < -0.05 || ttc > 0.5) continue;
          if (!best || ttc < best.tti) best = { tti: ttc, x: root.x + dir * Math.abs(dist), y: height - r, r, mode: 'ground' };
        }
      }
      return best;
    }

    function updateClimb(dt) {
      const s = snowman;
      const ppu = snowmanPpu;
      if (s.hideMode === 'hidden' && s.burrowMode === 'under') {
        s.hideHold -= dt;
        if (s.hideHold <= 0) {
          s.hideMode = 'rising';
          s.riseT = 0;
          s.riseDur = 1.85 + Math.random() * 0.45;
          s.riseFromClimb = 1;
          s.climbY = 1;
          s.climbTarget = 1;
          s.climbDodgeAt = 0;
        }
        return;
      }
      const targetX = wallTargetX(s.side);
      const dx = targetX - s.x;
      const threat = climbThreat();
      const dodging = Boolean(threat && clock >= (s.climbDodgeAt || 0));
      if (dodging) {
        const bodyCenterY = snowmanBaseY() - ppu * 0.52;
        const away = threat.x <= s.x ? 1 : -1;
        const near = Math.abs(threat.x - s.x) < threat.r + ppu * 0.44 + 24;
        s.side = near ? away : (s.side === away ? -away : away);
        const climbUp = threat.mode === 'ground' || threat.y > bodyCenterY;
        s.climbTarget = climbUp ? CLIMB_MAX : CLIMB_MIN;
        s.climbDodgeAt = clock + 0.3;
        s.hideHold = Math.max(s.hideHold || 0, 0.9);
        s.wobbleV += (Math.random() < 0.5 ? -1 : 1) * 2.8;
      }
      const scurry = Math.abs(targetX - s.x) > 40 ? 620 : 540;
      const step = scurry * dt;
      s.x += clamp(dx, -step, step);
      if (s.hideMode === 'hidden') {
        if (clock >= (s.climbNextAt || 0) && !dodging) {
          s.climbTarget = CLIMB_MIN + 0.12 + Math.random() * (CLIMB_MAX - CLIMB_MIN - 0.18);
          s.climbNextAt = clock + 0.7 + Math.random() * 0.8;
        }
        s.yaw += dt * 3.6;
        s.climbY += clamp(s.climbTarget - s.climbY, -CLIMB_SPEED * dt, CLIMB_SPEED * dt);
        s.hideHold -= dt;
        if (!s.lookedHold && window.scrollY > s.burrowFromScrollY + 30) {
          s.lookedHold = true;
          s.hideHold = Math.max(s.hideHold, 1.8);
        }
        if (s.hideHold <= 0 && !threat) {
          s.hideMode = 'rising';
          s.riseT = 0;
          s.riseDur = 1.85 + Math.random() * 0.45;
          s.riseFromClimb = s.climbY;
        }
      } else if (s.hideMode === 'rising') {
        s.riseT += dt;
        const u = Math.min(1, s.riseT / s.riseDur);
        s.yaw += dt * 5;
        s.wobbleV += (Math.random() - 0.5) * 16 * dt;
        if (!dodging) s.climbTarget = Math.max(0, s.riseFromClimb * (1 - keyframes(u, RISE_FRAMES)));
        s.climbY += clamp(s.climbTarget - s.climbY, -CLIMB_SPEED * 1.15 * dt, CLIMB_SPEED * 1.15 * dt);
        if (u >= 1) finishClimb();
      }
      s.x = clamp(s.x, 36, width - 36);
    }

    function updateSnowmanCanvasPosition() {
      if (!snowmanCanvas || !snowman) return;
      const baseY = snowmanBaseY();
      const foot = snowmanFootOffset();
      const left = Math.round(snowman.x - snowmanW / 2);
      const top = Math.round(baseY + foot - snowmanH);
      const transform = `translate3d(${left}px, ${top}px, 0)`;
      if (snowmanCanvas.style.transform !== transform) snowmanCanvas.style.transform = transform;
    }

    function disposeSnowmanRenderer() {
      if (snowmanRenderer) {
        try { snowmanRenderer.dispose(); } catch (_) {}
        snowmanRenderer = null;
      }
      if (snowmanCanvas) {
        snowmanCanvas.remove();
        snowmanCanvas = null;
      }
    }

    function startNewcomerAssets() {
      if (newcomerAssetsStarted) return;
      newcomerAssetsStarted = true;
      const base = new URL('snowman/', SNOW_FOLDER_URL).href;
      const files = ['snowman-model.js', 'snowman3d.js', 'newcomer-model.js', 'grave-model.js', 'flowers-a-model.js', 'flowers-b-model.js', 'crucifix-model.js'];
      Promise.all(files.map(file => loadScriptOnce(new URL(file + '?v=' + SNOWMAN3D_VERSION, base).href))).then(() => {
        if (stopped) return;
        if (snowman && (snowman.stage === 'aftermath' || snowman.stage === 'placer-enter' || snowman.stage === 'placer-place' || snowman.stage === 'placer-jump' || snowman.stage === 'placer-leave' || snowman.stage === 'new' || snowman.stage === 'reviving')) {
          if (snowman.stage === 'aftermath') ensureNewcomerRenderer();
          else if (snowman.stage === 'reviving' || snowman.stage === 'revive-wait') ensureOriginalRenderer();
        }
      });
    }

    function ensureSnowmanRenderer(kind, model, options) {
      if (snowmanCanvas && snowmanRenderer && snowmanModelKind === kind) return true;
      if (!window.HBSnowman3D || !model) return false;
      disposeSnowmanRenderer();
      const base = new URL('snowman/', SNOW_FOLDER_URL).href;
      const surface = document.createElement('canvas');
      surface.id = 'hbSnowman3D';
      surface.setAttribute('aria-hidden', 'true');
      document.body.appendChild(surface);
      const renderer = window.HBSnowman3D.create(surface, model, base, () => {
        if (!stopped) drawSnowman3D();
      }, options);
      if (!renderer) {
        surface.remove();
        return false;
      }
      snowmanCanvas = surface;
      snowmanRenderer = renderer;
      snowmanModelKind = kind;
      layoutSnowmanCanvas();
      return true;
    }

    function ensureNewcomerRenderer() {
      if (snowmanCanvas && snowmanRenderer && snowmanModelKind === 'newcomer') return true;
      if (!window.HBSnowman3D || !window.HBNewcomerModel) {
        startNewcomerAssets();
        return false;
      }
      return ensureSnowmanRenderer('newcomer', window.HBNewcomerModel, { whiten: 0.32 });
    }

    function ensureOriginalRenderer() {
      if (snowmanCanvas && snowmanRenderer && snowmanModelKind === 'original') return true;
      if (!window.HBSnowman3D || !window.HBSnowmanModel) {
        startNewcomerAssets();
        return false;
      }
      return ensureSnowmanRenderer('original', window.HBSnowmanModel, { whiten: 0.62 });
    }

    function disposeCrucifixRenderer() {
      if (crucifixState) {
        try { crucifixState.renderer.dispose(); } catch (_) {}
        crucifixState.canvas.remove();
        crucifixState = null;
      }
    }

    function layoutSnowmanCanvas() {
      if (!snowman) return;
      if (snowballRenderer && snowballCanvas) {
        snowballRenderer.resize(width, height, window.devicePixelRatio || 1);
      }
      if (snowmanCanvas && snowmanRenderer) {
        snowmanW = clamp(Math.round(width * 0.54), 200, 250);
        snowmanH = clamp(Math.round(height * 0.46), 250, 310);
        snowmanPpu = snowmanRenderer.resize(snowmanW, snowmanH, window.devicePixelRatio || 1) || snowmanPpu;
      }
      updateSnowmanCanvasPosition();
      layoutProps();
    }

    function revivePoseProgress(s) {
      const p = clamp((s.reviveT || 0) / Math.max(0.01, s.reviveDur || 1), 0, 1);
      return p * p * (3 - 2 * p);
    }

    function snowmanColliders() {
      const s = snowman;
      const ppu = snowmanPpu;
      if (s.stage === 'reviving' || s.stage === 'cataclysm' || s.stage === 'revive-wait') {
        const baseY = snowmanBaseY();
        const lying = 1 - revivePoseProgress(s);
        const lean = lying * ppu * 0.34;
        const twist = Math.sin(clock * 3.2) * lying * 0.05;
        return [
          { x: s.x - lean * 0.6 + twist * ppu, y: baseY - ppu * 0.26, r: ppu * 0.24 },
          { x: s.x - lean * 0.25 + twist * ppu, y: baseY - ppu * 0.52, r: ppu * 0.2 },
          { x: s.x + lean * 0.25, y: baseY - ppu * 0.76, r: ppu * 0.17 }
        ];
      }
      const baseY = snowmanBaseY() - s.jumpY * ppu;
      const lean = s.wobble * ppu * 0.3;
      return [
        { x: s.x + lean * 0.2, y: baseY - ppu * 0.24, r: ppu * 0.33 },
        { x: s.x + lean * 0.55, y: baseY - ppu * 0.5, r: ppu * 0.28 },
        { x: s.x + lean, y: baseY - ppu * 0.77, r: ppu * 0.24 }
      ];
    }

    function hitSnowman(root, prevBottom, prevX, prevY) {
      const s = snowman;
      if (!snowmanHittable() || root.gone) return;
      const px = Number.isFinite(prevX) ? prevX : root.x;
      const py = Number.isFinite(prevY) ? prevY : root.y;
      const segX = root.x - px;
      const segY = root.y - py;
      const segLen2 = segX * segX + segY * segY;
      let best = null;
      for (const part of snowmanColliders()) {
        const t = segLen2 > 0.0001 ? clamp(((part.x - px) * segX + (part.y - py) * segY) / segLen2, 0, 1) : 0;
        const hitX = px + segX * t;
        const hitY = py + segY * t;
        const dx = hitX - part.x;
        const dy = hitY - part.y;
        const min = root.r + part.r;
        const dist = Math.hypot(dx, dy);
        if (dist >= min) continue;
        const overlap = min - dist;
        if (!best || overlap > best.overlap) best = { part, dx, dy, dist, min, overlap };
      }
      if (!best) return;
      if (s.stage !== 'original' && s.stage !== 'new') {
        breakSnowman(root);
        return;
      }
      const speed = Math.hypot(root.vx, root.vy);
      if (root.r >= SMASH_RADIUS && speed >= 40) {
        breakSnowman(root);
        return;
      }
      let nx = best.dist > 0.001 ? best.dx / best.dist : 0;
      let ny = best.dist > 0.001 ? best.dy / best.dist : -1;
      if (ny > 0.75) ny = -1;
      if (Math.abs(nx) < 0.35) {
        const side = Math.abs(root.vx) > 20 ? Math.sign(root.vx) : (root.x >= s.x ? 1 : -1);
        nx = side * 0.5;
        ny = Math.min(ny, -0.6);
      }
      const length = Math.hypot(nx, ny) || 1;
      nx /= length;
      ny /= length;
      if (speed >= HIGH_BOUNCE_SPEED) {
        const side = Math.abs(nx) > 0.25 ? Math.sign(nx) : (root.x >= s.x ? 1 : -1);
        root.x = best.part.x + nx * (best.min + 1);
        root.y = best.part.y + ny * (best.min + 1);
        root.vx = side * Math.max(760, speed * 1.3);
        root.vy = -clamp(speed * 0.28, 260, 480);
        root.spin += side * 0.8;
        if (root.r >= SMASH_RADIUS) {
          s.wobbleV += side * (1.2 + Math.min(2, speed / 400));
          s.nextShowAt = clock + 0.2;
        }
        return;
      }
      root.x = best.part.x + nx * (best.min + 0.5);
      root.y = best.part.y + ny * (best.min + 0.5);
      const vn = root.vx * nx + root.vy * ny;
      if (vn < 0) {
        const bounce = 1.35;
        root.vx = (root.vx - bounce * vn * nx) * 0.82;
        root.vy = (root.vy - bounce * vn * ny) * 0.82;
      }
      if (Math.abs(root.vx) < 30 && Math.abs(root.vy) < 30) root.vy = Math.min(root.vy, -60);
      root.spin += (root.vx >= 0 ? 1 : -1) * 0.4;
      if (root.r >= SMASH_RADIUS) {
        s.wobbleV += (nx >= 0 ? 1 : -1) * (1.2 + Math.min(2, speed / 400));
        s.nextShowAt = clock + 0.2;
      }
    }

    function groundHitSnowman(root, dx) {
      const s = snowman;
      if (!snowmanHittable() || root.gone) return;
      if (s.hideMode !== 'none' || s.burrowed) return;
      if (Math.abs(snowmanBaseY() - (height - snowmanFootOffset())) > snowmanPpu * 0.4) return;
      const bodyBaseY = snowmanBaseY() - s.jumpY * snowmanPpu;
      if (root.y + root.r < bodyBaseY - snowmanPpu * 1.12 || root.y - root.r > bodyBaseY + snowmanPpu * 0.18) return;
      const move = dx || 0;
      const speed = Math.max(Math.abs(root.vx), Math.abs(move) * 55);
      const prevX = root.x - move;
      const segMin = Math.min(prevX, root.x);
      const segMax = Math.max(prevX, root.x);
      for (const part of snowmanColliders()) {
        if (Math.abs(part.y - root.y) >= part.r + root.r) continue;
        const hitX = Math.min(Math.max(part.x, segMin), segMax);
        const dxPart = hitX - part.x;
        const dyPart = root.y - part.y;
        if (Math.hypot(dxPart, dyPart) >= root.r + part.r) continue;
        if (s.stage !== 'original' && s.stage !== 'new') {
          breakSnowman(root);
          return;
        }
        if (root.r >= SMASH_RADIUS && speed >= GROUND_SMASH_SPEED) {
          breakSnowman(root);
          return;
        }
      }
      const dist = Math.abs(root.x - s.x);
      const reach = snowmanPpu * 0.2 + root.r * 0.45;
      if (dist > reach) return;
      const side = root.x >= s.x ? 1 : -1;
      const movingRight = move > 0.02 || root.vx > 4;
      const movingLeft = move < -0.02 || root.vx < -4;
      const toward = dist > 0.5
        ? ((s.x > root.x && movingRight) || (s.x < root.x && movingLeft))
        : (movingRight || movingLeft);
      if (snowmanActive() && root.r >= SMASH_RADIUS && toward && speed > 20 && s.hideMode === 'none' && s.flipT < 0 && s.jumpT < 0 && s.dodgeAt < 0 && clock >= (s.dodgeLockUntil || 0)) {
        s.dodgeKind = 'jump';
        s.dodgeDir = -side;
        s.dodgeToX = clamp(s.x - side * dodgeJumpDistance(root), 36, Math.max(36, width - 36));
        s.dodgeAt = clock;
        s.showKind = '';
        s.showT = 0;
        return;
      }
      const high = speed >= HIGH_GROUND_SPEED;
      const launch = () => {
        root.mode = 'air';
        root.bedId = null;
        root.x = s.x + side * (reach + 2);
        root.vx = side * Math.max(820, speed * 1.4);
        root.vy = -clamp(speed * 0.38, 420, 560);
        root.bouncedAt = clock;
        root.spin += side * 0.8;
      };
      if (root.r < SMASH_RADIUS) {
        if (speed > 12) {
          if (high) {
            launch();
          } else {
            root.vx = side * Math.max(95, speed * 0.62);
            root.x = s.x + side * (reach + 1);
            root.bouncedAt = clock;
          }
        }
        return;
      }
      if (speed > 12) {
        if (high) {
          launch();
          s.wobbleV += side * 0.8;
        } else {
          root.vx = side * Math.max(70, speed * 0.5);
          root.x = s.x + side * (reach + 1);
          root.bouncedAt = clock;
          s.wobbleV += side * 0.45;
        }
      } else if (speed >= 5) {
        s.wobbleV += side * 0.12;
      }
    }

    function breakSnowman(ball) {
      const s = snowman;
      if (!s || !snowmanHittable()) return;
      const stage = s.stage;
      const baseY = snowmanBaseY() - s.jumpY * snowmanPpu;
      const cx = s.x;
      const cy = baseY - snowmanPpu * 0.48;
      s.broken = true;
      s.dodgeAt = -1;
      s.dodgeKind = '';
      s.hideMode = 'none';
      s.hide = 0;
      s.burrow = 0;
      s.burrowed = false;
      s.burrowMode = '';
      s.climbY = 0;
      s.climbTarget = 0;
      s.jumpT = -1;
      s.jumpY = 0;
      s.flipT = -1;
      s.flipPitch = 0;
      s.flipY = 0;
      s.dodgeDir = 0;
      s.dodgeToX = s.x;
      s.showKind = '';
      removeBurrowSpace();
      shakeTime = 0.45;
      const boost = ball ? Math.min(600, Math.abs(ball.vy) * 0.25) : 0;
      for (let n = 0; n < 130; n++) {
        const y = baseY - snowmanPpu * (0.04 + Math.random() * 0.96);
        const spread = snowmanPpu * (0.08 + 0.2 * Math.random());
        const x = cx + (Math.random() - 0.5) * 2 * spread;
        const angle = Math.atan2(y - cy, x - cx) + (Math.random() - 0.5) * 0.8;
        const speed = 160 + Math.random() * 480 + boost;
        pieces.push({
          kind: 'snow',
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 140 - Math.random() * 240,
          r: 1.8 + Math.random() * Math.random() * 6.5,
          rot: Math.random() * TAU,
          vr: (Math.random() - 0.5) * 16,
          life: 1.1 + Math.random() * 0.9,
          bounced: 0
        });
      }
      const bits = [
        { kind: 'hat', x: cx, y: baseY - snowmanPpu * 0.94, r: snowmanPpu * 0.11 },
        { kind: 'carrot', x: cx + snowmanPpu * 0.06, y: baseY - snowmanPpu * 0.62, r: snowmanPpu * 0.035 },
        { kind: 'coal', x: cx - snowmanPpu * 0.05, y: baseY - snowmanPpu * 0.78, r: 2.2 },
        { kind: 'coal', x: cx + snowmanPpu * 0.04, y: baseY - snowmanPpu * 0.74, r: 2.2 },
        { kind: 'coal', x: cx, y: baseY - snowmanPpu * 0.42, r: 2.4 },
        { kind: 'coal', x: cx, y: baseY - snowmanPpu * 0.28, r: 2.6 }
      ];
      for (const bit of bits) {
        const dx = bit.x - cx;
        const dy = bit.y - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const speed = 280 + Math.random() * 320 + boost;
        pieces.push({
          kind: bit.kind,
          x: bit.x,
          y: bit.y,
          vx: (dx / dist) * speed + (Math.random() - 0.5) * 160,
          vy: (dy / dist) * speed - 260 - Math.random() * 160,
          r: bit.r,
          rot: (Math.random() - 0.5) * 0.6,
          vr: (Math.random() - 0.5) * 20,
          life: 1.7 + Math.random() * 0.5,
          bounced: 0
        });
      }
      for (let n = 0; n < 16; n++) {
        const angle = Math.random() * TAU;
        const speed = 30 + Math.random() * 150;
        const life = 0.55 + Math.random() * 0.45;
        puffs.push({
          x: cx + (Math.random() - 0.5) * snowmanPpu * 0.36,
          y: cy + (Math.random() - 0.5) * 70,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          r: 8 + Math.random() * 16,
          grow: 36 + Math.random() * 64,
          life,
          max: life
        });
      }
      if (ball) {
        ball.vy *= 0.55;
        ball.vx *= 0.5;
      }
      disposeSnowmanRenderer();
      if (stage === 'original' || stage === 'new') {
        if (stage === 'new') clearProps(true);
        s.stage = 'aftermath';
        s.breakAt = clock;
        s.reviveMode = '';
        s.deathSide = cx >= width / 2 ? 1 : -1;
        s.graveX = clamp(cx, 60, Math.max(60, width - 60));
        s.graveDocY = window.scrollY + height - snowmanFootOffset() - 1;
        saveSnowmanDeath(s.graveX / Math.max(1, width), false);
        startNewcomerAssets();
      } else if (stage === 'placer-enter' || stage === 'placer-place' || stage === 'placer-jump' || stage === 'placer-leave') {
        beginCataclysm(cx);
      } else {
        beginCataclysm(cx);
      }
    }

    function startPlacerArrival() {
      const s = snowman;
      if (!s || s.stage !== 'aftermath') return;
      if (!ensureNewcomerRenderer()) return;
      if (!createProps()) return;
      const sep = Math.max(snowmanW * 0.4, 108) + (graveState ? graveState.w * 0.4 : 90);
      const minX = Math.max(46, snowmanW * 0.34);
      let target = s.graveX - sep;
      if (target < minX) target = s.graveX + sep;
      target = clamp(target, minX, Math.max(minX, width - minX));
      s.newcomerTargetX = target;
      s.placerHomeX = target;
      const fromRight = (s.deathSide || (s.graveX >= width / 2 ? 1 : -1)) < 0;
      s.newcomerFromX = fromRight ? width + snowmanW * 0.55 + 24 : -snowmanW * 0.55 - 24;
      s.x = s.newcomerFromX;
      s.side = fromRight ? 1 : -1;
      s.leaveDir = s.graveX >= target ? 1 : -1;
      s.walkT = 0;
      s.walkDur = clamp(Math.abs(target - s.newcomerFromX) / 310, 1.4, 2.6);
      s.walkBob = 0;
      s.walkRock = 0;
      s.placeT = 0;
      s.jumpAroundT = 0;
      s.placed = false;
      s.stage = 'placer-enter';
      s.broken = false;
      s.hideMode = 'none';
      s.burrowed = false;
      s.burrowMode = '';
      s.climbY = 0;
      s.climbTarget = 0;
      s.dodgeAt = -1;
      s.dodgeKind = '';
      s.showKind = '';
      s.yaw = 0.62;
      snowmanPpu = snowmanRenderer.resize(snowmanW, snowmanH, window.devicePixelRatio || 1) || snowmanPpu;
      layoutProps();
      updateSnowmanCanvasPosition();
    }

    function stepPlacerEnter(dt) {
      const s = snowman;
      s.walkT += dt;
      const u = Math.min(1, s.walkT / s.walkDur);
      const eased = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      s.x = s.newcomerFromX + (s.newcomerTargetX - s.newcomerFromX) * eased;
      const stride = u * s.walkDur * 6.2;
      const moving = u < 1 ? 1 : 0;
      s.walkBob = Math.abs(Math.sin(stride)) * 0.06 * moving;
      s.walkRock = Math.sin(stride) * 0.14 * moving;
      s.wobble = s.walkRock;
      if (u >= 1) {
        s.x = s.newcomerTargetX;
        s.placerHomeX = s.x;
        s.walkBob = 0;
        s.walkRock = 0;
        s.wobble = 0;
        s.wobbleV = 0;
        s.placeT = 0;
        s.placed = false;
        s.stage = 'placer-place';
      }
    }

    function stepPlacerPlace(dt) {
      const s = snowman;
      s.placeT += dt;
      if (!s.placed && s.placeT >= 0.2) {
        s.placed = true;
        plantProps();
        s.squashX = 1.14;
        s.squashY = 0.82;
      }
      if (s.placeT >= s.placeDur) {
        s.jumpAroundT = 0;
        s.placerHomeX = s.x;
        s.walkT = 0;
        s.stage = 'placer-jump';
      }
    }

    function stepPlacerJump(dt) {
      const s = snowman;
      s.jumpAroundT += dt;
      const u = Math.min(1, s.jumpAroundT / s.jumpAroundDur);
      const hop = Math.abs(Math.sin(u * Math.PI * 3));
      s.walkT = s.jumpAroundT;
      s.walkBob = hop * 0.16;
      s.walkRock = Math.sin(u * Math.PI * 3) * 0.18;
      s.x = clamp(s.placerHomeX + Math.sin(u * Math.PI * 4) * Math.min(30, snowmanW * 0.12), 36, width - 36);
      s.yaw = 0.5 + Math.sin(u * Math.PI * 5) * 0.5;
      if (u >= 1) {
        s.x = s.placerHomeX;
        s.walkBob = 0;
        s.walkRock = 0;
        s.leaveDir = s.placerHomeX <= s.graveX ? -1 : 1;
        s.newcomerFromX = s.x;
        s.newcomerTargetX = s.leaveDir > 0 ? width + snowmanW * 0.55 + 24 : -snowmanW * 0.55 - 24;
        s.walkT = 0;
        s.walkDur = clamp(Math.abs(s.newcomerTargetX - s.x) / 330, 1.0, 2.2);
        s.stage = 'placer-leave';
      }
    }

    function stepPlacerLeave(dt) {
      const s = snowman;
      s.walkT += dt;
      const u = Math.min(1, s.walkT / s.walkDur);
      const eased = u * u;
      s.x = s.newcomerFromX + (s.newcomerTargetX - s.newcomerFromX) * eased;
      const stride = u * s.walkDur * 6.2;
      const moving = u < 1 ? 1 : 0;
      s.walkBob = Math.abs(Math.sin(stride)) * 0.07 * moving;
      s.walkRock = Math.sin(stride) * 0.16 * moving;
      s.wobble = s.walkRock;
      for (const root of roots()) {
        if (root.gone || root.parent || root.r < SMASH_RADIUS) continue;
        if (root.mode !== 'bed' && root.mode !== 'air') continue;
        let hit = false;
        for (const part of snowmanColliders()) {
          if (Math.hypot(root.x - part.x, root.y - part.y) < root.r + part.r) { hit = true; break; }
        }
        if (hit) {
          breakSnowman(root);
          return;
        }
      }
      if (u >= 1) {
        s.x = s.newcomerTargetX;
        s.walkBob = 0;
        s.walkRock = 0;
        s.wobble = 0;
        disposeSnowmanRenderer();
        s.stage = 'dead';
        s.reviveMode = '';
        saveSnowmanDeath(s.graveX / Math.max(1, width), true);
      }
    }

    function startGraveOnly() {
      const s = snowman;
      if (!s || s.stage !== 'grave') return;
      if (!window.HBSnowman3D || !window.HBGraveModel || !window.HBFlowersAModel || !window.HBFlowersBModel) {
        startNewcomerAssets();
        return;
      }
      if (!createProps()) return;
      plantProps(true);
      layoutProps();
    }

    function startReloadRevive() {
      const s = snowman;
      if (!s || s.stage !== 'reloaded') return;
      if (!window.HBCrucifixModel || !window.HBGraveModel || !window.HBFlowersAModel || !window.HBFlowersBModel || !window.HBSnowman3D) {
        startNewcomerAssets();
        return;
      }
      if (!createProps()) return;
      plantProps(true);
      layoutProps();
      s.reviveMode = 'normal';
      s.stage = 'revive-wait';
      startRevive('normal');
    }

    function startRevive(mode) {
      const s = snowman;
      if (!s) return;
      if (!ensureOriginalRenderer()) {
        s.stage = 'revive-wait';
        s.reviveMode = mode === 'cataclysm' ? 'cataclysm' : 'normal';
        return;
      }
      if (!window.HBCrucifixModel || !window.HBSnowman3D) {
        s.stage = 'revive-wait';
        s.reviveMode = mode === 'cataclysm' ? 'cataclysm' : 'normal';
        startNewcomerAssets();
        return;
      }
      const base = new URL('snowman/', SNOW_FOLDER_URL).href;
      if (!crucifixState) {
        const canvas = makePropCanvas('hbCrucifix3D');
        const renderer = window.HBSnowman3D.create(canvas, window.HBCrucifixModel, base, () => {
          if (!stopped) drawProps();
        }, { whiten: 0 });
        if (renderer) crucifixState = { canvas, renderer, x: 0, baseY: 0, w: 0, h: 0, ppu: 0 };
        else canvas.remove();
      }
      if (!reviveGold) {
        reviveGold = document.createElement('canvas');
        reviveGold.id = 'hbReviveGold';
        reviveGold.setAttribute('aria-hidden', 'true');
        document.body.appendChild(reviveGold);
      }
      reviveGold.width = Math.max(1, Math.round(width));
      reviveGold.height = Math.max(1, Math.round(height));
      reviveGold.style.width = width + 'px';
      reviveGold.style.height = height + 'px';
      reviveGold.style.display = 'block';
      s.reviveMode = mode === 'cataclysm' ? 'cataclysm' : 'normal';
      s.stage = s.reviveMode === 'cataclysm' ? 'cataclysm' : 'reviving';
      s.reviveT = 0;
      s.reviveDur = 3.7;
      s.reviveDone = false;
      const reviveInset = Math.max(80, snowmanW * 0.5);
      s.reviveX = clamp(s.reviveMode === 'cataclysm' ? s.x : s.graveX, reviveInset, Math.max(reviveInset, width - reviveInset));
      s.reviveDocY = s.reviveMode === 'cataclysm' ? window.scrollY + height - snowmanFootOffset() - 1 : s.graveDocY;
      const boost = s.reviveMode === 'cataclysm';
      if (reviveGold) reviveGold.style.zIndex = boost ? '2147483001' : '';
      if (snowmanCanvas) snowmanCanvas.style.zIndex = boost ? '2147483002' : '';
      if (crucifixState) crucifixState.canvas.style.zIndex = boost ? '2147483002' : '';
      s.x = s.reviveX;
      s.broken = true;
      s.hideMode = 'none';
      s.burrowed = false;
      s.burrowMode = '';
      s.climbY = 0;
      s.climbTarget = 0;
      s.jumpT = -1;
      s.jumpY = 0;
      s.flipT = -1;
      s.flipPitch = 0;
      s.flipY = 0;
      s.wobble = 0;
      s.wobbleV = 0;
      s.showKind = '';
      snowmanPpu = snowmanRenderer.resize(snowmanW, snowmanH, window.devicePixelRatio || 1) || snowmanPpu;
      layoutProps();
      updateSnowmanCanvasPosition();
    }

    function stepRevive(dt) {
      const s = snowman;
      s.reviveT += dt;
      const p = clamp(s.reviveT / s.reviveDur, 0, 1);
      if (reviveGold) {
        const g = reviveGold.getContext('2d');
        if (g) drawReviveGold(g, s, p);
      }
      if (p >= 1 && !s.reviveDone) {
        s.reviveDone = true;
        if (s.reviveMode === 'normal') finishReviveToActive();
      }
    }

    function finishReviveToActive() {
      const s = snowman;
      clearSnowmanDeath();
      s.stage = 'new';
      s.broken = false;
      s.x = clamp(s.graveX, 40, Math.max(40, width - 40));
      s.homeX = s.x;
      s.side = s.x >= width / 2 ? 1 : -1;
      s.yaw = 0.6;
      s.hideMode = 'none';
      s.burrowed = false;
      s.burrowMode = '';
      s.climbY = 0;
      s.climbTarget = 0;
      s.jumpT = -1;
      s.jumpY = 0;
      s.flipT = -1;
      s.flipPitch = 0;
      s.flipY = 0;
      s.showKind = '';
      s.showT = 0;
      s.squashX = 1.12;
      s.squashY = 0.86;
      s.nextShowAt = clock + 1.2;
      s.dodgeLockUntil = clock + 1.5;
      s.reviveT = 0;
      s.reviveDone = false;
      disposeCrucifixRenderer();
      hideReviveGold();
      if (snowmanCanvas) snowmanCanvas.style.zIndex = '';
      updateSnowmanCanvasPosition();
    }

    function hideReviveGold() {
      if (!reviveGold) return;
      reviveGold.style.display = 'none';
      const g = reviveGold.getContext('2d');
      if (g) g.clearRect(0, 0, reviveGold.width, reviveGold.height);
    }

    function beginCataclysm(preferX) {
      const s = snowman;
      if (!s) return;
      if (graveState && !graveState.planted) clearProps(false);
      const planted = Boolean(graveState && graveState.planted);
      const deathX = Number.isFinite(s.graveX) && s.graveX > 0 ? s.graveX : (Number.isFinite(preferX) ? preferX : s.x);
      saveSnowmanDeath(deathX / Math.max(1, width), planted);
      if (Number.isFinite(preferX)) s.x = preferX;
      s.broken = true;
      s.stage = 'cataclysm';
      s.reviveMode = '';
      s.reviveT = 0;
      s.reviveDone = false;
      s.hideMode = 'none';
      s.burrowed = false;
      s.burrowMode = '';
      disposeSnowmanRenderer();
      disposeCrucifixRenderer();
      hideReviveGold();
      startHummingbirdSwarm({ cataclysm: true });
    }

    function makePropCanvas(id) {
      const canvas = document.createElement('canvas');
      canvas.id = id;
      canvas.className = 'hb-winter-prop-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      return canvas;
    }

    function addPropPuffs(x, baseScreenY, amount) {
      if (baseScreenY < -80 || baseScreenY > height + 120) return;
      for (let n = 0; n < amount; n++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
        const speed = 30 + Math.random() * 130;
        const life = 0.45 + Math.random() * 0.4;
        puffs.push({
          x: x + (Math.random() - 0.5) * 50,
          y: baseScreenY - 6 + (Math.random() - 0.5) * 10,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          r: 6 + Math.random() * 12,
          grow: 24 + Math.random() * 44,
          life,
          max: life
        });
      }
    }

    function createProps() {
      const s = snowman;
      if (!s) return false;
      if (graveState) return true;
      if (!window.HBSnowman3D || !window.HBGraveModel || !window.HBFlowersAModel || !window.HBFlowersBModel) {
        startNewcomerAssets();
        return false;
      }
      const base = new URL('snowman/', SNOW_FOLDER_URL).href;
      const gravePpu = snowmanPpu * 0.74;
      const graveSize = Math.max(120, Math.round(gravePpu * 1.4712));
      const graveX = clamp(s.graveX, graveSize * 0.3, Math.max(graveSize * 0.3, width - graveSize * 0.3));
      const graveCanvas = makePropCanvas('hbGrave3D');
      const graveRenderer = window.HBSnowman3D.create(graveCanvas, window.HBGraveModel, base, () => {
        if (!stopped) drawProps();
      }, { whiten: 0.1 });
      if (!graveRenderer) {
        graveCanvas.remove();
        return false;
      }
      const actualGravePpu = graveRenderer.resize(graveSize, graveSize, window.devicePixelRatio || 1) || gravePpu;
      graveState = {
        canvas: graveCanvas,
        renderer: graveRenderer,
        x: graveX,
        docY: s.graveDocY,
        ppu: actualGravePpu,
        w: graveSize,
        h: graveSize,
        placedAt: clock,
        yaw: 0,
        carried: true,
        planted: false
      };
      const flowerSize = Math.max(68, Math.round(snowmanPpu * 0.46 * 1.4712));
      const offset = graveSize * 0.36 + flowerSize * 0.26;
      const margin = flowerSize * 0.24;
      const leftPos = graveX - offset;
      const rightPos = graveX + offset;
      let posA = leftPos >= margin ? leftPos : null;
      let posB = rightPos <= width - margin ? rightPos : null;
      if (posA === null) posA = clamp(graveX + offset + flowerSize * 0.45, margin, width - margin);
      if (posB === null) {
        const behind = posA - flowerSize * 0.62;
        posB = behind >= margin ? behind : Math.min(width - margin, posA + flowerSize * 0.62);
      }
      const flowerDefs = [
        { id: 'hbFlower3DA', model: window.HBFlowersAModel, x: posA, delay: 0.08, yaw: 0.15, mirror: 1 },
        { id: 'hbFlower3DB', model: window.HBFlowersBModel, x: posB, delay: 0.24, yaw: -0.2, mirror: -1 }
      ];
      const flowerPositions = [posA, posB];
      for (let defIndex = 0; defIndex < flowerDefs.length; defIndex++) {
        const def = flowerDefs[defIndex];
        const canvas = makePropCanvas(def.id);
        const renderer = window.HBSnowman3D.create(canvas, def.model, base, () => {
          if (!stopped) drawProps();
        }, { whiten: 0 });
        if (!renderer) {
          canvas.remove();
          continue;
        }
        const ppu = renderer.resize(flowerSize, flowerSize, window.devicePixelRatio || 1) || snowmanPpu * 0.46;
        flowerStates.push({
          canvas,
          renderer,
          x: clamp(def.x, margin, Math.max(margin, width - margin)),
          docY: s.graveDocY + 2,
          ppu,
          w: flowerSize,
          h: flowerSize,
          placedAt: clock + def.delay,
          yaw: def.yaw,
          mirror: def.mirror,
          delay: def.delay,
          slot: defIndex,
          carried: true,
          planted: false
        });
      }
      return true;
    }

    function clearProps(puff) {
      const spots = [];
      if (graveState) {
        spots.push({ x: graveState.x, baseY: graveState.docY - window.scrollY });
        try { graveState.renderer.dispose(); } catch (_) {}
        graveState.canvas.remove();
        graveState = null;
      }
      for (const flower of flowerStates) {
        spots.push({ x: flower.x, baseY: flower.docY - window.scrollY });
        try { flower.renderer.dispose(); } catch (_) {}
        flower.canvas.remove();
      }
      flowerStates = [];
      if (puff) {
        for (const spot of spots) addPropPuffs(spot.x, spot.baseY, 10);
      }
    }

    function plantProps(immediate) {
      const s = snowman;
      if (!s || !graveState) return;
      if (!graveState.planted) {
        graveState.planted = true;
        graveState.carried = false;
        graveState.placedAt = immediate ? clock - 2 : clock;
        if (!immediate) addPropPuffs(graveState.x, graveState.docY - window.scrollY, 14);
      }
      for (const flower of flowerStates) {
        if (flower.planted) continue;
        flower.planted = true;
        flower.carried = false;
        flower.placedAt = immediate ? clock - 2 : clock + (flower.delay || 0);
        if (!immediate) addPropPuffs(flower.x, flower.docY - window.scrollY, 5);
      }
      if (!immediate) saveSnowmanDeath(s.graveX / Math.max(1, width), true);
    }

    function layoutProps() {
      const resizeProp = (state, factor) => {
        const ppu = snowmanPpu * factor;
        const size = Math.max(68, Math.round(ppu * 1.4712));
        state.ppu = state.renderer.resize(size, size, window.devicePixelRatio || 1) || ppu;
        state.w = size;
        state.h = size;
      };
      if (graveState) resizeProp(graveState, 0.74);
      for (const flower of flowerStates) resizeProp(flower, 0.46);
    }

    function positionPropCanvas(state, baseScreenY) {
      const left = Math.round(state.x - state.w / 2);
      const top = Math.round(baseScreenY + state.ppu * 0.07 - state.h);
      const transform = `translate3d(${left}px, ${top}px, 0)`;
      if (state.canvas.style.transform !== transform) state.canvas.style.transform = transform;
      const visible = baseScreenY > -state.h - 80 && top < height + 80;
      const visibility = visible ? 'visible' : 'hidden';
      if (state.canvas.style.visibility !== visibility) state.canvas.style.visibility = visibility;
      return visible;
    }

    function drawProps() {
      if (!snowman) return;
      const s = snowman;
      const drawState = (state, popDur, sway, flip) => {
        if (state.carried) {
          const baseY = snowmanBaseY();
          const isGrave = state === graveState;
          const bob = (s.walkBob || 0) * snowmanPpu;
          const jumpBob = s.stage === 'placer-jump' ? bob : 0;
          let cx;
          let top;
          if (isGrave) {
            cx = s.x - s.side * snowmanW * 0.16;
            top = Math.round(baseY - snowmanH * 1.04 - bob * 0.6 + jumpBob * 0.4);
          } else {
            const slot = state.slot === 0 ? -1 : 1;
            const lift = state.slot === 0 ? -6 : 6;
            cx = s.x + s.side * snowmanW * 0.26 + slot * state.w * 0.16;
            top = Math.round(baseY - snowmanH * 0.66 - bob * 1.1 + lift - jumpBob * 0.5);
          }
          const left = Math.round(cx - state.w / 2);
          const transform = `translate3d(${left}px, ${top}px, 0)`;
          if (state.canvas.style.transform !== transform) state.canvas.style.transform = transform;
          if (state.canvas.style.visibility !== 'visible') state.canvas.style.visibility = 'visible';
          state.renderer.render({
            x: 0,
            y: 0,
            yaw: state.yaw + Math.sin(clock * 4.2 + state.x * 0.01) * 0.12,
            pitch: 0,
            roll: Math.sin(clock * 5.1) * 0.08 + (isGrave ? s.side * -0.18 : 0),
            scaleX: 1,
            scaleY: 1,
            scaleZ: 1,
            visible: true
          });
          return;
        }
        if (!state.planted) {
          if (state.canvas.style.visibility !== 'hidden') state.canvas.style.visibility = 'hidden';
          return;
        }
        const baseScreenY = state.docY - window.scrollY;
        if (!positionPropCanvas(state, baseScreenY)) return;
        const t = clamp((clock - state.placedAt) / popDur, 0, 1);
        const pop = t >= 1 ? 1 : easeOutBack(t);
        const scaleY = Math.max(0.02, pop);
        const scaleX = (1 + (1 - Math.min(1, pop)) * 0.18) * flip;
        state.renderer.render({
          x: 0,
          y: 0,
          yaw: state.yaw + Math.sin(clock * 1.4 + state.x * 0.01) * sway,
          pitch: 0,
          roll: Math.sin(clock * 1.7 + state.x * 0.013) * sway,
          scaleX,
          scaleY,
          scaleZ: 1,
          visible: true
        });
      };
      if (graveState) drawState(graveState, 0.55, 0.025, 1);
      for (const flower of flowerStates) drawState(flower, 0.5, 0.02, flower.mirror);
      if (crucifixState && s.stage === 'reviving') drawRevive();
    }

    function drawRevive() {
      const s = snowman;
      if (!s || !crucifixState || !crucifixState.renderer) return;
      const p = clamp(s.reviveT / Math.max(0.01, s.reviveDur), 0, 1);
      const eased = p * p * (3 - 2 * p);
      const baseScreenY = s.reviveDocY - window.scrollY;
      const w = clamp(Math.round(snowmanPpu * 0.98), 140, 220);
      const h = clamp(Math.round(snowmanPpu * 1.24), 180, 280);
      if (crucifixState.w !== w || crucifixState.h !== h) {
        crucifixState.w = w;
        crucifixState.h = h;
        crucifixState.ppu = crucifixState.renderer.resize(w, h, window.devicePixelRatio || 1) || snowmanPpu;
      }
      const cx = s.reviveX;
      const cyCenter = baseScreenY - snowmanPpu * (0.22 + 0.5 * eased);
      const jitterX = p < 1 ? Math.sin(clock * 23.7) * 5 + Math.sin(clock * 31) * 2.5 : Math.sin(clock * 13.1) * 2;
      const jitterY = p < 1 ? Math.sin(clock * 19.3) * 4 + Math.sin(clock * 43.1) * 2 : Math.sin(clock * 11.7) * 2;
      const scale = 0.65 + 0.55 * eased + (p < 1 ? Math.sin(clock * 47) * 0.06 : 0.02 * Math.sin(clock * 9.3));
      const left = Math.round(cx + jitterX - w / 2);
      const top = Math.round(cyCenter + jitterY - h * 0.5);
      const transform = `translate3d(${left}px, ${top}px, 0)`;
      if (crucifixState.canvas.style.transform !== transform) crucifixState.canvas.style.transform = transform;
      if (crucifixState.canvas.style.visibility !== 'visible') crucifixState.canvas.style.visibility = 'visible';
      const spinSpeed = p < 1 ? 7.5 : 4.2;
      const yaw = clock * spinSpeed + Math.sin(clock * 7.3) * 0.18;
      const roll = Math.PI + Math.sin(clock * 9.7) * 0.16 + Math.sin(clock * 3.1) * 0.1;
      const pitch = Math.sin(clock * 5.3) * 0.12;
      crucifixState.renderer.render({ x: 0, y: 0, yaw, pitch, roll, scaleX: scale, scaleY: scale, scaleZ: scale, visible: true });
    }

    function drawReviveGold(g, s, p) {
      const w = reviveGold.width;
      const h = reviveGold.height;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, w, h);
      const baseScreenY = s.reviveDocY - window.scrollY;
      const eased = p * p * (3 - 2 * p);
      const cx = s.reviveX + Math.sin(clock * 37.1) * 6 + (Math.random() - 0.5) * 4;
      const cy = baseScreenY - snowmanPpu * (0.24 + 0.48 * eased) + Math.cos(clock * 41.3) * 5 + (Math.random() - 0.5) * 4;
      const fade = p < 1 ? Math.min(1, p * 4) : 1;
      const power = p < 1 ? 0.55 + 0.45 * Math.sin(p * Math.PI) : 1;
      g.globalCompositeOperation = 'lighter';
      const grad = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.72);
      grad.addColorStop(0, `rgba(255, 238, 150, ${0.52 * power * fade})`);
      grad.addColorStop(0.28, `rgba(255, 200, 40, ${0.34 * power * fade})`);
      grad.addColorStop(0.62, `rgba(210, 140, 10, ${0.16 * power * fade})`);
      grad.addColorStop(1, 'rgba(120, 70, 0, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      g.save();
      g.translate(cx, cy);
      g.rotate(clock * 2.3);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU + Math.sin(i * 12.9 + clock * 8.1) * 0.09;
        const len = Math.max(w, h) * (0.32 + 0.55 * Math.abs(Math.sin(i * 3.7 + clock * 5.3)));
        g.beginPath();
        g.moveTo(Math.cos(a - 0.04) * w * 0.03, Math.sin(a - 0.04) * w * 0.03);
        g.lineTo(Math.cos(a) * len, Math.sin(a) * len);
        g.lineTo(Math.cos(a + 0.04) * w * 0.03, Math.sin(a + 0.04) * w * 0.03);
        g.closePath();
        g.fillStyle = `rgba(255, ${200 + Math.floor(Math.random() * 50)}, 70, ${(0.12 + Math.random() * 0.16) * power * fade})`;
        g.fill();
      }
      g.restore();
      for (let i = 0; i < 90; i++) {
        const fx = Math.random() * w;
        const fy = Math.random() * h;
        const size = 1.5 + Math.random() * 5.5;
        g.globalAlpha = (0.25 + Math.random() * 0.6) * power * fade;
        g.fillStyle = i % 5 === 0 ? '#fff6c2' : '#ffd23f';
        if (i % 7 === 0) {
          g.fillRect(fx - size, fy - size * 0.3, size * 2, size * 0.6);
          g.fillRect(fx - size * 0.3, fy - size, size * 0.6, size * 2);
        } else {
          g.beginPath();
          g.arc(fx, fy, size * 0.55, 0, TAU);
          g.fill();
        }
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      const edge = g.createLinearGradient(0, 0, 0, h);
      edge.addColorStop(0, `rgba(255, 210, 60, ${0.26 * power * fade})`);
      edge.addColorStop(0.5, 'rgba(255, 210, 60, 0)');
      edge.addColorStop(1, `rgba(180, 110, 0, ${0.3 * power * fade})`);
      g.fillStyle = edge;
      g.fillRect(0, 0, w, h);
    }

    function removeSwarmDeathOverlay(state) {
      if (!state) return;
      if (state.deathBlack) { state.deathBlack.remove(); state.deathBlack = null; }
      if (state.deathText) { state.deathText.remove(); state.deathText = null; }
    }

    function startHummingbirdSwarm(options) {
      if (swarm) return;
      const opts = options || {};
      const blocking = Boolean(opts.cataclysm);
      const surface = document.createElement('canvas');
      surface.id = 'hbHummingbirdSwarm';
      surface.setAttribute('aria-hidden', 'true');
      if (blocking) surface.classList.add('hb-swarm-lock');
      document.body.appendChild(surface);
      const sctx = surface.getContext('2d');
      if (!sctx) { surface.remove(); return; }
      const state = {
        canvas: surface,
        ctx: sctx,
        image: null,
        ready: false,
        birds: [],
        t: 0,
        entry: blocking ? 1.3 : 2.2,
        exit: blocking ? 0 : 3.2,
        duration: blocking ? Infinity : SWARM_DURATION,
        blocking,
        lockHandler: null,
        pointerX: width / 2,
        pointerY: height * 0.42,
        pointerMoved: false,
        ratio: 1
      };
      if (blocking) {
        state.lockHandler = event => {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
        };
        for (const type of ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'touchstart', 'touchend', 'touchmove', 'selectstart', 'dragstart']) {
          window.addEventListener(type, state.lockHandler, { capture: true, passive: false });
        }
      }
      if (blocking) {
        state.closeAt = 1.2;
        state.closeDur = 3.8;
        state.diedAt = state.closeAt + state.closeDur + 0.2;
        state.blackDur = 0.85;
        state.deathBlack = document.createElement('div');
        state.deathBlack.id = 'hbDeathBlack';
        state.deathBlack.setAttribute('aria-hidden', 'true');
        document.body.appendChild(state.deathBlack);
        state.deathText = document.createElement('div');
        state.deathText.id = 'hbDeathText';
        state.deathText.setAttribute('aria-hidden', 'true');
        state.deathText.textContent = 'YOU DIED';
        document.body.appendChild(state.deathText);
      }
      const image = new Image();
      image.decoding = 'async';
      image.addEventListener('load', () => {
        state.image = image;
        state.ready = true;
      }, { once: true });
      image.src = new URL('../../img/humming.png', SNOW_FOLDER_URL).href;
      swarm = state;
      spawnSwarmBirds(state);
      resizeSwarmCanvas(state);
      shakeTime = Math.max(shakeTime, 0.6);
    }

    function spawnSwarmBirds(state) {
      const dense = Boolean(state.blocking);
      const count = dense ? clamp(Math.round((width * height) / 205), 1400, 5000) : clamp(Math.round((width * height) / 1350), 520, 920);
      const cols = Math.ceil(Math.sqrt(count * (width / Math.max(1, height))));
      const rows = Math.ceil(count / cols);
      const cellW = width / cols;
      const cellH = height / rows;
      state.birds = [];
      for (let i = 0; i < count; i++) {
        const edge = i % 4;
        let x, y;
        if (edge === 0) { x = -30 - Math.random() * 90; y = Math.random() * height; }
        else if (edge === 1) { x = width + 30 + Math.random() * 90; y = Math.random() * height; }
        else if (edge === 2) { x = Math.random() * width; y = -30 - Math.random() * 90; }
        else { x = Math.random() * width; y = height + 30 + Math.random() * 90; }
        const gx = (i % cols + 0.5) * cellW + (Math.random() - 0.5) * cellW * 1.1;
        const gy = (Math.floor(i / cols) + 0.5) * cellH + (Math.random() - 0.5) * cellH * 1.1;
        const size = dense ? 12 + Math.pow(Math.random(), 1.5) * 50 : 16 + Math.pow(Math.random(), 1.7) * 62;
        state.birds.push({
          x,
          y,
          vx: (gx - x) * 0.4 + (Math.random() - 0.5) * 200,
          vy: (gy - y) * 0.4 + (Math.random() - 0.5) * 200,
          cellX: clamp(gx, -40, width + 40),
          cellY: clamp(gy, -40, height + 40),
          size,
          orbitAngle: Math.random() * TAU,
          orbitSpeed: (0.7 + Math.random() * 1.9) * (Math.random() < 0.5 ? -1 : 1),
          orbitRadius: 24 + Math.random() * Math.max(width, height) * 0.42,
          chase: Math.random() < (dense ? 0.52 : 0.62),
          phase: Math.random() * TAU,
          wobble: 0.6 + Math.random() * 1.6,
          delay: Math.random() * (dense ? 0.95 : 0.55),
          dartAt: 2 + Math.random() * 8,
          alpha: 0.82 + Math.random() * 0.18
        });
      }
    }

    function resizeSwarmCanvas(state) {
      const ratio = state.blocking ? 0.6 : Math.min(window.devicePixelRatio || 1, 1.5);
      state.ratio = ratio;
      const pw = Math.max(1, Math.round(width * ratio));
      const ph = Math.max(1, Math.round(height * ratio));
      if (state.canvas.width !== pw || state.canvas.height !== ph) {
        state.canvas.width = pw;
        state.canvas.height = ph;
      }
      state.canvas.style.width = width + 'px';
      state.canvas.style.height = height + 'px';
    }

    function stepSwarm(dt) {
      if (!swarm) return;
      const state = swarm;
      const sctx = state.ctx;
      if (pausedFrame) {
        if (state.canvas.style.visibility !== 'hidden') state.canvas.style.visibility = 'hidden';
        return;
      }
      if (state.canvas.style.visibility !== 'visible') state.canvas.style.visibility = 'visible';
      if (state.deathBlack && state.deathBlack.style.visibility === 'hidden') state.deathBlack.style.visibility = 'visible';
      if (state.deathText && state.deathText.style.visibility === 'hidden') state.deathText.style.visibility = 'visible';
      state.t += dt;
      const t = state.t;
      if (t >= state.duration) {
        removeSwarmDeathOverlay(state);
        state.canvas.remove();
        swarm = null;
        return;
      }
      const exiting = t > state.duration - state.exit;
      const exitT = exiting ? clamp((t - (state.duration - state.exit)) / state.exit, 0, 1) : 0;
      const chaseX = state.pointerMoved ? state.pointerX : width / 2 + Math.sin(t * 0.7) * width * 0.16;
      const chaseY = state.pointerMoved ? state.pointerY : height * 0.42 + Math.cos(t * 0.9) * height * 0.12;
      const centerX = width / 2 + Math.sin(t * 0.7) * width * 0.16;
      const centerY = height * 0.42 + Math.cos(t * 0.9) * height * 0.12;
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.clearRect(0, 0, state.canvas.width, state.canvas.height);
      sctx.imageSmoothingEnabled = true;
      const drag = Math.exp(-dt * 2.1);
      const close = state.blocking ? clamp((t - state.closeAt) / state.closeDur, 0, 1) : 0;
      const zoom = 1 + close * close * 2.6;
      const grow = 1 + close * 1.7;
      const dense = Boolean(state.blocking);
      const imageReady = state.ready && state.image;
      if (dense) {
        const deathT = t - state.diedAt;
        const blackP = clamp(deathT / state.blackDur, 0, 1);
        const textP = clamp((deathT - 0.15) / 0.45, 0, 1);
        if (state.deathBlack) {
          const op = blackP.toFixed(3);
          if (state.deathBlack.style.opacity !== op) state.deathBlack.style.opacity = op;
        }
        if (state.deathText) {
          const op = textP.toFixed(3);
          if (state.deathText.style.opacity !== op) state.deathText.style.opacity = op;
          const tr = 'scale(' + (1.18 - textP * 0.18).toFixed(3) + ')';
          if (state.deathText.style.transform !== tr) state.deathText.style.transform = tr;
        }
      }
      for (const bird of state.birds) {
        if (t < bird.delay) continue;
        let tx, ty, stiffness, maxSpeed;
        if (dense) {
          bird.phase += dt * bird.wobble * 3.4;
          if (t < state.entry) {
            tx = bird.cellX;
            ty = bird.cellY;
            stiffness = 4.6;
            maxSpeed = 1200;
          } else if (close > 0) {
            bird.orbitAngle += bird.orbitSpeed * (1 + close * 0.8) * dt;
            const a = bird.orbitAngle + bird.phase * 0.45;
            const orbit = bird.orbitRadius * (1 - close * 0.5) * 0.5;
            tx = width * 0.5 + Math.cos(a) * orbit;
            ty = height * 0.5 + Math.sin(a) * orbit * 0.72;
            stiffness = 4.2 + close * 2;
            maxSpeed = 760 + close * 360;
          } else if (bird.chase) {
            bird.orbitAngle += bird.orbitSpeed * dt;
            const a = bird.orbitAngle + bird.phase * 0.45;
            tx = chaseX + Math.cos(a) * bird.orbitRadius * 0.55;
            ty = chaseY + Math.sin(a) * bird.orbitRadius * 0.4;
            stiffness = 4.2;
            maxSpeed = 760;
          } else {
            tx = bird.cellX + Math.sin(bird.phase * 1.3) * 42;
            ty = bird.cellY + Math.cos(bird.phase * 0.9) * 42;
            stiffness = 4;
            maxSpeed = 640;
          }
          bird.vx += (tx - bird.x) * stiffness * dt;
          bird.vy += (ty - bird.y) * stiffness * dt;
          bird.vx *= drag;
          bird.vy *= drag;
          const speed = Math.sqrt(bird.vx * bird.vx + bird.vy * bird.vy);
          if (speed > maxSpeed) {
            bird.vx = bird.vx / speed * maxSpeed;
            bird.vy = bird.vy / speed * maxSpeed;
          }
          bird.x += bird.vx * dt;
          bird.y += bird.vy * dt;
          if (!imageReady) continue;
          const scale = (bird.size / 128) * state.ratio * 1.08 * grow;
          const fx = bird.vx >= 0 ? -1 : 1;
          const px = width * 0.5 + (bird.x - width * 0.5) * zoom;
          const py = height * 0.5 + (bird.y - height * 0.5) * zoom;
          sctx.globalAlpha = bird.alpha;
          sctx.setTransform(scale * fx, 0, 0, scale, px * state.ratio, py * state.ratio);
          sctx.drawImage(state.image, -64, -64, 128, 128);
          continue;
        }
        bird.phase += dt * bird.wobble * 3.4;
        bird.orbitAngle += bird.orbitSpeed * dt;
        if (exiting) {
          const dx = bird.x - centerX;
          const dy = bird.y - centerY;
          const dist = Math.hypot(dx, dy) || 1;
          tx = bird.x + (dx / dist) * 900;
          ty = bird.y + (dy / dist) * 900;
          stiffness = 3.2 + exitT * 5;
          maxSpeed = 1500 + exitT * 2200;
        } else if (t < state.entry) {
          tx = bird.cellX + Math.sin(bird.phase * 1.3) * 26;
          ty = bird.cellY + Math.cos(bird.phase) * 26;
          stiffness = 5.2;
          maxSpeed = 1250;
        } else {
          if (bird.dartAt && t > bird.dartAt) {
            bird.dartAt = t + 2.4 + Math.random() * 5;
            bird.orbitSpeed = (0.8 + Math.random() * 2.2) * (Math.random() < 0.5 ? -1 : 1);
            bird.orbitRadius = 26 + Math.random() * Math.max(width, height) * 0.46;
          }
          if (bird.chase) {
            const r = bird.orbitRadius * (0.55 + 0.45 * Math.sin(bird.phase * 0.23 + bird.orbitAngle * 0.4));
            tx = chaseX + Math.cos(bird.orbitAngle + bird.phase * 0.15) * r;
            ty = chaseY + Math.sin(bird.orbitAngle + bird.phase * 0.15) * r * 0.72;
            stiffness = 4.6;
            maxSpeed = 760;
          } else {
            tx = bird.cellX + Math.sin(bird.phase * 1.7 + bird.orbitAngle) * 55;
            ty = bird.cellY + Math.cos(bird.phase * 1.3) * 55;
            stiffness = 4.2;
            maxSpeed = 640;
          }
        }
        bird.vx += (tx - bird.x) * stiffness * dt;
        bird.vy += (ty - bird.y) * stiffness * dt;
        bird.vx += Math.sin(bird.phase * 2.1) * 90 * dt;
        bird.vy += Math.cos(bird.phase * 1.7) * 90 * dt;
        bird.vx *= drag;
        bird.vy *= drag;
        const speed = Math.sqrt(bird.vx * bird.vx + bird.vy * bird.vy);
        if (speed > maxSpeed) {
          bird.vx = bird.vx / speed * maxSpeed;
          bird.vy = bird.vy / speed * maxSpeed;
        }
        bird.x += bird.vx * dt;
        bird.y += bird.vy * dt;
        if (!imageReady) continue;
        const heading = Math.atan2(bird.vy, bird.vx);
        const movingRight = bird.vx >= 0;
        const alpha = heading + (movingRight ? 0 : -Math.PI) + Math.sin(bird.phase * 1.4) * 0.16;
        const fx = movingRight ? -1 : 1;
        const scale = (bird.size / 128) * state.ratio * 1.08;
        const cosA = Math.cos(alpha);
        const sinA = Math.sin(alpha);
        sctx.globalAlpha = bird.alpha * (exiting ? 1 - exitT * 0.35 : 1);
        sctx.setTransform(cosA * scale * fx, sinA * scale * fx, -sinA * scale, cosA * scale, bird.x * state.ratio, bird.y * state.ratio);
        sctx.drawImage(state.image, -64, -64, 128, 128);
      }
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.globalAlpha = 1;
    }

    function dodgeJumpDistance(root) {
      return clamp(snowmanPpu * 0.82 + (root ? root.r * 0.5 : 0), 120, 260);
    }

    function startDodgeJump() {
      const s = snowman;
      if (!s || s.jumpT >= 0 || s.flipT >= 0) return;
      const target = Number.isFinite(s.dodgeToX) ? s.dodgeToX : s.x;
      s.dodgeFromX = s.x;
      s.dodgeToX = clamp(target, 36, Math.max(36, width - 36));
      s.dodgeT = 0;
      if (Math.abs(s.dodgeToX - s.x) < 3) s.dodgeDir = 0;
      if (s.dodgeDir) s.wobbleV += s.dodgeDir * 2.4;
      s.jumpT = 0;
      s.jumpY = 0;
      s.squashX = keyframes(0, JUMP_SX);
      s.squashY = keyframes(0, JUMP_SY);
    }

    function stepSnowman(dt) {
      const s = snowman;
      if (!s) return;
      if (s.stage === 'aftermath') {
        if (ensureNewcomerRenderer()) startPlacerArrival();
        return;
      }
      if (s.stage === 'placer-enter') { stepPlacerEnter(dt); return; }
      if (s.stage === 'placer-place') { stepPlacerPlace(dt); return; }
      if (s.stage === 'placer-jump') { stepPlacerJump(dt); return; }
      if (s.stage === 'placer-leave') { stepPlacerLeave(dt); return; }
      if (s.stage === 'grave') { startGraveOnly(); return; }
      if (s.stage === 'reloaded') { startReloadRevive(); return; }
      if (s.stage === 'revive-wait') { startRevive(s.reviveMode || 'normal'); return; }
      if (s.stage === 'reviving') { stepRevive(dt); return; }
      if (s.stage === 'cataclysm') return;
      if (!snowmanActive()) return;
      s.yaw += dt * 0.7;
      for (const root of roots()) {
        if (root.gone || root.mode !== 'bed' || root.bedId !== 'ground') {
          root.groundSpeed = 0;
          root.lastSeenX = undefined;
          root.groundDir = 0;
          continue;
        }
        const elapsed = root.lastSeenX === undefined ? 0 : clock - (root.lastSeenClock || 0);
        const recent = elapsed > 0 && elapsed <= 0.25;
        const moved = recent ? root.x - root.lastSeenX : 0;
        const inst = recent ? Math.max(Math.abs(root.vx), Math.abs(moved) / Math.max(0.004, elapsed)) : Math.abs(root.vx);
        root.groundSpeed = Math.max(inst, (root.groundSpeed || 0) * Math.exp(-dt / 0.08));
        if (Math.abs(moved) > 0.05) root.groundDir = Math.sign(moved);
        else if (Math.abs(root.vx) > 4) root.groundDir = Math.sign(root.vx);
        else if (root.groundSpeed < 12) root.groundDir = 0;
        root.lastSeenX = root.x;
        root.lastSeenClock = clock;
      }
      if (s.flipT < 0 && s.dodgeAt < 0 && s.jumpT < 0 && s.hideMode === 'none') {
        if (s.showKind) {
          s.showT += dt;
          if (s.showT >= s.showDur) {
            s.showKind = '';
            s.showT = 0;
            s.squashX = 1;
            s.squashY = 1;
            s.wobble = 0;
            s.wobbleV = 0;
          }
        } else if (clock >= s.nextShowAt) {
          const kinds = ['spin', 'wiggle', 'hop', 'squash', 'stare'];
          s.showKind = kinds[Math.floor(Math.random() * kinds.length)];
          s.showT = 0;
          s.showDur = s.showKind === 'spin' ? 0.75 : s.showKind === 'hop' ? 0.72 : s.showKind === 'squash' ? 0.6 : s.showKind === 'stare' ? 1.1 : 0.8;
          s.nextShowAt = clock + 1.8 + Math.random() * 2.6;
        }
      }
      if (s.flipT >= 0) {
        s.flipT += dt;
        const u = Math.min(1, s.flipT / s.flipDur);
        s.flipPitch = keyframes(u, FLIP_FRAMES);
        s.flipY = keyframes(u, FLIP_HOP_FRAMES);
        if (u >= 1) {
          s.flipT = -1;
          s.flipPitch = 0;
          s.flipY = 0;
          s.squashX = 1.12;
          s.squashY = 0.86;
        }
      }
      if (s.jumpT >= 0) {
        s.jumpT += dt;
        const u = Math.min(1, s.jumpT / s.jumpDur);
        s.jumpY = keyframes(u, JUMP_FRAMES);
        s.squashX = keyframes(u, JUMP_SX);
        s.squashY = keyframes(u, JUMP_SY);
        if (s.dodgeDir) {
          s.dodgeT += dt;
          const t = Math.min(1, s.dodgeT / s.dodgeDur);
          const eased = 1 - Math.pow(1 - t, 3);
          s.x = s.dodgeFromX + (s.dodgeToX - s.dodgeFromX) * eased;
          if (t >= 1) s.dodgeDir = 0;
        }
        if (u >= 1) {
          s.jumpT = -1;
          s.jumpY = 0;
          s.squashX = 1;
          s.squashY = 1;
          s.dodgeDir = 0;
        }
      }
      if (s.hideMode === 'sinking') {
        s.burrow = Math.min(1, s.burrow + dt / s.sinkDur);
        s.yaw += dt * 7;
        if (s.burrowMode === 'page') s.x += (wallTargetX(s.side) - s.x) * Math.min(1, dt * 7);
        if (s.burrow >= 1) {
          s.burrow = 1;
          s.hide = 1;
          s.hideMode = 'hidden';
          s.hideHold = HIDE_HOLD_MIN + Math.random() * HIDE_HOLD_RANGE;
          if (s.burrowMode === 'page') {
            s.climbY = 0.12;
            s.climbTarget = 0.28 + Math.random() * 0.3;
          } else {
            s.climbY = 0;
            s.climbTarget = 0;
          }
          s.climbNextAt = clock + 0.55;
          s.climbDodgeAt = 0;
          s.lookedHold = false;
        }
      } else if (s.hideMode === 'hidden' || s.hideMode === 'rising') {
        updateClimb(dt);
      }
      if (s.jumpT < 0) {
        s.squashX += (1 - s.squashX) * Math.min(1, dt * 14);
        s.squashY += (1 - s.squashY) * Math.min(1, dt * 14);
      }
      s.wobbleV += (-s.wobble * 150 - s.wobbleV * 8) * dt;
      s.wobble = clamp(s.wobble + s.wobbleV * dt, -0.3, 0.3);
      if (s.dodgeAt < 0 && s.flipT < 0 && s.hideMode === 'none' && s.jumpT < 0 && clock >= (s.dodgeLockUntil || 0)) {
        const baseY = height - snowmanFootOffset() - s.jumpY * snowmanPpu;
        const bodyTop = baseY - snowmanPpu * 1.06;
        let threat = null;
        for (const root of roots()) {
          if (root.gone || root.parent || root.r < SMASH_RADIUS) continue;
          if (root.mode === 'air') {
            if (root.vy <= 0) continue;
            const gap = bodyTop - (root.y + root.r);
            if (gap < -root.r * 2.2) continue;
            const tti = gap / Math.max(60, root.vy);
            if (tti < -0.16 || tti > 0.78) continue;
            const px = root.x + root.vx * Math.max(0, tti);
            if (Math.abs(px - s.x) > root.r + snowmanPpu * 0.42 + 16) continue;
            if (!threat || tti < threat.tti) threat = { tti, dir: px <= s.x ? 1 : -1, root };
          } else if (root.mode === 'bed' && root.bedId === 'ground') {
            const speed = root.groundSpeed || 0;
            const dir = root.groundDir || 0;
            if (speed < 24 || dir === 0) continue;
            const dist = s.x - root.x;
            if (dist * dir <= 0) continue;
            const reachX = snowmanPpu * 0.2 + root.r * 0.45;
            const gap = Math.abs(dist) - reachX;
            const ttc = gap <= 0 ? 0 : gap / speed;
            if (ttc > 0.78) continue;
            if (!threat || ttc < threat.tti) threat = { tti: ttc, dir, root };
          }
        }
        if (threat) {
          const room = threat.dir > 0 ? width - 36 - s.x : s.x - 36;
          const air = threat.root.mode === 'air';
          const hide = room < 28 || (air && Math.random() < 0.3);
          s.dodgeKind = hide ? 'hide' : 'jump';
          s.dodgeDir = hide ? 0 : threat.dir;
          s.dodgeToX = hide ? s.x : clamp(s.x + s.dodgeDir * dodgeJumpDistance(threat.root), 36, Math.max(36, width - 36));
          s.dodgeAt = clock + (hide ? 0.1 + Math.random() * 0.08 : clamp(threat.tti - 0.2, 0.03, 0.2));
          s.showKind = '';
          s.showT = 0;
        }
      }
      if (s.dodgeAt >= 0 && clock >= s.dodgeAt) {
        s.dodgeAt = -1;
        if (s.dodgeKind === 'hide' && s.hideMode === 'none') {
          startBurrow();
        } else if (s.dodgeKind === 'jump' && s.jumpT < 0 && s.flipT < 0) {
          startDodgeJump();
        }
      }
    }

    function snowmanPose() {
      const s = snowman;
      let yaw = s.yaw;
      let pitch = s.flipPitch;
      let roll = s.wobble;
      let y = s.jumpY + s.flipY;
      let sx = s.squashX;
      let sy = s.squashY;
      if (s.stage === 'placer-enter' || s.stage === 'placer-leave') {
        y += s.walkBob || 0;
        roll += (s.walkRock || 0) + Math.sin(clock * 4.5) * 0.06;
        yaw = 0.62 + Math.sin((s.walkT || 0) * 5.2) * 0.22;
      } else if (s.stage === 'placer-place') {
        const u = clamp((s.placeT || 0) / Math.max(0.1, s.placeDur || 0.55), 0, 1);
        const dip = Math.sin(u * Math.PI);
        sx *= 1 + 0.14 * dip;
        sy *= 1 - 0.2 * dip;
        yaw = 0.4 + Math.sin(clock * 22) * 0.05 * dip;
        roll += 0.12 * dip;
      } else if (s.stage === 'placer-jump') {
        y += s.walkBob || 0;
        roll += (s.walkRock || 0) + Math.sin(clock * 9) * 0.05;
        const u = clamp((s.jumpAroundT || 0) / Math.max(0.1, s.jumpAroundDur || 1), 0, 1);
        sx *= 1 + 0.06 * Math.sin(u * Math.PI * 6);
        sy *= 1 - 0.06 * Math.sin(u * Math.PI * 6);
      } else if (s.stage === 'reviving' || s.stage === 'cataclysm' || s.stage === 'revive-wait') {
        const eased = revivePoseProgress(s);
        const lying = 1 - eased;
        const jitter = lying * 0.04 * Math.sin(clock * 31.7);
        const goldJitter = lying * 0.018 * Math.sin(clock * 43.1);
        roll = 1.35 * lying + jitter + goldJitter;
        y = -0.26 * lying + Math.abs(Math.sin(clock * 17.3)) * 0.015 * lying;
        pitch = 0.12 * lying * Math.sin(clock * 9.1);
        yaw = 0.4 * lying * Math.sin(clock * 2.7) + (eased >= 1 ? Math.sin(clock * 1.6) * 0.18 : 0);
        if (eased >= 1 && s.reviveMode === 'cataclysm') {
          yaw = Math.sin(clock * 1.4) * 0.25;
          roll = Math.sin(clock * 2.3) * 0.05;
          sx *= 1 + 0.03 * Math.sin(clock * 5.1);
          sy *= 1 - 0.02 * Math.sin(clock * 5.1);
        }
      } else if (s.hideMode === 'hidden' || s.hideMode === 'rising') {
        const climbMotion = Math.sin(clock * 8.5);
        roll += s.side * 0.16 + climbMotion * 0.07;
        yaw += Math.sin(clock * 3.2) * 0.28;
        y += Math.abs(Math.sin(clock * 7.4)) * 0.035;
        sx *= 1 + 0.035 * climbMotion;
        sy *= 1 - 0.025 * climbMotion;
        pitch += Math.sin(clock * 6.1) * 0.06;
      } else if (s.hideMode === 'sinking') {
        roll += s.side * 0.2;
        yaw += clock * 2.2;
      }
      const plainStage = s.stage === 'placer-enter' || s.stage === 'placer-place' || s.stage === 'placer-jump' || s.stage === 'placer-leave' || s.stage === 'reviving' || s.stage === 'cataclysm' || s.stage === 'revive-wait';
      if (s.showKind && s.hideMode === 'none' && !plainStage) {
        const t = s.showT;
        if (s.showKind === 'spin') {
          const u = clamp(t / s.showDur, 0, 1);
          yaw += keyframes(u, [[0, 0], [0.12, -0.15], [0.5, 12.9], [0.62, 13.1], [0.78, 12.566], [1, 12.566]]);
          roll += -0.12 * Math.sin(u * 22) * (1 - u);
          y += 0.05 * Math.abs(Math.sin(u * Math.PI * 2)) * (u < 0.6 ? 1 : 0.2);
        } else if (s.showKind === 'wiggle') {
          roll += Math.sin(t * 34) * 0.34 * (1 - t / s.showDur);
          yaw += Math.sin(t * 21) * 0.25;
          y += Math.abs(Math.sin(t * 17)) * 0.03;
        } else if (s.showKind === 'hop') {
          const u = clamp(t / s.showDur, 0, 1);
          y += keyframes(u, [[0, 0], [0.1, 0.12], [0.2, 0.12], [0.24, 0], [0.32, 0], [0.42, 0.12], [0.52, 0.12], [0.56, 0], [0.64, 0], [0.74, 0.12], [0.84, 0.12], [0.88, 0], [1, 0]]);
          roll += (u < 0.2 || (u > 0.32 && u < 0.52) || (u > 0.64 && u < 0.84)) ? 0.14 : -0.08;
        } else if (s.showKind === 'squash') {
          const u = clamp(t / s.showDur, 0, 1);
          const pulse = Math.floor(u * 6) % 2 === 0 ? 1 : 0;
          sx = 1 + 0.3 * pulse;
          sy = 1 - 0.42 * pulse;
          yaw += pulse * 0.4;
        } else if (s.showKind === 'stare') {
          const u = clamp(t / s.showDur, 0, 1);
          const lean = keyframes(u, [[0, 0], [0.15, 1], [0.82, 1], [1, 0]]);
          pitch += 0.22 * lean;
          roll += 0.2 * lean;
        }
      }
      return { x: 0, y, yaw, pitch, roll, scaleX: sx, scaleY: sy, scaleZ: 1, visible: true };
    }

    function drawSnowman3D() {
      if (!snowmanRenderer || !snowmanCanvas || !snowman) return;
      const stage = snowman.stage;
      const visible = snowmanRenderer.ready && (stage === 'original' || stage === 'new' || stage === 'placer-enter' || stage === 'placer-place' || stage === 'placer-jump' || stage === 'placer-leave' || stage === 'reviving' || stage === 'cataclysm');
      const visibility = visible ? 'visible' : 'hidden';
      if (snowmanCanvas.style.visibility !== visibility) snowmanCanvas.style.visibility = visibility;
      if (!visible) return;
      updateSnowmanCanvasPosition();
      snowmanRenderer.render(snowmanPose());
    }

    function drawSnowballs3D() {
      if (!snowballRenderer || !snowballCanvas) return;
      if (snowballCanvas.style.visibility !== 'visible') snowballCanvas.style.visibility = 'visible';
      const list = [];
      for (const root of roots()) {
        for (const ball of chainOf(root)) {
          if (ball.gone || !(ball.r > 0.2)) continue;
          list.push({ x: ball.x, y: ball.y, r: ball.r, angle: ball.spin, seed: ball.id * 1.731 });
        }
      }
      snowballRenderer.render(list);
    }

    function stepEffects(dt) {
      if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
      if (pieces.length) {
        for (const piece of pieces) {
          piece.life -= dt;
          piece.vy += GRAVITY * dt;
          piece.x += piece.vx * dt;
          piece.y += piece.vy * dt;
          piece.rot += piece.vr * dt;
          if (piece.y + piece.r > height && piece.vy > 0) {
            piece.y = height - piece.r;
            if (Math.abs(piece.vy) > 90 && piece.bounced < 2) {
              piece.vy = -piece.vy * 0.42;
              piece.vx *= 0.68;
              piece.vr *= 0.6;
              piece.bounced++;
            } else {
              piece.vy = 0;
              piece.vx *= 0.8;
              piece.vr *= 0.5;
            }
          }
        }
        pieces = pieces.filter(piece => piece.life > 0 && piece.x > -80 && piece.x < width + 80);
      }
      if (puffs.length) {
        for (const puff of puffs) {
          puff.life -= dt;
          puff.x += puff.vx * dt;
          puff.y += puff.vy * dt;
          puff.vx *= Math.exp(-dt * 3.5);
          puff.vy = puff.vy * Math.exp(-dt * 3) - 26 * dt;
          puff.r += puff.grow * dt;
        }
        puffs = puffs.filter(puff => puff.life > 0);
      }
    }

    function stepAir(root, dt) {
      const prevBottom = root.y + root.r;
      const prevX = root.x;
      const prevY = root.y;
      root.vy += GRAVITY * dt;
      root.x += root.vx * dt;
      root.y += root.vy * dt;
      root.spin += (root.vx * dt) / root.r;
      if (root.x < -root.r * 2.5 || root.x > width + root.r * 2.5 || root.y - root.r > height + 140) {
        removeRoot(root);
        return;
      }
      if (tryStack(root, prevBottom)) return;
      hitSnowman(root, prevBottom, prevX, prevY);
      if (root.gone) return;
      for (const bed of allBeds()) {
        if (!bed) continue;
        const sample = sampleBed(bed, root.x);
        if (!sample) continue;
        if (root.vy >= 0 && prevBottom <= sample.surf + 4 && root.y + root.r >= sample.surf) {
          landOnBed(root, bed, root.vy);
          return;
        }
      }
    }

    function stepBed(root, dt) {
      const bed = bedById(root.bedId);
      if (!bed) { root.mode = 'air'; root.bedId = null; root.vy = 0; return; }
      const sample = sampleBed(bed, root.x);
      if (!sample) {
        root.mode = 'air';
        root.bedId = null;
        root.vy = 0;
        syncChildren(root);
        return;
      }
      if (Math.abs(root.vx) > 4) {
        root.vx *= Math.exp(-dt * 5);
        rollBall(root, root.vx * dt);
        return;
      }
      root.vx = 0;
      root.y = sample.surf - root.r;
      syncChildren(root);
      root.idle += dt;
      if (chainOf(root).length === 1 && root.idle > IDLE_MELT) meltBall(root, bed, dt);
    }

    // Bigger snowballs swallow smaller solo snowballs they touch.
    function absorbNearby() {
      for (let pass = 0; pass < 3; pass++) {
        let changed = false;
        const list = roots().filter(ball => ball.mode === 'bed' && ball !== held && chainOf(ball).length === 1);
        for (const big of list) {
          if (big.gone) continue;
          for (const small of list) {
            if (small === big || small.gone || small === held) continue;
            if (small.bedId !== big.bedId) continue;
            if (big.r < small.r * ABSORB_RATIO) continue;
            const reach = big.r + small.r + 1.5;
            const dx = small.x - big.x;
            const dy = small.y - big.y;
            if (dx * dx + dy * dy > reach * reach) continue;
            const bed = bedById(big.bedId);
            big.area += small.area;
            big.r = radiusOf(big.area);
            removeRoot(small);
            if (bed) {
              const sample = sampleBed(bed, big.x);
              if (sample) big.y = sample.surf - big.r;
            }
            syncChildren(big);
            big.idle = 0;
            changed = true;
          }
        }
        if (!changed) break;
      }
    }

    function separateBeds() {
      for (const bed of allBeds()) {
        const list = roots().filter(ball => ball.mode === 'bed' && ball.bedId === bed.id).sort((a, b) => a.x - b.x);
        for (let n = 1; n < list.length; n++) {
          const a = list[n - 1];
          const b = list[n];
          const overlap = a.r + b.r - (b.x - a.x);
          if (overlap <= 0) continue;
          const share = b.area / (a.area + b.area);
          a.x -= overlap * share;
          b.x += overlap * (1 - share);
          const swap = (a.vx - b.vx) * 0.5;
          a.vx -= swap;
          b.vx += swap;
        }
        for (const ball of list) {
          const sample = sampleBed(bed, ball.x);
          if (sample) ball.y = sample.surf - ball.r;
        }
      }
    }

    // ---------- Pointer: brushing, rolling, grabbing ----------
    function pointerBedAt(x, y) {
      const inBand = bed => {
        if (!bed) return false;
        const sample = sampleBed(bed, x);
        if (!sample) return false;
        let reach = 0;
        for (const ball of balls) {
          if (!ball.parent && !ball.gone && ball.mode === 'bed' && ball.bedId === bed.id) {
            reach = Math.max(reach, ball.r * 2);
          }
        }
        const topLimit = sample.surf - Math.max(16, 6 + reach);
        const bottomLimit = bed.floor ? height + 8 : sample.base + 18;
        return y >= topLimit && y <= bottomLimit;
      };
      if (inBand(logoBed)) return logoBed;
      for (const bed of tabBeds) {
        if (inBand(bed)) return bed;
      }
      if (inBand(groundBed)) return groundBed;
      return null;
    }

    function ballAt(x, y) {
      const ordered = [];
      for (const root of roots()) {
        if (root !== held) ordered.push(...chainOf(root));
      }
      if (held && !held.gone) ordered.push(...chainOf(held));
      for (let i = ordered.length - 1; i >= 0; i--) {
        const ball = ordered[i];
        if (Math.hypot(x - ball.x, y - ball.y) <= ball.r + 4) return ball;
      }
      return null;
    }

    function setCursor(value) {
      if (cursorValue === value) return;
      cursorValue = value;
      document.documentElement.style.cursor = value;
    }

    function overHeader(x, y) {
      const header = document.getElementById('siteHeader');
      if (!header) return false;
      const rect = header.getBoundingClientRect();
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
    }

    function updateHoverCursor(x, y) {
      setCursor('');
    }

    function processPointer(x, y, time) {
      const bed = pointerBedAt(x, y);
      const prev = lastPointer;
      if (!bed) { lastPointer = null; travel = 0; sweepSpeed = 0; return; }
      lastPointer = { x, y, time, bedId: bed.id };
      if (!prev || prev.bedId !== bed.id) { travel = 0; sweepSpeed = 0; return; }
      const dx = x - prev.x;
      const dy = y - prev.y;
      if (Math.hypot(dx, dy) < 0.01) return;
      if (Math.abs(dx) < 0.01) { plough(bed, prev.x, x, y, BRUSH); return; }
      const dir = Math.sign(dx);
      const rolling = roots().filter(ball => ball.mode === 'bed' && ball.bedId === bed.id);
      const contactWith = ball => {
        const behind = (ball.x - prev.x) * dir > -ball.r;
        const contact = (x + dir * ball.r * 0.7 - ball.x) * dir;
        return behind && contact > 0 && y > ball.y - ball.r * 1.5 ? contact : 0;
      };
      const pushed = pointerPressed ? null : rolling.find(ball => contactWith(ball) > 0);
      if (pushed) {
        travel = 0;
        const push = contactWith(pushed) * dir;
        rollBall(pushed, push);
        if (!pushed.gone && pushed.mode === 'bed' && !(pushed.bouncedAt && clock - pushed.bouncedAt < 0.15)) pushed.vx = 0;
        return;
      }
      const near = ball => Math.abs(ball.x - x) < ball.r * 2 + 30;
      if (rolling.some(near)) {
        travel = 0;
        plough(bed, prev.x, x, y, BRUSH);
        return;
      }
      const seconds = clamp((time - prev.time) / 1000, 0.004, 0.1);
      sweepSpeed = sweepSpeed * 0.6 + (Math.abs(dx) / seconds) * 0.4;
      if (sweepSpeed > SLOW) {
        travel = 0;
        plough(bed, prev.x, x, y, BRUSH);
        return;
      }
      travel += Math.abs(dx);
      const sample = sampleBed(bed, x);
      if (travel >= START_TRAVEL && roots().length < MAX_BALLS && sample) {
        const from = Math.floor((x - dir * START_TRAVEL - bed.x0) / bed.col);
        const to = Math.floor((x + dir * (BRUSH + 8) - bed.x0) / bed.col);
        const first = Math.min(from, to);
        const lastCol = Math.max(from, to);
        let activeCols = 0;
        let available = 0;
        for (let i = first; i <= lastCol; i++) {
          if (i < 0 || i >= bed.cols || !bed.active[i]) continue;
          activeCols++;
          available += bed.depth[i] * bed.col;
        }
        if (activeCols > 0 && available >= START_AREA * 0.35) {
          travel = 0;
          const r0 = radiusOf(START_AREA);
          const spawnX = x + dir * r0 * 0.7;
          const spawnSample = sampleBed(bed, spawnX) || sample;
          const takePerCol = START_AREA / bed.col / activeCols;
          for (let i = first; i <= lastCol; i++) {
            if (i < 0 || i >= bed.cols || !bed.active[i]) continue;
            bed.depth[i] = Math.max(0, bed.depth[i] - takePerCol);
          }
          makeBall(spawnX, spawnSample.surf - r0, START_AREA, { mode: 'bed', bedId: bed.id });
          return;
        }
      }
      plough(bed, prev.x, x, y, BRUSH);
    }

    function dragHeld(x, y, time) {
      const root = held;
      if (!root || root.gone) return;
      const seconds = clamp((time - root.movedAt) / 1000, 0.008, 0.1);
      const nx = x - heldGrip.x;
      const ny = Math.min(y - heldGrip.y, height - root.r * 0.15);
      if (nx === root.x && ny === root.y) return;
      for (const bed of allBeds()) {
        if (!bed) continue;
        const sample = sampleBed(bed, nx) || sampleBed(bed, root.x);
        if (!sample) continue;
        if (ny + root.r >= sample.surf - 3 && ny <= sample.surf + 40) {
          plough(bed, root.x, nx, ny, root.r + 2, root);
          break;
        }
      }
      if (root.gone) return;
      root.vx = root.vx * 0.5 + ((nx - root.x) / seconds) * 0.5;
      root.vy = root.vy * 0.5 + ((ny - root.y) / seconds) * 0.5;
      root.spin += (nx - root.x) / root.r;
      root.x = nx;
      root.y = ny;
      root.movedAt = time;
      root.idle = 0;
      syncChildren(root);
    }

    function grabBall(clicked, x, y, time, pointerId) {
      detachFromParent(clicked);
      const root = clicked;
      root.mode = 'held';
      root.bedId = null;
      root.vx = 0;
      root.vy = 0;
      root.idle = 0;
      root.movedAt = time;
      held = root;
      activePointerId = Number.isFinite(pointerId) ? pointerId : null;
      heldGrip.x = x - root.x;
      heldGrip.y = y - root.y;
      travel = 0;
      sweepSpeed = 0;
      lastPointer = null;
      setCursor('grabbing');
    }

    function releaseHeld(time) {
      if (!held) return;
      const root = held;
      held = null;
      if (root.gone) return;
      root.mode = 'air';
      root.bedId = null;
      if (time - root.movedAt > 120) { root.vx = 0; root.vy = 0; }
      root.vx = clamp(root.vx, -1500, 1500);
      root.vy = clamp(root.vy, -1500, 1500);
      let settled = false;
      if (Math.abs(root.vy) < 320) {
        for (const bed of allBeds()) {
          if (!bed) continue;
          const sample = sampleBed(bed, root.x);
          if (!sample) continue;
          if (root.y + root.r >= sample.surf - 4 && root.y - root.r <= sample.base + 12) {
            landOnBed(root, bed, 0);
            settled = true;
            break;
          }
        }
      }
      if (!settled) { root.mode = 'air'; root.bedId = null; }
      travel = -40;
      sweepSpeed = 0;
    }

    function armClickSuppression() {
      suppressClick = true;
      if (suppressClickTimer) clearTimeout(suppressClickTimer);
      suppressClickTimer = setTimeout(() => {
        suppressClick = false;
        suppressClickTimer = 0;
      }, 140);
    }

    function onPointerMove(event) {
      if (stopped) return;
      if (swarm && swarm.blocking) { if (event.cancelable) event.preventDefault(); event.stopImmediatePropagation(); return; }
      if (swarm) {
        swarm.pointerX = event.clientX;
        swarm.pointerY = event.clientY;
        swarm.pointerMoved = true;
      }
      if (held) {
        if (activePointerId !== null && event.pointerId !== activePointerId) return;
        if (event.cancelable) event.preventDefault();
        dragHeld(event.clientX, event.clientY, event.timeStamp || performance.now());
        setCursor('grabbing');
        return;
      }
      if (event.pointerType === 'touch') { lastPointer = null; travel = 0; return; }
      if (pausedFrame) return;
      processPointer(event.clientX, event.clientY, event.timeStamp || performance.now());
      updateHoverCursor(event.clientX, event.clientY);
    }

    function onPointerDown(event) {
      if (stopped || pausedFrame || held) return;
      if (swarm && swarm.blocking) { event.preventDefault(); event.stopImmediatePropagation(); return; }
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      pointerPressed = true;
      if (swarm) {
        swarm.pointerX = event.clientX;
        swarm.pointerY = event.clientY;
        swarm.pointerMoved = true;
      }
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('#siteHeader, .site-header')) return;
      const s = snowman;
      if (snowmanActive() && s.hideMode === 'none') {
        const halfW = Math.max(38, snowmanPpu * 0.3);
        const baseY = snowmanBaseY() - s.jumpY * snowmanPpu;
        const top = baseY - snowmanPpu * 1.04;
        const bottom = baseY;
        const x = event.clientX;
        const y = event.clientY;
        if (x >= s.x - halfW && x <= s.x + halfW && y >= top && y <= bottom) {
          if (s.flipT < 0) {
            s.flipT = 0;
            s.flipPitch = 0;
            s.flipY = 0;
            s.jumpT = -1;
            s.jumpY = 0;
            s.dodgeAt = -1;
            s.showKind = '';
            s.showT = 0;
            s.nextShowAt = clock + 2.5;
          }
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          armClickSuppression();
          return;
        }
      }
    }

    function onPointerUp(event) {
      pointerPressed = false;
      if (!held) return;
      if (activePointerId !== null && event.pointerId !== activePointerId) return;
      releaseHeld(event.timeStamp || performance.now());
      activePointerId = null;
      armClickSuppression();
      updateHoverCursor(event.clientX, event.clientY);
    }

    function onLogoPointerDown(event) {
      if (pausedFrame || (swarm && swarm.blocking)) return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target?.closest('.home-hero-logo')) return;
      logoDown = { x: event.clientX, y: event.clientY, id: event.pointerId };
      logoDragged = false;
    }

    function onLogoPointerMove(event) {
      if ((swarm && swarm.blocking) || !logoDown || event.pointerId !== logoDown.id) return;
      if (Math.hypot(event.clientX - logoDown.x, event.clientY - logoDown.y) > 8) logoDragged = true;
    }

    function onLogoPointerUp(event) {
      if ((swarm && swarm.blocking) || !logoDown || event.pointerId !== logoDown.id) return;
      if (logoDragged && event.target instanceof Element && event.target.closest('.home-hero-logo')) armClickSuppression();
      logoDown = null;
      logoDragged = false;
    }

    function onClickCapture(event) {
      if (swarm && swarm.blocking) { event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation(); return; }
      if (!suppressClick) return;
      suppressClick = false;
      if (suppressClickTimer) { clearTimeout(suppressClickTimer); suppressClickTimer = 0; }
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
    }

    function onWindowBlur() {
      pointerPressed = false;
      if (held) { releaseHeld(performance.now()); activePointerId = null; }
      lastPointer = null;
      travel = 0;
      logoDown = null;
      setCursor('');
    }

    function onDocumentPointerOut(event) {
      if (event.relatedTarget || held) return;
      lastPointer = null;
      travel = 0;
      sweepSpeed = 0;
      setCursor('');
    }

    function onScroll() {
      lastPointer = null;
      travel = 0;
      sweepSpeed = 0;
      surfaceScanAt = 0;
      activeSurfaceEls = [];
    }

    // ---------- Layout and animation ----------
    function fitCanvas() {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.max(1, Math.round(width * ratio));
      const pixelHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function rehomeBalls() {
      for (const root of roots()) {
        if (root.mode !== 'bed') continue;
        const bed = bedById(root.bedId);
        const sample = sampleBed(bed, root.x);
        if (sample) {
          root.y = sample.surf - root.r;
        } else {
          root.mode = 'air';
          root.bedId = null;
          root.vy = 0;
        }
      }
      for (const root of roots()) syncChildren(root);
    }

    function handleResize() {
      if (stopped) return;
      fitCanvas();
      groundBed = buildGroundBed();
      layoutSnowmanCanvas();
      logoBed = (logoImage && logoImage.complete && logoImage.naturalWidth) ? buildLogoBed() : null;
      surfaceScanAt = 0;
      activeSurfaceEls = [];
      syncTabBeds();
      rehomeBalls();
      if (snowman && !snowman.burrowed && (snowman.stage === 'original' || snowman.stage === 'new')) {
        snowman.x = clamp(snowman.x, 36, Math.max(36, width - 36));
      }
      if (swarm) resizeSwarmCanvas(swarm);
      if (reviveGold) {
        reviveGold.width = Math.max(1, Math.round(width));
        reviveGold.height = Math.max(1, Math.round(height));
        reviveGold.style.width = width + 'px';
        reviveGold.style.height = height + 'px';
      }
      lastPointer = null;
      travel = 0;
      sweepSpeed = 0;
    }

    function handleLogoLoad() {
      if (stopped) return;
      logoBed = buildLogoBed();
      rehomeBalls();
    }

    function updateLogoOrigin() {
      if (!logoBed) return;
      const rect = logoImage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dx = rect.left - logoBed.x0;
      const dy = rect.top - logoBed.y0;
      if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;
      logoBed.x0 = rect.left;
      logoBed.y0 = rect.top;
      for (const root of roots()) {
        if (root.mode === 'bed' && root.bedId === 'logo') {
          root.x += dx;
          root.y += dy;
        }
      }
    }

    function step(now) {
      if (stopped) return;
      frame = requestAnimationFrame(step);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const paused = document.hidden
        || document.body.classList.contains('game-viewer-open')
        || Boolean(heroLogo && heroLogo.classList.contains('is-playing-game'));
      pausedFrame = paused;
      if (paused) {
        pointerPressed = false;
        if (held) { releaseHeld(performance.now()); activePointerId = null; }
        setCursor('');
        lastPointer = null;
        travel = 0;
        if (snowmanCanvas) snowmanCanvas.style.visibility = 'hidden';
        if (snowballCanvas) snowballCanvas.style.visibility = 'hidden';
        if (graveState) graveState.canvas.style.visibility = 'hidden';
        for (const flower of flowerStates) flower.canvas.style.visibility = 'hidden';
        if (crucifixState) crucifixState.canvas.style.visibility = 'hidden';
        if (reviveGold) reviveGold.style.visibility = 'hidden';
        if (swarm) {
          swarm.canvas.style.visibility = 'hidden';
          if (swarm.deathBlack) swarm.deathBlack.style.visibility = 'hidden';
          if (swarm.deathText) swarm.deathText.style.visibility = 'hidden';
        }
        if (!clearedWhilePaused) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          clearedWhilePaused = true;
        }
        return;
      }
      clearedWhilePaused = false;
      if (reviveGold && reviveGold.style.visibility === 'hidden') reviveGold.style.visibility = 'visible';
      if (!logoBed && logoImage && logoImage.complete && logoImage.naturalWidth) logoBed = buildLogoBed();
      updateLogoOrigin();
      syncTabBeds();
      updateSnow(dt);
      for (const root of roots()) {
        if (root.gone || root.parent) continue;
        if (root.mode === 'bed') stepBed(root, dt);
        else if (root.mode === 'air') stepAir(root, dt);
      }
      absorbNearby();
      separateBeds();
      for (const root of roots()) syncChildren(root);
      clock += dt;
      stepSnowman(dt);
      stepLumps(dt);
      stepEffects(dt);
      stepSwarm(dt);
      balls = balls.filter(ball => !ball.gone);
      draw();
      drawSnowman3D();
      drawSnowballs3D();
      drawProps();
    }

    // ---------- Drawing ----------
    function drawBedRun(bed, start, end, topY, bottomY) {
      const xAt = k => bed.x0 + k * bed.col;
      const surfAt = k => surfaceAt(bed, clamp(k, start, end));
      const baseAtCol = k => baseAt(bed, clamp(k, start, end));
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xAt(start), baseAtCol(start));
      ctx.lineTo(xAt(start), surfAt(start));
      let px = xAt(start);
      let py = surfAt(start);
      for (let k = start + 1; k <= end + 1; k++) {
        const nx = xAt(k);
        const ny = surfAt(k);
        ctx.quadraticCurveTo(px, py, (px + nx) / 2, (py + ny) / 2);
        px = nx;
        py = ny;
      }
      ctx.lineTo(px, py);
      ctx.lineTo(px, baseAtCol(end + 1));
      for (let k = end; k >= start; k--) ctx.lineTo(xAt(k), baseAtCol(k));
      ctx.closePath();

      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    }

    function drawBed(bed) {
      if (!bed || !bed.cols) return;
      let i = 0;
      while (i < bed.cols) {
        if (!bed.active[i]) { i++; continue; }
        const start = i;
        let end = i;
        while (end + 1 < bed.cols && bed.active[end + 1]) end++;
        let any = false;
        let topY = Infinity;
        let bottomY = -Infinity;
        for (let j = start; j <= end; j++) {
          if (bed.depth[j] > 0.15) any = true;
          topY = Math.min(topY, surfaceAt(bed, j));
          bottomY = Math.max(bottomY, baseAt(bed, j));
        }
        if (any) drawBedRun(bed, start, end, topY, bottomY);
        i = end + 1;
      }
    }

    function roundRectPath(target, x, y, w, h, radius) {
      const r = Math.min(radius, w / 2, h / 2);
      target.beginPath();
      target.moveTo(x + r, y);
      target.lineTo(x + w - r, y);
      target.quadraticCurveTo(x + w, y, x + w, y + r);
      target.lineTo(x + w, y + h - r);
      target.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      target.lineTo(x + r, y + h);
      target.quadraticCurveTo(x, y + h, x, y + h - r);
      target.lineTo(x, y + r);
      target.quadraticCurveTo(x, y, x + r, y);
      target.closePath();
    }

    function drawBall(ball) {
      const r = ball.r;
      if (!(r > 0)) return;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, r, 0, TAU);
      ctx.fill();
    }

    function drawTwigs(middle) {
      const { x, y, r } = middle;
      ctx.save();
      ctx.strokeStyle = '#6f4d37';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(1.4, r * 0.1);
      const armY = y - r * 0.05;
      for (const side of [-1, 1]) {
        const sx = x + side * r * 0.78;
        const sy = armY;
        const ex = x + side * r * 1.38;
        const ey = armY - r * 0.44;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.moveTo(x + side * r * 1.14, armY - r * 0.24);
        ctx.lineTo(x + side * r * 1.2, armY - r * 0.58);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawSnowmanButtons(middle) {
      const { x, y, r } = middle;
      ctx.save();
      ctx.fillStyle = '#2d3238';
      for (const step of [-0.05, 0.3, 0.62]) {
        ctx.beginPath();
        ctx.arc(x, y + r * step, Math.max(1.15, r * 0.085), 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawScarf(middle, head) {
      const bandY = head.y + head.r * 0.7;
      const bandH = Math.max(3.2, head.r * 0.34);
      const bandW = head.r * 1.72;
      ctx.save();
      ctx.fillStyle = '#c45a38';
      ctx.strokeStyle = 'rgba(87,34,20,.45)';
      ctx.lineWidth = 0.8;
      roundRectPath(ctx, head.x - bandW / 2, bandY - bandH / 2, bandW, bandH, Math.min(3, bandH * 0.45));
      ctx.fill();
      ctx.stroke();
      const tailW = Math.max(3.8, head.r * 0.34);
      const tailL = Math.max(9, head.r * 0.95);
      const tailX = head.x + bandW * 0.16;
      const tailY = bandY - bandH * 0.1;
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(tailX + tailW, tailY + 0.8);
      ctx.lineTo(tailX + tailW * 0.92, tailY + tailL);
      ctx.lineTo(tailX + tailW * 0.12, tailY + tailL * 0.96);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(87,34,20,.3)';
      ctx.lineWidth = 0.7;
      for (let n = 1; n <= 2; n++) {
        const lx = tailX + tailW * (0.3 * n);
        ctx.beginPath();
        ctx.moveTo(lx, tailY + tailL * 0.35);
        ctx.lineTo(lx + tailW * 0.06, tailY + tailL * 0.86);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawFace(head) {
      const { x, y, r } = head;
      ctx.save();
      ctx.fillStyle = '#2b3036';
      const eyeR = Math.max(1.1, r * 0.115);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(x + side * r * 0.36, y - r * 0.16, eyeR, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#ef8c3b';
      ctx.strokeStyle = 'rgba(120,55,15,.38)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(x + r * 0.02, y + r * 0.02);
      ctx.lineTo(x + r * 0.98, y + r * 0.18);
      ctx.lineTo(x + r * 0.02, y + r * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2b3036';
      for (let n = 0; n < 5; n++) {
        const angle = Math.PI * (0.22 + 0.14 * n);
        ctx.beginPath();
        ctx.arc(x + Math.cos(angle) * r * 0.42, y + r * 0.22 + Math.sin(angle) * r * 0.36, Math.max(0.8, r * 0.055), 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawTree(root) {
      const chain = chainOf(root);
      if (chain.length === 3) {
        drawTwigs(chain[1]);
        drawBall(chain[0]);
        drawBall(chain[1]);
        drawSnowmanButtons(chain[1]);
        drawScarf(chain[1], chain[2]);
        drawBall(chain[2]);
        drawFace(chain[2]);
        return;
      }
      for (const ball of chain) drawBall(ball);
    }

    function drawLumps() {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      for (const lump of lumps) {
        ctx.beginPath();
        ctx.arc(lump.x, lump.y, lump.r, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawEffects() {
      for (const puff of puffs) {
        const alpha = clamp(puff.life / puff.max, 0, 1) * 0.45;
        if (alpha <= 0) continue;
        ctx.fillStyle = 'rgba(255,255,255,' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(puff.x, puff.y, puff.r, 0, TAU);
        ctx.fill();
      }
      for (const piece of pieces) {
        const alpha = clamp(piece.life / 0.35, 0, 1);
        if (alpha <= 0) continue;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(piece.x, piece.y);
        ctx.rotate(piece.rot);
        if (piece.kind === 'snow') {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, piece.r, 0, TAU);
          ctx.fill();
        } else if (piece.kind === 'coal') {
          ctx.fillStyle = '#22262b';
          ctx.beginPath();
          ctx.arc(0, 0, piece.r, 0, TAU);
          ctx.fill();
        } else if (piece.kind === 'carrot') {
          ctx.fillStyle = '#b9793f';
          ctx.beginPath();
          ctx.moveTo(-piece.r, -piece.r * 0.36);
          ctx.lineTo(piece.r, 0);
          ctx.lineTo(-piece.r, piece.r * 0.42);
          ctx.closePath();
          ctx.fill();
        } else if (piece.kind === 'hat') {
          ctx.fillStyle = '#23262b';
          const r = piece.r;
          ctx.fillRect(-r, -r * 0.1, r * 2, r * 0.28);
          ctx.beginPath();
          ctx.moveTo(-r * 0.62, -r * 0.1);
          ctx.lineTo(-r * 0.5, -r * 1.05);
          ctx.lineTo(r * 0.5, -r * 1.05);
          ctx.lineTo(r * 0.62, -r * 0.1);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }

    function draw() {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (shakeTime > 0) {
        const amp = 12 * (shakeTime / 0.45);
        ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
      }
      for (const bed of allBeds()) drawBed(bed);
      drawLumps();
      drawEffects();
    }

    // ---------- Start and clean up ----------
    fitCanvas();
    groundBed = buildGroundBed();
    snowman = makeSnowman();
    const savedDeath = readSnowmanDeath();
    if (savedDeath) {
      snowman.broken = true;
      snowman.reviveMode = 'normal';
      snowman.graveX = clamp(savedDeath.xf * width, 60, Math.max(60, width - 60));
      snowman.graveDocY = window.scrollY + height - snowmanFootOffset() - 1;
      snowman.x = snowman.graveX;
      if (isReloadOfPage(savedDeath.path)) {
        snowman.stage = 'reloaded';
      } else if (savedDeath.props) {
        snowman.stage = 'grave';
        startNewcomerAssets();
      } else {
        snowman.stage = 'dead';
      }
    }
    if (logoImage && logoImage.complete && logoImage.naturalWidth) logoBed = buildLogoBed();
    else if (logoImage) logoImage.addEventListener('load', handleLogoLoad, { once: true });
    initSnowman3D();

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('pointermove', onPointerMove, { capture: true, passive: false });
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('pointercancel', onPointerUp, true);
    window.addEventListener('pointerdown', onLogoPointerDown, true);
    window.addEventListener('pointermove', onLogoPointerMove, true);
    window.addEventListener('pointerup', onLogoPointerUp, true);
    window.addEventListener('pointercancel', onLogoPointerUp, true);
    window.addEventListener('click', onClickCapture, true);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('pointerout', onDocumentPointerOut, true);

    frame = requestAnimationFrame(step);

    return function disposeLogoSnow() {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(frame);
      if (suppressClickTimer) clearTimeout(suppressClickTimer);
      window.removeEventListener('resize', handleResize, { passive: true });
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('pointercancel', onPointerUp, true);
      window.removeEventListener('pointerdown', onLogoPointerDown, true);
      window.removeEventListener('pointermove', onLogoPointerMove, true);
      window.removeEventListener('pointerup', onLogoPointerUp, true);
      window.removeEventListener('pointercancel', onLogoPointerUp, true);
      window.removeEventListener('click', onClickCapture, true);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('pointerout', onDocumentPointerOut, true);
      if (logoImage) logoImage.removeEventListener('load', handleLogoLoad);
      held = null;
      activePointerId = null;
      setCursor('');
      if (graveState) { try { graveState.renderer.dispose(); } catch (_) {} graveState.canvas.remove(); graveState = null; }
      for (const flower of flowerStates) { try { flower.renderer.dispose(); } catch (_) {} flower.canvas.remove(); }
      flowerStates = [];
      removeBurrowSpace();
      if (swarm) {
        if (swarm.lockHandler) {
          for (const type of ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'touchstart', 'touchend', 'touchmove', 'selectstart', 'dragstart']) {
            window.removeEventListener(type, swarm.lockHandler, true);
          }
        }
        removeSwarmDeathOverlay(swarm);
        swarm.canvas.remove();
        swarm = null;
      }
      disposeCrucifixRenderer();
      if (reviveGold) { reviveGold.remove(); reviveGold = null; }
      if (snowmanRenderer) { try { snowmanRenderer.dispose(); } catch (_) {} snowmanRenderer = null; }
      if (snowmanCanvas) { snowmanCanvas.remove(); snowmanCanvas = null; }
      snowmanModelKind = '';
      if (snowballRenderer) { try { snowballRenderer.dispose(); } catch (_) {} snowballRenderer = null; }
      if (snowballCanvas) { snowballCanvas.remove(); snowballCanvas = null; }
      snowmanLoading = false;
      canvas.remove();
    };
  };
})();
