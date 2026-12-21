const {
  BOARD_MIN_X,
  BOARD_MAX_X,
  BOARD_MAX_Z,
  HEROES,
  HERO_MAP,
  LEARNABLE_SKILLS,
  LEARNABLE_MAP
} = require('./heroes');

const RPS_CHOICES = ['rock', 'scissors', 'paper'];
const RPS_LABELS = { rock: '石头', scissors: '剪刀', paper: '布' };

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function roundHalf(val) {
  return Math.round(val * 2) / 2;
}

function rpsCompare(a, b) {
  if (a === b) return 0;
  if (
    (a === 'rock' && b === 'scissors') ||
    (a === 'scissors' && b === 'paper') ||
    (a === 'paper' && b === 'rock')
  ) {
    return 1;
  }
  return -1;
}

function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function createInitialGameState(options = {}) {
  const includeZodiac = options.includeZodiac !== false;
  const mode = options.mode || 'pvp';
  return {
    phase: 'lobby', // lobby | draft | rps | action | block_duel | gameover
    mode,
    includeZodiac,
    round: 0,
    players: [], // { id, name, team, isAI, draftOptions, heroId, unit, ready }
    rps: {
      choices: {}, // playerId -> 'rock'|'scissors'|'paper'
      lastReveal: null // { round, choices, winnerId, isTie }
    },
    action: {
      activePlayerId: null,
      remainingActions: 0
    },
    blockDuel: null, // { defenderId, attackerId, bodyIndex, choices: {}, lastReveal }
    winnerId: null,
    winReason: null,
    logs: [],
    lastEvent: null, // for UI animations
    eventSeq: 0
  };
}

function addLog(state, text, type = 'info') {
  state.eventSeq += 1;
  state.logs.push({
    seq: state.eventSeq,
    round: state.round,
    type,
    text
  });
  if (state.logs.length > 80) {
    state.logs.shift();
  }
}

function setLastEvent(state, kind, payload = {}) {
  state.eventSeq += 1;
  state.lastEvent = {
    seq: state.eventSeq,
    kind,
    ...payload
  };
}

function startDraft(state) {
  const pool = HEROES.filter(h => state.includeZodiac || h.tier === 'standard');
  const shuffled = shuffle(pool);
  state.phase = 'draft';
  state.round = 0;
  state.winnerId = null;
  state.winReason = null;
  state.rps = { choices: {}, lastReveal: null };
  state.action = { activePlayerId: null, remainingActions: 0 };
  state.blockDuel = null;
  state.logs = [];

  state.players.forEach((p, idx) => {
    p.draftOptions = shuffled.slice(idx * 3, idx * 3 + 3).map(h => h.id);
    p.heroId = null;
    p.unit = null;
  });

  addLog(state, '战斗准备！双方各抽取3张身份牌，请秘密选择1张出战。', 'system');
  return state;
}

function createUnitForHero(heroId, playerIndex) {
  const hero = HERO_MAP[heroId];
  if (!hero) throw new Error('Unknown hero: ' + heroId);

  // P1 faces right (+1), negative side is own backline; P2 faces left (-1), positive side is own backline
  const facing = playerIndex === 0 ? 1 : -1;
  const startX = hero.startOffset ? hero.startOffset * facing : 0;
  const startZ = clamp(hero.startZ || 0, 0, BOARD_MAX_Z);

  // Initial weapon before step1
  let weapon = 'none';
  if (!hero.step1Skill) {
    if (heroId === 'combo' || heroId === 'taurus') weapon = 'fist';
    else if (heroId === 'engineer') weapon = 'wrench';
    else if (heroId === 'gemini') weapon = 'twin_strike';
  }

  const bodies =
    heroId === 'gemini'
      ? [
          { id: 'A', label: '双子A', hp: 3, maxHp: 3, x: startX, z: 0, isJumping: false, alive: true },
          { id: 'B', label: '双子B', hp: 3, maxHp: 3, x: startX, z: 0, isJumping: false, alive: true }
        ]
      : [
          { id: 'main', label: hero.name, hp: hero.hp, maxHp: hero.hp, x: startX, z: startZ, isJumping: false, alive: true }
        ];

  return {
    heroId,
    facing,
    bodies,
    merged: false,
    step1Done: !hero.step1Skill,
    weapon, // none | blade | gun | katana | shield | pistol | medkit | elbow | mg | fist | berserker_gun | wrench | bow | scorpion_tail | twin_strike | grenade
    katanaUses: 0,
    shieldHp: 0, // 盾兵 8血/4血护盾
    raiseShieldUsed: false,
    holdShieldUnlocked: false,
    holdShieldUsed: false,
    c4Used: false,
    ammo: 0, // 手枪兵上膛次数
    injectionUsed: false,
    mgHeated: false,
    winStreak: 0,
    blockShields: heroId === 'engineer' ? 1 : 0, // 工程师抵伤护盾(0-2)
    turrets: heroId === 'engineer' ? [{ id: 't1', hp: 1 }] : [],
    turretSeq: heroId === 'engineer' ? 1 : 0,
    timeBombUsed: false,
    timeBombTargetId: null, // placed on opponent playerId
    goldenShieldsLeft: heroId === 'taurus' ? 6 : 0,
    goldenShieldActive: false,
    canFly: heroId === 'scorpio',
    maxZ: BOARD_MAX_Z,
    ascended: false, // 射手座飞升
    poisonedBy: null, // playerId of scorpio/learner who poisoned this unit
    grievousWoundTurns: 0,
    learnedSkills: [], // Scholar learned skill ids
    speedBonus: 0,
    erased: false
  };
}

function selectHero(state, playerId, heroId) {
  if (state.phase !== 'draft') return { error: '当前不在选角阶段' };
  const player = state.players.find(p => p.id === playerId);
  if (!player) return { error: '玩家不存在' };
  if (!player.draftOptions.includes(heroId)) return { error: '未抽中该角色' };
  if (player.heroId) return { error: '已经选择过角色' };

  player.heroId = heroId;
  const idx = state.players.indexOf(player);
  player.unit = createUnitForHero(heroId, idx);

  // Check if all players picked
  if (state.players.every(p => p.heroId)) {
    state.phase = 'rps';
    state.round = 1;
    const summary = state.players
      .map(p => `${p.name} 亮出【${HERO_MAP[p.heroId].name}】(${formatCoord(p.unit.bodies[0])})`)
      .join(' VS ');
    addLog(state, `身份揭晓！${summary}`, 'system');
    // Check Sagittarius ascend trigger on match start
    checkSagittariusAscend(state);
    setLastEvent(state, 'match_start', {});
  }
  return { ok: true };
}

function formatCoord(body) {
  return `(${body.x}, z=${body.z})`;
}

function getOpponent(state, playerId) {
  return state.players.find(p => p.id !== playerId);
}

function hasSkill(unit, skillId) {
  const hero = HERO_MAP[unit.heroId];
  if (hero.skills.some(s => s.id === skillId)) return true;
  return unit.learnedSkills.includes(skillId);
}

function getUnitSpeed(unit) {
  const hero = HERO_MAP[unit.heroId];
  let spd = hero.baseSpeed + (unit.speedBonus || 0);
  if (unit.heroId === 'gemini' && unit.merged) {
    spd = Math.max(1, spd - 1);
  }
  if (unit.learnedSkills.includes('speed_passive') && hero.id !== 'swift') {
    spd += 1;
  }
  return spd;
}

function getAliveBodies(unit) {
  return unit.bodies
    .map((b, index) => ({ body: b, index }))
    .filter(item => item.body.alive);
}

function isPlayerAlive(player) {
  if (!player.unit || player.unit.erased) return false;
  return player.unit.bodies.some(b => b.alive);
}

function checkSagittariusAscend(state) {
  for (const p of state.players) {
    if (!isPlayerAlive(p)) continue;
    if (p.unit.heroId !== 'sagittarius' || p.unit.ascended) continue;
    const myBody = p.unit.bodies[0];
    const opp = getOpponent(state, p.id);
    if (!opp || !isPlayerAlive(opp)) continue;
    const closeEnemy = opp.unit.bodies.some(eb => eb.alive && Math.abs(eb.x - myBody.x) <= 1);
    if (closeEnemy) {
      p.unit.ascended = true;
      p.unit.canFly = true;
      p.unit.maxZ = BOARD_MAX_Z;
      myBody.z = BOARD_MAX_Z;
      myBody.isJumping = false;
      addLog(state, `${p.name}【射手座】触发〔飞升〕！瞬间升空并持续飞行于 (${myBody.x}, z=${BOARD_MAX_Z})！`, 'skill');
      setLastEvent(state, 'ascend', { playerId: p.id });
    }
  }
}

function computeAttackDamage(attackerPlayer, attackerBody, targetBody, weaponOverride) {
  const unit = attackerPlayer.unit;
  const weapon = weaponOverride || unit.weapon;
  let dmg = 1;

  switch (weapon) {
    case 'blade':
    case 'gun':
    case 'pistol':
      dmg = 2;
      break;
    case 'katana':
      dmg = 4;
      break;
    case 'shield':
      dmg = 1;
      break;
    case 'medkit':
    case 'elbow':
    case 'fist':
    case 'berserker_gun':
    case 'wrench':
    case 'scorpion_tail':
      dmg = 1;
      break;
    case 'twin_strike':
      dmg = unit.merged ? 2 : 1;
      break;
    case 'mg':
      dmg = unit.mgHeated ? 3 : 0;
      break;
    case 'bow': {
      const dx = Math.abs(attackerBody.x - targetBody.x);
      const dz = Math.abs(attackerBody.z - targetBody.z);
      dmg = 1 + (unit.ascended || attackerBody.z > 0 ? dx + dz : dx);
      break;
    }
    default:
      dmg = 1;
  }

  // Learned spin_up bonus for Scholar
  if (unit.heroId === 'scholar' && unit.mgHeated && weapon === 'gun') {
    dmg = Math.max(dmg, 3);
  }

  // Learned divine_shot bonus for Scholar
  if (unit.heroId === 'scholar' && unit.learnedSkills.includes('divine_shot') && weapon === 'gun') {
    const dx = Math.abs(attackerBody.x - targetBody.x);
    const dz = Math.abs(attackerBody.z - targetBody.z);
    dmg += attackerBody.z > 0 ? dx + dz : dx;
  }

  // Combo streak passive (连击兵 or learned)
  if (hasSkill(unit, 'combo_streak') && unit.winStreak > 1) {
    dmg += unit.winStreak - 1;
  }

  // Berserker blood trail passive (敢死队 or learned)
  if (hasSkill(unit, 'blood_trail')) {
    const lost = Math.max(0, attackerBody.maxHp - attackerBody.hp);
    dmg += Math.floor(lost / 2);
  }

  return dmg;
}

function isWeaponRanged(weapon) {
  return ['gun', 'pistol', 'mg', 'berserker_gun', 'bow', 'wrench'].includes(weapon);
}

function canHitTarget(attackerUnit, attackerBody, targetBody) {
  const weapon = attackerUnit.weapon;
  if (weapon === 'none' || weapon === 'grenade') return false;
  if (weapon === 'mg' && !attackerUnit.mgHeated) return false;

  const dx = Math.abs(attackerBody.x - targetBody.x);
  const dz = Math.abs(attackerBody.z - targetBody.z);

  if (weapon === 'bow' || weapon === 'pistol') {
    return true; // Full board, ignores Z
  }
  if (weapon === 'gun' || weapon === 'mg' || weapon === 'berserker_gun') {
    return dx <= 5; // Ranged 5 tiles, ignores Z
  }
  if (weapon === 'wrench') {
    return dx <= 3 && dz <= 1; // Engineer sidearm/wrench hits up to 3 tiles across Z0-Z1
  }
  if (weapon === 'scorpion_tail') {
    return dx <= 1 && dz <= 1; // Tail sting from Z1 down to Z0 (or same height)
  }
  if (weapon === 'elbow') {
    return dx + dz <= 1; // Airstrike elbow distance 1 (hits directly below or horizontally adjacent)
  }
  // Jumping melee attack can strike both aerial Z1 and ground Z0 targets within dx <= 1!
  if (attackerBody.isJumping) {
    return dx <= 1 && dz <= 1;
  }
  // Grounded/regular melee (blade, katana, fist, medkit, shield, twin_strike) requires same height Z
  return dx <= 1 && dz === 0;
}

function applyDamage(state, attackerId, defenderId, bodyIndex, rawDamage, options = {}) {
  const defender = state.players.find(p => p.id === defenderId);
  const attacker = attackerId ? state.players.find(p => p.id === attackerId) : null;
  if (!defender || !isPlayerAlive(defender)) return { killed: false };

  const unit = defender.unit;
  const body = unit.bodies[bodyIndex];
  if (!body || !body.alive) return { killed: false };

  const {
    source = '攻击',
    isOneShot3 = false,
    isErase = false,
    ignoreArmor = false,
    canTriggerOnHit = false
  } = options;

  // Highest priority: Erase (手枪兵 5/7 charges)
  if (isErase) {
    body.hp = 0;
    body.alive = false;
    addLog(state, `⚡【最高优先级】${defender.name} 的 ${body.label} 被「${source}」直接抹除！`, 'kill');
    setLastEvent(state, 'erase', { attackerId, defenderId, bodyIndex });
    checkWinCondition(state);
    return { killed: true, erased: true };
  }

  // Golden shield (金牛座)
  if (unit.goldenShieldActive) {
    unit.goldenShieldActive = false;
    addLog(state, `🛡️ ${defender.name} 的〔金盾〕完全抵挡了来自「${source}」的伤害！`, 'shield');
    setLastEvent(state, 'shield_block', { defenderId, shieldType: 'golden' });
    return { blocked: true };
  }

  // Engineer block shield
  if (unit.blockShields > 0) {
    unit.blockShields -= 1;
    addLog(state, `🛡️ ${defender.name} 的护盾抵挡了「${source}」（剩余护盾：${unit.blockShields}）`, 'shield');
    setLastEvent(state, 'shield_block', { defenderId, shieldType: 'engineer' });
    return { blocked: true };
  }

  // Shield soldier HP shield (8 HP or 4 HP)
  if (unit.shieldHp > 0) {
    if (isOneShot3) {
      unit.shieldHp = 0;
      handleShieldSoldierBreak(state, defender);
      addLog(state, `💥 ${attacker ? attacker.name : ''} 的〔一枪〕直接击碎了 ${defender.name} 的盾牌！`, 'shield');
      setLastEvent(state, 'shield_break', { defenderId });
      return { blocked: true };
    }
    let shieldDmg = rawDamage;
    if (!ignoreArmor && hasSkill(unit, 'golden_armor')) {
      shieldDmg = roundHalf(shieldDmg / 2);
    }
    const absorbed = Math.min(unit.shieldHp, shieldDmg);
    unit.shieldHp = roundHalf(unit.shieldHp - absorbed);
    const overflow = roundHalf(shieldDmg - absorbed);
    addLog(
      state,
      `🛡️ ${defender.name} 的盾牌吸收了 ${absorbed} 点伤害（盾剩余 ${unit.shieldHp} 血）。`,
      'shield'
    );
    if (unit.shieldHp <= 0) {
      handleShieldSoldierBreak(state, defender);
    }
    if (overflow <= 0) {
      applyOnHitEffects(state, attacker, defender, canTriggerOnHit);
      return { blocked: true };
    }
    rawDamage = overflow;
  }

  // OneShot3 without shield -> lethal
  let finalDmg = isOneShot3 ? body.hp + 99 : rawDamage;

  // Taurus Golden Armor (all damage / 2, keeping 0.5 precision)
  if (!ignoreArmor && !isOneShot3 && hasSkill(unit, 'golden_armor')) {
    finalDmg = roundHalf(finalDmg / 2);
  }

  body.hp = roundHalf(body.hp - finalDmg);
  addLog(
    state,
    `💥 ${defender.name}（${body.label}）受到「${source}」${isOneShot3 ? '致命' : finalDmg + '点'}伤害！（剩余 ${Math.max(0, body.hp)}/${body.maxHp} 血）`,
    'damage'
  );
  setLastEvent(state, 'damage', { attackerId, defenderId, bodyIndex, amount: isOneShot3 ? 99 : finalDmg });

  applyOnHitEffects(state, attacker, defender, canTriggerOnHit);

  // Check lethal
  if (body.hp <= 0) {
    // Gemini converge check
    if (unit.heroId === 'gemini' && !unit.merged) {
      const otherIndex = bodyIndex === 0 ? 1 : 0;
      const otherBody = unit.bodies[otherIndex];
      if (otherBody && otherBody.alive && otherBody.hp > 0) {
        const mergedHp = roundHalf(otherBody.hp + 2);
        unit.merged = true;
        unit.bodies = [
          {
            id: 'merged',
            label: '双子聚合体',
            hp: mergedHp,
            maxHp: Math.max(mergedHp, 5),
            x: otherBody.x,
            z: otherBody.z,
            isJumping: !!otherBody.isJumping,
            alive: true
          }
        ];
        addLog(
          state,
          `✨ ${defender.name}【双子座】触发〔聚合〕！双体融合为「双子聚合体」，血量变为 ${mergedHp}，伤害变为2，速度-1！`,
          'skill'
        );
        setLastEvent(state, 'converge', { defenderId });
        return { killed: false, converged: true };
      }
    }

    // Shield soldier block_duel gamble check (only if killer exists & not self-damage)
    if (hasSkill(unit, 'block_duel') && attacker && attacker.id !== defender.id) {
      body.hp = 0;
      state.phase = 'block_duel';
      state.blockDuel = {
        defenderId: defender.id,
        attackerId: attacker.id,
        bodyIndex,
        choices: {},
        lastReveal: null,
        resumePhase: state.action.remainingActions > 0 ? 'action' : 'rps'
      };
      addLog(
        state,
        `⚔️ ${defender.name} 进入濒死！触发博弈技〔格挡〕——与 ${attacker.name} 进行生死石头剪刀布！`,
        'gamble'
      );
      setLastEvent(state, 'block_duel_start', { defenderId: defender.id, attackerId: attacker.id });
      return { pendingBlockDuel: true };
    }

    body.hp = 0;
    body.alive = false;
    addLog(state, `☠️ ${defender.name}（${body.label}）阵亡！`, 'kill');
    checkWinCondition(state);
    return { killed: true };
  }

  return { killed: false };
}

function handleShieldSoldierBreak(state, player) {
  const unit = player.unit;
  unit.shieldHp = 0;
  unit.weapon = 'gun';
  if (unit.raiseShieldUsed && !unit.holdShieldUsed && !unit.holdShieldUnlocked) {
    unit.holdShieldUnlocked = true;
    addLog(state, `🔄 ${player.name} 的盾牌被击碎！自动换回【枪】并解锁限定技〔举盾〕！`, 'skill');
  } else {
    addLog(state, `🔄 ${player.name} 的盾牌被击碎！自动换回【枪】！`, 'skill');
  }
}

function applyOnHitEffects(state, attacker, defender, canTriggerOnHit) {
  if (!canTriggerOnHit || !attacker || attacker.id === defender.id) return;
  if (hasSkill(attacker.unit, 'grievous_wound')) {
    defender.unit.grievousWoundTurns = 2;
    addLog(state, `🩸 ${defender.name} 陷入〔重伤〕（2回合内回血-1）！`, 'debuff');
  }
  if (hasSkill(attacker.unit, 'venom')) {
    if (!defender.unit.poisonedBy) {
      defender.unit.poisonedBy = attacker.id;
      addLog(state, `☠️ ${defender.name} 中了〔剧毒〕（每回合结束血量-1）！`, 'debuff');
    }
  }
}

function checkWinCondition(state) {
  if (state.phase === 'gameover') return true;
  const alive = state.players.filter(p => isPlayerAlive(p));
  if (alive.length === 1) {
    state.phase = 'gameover';
    state.winnerId = alive[0].id;
    state.winReason = `${alive[0].name}（${HERO_MAP[alive[0].heroId].name}）击败了对手，赢得胜利！`;
    addLog(state, `🏆 ${state.winReason}`, 'victory');
    setLastEvent(state, 'gameover', { winnerId: alive[0].id });
    return true;
  }
  if (alive.length === 0) {
    state.phase = 'gameover';
    state.winnerId = 'draw';
    state.winReason = '双方同归于尽，本局平局！';
    addLog(state, `⚖️ ${state.winReason}`, 'victory');
    setLastEvent(state, 'gameover', { winnerId: 'draw' });
    return true;
  }
  return false;
}

// Instant actions (free, can be triggered during rps or action phase)
function executeInstantAction(state, playerId, actionType) {
  if (state.phase !== 'rps' && state.phase !== 'action') {
    return { error: '当前阶段无法触发即时技能' };
  }
  const player = state.players.find(p => p.id === playerId);
  if (!player || !isPlayerAlive(player)) return { error: '无法操作' };
  const unit = player.unit;

  if (actionType === 'detonate_bomb') {
    if (!unit.timeBombTargetId) return { error: '尚未安放定时炸弹' };
    const target = state.players.find(p => p.id === unit.timeBombTargetId);
    unit.timeBombTargetId = null;
    if (!target || !isPlayerAlive(target)) return { error: '目标已阵亡' };
    addLog(state, `💣 ${player.name} 随时引爆了〔定时炸弹〕！`, 'skill');
    const aliveBodies = getAliveBodies(target.unit);
    if (aliveBodies.length > 0) {
      applyDamage(state, player.id, target.id, aliveBodies[0].index, 3, {
        source: '定时炸弹'
      });
    }
    return { ok: true };
  }

  if (actionType === 'activate_golden_shield') {
    if (!hasSkill(unit, 'golden_shield') || unit.goldenShieldsLeft <= 0) {
      return { error: '没有剩余金盾' };
    }
    if (unit.goldenShieldActive) {
      return { error: '当前已有激活中的金盾' };
    }
    unit.goldenShieldsLeft -= 1;
    unit.goldenShieldActive = true;
    addLog(
      state,
      `✨ ${player.name} 激活〔金盾〕！（抵挡下一次伤害，剩余金盾：${unit.goldenShieldsLeft}）`,
      'skill'
    );
    setLastEvent(state, 'golden_shield', { playerId: player.id });
    return { ok: true };
  }

  return { error: '未知即时技能' };
}

function submitRps(state, playerId, choice) {
  if (!RPS_CHOICES.includes(choice)) return { error: '无效出拳' };

  if (state.phase === 'block_duel') {
    return submitBlockDuelRps(state, playerId, choice);
  }

  if (state.phase !== 'rps') return { error: '当前不在石头剪刀布阶段' };
  const player = state.players.find(p => p.id === playerId);
  if (!player) return { error: '玩家不存在' };
  if (state.rps.choices[playerId]) return { error: '本局已出拳，等待对手' };

  state.rps.choices[playerId] = choice;

  if (state.players.every(p => state.rps.choices[p.id])) {
    const [p1, p2] = state.players;
    const c1 = state.rps.choices[p1.id];
    const c2 = state.rps.choices[p2.id];
    const cmp = rpsCompare(c1, c2);

    if (cmp === 0) {
      state.rps.lastReveal = {
        round: state.round,
        choices: { [p1.id]: c1, [p2.id]: c2 },
        winnerId: null,
        isTie: true
      };
      state.rps.choices = {};
      addLog(
        state,
        `✊ 第${state.round}局猜拳：${p1.name}(${RPS_LABELS[c1]}) VS ${p2.name}(${RPS_LABELS[c2]}) — 平局！请重新出拳。`,
        'rps'
      );
      setLastEvent(state, 'rps_tie', { choices: state.rps.lastReveal.choices });
      return { ok: true, resolved: true, tie: true };
    }

    const winner = cmp > 0 ? p1 : p2;
    const loser = cmp > 0 ? p2 : p1;

    winner.unit.winStreak += 1;
    loser.unit.winStreak = 0;
    if (loser.unit.mgHeated) {
      loser.unit.mgHeated = false;
      addLog(state, `❄️ ${loser.name} 连胜中断，机枪〔预热〕失效！`, 'debuff');
    }

    // If the RPS loser was mid-jump (non-flying), they immediately fall back to ground Z=0!
    if (!loser.unit.canFly) {
      for (const body of loser.unit.bodies) {
        if (body.alive && body.isJumping) {
          body.isJumping = false;
          body.z = 0;
          addLog(state, `⬇️ ${loser.name}（${body.label}）猜拳失败，从空中落回地面 (${body.x}, z=0)！`, 'move');
        }
      }
    }

    state.rps.lastReveal = {
      round: state.round,
      choices: { [p1.id]: c1, [p2.id]: c2 },
      winnerId: winner.id,
      isTie: false
    };
    state.rps.choices = {};
    state.action = {
      activePlayerId: winner.id,
      remainingActions: 1
    };

    addLog(
      state,
      `✊ 第${state.round}局猜拳：${p1.name}(${RPS_LABELS[c1]}) VS ${p2.name}(${RPS_LABELS[c2]}) — ${winner.name} 获胜（${winner.unit.winStreak}连胜），获得1次行动点！`,
      'rps'
    );
    setLastEvent(state, 'rps_win', {
      winnerId: winner.id,
      choices: state.rps.lastReveal.choices
    });

    // High-priority Engineer Turrets fire before winner's action!
    const turretStopped = fireTurrets(state);
    if (turretStopped) return { ok: true, resolved: true };

    if (!checkWinCondition(state) && state.phase !== 'block_duel') {
      state.phase = 'action';
    }
    return { ok: true, resolved: true, winnerId: winner.id };
  }

  return { ok: true, resolved: false };
}

function fireTurrets(state) {
  for (const p of state.players) {
    if (!isPlayerAlive(p)) continue;
    if (!p.unit.turrets || p.unit.turrets.length === 0) continue;
    const opp = getOpponent(state, p.id);
    if (!opp || !isPlayerAlive(opp)) continue;

    const count = p.unit.turrets.length;
    addLog(state, `🔫 【高优先级】${p.name} 的 ${count} 座炮台自动开火！`, 'skill');
    for (let i = 0; i < count; i++) {
      if (!isPlayerAlive(opp) || state.phase === 'gameover' || state.phase === 'block_duel') {
        return true;
      }
      const aliveBodies = getAliveBodies(opp.unit);
      if (aliveBodies.length === 0) return true;
      const res = applyDamage(state, p.id, opp.id, aliveBodies[0].index, 1, {
        source: '自动炮台'
      });
      if (res.pendingBlockDuel || state.phase === 'gameover') return true;
    }
  }
  return false;
}

function submitBlockDuelRps(state, playerId, choice) {
  const duel = state.blockDuel;
  if (!duel) return { error: '无格挡博弈' };
  if (playerId !== duel.defenderId && playerId !== duel.attackerId) {
    return { error: '你不参与本次格挡博弈' };
  }
  if (duel.choices[playerId]) return { error: '已出拳，等待对手' };

  duel.choices[playerId] = choice;

  if (duel.choices[duel.defenderId] && duel.choices[duel.attackerId]) {
    const defChoice = duel.choices[duel.defenderId];
    const atkChoice = duel.choices[duel.attackerId];
    const cmp = rpsCompare(defChoice, atkChoice);
    const defender = state.players.find(p => p.id === duel.defenderId);
    const attacker = state.players.find(p => p.id === duel.attackerId);

    if (cmp === 0) {
      duel.lastReveal = {
        choices: { [duel.defenderId]: defChoice, [duel.attackerId]: atkChoice },
        isTie: true
      };
      duel.choices = {};
      addLog(
        state,
        `⚔️ 格挡博弈平局！${defender.name}(${RPS_LABELS[defChoice]}) VS ${attacker.name}(${RPS_LABELS[atkChoice]})，再来一次！`,
        'gamble'
      );
      setLastEvent(state, 'block_duel_tie', { choices: duel.lastReveal.choices });
      return { ok: true, resolved: true, tie: true };
    }

    const body = defender.unit.bodies[duel.bodyIndex];
    const resumePhase = duel.resumePhase;
    state.blockDuel = null;

    if (cmp > 0) {
      body.hp = 1;
      body.alive = true;
      addLog(
        state,
        `🛡️ 格挡成功！${defender.name}(${RPS_LABELS[defChoice]}) 击败 ${attacker.name}(${RPS_LABELS[atkChoice]})，血量奇迹般变为 1！`,
        'gamble'
      );
      setLastEvent(state, 'block_duel_win', { defenderId: defender.id });
      if (resumePhase === 'action' && state.action.remainingActions > 0 && isPlayerAlive(state.players.find(p => p.id === state.action.activePlayerId))) {
        state.phase = 'action';
      } else {
        finishRoundEnd(state);
      }
    } else {
      body.hp = 0;
      body.alive = false;
      addLog(
        state,
        `☠️ 格挡失败！${defender.name}(${RPS_LABELS[defChoice]}) 负于 ${attacker.name}(${RPS_LABELS[atkChoice]})，直接阵亡！`,
        'kill'
      );
      setLastEvent(state, 'block_duel_lose', { defenderId: defender.id });
      checkWinCondition(state);
    }
    return { ok: true, resolved: true };
  }

  return { ok: true, resolved: false };
}

function getAvailableActions(state, playerId) {
  if (state.phase !== 'action' || state.action.activePlayerId !== playerId) {
    return [];
  }
  const player = state.players.find(p => p.id === playerId);
  const opp = getOpponent(state, playerId);
  if (!player || !isPlayerAlive(player)) return [];

  const unit = player.unit;
  const hero = HERO_MAP[unit.heroId];
  const actions = [];

  // Step 1 locked skill check
  if (!unit.step1Done && hero.step1Skill) {
    actions.push({
      type: 'step1',
      label: `锁定技 · ${hero.step1Label}`,
      desc: hero.skills.find(s => s.id === hero.step1Skill)?.desc || '行动第一步必须执行',
      category: 'locked',
      enabled: true
    });
    return actions;
  }

  const aliveBodies = getAliveBodies(unit);
  const oppBodies = opp && isPlayerAlive(opp) ? getAliveBodies(opp.unit) : [];
  const speed = getUnitSpeed(unit);

  // 1. Movement & Jump options per alive body
  for (const { body, index: bodyIndex } of aliveBodies) {
    const prefix = aliveBodies.length > 1 ? `[${body.label}] ` : '';

    // Jumping body (non-flying, currently mid-air at Z=1 after winning next RPS):
    // Cannot walk horizontally in mid-air; can attack or cast a skill (or fallback land to Z0).
    if (body.isJumping && !unit.canFly) {
      actions.push({
        type: 'land',
        bodyIndex,
        label: `${prefix}落地 (返回 Z0)`,
        desc: '放弃空中攻击/技能，直接落回地面 Z0',
        category: 'move',
        enabled: true,
        target: { x: body.x, z: 0 }
      });
      continue;
    }

    const moveTargets = [];
    for (let dx = -speed; dx <= speed; dx++) {
      if (dx === 0) continue;
      const nx = body.x + dx;
      if (nx >= BOARD_MIN_X && nx <= BOARD_MAX_X) {
        moveTargets.push({ x: nx, z: body.z, label: `${dx < 0 ? '←' : '→'} 移至 X=${nx}` });
      }
    }
    actions.push({
      type: 'move',
      bodyIndex,
      label: `${prefix}水平移动 (速度${speed})`,
      desc: `沿 X 轴左右移动最多 ${speed} 格`,
      category: 'move',
      enabled: moveTargets.length > 0,
      targets: moveTargets
    });

    if (unit.canFly) {
      const nextZ = body.z === 0 ? 1 : 0;
      const zArrow = nextZ === 1 ? '↑ 升空至 Z1' : '↓ 降落至 Z0';
      actions.push({
        type: 'move_vertical',
        bodyIndex,
        label: `${prefix}飞行高度 (${zArrow})`,
        desc: nextZ === 1 ? '飞行单位升空至 Z1 并持续滞空' : '飞行单位降落至地面 Z0',
        category: 'move',
        enabled: true,
        target: { x: body.x, z: nextZ }
      });
    } else if (body.z === 0) {
      actions.push({
        type: 'jump',
        bodyIndex,
        label: `${prefix}跳跃 (跳至 Z1)`,
        desc: '跳起滞空至 Z1：下局猜拳获胜可打对面一次或放技能，失败则落回地面',
        category: 'move',
        enabled: true,
        target: { x: body.x, z: 1 }
      });
    }
  }

  // 2. Basic Attack (except grenade which uses throw_grenade)
  if (unit.weapon !== 'none' && unit.weapon !== 'grenade') {
    for (const { body, index: bodyIndex } of aliveBodies) {
      const prefix = aliveBodies.length > 1 ? `[${body.label}] ` : '';
      const validTargets = [];
      for (const { body: ob, index: obIdx } of oppBodies) {
        if (canHitTarget(unit, body, ob)) {
          const dmg = computeAttackDamage(player, body, ob);
          validTargets.push({
            targetType: 'body',
            bodyIndex: obIdx,
            label: `${ob.label} (预计${dmg}伤)`
          });
        }
      }
      // Can also destroy opponent turrets if in range (assume turrets sit at opponent's first alive body position)
      if (opp && opp.unit.turrets.length > 0 && oppBodies.length > 0) {
        const turretPos = { x: oppBodies[0].body.x, z: 0 };
        if (canHitTarget(unit, body, turretPos)) {
          validTargets.push({
            targetType: 'turret',
            label: `摧毁炮台 (剩余${opp.unit.turrets.length}座)`
          });
        }
      }

      const needsHeat = unit.weapon === 'mg' && !unit.mgHeated;
      const weaponNames = {
        blade: '挥刀斩击',
        gun: '开枪射击',
        katana: `武士刀斩(余${unit.katanaUses}次)`,
        shield: '盾击',
        pistol: '手枪射击',
        medkit: '医疗箱敲击',
        elbow: '空袭肘击',
        mg: '机枪扫射',
        fist: '拳击',
        berserker_gun: '死士射击',
        wrench: '工程射击',
        bow: '神射放箭',
        scorpion_tail: '蝎尾毒刺',
        twin_strike: unit.merged ? '聚合重击' : '双子突袭'
      };
      const baseDmg = oppBodies[0] ? computeAttackDamage(player, body, oppBodies[0].body) : 1;
      actions.push({
        type: 'attack',
        bodyIndex,
        label: `${prefix}${weaponNames[unit.weapon] || '攻击'}`,
        desc: needsHeat
          ? '需先执行【预热】才能射击'
          : validTargets.length > 0
          ? `预计伤害 ${baseDmg}${isWeaponRanged(unit.weapon) ? ' · 远程' : ' · 近战'}`
          : '目标不在射程内或与你高度不同，请先移动',
        category: 'attack',
        enabled: !needsHeat && validTargets.length > 0,
        targets: validTargets
      });
    }
  }

  // 3. Grenade throw (手雷兵)
  if (unit.weapon === 'grenade') {
    const body = unit.bodies[0];
    const throwTargets = [];
    for (let dx = -2; dx <= 2; dx++) {
      const tx = body.x + dx;
      if (tx >= BOARD_MIN_X && tx <= BOARD_MAX_X) {
        throwTargets.push({
          x: tx,
          label: `投至 X=${tx} (炸${Math.max(BOARD_MIN_X, tx - 1)}~${Math.min(BOARD_MAX_X, tx + 1)})`
        });
      }
    }
    actions.push({
      type: 'throw_grenade',
      label: '投掷手榴弹',
      desc: '投掷0~2格，半径1格（含落点正上方Z1）敌方2伤、自己1伤',
      category: 'attack',
      enabled: true,
      targets: throwTargets
    });
  }

  // 4. Hero & Learned Active Skills
  // 抬盾 (盾兵 or learned)
  if (hasSkill(unit, 'raise_shield') && !unit.raiseShieldUsed) {
    actions.push({
      type: 'skill',
      skillId: 'raise_shield',
      label: '限定技 · 抬盾',
      desc: '换成8血护盾，普攻伤害变为1；破盾后换回枪并获【举盾】',
      category: 'skill',
      enabled: true
    });
  }
  // 举盾 (after raise_shield breaks)
  if (unit.holdShieldUnlocked && !unit.holdShieldUsed) {
    actions.push({
      type: 'skill',
      skillId: 'hold_shield',
      label: '限定技 · 举盾',
      desc: '将枪换成4血护盾，普攻伤害变为1；盾破后换回枪',
      category: 'skill',
      enabled: true
    });
  }
  // 炸药包 (手雷兵 or learned)
  if (hasSkill(unit, 'c4_pack') && !unit.c4Used) {
    actions.push({
      type: 'skill',
      skillId: 'c4_pack',
      label: '限定技 · 炸药包',
      desc: '选择炸退自己的方向（自损1血退1格），敌人反方向退1格掉2血',
      category: 'skill',
      enabled: true,
      targets: [
        { dir: -1, label: '自己向左(-1)退，敌向右(+1)退' },
        { dir: 1, label: '自己向右(+1)退，敌向左(-1)退' }
      ]
    });
  }
  // 拔刀 (武士刀兵 or learned)
  if (hasSkill(unit, 'draw_katana') && unit.weapon !== 'katana') {
    actions.push({
      type: 'skill',
      skillId: 'draw_katana',
      label: '拔刀',
      desc: '换为武士刀：近战伤害4，可攻击3次，用完切回枪',
      category: 'skill',
      enabled: true
    });
  }
  // 手枪兵 一枪: 上膛 & 开火
  if (hasSkill(unit, 'one_shot')) {
    actions.push({
      type: 'skill',
      skillId: 'pistol_reload',
      label: `上膛 (当前 ${unit.ammo} 层)`,
      desc: '3层秒杀/破盾，5层最高优抹除1人，7层清场',
      category: 'skill',
      enabled: true
    });
    if (unit.ammo >= 3 && oppBodies.length > 0) {
      const tier = unit.ammo >= 7 ? 7 : unit.ammo >= 5 ? 5 : 3;
      const tierLabel =
        tier === 7 ? '终极清场 (7层·全抹除)' : tier === 5 ? '抹除一枪 (5层·最高优)' : '致命一枪 (3层·秒杀/破盾)';
      actions.push({
        type: 'skill',
        skillId: 'pistol_fire',
        label: tierLabel,
        desc: `消耗全部 ${unit.ammo} 层上膛开火！`,
        category: 'attack',
        enabled: true,
        targets: oppBodies.map(({ body: ob, index: obIdx }) => ({
          bodyIndex: obIdx,
          label: `锁定 ${ob.label}`
        }))
      });
    }
  }
  // 医疗兵 吃药 & 打针
  if (hasSkill(unit, 'take_medicine')) {
    const body = unit.bodies[0];
    const penalty = unit.grievousWoundTurns > 0 ? 1 : 0;
    const healAmt = Math.max(0, 2 - penalty);
    actions.push({
      type: 'skill',
      skillId: 'take_medicine',
      label: `吃药 (+${healAmt}血)`,
      desc: penalty ? '受【重伤】影响，回血-1' : '为自己回复2点血量',
      category: 'skill',
      enabled: body.hp < body.maxHp
    });
  }
  if (hasSkill(unit, 'injection') && !unit.injectionUsed) {
    const body = unit.bodies[0];
    actions.push({
      type: 'skill',
      skillId: 'injection',
      label: '限定技 · 打针 (回满血)',
      desc: '直接回复至满血（受重伤时少回1血）',
      category: 'skill',
      enabled: body.hp < body.maxHp
    });
  }
  // 机枪兵 预热
  if (hasSkill(unit, 'spin_up') && !unit.mgHeated) {
    actions.push({
      type: 'skill',
      skillId: 'spin_up',
      label: '预热机枪',
      desc: '预热完成后连胜期间每次远程射击3点伤害',
      category: 'skill',
      enabled: true
    });
  }
  // 工程师 造盾 / 造炮台 / 定时炸弹
  if (hasSkill(unit, 'build_shield')) {
    actions.push({
      type: 'skill',
      skillId: 'build_shield',
      label: `造盾 (${unit.blockShields}/2)`,
      desc: '为自己加1层护盾，抵挡1次伤害，上限2层',
      category: 'skill',
      enabled: unit.blockShields < 2
    });
  }
  if (hasSkill(unit, 'build_turret')) {
    actions.push({
      type: 'skill',
      skillId: 'build_turret',
      label: `造炮台 (${unit.turrets.length}/3)`,
      desc: '建造1座自动炮台，每局高优自动攻击敌人1血',
      category: 'skill',
      enabled: unit.turrets.length < 3
    });
  }
  if (hasSkill(unit, 'time_bomb') && !unit.timeBombUsed) {
    actions.push({
      type: 'skill',
      skillId: 'time_bomb',
      label: '限定技 · 安放定时炸弹',
      desc: '安放在对手身上，之后随时可免费引爆造成3伤',
      category: 'skill',
      enabled: true
    });
  }
  // 学者 学习
  if (unit.heroId === 'scholar') {
    const oppHero = opp ? HERO_MAP[opp.heroId] : null;
    // Prefer opponent's learnable non-locked skills first, plus extra pool so Scholar always has choices
    const oppLearnable = oppHero
      ? LEARNABLE_SKILLS.filter(s => s.heroId === oppHero.id && !unit.learnedSkills.includes(s.id))
      : [];
    const otherLearnable = LEARNABLE_SKILLS.filter(
      s => (!oppHero || s.heroId !== oppHero.id) && !unit.learnedSkills.includes(s.id)
    ).slice(0, 6);
    const candidates = oppLearnable.concat(otherLearnable);
    if (candidates.length > 0) {
      actions.push({
        type: 'skill',
        skillId: 'learn_skill',
        label: `学习技能 (已学${unit.learnedSkills.length})`,
        desc: '永久学习一个非锁定技能（可叠加）',
        category: 'skill',
        enabled: true,
        targets: candidates.map(s => ({
          learnId: s.id,
          label: `${s.name}（${HERO_MAP[s.heroId].name}）`,
          desc: s.desc
        }))
      });
    }
  }

  return actions;
}

function executeAction(state, playerId, payload) {
  if (state.phase !== 'action') return { error: '当前不在行动阶段' };
  if (state.action.activePlayerId !== playerId) return { error: '现在不是你的行动回合' };

  const player = state.players.find(p => p.id === playerId);
  const opp = getOpponent(state, playerId);
  const unit = player.unit;
  const hero = HERO_MAP[unit.heroId];

  const available = getAvailableActions(state, playerId);
  const wasJumpingIndices = unit.canFly
    ? []
    : unit.bodies
        .map((b, idx) => (b.alive && b.isJumping ? idx : -1))
        .filter(idx => idx >= 0);

  // Step 1 locked action
  if (payload.type === 'step1') {
    if (unit.step1Done) return { error: '已完成首步锁定技' };
    unit.step1Done = true;
    switch (hero.step1Skill) {
      case 'pickup_blade':
        unit.weapon = 'blade';
        addLog(state, `⚔️ ${player.name} 执行锁定技〔拾刀〕，装备战刀（近战2伤）！`, 'skill');
        break;
      case 'pickup_grenade':
        unit.weapon = 'grenade';
        addLog(state, `💣 ${player.name} 执行锁定技〔手榴弹〕，拾取手雷！`, 'skill');
        break;
      case 'pickup_gun':
        unit.weapon = unit.heroId === 'pistol' ? 'pistol' : 'gun';
        addLog(state, `🔫 ${player.name} 执行锁定技〔拾枪〕，装备枪械（远程2伤）！`, 'skill');
        break;
      case 'pickup_medkit':
        unit.weapon = 'medkit';
        addLog(state, `🧰 ${player.name} 执行锁定技〔提箱〕，提起医疗箱（近战1伤）！`, 'skill');
        break;
      case 'takeoff':
        unit.weapon = 'elbow';
        unit.canFly = true;
        unit.maxZ = BOARD_MAX_Z;
        unit.bodies[0].z = BOARD_MAX_Z;
        unit.bodies[0].isJumping = false;
        addLog(state, `🚀 ${player.name} 执行锁定技〔起飞〕，升空至 (${unit.bodies[0].x}, z=1)！`, 'skill');
        break;
      case 'pickup_mg':
        unit.weapon = 'mg';
        addLog(state, `🔥 ${player.name} 执行锁定技〔拿机枪〕，架起重机枪（需预热）！`, 'skill');
        break;
      case 'pickup_berserker_gun':
        unit.weapon = 'berserker_gun';
        addLog(state, `🔫 ${player.name} 执行锁定技〔拾枪〕，装备死士步枪（基础1伤，随损血强化）！`, 'skill');
        break;
      case 'pickup_bow':
        unit.weapon = 'bow';
        addLog(state, `🏹 ${player.name} 执行锁定技〔拾弓〕，张开星穹神弓！`, 'skill');
        break;
      case 'scorpion_tail':
        unit.weapon = 'scorpion_tail';
        addLog(state, `🦂 ${player.name} 执行锁定技〔蝎尾〕，亮出剧毒蝎尾！`, 'skill');
        break;
      default:
        unit.weapon = 'blade';
    }
    setLastEvent(state, 'step1', { playerId });
    return concludeAction(state, player, wasJumpingIndices);
  }

  if (!unit.step1Done) {
    return { error: '必须先执行首步锁定技' };
  }

  // Jump action (for non-flying units on ground Z=0)
  if (payload.type === 'jump') {
    const bodyIndex = payload.bodyIndex || 0;
    const body = unit.bodies[bodyIndex];
    if (!body || !body.alive) return { error: '无效的身体' };
    if (unit.canFly) return { error: '飞行单位请直接切换飞行高度' };
    if (body.z !== 0) return { error: '当前已在空中，无法重复跳跃' };
    body.z = BOARD_MAX_Z;
    body.isJumping = true;
    addLog(
      state,
      `🦘 ${player.name}（${body.label}）纵身跳起至 (${body.x}, z=1)！（下局猜拳获胜可空中攻击或放技能，失败则落回地面）`,
      'move'
    );
    setLastEvent(state, 'move', { playerId, bodyIndex, x: body.x, z: body.z });
    checkSagittariusAscend(state);
    return concludeAction(state, player, wasJumpingIndices);
  }

  // Land action (fallback for jumping unit to drop back to ground Z=0)
  if (payload.type === 'land') {
    const bodyIndex = payload.bodyIndex || 0;
    const body = unit.bodies[bodyIndex];
    if (!body || !body.alive) return { error: '无效的身体' };
    if (body.z === 0) return { error: '已在地面' };
    body.z = 0;
    body.isJumping = false;
    addLog(state, `⬇️ ${player.name}（${body.label}）主动落回地面 (${body.x}, z=0)。`, 'move');
    setLastEvent(state, 'move', { playerId, bodyIndex, x: body.x, z: 0 });
    return concludeAction(state, player, wasJumpingIndices);
  }

  // Move action (horizontal X, or vertical Z0 <-> Z1 for true flyers)
  if (payload.type === 'move' || payload.type === 'move_vertical') {
    const bodyIndex = payload.bodyIndex || 0;
    const body = unit.bodies[bodyIndex];
    if (!body || !body.alive) return { error: '无效的身体' };
    if (body.isJumping && !unit.canFly) {
      return { error: '跳跃滞空中无法水平移动，请选择攻击、释放技能或落地' };
    }
    const speed = getUnitSpeed(unit);
    const nx = payload.type === 'move_vertical' ? body.x : Number(payload.x);
    const nz = payload.type === 'move_vertical' ? (body.z === 0 ? 1 : 0) : Number(payload.z);
    if (nx < BOARD_MIN_X || nx > BOARD_MAX_X || nz < 0 || nz > BOARD_MAX_Z) {
      return { error: '移动坐标越界' };
    }
    const dx = Math.abs(nx - body.x);
    const dz = Math.abs(nz - body.z);
    if (dz > 0 && !unit.canFly) {
      return { error: '非飞行角色请使用「跳跃」' };
    }
    if ((dx === 0 && dz === 0) || (dx > 0 && dz > 0) || dx > speed || dz > 1) {
      return { error: '非法移动步数' };
    }
    const isVertical = dz > 0;
    body.x = nx;
    body.z = nz;
    addLog(
      state,
      isVertical
        ? `✈️ ${player.name}（${body.label}）飞行调整高度至 (${nx}, z=${nz})。`
        : `🏃 ${player.name}（${body.label}）水平移动至 (${nx}, z=${nz})。`,
      'move'
    );
    setLastEvent(state, 'move', { playerId, bodyIndex, x: nx, z: nz });
    checkSagittariusAscend(state);
    return concludeAction(state, player, wasJumpingIndices);
  }

  // Basic attack
  if (payload.type === 'attack') {
    const bodyIndex = payload.bodyIndex || 0;
    const body = unit.bodies[bodyIndex];
    if (!body || !body.alive) return { error: '无效单位' };

    if (payload.targetType === 'turret') {
      if (!opp || opp.unit.turrets.length === 0) return { error: '对手没有炮台' };
      const oppAlive = getAliveBodies(opp.unit);
      const turretPos = oppAlive[0] ? { x: oppAlive[0].body.x, z: 0 } : { x: 0, z: 0 };
      if (!canHitTarget(unit, body, turretPos)) return { error: '炮台不在射程内' };
      opp.unit.turrets.pop();
      consumeWeaponUse(state, player);
      addLog(state, `💥 ${player.name} 摧毁了 ${opp.name} 的1座炮台！（剩余 ${opp.unit.turrets.length} 座）`, 'attack');
      setLastEvent(state, 'turret_destroyed', { attackerId: playerId, defenderId: opp.id });
      return concludeAction(state, player, wasJumpingIndices);
    }

    const targetBodyIndex = payload.targetBodyIndex || 0;
    const targetBody = opp.unit.bodies[targetBodyIndex];
    if (!targetBody || !targetBody.alive) return { error: '目标不存在' };
    if (!canHitTarget(unit, body, targetBody)) return { error: '目标不在攻击距离内' };

    const dmg = computeAttackDamage(player, body, targetBody);
    const weaponLabel = body.isJumping
      ? '空中扑击'
      : unit.weapon === 'katana'
      ? '武士刀'
      : unit.weapon === 'bow'
      ? '神射'
      : '普通攻击';
    consumeWeaponUse(state, player);
    applyDamage(state, playerId, opp.id, targetBodyIndex, dmg, {
      source: weaponLabel,
      canTriggerOnHit: true
    });
    return concludeAction(state, player, wasJumpingIndices);
  }

  // Throw grenade
  if (payload.type === 'throw_grenade') {
    if (unit.weapon !== 'grenade') return { error: '未装备手榴弹' };
    const body = unit.bodies[0];
    const tx = Number(payload.x);
    if (Math.abs(tx - body.x) > 2 || tx < BOARD_MIN_X || tx > BOARD_MAX_X) {
      return { error: '手榴弹投掷距离必须为0~2格' };
    }
    addLog(state, `💥 ${player.name} 向 X=${tx} 投掷了〔手榴弹〕！（爆炸范围半径1格）`, 'attack');
    setLastEvent(state, 'grenade', { attackerId: playerId, tx });

    // Damage enemies in Manhattan blast radius 1 from ground point (tx, 0)
    for (const { body: ob, index: obIdx } of getAliveBodies(opp.unit)) {
      if (Math.abs(ob.x - tx) + ob.z <= 1) {
        applyDamage(state, playerId, opp.id, obIdx, 2, { source: '手榴弹', canTriggerOnHit: true });
      }
    }
    // Damage self if in Manhattan blast radius 1 from (tx, 0)
    if (state.phase === 'action' && Math.abs(body.x - tx) + body.z <= 1) {
      applyDamage(state, playerId, playerId, 0, 1, { source: '手榴弹溅射' });
    }
    return concludeAction(state, player, wasJumpingIndices);
  }

  // Skills
  if (payload.type === 'skill') {
    const sid = payload.skillId;
    const match = available.find(a => a.type === 'skill' && a.skillId === sid && a.enabled);
    if (!match) return { error: '当前无法使用该技能' };

    switch (sid) {
      case 'raise_shield':
        unit.raiseShieldUsed = true;
        unit.weapon = 'shield';
        unit.shieldHp = 8;
        addLog(state, `🛡️ ${player.name} 发动限定技〔抬盾〕！获得8血重盾（攻变1）。`, 'skill');
        setLastEvent(state, 'skill', { playerId, skillId: sid });
        break;

      case 'hold_shield':
        unit.holdShieldUsed = true;
        unit.weapon = 'shield';
        unit.shieldHp = 4;
        addLog(state, `🛡️ ${player.name} 发动限定技〔举盾〕！获得4血护盾（攻变1）。`, 'skill');
        setLastEvent(state, 'skill', { playerId, skillId: sid });
        break;

      case 'c4_pack': {
        const dir = payload.dir === 1 ? 1 : -1;
        unit.c4Used = true;
        const myBody = unit.bodies[0];
        myBody.x = clamp(myBody.x + dir, BOARD_MIN_X, BOARD_MAX_X);
        addLog(state, `🧨 ${player.name} 引爆限定技〔炸药包〕！自己退至 X=${myBody.x}，敌方被震退！`, 'skill');
        for (const { body: ob, index: obIdx } of getAliveBodies(opp.unit)) {
          ob.x = clamp(ob.x - dir, BOARD_MIN_X, BOARD_MAX_X);
          applyDamage(state, playerId, opp.id, obIdx, 2, { source: '炸药包' });
        }
        if (state.phase === 'action') {
          applyDamage(state, playerId, playerId, 0, 1, { source: '炸药包自损' });
        }
        checkSagittariusAscend(state);
        setLastEvent(state, 'explosion', { playerId });
        break;
      }

      case 'draw_katana':
        unit.weapon = 'katana';
        unit.katanaUses = 3;
        addLog(state, `⚔️ ${player.name} 发动〔拔刀〕！切换武士刀（4伤，可用3次）！`, 'skill');
        setLastEvent(state, 'skill', { playerId, skillId: sid });
        break;

      case 'pistol_reload':
        unit.ammo += 1;
        addLog(
          state,
          `🔫 ${player.name} 为〔一枪〕上膛！（当前 ${unit.ammo} 层${unit.ammo >= 7 ? '·终极清场就绪' : unit.ammo >= 5 ? '·抹除就绪' : unit.ammo >= 3 ? '·致命一枪就绪' : ''}）`,
          'skill'
        );
        setLastEvent(state, 'reload', { playerId, ammo: unit.ammo });
        break;

      case 'pistol_fire': {
        const charges = unit.ammo;
        unit.ammo = 0;
        if (charges >= 7) {
          addLog(state, `🌌 ${player.name} 倾泻 7 层上膛〔终极清场〕！除自己外所有英雄从战场消失！`, 'kill');
          opp.unit.erased = true;
          opp.unit.bodies.forEach(b => {
            b.hp = 0;
            b.alive = false;
          });
          setLastEvent(state, 'erase', { attackerId: playerId, defenderId: opp.id });
          checkWinCondition(state);
        } else if (charges >= 5) {
          const targetIdx = payload.targetBodyIndex || 0;
          applyDamage(state, playerId, opp.id, targetIdx, 999, {
            source: '一枪·5层抹除',
            isErase: true
          });
        } else {
          const targetIdx = payload.targetBodyIndex || 0;
          applyDamage(state, playerId, opp.id, targetIdx, 999, {
            source: '一枪·致命狙击',
            isOneShot3: true
          });
        }
        break;
      }

      case 'take_medicine': {
        const body = unit.bodies[0];
        const penalty = unit.grievousWoundTurns > 0 ? 1 : 0;
        const heal = Math.max(0, 2 - penalty);
        const before = body.hp;
        body.hp = roundHalf(Math.min(body.maxHp, body.hp + heal));
        addLog(
          state,
          `💊 ${player.name} 使用〔吃药〕，回复 ${roundHalf(body.hp - before)} 血（当前 ${body.hp}/${body.maxHp}）！`,
          'heal'
        );
        setLastEvent(state, 'heal', { playerId, amount: roundHalf(body.hp - before) });
        break;
      }

      case 'injection': {
        unit.injectionUsed = true;
        const body = unit.bodies[0];
        const penalty = unit.grievousWoundTurns > 0 ? 1 : 0;
        const targetHp = Math.max(body.hp, body.maxHp - penalty);
        body.hp = roundHalf(targetHp);
        addLog(
          state,
          `💉 ${player.name} 发动限定技〔打针〕，血量回复至 ${body.hp}/${body.maxHp}！`,
          'heal'
        );
        setLastEvent(state, 'heal', { playerId, amount: body.maxHp });
        break;
      }

      case 'spin_up':
        unit.mgHeated = true;
        addLog(state, `🔥 ${player.name} 完成机枪〔预热〕！保持连胜即可倾泻3点伤害火力！`, 'skill');
        setLastEvent(state, 'skill', { playerId, skillId: sid });
        break;

      case 'build_shield':
        unit.blockShields = Math.min(2, unit.blockShields + 1);
        addLog(state, `🛡️ ${player.name} 使用〔造盾〕，当前护盾 ${unit.blockShields}/2 层！`, 'skill');
        setLastEvent(state, 'skill', { playerId, skillId: sid });
        break;

      case 'build_turret':
        unit.turretSeq += 1;
        unit.turrets.push({ id: `t${unit.turretSeq}`, hp: 1 });
        addLog(state, `🔧 ${player.name} 建造了1座〔炮台〕！（当前共 ${unit.turrets.length} 座）`, 'skill');
        setLastEvent(state, 'skill', { playerId, skillId: sid });
        break;

      case 'time_bomb':
        unit.timeBombUsed = true;
        unit.timeBombTargetId = opp.id;
        addLog(state, `💣 ${player.name} 发动限定技，在 ${opp.name} 身上安放了〔定时炸弹〕！可随时引爆！`, 'skill');
        setLastEvent(state, 'skill', { playerId, skillId: sid });
        break;

      case 'learn_skill': {
        const learnId = payload.learnId;
        const spec = LEARNABLE_MAP[learnId];
        if (!spec || unit.learnedSkills.includes(learnId)) {
          return { error: '无效的学习目标技能' };
        }
        unit.learnedSkills.push(learnId);
        if (learnId === 'golden_shield') {
          unit.goldenShieldsLeft += 2;
        }
        addLog(state, `📖 ${player.name}【学者】发动〔学习〕，永久习得【${spec.name}】！`, 'skill');
        setLastEvent(state, 'skill', { playerId, skillId: sid, learned: learnId });
        break;
      }

      default:
        return { error: '未实现的技能' };
    }

    return concludeAction(state, player, wasJumpingIndices);
  }

  return { error: '未知行动类型' };
}

function consumeWeaponUse(state, player) {
  const unit = player.unit;
  if (unit.weapon === 'katana') {
    unit.katanaUses -= 1;
    if (unit.katanaUses <= 0) {
      unit.weapon = 'gun';
      addLog(state, `🔄 ${player.name} 的武士刀已斩满3次，自动切回【枪】！`, 'skill');
    }
  }
}

function concludeAction(state, actingPlayer, landIndices = []) {
  // Non-flying jumping bodies land back to ground Z=0 after finishing their mid-air action
  if (actingPlayer && actingPlayer.unit && !actingPlayer.unit.canFly && landIndices.length > 0) {
    for (const idx of landIndices) {
      const b = actingPlayer.unit.bodies[idx];
      if (b && b.alive && b.isJumping) {
        b.isJumping = false;
        if (b.z > 0) {
          b.z = 0;
          addLog(state, `⬇️ ${actingPlayer.name}（${b.label}）完成空中行动，落回地面 (${b.x}, z=0)。`, 'move');
        }
      }
    }
  }
  state.action.remainingActions = 0;
  if (state.phase === 'gameover' || state.phase === 'block_duel') {
    return { ok: true };
  }
  finishRoundEnd(state);
  return { ok: true };
}

function finishRoundEnd(state) {
  if (state.phase === 'gameover') return;

  // End-of-round venom ticks & grievous wound decay
  for (const p of state.players) {
    if (!isPlayerAlive(p)) continue;
    if (p.unit.grievousWoundTurns > 0) {
      p.unit.grievousWoundTurns -= 1;
    }
    if (p.unit.poisonedBy) {
      const poisoner = state.players.find(pl => pl.id === p.unit.poisonedBy);
      const dmg = poisoner && !isPlayerAlive(poisoner) ? 2 : 1;
      const aliveBodies = getAliveBodies(p.unit);
      if (aliveBodies.length > 0) {
        addLog(state, `☠️ 回合结束，${p.name} 的〔剧毒〕发作！`, 'debuff');
        const res = applyDamage(state, p.unit.poisonedBy, p.id, aliveBodies[0].index, dmg, {
          source: '剧毒'
        });
        if (res.pendingBlockDuel || state.phase === 'gameover') return;
      }
    }
  }

  if (checkWinCondition(state)) return;

  state.round += 1;
  state.phase = 'rps';
  state.action = { activePlayerId: null, remainingActions: 0 };
  state.rps.choices = {};
}

function getPublicStateForPlayer(state, viewerId) {
  return {
    phase: state.phase,
    mode: state.mode,
    includeZodiac: state.includeZodiac,
    round: state.round,
    winnerId: state.winnerId,
    winReason: state.winReason,
    lastEvent: state.lastEvent,
    logs: state.logs.slice(-40),
    players: state.players.map(p => {
      const isViewer = p.id === viewerId;
      const revealHero = state.phase !== 'draft' || isViewer;
      return {
        id: p.id,
        name: p.name,
        isAI: !!p.isAI,
        hasPickedHero: !!p.heroId,
        draftOptions: isViewer && state.phase === 'draft' ? p.draftOptions : [],
        heroId: revealHero ? p.heroId : null,
        unit: revealHero ? p.unit : null
      };
    }),
    rps: {
      myChoice: state.rps.choices[viewerId] || null,
      submittedPlayerIds: Object.keys(state.rps.choices),
      lastReveal: state.rps.lastReveal
    },
    action: {
      activePlayerId: state.action.activePlayerId,
      availableActions:
        state.phase === 'action' && state.action.activePlayerId === viewerId
          ? getAvailableActions(state, viewerId)
          : []
    },
    blockDuel: state.blockDuel
      ? {
          defenderId: state.blockDuel.defenderId,
          attackerId: state.blockDuel.attackerId,
          myChoice: state.blockDuel.choices[viewerId] || null,
          submittedPlayerIds: Object.keys(state.blockDuel.choices),
          lastReveal: state.blockDuel.lastReveal
        }
      : null
  };
}

module.exports = {
  RPS_CHOICES,
  createInitialGameState,
  startDraft,
  selectHero,
  submitRps,
  executeAction,
  executeInstantAction,
  getAvailableActions,
  getPublicStateForPlayer,
  isPlayerAlive
};
