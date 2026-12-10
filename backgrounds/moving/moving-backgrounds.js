(() => {
  'use strict';
  const currentScriptUrl = document.currentScript?.src || new URL('backgrounds/moving/moving-backgrounds.js', location.href).href;
  const scriptBase = new URL('.', currentScriptUrl);
  const imageBase = new URL('../image/', scriptBase);
  const spaceScenes = {
    bliss: 'bliss.webp',
    andromeda: 'andromeda.webp',
    galaxy: 'galaxy.webp',
    'blue-aurora': 'blue-aurora.webp',
    'pink-aurora': 'pink-aurora.webp'
  };
  const landscapeScenes = {
    'macos-half-dome': 'macos-half-dome.webp',
    'yosemite-lake': 'yosemite-lake.webp'
  };
  const movingScenes = {
    flurry: { type: 'flurry' },
    'snowing-lake': { type: 'snow', image: 'snowing-lake.webp', folder: 'snowing-lake' }
  };
  let root = null;
  let activeKey = '';
  let cleanups = [];
  let flurryLoadPromise = null;
  let snowLoadPromise = null;
  let currentSettings = null;
  function asset(name, folder = '') {
    if (typeof name !== 'string' || !name.trim()) {
      throw new TypeError('A background image filename is required.');
    }
    return folder ? new URL(folder + '/' + name, scriptBase).href : new URL(name, imageBase).href;
  }
  function addImage(parent, file, className, folder) {
    const img = document.createElement('img');
    img.className = className;
    img.alt = '';
    img.decoding = 'async';
    img.draggable = false;
    img.addEventListener('error', () => {
      console.warn('Background image failed to load:', file);
    }, { once: true });
    img.src = asset(file, folder);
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
      script.src = new URL('flurry/flurry-background.js?v=20261210-moving-folders-v2', scriptBase).href;
      script.async = true;
      script.onload = () => typeof window.HBFlurryBackground === 'function'
        ? resolve() : reject(new Error('Flurry renderer did not initialize.'));
      script.onerror = () => reject(new Error('Flurry renderer could not be loaded.'));
      document.head.appendChild(script);
    });
    return flurryLoadPromise;
  }
  function loadSnowingLake() {
    if (typeof window.HBSnowingLakeBackground === 'function') return Promise.resolve();
    if (snowLoadPromise) return snowLoadPromise;
    snowLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('snowing-lake/snowing-lake.js?v=20261210-moving-folders-v2', scriptBase).href;
      script.async = true;
      script.onload = () => typeof window.HBSnowingLakeBackground === 'function'
        ? resolve() : reject(new Error('Snowing Lake effect did not initialize.'));
      script.onerror = () => reject(new Error('Snowing Lake effect could not be loaded.'));
      document.head.appendChild(script);
    });
    return snowLoadPromise;
  }


  function apply(settings) {
    if (settings) currentSettings = settings;
    if (document.body.classList.contains('game-viewer-open')) { stop(); return; }
    const mode = settings?.backgroundStyle;
    const supported = mode === 'moving' || mode === 'space' || mode === 'landscapes';
    if (!supported) { stop(); return; }
    let kind = mode;
    let choice;
    if (mode === 'space') choice = settings.spaceBackground;
    else if (mode === 'landscapes') choice = settings.landscapeBackground;
    else choice = settings.movingBackground;
    if (mode === 'space' && !spaceScenes[choice]) choice = 'bliss';
    if (mode === 'landscapes' && !landscapeScenes[choice]) choice = 'macos-half-dome';
    if (mode === 'moving' && !movingScenes[choice]) choice = 'flurry';
    const preset = mode === 'space' ? { type: 'photo', image: spaceScenes[choice] }
      : mode === 'landscapes' ? { type: 'photo', image: landscapeScenes[choice] }
      : movingScenes[choice];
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
        const dispose = window.HBFlurryBackground(canvas);
        if (typeof dispose === 'function') cleanups.push(dispose);
      }).catch(error => console.warn('Flurry background is unavailable:', error));
      return;
    }
    addImage(root, preset.image, 'hb-moving-photo', preset.folder || '');
    if (preset.type === 'snow' && animate) {
      const canvas = document.createElement('canvas');
      canvas.className = 'hb-snow-canvas';
      canvas.style.filter = 'blur(.4px)';
      canvas.setAttribute('aria-hidden', 'true');
      root.appendChild(canvas);
      const currentRoot = root;
      loadSnowingLake().then(() => {
        if (root !== currentRoot || !canvas.isConnected) return;
        const dispose = window.HBSnowingLakeBackground(canvas);
        if (typeof dispose === 'function') cleanups.push(dispose);
      }).catch(error => console.warn('Snowing Lake background is unavailable:', error));
    }
  }
  function pause() { stop(); }
  function resume() { if (currentSettings) apply(currentSettings); }
  window.HBMovingBackgrounds = { apply, stop, pause, resume };
})();