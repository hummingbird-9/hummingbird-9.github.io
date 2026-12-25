(() => {
  'use strict';
  window.HummingbirdLogoGamesModules = window.HummingbirdLogoGamesModules || {};
  window.HummingbirdLogoGamesModules.dino = function createDino(api) {
    const { width: WIDTH, floor: FLOOR, context } = api;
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
        score: 0, over: false, runner: { x: 145, y: FLOOR - 54, vy: 0, grounded: true },
        obstacles: [], spawn: 1.0, speed: 350, cloud: 0,
        highScore: api.getHighScore(), newHighScore: false
      };
      updateScore();
    }

    function jump() {
      if (!state) return;
      if (state.over) reset();
      if (state.runner.grounded) {
        state.runner.vy = -730;
        state.runner.grounded = false;
      }
    }

    function update(dt) {
      const runner = state.runner;
      runner.vy += 1950 * dt;
      runner.y += runner.vy * dt;
      if (runner.y >= FLOOR - 54) {
        runner.y = FLOOR - 54;
        runner.vy = 0;
        runner.grounded = true;
      }
      state.speed += 5 * dt;
      state.spawn -= dt;
      state.cloud += dt * 28;
      if (state.spawn <= 0) {
        const height = 38 + Math.random() * 38;
        state.obstacles.push({ x: WIDTH + 50, width: 24 + Math.random() * 22, height });
        state.spawn = 0.95 + Math.random() * 0.95;
      }
      state.obstacles.forEach(obstacle => {
        obstacle.x -= state.speed * dt;
        const hit = runner.x + 58 > obstacle.x &&
          runner.x + 2 < obstacle.x + obstacle.width &&
          runner.y + 54 > FLOOR - obstacle.height;
        if (hit) gameOver('Run ended. Score: ' + state.score + '.');
      });
      state.obstacles = state.obstacles.filter(item => item.x > -80);
      state.score = Math.floor(state.score + dt * 10);
      updateScore();
    }

    function drawCactus(x, y, w, h) {
      context.fillStyle = '#60685c';
      context.fillRect(x+w*.34,y,w*.34,h);
      context.fillRect(x,y+h*.34,w*.42,h*.13);
      context.fillRect(x,y+h*.34,w*.16,h*.34);
      context.fillRect(x+w*.60,y+h*.2,w*.4,h*.13);
      context.fillRect(x+w*.82,y+h*.2,w*.16,h*.32);
    }

    function drawDinoRunner(x, y) {
      if (sprite.complete && sprite.naturalWidth) {
        context.drawImage(sprite, Math.round(x), Math.round(y - 4), 60, 58);
        return;
      }
      const color = '#4b554b';
      context.fillStyle = color;
      context.fillRect(x+10,y+13,31,30);
      context.fillRect(x+27,y,27,24);
      context.fillRect(x+47,y+9,17,8);
      context.fillRect(x+47,y+23,10,7);
      context.fillRect(x+5,y+23,12,7);
      context.fillStyle = '#e8e8df'; context.fillRect(x+43,y+7,4,4);
      const leg = Math.sin(performance.now()/65) > 0 ? 0 : 1;
      context.fillStyle = color;
      context.fillRect(x+16,y+40,9,leg?14:10);
      context.fillRect(x+33,y+40,9,leg?10:14);
    }

    function draw() {
      context.fillStyle = 'rgba(255,255,255,.68)'; context.font = '20px monospace';
      context.fillText('HI ' + String(state.highScore).padStart(5,'0'), WIDTH - 190, 46);
      context.textAlign = 'right';
      context.fillStyle = '#ffffff';
      context.fillText(String(Math.floor(state.score)).padStart(5,'0'), WIDTH - 28, 46);
      context.textAlign = 'left';
      context.strokeStyle = 'rgba(255,255,255,.5)'; context.lineWidth = 3;
      context.beginPath(); context.moveTo(0,FLOOR); context.lineTo(WIDTH,FLOOR); context.stroke();
      for (let i=0;i<6;i++) {
        const x = (i*220 - state.cloud*0.4) % (WIDTH+220);
        context.fillStyle = 'rgba(255,255,255,.24)'; context.fillRect(x, 110 + (i%2)*45, 52, 4);
      }
      state.obstacles.forEach(obstacle => drawCactus(obstacle.x, FLOOR-obstacle.height, obstacle.width, obstacle.height));
      drawDinoRunner(state.runner.x, state.runner.y);
      context.fillStyle = 'rgba(255,255,255,.9)'; context.font = 'bold 21px monospace'; context.fillText('DINO', 28, 42);
    }

    return {
      highScore: true,
      reset,
      update,
      draw,
      getState: () => state,
      onPointerDown() {
        if (state?.over) reset();
        jump();
      },
      onKeyDown(event) {
        if (!state) return;
        if ([' ', 'ArrowUp', 'w', 'W'].includes(event.key)) {
          event.preventDefault();
          jump();
        }
      }
    };
  };
})();
