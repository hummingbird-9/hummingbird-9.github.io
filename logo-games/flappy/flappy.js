(() => {
  'use strict';
  window.HummingbirdLogoGamesModules = window.HummingbirdLogoGamesModules || {};
  window.HummingbirdLogoGamesModules.flappy = function createFlappy(api) {
    const { width: WIDTH, floor: FLOOR, context } = api;
    const clamp = api.clamp;
    const roundedRect = api.roundedRect;
    const sprite = new Image();
    sprite.decoding = 'async';
    sprite.src = api.assetUrl('humming.png');
    let state = null;

    function updateScore() {
      if (!state) return;
      const current = Math.max(0, Math.floor(Number(state.score) || 0));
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

    function reset() {
      state = {
        score: 0, over: false, bird: { x: 210, y: 245, vy: 0 },
        pipes: [{ x: 760, gap: 245, passed: false }], spawn: 0,
        highScore: api.getHighScore(), newHighScore: false
      };
      updateScore();
    }

    function flap() {
      if (!state) return;
      if (state.over) reset();
      state.bird.vy = -470;
    }

    function update(dt) {
      const bird = state.bird;
      bird.vy += 1450 * dt;
      bird.y += bird.vy * dt;
      state.spawn -= dt;
      if (state.spawn <= 0) {
        state.pipes.push({ x: WIDTH + 90, gap: 140 + Math.random() * 190, passed: false });
        state.spawn = 1.55;
      }
      state.pipes.forEach(pipe => {
        pipe.x -= 255 * dt;
        if (!pipe.passed && pipe.x + 92 < bird.x) {
          pipe.passed = true;
          state.score++;
          updateScore();
        }
        const gapTop = pipe.gap - 92;
        const gapBottom = pipe.gap + 92;
        const overlapsX = bird.x + 22 > pipe.x && bird.x - 22 < pipe.x + 92;
        if (overlapsX && (bird.y - 18 < gapTop || bird.y + 18 > gapBottom)) {
          gameOver('Game over. Final score: ' + state.score + '.');
        }
      });
      state.pipes = state.pipes.filter(pipe => pipe.x > -120);
      if (bird.y < 15 || bird.y > FLOOR - 18) gameOver('Game over. Final score: ' + state.score + '.');
    }

    function draw() {
      context.fillStyle = 'rgba(255,255,255,.28)';
      [[120,94,56,10],[315,154,42,8],[620,88,64,10],[820,174,46,8]].forEach(([x,y,w,h]) => {
        context.fillRect(x, y, w, h);
      });
      state.pipes.forEach(pipe => {
        const top = pipe.gap - 92, bottom = pipe.gap + 92;
        roundedRect(pipe.x, -8, 88, top - 8, 0, '#4f9b48');
        roundedRect(pipe.x - 8, top - 24, 104, 24, 0, '#367b38');
        roundedRect(pipe.x, bottom, 88, FLOOR - bottom, 0, '#4f9b48');
        roundedRect(pipe.x - 8, bottom, 104, 24, 0, '#367b38');
      });
      context.fillStyle = '#78934b'; context.fillRect(0, FLOOR, WIDTH, 5);
      context.fillStyle = 'rgba(255,255,255,.20)'; context.fillRect(0, FLOOR + 7, WIDTH, 2);
      const bird = state.bird;
      context.save();
      context.translate(bird.x, bird.y);
      context.rotate(clamp(bird.vy / 900, -.4, .65));
      if (sprite.complete && sprite.naturalWidth) {
        context.drawImage(sprite, -25, -25, 50, 50);
      } else {
        context.fillStyle = '#3da66b'; context.fillRect(-20,-20,40,40);
      }
      context.restore();
      context.fillStyle = '#ffffff'; context.font = 'bold 24px monospace'; context.fillText('FLAP', 28, 42);
      context.font = '700 22px system-ui'; context.textAlign = 'right';
      context.fillText(String(state.score), WIDTH - 88, 42);
      context.font = '16px monospace'; context.fillText('BEST ' + state.highScore, WIDTH - 88, 70);
      context.textAlign = 'left';
    }

    return {
      highScore: true,
      reset,
      update,
      draw,
      getState: () => state,
      onPointerDown() {
        if (state?.over) reset();
        flap();
      },
      onKeyDown(event) {
        if (!state) return;
        if ([' ', 'ArrowUp', 'w', 'W'].includes(event.key)) {
          event.preventDefault();
          flap();
        }
      }
    };
  };
})();
