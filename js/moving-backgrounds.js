(() => {
  'use strict';
  const currentScriptUrl = document.currentScript?.src || new URL('js/moving-backgrounds.js', location.href).href;
  const scriptBase = new URL('.', currentScriptUrl);
  const assetBase = new URL('../img/backgrounds/', scriptBase);
  const spaceScenes = {
    'andromeda-edge': 'andromeda-edge.webp',
    'andromeda-faceon': 'andromeda-faceon.webp',
    'blue-rays': 'blue-rays.webp',
    nebula: 'nebula.webp'
  };
  const landscapeScenes = {
    'half-dome': 'half-dome.webp',
    'yosemite-lake': 'yosemite-lake.webp',
    'snowy-lake': 'snowy-lake.webp'
  };
  const movingScenes = {
    flurry: { type: 'flurry' },
    'andromeda-rotating': { type: 'galaxy' },
    'snowy-lake': { type: 'snow', image: 'snowy-lake.webp' }
  };
  let root = null;
  let activeKey = '';
  let cleanups = [];
  let flurryLoadPromise = null;
  const FLURRY_TIMELINE_KEY = 'hummingbird_flurry_timeline_v1';

  function getFlurryTimeline() {
    let saved = null;
    try {
      const raw = window.sessionStorage.getItem(FLURRY_TIMELINE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (_) {}
    if (!saved || !Number.isFinite(saved.startedAt) || !Number.isFinite(saved.seed)) {
      saved = {
        startedAt: Date.now(),
        seed: (Math.random() * 4294967296) >>> 0
      };
      try { window.sessionStorage.setItem(FLURRY_TIMELINE_KEY, JSON.stringify(saved)); } catch (_) {}
    }
    return {
      seed: saved.seed >>> 0,
      elapsedSeconds: Math.max(0, (Date.now() - saved.startedAt) / 1000)
    };
  }

  function clearFlurryTimeline() {
    try { window.sessionStorage.removeItem(FLURRY_TIMELINE_KEY); } catch (_) {}
  }

  function asset(name) {
    if (typeof name !== 'string' || !name.trim()) {
      throw new TypeError('A background image filename is required.');
    }
    return new URL(name, assetBase).href;
  }
  function addImage(parent, file, className) {
    const img = document.createElement('img');
    img.className = className;
    img.alt = '';
    img.decoding = 'async';
    img.draggable = false;
    img.addEventListener('error', () => {
      console.warn('Background image failed to load:', file);
    }, { once: true });
    img.src = asset(file);
    parent.appendChild(img);
    return img;
  }
  function stop() {
    cleanups.splice(0).reverse().forEach(dispose => {
      try { dispose(); } catch (error) { console.info('Could not stop a background effect:', error); }
    });
    root?.remove();
    root = null;
    activeKey = '';
  }
  function loadFlurry() {
    if (typeof window.HBFlurryBackground === 'function') return Promise.resolve();
    if (flurryLoadPromise) return flurryLoadPromise;
    flurryLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('flurry-background.js?v=20261203-flurry-chromebook-v1', scriptBase).href;
      script.async = true;
      script.onload = () => typeof window.HBFlurryBackground === 'function'
        ? resolve() : reject(new Error('Flurry renderer did not initialize.'));
      script.onerror = () => reject(new Error('Flurry renderer could not be loaded.'));
      document.head.appendChild(script);
    });
    return flurryLoadPromise;
  }
  function startSnow(canvas) {
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return null;
    let width = 0, height = 0, dpr = 0.72, flakes = [], frameId = 0, previous = 0, stopped = false;

    function makeFlake(randomY) {
      const rx = 0.28 + Math.random() * 0.78;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -5 - Math.random() * 30,
        rx,
        ry: rx * (0.42 + Math.random() * 0.86),
        tilt: (Math.random() - 0.5) * 1.4,
        streak: Math.random() < 0.16,
        speed: 34 + Math.random() * 78,
        wind: -7 + Math.random() * 14,
        sway: 3 + Math.random() * 13,
        phase: Math.random() * Math.PI * 2,
        phaseSpeed: 0.35 + Math.random() * 0.85,
        opacity: 0.28 + Math.random() * 0.62,
        softness: Math.random() < 0.24 ? 1.1 + Math.random() * 1.2 : 0
      };
    }

    function resize() {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      // Render below native resolution so the snow has a soft, slightly grainy texture.
      dpr = Math.min(window.devicePixelRatio || 1, 0.72);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(780, Math.max(260, Math.round(width * height / 3600)));
      flakes = Array.from({ length: count }, () => makeFlake(true));
    }

    function draw(now) {
      if (stopped) return;
      frameId = requestAnimationFrame(draw);
      if (document.hidden) { previous = now; return; }
      const dt = previous ? Math.min(0.05, (now - previous) / 1000) : 1 / 60;
      previous = now;
      ctx.clearRect(0, 0, width, height);

      for (const flake of flakes) {
        flake.phase += dt * flake.phaseSpeed;
        flake.x += (flake.wind + Math.sin(flake.phase) * flake.sway) * dt;
        flake.y += flake.speed * dt;
        if (flake.y > height + 10 || flake.x < -20 || flake.x > width + 20) {
          Object.assign(flake, makeFlake(false));
        }

        ctx.save();
        ctx.translate(flake.x, flake.y);
        ctx.rotate(flake.tilt + Math.sin(flake.phase) * 0.12);
        ctx.beginPath();
        ctx.fillStyle = 'rgba(248,252,255,' + flake.opacity + ')';
        ctx.shadowColor = 'rgba(225,239,255,.48)';
        ctx.shadowBlur = flake.softness;
        if (flake.streak) {
          ctx.ellipse(0, 0, flake.rx * 0.62, flake.ry * 2.1, 0, 0, Math.PI * 2);
        } else {
          // Tiny uneven ellipses read more like soft snow grains than perfect dots.
          ctx.ellipse(0, 0, flake.rx, flake.ry, 0, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    frameId = requestAnimationFrame(draw);
    return () => {
      stopped = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
    };
  }
  function apply(settings) {
    const mode = settings?.backgroundStyle;
    const supported = mode === 'moving' || mode === 'space' || mode === 'landscapes';
    if (!supported) { clearFlurryTimeline(); stop(); return; }
    let kind = mode;
    let choice;
    if (mode === 'space') choice = settings.spaceBackground;
    else if (mode === 'landscapes') choice = settings.landscapeBackground;
    else choice = settings.movingBackground;
    if (mode === 'space' && !spaceScenes[choice]) choice = 'andromeda-edge';
    if (mode === 'landscapes' && !landscapeScenes[choice]) choice = 'half-dome';
    if (mode === 'moving' && !movingScenes[choice]) choice = 'flurry';
    const preset = mode === 'space' ? { type: 'photo', image: spaceScenes[choice] }
      : mode === 'landscapes' ? { type: 'photo', image: landscapeScenes[choice] }
      : movingScenes[choice];
    if (preset.type !== 'flurry') clearFlurryTimeline();
    const flurryTimeline = preset.type === 'flurry' ? getFlurryTimeline() : null;
    if (preset.type === 'flurry' && document.body.classList.contains('web-page')) {
      stop();
      return;
    }
    const animate = mode === 'moving' && !settings.reducedMotion && !settings.lightweight
      && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const key = kind + ':' + choice + ':' + (animate ? 'animated' : 'static');
    if (root && activeKey === key && root.isConnected) return;
    stop();
    activeKey = key;
    root = document.createElement('div');
    root.id = 'hbMovingBackground';
    root.dataset.category = mode;
    root.dataset.preset = choice;
    root.setAttribute('aria-hidden', 'true');
    document.body.prepend(root);
    if (animate) root.classList.add('is-animated');

    if (preset.type === 'flurry') {
      root.classList.add('is-flurry');
      if (!animate) { root.style.background = '#020711'; return; }
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      root.appendChild(canvas);
      const currentRoot = root;
      loadFlurry().then(() => {
        if (root !== currentRoot || !canvas.isConnected) return;
        const dispose = window.HBFlurryBackground(canvas, flurryTimeline);
        if (typeof dispose === 'function') cleanups.push(dispose);
      }).catch(error => console.warn('Flurry background is unavailable:', error));
      return;
    }
    if (preset.type === 'galaxy') {
      addImage(root, 'andromeda-faceon.webp', 'hb-moving-photo');
      addImage(root, 'andromeda-disk.webp', 'hb-galaxy-disk');
      return;
    }
    addImage(root, preset.image, 'hb-moving-photo');
    if (preset.type === 'snow' && animate) {
      const canvas = document.createElement('canvas');
      canvas.className = 'hb-snow-canvas';
      canvas.style.filter = 'blur(.4px)';
      canvas.setAttribute('aria-hidden', 'true');
      root.appendChild(canvas);
      const dispose = startSnow(canvas);
      if (dispose) cleanups.push(dispose);
    }
  }
  window.HBMovingBackgrounds = { apply, stop };
})();