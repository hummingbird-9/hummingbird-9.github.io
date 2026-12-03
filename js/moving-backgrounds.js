(() => {
  'use strict';
  const currentScriptUrl = document.currentScript?.src || new URL('js/moving-backgrounds.js', location.href).href;
  const scriptBase = new URL('.', currentScriptUrl);
  const imageSources = {
    'andromeda-rotating': 'https://upload.wikimedia.org/wikipedia/commons/0/05/The_Andromeda_Galaxy_M31.jpg',
    'andromeda-edge': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b3/Andromeda_Galaxy_M31_-_Heic1502a_Full_resolution.jpg/1920px-Andromeda_Galaxy_M31_-_Heic1502a_Full_resolution.jpg',
    aurora: 'https://images.unsplash.com/photo-1671991400325-9c60d839b375?auto=format&fit=crop&fm=jpg&q=80&w=2560',
    nebula: 'https://images.unsplash.com/photo-1778352890441-6f0aa52003e0?auto=format&fit=crop&fm=jpg&q=80&w=2560',
    'yosemite-sunset': 'https://images.unsplash.com/photo-1781824093311-803b9f9b7c5c?auto=format&fit=crop&fm=jpg&q=80&w=2560',
    'yosemite-lake': 'https://images.unsplash.com/photo-1767304393462-a17ca5ff6b91?auto=format&fit=crop&fm=jpg&q=80&w=2560',
    'snowy-lake': 'https://images.unsplash.com/photo-1768727552523-b1a2efe39512?auto=format&fit=crop&fm=jpg&q=80&w=2560'
  };
  const scenes = {
    flurry: { type: 'flurry' },
    'andromeda-rotating': { type: 'galaxy', image: 'andromeda-rotating' },
    'andromeda-edge': { type: 'photo', image: 'andromeda-edge' },
    aurora: { type: 'photo', image: 'aurora' },
    nebula: { type: 'photo', image: 'nebula' },
    'yosemite-sunset': { type: 'photo', image: 'yosemite-sunset' },
    'yosemite-lake': { type: 'photo', image: 'yosemite-lake' },
    'snowy-lake': { type: 'snow', image: 'snowy-lake' }
  };
  let root = null;
  let activeKey = '';
  let cleanups = [];
  let flurryLoadPromise = null;

  function asset(name) { return imageSources[name] || name; }
  function addImage(parent, file, className) {
    const img = document.createElement('img');
    img.className = className;
    img.alt = '';
    img.decoding = 'async';
    img.draggable = false;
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
      script.src = new URL('flurry-background.js?v=20261203-moving-backgrounds-v2', scriptBase).href;
      script.async = true;
      script.onload = () => typeof window.HBFlurryBackground === 'function'
        ? resolve() : reject(new Error('Flurry renderer did not initialize.'));
      script.onerror = () => reject(new Error('Flurry renderer could not be loaded.'));
      document.head.appendChild(script);
    });
    return flurryLoadPromise;
  }
  function sizeGalaxy(disk) {
    disk.style.width = '100%';
    disk.style.height = '100%';
  }
  function startSnow(canvas) {
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return null;
    let width = 0, height = 0, dpr = 1, flakes = [], frameId = 0, previous = 0, stopped = false;
    function makeFlake(randomY) {
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -8 - Math.random() * 35,
        radius: 0.55 + Math.random() * 2.3,
        speed: 28 + Math.random() * 68,
        wind: -8 + Math.random() * 16,
        sway: 4 + Math.random() * 15,
        phase: Math.random() * Math.PI * 2,
        phaseSpeed: 0.35 + Math.random() * 0.85,
        opacity: 0.28 + Math.random() * 0.62
      };
    }
    function resize() {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(220, Math.max(105, Math.round(width * height / 10000)));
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
        if (flake.y > height + 10 || flake.x < -20 || flake.x > width + 20) Object.assign(flake, makeFlake(false));
        ctx.beginPath();
        ctx.fillStyle = 'rgba(255,255,255,' + flake.opacity + ')';
        ctx.shadowColor = 'rgba(230,244,255,.55)';
        ctx.shadowBlur = flake.radius > 1.7 ? 3 : 0;
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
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
    if (!settings || settings.backgroundStyle !== 'moving') { stop(); return; }
    const preset = scenes[settings.movingBackground] || scenes.flurry;
    const animate = !settings.reducedMotion && !settings.lightweight
      && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const key = settings.movingBackground + ':' + (animate ? 'animated' : 'static');
    if (root && activeKey === key && root.isConnected) return;
    stop();
    activeKey = key;
    root = document.createElement('div');
    root.id = 'hbMovingBackground';
    root.dataset.preset = settings.movingBackground;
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
        const dispose = window.HBFlurryBackground(canvas);
        if (typeof dispose === 'function') cleanups.push(dispose);
      }).catch(error => console.warn('Flurry background is unavailable:', error));
      return;
    }
    if (preset.type === 'galaxy') {
      addImage(root, preset.image, 'hb-moving-photo');
      const disk = addImage(root, preset.image, 'hb-galaxy-disk');
      sizeGalaxy(disk);
      return;
    }
    addImage(root, preset.image, 'hb-moving-photo');
    if (preset.type === 'snow' && animate) {
      const canvas = document.createElement('canvas');
      canvas.className = 'hb-snow-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      root.appendChild(canvas);
      const dispose = startSnow(canvas);
      if (dispose) cleanups.push(dispose);
    }
  }
  window.HBMovingBackgrounds = { apply, stop };
})();