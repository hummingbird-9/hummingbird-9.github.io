(() => {
  'use strict';
  const scriptUrl = document.currentScript?.src
    || new URL('backgrounds/image/image-backgrounds.js', location.href).href;
  const imageFolder = new URL('.', scriptUrl);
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
  let root = null;
  let activeKey = '';

  function stop() {
    root?.remove();
    root = null;
    activeKey = '';
  }

  function apply(settings) {
    if (document.body.classList.contains('game-viewer-open')) { stop(); return; }
    const mode = settings?.backgroundStyle;
    let image = '';
    if (mode === 'space') image = spaceScenes[settings.spaceBackground] || spaceScenes.bliss;
    else if (mode === 'landscapes') image = landscapeScenes[settings.landscapeBackground] || landscapeScenes['macos-half-dome'];
    else { stop(); return; }

    const key = mode + ':' + image;
    if (root && root.isConnected && activeKey === key) return;
    stop();
    activeKey = key;
    root = document.createElement('div');
    root.id = 'hbMovingBackground';
    root.dataset.category = mode;
    root.dataset.preset = image.replace(/\.webp$/i, '');
    root.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    img.draggable = false;
    img.src = new URL(image, imageFolder).href;
    img.addEventListener('error', () => console.warn('Background image failed to load:', image), { once: true });
    root.appendChild(img);
    document.body.prepend(root);
  }

  window.HBBackgroundRuntime = { key: 'image', apply, stop };
})();
