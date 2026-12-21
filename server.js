const http = require('http');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { WebSocketServer } = require('ws');
const {
  createInitialGameState,
  startDraft,
  selectHero,
  submitRps,
  executeAction,
  executeInstantAction,
  getPublicStateForPlayer
} = require('./src/engine');
const { aiChooseDraft, aiChooseRps, aiMaybeInstant, aiChooseAction } = require('./src/ai');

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

const rooms = new Map(); // code -> { code, state, sockets: Map<playerId, ws>, tokens: Map<token, playerId>, updatedAt }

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

function scheduleAiTurn(room) {
  if (room.aiTimer) clearTimeout(room.aiTimer);
  const state = room.state;
  const aiPlayer = state.players.find(p => p.isAI);
  if (!aiPlayer || state.phase === 'gameover' || state.phase === 'lobby') return;

  const needsDraft = state.phase === 'draft' && !aiPlayer.heroId;
  const needsRps = state.phase === 'rps' && !state.rps.choices[aiPlayer.id];
  const needsBlockRps =
    state.phase === 'block_duel' &&
    state.blockDuel &&
    (state.blockDuel.defenderId === aiPlayer.id || state.blockDuel.attackerId === aiPlayer.id) &&
    !state.blockDuel.choices[aiPlayer.id];
  const needsAction = state.phase === 'action' && state.action.activePlayerId === aiPlayer.id;

  if (!needsDraft && !needsRps && !needsBlockRps && !needsAction) return;

  const delay = needsAction ? 850 : needsDraft ? 500 : 400;
  room.aiTimer = setTimeout(() => {
    room.aiTimer = null;
    if (state.phase === 'draft' && !aiPlayer.heroId) {
      aiChooseDraft(state, aiPlayer.id);
    } else if (state.phase === 'rps' && !state.rps.choices[aiPlayer.id]) {
      aiMaybeInstant(state, aiPlayer.id);
      if (state.phase === 'rps') aiChooseRps(state, aiPlayer.id);
    } else if (state.phase === 'block_duel' && state.blockDuel && !state.blockDuel.choices[aiPlayer.id]) {
      aiChooseRps(state, aiPlayer.id);
    } else if (state.phase === 'action' && state.action.activePlayerId === aiPlayer.id) {
      aiMaybeInstant(state, aiPlayer.id);
      if (state.phase === 'action' && state.action.activePlayerId === aiPlayer.id) {
        aiChooseAction(state, aiPlayer.id);
      }
    }
    broadcastRoom(room);
    scheduleAiTurn(room);
  }, delay);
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
      const code = genRoomCode();
      const state = createInitialGameState({ includeZodiac, mode });
      const playerId = 'p1';
      const token = genToken();

      state.players.push({
        id: playerId,
        name,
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
        updatedAt: Date.now(),
        aiTimer: null
      };

      if (mode === 'ai') {
        state.players.push({
          id: 'p2',
          name: '战术AI',
          isAI: true,
          draftOptions: [],
          heroId: null,
          unit: null
        });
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

      if (room.state.players.length >= 2) {
        return sendJson(ws, { type: 'error', message: '该房间已满（当前为双人对战）' });
      }

      const name = String(msg.name || '指挥官2号').trim().slice(0, 12) || '指挥官2号';
      const playerId = 'p2';
      const token = genToken();
      room.state.players.push({
        id: playerId,
        name,
        isAI: false,
        draftOptions: [],
        heroId: null,
        unit: null
      });
      room.sockets.set(playerId, ws);
      room.tokens.set(token, playerId);
      currentRoom = room;
      currentPlayerId = playerId;

      startDraft(room.state);
      sendJson(ws, { type: 'joined', roomCode: code, playerId, token });
      broadcastRoom(room);
      return;
    }

    if (!currentRoom || !currentPlayerId) {
      return sendJson(ws, { type: 'error', message: '尚未加入房间' });
    }

    const state = currentRoom.state;
    let result = null;

    if (msg.type === 'select_hero') {
      result = selectHero(state, currentPlayerId, msg.heroId);
    } else if (msg.type === 'rps') {
      result = submitRps(state, currentPlayerId, msg.choice);
    } else if (msg.type === 'action') {
      result = executeAction(state, currentPlayerId, msg.payload || {});
    } else if (msg.type === 'instant') {
      result = executeInstantAction(state, currentPlayerId, msg.actionType);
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

// Keep-alive heartbeat (Cloud Run WebSocket stability) and idle room cleanup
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
