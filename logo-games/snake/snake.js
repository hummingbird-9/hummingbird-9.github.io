(() => {
  'use strict';
  window.HummingbirdLogoGamesModules = window.HummingbirdLogoGamesModules || {};
  window.HummingbirdLogoGamesModules.snake = function createSnake(api) {
    const { width: WIDTH, height: HEIGHT, context } = api;
    const roundedRect = api.roundedRect;
    let state = null;
    let snakeTouchStart = null;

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

    function placeFood() {
      let tries = 0;
      do {
        state.food = { x: Math.floor(Math.random() * 40), y: Math.floor(Math.random() * 20) };
        tries++;
      } while (state.snake.some(part => part.x === state.food.x && part.y === state.food.y) && tries < 100);
    }

    function reset() {
      snakeTouchStart = null;
      state = {
        score: 0, over: false, tick: 0, direction: { x: 1, y: 0 }, nextDirection: { x: 1, y: 0 },
        snake: [{ x: 11, y: 10 }, { x: 10, y: 10 }, { x: 9, y: 10 }],
        food: { x: 25, y: 10 },
        highScore: api.getHighScore(), newHighScore: false
      };
      updateScore();
    }

    function setSnakeDirection(direction) {
      if (!state) return;
      const map = {
        up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
        left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
      };
      const next = map[direction];
      if (!next || (next.x + state.direction.x === 0 && next.y + state.direction.y === 0)) return;
      state.nextDirection = next;
    }

    function update(dt) {
      state.tick += dt;
      if (state.tick < 0.115) return;
      state.tick = 0;
      state.direction = state.nextDirection;
      const head = {
        x: state.snake[0].x + state.direction.x,
        y: state.snake[0].y + state.direction.y
      };
      if (head.x < 0 || head.x >= 40 || head.y < 0 || head.y >= 20 ||
          state.snake.some((part, index) => index < state.snake.length - 1 && part.x === head.x && part.y === head.y)) {
        gameOver('Snake caught itself. Score: ' + state.score + '.');
        return;
      }
      state.snake.unshift(head);
      if (head.x === state.food.x && head.y === state.food.y) {
        state.score += 10;
        placeFood();
        updateScore();
      } else {
        state.snake.pop();
      }
    }

    function draw() {
      context.strokeStyle = 'rgba(255,255,255,.13)'; context.lineWidth = 1;
      for (let x=0;x<=WIDTH;x+=24) { context.beginPath();context.moveTo(x,30);context.lineTo(x,HEIGHT-30);context.stroke(); }
      for (let y=30;y<=HEIGHT-30;y+=24) { context.beginPath();context.moveTo(0,y);context.lineTo(WIDTH,y);context.stroke(); }
      state.snake.forEach((part,index) => {
        roundedRect(part.x*24+2,part.y*24+34,20,20,0,index===0?'#a4df55':'#58a647');
      });
      context.fillStyle = '#e45b45';
      context.fillRect(state.food.x*24+4,state.food.y*24+36,16,16);
      context.fillStyle = '#ffffff'; context.font = 'bold 20px monospace'; context.fillText('SNAKE', 26, 28);
      context.textAlign = 'right';
      context.fillText('Score: ' + state.score, WIDTH - 88, 28);
      context.font = '15px monospace'; context.fillText('Best: ' + state.highScore, WIDTH - 88, 52);
      context.textAlign = 'left';
    }

    return {
      highScore: true,
      reset,
      update,
      draw,
      getState: () => state,
      onPointerDown(point) {
        if (state?.over) reset();
        snakeTouchStart = point;
      },
      onPointerUp(point) {
        if (!snakeTouchStart || !state || state.over) {
          snakeTouchStart = null;
          return;
        }
        const dx = point.x - snakeTouchStart.x;
        const dy = point.y - snakeTouchStart.y;
        snakeTouchStart = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
        setSnakeDirection(Math.abs(dx) > Math.abs(dy)
          ? (dx > 0 ? 'right' : 'left')
          : (dy > 0 ? 'down' : 'up'));
      },
      onPointerCancel() {
        snakeTouchStart = null;
      },
      onKeyDown(event) {
        if (!state) return;
        if (state.over) reset();
        const key = event.key.toLowerCase();
        const map = {
          arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down',
          arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right'
        };
        if (map[key]) {
          event.preventDefault();
          setSnakeDirection(map[key]);
        }
      }
    };
  };
})();
