(function () {
  const { HEROES, HERO_MAP, BOARD_MIN_X, BOARD_MAX_X } = window.BINGSHA_HEROES;

  const RPS_EMOJI = { rock: '✊', scissors: '✌️', paper: '🖐️' };
  const RPS_LABEL = { rock: '石头', scissors: '剪刀', paper: '布' };
  const DIE_EMOJI = { 1: '⚀', 2: '⚁', 3: '⚂', 4: '⚃', 5: '⚄', 6: '⚅' };
  const TEAM_LABEL = { blue: '蓝队', red: '红队' };
  const SKILL_TYPE_LABEL = {
    locked: '锁定',
    limited: '限定',
    passive: '被动',
    damage: '伤害',
    gamble: '博弈'
  };

  // Rich multi-tone tactical SVG emblems for all 16 heroes
  const ICONS = {
    shield:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<path d="M16 3L27 7v8c0 7-4.8 11.5-11 14C9.8 26.5 5 22 5 15V7l11-4z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M16 7l7 2.5V15c0 4.6-3 7.8-7 9.6-4-1.8-7-5-7-9.6V9.5L16 7z" fill="currentColor" fill-opacity="0.35"/>' +
      '<path d="M16 10v11M11 15h10" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>' +
      '</svg>',
    grenade:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<rect x="13" y="4" width="6" height="4" rx="1" fill="currentColor" stroke="#fff" stroke-width="1.4"/>' +
      '<path d="M19 6h4l2 3" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="16" cy="18" r="9" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="2"/>' +
      '<path d="M11 14h10M11 18h10M11 22h10M16 10v16" stroke="#fff" stroke-opacity="0.85" stroke-width="1.5"/>' +
      '<circle cx="24" cy="9" r="2" fill="#facc15"/>' +
      '</svg>',
    katana:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<path d="M10 22L26 4l2 2-15 19-3-3z" fill="#e2e8f0" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M8 19l5 5" stroke="#facc15" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M5 27l5-5" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M17 11l4-4" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>' +
      '</svg>',
    pistol:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<path d="M4 11h20l4 2.5V17H19l-2 10h-5l2-10H4v-6z" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M8 14h14" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>' +
      '<circle cx="26" cy="11" r="2.2" fill="#facc15"/>' +
      '<path d="M18 17v3h3" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>' +
      '</svg>',
    medic:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<rect x="4" y="9" width="24" height="18" rx="3" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="2"/>' +
      '<path d="M11 9V6.5A1.5 1.5 0 0112.5 5h7A1.5 1.5 0 0121 6.5V9" stroke="currentColor" stroke-width="2"/>' +
      '<path d="M16 13v10M11 18h10" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
      '</svg>',
    jetpack:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<path d="M16 4l6 10-6 5-6-5 6-10z" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M10 14l-5 7 6-2M22 14l5 7-6-2" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M13 21l3 7 3-7" fill="#f59e0b" stroke="#fde047" stroke-width="1.5" stroke-linejoin="round"/>' +
      '</svg>',
    minigun:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<rect x="3" y="11" width="10" height="9" rx="2" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="2"/>' +
      '<path d="M13 12.5h15M13 15.5h15M13 18.5h15" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M22 11v9M26 11v9" stroke="currentColor" stroke-width="2"/>' +
      '<path d="M7 20l-2 7h5l1-7" fill="currentColor" fill-opacity="0.4" stroke="currentColor" stroke-width="1.6"/>' +
      '</svg>',
    fist:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<path d="M7 15v-5a2.5 2.5 0 015 0v3M12 12V8.5a2.5 2.5 0 015 0V13M17 12V9.5a2.5 2.5 0 015 0V14M22 13a2.2 2.2 0 014.4 0v5c0 4.5-3.6 8-8 8H13c-3.5 0-6-2.8-6-6.5V15z" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M11 20h10" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' +
      '</svg>',
    skull:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<path d="M16 4c-5.5 0-10 4-10 9.5 0 3.2 1.6 6 4 7.5V26h12v-5c2.4-1.5 4-4.3 4-7.5C26 8 21.5 4 16 4z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="12" cy="14" r="2.2" fill="#fff"/>' +
      '<circle cx="20" cy="14" r="2.2" fill="#fff"/>' +
      '<path d="M13 22v4M16 22v4M19 22v4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>' +
      '</svg>',
    wrench:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<path d="M21 5a6 6 0 00-7.4 7.6L6 20.2l3.8 3.8 7.6-7.6A6 6 0 0025 9l-3.3 3.3-3-3L21 5z" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="9.5" cy="21" r="1.4" fill="#fff"/>' +
      '<path d="M21 20h6M24 17v6" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>' +
      '</svg>',
    bolt:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<path d="M18 3L6 17h9l-2 12 13-15h-9l1-11z" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M16 9l-5 7h5l-1 6" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',
    book:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<path d="M5 7a3 3 0 013-3h18v21H8a3 3 0 00-3 3V7z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M8 25h18" stroke="currentColor" stroke-width="2"/>' +
      '<path d="M11 10h10M11 14.5h10M11 19h6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>' +
      '</svg>',
    bow:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<path d="M9 5c10 2.5 14 7.5 14 11s-4 8.5-14 11" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M9 5v22" stroke="#cbd5e1" stroke-width="1.5"/>' +
      '<path d="M5 16h22M22 11l5 5-5 5" stroke="#facc15" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',
    bull:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<path d="M4 6c0 5 4 8 12 8s12-3 12-8" stroke="#facc15" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M9 14l2.5 12h9L23 14" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="13" cy="18.5" r="1.5" fill="#fff"/>' +
      '<circle cx="19" cy="18.5" r="1.5" fill="#fff"/>' +
      '<path d="M13.5 23h5" stroke="#facc15" stroke-width="2" stroke-linecap="round"/>' +
      '</svg>',
    scorpion:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<path d="M16 26c6 0 10-4 10-10S22 6 16 6c-3 0-5 2-5 4.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M11 10.5l-2 3 4-1" fill="#facc15" stroke="#facc15" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<ellipse cx="16" cy="21" rx="4.5" ry="5" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="2"/>' +
      '<path d="M11.5 19l-5-2M20.5 19l5-2M12 23l-5 2M20 23l5 2" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>' +
      '</svg>',
    gemini:
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">' +
      '<circle cx="10.5" cy="10" r="3.5" fill="currentColor" fill-opacity="0.4" stroke="currentColor" stroke-width="2"/>' +
      '<circle cx="21.5" cy="10" r="3.5" fill="#38bdf8" fill-opacity="0.4" stroke="#38bdf8" stroke-width="2"/>' +
      '<path d="M5 26v-5a5.5 5.5 0 0111 0v5" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M16 26v-5a5.5 5.5 0 0111 0v5" fill="#38bdf8" fill-opacity="0.22" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>' +
      '</svg>'
  };

  function getIconSvg(iconName, color) {
    return `<span class="hero-svg-wrap" style="color:${color || '#fff'}">${ICONS[iconName] || ICONS.bolt}</span>`;
  }

  // Web Audio SFX
  let soundOn = true;
  let audioCtx = null;
  function playTone(freq, dur, type = 'triangle', gainVal = 0.08, delay = 0) {
    if (!soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime + delay);
      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(audioCtx.currentTime + delay);
      osc.stop(audioCtx.currentTime + delay + dur);
    } catch (e) {}
  }

  function playSfx(kind) {
    if (!soundOn) return;
    if (kind === 'click') playTone(520, 0.06, 'square', 0.04);
    else if (kind === 'dice') {
      playTone(300, 0.05, 'square', 0.06, 0);
      playTone(440, 0.05, 'square', 0.06, 0.06);
      playTone(620, 0.09, 'triangle', 0.08, 0.12);
    } else if (kind === 'win') {
      playTone(523, 0.1, 'triangle', 0.09, 0);
      playTone(659, 0.12, 'triangle', 0.09, 0.09);
      playTone(784, 0.22, 'triangle', 0.1, 0.18);
    } else if (kind === 'damage') {
      playTone(170, 0.15, 'sawtooth', 0.11, 0);
      playTone(110, 0.18, 'square', 0.09, 0.06);
    } else if (kind === 'shield') {
      playTone(880, 0.09, 'sine', 0.08, 0);
      playTone(1174, 0.14, 'sine', 0.07, 0.06);
    } else if (kind === 'erase') {
      playTone(900, 0.25, 'sawtooth', 0.12, 0);
      playTone(220, 0.35, 'sawtooth', 0.12, 0.12);
    } else if (kind === 'rps') {
      playTone(340, 0.08, 'triangle', 0.08, 0);
      playTone(460, 0.1, 'triangle', 0.08, 0.08);
    }
  }

  // Client state
  let ws = null;
  let reconnectTimer = null;
  let roomCode = null;
  let playerId = null;
  let playerToken = null;
  let gameState = null;
  let selectedFormat = '2v2';
  let selectedActionIdx = null;
  let lastEventSeq = 0;
  let clashTimer = null;

  const $ = id => document.getElementById(id);
  const screenHome = $('screen-home');
  const screenWaiting = $('screen-waiting');
  const screenDraft = $('screen-draft');
  const screenBattle = $('screen-battle');
  const topbarMeta = $('topbar-meta');
  const toastEl = $('toast');

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2800);
  }

  function showScreen(name) {
    screenHome.classList.toggle('hidden', name !== 'home');
    screenWaiting.classList.toggle('hidden', name !== 'waiting');
    screenDraft.classList.toggle('hidden', name !== 'draft');
    screenBattle.classList.toggle('hidden', name !== 'battle');
  }

  function connectWs(onOpenCallback) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      if (onOpenCallback) onOpenCallback();
      return;
    }
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${proto}//${location.host}`);

    ws.onopen = () => {
      if (onOpenCallback) {
        onOpenCallback();
      } else if (roomCode && playerToken) {
        ws.send(JSON.stringify({ type: 'join_room', roomCode, token: playerToken }));
      }
    };

    ws.onmessage = evt => {
      const msg = JSON.parse(evt.data);
      if (msg.type === 'error') {
        showToast(msg.message);
        return;
      }
      if (msg.type === 'joined') {
        roomCode = msg.roomCode;
        playerId = msg.playerId;
        playerToken = msg.token;
        try {
          sessionStorage.setItem('bingsha_session', JSON.stringify({ roomCode, playerToken }));
        } catch (e) {}
        return;
      }
      if (msg.type === 'state') {
        roomCode = msg.roomCode;
        playerId = msg.playerId;
        handleStateUpdate(msg.state);
      }
    };

    ws.onclose = () => {
      if (roomCode && playerToken) {
        clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => connectWs(), 1500);
      }
    };
  }

  function sendMsg(obj) {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      connectWs(() => ws.send(JSON.stringify(obj)));
      return;
    }
    ws.send(JSON.stringify(obj));
  }

  function handleStateUpdate(newState) {
    const prevPhase = gameState ? gameState.phase : null;
    const prevActive = gameState?.action?.activePlayerId;
    gameState = newState;

    if (prevPhase !== gameState.phase || prevActive !== gameState.action?.activePlayerId) {
      selectedActionIdx = null;
    }

    if (gameState.lastEvent && gameState.lastEvent.seq > lastEventSeq) {
      lastEventSeq = gameState.lastEvent.seq;
      handleVisualEvent(gameState.lastEvent);
    }

    render();
  }

  function handleVisualEvent(ev) {
    if (ev.kind === 'damage' || ev.kind === 'grenade' || ev.kind === 'explosion') {
      playSfx('damage');
      const arena = document.querySelector('.arena-panel');
      if (arena) {
        arena.classList.remove('shake');
        void arena.offsetWidth;
        arena.classList.add('shake');
      }
    } else if (ev.kind === 'shield_block' || ev.kind === 'golden_shield') {
      playSfx('shield');
    } else if (ev.kind === 'erase') {
      playSfx('erase');
    } else if (ev.kind === 'gameover') {
      playSfx('win');
    } else if (ev.kind === 'rps_win' || ev.kind === 'rps_tie') {
      playSfx('rps');
      showRpsClashBanner(ev);
    } else if (ev.kind === 'dice_win' || ev.kind === 'dice_tie') {
      playSfx('dice');
      showDiceClashBanner(ev);
    }
  }

  function showRpsClashBanner(ev) {
    const me = gameState.players.find(p => p.id === playerId);
    const enemy = gameState.players.find(p => p.id !== playerId);
    if (!me || !enemy || !ev.choices) return;
    const myC = ev.choices[me.id];
    const enC = ev.choices[enemy.id];
    const resultText =
      ev.kind === 'rps_tie'
        ? '平局！重新出拳'
        : ev.winnerId === playerId
        ? '🎉 猜拳获胜！获得行动点'
        : `${enemy.name} 获胜，准备迎战`;

    const overlay = $('clash-overlay');
    overlay.innerHTML = `
      <div class="clash-banner">
        <div class="clash-hands">${RPS_EMOJI[myC]} <span style="font-size:18px;color:#94a3b8">VS</span> ${RPS_EMOJI[enC]}</div>
        <div class="clash-result">${resultText}</div>
      </div>
    `;
    overlay.classList.remove('hidden');
    clearTimeout(clashTimer);
    clashTimer = setTimeout(() => overlay.classList.add('hidden'), 1350);
  }

  function showDiceClashBanner(ev) {
    const me = gameState.players.find(p => p.id === playerId);
    const resultText = ev.isTie
      ? '点数相同 · 平局重掷！'
      : me && ev.winnerTeam === me.team
      ? `🎉 ${TEAM_LABEL[ev.winnerTeam]}胜出！我方全队行动`
      : `${TEAM_LABEL[ev.winnerTeam]}点数更大，准备迎战`;

    const overlay = $('clash-overlay');
    overlay.innerHTML = `
      <div class="clash-banner">
        <div class="clash-hands" style="font-size:26px">
          <span style="color:#38bdf8">蓝队 ${ev.blueTotal}</span>
          <span style="font-size:16px;color:#94a3b8"> VS </span>
          <span style="color:#f43f5e">红队 ${ev.redTotal}</span>
        </div>
        <div class="clash-result">${resultText}</div>
      </div>
    `;
    overlay.classList.remove('hidden');
    clearTimeout(clashTimer);
    clashTimer = setTimeout(() => overlay.classList.add('hidden'), 1500);
  }

  function render() {
    if (!gameState) {
      topbarMeta.textContent = '';
      showScreen('home');
      return;
    }

    topbarMeta.textContent = roomCode ? `${gameState.format.toUpperCase()} · 房间 ${roomCode}` : '';

    if (gameState.phase === 'lobby') {
      showScreen('waiting');
      renderWaitingRoom();
      return;
    }

    if (gameState.phase === 'draft') {
      showScreen('draft');
      renderDraft();
      return;
    }

    showScreen('battle');
    renderBattle();
  }

  function renderWaitingRoom() {
    const is2v2 = gameState.format === '2v2';
    const isHost = gameState.hostId === playerId;
    const count = gameState.players.length;
    const maxP = gameState.maxPlayers;

    $('waiting-label').textContent = is2v2
      ? `2v2 联机房间 · 当前 ${count}/${maxP} 人（可自由换队或补齐AI）`
      : `1v1 联机房间已创建 · 等待对手加入 (${count}/${maxP})`;
    $('waiting-code').textContent = roomCode;
    $('waiting-options').textContent = `${gameState.format.toUpperCase()} · ${
      gameState.includeZodiac ? '全部 16 名角色（含星座加强版）' : '12 名标准兵种'
    }`;

    const rosterEl = $('team-roster');
    const hostCtrlEl = $('waiting-host-controls');

    if (is2v2) {
      rosterEl.classList.remove('hidden');
      const me = gameState.players.find(p => p.id === playerId);
      const bluePlayers = gameState.players.filter(p => p.team === 'blue');
      const redPlayers = gameState.players.filter(p => p.team === 'red');

      const renderTeamCol = (team, list) => {
        const rows = [];
        for (let i = 0; i < 2; i++) {
          const p = list[i];
          if (p) {
            rows.push(`
              <div class="seat-row">
                <span><span class="seat-badge">${p.slot}</span> ${p.name}${p.id === playerId ? ' (你)' : ''}</span>
                <span style="font-size:10px;color:#fbbf24">${p.id === gameState.hostId ? '房主' : p.isAI ? 'AI' : '就绪'}</span>
              </div>`);
          } else {
            rows.push(`<div class="seat-row empty"><span>空位 · 等待好友或 AI</span></div>`);
          }
        }
        const canSwitch = me && me.team !== team && list.length < 2;
        return `
          <div class="team-col team-${team}">
            <div class="team-col-head">
              <span>${TEAM_LABEL[team]} (${list.length}/2)</span>
              ${canSwitch ? `<button class="mini-btn btn-switch-team" data-team="${team}">换到此队</button>` : ''}
            </div>
            ${rows.join('')}
          </div>`;
      };

      rosterEl.innerHTML = renderTeamCol('blue', bluePlayers) + renderTeamCol('red', redPlayers);
      rosterEl.querySelectorAll('.btn-switch-team').forEach(btn => {
        btn.onclick = () => {
          playSfx('click');
          sendMsg({ type: 'switch_team', team: btn.dataset.team });
        };
      });

      hostCtrlEl.classList.remove('hidden');
      if (isHost) {
        if (count >= 4) {
          hostCtrlEl.innerHTML = `<button id="btn-start-2v2" class="btn btn-amber btn-lg">🚀 4人已就位，开始 2v2 选角！</button>`;
          $('btn-start-2v2').onclick = () => {
            playSfx('click');
            sendMsg({ type: 'start_game' });
          };
        } else {
          const emptyCount = 4 - count;
          hostCtrlEl.innerHTML = `<button id="btn-fill-ai" class="btn btn-cyan btn-lg">🤖 一键补齐 ${emptyCount} 名 AI 并立即开战</button>`;
          $('btn-fill-ai').onclick = () => {
            playSfx('click');
            sendMsg({ type: 'fill_ai_and_start' });
          };
        }
      } else {
        hostCtrlEl.innerHTML = `<div class="waiting-tip">已就位，等待房主点击开始或补齐 AI…</div>`;
      }
    } else {
      rosterEl.classList.add('hidden');
      hostCtrlEl.classList.add('hidden');
    }
  }

  function renderHeroCardHtml(hero, opts = {}) {
    const isZodiac = hero.tier === 'zodiac';
    const hpText = hero.twinHp ? `${hero.hp}/${hero.twinHp} 血` : `${hero.hp} 血`;
    const speedText = `速度 ${hero.baseSpeed}`;
    const skillsHtml = hero.skills
      .map(
        s => `
      <div class="skill-item">
        <div class="skill-item-head">
          <span class="skill-type-pill stype-${s.type}">${SKILL_TYPE_LABEL[s.type] || s.type}</span>
          <strong>〔${s.name}〕</strong>
        </div>
        <p>${s.desc}</p>
      </div>`
      )
      .join('');

    return `
      <div class="hero-card ${isZodiac ? 'zodiac' : ''} ${opts.selectable ? 'selectable' : ''} ${opts.picked ? 'picked' : ''}" data-hero-id="${hero.id}">
        <div class="hero-card-top">
          <div class="hero-emblem" style="border-color:${hero.color}">${getIconSvg(hero.icon, hero.color)}</div>
          <div class="hero-meta">
            <div class="hero-name-row">
              <span class="hero-name">${hero.name}</span>
              <span class="tier-tag ${hero.tier}">${isZodiac ? '星座加强' : hero.role}</span>
            </div>
            <div class="hero-stats-line">❤️ ${hpText} · 👟 ${speedText}${hero.startZ ? ` · ✈️ Z=${hero.startZ}` : ''}${hero.startOffset ? ` · 📍 退2格` : ''}</div>
          </div>
        </div>
        <div class="skill-list">${skillsHtml}</div>
        ${
          opts.actionButton
            ? `<button class="btn ${opts.picked ? 'btn-cyan' : 'btn-amber'} btn-pick-hero" data-pick="${hero.id}" ${opts.disabled ? 'disabled' : ''}>${opts.picked ? '✓ 已选定出战' : '选择此角色出战'}</button>`
            : ''
        }
      </div>
    `;
  }

  function renderDraft() {
    const me = gameState.players.find(p => p.id === playerId);
    const pickedCount = gameState.players.filter(p => p.hasPickedHero).length;
    const total = gameState.players.length;
    const statusEl = $('draft-status');
    if (me.heroId) {
      statusEl.textContent = `你已选定【${HERO_MAP[me.heroId].name}】，等待其他玩家选角（${pickedCount}/${total}）…`;
    } else {
      statusEl.textContent = `你属于【${TEAM_LABEL[me.team]} ${me.slot}】，请秘密从 3 张身份牌中选择 1 张（已选 ${pickedCount}/${total}）`;
    }

    $('draft-roster').innerHTML = gameState.players
      .map(
        p =>
          `<span class="draft-pill ${p.hasPickedHero ? 'ready' : ''}">[${p.slot}] ${p.name}${p.id === playerId ? '(你)' : ''} ${p.hasPickedHero ? '✓' : '…'}</span>`
      )
      .join('');

    const grid = $('draft-grid');
    grid.innerHTML = me.draftOptions
      .map(hid =>
        renderHeroCardHtml(HERO_MAP[hid], {
          selectable: !me.heroId,
          picked: me.heroId === hid,
          disabled: !!me.heroId,
          actionButton: true
        })
      )
      .join('');

    grid.querySelectorAll('.btn-pick-hero').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('click');
        sendMsg({ type: 'select_hero', heroId: btn.dataset.pick });
      });
    });
  }

  function renderBattle() {
    const me = gameState.players.find(p => p.id === playerId);
    if (!me) return;

    const bluePlayers = gameState.players.filter(p => p.team === 'blue');
    const redPlayers = gameState.players.filter(p => p.team === 'red');

    renderTeamHudColumn($('hud-blue'), bluePlayers, 'blue');
    renderTeamHudColumn($('hud-red'), redPlayers, 'red');

    $('round-pill').textContent = `第 ${gameState.round} 局`;
    if (gameState.format === '1v1') {
      const enemy = gameState.players.find(p => p.id !== playerId);
      const myB = me.unit?.bodies.find(b => b.alive) || me.unit?.bodies[0];
      const enB = enemy?.unit?.bodies.find(b => b.alive) || enemy?.unit?.bodies[0];
      if (myB && enB) {
        $('dist-pill').textContent = `ΔX ${Math.abs(myB.x - enB.x)} · ΔZ ${Math.abs(myB.z - enB.z)}`;
      }
    } else {
      const bAlive = bluePlayers.filter(p => p.alive).length;
      const rAlive = redPlayers.filter(p => p.alive).length;
      $('dist-pill').textContent = `蓝 ${bAlive} : ${rAlive} 红`;
    }

    renderBattlefield(me);
    renderInstantBar(me);
    renderCommandDeck(me);
    renderBattleLog();
  }

  function renderTeamHudColumn(container, teamPlayers, team) {
    container.innerHTML = '';
    for (const player of teamPlayers) {
      if (!player.unit) continue;
      const card = document.createElement('div');
      renderHudCard(card, player, team);
      container.appendChild(card);
    }
  }

  function renderHudCard(el, player, team) {
    const hero = HERO_MAP[player.heroId];
    const unit = player.unit;
    const isSelf = player.id === playerId;
    const isActive = gameState.phase === 'action' && gameState.action.activePlayerId === player.id;
    const isBlue = team === 'blue';
    el.className = `hud-card ${isBlue ? 'hud-me' : 'hud-enemy'} ${isActive ? 'active-turn' : ''} ${
      !player.alive ? 'dead' : ''
    } ${isSelf ? 'is-self' : ''}`;

    const hpBars = unit.bodies
      .map(b => {
        const pct = Math.max(0, Math.min(100, (b.hp / b.maxHp) * 100));
        return `
          <div class="hp-track">
            <div class="hp-fill ${isBlue ? 'me' : 'enemy'}" style="width:${pct}%"></div>
            <div class="hp-text">${unit.bodies.length > 1 ? b.label + ' ' : ''}${b.hp}/${b.maxHp}</div>
          </div>`;
      })
      .join('');

    const shieldBar =
      unit.shieldHp > 0
        ? `<div class="hp-track"><div class="hp-fill shield" style="width:${Math.min(100, (unit.shieldHp / 8) * 100)}%"></div><div class="hp-text">盾 ${unit.shieldHp}</div></div>`
        : '';

    const chips = [];
    const weaponLabelMap = {
      none: '未拾武器',
      blade: '刀(2)',
      gun: '枪(2)',
      katana: `武士刀(4·余${unit.katanaUses})`,
      shield: '持盾(1)',
      pistol: '手枪(2)',
      medkit: '医疗箱(1)',
      elbow: '肘击(1)',
      mg: unit.mgHeated ? '机枪·已预热(3)' : '机枪·未预热',
      fist: '拳(1)',
      berserker_gun: '死士枪',
      wrench: '工程枪(1)',
      bow: '神弓',
      scorpion_tail: '蝎尾(1)',
      twin_strike: unit.merged ? '聚合(2)' : '双子(1)',
      grenade: '手榴弹'
    };
    if (!player.alive) {
      chips.push(`<span class="chip chip-danger">☠️已阵亡</span>`);
    } else {
      chips.push(`<span class="chip">${weaponLabelMap[unit.weapon] || unit.weapon}</span>`);
      if (unit.bodies.some(b => b.alive && b.isJumping)) chips.push(`<span class="chip chip-warn">🦘滞空跳跃</span>`);
      else if (unit.canFly && unit.bodies.some(b => b.alive && b.z > 0)) chips.push(`<span class="chip chip-good">✈️飞行中</span>`);
      if (unit.winStreak > 1) chips.push(`<span class="chip chip-warn">🔥${unit.winStreak}连胜</span>`);
      if (unit.ammo > 0) chips.push(`<span class="chip chip-warn">🔫上膛${unit.ammo}</span>`);
      if (unit.blockShields > 0) chips.push(`<span class="chip chip-good">🛡️护盾×${unit.blockShields}</span>`);
      if (unit.turrets.length > 0) chips.push(`<span class="chip chip-warn">🔧炮台×${unit.turrets.length}</span>`);
      if (unit.goldenShieldActive) chips.push(`<span class="chip chip-gold">✨金盾生效中</span>`);
      if (unit.goldenShieldsLeft > 0) chips.push(`<span class="chip chip-gold">金盾余${unit.goldenShieldsLeft}</span>`);
      if (unit.poisonedBy) chips.push(`<span class="chip chip-danger">☠️剧毒</span>`);
      if (unit.grievousWoundTurns > 0) chips.push(`<span class="chip chip-danger">🩸重伤(${unit.grievousWoundTurns})</span>`);
      if (unit.timeBombTargetId) chips.push(`<span class="chip chip-warn">💣炸弹待引爆</span>`);
      if (unit.learnedSkills.length > 0) chips.push(`<span class="chip chip-good">📖已学${unit.learnedSkills.length}技</span>`);
    }

    const me = gameState.players.find(p => p.id === playerId);
    const relation = isSelf ? ' (你)' : me && player.team === me.team ? ' (队友)' : '';

    el.innerHTML = `
      <div class="hud-top">
        <div class="hud-icon" style="border:1px solid ${hero.color}">${getIconSvg(hero.icon, hero.color)}</div>
        <div class="hud-names">
          <div class="hud-player-name"><span class="slot-tag ${team}">${player.slot}</span> ${player.name}${relation}</div>
          <div class="hud-hero-name">${hero.name}</div>
        </div>
      </div>
      <div class="hp-bars">${hpBars}${shieldBar}</div>
      <div class="status-chips">${chips.join('')}</div>
    `;

    el.onclick = () => openUnitModal(player);
  }

  function renderBattlefield(me) {
    const bf = $('battlefield');
    const hintEl = $('arena-hint');

    const avail = gameState.action.availableActions || [];
    const selAction = selectedActionIdx !== null ? avail[selectedActionIdx] : null;
    const moveCells = new Map();
    const grenadeCells = new Set();

    if (selAction && selAction.type === 'move' && selAction.targets) {
      hintEl.textContent = '点击绿色高亮格直接移动';
      selAction.targets.forEach(t => moveCells.set(`${t.x},${t.z}`, t));
    } else if (selAction && selAction.type === 'throw_grenade' && selAction.targets) {
      hintEl.textContent = '点击橙色高亮格投掷手榴弹';
      selAction.targets.forEach(t => grenadeCells.add(t.x));
    } else {
      hintEl.textContent = '点击任意头像可查看技能详情';
    }

    let html = '';
    const maxZ = window.BINGSHA_HEROES.BOARD_MAX_Z ?? 1;
    for (let z = maxZ; z >= 0; z--) {
      html += `<div class="bf-row" data-z="${z}"><div class="bf-z-label">Z${z}</div>`;
      for (let x = BOARD_MIN_X; x <= BOARD_MAX_X; x++) {
        const key = `${x},${z}`;
        const isMove = moveCells.has(key);
        const isGrenade = z === 0 && grenadeCells.has(x);
        const cls = [
          'bf-cell',
          x === 0 ? 'origin-x' : '',
          isMove ? 'highlight-move' : '',
          isGrenade ? 'highlight-grenade' : ''
        ]
          .filter(Boolean)
          .join(' ');

        let tokensHtml = '';
        for (const p of gameState.players) {
          if (!p.unit || !p.alive) continue;
          const isBlue = p.team === 'blue';
          const isSelf = p.id === playerId;
          const hero = HERO_MAP[p.heroId];
          const shielded = p.unit.shieldHp > 0 || p.unit.blockShields > 0 || p.unit.goldenShieldActive;
          p.unit.bodies.forEach(b => {
            if (b.alive && b.x === x && b.z === z) {
              const slotBadge =
                gameState.format === '2v2'
                  ? p.unit.bodies.length > 1
                    ? `${p.slot}${b.id}`
                    : p.slot
                  : p.unit.bodies.length > 1
                  ? b.id
                  : '';
              tokensHtml += `
                <div class="unit-token ${isBlue ? 'me' : 'enemy'} ${shielded ? 'shielded' : ''} ${
                isSelf ? 'is-self' : ''
              } ${b.isJumping ? 'jumping' : ''}" title="[${p.slot}] ${p.name} · ${b.label} (${b.hp}/${b.maxHp})">
                  ${slotBadge ? `<span class="token-tag">${slotBadge}</span>` : ''}
                  ${getIconSvg(hero.icon, '#fff')}
                  <span class="token-hp">${b.hp}</span>
                </div>`;
            }
          });
          if (z === 0 && p.unit.turrets.length > 0) {
            const firstB = p.unit.bodies.find(b => b.alive);
            if (firstB && firstB.x === x) {
              tokensHtml += `<span class="turret-dot" title="${p.slot} 自动炮台">🔫${p.unit.turrets.length}</span>`;
            }
          }
        }

        html += `<div class="${cls}" data-x="${x}" data-z="${z}">${tokensHtml}</div>`;
      }
      html += '</div>';
    }

    html += '<div class="bf-x-axis"><div></div>';
    for (let x = BOARD_MIN_X; x <= BOARD_MAX_X; x++) {
      html += `<div class="bf-x-tick ${x === 0 ? 'zero' : ''}">${x}</div>`;
    }
    html += '</div>';

    bf.innerHTML = html;

    bf.querySelectorAll('.highlight-move').forEach(cell => {
      cell.addEventListener('click', () => {
        playSfx('click');
        sendMsg({
          type: 'action',
          payload: {
            type: 'move',
            bodyIndex: selAction.bodyIndex,
            x: Number(cell.dataset.x),
            z: Number(cell.dataset.z)
          }
        });
        selectedActionIdx = null;
      });
    });

    bf.querySelectorAll('.highlight-grenade').forEach(cell => {
      cell.addEventListener('click', () => {
        playSfx('click');
        sendMsg({
          type: 'action',
          payload: { type: 'throw_grenade', x: Number(cell.dataset.x) }
        });
        selectedActionIdx = null;
      });
    });
  }

  function renderInstantBar(me) {
    const bar = $('instant-bar');
    const btns = [];
    const allowedPhase = gameState.phase === 'rps' || gameState.phase === 'dice' || gameState.phase === 'action';

    if (allowedPhase && me.alive && me.unit) {
      if (me.unit.timeBombTargetId) {
        const target = gameState.players.find(p => p.id === me.unit.timeBombTargetId);
        const tLabel = target ? `[${target.slot}]${target.name}` : '目标';
        btns.push(
          `<button class="btn btn-crimson" data-inst="detonate_bomb" style="padding:7px 12px;font-size:12px">💣 引爆定时炸弹 (${tLabel} · 3伤)</button>`
        );
      }
      if (me.unit.goldenShieldsLeft > 0) {
        const aliveAllies = gameState.players.filter(
          p => p.team === me.team && p.alive && p.unit && !p.unit.goldenShieldActive
        );
        for (const ally of aliveAllies) {
          const who = ally.id === me.id ? '自己' : `队友[${ally.slot}]${ally.name}`;
          btns.push(
            `<button class="btn btn-amber" data-inst="activate_golden_shield" data-tid="${ally.id}" style="padding:7px 12px;font-size:12px">✨ 给${who}套金盾 (余${me.unit.goldenShieldsLeft})</button>`
          );
        }
      }
    }

    if (btns.length === 0) {
      bar.classList.add('hidden');
      return;
    }

    bar.classList.remove('hidden');
    bar.innerHTML = `<span class="instant-label">⚡ 随时免费触发：</span>${btns.join('')}`;
    bar.querySelectorAll('button[data-inst]').forEach(btn => {
      btn.onclick = () => {
        playSfx('click');
        sendMsg({
          type: 'instant',
          actionType: btn.dataset.inst,
          targetPlayerId: btn.dataset.tid || undefined
        });
      };
    });
  }

  function renderCommandDeck(me) {
    const deck = $('command-deck');

    // GAMEOVER
    if (gameState.phase === 'gameover') {
      const isDraw = gameState.winnerTeam === 'draw' || gameState.winnerId === 'draw';
      const iWon = !isDraw && (gameState.winnerTeam === me.team || gameState.winnerId === playerId);
      deck.innerHTML = `
        <div class="victory-panel">
          <div class="victory-title">${isDraw ? '⚖️ 旗鼓相当 · 平局' : iWon ? '🏆 战术胜利！' : '💀 遗憾落败'}</div>
          <div class="deck-sub">${gameState.winReason || ''}</div>
          <div class="victory-actions">
            <button id="btn-rematch" class="btn btn-amber">🔄 再来一局（重新三选一）</button>
            <button id="btn-back-home" class="btn btn-outline">返回大厅</button>
          </div>
        </div>
      `;
      $('btn-rematch').onclick = () => {
        playSfx('click');
        sendMsg({ type: 'rematch' });
      };
      $('btn-back-home').onclick = leaveToHome;
      return;
    }

    // BLOCK DUEL (盾兵本人或替队友濒死博弈)
    if (gameState.phase === 'block_duel' && gameState.blockDuel) {
      const duel = gameState.blockDuel;
      const defender = gameState.players.find(p => p.id === duel.defenderId);
      const gambler = gameState.players.find(p => p.id === duel.gamblerId);
      const attacker = gameState.players.find(p => p.id === duel.attackerId);
      const isParticipant = playerId === duel.gamblerId || playerId === duel.attackerId;
      const myChoice = duel.myChoice;

      const titleDesc =
        gambler.id === defender.id
          ? `[${defender.slot}]${defender.name} 与 [${attacker.slot}]${attacker.name} 生死猜拳！赢则变 1 血生还，输则阵亡`
          : `🛡️ [${gambler.slot}]${gambler.name} 替濒死队友 [${defender.slot}]${defender.name} 与 [${attacker.slot}]${attacker.name} 生死猜拳！`;

      deck.innerHTML = `
        <div class="block-duel-box">
          <div class="deck-head">
            <div>
              <div class="deck-title" style="color:#fda4af">⚔️ 濒死〔格挡〕生死猜拳！</div>
              <div class="deck-sub">${titleDesc}</div>
            </div>
          </div>
          ${
            isParticipant
              ? renderRpsButtonsHtml(myChoice)
              : `<div class="deck-sub" style="padding:8px 0;color:#fde68a">⏳ 正在观战生死猜拳对决（${duel.submittedPlayerIds.length}/2 已出拳）…</div>`
          }
        </div>
      `;
      if (isParticipant) bindRpsButtons();
      return;
    }

    // 2v2 DICE ROLL PHASE
    if (gameState.phase === 'dice') {
      const dice = gameState.dice;
      const bluePlayers = gameState.players.filter(p => p.team === 'blue');
      const redPlayers = gameState.players.filter(p => p.team === 'red');

      const calcVisibleTotal = list =>
        list.reduce((sum, p) => sum + (p.alive && dice.rolls[p.id] ? dice.rolls[p.id] : 0), 0);

      const renderDiceCol = (team, list) => {
        const total = calcVisibleTotal(list);
        const rows = list
          .map(p => {
            const val = dice.rolls[p.id];
            const face = !p.alive
              ? '<span class="die-face">☠️ 阵亡</span>'
              : val
              ? `<span class="die-face rolled">${DIE_EMOJI[val] || '🎲'} ${val}点</span>`
              : '<span class="die-face">待掷…</span>';
            return `<div class="dice-player-row"><span>[${p.slot}] ${p.name}${p.id === playerId ? '(你)' : ''}</span>${face}</div>`;
          })
          .join('');
        return `
          <div class="dice-team-box ${team}">
            <div class="dice-team-head">
              <span style="color:${team === 'blue' ? '#38bdf8' : '#fda4af'}">${TEAM_LABEL[team]}</span>
              <span class="dice-total">${total} 点</span>
            </div>
            ${rows}
          </div>`;
      };

      const last = dice.lastReveal;
      const tieTip = last && last.isTie ? `上把 ${last.blueTotal}:${last.redTotal} 平局！请重新掷骰子` : '两队存活成员各掷1枚骰子，总点数更大的一队全员获得行动权';

      let actionButtonHtml = '';
      if (!me.alive) {
        actionButtonHtml = `<div class="deck-sub" style="text-align:center;padding:8px">☠️ 你已阵亡，正在观战队友掷骰…</div>`;
      } else if (dice.myRoll) {
        actionButtonHtml = `<button class="btn btn-outline dice-roll-btn" disabled>已掷出 ${DIE_EMOJI[dice.myRoll] || '🎲'} ${dice.myRoll} 点，等待其他玩家…</button>`;
      } else {
        actionButtonHtml = `<button id="btn-roll-dice" class="btn btn-amber dice-roll-btn">🎲 掷出我的骰子 (1~6点)</button>`;
      }

      deck.innerHTML = `
        <div class="deck-head">
          <div>
            <div class="deck-title">🎲 2v2 团队掷骰 · 争夺行动回合</div>
            <div class="deck-sub">${tieTip}</div>
          </div>
        </div>
        <div class="dice-board">
          ${renderDiceCol('blue', bluePlayers)}
          <div class="dice-vs-badge">VS</div>
          ${renderDiceCol('red', redPlayers)}
        </div>
        ${actionButtonHtml}
      `;

      const rollBtn = $('btn-roll-dice');
      if (rollBtn) {
        rollBtn.onclick = () => {
          playSfx('dice');
          sendMsg({ type: 'roll_dice' });
        };
      }
      return;
    }

    // 1v1 RPS PHASE
    if (gameState.phase === 'rps') {
      const myChoice = gameState.rps.myChoice;
      const enemySubmitted = gameState.rps.submittedPlayerIds.some(id => id !== playerId);
      const last = gameState.rps.lastReveal;
      const lastText =
        last && last.isTie
          ? '上把平局！请重新出拳'
          : enemySubmitted
          ? '对手已锁拳，等你出拳！'
          : '赢家获得 1 次行动点，输家无法行动';

      deck.innerHTML = `
        <div class="deck-head">
          <div>
            <div class="deck-title">✊ 石头剪刀布 · 争夺行动点</div>
            <div class="deck-sub">${myChoice ? `你已出【${RPS_LABEL[myChoice]}】，等待对手…` : lastText}</div>
          </div>
        </div>
        ${renderRpsButtonsHtml(myChoice)}
      `;
      bindRpsButtons();
      return;
    }

    // ACTION PHASE
    if (gameState.phase === 'action') {
      const queue = gameState.action.queue || [];
      const queueHtml =
        gameState.format === '2v2' && queue.length > 0
          ? `<div class="queue-strip"><span>本轮行动顺序：</span>${queue
              .map((pid, i) => {
                const p = gameState.players.find(pl => pl.id === pid);
                return `<span class="queue-chip ${i === 0 ? 'now' : ''}">[${p?.slot}] ${p?.name}${i === 0 ? '·行动中' : ''}</span>`;
              })
              .join('<span>→</span>')}</div>`
          : '';

      if (gameState.action.activePlayerId !== playerId) {
        const actor = gameState.players.find(p => p.id === gameState.action.activePlayerId);
        const isAllyTurn = actor && actor.team === me.team;
        deck.innerHTML = `
          <div class="deck-head">
            <div>
              <div class="deck-title">${isAllyTurn ? '🤝 队友行动回合' : '⏳ 敌方行动回合'}</div>
              <div class="deck-sub">${actor ? `[${actor.slot}] ${actor.name}` : '其他玩家'} 正在选择战术行动…</div>
              ${queueHtml}
            </div>
          </div>
        `;
        return;
      }

      const actions = gameState.action.availableActions || [];
      const cardsHtml = actions
        .map(
          (a, idx) => `
          <button class="action-card cat-${a.category} ${selectedActionIdx === idx ? 'selected' : ''}" data-act-idx="${idx}" ${a.enabled ? '' : 'disabled'}>
            <div class="action-card-title">${a.label}</div>
            <div class="action-card-desc">${a.desc}</div>
          </button>`
        )
        .join('');

      let targetPickerHtml = '';
      if (selectedActionIdx !== null && actions[selectedActionIdx]) {
        const act = actions[selectedActionIdx];
        if (act.targets && act.targets.length > 0) {
          targetPickerHtml = `
            <div class="target-picker">
              <div class="target-picker-title">请选择【${act.label}】的具体目标：</div>
              <div class="target-buttons">
                ${act.targets
                  .map(
                    (t, tIdx) =>
                      `<button class="target-btn" data-tidx="${tIdx}" title="${t.desc || ''}">${t.label}</button>`
                  )
                  .join('')}
              </div>
            </div>
          `;
        }
      }

      const isJumpingNow = me.unit && me.unit.bodies.some(b => b.alive && b.isJumping);
      deck.innerHTML = `
        <div class="deck-head">
          <div>
            <div class="deck-title" style="color:var(--amber)">${isJumpingNow ? '🦘 滞空跳跃回合（可攻击或释放技能）' : '⚡ 你的行动回合（请选择 1 项行动）'}</div>
            <div class="deck-sub">${isJumpingNow ? '拼点获胜！可打对面一次或放一次技能，行动结束后落回地面 Z0' : '请选择 1 项行动执行'}</div>
            ${queueHtml}
          </div>
        </div>
        <div class="action-grid">${cardsHtml}</div>
        ${targetPickerHtml}
      `;

      deck.querySelectorAll('.action-card').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.actIdx);
          const act = actions[idx];
          if (!act || !act.enabled) return;
          playSfx('click');

          if (!act.targets || act.targets.length === 0) {
            sendMsg({ type: 'action', payload: { type: act.type, skillId: act.skillId, bodyIndex: act.bodyIndex } });
            selectedActionIdx = null;
            return;
          }
          // Auto-execute single-target non-move/non-grenade/non-learn/non-c4 actions
          if (
            act.targets.length === 1 &&
            act.type !== 'move' &&
            act.type !== 'throw_grenade' &&
            act.skillId !== 'learn_skill' &&
            act.skillId !== 'c4_pack'
          ) {
            const t = act.targets[0];
            sendMsg({
              type: 'action',
              payload: {
                type: act.type,
                skillId: act.skillId,
                bodyIndex: act.bodyIndex,
                targetType: t.targetType,
                targetPlayerId: t.targetPlayerId,
                targetBodyIndex: t.bodyIndex
              }
            });
            selectedActionIdx = null;
            return;
          }

          selectedActionIdx = selectedActionIdx === idx ? null : idx;
          renderBattle();
        });
      });

      deck.querySelectorAll('.target-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const act = actions[selectedActionIdx];
          const t = act.targets[Number(btn.dataset.tidx)];
          playSfx('click');
          if (act.type === 'move') {
            sendMsg({ type: 'action', payload: { type: 'move', bodyIndex: act.bodyIndex, x: t.x, z: t.z } });
          } else if (act.type === 'attack') {
            sendMsg({
              type: 'action',
              payload: {
                type: 'attack',
                bodyIndex: act.bodyIndex,
                targetType: t.targetType,
                targetPlayerId: t.targetPlayerId,
                targetBodyIndex: t.bodyIndex
              }
            });
          } else if (act.type === 'throw_grenade') {
            sendMsg({ type: 'action', payload: { type: 'throw_grenade', x: t.x } });
          } else if (act.type === 'skill') {
            sendMsg({
              type: 'action',
              payload: {
                type: 'skill',
                skillId: act.skillId,
                dir: t.dir,
                targetPlayerId: t.targetPlayerId,
                targetBodyIndex: t.bodyIndex,
                learnId: t.learnId
              }
            });
          }
          selectedActionIdx = null;
        });
      });
    }
  }

  function renderRpsButtonsHtml(myChoice) {
    return `
      <div class="rps-grid">
        ${['rock', 'scissors', 'paper']
          .map(
            c => `
          <button class="rps-btn ${myChoice === c ? 'selected' : ''}" data-rps="${c}" ${myChoice ? 'disabled' : ''}>
            <span class="rps-emoji">${RPS_EMOJI[c]}</span>
            <span class="rps-label">${RPS_LABEL[c]}</span>
          </button>`
          )
          .join('')}
      </div>
    `;
  }

  function bindRpsButtons() {
    document.querySelectorAll('.rps-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('click');
        sendMsg({ type: 'rps', choice: btn.dataset.rps });
      });
    });
  }

  function renderBattleLog() {
    const logEl = $('battle-log');
    logEl.innerHTML = gameState.logs
      .slice()
      .reverse()
      .map(l => `<div class="log-entry ${l.type}">${l.round ? `[R${l.round}] ` : ''}${l.text}</div>`)
      .join('');
  }

  function openModal(title, bodyHtml) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = bodyHtml;
    $('modal-backdrop').classList.remove('hidden');
  }

  function openCodexModal() {
    const rulesHtml = `
      <div class="codex-rules">
        <strong>《兵杀》核心规则速览（支持 1v1 & 2v2）</strong>
        <ul>
          <li><strong>三选一选角</strong>：每人随机抽取 3 张身份牌，秘密选定 1 张出战。</li>
          <li><strong>行动权争夺</strong>：1v1 采用<strong>石头剪刀布</strong>；2v2 采用<strong>两队掷骰子比大小</strong>（各存活队员掷 1~6 点，总点数更大的一队全员按序行动，平局重掷）。</li>
          <li><strong>2v2 队友联动与友伤</strong>：医疗兵吃药/打针、工程师造盾、金牛座金盾均可给队友使用；盾兵可替濒死队友与击杀者进行〔格挡〕生死猜拳；手雷兵手榴弹/炸药包会误伤范围内队友 1 血；天蝎座阵亡后敌方剧毒伤害提升至每回合 -2；手枪兵 7 层上膛直接抹除除自己外所有人。</li>
          <li><strong>一维X轴 + Z轴两层制空</strong>：X∈[-6, +6]、高度 Z∈{0, 1}。普通角色在 (0,0)，手雷兵/射手座在己方后撤2格（蓝 -2 / 红 +2），天蝎座开局在 (0,1)。</li>
          <li><strong>跳跃 vs 飞行</strong>：地面角色获胜后可选择<strong>跳跃</strong>（跳至 Z1），下局获胜即可在空中打对面一次或放一次技能（随后落地），失败则落回地面；真正具备飞行能力的角色（空袭兵起飞、天蝎座、飞升后的射手座）可持续滞空。</li>
        </ul>
      </div>
      <div class="codex-grid">
        ${HEROES.map(h => renderHeroCardHtml(h)).join('')}
      </div>
    `;
    openModal('兵杀图鉴（16名角色）与规则', rulesHtml);
  }

  function openUnitModal(player) {
    const hero = HERO_MAP[player.heroId];
    const learnMap = window.BINGSHA_HEROES.LEARNABLE_MAP || {};
    const learned = player.unit.learnedSkills || [];
    const extra = learned.length
      ? `<div class="codex-rules"><strong>学者已习得技能：</strong> ${learned
          .map(id => (learnMap[id] ? `〔${learnMap[id].name}〕` : id))
          .join('、')}</div>`
      : '';
    openModal(`[${player.slot}] ${player.name} — ${hero.name}`, renderHeroCardHtml(hero) + extra);
  }

  function leaveToHome() {
    if (ws && ws.readyState === WebSocket.OPEN) {
      sendMsg({ type: 'leave_room' });
    }
    roomCode = null;
    playerId = null;
    playerToken = null;
    gameState = null;
    selectedActionIdx = null;
    try {
      sessionStorage.removeItem('bingsha_session');
    } catch (e) {}
    history.replaceState(null, '', '/');
    render();
  }

  function updateFormatButtons() {
    $('fmt-2v2').classList.toggle('active', selectedFormat === '2v2');
    $('fmt-1v1').classList.toggle('active', selectedFormat === '1v1');
    $('lbl-create-pvp').textContent =
      selectedFormat === '2v2' ? '🛡️ 创建 2v2 联机房间（支持换队/AI补位）' : '⚔️ 创建 1v1 双人联机房间';
    $('lbl-create-ai').textContent =
      selectedFormat === '2v2' ? '🤖 单人 AI 练习（2v2 · 1真人+3AI）' : '🤖 单人 AI 练习（1v1 单挑）';
  }

  $('fmt-2v2').onclick = () => {
    playSfx('click');
    selectedFormat = '2v2';
    updateFormatButtons();
  };
  $('fmt-1v1').onclick = () => {
    playSfx('click');
    selectedFormat = '1v1';
    updateFormatButtons();
  };
  updateFormatButtons();

  const nameInput = $('input-name');
  try {
    nameInput.value = localStorage.getItem('bingsha_name') || '';
  } catch (e) {}
  nameInput.addEventListener('input', () => {
    try {
      localStorage.setItem('bingsha_name', nameInput.value);
    } catch (e) {}
  });

  $('btn-create-pvp').onclick = () => {
    playSfx('click');
    const name = nameInput.value.trim() || '蓝方指挥官';
    const includeZodiac = $('chk-zodiac').checked;
    sendMsg({ type: 'create_room', mode: 'pvp', format: selectedFormat, name, includeZodiac });
  };

  $('btn-create-ai').onclick = () => {
    playSfx('click');
    const name = nameInput.value.trim() || '指挥官';
    const includeZodiac = $('chk-zodiac').checked;
    sendMsg({ type: 'create_room', mode: 'ai', format: selectedFormat, name, includeZodiac });
  };

  $('btn-join-pvp').onclick = () => {
    playSfx('click');
    const code = $('input-room').value.trim().toUpperCase();
    if (code.length < 4) return showToast('请输入 4 位房间号');
    const name = nameInput.value.trim() || '联机玩家';
    sendMsg({ type: 'join_room', roomCode: code, name });
  };

  $('btn-copy-link').onclick = async () => {
    const url = `${location.origin}/?room=${roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('已复制邀请链接，发给好友即可加入！');
    } catch (e) {
      showToast(`邀请链接：${url}`);
    }
  };

  $('btn-copy-code').onclick = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      showToast(`已复制房间号 ${roomCode}`);
    } catch (e) {
      showToast(`房间号：${roomCode}`);
    }
  };

  $('btn-leave-waiting').onclick = leaveToHome;
  $('btn-exit-battle').onclick = leaveToHome;
  $('btn-codex').onclick = () => {
    playSfx('click');
    openCodexModal();
  };
  $('modal-close').onclick = () => $('modal-backdrop').classList.add('hidden');
  $('modal-backdrop').onclick = e => {
    if (e.target === $('modal-backdrop')) $('modal-backdrop').classList.add('hidden');
  };
  $('btn-sound').onclick = () => {
    soundOn = !soundOn;
    $('btn-sound').textContent = soundOn ? '🔊' : '🔇';
    if (soundOn) playSfx('click');
  };

  const params = new URLSearchParams(location.search);
  const inviteRoom = params.get('room');
  if (inviteRoom) {
    $('input-room').value = inviteRoom.toUpperCase();
    showToast(`已填入邀请房间号 ${inviteRoom.toUpperCase()}，点击「加入对战」即可进入！`);
  } else {
    try {
      const saved = JSON.parse(sessionStorage.getItem('bingsha_session') || 'null');
      if (saved && saved.roomCode && saved.playerToken) {
        roomCode = saved.roomCode;
        playerToken = saved.playerToken;
        connectWs();
      }
    } catch (e) {}
  }

  connectWs();
})();
