const {
  RPS_CHOICES,
  selectHero,
  submitRps,
  executeAction,
  executeInstantAction,
  getAvailableActions
} = require('./engine');
const { HERO_MAP } = require('./heroes');

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function aiChooseDraft(state, aiId) {
  const ai = state.players.find(p => p.id === aiId);
  if (!ai || ai.heroId || !ai.draftOptions.length) return false;
  // Slightly prefer zodiac or fun tactical heroes
  const zodiac = ai.draftOptions.find(id => HERO_MAP[id]?.tier === 'zodiac');
  const chosen = zodiac && Math.random() < 0.65 ? zodiac : pickRandom(ai.draftOptions);
  selectHero(state, aiId, chosen);
  return true;
}

function aiChooseRps(state, aiId) {
  const choice = pickRandom(RPS_CHOICES);
  return submitRps(state, aiId, choice);
}

function aiMaybeInstant(state, aiId) {
  const ai = state.players.find(p => p.id === aiId);
  if (!ai || !ai.unit) return;
  const opp = state.players.find(p => p.id !== aiId);

  // Detonate time bomb if opponent is at <= 3 HP or random tactical moment
  if (ai.unit.timeBombTargetId && opp && opp.unit) {
    const oppHp = opp.unit.bodies.find(b => b.alive)?.hp || 0;
    if (oppHp <= 3 || Math.random() < 0.35) {
      executeInstantAction(state, aiId, 'detonate_bomb');
    }
  }

  // Taurus activates golden shield proactively
  if (ai.unit.goldenShieldsLeft > 0 && !ai.unit.goldenShieldActive && state.phase === 'rps') {
    if (Math.random() < 0.55) {
      executeInstantAction(state, aiId, 'activate_golden_shield');
    }
  }
}

function aiChooseAction(state, aiId) {
  const ai = state.players.find(p => p.id === aiId);
  const opp = state.players.find(p => p.id !== aiId);
  if (!ai || !opp) return false;

  const actions = getAvailableActions(state, aiId).filter(a => a.enabled);
  if (actions.length === 0) return false;

  // 1. Step 1 locked skill
  const step1 = actions.find(a => a.type === 'step1');
  if (step1) {
    executeAction(state, aiId, { type: 'step1' });
    return true;
  }

  const unit = ai.unit;
  const myBody = unit.bodies.find(b => b.alive);
  const oppBody = opp.unit.bodies.find(b => b.alive);

  // 2. Pistol lethal fire if ready
  const pistolFire = actions.find(a => a.type === 'skill' && a.skillId === 'pistol_fire');
  if (pistolFire && (unit.ammo >= 5 || (unit.ammo >= 3 && Math.random() < 0.7))) {
    executeAction(state, aiId, {
      type: 'skill',
      skillId: 'pistol_fire',
      targetBodyIndex: pistolFire.targets[0].bodyIndex
    });
    return true;
  }

  // 3. Heal when low HP
  const injection = actions.find(a => a.type === 'skill' && a.skillId === 'injection');
  if (injection && myBody.hp <= 3) {
    executeAction(state, aiId, { type: 'skill', skillId: 'injection' });
    return true;
  }
  const medicine = actions.find(a => a.type === 'skill' && a.skillId === 'take_medicine');
  if (medicine && myBody.hp <= myBody.maxHp - 2 && Math.random() < 0.6) {
    executeAction(state, aiId, { type: 'skill', skillId: 'take_medicine' });
    return true;
  }

  // 4. Spin up MG
  const spinUp = actions.find(a => a.type === 'skill' && a.skillId === 'spin_up');
  if (spinUp) {
    executeAction(state, aiId, { type: 'skill', skillId: 'spin_up' });
    return true;
  }

  // 5. Raise/hold shield
  const raiseShield = actions.find(a => a.type === 'skill' && (a.skillId === 'raise_shield' || a.skillId === 'hold_shield'));
  if (raiseShield && myBody.hp <= 5) {
    executeAction(state, aiId, { type: 'skill', skillId: raiseShield.skillId });
    return true;
  }

  // 6. Katana draw when close or ready
  const drawKatana = actions.find(a => a.type === 'skill' && a.skillId === 'draw_katana');
  if (drawKatana && oppBody && Math.abs(myBody.x - oppBody.x) <= 2) {
    executeAction(state, aiId, { type: 'skill', skillId: 'draw_katana' });
    return true;
  }

  // 7. Engineer turret / bomb / shield
  const timeBomb = actions.find(a => a.type === 'skill' && a.skillId === 'time_bomb');
  if (timeBomb && Math.random() < 0.5) {
    executeAction(state, aiId, { type: 'skill', skillId: 'time_bomb' });
    return true;
  }
  const buildTurret = actions.find(a => a.type === 'skill' && a.skillId === 'build_turret');
  if (buildTurret && Math.random() < 0.65) {
    executeAction(state, aiId, { type: 'skill', skillId: 'build_turret' });
    return true;
  }
  const buildShield = actions.find(a => a.type === 'skill' && a.skillId === 'build_shield');
  if (buildShield && unit.blockShields === 0 && Math.random() < 0.6) {
    executeAction(state, aiId, { type: 'skill', skillId: 'build_shield' });
    return true;
  }

  // 8. Scholar learn skill early
  const learn = actions.find(a => a.type === 'skill' && a.skillId === 'learn_skill');
  if (learn && unit.learnedSkills.length < 2 && Math.random() < 0.5) {
    executeAction(state, aiId, {
      type: 'skill',
      skillId: 'learn_skill',
      learnId: learn.targets[0].learnId
    });
    return true;
  }

  // 9. Pistol reload chance
  const reload = actions.find(a => a.type === 'skill' && a.skillId === 'pistol_reload');
  if (reload && unit.ammo < 3 && Math.random() < 0.6) {
    executeAction(state, aiId, { type: 'skill', skillId: 'pistol_reload' });
    return true;
  }

  // 10. Grenade throw if can hit opponent without hitting self (or even if hitting opponent)
  const grenade = actions.find(a => a.type === 'throw_grenade');
  if (grenade && oppBody) {
    const goodThrows = grenade.targets.filter(t => Math.abs(t.x - oppBody.x) + oppBody.z <= 1);
    if (goodThrows.length > 0) {
      const safeThrows = goodThrows.filter(t => Math.abs(t.x - myBody.x) + myBody.z > 1);
      const best = safeThrows[0] || goodThrows[0];
      executeAction(state, aiId, { type: 'throw_grenade', x: best.x });
      return true;
    }
  }

  // 11. Sagittarius kiting if close (horizontal retreat or jump/fly to Z1)
  if (unit.heroId === 'sagittarius' && oppBody && Math.abs(myBody.x - oppBody.x) <= 2 && Math.random() < 0.45) {
    const upAct = actions.find(a => a.type === 'move_vertical' || a.type === 'jump');
    if (myBody.z === 0 && upAct) {
      executeAction(state, aiId, { type: upAct.type, bodyIndex: upAct.bodyIndex });
      return true;
    }
    const moveAct = actions.find(a => a.type === 'move');
    if (moveAct) {
      const furthest = moveAct.targets.reduce((best, t) =>
        Math.abs(t.x - oppBody.x) > Math.abs(best.x - oppBody.x) ? t : best
      );
      executeAction(state, aiId, { type: 'move', bodyIndex: moveAct.bodyIndex, x: furthest.x, z: furthest.z });
      return true;
    }
  }

  // 12. Attack if available!
  const attacks = actions.filter(a => a.type === 'attack');
  if (attacks.length > 0) {
    const atk = pickRandom(attacks);
    // Prefer destroying turrets if enemy has >= 2 turrets
    const turretTarget = atk.targets.find(t => t.targetType === 'turret');
    if (turretTarget && opp.unit.turrets.length >= 2 && Math.random() < 0.5) {
      executeAction(state, aiId, { type: 'attack', bodyIndex: atk.bodyIndex, targetType: 'turret' });
      return true;
    }
    const bodyTarget = atk.targets.find(t => t.targetType === 'body') || atk.targets[0];
    executeAction(state, aiId, {
      type: 'attack',
      bodyIndex: atk.bodyIndex,
      targetType: bodyTarget.targetType,
      targetBodyIndex: bodyTarget.bodyIndex
    });
    return true;
  }

  // 13. Jump or adjust flight height to reach opponent at a different Z-level
  const vertOrJump = actions.find(a => a.type === 'move_vertical' || a.type === 'jump');
  if (vertOrJump && oppBody && myBody.z !== oppBody.z && Math.abs(myBody.x - oppBody.x) <= 1) {
    executeAction(state, aiId, { type: vertOrJump.type, bodyIndex: vertOrJump.bodyIndex });
    return true;
  }

  // 14. Move toward opponent horizontally
  const moveAct = actions.find(a => a.type === 'move');
  if (moveAct && oppBody) {
    const closest = moveAct.targets.reduce((best, t) => {
      const dBest = Math.abs(best.x - oppBody.x) + Math.abs(best.z - oppBody.z);
      const dCur = Math.abs(t.x - oppBody.x) + Math.abs(t.z - oppBody.z);
      return dCur < dBest ? t : best;
    });
    executeAction(state, aiId, {
      type: 'move',
      bodyIndex: moveAct.bodyIndex,
      x: closest.x,
      z: closest.z
    });
    return true;
  }

  // 15. Fallback: land if mid-jump with nothing in range, or c4
  const landAct = actions.find(a => a.type === 'land');
  if (landAct) {
    executeAction(state, aiId, { type: 'land', bodyIndex: landAct.bodyIndex });
    return true;
  }

  const c4 = actions.find(a => a.type === 'skill' && a.skillId === 'c4_pack');
  if (c4) {
    executeAction(state, aiId, { type: 'skill', skillId: 'c4_pack', dir: -1 });
    return true;
  }

  return false;
}

module.exports = {
  aiChooseDraft,
  aiChooseRps,
  aiMaybeInstant,
  aiChooseAction
};
