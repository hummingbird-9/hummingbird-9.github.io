(() => {
  'use strict';
  window.HummingbirdLogoGamesModules = window.HummingbirdLogoGamesModules || {};
  window.HummingbirdLogoGamesModules.tetris = function createTetris(api) {
    const { width: WIDTH, height: HEIGHT, context } = api;
    const TETRIS_COLS = 10;
    const TETRIS_ROWS = 20;
    const TETRIS_CELL = 22;
    const TETRIS_X = (WIDTH - TETRIS_COLS * TETRIS_CELL) / 2;
    const TETRIS_Y = 50;
    const TETRIS_SHAPES = {
      I: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
      J: [[1,0,0,0],[1,1,1,0],[0,0,0,0],[0,0,0,0]],
      L: [[0,0,1,0],[1,1,1,0],[0,0,0,0],[0,0,0,0]],
      O: [[0,1,1,0],[0,1,1,0],[0,0,0,0],[0,0,0,0]],
      S: [[0,1,1,0],[1,1,0,0],[0,0,0,0],[0,0,0,0]],
      T: [[0,1,0,0],[1,1,1,0],[0,0,0,0],[0,0,0,0]],
      Z: [[1,1,0,0],[0,1,1,0],[0,0,0,0],[0,0,0,0]]
    };
    const blockSprite = new Image();
    blockSprite.src = api.assetUrl('hummingblock.png');
    let state = null;
    let tetrisTouchStart = null;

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

    function takeTetrisPiece() {
      if (!state.bag.length) {
        state.bag = Object.keys(TETRIS_SHAPES).sort(() => Math.random() - 0.5);
      }
      return state.bag.pop();
    }

    function canPlaceTetris(piece, offsetX, offsetY, matrix = piece.matrix) {
      for (let row = 0; row < matrix.length; row++) {
        for (let col = 0; col < matrix[row].length; col++) {
          if (!matrix[row][col]) continue;
          const x = piece.x + col + offsetX;
          const y = piece.y + row + offsetY;
          if (x < 0 || x >= TETRIS_COLS || y >= TETRIS_ROWS) return false;
          if (y >= 0 && state.board[y][x]) return false;
        }
      }
      return true;
    }

    function spawnTetrisPiece() {
      const type = state.next || takeTetrisPiece();
      state.next = takeTetrisPiece();
      state.active = {
        type,
        matrix: TETRIS_SHAPES[type].map(row => row.slice()),
        x: 3,
        y: 0
      };
      if (!canPlaceTetris(state.active, 0, 0)) gameOver('The stack reached the top.');
    }

    function moveTetrisPiece(dx, dy) {
      if (!state || !state.active || state.over) return false;
      if (!canPlaceTetris(state.active, dx, dy)) return false;
      state.active.x += dx;
      state.active.y += dy;
      return true;
    }

    function rotateTetrisPiece() {
      if (!state || !state.active || state.over) return;
      const matrix = state.active.matrix;
      const rotated = matrix[0].map((_, index) => matrix.map(row => row[index]).reverse());
      for (const kick of [0, -1, 1, -2, 2]) {
        if (canPlaceTetris(state.active, kick, 0, rotated)) {
          state.active.x += kick;
          state.active.matrix = rotated;
          return;
        }
      }
    }

    function lockTetrisPiece() {
      if (!state || !state.active) return;
      const piece = state.active;
      for (let row = 0; row < piece.matrix.length; row++) {
        for (let col = 0; col < piece.matrix[row].length; col++) {
          if (!piece.matrix[row][col]) continue;
          const x = piece.x + col;
          const y = piece.y + row;
          if (y < 0) {
            gameOver('The stack reached the top.');
            return;
          }
          state.board[y][x] = 1;
        }
      }

      const remaining = state.board.filter(row => row.some(cell => !cell));
      const cleared = TETRIS_ROWS - remaining.length;
      if (cleared) {
        while (remaining.length < TETRIS_ROWS) remaining.unshift(Array(TETRIS_COLS).fill(0));
        state.board = remaining;
        state.lines += cleared;
        state.score += [0, 100, 300, 500, 800][cleared] * state.level;
        state.level = 1 + Math.floor(state.lines / 10);
        updateScore();
      }
      state.active = null;
      spawnTetrisPiece();
    }

    function softDropTetrisPiece() {
      if (!state || !state.active || state.over) return;
      if (moveTetrisPiece(0, 1)) {
        state.score += 1;
        updateScore();
      } else lockTetrisPiece();
    }

    function hardDropTetrisPiece() {
      if (!state || !state.active || state.over) return;
      let distance = 0;
      while (moveTetrisPiece(0, 1)) distance++;
      state.score += distance * 2;
      updateScore();
      lockTetrisPiece();
    }

    function reset() {
      tetrisTouchStart = null;
      state = {
        score: 0, lines: 0, level: 1, over: false,
        board: Array.from({ length: TETRIS_ROWS }, () => Array(TETRIS_COLS).fill(0)),
        bag: [], next: null, active: null, dropTimer: 0,
        highScore: api.getHighScore(), newHighScore: false
      };
      state.next = takeTetrisPiece();
      spawnTetrisPiece();
      updateScore();
    }

    function update(dt) {
      if (!state.active) return;
      state.dropTimer += dt;
      const interval = Math.max(0.12, 0.72 - (state.level - 1) * 0.055);
      while (state.dropTimer >= interval && !state.over) {
        state.dropTimer -= interval;
        if (!moveTetrisPiece(0, 1)) lockTetrisPiece();
      }
    }

    function drawTetrisCell(col, row, alpha = 1, cellSize = TETRIS_CELL) {
      const x = TETRIS_X + col * cellSize;
      const y = TETRIS_Y + row * cellSize;
      context.save();
      context.globalAlpha = alpha;
      context.fillStyle = 'rgba(120,160,100,.18)';
      context.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
      if (blockSprite.complete && blockSprite.naturalWidth) {
        context.drawImage(blockSprite, x + 1, y + 1, cellSize - 2, cellSize - 2);
      } else {
        context.fillStyle = '#8ebd4f';
        context.fillRect(x + 2, y + 2, cellSize - 4, cellSize - 4);
      }
      context.strokeStyle = 'rgba(255,255,255,.18)';
      context.lineWidth = 1;
      context.strokeRect(x + 0.5, y + 0.5, cellSize - 1, cellSize - 1);
      context.restore();
    }

    function draw() {
      const boardWidth = TETRIS_COLS * TETRIS_CELL;
      const boardHeight = TETRIS_ROWS * TETRIS_CELL;
      context.fillStyle = 'rgba(0,0,0,.24)';
      context.fillRect(TETRIS_X, TETRIS_Y, boardWidth, boardHeight);
      context.strokeStyle = 'rgba(255,255,255,.35)';
      context.lineWidth = 3;
      context.strokeRect(TETRIS_X - 2, TETRIS_Y - 2, boardWidth + 4, boardHeight + 4);

      for (let row = 0; row < TETRIS_ROWS; row++) {
        for (let col = 0; col < TETRIS_COLS; col++) {
          if (state.board[row][col]) drawTetrisCell(col, row);
          else {
            context.strokeStyle = 'rgba(255,255,255,.07)';
            context.lineWidth = 1;
            context.strokeRect(TETRIS_X + col * TETRIS_CELL + .5,
              TETRIS_Y + row * TETRIS_CELL + .5, TETRIS_CELL - 1, TETRIS_CELL - 1);
          }
        }
      }

      if (state.active) {
        const piece = state.active;
        let ghostY = piece.y;
        while (canPlaceTetris(piece, 0, ghostY - piece.y + 1)) ghostY++;
        piece.matrix.forEach((line, row) => line.forEach((filled, col) => {
          if (!filled) return;
          const boardRow = ghostY + row;
          if (boardRow >= 0) drawTetrisCell(piece.x + col, boardRow, .22);
        }));
        piece.matrix.forEach((line, row) => line.forEach((filled, col) => {
          if (filled && piece.y + row >= 0) drawTetrisCell(piece.x + col, piece.y + row);
        }));
      }

      context.fillStyle = '#ffffff';
      context.font = 'bold 30px monospace';
      context.fillText('TETRIS', 118, 95);
      context.font = 'bold 20px monospace';
      context.fillText('SCORE', 120, 160);
      context.font = 'bold 28px monospace';
      context.fillText(String(state.score), 120, 195);
      context.font = 'bold 20px monospace';
      context.fillText('BEST', 120, 250);
      context.font = 'bold 24px monospace';
      context.fillText(String(state.highScore), 120, 280);
      context.font = 'bold 20px monospace';
      context.fillText('LINES', 120, 330);
      context.font = 'bold 28px monospace';
      context.fillText(String(state.lines), 120, 365);
      context.font = 'bold 20px monospace';
      context.fillText('LEVEL', 120, 420);
      context.font = 'bold 28px monospace';
      context.fillText(String(state.level), 120, 465);

      context.font = 'bold 20px monospace';
      context.fillText('NEXT', 650, 100);
      const nextMatrix = TETRIS_SHAPES[state.next];
      const previewCell = 20;
      const previewX = 650;
      const previewY = 125;
      nextMatrix.forEach((line, row) => line.forEach((filled, col) => {
        if (!filled) return;
        context.save();
        context.translate(previewX + col * previewCell, previewY + row * previewCell);
        context.fillStyle = 'rgba(120,160,100,.18)';
        context.fillRect(1, 1, previewCell - 2, previewCell - 2);
        if (blockSprite.complete && blockSprite.naturalWidth) {
          context.drawImage(blockSprite, 1, 1, previewCell - 2, previewCell - 2);
        } else {
          context.fillStyle = '#8ebd4f';
          context.fillRect(2, 2, previewCell - 4, previewCell - 4);
        }
        context.restore();
      }));
      context.font = '16px monospace';
      context.fillText('ARROWS: MOVE / ROTATE', 650, 255);
      context.fillText('SPACE: HARD DROP', 650, 282);
      context.fillText('SWIPE: MOVE / DROP', 650, 309);
    }

    return {
      highScore: true,
      ariaLabel: 'Tetris. Use arrow keys or swipe to move, up arrow or tap to rotate, and space to hard drop.',
      restartLabel: 'ARROWS / TAP TO RESTART',
      reset,
      update,
      draw,
      getState: () => state,
      onPointerDown(point) {
        if (state?.over) reset();
        tetrisTouchStart = point;
      },
      onPointerUp(point) {
        if (!tetrisTouchStart || !state || state.over) {
          tetrisTouchStart = null;
          return;
        }
        const dx = point.x - tetrisTouchStart.x;
        const dy = point.y - tetrisTouchStart.y;
        tetrisTouchStart = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) rotateTetrisPiece();
        else if (Math.abs(dx) > Math.abs(dy)) moveTetrisPiece(dx > 0 ? 1 : -1, 0);
        else if (dy > 0) softDropTetrisPiece();
        else hardDropTetrisPiece();
      },
      onPointerCancel() {
        tetrisTouchStart = null;
      },
      onKeyDown(event) {
        if (!state) return;
        if (state.over) {
          if ([' ', 'Enter', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(event.key)) {
            event.preventDefault();
            reset();
          }
          return;
        }
        const key = event.key;
        if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' ', 'w', 'W', 'a', 'A', 's', 'S', 'd', 'D'].includes(key)) {
          event.preventDefault();
          if (key === 'ArrowLeft' || key.toLowerCase() === 'a') moveTetrisPiece(-1, 0);
          else if (key === 'ArrowRight' || key.toLowerCase() === 'd') moveTetrisPiece(1, 0);
          else if (key === 'ArrowDown' || key.toLowerCase() === 's') softDropTetrisPiece();
          else if (key === 'ArrowUp' || key.toLowerCase() === 'w') rotateTetrisPiece();
          else if (key === ' ') hardDropTetrisPiece();
        }
      }
    };
  };
})();
