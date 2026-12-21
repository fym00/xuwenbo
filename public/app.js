(function () {
  const { HEROES, HERO_MAP, BOARD_MIN_X, BOARD_MAX_X } = window.BINGSHA_HEROES;

  const RPS_EMOJI = { rock: '✊', scissors: '✌️', paper: '🖐️' };
  const RPS_LABEL = { rock: '石头', scissors: '剪刀', paper: '布' };
  const SKILL_TYPE_LABEL = {
    locked: '锁定',
    limited: '限定',
    passive: '被动',
    damage: '伤害',
    gamble: '博弈'
  };

  // Rich multi-tone tactical SVG emblems for all 16 heroes (explicit dimensions so SVG never collapses)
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

  // Lightweight Web Audio API Synthesizer for tactile battle SFX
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
    else if (kind === 'win') {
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
  let selectedActionIdx = null;
  let lastEventSeq = 0;
  let clashTimer = null;

  // DOM refs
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
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2600);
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
    gameState = newState;

    if (prevPhase !== gameState.phase || gameState.action?.activePlayerId !== playerId) {
      selectedActionIdx = null;
    }

    // Trigger event SFX & animations once per eventSeq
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
      showClashBanner(ev);
    }
  }

  function showClashBanner(ev) {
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
    clashTimer = setTimeout(() => overlay.classList.add('hidden'), 1300);
  }

  function render() {
    if (!gameState) {
      topbarMeta.textContent = '';
      showScreen('home');
      return;
    }

    topbarMeta.textContent = roomCode ? `房间 ${roomCode}` : '';

    if (gameState.phase === 'lobby') {
      showScreen('waiting');
      $('waiting-code').textContent = roomCode;
      $('waiting-options').textContent = gameState.includeZodiac
        ? '卡池：全部 16 名角色（含星座加强版）'
        : '卡池：12 名标准兵种';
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
    const enemy = gameState.players.find(p => p.id !== playerId);
    const statusEl = $('draft-status');
    if (me.heroId) {
      statusEl.textContent = `你已选定【${HERO_MAP[me.heroId].name}】，正在等待 ${enemy ? enemy.name : '对手'} 完成选角…`;
    } else {
      statusEl.textContent = `从 3 张身份牌中秘密选择 1 张（${enemy?.hasPickedHero ? '对手已选好' : '对手思考中'}）`;
    }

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
    const enemy = gameState.players.find(p => p.id !== playerId);
    if (!me || !enemy || !me.unit || !enemy.unit) return;

    renderHudCard($('hud-me'), me, true);
    renderHudCard($('hud-enemy'), enemy, false);

    $('round-pill').textContent = `第 ${gameState.round} 局`;
    const myB = me.unit.bodies.find(b => b.alive) || me.unit.bodies[0];
    const enB = enemy.unit.bodies.find(b => b.alive) || enemy.unit.bodies[0];
    const dx = Math.abs(myB.x - enB.x);
    const dz = Math.abs(myB.z - enB.z);
    $('dist-pill').textContent = `ΔX ${dx} · ΔZ ${dz}`;

    renderBattlefield(me, enemy);
    renderInstantBar(me);
    renderCommandDeck(me, enemy);
    renderBattleLog();
  }

  function renderHudCard(el, player, isMe) {
    const hero = HERO_MAP[player.heroId];
    const unit = player.unit;
    const isActive = gameState.phase === 'action' && gameState.action.activePlayerId === player.id;
    el.className = `hud-card ${isMe ? 'hud-me' : 'hud-enemy'} ${isActive ? 'active-turn' : ''}`;

    const hpBars = unit.bodies
      .map(b => {
        const pct = Math.max(0, Math.min(100, (b.hp / b.maxHp) * 100));
        return `
          <div class="hp-track">
            <div class="hp-fill ${isMe ? 'me' : 'enemy'}" style="width:${pct}%"></div>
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

    el.innerHTML = `
      <div class="hud-top">
        <div class="hud-icon" style="border:1px solid ${hero.color}">${getIconSvg(hero.icon, hero.color)}</div>
        <div class="hud-names">
          <div class="hud-player-name">${player.name}${isMe ? ' (你)' : ''}</div>
          <div class="hud-hero-name">${hero.name}</div>
        </div>
      </div>
      <div class="hp-bars">${hpBars}${shieldBar}</div>
      <div class="status-chips">${chips.join('')}</div>
    `;

    el.onclick = () => openUnitModal(player);
  }

  function renderBattlefield(me, enemy) {
    const bf = $('battlefield');
    const hintEl = $('arena-hint');

    // Determine clickable cell highlights if player selected a move or grenade action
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
      hintEl.textContent = '点击双方头像可查看技能';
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
        for (const p of [me, enemy]) {
          const isMe = p.id === playerId;
          const hero = HERO_MAP[p.heroId];
          const shielded = p.unit.shieldHp > 0 || p.unit.blockShields > 0 || p.unit.goldenShieldActive;
          p.unit.bodies.forEach((b, idx) => {
            if (b.alive && b.x === x && b.z === z) {
              const tag = p.unit.bodies.length > 1 ? b.id : '';
              tokensHtml += `
                <div class="unit-token ${isMe ? 'me' : 'enemy'} ${shielded ? 'shielded' : ''}" title="${p.name} · ${b.label} (${b.hp}/${b.maxHp})">
                  ${tag ? `<span class="token-tag">${tag}</span>` : ''}
                  ${getIconSvg(hero.icon, '#fff')}
                  <span class="token-hp">${b.hp}</span>
                </div>`;
            }
          });
          // Turret indicator on ground at first alive body
          if (z === 0 && p.unit.turrets.length > 0) {
            const firstB = p.unit.bodies.find(b => b.alive);
            if (firstB && firstB.x === x) {
              tokensHtml += `<span class="turret-dot" title="自动炮台">🔫${p.unit.turrets.length}</span>`;
            }
          }
        }

        html += `<div class="${cls}" data-x="${x}" data-z="${z}">${tokensHtml}</div>`;
      }
      html += '</div>';
    }

    // X-axis labels
    html += '<div class="bf-x-axis"><div></div>';
    for (let x = BOARD_MIN_X; x <= BOARD_MAX_X; x++) {
      html += `<div class="bf-x-tick ${x === 0 ? 'zero' : ''}">${x}</div>`;
    }
    html += '</div>';

    bf.innerHTML = html;

    // Direct grid clicks for move & grenade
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
    if (gameState.phase === 'rps' || gameState.phase === 'action') {
      if (me.unit.timeBombTargetId) {
        btns.push(`<button class="btn btn-crimson" id="btn-inst-bomb" style="padding:7px 12px;font-size:12px">💣 立即引爆定时炸弹 (3伤)</button>`);
      }
      if (me.unit.goldenShieldsLeft > 0 && !me.unit.goldenShieldActive) {
        btns.push(`<button class="btn btn-amber" id="btn-inst-gshield" style="padding:7px 12px;font-size:12px">✨ 随时激活金盾 (余${me.unit.goldenShieldsLeft})</button>`);
      }
    }

    if (btns.length === 0) {
      bar.classList.add('hidden');
      return;
    }

    bar.classList.remove('hidden');
    bar.innerHTML = `<span class="instant-label">⚡ 随时免费触发：</span>${btns.join('')}`;
    const b1 = $('btn-inst-bomb');
    if (b1) b1.onclick = () => { playSfx('click'); sendMsg({ type: 'instant', actionType: 'detonate_bomb' }); };
    const b2 = $('btn-inst-gshield');
    if (b2) b2.onclick = () => { playSfx('click'); sendMsg({ type: 'instant', actionType: 'activate_golden_shield' }); };
  }

  function renderCommandDeck(me, enemy) {
    const deck = $('command-deck');

    // GAMEOVER
    if (gameState.phase === 'gameover') {
      const iWon = gameState.winnerId === playerId;
      const isDraw = gameState.winnerId === 'draw';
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
      $('btn-rematch').onclick = () => { playSfx('click'); sendMsg({ type: 'rematch' }); };
      $('btn-back-home').onclick = leaveToHome;
      return;
    }

    // BLOCK DUEL (盾兵濒死博弈)
    if (gameState.phase === 'block_duel' && gameState.blockDuel) {
      const duel = gameState.blockDuel;
      const defender = gameState.players.find(p => p.id === duel.defenderId);
      const myChoice = duel.myChoice;
      const enemySubmitted = duel.submittedPlayerIds.some(id => id !== playerId);
      deck.innerHTML = `
        <div class="block-duel-box">
          <div class="deck-head">
            <div>
              <div class="deck-title" style="color:#fda4af">⚔️ 濒死〔格挡〕生死猜拳！</div>
              <div class="deck-sub">${defender.name} 赢则变 1 血生还，输则直接阵亡（${enemySubmitted ? '对手已出拳' : '等待对手出拳'}）</div>
            </div>
          </div>
          ${renderRpsButtonsHtml(myChoice)}
        </div>
      `;
      bindRpsButtons();
      return;
    }

    // RPS PHASE
    if (gameState.phase === 'rps') {
      const myChoice = gameState.rps.myChoice;
      const enemySubmitted = gameState.rps.submittedPlayerIds.some(id => id !== playerId);
      const last = gameState.rps.lastReveal;
      const lastText = last && last.isTie ? '上把平局！请重新出拳' : enemySubmitted ? '对手已锁拳，等你出拳！' : '赢家获得 1 次行动点，输家无法行动';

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
      if (gameState.action.activePlayerId !== playerId) {
        deck.innerHTML = `
          <div class="deck-head">
            <div>
              <div class="deck-title">⏳ 对手行动回合</div>
              <div class="deck-sub">${enemy.name} 赢得了本局猜拳，正在选择战术行动…</div>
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

      const isJumpingNow = me.unit.bodies.some(b => b.alive && b.isJumping);
      deck.innerHTML = `
        <div class="deck-head">
          <div>
            <div class="deck-title" style="color:var(--amber)">${isJumpingNow ? '🦘 滞空跳跃回合（可攻击或释放技能）' : '⚡ 你的行动回合（请选择 1 项行动）'}</div>
            <div class="deck-sub">${isJumpingNow ? '猜拳获胜！可打对面一次或放一次技能，行动结束后落回地面 Z0' : '执行后进入下一局猜拳'}</div>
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

          // Execute directly if no targets needed or only 1 obvious target for non-move/non-grenade/non-learn
          if (!act.targets || act.targets.length === 0) {
            sendMsg({ type: 'action', payload: { type: act.type, skillId: act.skillId, bodyIndex: act.bodyIndex } });
            selectedActionIdx = null;
            return;
          }
          if (act.targets.length === 1 && act.type === 'attack') {
            const t = act.targets[0];
            sendMsg({
              type: 'action',
              payload: {
                type: 'attack',
                bodyIndex: act.bodyIndex,
                targetType: t.targetType,
                targetBodyIndex: t.bodyIndex
              }
            });
            selectedActionIdx = null;
            return;
          }
          if (act.targets.length === 1 && act.skillId === 'pistol_fire') {
            sendMsg({
              type: 'action',
              payload: {
                type: 'skill',
                skillId: 'pistol_fire',
                targetBodyIndex: act.targets[0].bodyIndex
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
              payload: { type: 'attack', bodyIndex: act.bodyIndex, targetType: t.targetType, targetBodyIndex: t.bodyIndex }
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
        <strong>《兵杀》核心规则速览</strong>
        <ul>
          <li><strong>三选一选角</strong>：每人随机抽取3张身份牌，秘密选定1张出战。</li>
          <li><strong>石头剪刀布抢行动点</strong>：每局双方同时出拳，赢家获1次行动，输家无法行动，平局重猜（不中断连胜）。</li>
          <li><strong>一维X轴 + Z轴两层制空</strong>：战场范围 X∈[-6, +6]、高度仅两层 Z∈{0, 1}（Z0 地面 / Z1 空中）。普通角色从 (0,0) 出发，手雷兵/射手座后撤2格（-2/+2），天蝎座开局直接在 (0,1)。</li>
          <li><strong>跳跃 vs 飞行</strong>：地面角色获胜后可选择<strong>跳跃</strong>（跳至 Z1 滞空），下局猜拳<strong>获胜</strong>即可在空中攻击对面一次或放一次技能（随后落回地面），<strong>失败</strong>则直接落回地面；真正具备飞行能力的角色（空袭兵起飞、天蝎座、飞升后的射手座）可持续滞空，猜拳失败不会坠落。</li>
          <li><strong>攻距与高度</strong>：常规近战（刀/拳/医疗箱/武士刀/双子）需 ΔX≤1 且同高度（ΔZ=0）；空袭兵肘击为距离1（ΔX+ΔZ≤1）；天蝎座蝎尾可跨1格高度向下蛰刺（ΔX≤1, ΔZ≤1）；枪械远程（ΔX≤5）与神弓/手枪（全图）无视高度。</li>
          <li><strong>基础伤害与高优先级</strong>：拾枪/拾刀基础伤害为2；工程师炮台每局猜拳后高优自动攻击；手枪兵5层/7层上膛「抹除」为最高优先级，无视一切护盾、金甲与格挡。</li>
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
      ? `<div class="codex-rules"><strong>学者已习得技能：</strong> ${learned.map(id => (learnMap[id] ? `〔${learnMap[id].name}〕` : id)).join('、')}</div>`
      : '';
    openModal(`${player.name} — ${hero.name}`, renderHeroCardHtml(hero) + extra);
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

  // Event bindings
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
    sendMsg({ type: 'create_room', mode: 'pvp', name, includeZodiac });
  };

  $('btn-create-ai').onclick = () => {
    playSfx('click');
    const name = nameInput.value.trim() || '指挥官';
    const includeZodiac = $('chk-zodiac').checked;
    sendMsg({ type: 'create_room', mode: 'ai', name, includeZodiac });
  };

  $('btn-join-pvp').onclick = () => {
    playSfx('click');
    const code = $('input-room').value.trim().toUpperCase();
    if (code.length < 4) return showToast('请输入 4 位房间号');
    const name = nameInput.value.trim() || '红方指挥官';
    sendMsg({ type: 'join_room', roomCode: code, name });
  };

  $('btn-copy-link').onclick = async () => {
    const url = `${location.origin}/?room=${roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('已复制邀请链接，发给好友即可开战！');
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
  $('btn-codex').onclick = () => { playSfx('click'); openCodexModal(); };
  $('modal-close').onclick = () => $('modal-backdrop').classList.add('hidden');
  $('modal-backdrop').onclick = e => {
    if (e.target === $('modal-backdrop')) $('modal-backdrop').classList.add('hidden');
  };
  $('btn-sound').onclick = () => {
    soundOn = !soundOn;
    $('btn-sound').textContent = soundOn ? '🔊' : '🔇';
    if (soundOn) playSfx('click');
  };

  // Auto-fill invite room link or restore session
  const params = new URLSearchParams(location.search);
  const inviteRoom = params.get('room');
  if (inviteRoom) {
    $('input-room').value = inviteRoom.toUpperCase();
    showToast(`已填入邀请房间号 ${inviteRoom.toUpperCase()}，点击「加入对战」即可开始！`);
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
