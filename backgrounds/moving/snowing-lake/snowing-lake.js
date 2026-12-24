(() => {
  'use strict';
  window.HBSnowingLakeEffect = function startSnow(canvas) {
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
      const count = Math.min(1400, Math.max(400, Math.round(width * height / 2200)));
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
  };
})();


(() => {
  'use strict';
  const scriptUrl = document.currentScript?.src
    || new URL('backgrounds/moving/snowing-lake/snowing-lake.js', location.href).href;
  const folderUrl = new URL('.', scriptUrl);
  let root = null;
  let disposeEffect = null;
  let disposeLogoSnow = null;
  let logoLoading = false;
  let activeKey = '';
  let currentSettings = null;

  function stop() {
    if (typeof disposeEffect === 'function') {
      try { disposeEffect(); } catch (error) { console.info('Could not stop Snowing Lake:', error); }
    }
    disposeEffect = null;
    if (typeof disposeLogoSnow === 'function') {
      try { disposeLogoSnow(); } catch (error) { console.info('Could not stop Snowing Lake logo snow:', error); }
    }
    disposeLogoSnow = null;
    root?.remove();
    root = null;
    activeKey = '';
  }

  function ensureLogoSnow() {
    if (typeof window.HBSnowingLakeLogoSnow === 'function') {
      disposeLogoSnow = window.HBSnowingLakeLogoSnow();
      return;
    }
    if (logoLoading) return;
    logoLoading = true;
    const script = document.createElement('script');
    script.src = new URL('logo-snow.js?v=20261224-snowman3d-v1', folderUrl).href;
    script.async = true;
    script.addEventListener('load', () => {
      logoLoading = false;
      if (!activeKey || document.body.classList.contains('game-viewer-open')) return;
      if (typeof window.HBSnowingLakeLogoSnow !== 'function') return;
      disposeLogoSnow = window.HBSnowingLakeLogoSnow();
    }, { once: true });
    script.addEventListener('error', () => { logoLoading = false; }, { once: true });
    document.head.appendChild(script);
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
    ensureLogoSnow();
  }

  window.HBBackgroundRuntime = {
    key: 'moving:snowing-lake',
    apply,
    stop,
    pause: stop,
    resume: () => apply(currentSettings)
  };
})();
