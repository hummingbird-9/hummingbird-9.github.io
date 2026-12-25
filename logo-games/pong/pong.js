(() => {
  'use strict';
  window.HummingbirdLogoGamesModules = window.HummingbirdLogoGamesModules || {};
  window.HummingbirdLogoGamesModules.pong = function createPong(api) {
    const { width: WIDTH, height: HEIGHT, context } = api;
    const clamp = api.clamp;
    const roundedRect = api.roundedRect;
    const sprite = new Image();
    sprite.decoding = 'async';
    sprite.src = api.assetUrl('humming.png');
    let state = null;
    let pongScrollAnchor = null;

    function updateScore() {
      if (!state) return;
      const current = Math.max(0, Math.floor(Number(state.player) || 0));
      const previous = api.getHighScore();
      state.highScore = previous;
      if (current <= previous) return;
      state.highScore = api.submitScore(current);
      state.newHighScore = true;
    }

    function gameOver(message) {
      if (!state || state.over) return;
      state.over = true;
      state.endMessage = message;
    }

    function resetPongBall(direction) {
      state.ball = { x: WIDTH / 2, y: HEIGHT / 2, vx: 360 * direction, vy: (Math.random() - .5) * 340 };
    }

    function reset() {
      state = {
        score: 0, over: false, player: 0, cpu: 0,
        playerY: 205, cpuY: 205, ball: { x: 480, y: 260, vx: 360, vy: 180 },
        up: false, down: false,
        highScore: api.getHighScore(), newHighScore: false
      };
      updateScore();
    }

    function update(dt) {
      if (state.up) state.playerY -= 410 * dt;
      if (state.down) state.playerY += 410 * dt;
      state.playerY = clamp(state.playerY, 20, HEIGHT - 120);
      const target = state.ball.y - 48;
      state.cpuY += clamp(target - state.cpuY, -300 * dt, 300 * dt);
      const ball = state.ball;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      if (ball.y < 18 || ball.y > HEIGHT - 18) ball.vy *= -1;
      if (ball.vx < 0 && ball.x < 86 && ball.y + 20 > state.playerY && ball.y - 20 < state.playerY + 100) {
        ball.x = 86; ball.vx = Math.abs(ball.vx) * 1.04; ball.vy += (ball.y - (state.playerY + 50)) * 2.8;
      }
      if (ball.vx > 0 && ball.x > WIDTH - 86 && ball.y + 20 > state.cpuY && ball.y - 20 < state.cpuY + 100) {
        ball.x = WIDTH - 86; ball.vx = -Math.abs(ball.vx) * 1.03; ball.vy += (ball.y - (state.cpuY + 50)) * 2.4;
      }
      if (ball.x < 0) {
        state.cpu++; resetPongBall(1);
        updateScore();
      } else if (ball.x > WIDTH) {
        state.player++; resetPongBall(-1);
        updateScore();
      }
      if (state.player >= 5 || state.cpu >= 5) gameOver(state.player >= 5 ? 'You win!' : 'CPU wins!');
    }

    function draw() {
      context.fillStyle = 'rgba(255,255,255,.32)';
      for (let y=24;y<HEIGHT-24;y+=34) context.fillRect(WIDTH/2-2,y,4,18);
      roundedRect(48,state.playerY,18,100,0,'#8ebd4f');
      roundedRect(WIDTH-66,state.cpuY,18,100,0,'#6f9cba');
      if (sprite.complete && sprite.naturalWidth) {
        context.drawImage(sprite, Math.round(state.ball.x - 20), Math.round(state.ball.y - 20), 40, 40);
      } else {
        context.fillStyle = '#ffffff'; context.fillRect(state.ball.x-10,state.ball.y-10,20,20);
      }
      context.fillStyle = '#ffffff'; context.font = 'bold 56px monospace'; context.textAlign = 'center';
      context.fillText(state.player,WIDTH/2-65,82); context.fillText(state.cpu,WIDTH/2+65,82);
      context.textAlign = 'left'; context.font = 'bold 20px monospace'; context.fillText('PONG',28,34);
      context.font = '15px monospace'; context.fillText('BEST ' + state.highScore, 28, 58);
      context.font = 'bold 15px monospace';
      context.fillText('CLICK: LOCK MOUSE   WHEEL / DRAG: MOVE', 28, HEIGHT - 20);
    }

    function requestPointerLock() {
      const canvas = api.canvas;
      if (!canvas || document.pointerLockElement === canvas || typeof canvas.requestPointerLock !== 'function') return;
      try {
        const result = canvas.requestPointerLock();
        if (result && typeof result.catch === 'function') result.catch(() => {});
      } catch (_) {
        // pointer lock can be denied; drag and wheel still work
      }
    }

    function onWheel(event) {
      const canvas = api.canvas;
      if (!canvas || !canvas.isConnected || !state || state.over) return;
      event.preventDefault();
      let delta = event.deltaY;
      if (event.deltaMode === 1) delta *= 16;
      else if (event.deltaMode === 2) delta *= HEIGHT;
      const rect = canvas.getBoundingClientRect();
      const scale = rect.height > 0 ? HEIGHT / rect.height : 1;
      state.playerY = clamp(state.playerY + delta * scale * 0.65, 20, HEIGHT - 120);
    }

    function onPageScroll() {
      const canvas = api.canvas;
      if (!pongScrollAnchor || !canvas || !state || state.over) return;
      const currentY = window.scrollY || document.documentElement.scrollTop || 0;
      const deltaY = currentY - pongScrollAnchor.lastY;
      pongScrollAnchor.lastY = currentY;
      if (deltaY) {
        const rect = canvas.getBoundingClientRect();
        const scale = rect.height > 0 ? HEIGHT / rect.height : 1;
        state.playerY = clamp(state.playerY + deltaY * scale * 1.15, 20, HEIGHT - 120);
      }
      const currentX = window.scrollX || 0;
      if (currentX !== pongScrollAnchor.x || currentY !== pongScrollAnchor.y) {
        // some watch browsers scroll the page on Digital Crown; use that for the paddle
        pongScrollAnchor.lastY = pongScrollAnchor.y;
        window.scrollTo(pongScrollAnchor.x, pongScrollAnchor.y);
      }
    }

    function startCrownScroll() {
      if (pongScrollAnchor) return;
      const x = window.scrollX || 0;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      pongScrollAnchor = { x, y, lastY: y };
      window.addEventListener('scroll', onPageScroll, { passive: true, capture: true });
    }

    function stopCrownScroll() {
      if (!pongScrollAnchor) return;
      const anchor = pongScrollAnchor;
      window.removeEventListener('scroll', onPageScroll, true);
      pongScrollAnchor = null;
      const currentX = window.scrollX || 0;
      const currentY = window.scrollY || document.documentElement.scrollTop || 0;
      if (currentX !== anchor.x || currentY !== anchor.y) window.scrollTo(anchor.x, anchor.y);
    }

    return {
      highScore: true,
      usesPointerLock: true,
      ariaLabel: 'Pong. Click to lock the mouse, or turn the Digital Crown / scroll wheel to move your paddle. Press Escape to close.',
      reset,
      update,
      draw,
      getState: () => state,
      onOpen() {
        startCrownScroll();
        document.addEventListener('wheel', onWheel, { passive: false, capture: true });
      },
      onClose() {
        stopCrownScroll();
        document.removeEventListener('wheel', onWheel, true);
        if (document.pointerLockElement === api.canvas) document.exitPointerLock?.();
      },
      onPointerDown(point, event) {
        if (state?.over) reset();
        state.playerY = clamp(point.y - 50, 20, HEIGHT - 120);
        if (event.pointerType === 'mouse') requestPointerLock();
      },
      onPointerMove(point, event) {
        const canvas = api.canvas;
        if (!state || !canvas) return;
        if (document.pointerLockElement === canvas) {
          const rect = canvas.getBoundingClientRect();
          const scale = rect.height > 0 ? HEIGHT / rect.height : 1;
          state.playerY = clamp(state.playerY + (event.movementY || 0) * scale, 20, HEIGHT - 120);
          return;
        }
        state.playerY = clamp(point.y - 50, 20, HEIGHT - 120);
      },
      onKeyDown(event) {
        if (!state) return;
        if (state.over) reset();
        if (event.key === 'ArrowUp' || event.key.toLowerCase() === 'w') {
          event.preventDefault(); state.up = true;
        }
        if (event.key === 'ArrowDown' || event.key.toLowerCase() === 's') {
          event.preventDefault(); state.down = true;
        }
      },
      onKeyUp(event) {
        if (!state) return;
        if (event.key === 'ArrowUp' || event.key.toLowerCase() === 'w') state.up = false;
        if (event.key === 'ArrowDown' || event.key.toLowerCase() === 's') state.down = false;
      }
    };
  };
})();
