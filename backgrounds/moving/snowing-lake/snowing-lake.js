(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const GLOW_COLOR = 'rgba(225,239,255,.48)';
  const SPRITE_SCALE = 2;

  // Each flake keeps the same ellipse, glow, and color. Bake that look once into
  // a small sprite and draw it with drawImage instead of running shadow blur
  // for hundreds of ellipses on every frame. The snow looks the same.
  function buildFlakeSprite(flake, dpr) {
    const radX = flake.streak ? flake.rx * 0.62 : flake.rx;
    const radY = flake.streak ? flake.ry * 2.1 : flake.ry;
    const pad = flake.softness ? flake.softness * 2 + 2 : 1.5;
    const halfW = Math.max(1, Math.ceil(radX + pad));
    const halfH = Math.max(1, Math.ceil(radY + pad));
    let sprite = flake.sprite;
    if (!sprite) {
      sprite = document.createElement('canvas');
      flake.sprite = sprite;
      flake.spriteCtx = sprite.getContext('2d');
    }
    const w = halfW * 2 * SPRITE_SCALE;
    const h = halfH * 2 * SPRITE_SCALE;
    if (sprite.width !== w) sprite.width = w;
    if (sprite.height !== h) sprite.height = h;
    const g = flake.spriteCtx;
    if (!g) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.shadowColor = 'rgba(0,0,0,0)';
    g.shadowBlur = 0;
    g.clearRect(0, 0, w, h);
    g.setTransform(SPRITE_SCALE, 0, 0, SPRITE_SCALE, halfW * SPRITE_SCALE, halfH * SPRITE_SCALE);
    g.beginPath();
    g.fillStyle = 'rgba(248,252,255,' + flake.opacity + ')';
    if (flake.softness) {
      g.shadowColor = GLOW_COLOR;
      // Match the softness the full-size canvas gives the glow at this dpr.
      g.shadowBlur = flake.softness * SPRITE_SCALE / dpr;
    }
    g.ellipse(0, 0, radX, radY, 0, 0, TAU);
    g.fill();
    flake.spriteHalfW = halfW;
    flake.spriteHalfH = halfH;
  }

  window.HBSnowingLakeEffect = function startSnow(canvas) {
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return null;
    let width = 0, height = 0, dpr = 0.72, flakes = [], frameId = 0, previous = 0, stopped = false, resizeFrame = 0;

    function resetFlake(flake, randomY) {
      const rx = 0.28 + Math.random() * 0.78;
      flake.x = Math.random() * width;
      flake.y = randomY ? Math.random() * height : -5 - Math.random() * 30;
      flake.rx = rx;
      flake.ry = rx * (0.42 + Math.random() * 0.86);
      flake.tilt = (Math.random() - 0.5) * 1.4;
      flake.streak = Math.random() < 0.16;
      flake.speed = 34 + Math.random() * 78;
      flake.wind = -7 + Math.random() * 14;
      flake.sway = 3 + Math.random() * 13;
      flake.phase = Math.random() * Math.PI * 2;
      flake.phaseSpeed = 0.35 + Math.random() * 0.85;
      flake.opacity = 0.28 + Math.random() * 0.62;
      flake.softness = Math.random() < 0.24 ? 1.1 + Math.random() * 1.2 : 0;
      buildFlakeSprite(flake, dpr);
      return flake;
    }

    function makeFlake(randomY) {
      return resetFlake({}, randomY);
    }

    function resize() {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      // Render below native resolution so the snow has a soft, slightly grainy texture.
      dpr = Math.min(window.devicePixelRatio || 1, 0.72);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(1400, Math.max(400, Math.round(width * height / 2200)));
      flakes = Array.from({ length: count }, () => makeFlake(true));
    }

    function queueResize() {
      if (resizeFrame) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        if (!stopped) resize();
      });
    }

    function draw(now) {
      if (stopped) return;
      frameId = requestAnimationFrame(draw);
      if (document.hidden) { previous = now; return; }
      const dt = previous ? Math.min(0.05, (now - previous) / 1000) : 1 / 60;
      previous = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      for (const flake of flakes) {
        flake.phase += dt * flake.phaseSpeed;
        flake.x += (flake.wind + Math.sin(flake.phase) * flake.sway) * dt;
        flake.y += flake.speed * dt;
        if (flake.y > height + 10 || flake.x < -20 || flake.x > width + 20) {
          resetFlake(flake, false);
        }
        const sprite = flake.sprite;
        if (!sprite) continue;
        const angle = flake.tilt + Math.sin(flake.phase) * 0.12;
        const cos = Math.cos(angle) * dpr;
        const sin = Math.sin(angle) * dpr;
        ctx.setTransform(cos, sin, -sin, cos, flake.x * dpr, flake.y * dpr);
        ctx.drawImage(sprite, -flake.spriteHalfW, -flake.spriteHalfH, flake.spriteHalfW * 2, flake.spriteHalfH * 2);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', queueResize, { passive: true });
    frameId = requestAnimationFrame(draw);
    return () => {
      stopped = true;
      cancelAnimationFrame(frameId);
      if (resizeFrame) cancelAnimationFrame(resizeFrame);
      window.removeEventListener('resize', queueResize);
    };
  };
})();


(() => {
  'use strict';
  const scriptUrl = document.currentScript?.src
    || new URL('backgrounds/moving/snowing-lake/snowing-lake.js', location.href).href;
  const folderUrl = new URL('.', scriptUrl);
  let root = null;
  let disposeEffect = null;
  let activeKey = '';
  let currentSettings = null;

  function stop() {
    if (typeof disposeEffect === 'function') {
      try { disposeEffect(); } catch (error) { console.info('Could not stop Snowing Lake:', error); }
    }
    disposeEffect = null;
    root?.remove();
    root = null;
    activeKey = '';
  }

  function apply(settings) {
    if (settings) currentSettings = settings;
    if (!currentSettings || currentSettings.backgroundStyle !== 'moving'
      || currentSettings.movingBackground !== 'snowing-lake'
      || document.body.classList.contains('game-viewer-open')) {
      stop();
      return;
    }

    const animate = !currentSettings.reducedMotion && !currentSettings.lightweight
      && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nextKey = animate ? 'animated' : 'static';
    if (root && root.isConnected && activeKey === nextKey) return;

    stop();
    activeKey = nextKey;
    root = document.createElement('div');
    root.id = 'hbMovingBackground';
    root.dataset.category = 'moving';
    root.dataset.preset = 'snowing-lake';
    root.setAttribute('aria-hidden', 'true');
    document.body.prepend(root);

    const image = document.createElement('img');
    image.alt = '';
    image.decoding = 'async';
    image.draggable = false;
    image.src = new URL('snowing-lake.webp', folderUrl).href;
    image.addEventListener('error', () => {
      console.warn('Snowing Lake background image could not be loaded.');
    }, { once: true });
    root.appendChild(image);

    if (!animate) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'hb-snow-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    root.appendChild(canvas);
    disposeEffect = window.HBSnowingLakeEffect(canvas);
  }

  window.HBBackgroundRuntime = {
    key: 'moving:snowing-lake',
    apply,
    stop,
    pause: stop,
    resume: () => apply(currentSettings)
  };
})();
