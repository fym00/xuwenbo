const http = require('http');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { WebSocketServer } = require('ws');
const {
  createInitialGameState,
  assignPlayerSlots,
  startDraft,
  selectHero,
  submitRps,
  submitDiceRoll,
  executeAction,
  executeInstantAction,
  getPublicStateForPlayer,
  isPlayerAlive
} = require('./src/engine');
const {
  aiChooseDraft,
  aiChooseRps,
  aiChooseDice,
  aiMaybeInstant,
  aiChooseAction
} = require('./src/ai');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

app.use(express.static(path.join(__dirname, 'public')));
app.get('/shared/heroes.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'src', 'heroes.js'));
});
app.get('/health', (req, res) => {
  res.json({ status: 'ok', rooms: rooms.size });
});

const rooms = new Map(); // code -> { code, state, sockets: Map<playerId, ws>, tokens: Map<token, playerId>, nextPlayerNum, updatedAt, aiTimer }

function genRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? genRoomCode() : code;
}

function genToken() {
  return crypto.randomBytes(8).toString('hex');
}

function sendJson(ws, data) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(data));
  }
}

function broadcastRoom(room) {
  room.updatedAt = Date.now();
  for (const [playerId, ws] of room.sockets.entries()) {
    sendJson(ws, {
      type: 'state',
      roomCode: room.code,
      playerId,
      state: getPublicStateForPlayer(room.state, playerId)
    });
  }
}

function pickBalancedTeam(state) {
  const cap = state.format === '2v2' ? 2 : 1;
  const blueCount = state.players.filter(p => p.team === 'blue').length;
  const redCount = state.players.filter(p => p.team === 'red').length;
  if (blueCount < cap && blueCount <= redCount) return 'blue';
  if (redCount < cap) return 'red';
  return 'blue';
}

function fillRemainingWithAi(room) {
  const state = room.state;
  const capPerTeam = state.format === '2v2' ? 2 : 1;
  let aiIndex = 1;
  for (const team of ['blue', 'red']) {
    while (state.players.filter(p => p.team === team).length < capPerTeam) {
      room.nextPlayerNum += 1;
      const pid = `p${room.nextPlayerNum}`;
      const teamLabel = team === 'blue' ? '蓝方AI' : '红方AI';
      state.players.push({
        id: pid,
        name: state.format === '2v2' ? `${teamLabel}${aiIndex}` : '战术AI',
        team,
        slot: null,
        isAI: true,
        draftOptions: [],
        heroId: null,
        unit: null
      });
      aiIndex += 1;
    }
  }
  assignPlayerSlots(state);
}

function findNextPendingAi(state) {
  if (state.phase === 'gameover' || state.phase === 'lobby') return null;

  if (state.phase === 'draft') {
    const p = state.players.find(pl => pl.isAI && !pl.heroId);
    return p ? { player: p, kind: 'draft', delay: 450 } : null;
  }
  if (state.phase === 'rps') {
    const p = state.players.find(pl => pl.isAI && isPlayerAlive(pl) && !state.rps.choices[pl.id]);
    return p ? { player: p, kind: 'rps', delay: 380 } : null;
  }
  if (state.phase === 'dice') {
    const p = state.players.find(pl => pl.isAI && isPlayerAlive(pl) && !state.dice.rolls[pl.id]);
    return p ? { player: p, kind: 'dice', delay: 420 } : null;
  }
  if (state.phase === 'block_duel' && state.blockDuel) {
    const participants = [state.blockDuel.gamblerId, state.blockDuel.attackerId];
    for (const pid of participants) {
      const p = state.players.find(pl => pl.id === pid && pl.isAI);
      if (p && !state.blockDuel.choices[p.id]) {
        return { player: p, kind: 'block_duel', delay: 450 };
      }
    }
    return null;
  }
  if (state.phase === 'action' && state.action.activePlayerId) {
    const p = state.players.find(pl => pl.id === state.action.activePlayerId && pl.isAI);
    return p ? { player: p, kind: 'action', delay: 800 } : null;
  }
  return null;
}

function scheduleAiTurn(room) {
  if (room.aiTimer) clearTimeout(room.aiTimer);
  const task = findNextPendingAi(room.state);
  if (!task) return;

  room.aiTimer = setTimeout(() => {
    room.aiTimer = null;
    const state = room.state;
    const aiId = task.player.id;

    if (task.kind === 'draft' && state.phase === 'draft' && !task.player.heroId) {
      aiChooseDraft(state, aiId);
    } else if (task.kind === 'rps' && state.phase === 'rps' && !state.rps.choices[aiId]) {
      aiMaybeInstant(state, aiId);
      if (state.phase === 'rps') aiChooseRps(state, aiId);
    } else if (task.kind === 'dice' && state.phase === 'dice' && !state.dice.rolls[aiId]) {
      aiMaybeInstant(state, aiId);
      if (state.phase === 'dice') aiChooseDice(state, aiId);
    } else if (task.kind === 'block_duel' && state.phase === 'block_duel' && state.blockDuel && !state.blockDuel.choices[aiId]) {
      aiChooseRps(state, aiId);
    } else if (task.kind === 'action' && state.phase === 'action' && state.action.activePlayerId === aiId) {
      aiMaybeInstant(state, aiId);
      if (state.phase === 'action' && state.action.activePlayerId === aiId) {
        aiChooseAction(state, aiId);
      }
    }
    broadcastRoom(room);
    scheduleAiTurn(room);
  }, task.delay);
}

wss.on('connection', ws => {
  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });

  let currentRoom = null;
  let currentPlayerId = null;

  ws.on('message', raw => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch (e) {
      return sendJson(ws, { type: 'error', message: '消息格式错误' });
    }

    if (msg.type === 'create_room') {
      const name = String(msg.name || '指挥官1号').trim().slice(0, 12) || '指挥官1号';
      const includeZodiac = msg.includeZodiac !== false;
      const mode = msg.mode === 'ai' ? 'ai' : 'pvp';
      const format = msg.format === '2v2' ? '2v2' : '1v1';
      const code = genRoomCode();
      const state = createInitialGameState({ includeZodiac, mode, format });
      const playerId = 'p1';
      const token = genToken();
      state.hostId = playerId;

      state.players.push({
        id: playerId,
        name,
        team: 'blue',
        slot: 'B1',
        isAI: false,
        draftOptions: [],
        heroId: null,
        unit: null
      });

      const room = {
        code,
        state,
        sockets: new Map([[playerId, ws]]),
        tokens: new Map([[token, playerId]]),
        nextPlayerNum: 1,
        updatedAt: Date.now(),
        aiTimer: null
      };

      if (mode === 'ai') {
        fillRemainingWithAi(room);
        startDraft(state);
      }

      rooms.set(code, room);
      currentRoom = room;
      currentPlayerId = playerId;

      sendJson(ws, { type: 'joined', roomCode: code, playerId, token });
      broadcastRoom(room);
      if (mode === 'ai') scheduleAiTurn(room);
      return;
    }

    if (msg.type === 'join_room') {
      const code = String(msg.roomCode || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        return sendJson(ws, { type: 'error', message: `房间 ${code} 不存在或已过期` });
      }

      // Reconnect via token
      if (msg.token && room.tokens.has(msg.token)) {
        const pid = room.tokens.get(msg.token);
        room.sockets.set(pid, ws);
        currentRoom = room;
        currentPlayerId = pid;
        sendJson(ws, { type: 'joined', roomCode: code, playerId: pid, token: msg.token });
        broadcastRoom(room);
        return;
      }

      if (room.state.phase !== 'lobby') {
        return sendJson(ws, { type: 'error', message: '该房间对局已经开始' });
      }

      if (room.state.players.length >= room.state.maxPlayers) {
        return sendJson(
          ws,
          { type: 'error', message: `该房间已满（当前为 ${room.state.format} 模式，最多 ${room.state.maxPlayers} 人）` }
        );
      }

      room.nextPlayerNum += 1;
      const playerId = `p${room.nextPlayerNum}`;
      const team = pickBalancedTeam(room.state);
      const defaultName = `指挥官${room.nextPlayerNum}号`;
      const name = String(msg.name || defaultName).trim().slice(0, 12) || defaultName;
      const token = genToken();

      room.state.players.push({
        id: playerId,
        name,
        team,
        slot: null,
        isAI: false,
        draftOptions: [],
        heroId: null,
        unit: null
      });
      assignPlayerSlots(room.state);
      room.sockets.set(playerId, ws);
      room.tokens.set(token, playerId);
      currentRoom = room;
      currentPlayerId = playerId;

      // 1v1 auto-starts when 2nd player joins; 2v2 stays in lobby so players can swap teams and host clicks start
      if (room.state.format === '1v1' && room.state.players.length === 2) {
        startDraft(room.state);
      }

      sendJson(ws, { type: 'joined', roomCode: code, playerId, token });
      broadcastRoom(room);
      return;
    }

    if (!currentRoom || !currentPlayerId) {
      return sendJson(ws, { type: 'error', message: '尚未加入房间' });
    }

    const state = currentRoom.state;
    let result = null;

    if (msg.type === 'switch_team') {
      if (state.phase !== 'lobby') {
        result = { error: '只能在等待大厅中切换队伍' };
      } else {
        const targetTeam = msg.team === 'red' ? 'red' : 'blue';
        const cap = state.format === '2v2' ? 2 : 1;
        const me = state.players.find(p => p.id === currentPlayerId);
        if (!me) {
          result = { error: '玩家不存在' };
        } else if (me.team === targetTeam) {
          result = { ok: true };
        } else if (state.players.filter(p => p.team === targetTeam).length >= cap) {
          result = { error: `${targetTeam === 'blue' ? '蓝队' : '红队'}席位已满` };
        } else {
          me.team = targetTeam;
          assignPlayerSlots(state);
          result = { ok: true };
        }
      }
    } else if (msg.type === 'fill_ai_and_start') {
      if (state.phase !== 'lobby') {
        result = { error: '对局已开始' };
      } else if (state.hostId !== currentPlayerId) {
        result = { error: '只有房主可以开始游戏或补齐 AI' };
      } else {
        fillRemainingWithAi(currentRoom);
        startDraft(state);
        result = { ok: true };
      }
    } else if (msg.type === 'start_game') {
      if (state.phase !== 'lobby') {
        result = { error: '对局已开始' };
      } else if (state.hostId !== currentPlayerId) {
        result = { error: '只有房主可以开始游戏' };
      } else if (state.players.length < state.maxPlayers) {
        result = { error: `人数不足（当前 ${state.players.length}/${state.maxPlayers} 人），可等待好友或点击「补齐AI并开战」` };
      } else {
        startDraft(state);
        result = { ok: true };
      }
    } else if (msg.type === 'select_hero') {
      result = selectHero(state, currentPlayerId, msg.heroId);
    } else if (msg.type === 'rps') {
      result = submitRps(state, currentPlayerId, msg.choice);
    } else if (msg.type === 'roll_dice') {
      result = submitDiceRoll(state, currentPlayerId);
    } else if (msg.type === 'action') {
      result = executeAction(state, currentPlayerId, msg.payload || {});
    } else if (msg.type === 'instant') {
      result = executeInstantAction(state, currentPlayerId, msg.actionType, msg.targetPlayerId);
    } else if (msg.type === 'rematch') {
      if (state.phase === 'gameover') {
        startDraft(state);
        result = { ok: true };
      } else {
        result = { error: '游戏尚未结束' };
      }
    } else if (msg.type === 'leave_room') {
      currentRoom.sockets.delete(currentPlayerId);
      currentRoom = null;
      currentPlayerId = null;
      return;
    }

    if (result && result.error) {
      sendJson(ws, { type: 'error', message: result.error });
    } else {
      broadcastRoom(currentRoom);
      scheduleAiTurn(currentRoom);
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayerId) {
      if (currentRoom.sockets.get(currentPlayerId) === ws) {
        currentRoom.sockets.delete(currentPlayerId);
      }
    }
  });
});

// Keep-alive heartbeat and idle room cleanup
const interval = setInterval(() => {
  wss.clients.forEach(ws => {
    if (ws.isAlive === false) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (now - room.updatedAt > 1000 * 60 * 45 && room.sockets.size === 0) {
      if (room.aiTimer) clearTimeout(room.aiTimer);
      rooms.delete(code);
    }
  }
}, 25000);
interval.unref();

wss.on('close', () => clearInterval(interval));

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`Bingsha H5 server listening on http://localhost:${PORT}`);
  });
}

module.exports = { app, server, rooms };
