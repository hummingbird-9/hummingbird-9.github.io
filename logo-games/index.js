(() => {
  'use strict';

  const GAME_IDS = ['flappy', 'dino', 'snake', 'pong', 'tetris', 'chess'];
  const GAME_VERSION = '20261225-per-game-code-v2';
  const WIDTH = 960;
  const HEIGHT = 540;
  const FLOOR = 445;
  const HIGH_SCORE_STORAGE_KEY = 'hummingbird_logo_game_high_scores_v1';
  const HIGH_SCORE_GAMES = new Set(['flappy', 'dino', 'snake', 'pong', 'tetris']);
  const loadedModules = {};
  const modulePromises = {};
  let heroLogo = null;
  let logoImage = null;
  let logoFallback = null;
  let imageVisibility = '';
  let fallbackVisibility = '';
  let canvas = null;
  let context = null;
  let game = null;
  let mode = 'flappy';
  let frame = 0;
  let previousTime = 0;
  let openRequestId = 0;

  function readHighScores() {
    try {
      const saved = JSON.parse(localStorage.getItem(HIGH_SCORE_STORAGE_KEY) || '{}');
      const records = {};
      HIGH_SCORE_GAMES.forEach(gameId => {
        const value = Number(saved && saved[gameId]);
        records[gameId] = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
      });
      return records;
    } catch (_) {
      return { flappy: 0, dino: 0, snake: 0, pong: 0, tetris: 0 };
    }
  }

  let highScores = readHighScores();

  function getHighScore(gameId) {
    return Math.max(0, Math.floor(Number(highScores[gameId]) || 0));
  }

  function submitHighScore(gameId, current) {
    const previous = getHighScore(gameId);
    if (current <= previous) return previous;
    highScores[gameId] = current;
    try {
      localStorage.setItem(HIGH_SCORE_STORAGE_KEY, JSON.stringify(highScores));
    } catch (_) {
      // keep this session's score visible without storage
    }
    return current;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function roundedRect(x, y, width, height, radius, fill) {
    context.fillStyle = fill;
    context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  }

  function loadGame(id) {
    if (loadedModules[id]) return Promise.resolve(loadedModules[id]);
    if (modulePromises[id]) return modulePromises[id];
    modulePromises[id] = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('logo-games/' + id + '/' + id + '.js?v=' + GAME_VERSION, document.baseURI).href;
      script.async = true;
      script.dataset.hbLogoGame = id;
      script.onload = () => {
        const factory = window.HummingbirdLogoGamesModules?.[id];
        if (typeof factory === 'function') {
          loadedModules[id] = factory;
          resolve(factory);
        } else {
          reject(new Error('Logo game module did not register: ' + id));
        }
      };
      script.onerror = () => reject(new Error('Logo game script could not be loaded: ' + id));
      document.head.appendChild(script);
    }).catch(error => {
      console.warn('Logo game could not be loaded:', error);
      delete modulePromises[id];
      return null;
    });
    return modulePromises[id];
  }

  function buildInlineGame() {
    heroLogo = document.querySelector('.home-hero-logo');
    if (!heroLogo) return false;
    if (canvas && canvas.isConnected) return true;

    logoImage = heroLogo.querySelector('.brand-logo');
    logoFallback = heroLogo.querySelector('.home-logo-fallback');
    imageVisibility = logoImage?.style.visibility || '';
    fallbackVisibility = logoFallback?.style.visibility || '';
    // reserve the image layout under the canvas
    if (logoImage && !logoImage.hidden) logoImage.style.visibility = 'hidden';
    if (logoFallback && !logoFallback.hidden) logoFallback.style.visibility = 'hidden';

    canvas = document.createElement('canvas');
    canvas.className = 'logo-game-inline-canvas';
    canvas.width = WIDTH / 2;
    canvas.height = HEIGHT / 2;
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Mini game. Press Escape to return to the logo.');
    heroLogo.classList.add('is-playing-game');
    heroLogo.appendChild(canvas);
    context = canvas.getContext('2d');
    if (context) {
      context.imageSmoothingEnabled = false;
      context.scale(0.5, 0.5);
    }
    if (!context) {
      close();
      return false;
    }

    canvas.addEventListener('pointerdown', event => {
      event.preventDefault();
      event.stopPropagation();
      canvas.focus({ preventScroll: true });
      if (!game?.usesPointerLock || event.pointerType !== 'mouse' || typeof canvas.requestPointerLock !== 'function') {
        canvas.setPointerCapture?.(event.pointerId);
      }
      const point = pointerPosition(event);
      if (point.x >= WIDTH - 76 && point.y <= 76) {
        close();
        return;
      }
      game?.onPointerDown?.(point, event);
    });

    canvas.addEventListener('pointerup', event => {
      event.stopPropagation();
      const point = pointerPosition(event);
      game?.onPointerUp?.(point, event);
    });

    canvas.addEventListener('pointercancel', () => {
      game?.onPointerCancel?.();
    });
    canvas.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
    });
    canvas.addEventListener('pointermove', event => {
      const point = pointerPosition(event);
      game?.onPointerMove?.(point, event);
    });
    return true;
  }

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (WIDTH / rect.width),
      y: (event.clientY - rect.top) * (HEIGHT / rect.height)
    };
  }

  function startGame(nextMode, factory) {
    cancelAnimationFrame(frame);
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    if (game?.onClose) {
      try { game.onClose(); } catch (error) { console.info('Could not stop logo game:', error); }
    }
    mode = nextMode;
    const folderUrl = new URL('logo-games/' + nextMode + '/', document.baseURI).href;
    const api = {
      width: WIDTH,
      height: HEIGHT,
      floor: FLOOR,
      canvas,
      context,
      clamp,
      roundedRect,
      assetUrl: name => new URL(name, folderUrl).href,
      getHighScore: () => getHighScore(mode),
      submitScore: value => submitHighScore(mode, value),
      redraw: () => draw()
    };
    const instance = factory(api);
    if (!instance) {
      close();
      return;
    }
    game = instance;
    canvas.setAttribute('aria-label', instance.ariaLabel || 'Mini game. Press Escape to return to the logo.');
    try {
      instance.reset();
      instance.onOpen?.();
    } catch (error) {
      console.warn('Logo game could not start:', error);
      close();
      return;
    }
    canvas.focus({ preventScroll: true });
    previousTime = performance.now();
    frame = requestAnimationFrame(loop);
  }

  function open(nextMode) {
    if (!GAME_IDS.includes(nextMode)) return;
    if (!buildInlineGame()) return;
    const requestId = ++openRequestId;
    loadGame(nextMode).then(factory => {
      if (requestId !== openRequestId) return;
      if (!factory) {
        close();
        return;
      }
      if (!canvas || !canvas.isConnected) return;
      startGame(nextMode, factory);
    });
  }

  function close() {
    openRequestId++;
    if (!canvas) return;
    cancelAnimationFrame(frame);
    if (game?.onClose) {
      try { game.onClose(); } catch (error) { console.info('Could not stop logo game:', error); }
    }
    game = null;
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    canvas.remove();
    heroLogo?.classList.remove('is-playing-game');
    if (logoImage) logoImage.style.visibility = imageVisibility;
    if (logoFallback) logoFallback.style.visibility = fallbackVisibility;
    canvas = null;
    context = null;
  }

  function onKeyDown(event) {
    if (!canvas || !canvas.isConnected) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (!game?.getState()) return;
    game.onKeyDown?.(event);
  }

  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('keyup', event => {
    if (!canvas || !canvas.isConnected || !game) return;
    game.onKeyUp?.(event);
  }, true);

  function loop(now) {
    if (!canvas || !canvas.isConnected || !game) return;
    const state = game.getState();
    if (!state) return;
    const dt = clamp((now - previousTime) / 1000, 0, 0.035);
    previousTime = now;
    if (!state.over) game.update?.(dt);
    draw();
    frame = requestAnimationFrame(loop);
  }

  function draw() {
    if (!context || !game) return;
    const state = game.getState();
    if (!state) return;
    context.clearRect(0, 0, WIDTH, HEIGHT);
    game.draw();
    drawInlineClose();
    if (state.over && game.showGameOver !== false) drawGameOver();
  }

  function drawInlineClose() {
    context.fillStyle = 'rgba(0,0,0,.42)';
    context.fillRect(WIDTH - 78, 12, 62, 46);
    context.fillStyle = '#ffffff';
    context.font = 'bold 25px monospace';
    context.textAlign = 'center';
    context.fillText('[X]', WIDTH - 47, 43);
    context.textAlign = 'left';
  }

  function drawGameOver() {
    const state = game?.getState();
    if (!state) return;
    const hasHighScore = game.highScore === true;
    const boxX = 230, boxY = 184, boxW = 500, boxH = hasHighScore ? 172 : 142;
    context.fillStyle = 'rgba(12,20,12,.88)';
    context.fillRect(boxX, boxY, boxW, boxH);
    context.strokeStyle = '#ffffff';
    context.lineWidth = 4;
    context.strokeRect(boxX, boxY, boxW, boxH);
    context.textAlign = 'center';
    context.fillStyle = '#ffffff';
    context.font = 'bold 40px monospace';
    context.fillText('GAME OVER', WIDTH/2, boxY + 50);
    if (hasHighScore) {
      context.font = 'bold 18px monospace';
      context.fillText(state.newHighScore ? 'NEW HIGH SCORE: ' + state.highScore : 'HIGH SCORE: ' + state.highScore, WIDTH/2, boxY + 91);
      context.font = 'bold 16px monospace';
      context.fillText(game.restartLabel || 'PRESS KEY / TAP TO RETRY', WIDTH/2, boxY + 132);
    } else {
      context.font = 'bold 17px monospace';
      context.fillText('PRESS KEY / TAP TO RETRY', WIDTH/2, boxY + 100);
    }
    context.textAlign = 'left';
  }

  window.HummingbirdLogoGames = { open, close };
})();
