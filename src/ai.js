const {
  RPS_CHOICES,
  selectHero,
  submitRps,
  submitDiceRoll,
  executeAction,
  executeInstantAction,
  getAvailableActions,
  isPlayerAlive,
  getAliveAllies,
  getAliveEnemies
} = require('./engine');
const { HERO_MAP } = require('./heroes');

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function aiChooseDraft(state, aiId) {
  const ai = state.players.find(p => p.id === aiId);
  if (!ai || ai.heroId || !ai.draftOptions.length) return false;
  const zodiac = ai.draftOptions.find(id => HERO_MAP[id]?.tier === 'zodiac');
  const chosen = zodiac && Math.random() < 0.65 ? zodiac : pickRandom(ai.draftOptions);
  selectHero(state, aiId, chosen);
  return true;
}

function aiChooseRps(state, aiId) {
  const choice = pickRandom(RPS_CHOICES);
  return submitRps(state, aiId, choice);
}

function aiChooseDice(state, aiId) {
  return submitDiceRoll(state, aiId);
}

function aiMaybeInstant(state, aiId) {
  const ai = state.players.find(p => p.id === aiId);
  if (!ai || !isPlayerAlive(ai)) return;

  // Detonate time bomb if target is at <= 3 HP or random tactical moment
  if (ai.unit.timeBombTargetId) {
    const target = state.players.find(p => p.id === ai.unit.timeBombTargetId);
    if (target && isPlayerAlive(target)) {
      const targetHp = target.unit.bodies.find(b => b.alive)?.hp || 0;
      if (targetHp <= 3 || Math.random() < 0.35) {
        executeInstantAction(state, aiId, 'detonate_bomb');
      }
    }
  }

  // Taurus activates golden shield proactively on self or injured ally
  if (
    ai.unit.goldenShieldsLeft > 0 &&
    (state.phase === 'rps' || state.phase === 'dice') &&
    Math.random() < 0.55
  ) {
    const allies = getAliveAllies(state, aiId).filter(a => !a.unit.goldenShieldActive);
    if (allies.length > 0) {
      // Prioritize lowest-HP ally
      allies.sort((a, b) => {
        const aHp = a.unit.bodies.find(x => x.alive)?.hp ?? 99;
        const bHp = b.unit.bodies.find(x => x.alive)?.hp ?? 99;
        return aHp - bHp;
      });
      executeInstantAction(state, aiId, 'activate_golden_shield', allies[0].id);
    }
  }
}

function aiChooseAction(state, aiId) {
  const ai = state.players.find(p => p.id === aiId);
  if (!ai || !isPlayerAlive(ai)) return false;

  const aliveEnemies = getAliveEnemies(state, aiId);
  if (aliveEnemies.length === 0) return false;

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
  // Pick closest enemy body as primary reference
  let opp = aliveEnemies[0];
  let oppBody = opp.unit.bodies.find(b => b.alive);
  let bestDist = 999;
  for (const e of aliveEnemies) {
    for (const eb of e.unit.bodies) {
      if (!eb.alive) continue;
      const d = Math.abs(myBody.x - eb.x) + Math.abs(myBody.z - eb.z);
      if (d < bestDist) {
        bestDist = d;
        opp = e;
        oppBody = eb;
      }
    }
  }

  // 2. Pistol lethal fire if ready
  const pistolFire = actions.find(a => a.type === 'skill' && a.skillId === 'pistol_fire');
  if (pistolFire && (unit.ammo >= 7 || unit.ammo >= 5 || (unit.ammo >= 3 && Math.random() < 0.7))) {
    const t = pistolFire.targets && pistolFire.targets[0];
    executeAction(state, aiId, {
      type: 'skill',
      skillId: 'pistol_fire',
      targetPlayerId: t ? t.targetPlayerId : undefined,
      targetBodyIndex: t ? t.bodyIndex : 0
    });
    return true;
  }

  // 3. Heal when self or ally is low HP
  const injection = actions.find(a => a.type === 'skill' && a.skillId === 'injection');
  if (injection && injection.targets && injection.targets.length > 0) {
    const hurtAlly = injection.targets.find(t => {
      const p = state.players.find(pl => pl.id === t.targetPlayerId);
      const b = p?.unit?.bodies.find(x => x.alive);
      return b && b.hp <= 3;
    });
    if (hurtAlly) {
      executeAction(state, aiId, {
        type: 'skill',
        skillId: 'injection',
        targetPlayerId: hurtAlly.targetPlayerId
      });
      return true;
    }
  }
  const medicine = actions.find(a => a.type === 'skill' && a.skillId === 'take_medicine');
  if (medicine && medicine.targets && medicine.targets.length > 0 && Math.random() < 0.65) {
    // Pick most injured ally
    const sorted = medicine.targets.slice().sort((a, b) => {
      const pa = state.players.find(pl => pl.id === a.targetPlayerId)?.unit?.bodies.find(x => x.alive);
      const pb = state.players.find(pl => pl.id === b.targetPlayerId)?.unit?.bodies.find(x => x.alive);
      return (pa ? pa.hp : 99) - (pb ? pb.hp : 99);
    });
    executeAction(state, aiId, {
      type: 'skill',
      skillId: 'take_medicine',
      targetPlayerId: sorted[0].targetPlayerId
    });
    return true;
  }

  // 4. Spin up MG
  const spinUp = actions.find(a => a.type === 'skill' && a.skillId === 'spin_up');
  if (spinUp) {
    executeAction(state, aiId, { type: 'skill', skillId: 'spin_up' });
    return true;
  }

  // 5. Raise/hold shield
  const raiseShield = actions.find(
    a => a.type === 'skill' && (a.skillId === 'raise_shield' || a.skillId === 'hold_shield')
  );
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

  // 7. Engineer time bomb / turret / shield
  const timeBomb = actions.find(a => a.type === 'skill' && a.skillId === 'time_bomb');
  if (timeBomb && timeBomb.targets && timeBomb.targets.length > 0 && Math.random() < 0.5) {
    executeAction(state, aiId, {
      type: 'skill',
      skillId: 'time_bomb',
      targetPlayerId: pickRandom(timeBomb.targets).targetPlayerId
    });
    return true;
  }
  const buildTurret = actions.find(a => a.type === 'skill' && a.skillId === 'build_turret');
  if (buildTurret && Math.random() < 0.65) {
    executeAction(state, aiId, { type: 'skill', skillId: 'build_turret' });
    return true;
  }
  const buildShield = actions.find(a => a.type === 'skill' && a.skillId === 'build_shield');
  if (buildShield && buildShield.targets && buildShield.targets.length > 0 && Math.random() < 0.55) {
    executeAction(state, aiId, {
      type: 'skill',
      skillId: 'build_shield',
      targetPlayerId: buildShield.targets[0].targetPlayerId
    });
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

  // 10. Grenade throw (score hits on enemies minus friendly fire on allies)
  const grenade = actions.find(a => a.type === 'throw_grenade');
  if (grenade) {
    const aliveAllies = getAliveAllies(state, aiId);
    let bestTarget = null;
    let bestScore = 0;
    for (const t of grenade.targets) {
      let score = 0;
      for (const e of aliveEnemies) {
        for (const eb of e.unit.bodies) {
          if (eb.alive && Math.abs(eb.x - t.x) + eb.z <= 1) score += 2;
        }
      }
      for (const a of aliveAllies) {
        for (const ab of a.unit.bodies) {
          if (ab.alive && Math.abs(ab.x - t.x) + ab.z <= 1) score -= 1;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestTarget = t;
      }
    }
    if (bestTarget) {
      executeAction(state, aiId, { type: 'throw_grenade', x: bestTarget.x });
      return true;
    }
  }

  // 11. Sagittarius kiting if close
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
    const turretTarget = atk.targets.find(t => t.targetType === 'turret');
    if (turretTarget && Math.random() < 0.35) {
      executeAction(state, aiId, {
        type: 'attack',
        bodyIndex: atk.bodyIndex,
        targetType: 'turret',
        targetPlayerId: turretTarget.targetPlayerId
      });
      return true;
    }
    const bodyTargets = atk.targets.filter(t => t.targetType === 'body');
    const chosen = bodyTargets.length > 0 ? pickRandom(bodyTargets) : atk.targets[0];
    executeAction(state, aiId, {
      type: 'attack',
      bodyIndex: atk.bodyIndex,
      targetType: chosen.targetType,
      targetPlayerId: chosen.targetPlayerId,
      targetBodyIndex: chosen.bodyIndex
    });
    return true;
  }

  // 13. Jump or adjust flight height to reach opponent at a different Z-level
  const vertOrJump = actions.find(a => a.type === 'move_vertical' || a.type === 'jump');
  if (vertOrJump && oppBody && myBody.z !== oppBody.z && Math.abs(myBody.x - oppBody.x) <= 1) {
    executeAction(state, aiId, { type: vertOrJump.type, bodyIndex: vertOrJump.bodyIndex });
    return true;
  }

  // 14. Move toward closest opponent horizontally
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
  aiChooseDice,
  aiMaybeInstant,
  aiChooseAction
};
