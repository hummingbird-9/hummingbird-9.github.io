(() => {
  'use strict';
  window.HummingbirdLogoGamesModules = window.HummingbirdLogoGamesModules || {};
  const CHESS_BOARD_X = 30;
  const CHESS_BOARD_Y = 42;
  const CHESS_SQUARE = 56;
  const CHESS_BOARD_SIZE = CHESS_SQUARE * 8;
  const CHESS_KNIGHT = [-33,-31,-18,-14,14,18,31,33];
  const CHESS_BISHOP = [-17,-15,15,17];
  const CHESS_ROOK = [-16,-1,1,16];
  const CHESS_KING = [-17,-16,-15,-1,1,15,16,17];
  const CHESS_GLYPH = {P:'♙',N:'♘',B:'♗',R:'♖',Q:'♕',p:'♟︎',n:'♞',b:'♝',r:'♜',q:'♛'};
  const CHESS_PROMOTIONS = ['q','r','b','n'];
  const CHESS_SKILL_LEVELS = 21;
  let chessEngineMoveTimer = 0;
  let chessEngineStartupTimer = 0;
  let chessEngineSearchTimer = 0;
  let chessEngineWorker = null;
  let chessEngineStarting = false;
  let chessEngineReady = false;
  let chessEngineThinking = false;
  let chessEngineCancelRequested = false;
  let chessEngineExpectedState = null;
  let chessEngineSkill = 8;
  let chessEngineError = '';
  let chessEngineProgress = 'Not loaded';
  let chessKingImage = null;
  let chessDarkKingCanvas = null;
  let state = null;
  let active = false;
  let currentApi = null;
  const chessOnBoard = i => i >= 0 && i < 128 && !(i & 0x88);
  const chessSide = p => p === '.' ? 0 : p === p.toUpperCase() ? 1 : -1;
  const chessName = i => 'abcdefgh'[i & 7] + (8 - (i >> 4));
  const chessIndex = (file,rank) => rank * 16 + file;

  function redraw() {
    if (active && currentApi) currentApi.redraw();
  }

  function createChessGame() {
    const board = Array(128).fill('.');
    const back = 'RNBQKBNR';
    for (let file=0; file<8; file++) {
      board[file] = back[file].toLowerCase();
      board[16+file] = 'p';
      board[96+file] = 'P';
      board[112+file] = back[file];
    }
    return {
      board, turn:1, castle:15, ep:-1, halfmove:0, fullmove:1,
      selected:-1, pendingPromotion:null, lastMove:null,
      moveLog:[], past:[], over:false, status:'White to move'
    };
  }

  function chessSnapshot(s) {
    return {
      board:s.board.slice(), turn:s.turn, castle:s.castle, ep:s.ep,
      halfmove:s.halfmove, fullmove:s.fullmove, selected:-1,
      pendingPromotion:null, lastMove:s.lastMove ? {...s.lastMove} : null,
      moveLog:s.moveLog.slice(), over:s.over, status:s.status
    };
  }

  function chessAttacked(s,target,by) {
    for (let rank=0; rank<8; rank++) for (let file=0; file<8; file++) {
      const from=chessIndex(file,rank), piece=s.board[from];
      if (chessSide(piece)!==by) continue;
      const type=piece.toLowerCase();
      if (type==='p') {
        const next=from-16*by;
        if (target===next-1 || target===next+1) return true;
        continue;
      }
      const offsets=type==='n'?CHESS_KNIGHT:type==='b'?CHESS_BISHOP:
        type==='r'?CHESS_ROOK:type==='q'?CHESS_BISHOP.concat(CHESS_ROOK):CHESS_KING;
      for (const d of offsets) {
        let to=from+d;
        while(chessOnBoard(to)) {
          if(to===target) return true;
          if(s.board[to]!=='.'||type==='n'||type==='k') break;
          to+=d;
        }
      }
    }
    return false;
  }

  function chessInCheck(s,color) {
    const king=s.board.indexOf(color===1?'K':'k');
    return king<0 || chessAttacked(s,king,-color);
  }

  function chessPseudoMoves(s) {
    const out=[];
    const add=(from,to,flag)=>{
      const p=s.board[from];
      if(p.toLowerCase()==='p' && ((to>>4)===0 || (to>>4)===7)) {
        CHESS_PROMOTIONS.forEach(promotion=>out.push({from,to,promotion,flag:flag||''}));
      } else out.push({from,to,promotion:'',flag:flag||''});
    };
    for(let rank=0;rank<8;rank++) for(let file=0;file<8;file++) {
      const from=chessIndex(file,rank), piece=s.board[from];
      if(chessSide(piece)!==s.turn) continue;
      const type=piece.toLowerCase();
      if(type==='p') {
        const step=-16*s.turn, one=from+step;
        if(chessOnBoard(one)&&s.board[one]==='.') {
          add(from,one);
          const home=s.turn===1?6:1, two=from+step*2;
          if(rank===home&&s.board[two]==='.') add(from,two);
        }
        for(const sideStep of [-1,1]) {
          const to=one+sideStep;
          if(!chessOnBoard(to)) continue;
          if(chessSide(s.board[to])===-s.turn && s.board[to].toLowerCase()!=='k') add(from,to);
          else if(to===s.ep&&s.board[to]==='.'&&s.board[to+16*s.turn]===(s.turn===1?'p':'P')) add(from,to,'ep');
        }
        continue;
      }
      const offsets=type==='n'?CHESS_KNIGHT:type==='b'?CHESS_BISHOP:
        type==='r'?CHESS_ROOK:type==='q'?CHESS_BISHOP.concat(CHESS_ROOK):CHESS_KING;
      for(const d of offsets) {
        let to=from+d;
        while(chessOnBoard(to)) {
          if(chessSide(s.board[to])===s.turn) break;
          if(s.board[to].toLowerCase()!=='k') add(from,to);
          if(s.board[to]!=='.'||type==='n'||type==='k') break;
          to+=d;
        }
      }
      const home=s.turn===1?116:4, rook=s.turn===1?'R':'r';
      const kBit=s.turn===1?1:4, qBit=s.turn===1?2:8;
      if(type==='k'&&from===home&&!chessInCheck(s,s.turn)) {
        if((s.castle&kBit)&&s.board[home+3]===rook&&s.board[home+1]==='.'&&s.board[home+2]==='.'&&
          !chessAttacked(s,home+1,-s.turn)&&!chessAttacked(s,home+2,-s.turn)) add(from,home+2,'castle');
        if((s.castle&qBit)&&s.board[home-4]===rook&&s.board[home-1]==='.'&&s.board[home-2]==='.'&&s.board[home-3]==='.'&&
          !chessAttacked(s,home-1,-s.turn)&&!chessAttacked(s,home-2,-s.turn)) add(from,home-2,'castle');
      }
    }
    return out;
  }

  function chessApplyBare(s,m) {
    const board=s.board.slice(), piece=board[m.from], captured=board[m.to];
    board[m.from]='.';
    board[m.to]=m.promotion?(s.turn===1?m.promotion.toUpperCase():m.promotion):piece;
    if(m.flag==='ep') board[m.to+16*s.turn]='.';
    if(m.flag==='castle') {
      const rookFrom=m.to>m.from?m.from+3:m.from-4;
      const rookTo=m.to>m.from?m.from+1:m.from-1;
      board[rookTo]=board[rookFrom]; board[rookFrom]='.';
    }
    let castle=s.castle;
    const rookBits={119:1,112:2,7:4,0:8};
    if(piece==='K') castle&=~3;
    if(piece==='k') castle&=~12;
    if(piece.toLowerCase()==='r') castle&=~(rookBits[m.from]||0);
    if(captured.toLowerCase()==='r') castle&=~(rookBits[m.to]||0);
    return {
      board,turn:-s.turn,castle,
      ep:piece.toLowerCase()==='p'&&Math.abs(m.to-m.from)===32?(m.to+m.from)/2:-1,
      halfmove:piece.toLowerCase()==='p'||captured!=='.'||m.flag==='ep'?0:s.halfmove+1,
      fullmove:s.fullmove+(s.turn===-1?1:0)
    };
  }

  function chessLegalMoves(s) {
    return chessPseudoMoves(s).filter(m=>!chessInCheck(chessApplyBare(s,m),s.turn));
  }

  function chessSan(s,m) {
    if(m.flag==='castle') return m.to>m.from?'O-O':'O-O-O';
    const piece=s.board[m.from], type=piece.toUpperCase(), capture=s.board[m.to]!=='.'||m.flag==='ep';
    let out='';
    if(type!=='P') {
      out=type;
      const others=chessLegalMoves(s).filter(x=>x.to===m.to&&x.from!==m.from&&s.board[x.from]===piece);
      if(others.length) {
        const sameFile=others.some(x=>(x.from&7)===(m.from&7));
        const sameRank=others.some(x=>(x.from>>4)===(m.from>>4));
        out+=!sameFile?'abcdefgh'[m.from&7]:!sameRank?String(8-(m.from>>4)):chessName(m.from);
      }
    } else if(capture) out='abcdefgh'[m.from&7];
    out+=(capture?'x':'')+chessName(m.to);
    if(m.promotion) out+='='+m.promotion.toUpperCase();
    const next=chessApplyBare(s,m);
    if(chessInCheck(next,next.turn)) out+=chessLegalMoves(next).length?'+':'#';
    return out;
  }

  function chessSignature(s) { return s.board.join('')+'|'+s.turn+'|'+s.castle+'|'+s.ep; }

  function chessInsufficient(s) {
    const pieces=[];
    for(let rank=0;rank<8;rank++) for(let file=0;file<8;file++) {
      const i=chessIndex(file,rank), p=s.board[i];
      if(p!=='.'&&p.toLowerCase()!=='k') pieces.push({type:p.toLowerCase(),square:i});
    }
    if(!pieces.length) return true;
    if(pieces.length===1&&(pieces[0].type==='b'||pieces[0].type==='n')) return true;
    return pieces.every(p=>p.type==='b')&&new Set(pieces.map(p=>((p.square>>4)+(p.square&7))%2)).size===1;
  }

  function updateChessStatus() {
    const moves=chessLegalMoves(state), check=chessInCheck(state,state.turn);
    const repetitions=[state].concat(state.past).filter(s=>chessSignature(s)===chessSignature(state)).length;
    if(!moves.length) {
      state.over=true;
      state.status=check?'Checkmate — '+(state.turn===1?'Black':'White')+' wins.':'Draw — stalemate.';
    } else if(chessInsufficient(state)) {
      state.over=true; state.status='Draw — insufficient material.';
    } else if(state.halfmove>=100) {
      state.over=true; state.status='Draw — fifty-move rule.';
    } else if(repetitions>=3) {
      state.over=true; state.status='Draw — threefold repetition.';
    } else {
      state.over=false;
      state.status=(state.turn===1?'White':'Black')+' to move'+(check?' · Check':'');
    }
  }

  function chessToFen(s) {
    const rows=[];
    for(let rank=0;rank<8;rank++) {
      let row='',empty=0;
      for(let file=0;file<8;file++) {
        const piece=s.board[chessIndex(file,rank)];
        if(piece==='.') empty++;
        else { if(empty) row+=String(empty); empty=0; row+=piece; }
      }
      if(empty) row+=String(empty);
      rows.push(row);
    }
    let castling='';
    if(s.castle&1) castling+='K';
    if(s.castle&2) castling+='Q';
    if(s.castle&4) castling+='k';
    if(s.castle&8) castling+='q';
    return rows.join('/')+' '+(s.turn===1?'w':'b')+' '+(castling||'-')+' '+(s.ep<0?'-':chessName(s.ep))+' '+s.halfmove+' '+s.fullmove;
  }

  function cancelChessEngineSearch() {
    if(chessEngineMoveTimer) { clearTimeout(chessEngineMoveTimer); chessEngineMoveTimer=0; }
    if(chessEngineSearchTimer) { clearTimeout(chessEngineSearchTimer); chessEngineSearchTimer=0; }
    if(chessEngineThinking && chessEngineWorker) {
      chessEngineCancelRequested=true;
      try { chessEngineWorker.postMessage('stop'); } catch(_) {}
    } else {
      chessEngineExpectedState=null;
    }
  }

  function failStockfish(message,error) {
    chessEngineStarting=false;chessEngineReady=false;chessEngineThinking=false;
    if(chessEngineStartupTimer){clearTimeout(chessEngineStartupTimer);chessEngineStartupTimer=0;}
    chessEngineError=message;
    console.error('[Chess] Stockfish failed:',error||message);
    if(chessEngineWorker){try{chessEngineWorker.terminate();}catch(_){}chessEngineWorker=null;}
    if(active&&state){state.status=message;redraw();}
  }

  function ensureChessEngine() {
    if(chessEngineWorker||chessEngineStarting||chessEngineError) return;
    chessEngineStarting=true;chessEngineProgress='Starting Stockfish…';
    try {
      if(typeof WebAssembly!=='object') throw new Error('This browser does not support WebAssembly.');
      if(typeof Worker!=='function') throw new Error('This browser does not support Web Workers.');
      const worker=new Worker(currentApi.assetUrl('stockfish-19-lite-single.js'),{name:'Stockfish 19'});
      chessEngineWorker=worker;
      chessEngineProgress='Loading local Stockfish WASM…';
      chessEngineStartupTimer=setTimeout(()=>{
        if(!chessEngineReady) failStockfish('Stockfish did not finish starting. The local WASM file may be missing from GitHub Pages.',new Error('Local Stockfish startup timed out after 30 seconds.'));
      },30000);
      worker.onmessage=event=>{
        const line=String(event.data||'').trim();
        if(line==='uciok') {
          chessEngineProgress='Configuring Stockfish…';
          if(active&&state){state.status='Configuring Stockfish 19…';redraw();}
          worker.postMessage('setoption name Skill Level value '+chessEngineSkill);
          worker.postMessage('isready');
          return;
        }
        if(line==='readyok') {
          if(chessEngineStartupTimer){clearTimeout(chessEngineStartupTimer);chessEngineStartupTimer=0;}
          chessEngineStarting=false;chessEngineReady=true;chessEngineProgress='Ready';
          console.info('[Chess] Stockfish 19 ready.');
          if(active&&state&&state.turn===-1&&!state.over) requestStockfishMove();
          else if(active&&state) { state.status='Stockfish 19 ready · Level '+chessEngineSkill; redraw(); }
          return;
        }
        if(line.startsWith('info ')) {
          const depth=line.match(/\bdepth\s+(\d+)/);
          if(depth&&chessEngineThinking&&active&&state&&state.turn===-1) {
            state.status='Stockfish thinking · depth '+depth[1];
            redraw();
          }
          return;
        }
        if(line.startsWith('bestmove ')) {
          const best=line.split(/\s+/)[1];
          if(chessEngineSearchTimer){clearTimeout(chessEngineSearchTimer);chessEngineSearchTimer=0;}
          chessEngineThinking=false;
          if(chessEngineCancelRequested) {
            chessEngineCancelRequested=false;chessEngineExpectedState=null;
            if(active&&state&&state.turn===-1&&!state.over) requestStockfishMove();
            return;
          }
          const expected=chessEngineExpectedState;chessEngineExpectedState=null;
          if(!active||!state||state.over||state.turn!==-1) return;
          if(state!==expected) { requestStockfishMove(); return; }
          if(!best||best==='(none)') { updateChessStatus();redraw();return; }
          const from=(8-Number(best[1]))*16+'abcdefgh'.indexOf(best[0]);
          const to=(8-Number(best[3]))*16+'abcdefgh'.indexOf(best[2]);
          const promotion=(best[4]||'').toLowerCase();
          const move=chessLegalMoves(state).find(m=>m.from===from&&m.to===to&&(m.promotion||'')===promotion);
          if(move) chessMove(move);
          else failStockfish('Stockfish returned an invalid move: '+best,new Error('Invalid UCI move: '+best));
          return;
        }
        const rawLine=line;
        if(rawLine.toLowerCase().includes('error')||rawLine.toLowerCase().includes('abort')) {
          failStockfish('Stockfish engine error. See the browser console for details.',new Error(rawLine));
        }
      };
      worker.onerror=event=>{
        const detail=event?.message||'The local Stockfish worker or WASM file could not be loaded.';
        failStockfish('Stockfish worker failed: '+detail,new Error(detail));
      };
      worker.onmessageerror=event=>{
        failStockfish('Stockfish sent a message the page could not read.',event);
      };
      chessEngineProgress='Handshaking with Stockfish…';
      worker.postMessage('uci');
    } catch(error) {
      failStockfish('Stockfish could not start: '+(error?.message||String(error)),error);
    }
  }

  function requestStockfishMove() {
    if(!active||!state||state.over||state.turn!==-1||chessEngineThinking) return;
    if(!chessEngineWorker) ensureChessEngine();
    if(chessEngineError) { state.status=chessEngineError;redraw();return; }
    if(!chessEngineReady) { state.status=chessEngineProgress||'Loading Stockfish 19…';redraw();ensureChessEngine();return; }
    chessEngineThinking=true;
    chessEngineExpectedState=state;
    state.status='Stockfish level '+chessEngineSkill+' is thinking…';
    redraw();
    try {
      chessEngineWorker.postMessage('setoption name Skill Level value '+chessEngineSkill);
      chessEngineWorker.postMessage('ucinewgame');
      chessEngineWorker.postMessage('position fen '+chessToFen(state));
      chessEngineWorker.postMessage('go movetime 1200');
      if(chessEngineSearchTimer)clearTimeout(chessEngineSearchTimer);
      chessEngineSearchTimer=setTimeout(()=>{
        chessEngineSearchTimer=0;
        if(!chessEngineThinking)return;
        chessEngineThinking=false;chessEngineExpectedState=null;
        try{chessEngineWorker.postMessage('stop');}catch(_){}
        if(active&&state&&state.turn===-1&&!state.over) {
          state.status='Stockfish search timed out. Try a lower level or refresh the page.';
          redraw();
        }
      },10000);
    } catch(_) {
      chessEngineThinking=false;chessEngineExpectedState=null;
      state.status='Stockfish could not start the search.';redraw();
    }
  }

  function setChessEngineSkill(level) {
    const next=currentApi.clamp(Math.round(level),0,CHESS_SKILL_LEVELS-1);
    if(next===chessEngineSkill) return;
    chessEngineSkill=next;
    if(chessEngineWorker&&chessEngineReady) {
      if(chessEngineThinking) {
        chessEngineCancelRequested=true;
        try { chessEngineWorker.postMessage('stop'); } catch(_) {}
      } else {
        chessEngineWorker.postMessage('setoption name Skill Level value '+chessEngineSkill);
      }
    }
    if(state&&active) redraw();
  }

  function chessMove(m) {
    if(!state||state.over) return;
    if(chessEngineMoveTimer) { clearTimeout(chessEngineMoveTimer); chessEngineMoveTimer=0; }
    const san=chessSan(state,m), previous=chessSnapshot(state), next=chessApplyBare(state,m);
    state={
      ...next,selected:-1,pendingPromotion:null,lastMove:{from:m.from,to:m.to},
      moveLog:state.moveLog.concat([{number:state.fullmove,white:state.turn===1,text:san}]),
      past:state.past.concat([previous]),over:false,status:''
    };
    updateChessStatus();
    if(active&&!state.over&&state.turn===-1) {
      state.status=chessEngineReady?'Stockfish level '+chessEngineSkill+' is thinking…':'Loading Stockfish 19…';
      const expected=state;
      chessEngineMoveTimer=setTimeout(()=>{
        chessEngineMoveTimer=0;
        if(!active||state!==expected||state.over||state.turn!==-1)return;
        requestStockfishMove();
      },160);
    }
    redraw();
  }

  function chooseChessPromotion(piece) {
    if(!state||!state.pendingPromotion) return;
    const m=state.pendingPromotion.find(x=>x.promotion===piece);
    if(m) chessMove(m);
  }

  function undoChessMove() {
    if(!state||!state.past.length) return;
    cancelChessEngineSearch();
    const past=state.past.slice();
    // undo both moves after the bot replies
    const steps=state.turn===1&&past.length>=2?2:1;
    let previous=null;
    for(let i=0;i<steps;i++) previous=past.pop();
    state={...previous,past,selected:-1,pendingPromotion:null};
    updateChessStatus(); redraw();
  }

  function resetChess() {
    if(!active) return;
    cancelChessEngineSearch();
    state=createChessGame(); updateChessStatus(); redraw();
  }

  function handleChessClick(point) {
    if(!state) return;
    if(state.pendingPromotion) {
      const left=CHESS_BOARD_X+62, top=CHESS_BOARD_Y+176, width=324;
      if(point.y>=top&&point.y<=top+116&&point.x>=left&&point.x<=left+width) {
        chooseChessPromotion(CHESS_PROMOTIONS[Math.min(3,Math.floor((point.x-left)/81))]);
      }
      return;
    }
    if(point.y>=244&&point.y<=306&&point.x>=530&&point.x<=860) {
      const level=Math.round(currentApi.clamp((point.x-545)/300,0,1)*(CHESS_SKILL_LEVELS-1));
      setChessEngineSkill(level);
      return;
    }
    if(point.y>=470&&point.y<=516) {
      if(point.x>=530&&point.x<=675) undoChessMove();
      else if(point.x>=690&&point.x<=860) resetChess();
      return;
    }
    if(state.over) return;
    if(state.turn!==1) { state.status='Stockfish is thinking…'; redraw(); return; }
    const file=Math.floor((point.x-CHESS_BOARD_X)/CHESS_SQUARE);
    const rank=Math.floor((point.y-CHESS_BOARD_Y)/CHESS_SQUARE);
    if(file<0||file>=8||rank<0||rank>=8) return;
    const target=chessIndex(file,rank), legal=chessLegalMoves(state);
    if(state.selected>=0) {
      const candidates=legal.filter(m=>m.from===state.selected&&m.to===target);
      if(candidates.length>1&&candidates[0].promotion) { state.pendingPromotion=candidates; redraw(); return; }
      if(candidates.length===1) { chessMove(candidates[0]); return; }
    }
    state.selected=chessSide(state.board[target])===state.turn?target:-1;
    redraw();
  }

  function drawChessButton(x,y,width,label,disabled) {
    const context=currentApi.context;
    context.fillStyle=disabled?'rgba(255,255,255,.12)':'rgba(255,255,255,.22)';
    context.fillRect(x,y,width,42);
    context.strokeStyle='rgba(255,255,255,.55)'; context.lineWidth=2;
    context.strokeRect(x,y,width,42);
    context.fillStyle=disabled?'rgba(255,255,255,.4)':'#ffffff';
    context.font='bold 17px monospace'; context.textAlign='center';
    context.fillText(label,x+width/2,y+27); context.textAlign='left';
  }

  function drawChess() {
    const context=currentApi.context;
    const legal=state.over?[]:chessLegalMoves(state);
    const targets=state.selected>=0?legal.filter(m=>m.from===state.selected):[];
    for(let rank=0;rank<8;rank++) for(let file=0;file<8;file++) {
      const square=chessIndex(file,rank), x=CHESS_BOARD_X+file*CHESS_SQUARE, y=CHESS_BOARD_Y+rank*CHESS_SQUARE;
      context.fillStyle=(rank+file)%2?'#b58863':'#f0d9b5';
      context.fillRect(x,y,CHESS_SQUARE,CHESS_SQUARE);
      if(state.lastMove&&(square===state.lastMove.from||square===state.lastMove.to)) {
        context.fillStyle='rgba(250,204,21,.38)'; context.fillRect(x,y,CHESS_SQUARE,CHESS_SQUARE);
      }
      if(square===state.selected) {
        context.fillStyle='rgba(250,204,21,.62)'; context.fillRect(x,y,CHESS_SQUARE,CHESS_SQUARE);
      }
      if(targets.some(m=>m.to===square)) {
        context.strokeStyle='rgba(22,101,52,.85)'; context.lineWidth=4;
        context.beginPath();
        if(state.board[square]==='.') { context.arc(x+28,y+28,7,0,Math.PI*2); context.fillStyle='#166534'; context.fill(); }
        else { context.arc(x+28,y+28,23,0,Math.PI*2); context.stroke(); }
      }
      const piece=state.board[square];
      if(piece==='.') continue;
      const side=chessSide(piece);
      if(piece.toLowerCase()==='k') {
        context.fillStyle=side===1?'rgba(255,255,255,.8)':'rgba(15,23,42,.85)';
        context.beginPath(); context.arc(x+28,y+28,23,0,Math.PI*2); context.fill();
        if(chessKingImage&&chessKingImage.complete&&chessKingImage.naturalWidth) {
          context.imageSmoothingEnabled = false;
          context.drawImage(side === -1 && chessDarkKingCanvas ? chessDarkKingCanvas : chessKingImage,x+7,y+7,42,42);
          context.imageSmoothingEnabled = true;
        } else {
          context.font='bold 42px serif'; context.textAlign='center';
          context.fillStyle=side===1?'#fffdf4':'#171717'; context.fillText('♚',x+28,y+43); context.textAlign='left';
        }
      } else {
        context.font='48px "DejaVu Sans","Segoe UI Symbol",serif';
        context.textAlign='center'; context.textBaseline='middle'; context.lineWidth=2;
        context.strokeStyle=side===1?'#1b1b1b':'#f4eadb';
        context.fillStyle=side===1?'#fffdf4':'#171717';
        context.strokeText(CHESS_GLYPH[piece],x+28,y+29);
        context.fillText(CHESS_GLYPH[piece],x+28,y+29);
        context.textAlign='left'; context.textBaseline='alphabetic';
      }
    }
    context.fillStyle='#f0d9b5'; context.font='14px monospace';
    for(let file=0;file<8;file++) context.fillText('abcdefgh'[file],CHESS_BOARD_X+file*CHESS_SQUARE+25,CHESS_BOARD_Y+CHESS_BOARD_SIZE+18);
    for(let rank=0;rank<8;rank++) context.fillText(String(8-rank),CHESS_BOARD_X-17,CHESS_BOARD_Y+rank*CHESS_SQUARE+31);

    context.fillStyle='#ffffff'; context.font='bold 30px monospace'; context.fillText('CHESS',530,88);
    context.font='bold 17px monospace'; context.fillText(state.status,530,126);
    context.font='15px monospace';
    context.fillText('You (White) vs Stockfish 19.',530,164);
    context.fillText('Tap a piece, then a move.',530,190);
    context.font='bold 16px monospace'; context.fillText('STOCKFISH LEVEL  '+chessEngineSkill+'/20',530,225);
    const sliderLeft=545,sliderRight=845,sliderY=270;
    context.strokeStyle='rgba(255,255,255,.35)';context.lineWidth=6;
    context.beginPath();context.moveTo(sliderLeft,sliderY);context.lineTo(sliderRight,sliderY);context.stroke();
    for(let level=0;level<CHESS_SKILL_LEVELS;level++) {
      const x=sliderLeft+(sliderRight-sliderLeft)*level/(CHESS_SKILL_LEVELS-1);
      context.strokeStyle=level===chessEngineSkill?'#ffffff':'rgba(255,255,255,.55)';
      context.lineWidth=level===chessEngineSkill?4:2;
      context.beginPath();context.moveTo(x,sliderY-8);context.lineTo(x,sliderY+8);context.stroke();
    }
    const selectedX=sliderLeft+(sliderRight-sliderLeft)*chessEngineSkill/(CHESS_SKILL_LEVELS-1);
    context.fillStyle='#2f9b5b';context.strokeStyle='#ffffff';context.lineWidth=2;
    context.beginPath();context.arc(selectedX,sliderY,10,0,Math.PI*2);context.fill();context.stroke();
    context.fillStyle='#d7e8d4';context.font='12px monospace';
    context.fillText('0 · EASIEST',530,302);context.textAlign='right';
    context.fillText('20 · STRONGEST',860,302);context.textAlign='left';
    context.fillStyle='#ffffff';context.font='bold 16px monospace';context.fillText('MOVES',530,350);
    context.font='15px monospace';
    state.moveLog.slice(-5).forEach((m,i)=>{
      context.fillText(String(m.number)+(m.white?'. ':'... ')+m.text,530,375+i*19);
    });
    drawChessButton(530,470,145,'UNDO',!state.past.length);
    drawChessButton(690,470,170,'NEW GAME',false);
    if(state.pendingPromotion) {
      const left=CHESS_BOARD_X+62, top=CHESS_BOARD_Y+176;
      context.fillStyle='rgba(9,18,12,.95)'; context.fillRect(left,top,324,116);
      context.strokeStyle='#ffffff'; context.lineWidth=2; context.strokeRect(left,top,324,116);
      context.fillStyle='#ffffff'; context.font='bold 18px monospace'; context.textAlign='center';
      context.fillText('PROMOTE TO',left+162,top+31);
      ['♕','♖','♗','♘'].forEach((glyph,i)=>{
        context.font='38px serif'; context.fillStyle=state.turn===1?'#fffdf4':'#171717';
        context.fillText(glyph,left+40+i*81,top+88);
      });
      context.textAlign='left';
    }
  }

  window.HummingbirdLogoGamesModules.chess = function createChess(api) {
    currentApi = api;
    active = true;
    if (!chessKingImage) {
      chessKingImage = new Image();
      chessKingImage.decoding = 'async';
      chessDarkKingCanvas = document.createElement('canvas');
      chessDarkKingCanvas.width = 7;
      chessDarkKingCanvas.height = 7;
      chessKingImage.onload = () => {
        const darkContext = chessDarkKingCanvas.getContext('2d');
        darkContext.clearRect(0, 0, 7, 7);
        darkContext.drawImage(chessKingImage, 0, 0, 7, 7);
        darkContext.globalCompositeOperation = 'source-atop';
        darkContext.fillStyle = 'rgba(0, 0, 0, 0.48)';
        darkContext.fillRect(0, 0, 7, 7);
        darkContext.globalCompositeOperation = 'source-over';
        if (active && state) redraw();
      };
      chessKingImage.src = api.assetUrl('hummingblock.png');
    }
    return {
      highScore: false,
      showGameOver: false,
      ariaLabel: 'Chess. Tap or click a piece, then a highlighted destination. R restarts, U undoes.',
      reset() {
        resetChess();
      },
      update() {},
      draw: drawChess,
      getState: () => state,
      onOpen() {
        ensureChessEngine();
      },
      onClose() {
        cancelChessEngineSearch();
        active = false;
        state = null;
      },
      onPointerDown(point) {
        handleChessClick(point);
      },
      onKeyDown(event) {
        if (!state) return;
        const key = event.key.toLowerCase();
        if (key === 'r' || (state.over && key === 'enter')) {
          event.preventDefault();
          resetChess();
        } else if (key === '[' || key === '-') {
          event.preventDefault(); setChessEngineSkill(chessEngineSkill - 1);
        } else if (key === ']' || key === '=') {
          event.preventDefault(); setChessEngineSkill(chessEngineSkill + 1);
        } else if (key === 'u' || key === 'backspace') {
          event.preventDefault();
          undoChessMove();
        } else if (state.pendingPromotion && ['q', 'r', 'b', 'n'].includes(key)) {
          event.preventDefault();
          chooseChessPromotion(key);
        }
      }
    };
  };
})();
