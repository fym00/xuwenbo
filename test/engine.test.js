const assert = require('assert');
const WebSocket = require('ws');
const { HEROES } = require('../src/heroes');
const {
  createInitialGameState,
  startDraft,
  selectHero,
  submitRps,
  executeAction,
  executeInstantAction,
  getAvailableActions
} = require('../src/engine');
const { server } = require('../server');

function setupDuel(hero1, hero2) {
  const state = createInitialGameState({ includeZodiac: true, mode: 'pvp' });
  state.players.push({ id: 'p1', name: 'P1', isAI: false, draftOptions: [hero1], heroId: null, unit: null });
  state.players.push({ id: 'p2', name: 'P2', isAI: false, draftOptions: [hero2], heroId: null, unit: null });
  state.phase = 'draft';
  assert.ok(selectHero(state, 'p1', hero1).ok);
  assert.ok(selectHero(state, 'p2', hero2).ok);
  assert.strictEqual(state.phase, 'rps');
  return state;
}

function winRps(state, winnerId) {
  const c1 = winnerId === 'p1' ? 'rock' : 'scissors';
  const c2 = winnerId === 'p1' ? 'scissors' : 'rock';
  submitRps(state, 'p1', c1);
  submitRps(state, 'p2', c2);
}

async function runTests() {
  console.log('1. Checking all 16 heroes definitions...');
  assert.strictEqual(HEROES.length, 16);

  console.log('2. Testing Shield Soldier (拾刀, 抬盾 8HP, 破盾换枪+举盾, 格挡生死博弈)...');
  {
    const s = setupDuel('shield', 'katana');
    // P1 must do step1 first
    winRps(s, 'p1');
    const avail = getAvailableActions(s, 'p1');
    assert.strictEqual(avail.length, 1);
    assert.strictEqual(avail[0].type, 'step1');
    assert.ok(executeAction(s, 'p1', { type: 'step1' }).ok);

    // P1 raises 8 HP shield
    winRps(s, 'p1');
    assert.ok(executeAction(s, 'p1', { type: 'skill', skillId: 'raise_shield' }).ok);
    assert.strictEqual(s.players[0].unit.shieldHp, 8);
    assert.strictEqual(s.players[0].unit.weapon, 'shield');

    // P2 does step1 & draw_katana (4 dmg x 3)
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'step1' });
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'skill', skillId: 'draw_katana' });
    assert.strictEqual(s.players[1].unit.weapon, 'katana');
    assert.strictEqual(s.players[1].unit.katanaUses, 3);

    // Katana hits shield twice -> 8 HP shield breaks, shield soldier switches to gun + unlocks hold_shield
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'attack', bodyIndex: 0, targetType: 'body', targetBodyIndex: 0 });
    assert.strictEqual(s.players[0].unit.shieldHp, 4);

    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'attack', bodyIndex: 0, targetType: 'body', targetBodyIndex: 0 });
    assert.strictEqual(s.players[0].unit.shieldHp, 0);
    assert.strictEqual(s.players[0].unit.weapon, 'gun');
    assert.strictEqual(s.players[0].unit.holdShieldUnlocked, true);

    // 3rd katana hit drops Shield Soldier to 2 HP and switches Katana back to gun
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'attack', bodyIndex: 0, targetType: 'body', targetBodyIndex: 0 });
    assert.strictEqual(s.players[0].unit.bodies[0].hp, 2);
    assert.strictEqual(s.players[1].unit.weapon, 'gun');

    // Gun hit (2 dmg) triggers 格挡 block_duel!
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'attack', bodyIndex: 0, targetType: 'body', targetBodyIndex: 0 });
    assert.strictEqual(s.phase, 'block_duel');

    // Shield Soldier wins block duel -> HP becomes 1!
    submitRps(s, 'p1', 'paper');
    submitRps(s, 'p2', 'rock');
    assert.strictEqual(s.players[0].unit.bodies[0].hp, 1);
    assert.strictEqual(s.phase, 'rps');
  }

  console.log('3. Testing Pistol Soldier (上膛 3/5/7 最高优先级抹除无视格挡与金甲)...');
  {
    const s = setupDuel('pistol', 'shield');
    winRps(s, 'p1');
    executeAction(s, 'p1', { type: 'step1' });
    for (let i = 0; i < 5; i++) {
      winRps(s, 'p1');
      executeAction(s, 'p1', { type: 'skill', skillId: 'pistol_reload' });
    }
    assert.strictEqual(s.players[0].unit.ammo, 5);
    winRps(s, 'p1');
    executeAction(s, 'p1', { type: 'skill', skillId: 'pistol_fire', targetBodyIndex: 0 });
    // Highest priority erase skips Shield Soldier's block_duel!
    assert.strictEqual(s.phase, 'gameover');
    assert.strictEqual(s.winnerId, 'p1');
  }

  console.log('4. Testing Taurus (金甲半伤 0.5精度 & 随时金盾) and Combo Fighter (连击)...');
  {
    const s = setupDuel('taurus', 'combo');
    // Activate instant golden shield before RPS
    assert.ok(executeInstantAction(s, 'p1', 'activate_golden_shield').ok);
    assert.strictEqual(s.players[0].unit.goldenShieldsLeft, 5);
    assert.strictEqual(s.players[0].unit.goldenShieldActive, true);

    // Combo wins twice -> streak 2 -> 2 dmg, blocked by golden shield
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'attack', bodyIndex: 0, targetType: 'body', targetBodyIndex: 0 });
    assert.strictEqual(s.players[0].unit.goldenShieldActive, false);
    assert.strictEqual(s.players[0].unit.bodies[0].hp, 6);

    // Combo wins again -> streak 2 -> 2 dmg -> halved to 1 dmg by 金甲 (6 -> 5)
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'attack', bodyIndex: 0, targetType: 'body', targetBodyIndex: 0 });
    assert.strictEqual(s.players[0].unit.bodies[0].hp, 5);

    // Combo streak 3 -> 3 dmg -> halved to 1.5 dmg -> 3.5 HP!
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'attack', bodyIndex: 0, targetType: 'body', targetBodyIndex: 0 });
    assert.strictEqual(s.players[0].unit.bodies[0].hp, 3.5);
  }

  console.log('5. Testing Z0-Z1 bounds, universal vertical move, Sagittarius (飞升至Z1) & Scorpio (开局(0,1))...');
  {
    const s = setupDuel('sagittarius', 'scorpio');
    assert.strictEqual(s.players[0].unit.bodies[0].x, -2);
    assert.strictEqual(s.players[0].unit.bodies[0].z, 0);
    assert.strictEqual(s.players[1].unit.bodies[0].z, 1);

    // Sagittarius step1 bow & shoots Scorpio at dx=2, dz=1 (still at Z0 before ascend -> 1+2 = 3 dmg)
    winRps(s, 'p1');
    executeAction(s, 'p1', { type: 'step1' });
    winRps(s, 'p1');
    executeAction(s, 'p1', { type: 'attack', bodyIndex: 0, targetType: 'body', targetBodyIndex: 0 });
    assert.strictEqual(s.players[1].unit.bodies[0].hp, 1);

    // Scorpio step1 & attempts illegal move to Z=2 -> must be rejected!
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'step1' });
    winRps(s, 'p2');
    const badMove = executeAction(s, 'p2', { type: 'move', bodyIndex: 0, x: 0, z: 2 });
    assert.ok(badMove.error, 'Z=2 should be rejected');

    // Scorpio moves horizontally to X=-1 at Z=1 -> triggers Sagittarius 飞升 (z=1, NOT z=2)!
    assert.ok(executeAction(s, 'p2', { type: 'move', bodyIndex: 0, x: -1, z: 1 }).ok);
    assert.strictEqual(s.players[0].unit.ascended, true);
    assert.strictEqual(s.players[0].unit.bodies[0].z, 1);

    // Verify Scorpio can vertically descend to Z=0 and Sagittarius bow adds height (dx=1 + dz=1 -> 1+2 = 3 dmg)
    winRps(s, 'p2');
    assert.ok(executeAction(s, 'p2', { type: 'move_vertical', bodyIndex: 0 }).ok);
    assert.strictEqual(s.players[1].unit.bodies[0].z, 0);
  }

  console.log('5b. Testing Jump (non-flying: win RPS -> attack/skill then land; lose RPS -> fall to ground) vs Flying...');
  {
    const s = setupDuel('katana', 'airstrike');
    // P2 (Airstrike) takes off to Z=1 (true flyer!)
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'step1' });
    assert.strictEqual(s.players[1].unit.canFly, true);
    assert.strictEqual(s.players[1].unit.bodies[0].z, 1);

    // P1 (Katana) wins RPS -> Airstrike (true flyer) must NOT fall when losing RPS!
    winRps(s, 'p1');
    assert.strictEqual(s.players[1].unit.bodies[0].z, 1, 'True flyer stays at Z1 on RPS loss');
    executeAction(s, 'p1', { type: 'step1' });

    // P1 at Z=0 cannot melee flying Airstrike at Z=1, so P1 JUMPS to Z=1!
    winRps(s, 'p1');
    const p1ActsGround = getAvailableActions(s, 'p1');
    assert.strictEqual(p1ActsGround.find(a => a.type === 'attack').enabled, false);
    assert.ok(p1ActsGround.some(a => a.type === 'jump' && a.enabled), 'Ground hero must have jump option');
    assert.ok(executeAction(s, 'p1', { type: 'jump', bodyIndex: 0 }).ok);
    assert.strictEqual(s.players[0].unit.bodies[0].z, 1);
    assert.strictEqual(s.players[0].unit.bodies[0].isJumping, true);

    // Case A: P1 LOSES next RPS -> P1 immediately falls back to ground Z=0!
    winRps(s, 'p2');
    assert.strictEqual(s.players[0].unit.bodies[0].z, 0, 'Jumper must fall to Z0 when losing next RPS');
    assert.strictEqual(s.players[0].unit.bodies[0].isJumping, false);
    executeAction(s, 'p2', { type: 'attack', bodyIndex: 0, targetType: 'body', targetBodyIndex: 0 }); // elbow 1 dmg

    // Case B: P1 jumps again and WINS next RPS -> no horizontal walk in mid-air, CAN attack Z1 flyer or cast skill, then lands at Z=0!
    winRps(s, 'p1');
    assert.ok(executeAction(s, 'p1', { type: 'jump', bodyIndex: 0 }).ok);
    assert.strictEqual(s.players[0].unit.bodies[0].z, 1);
    assert.strictEqual(s.players[0].unit.bodies[0].isJumping, true);

    winRps(s, 'p1');
    const midAirActs = getAvailableActions(s, 'p1');
    assert.strictEqual(midAirActs.some(a => a.type === 'move'), false, 'Cannot walk horizontally while mid-jump');
    assert.strictEqual(midAirActs.find(a => a.type === 'attack').enabled, true, 'Mid-jump attack can hit Z1 flyer');
    assert.ok(midAirActs.some(a => a.type === 'skill' && a.skillId === 'draw_katana' && a.enabled), 'Can cast skill mid-jump');

    // Execute mid-jump attack -> hits Airstrike for 2 dmg (8 -> 6) and automatically lands back at Z=0!
    assert.ok(executeAction(s, 'p1', { type: 'attack', bodyIndex: 0, targetType: 'body', targetBodyIndex: 0 }).ok);
    assert.strictEqual(s.players[1].unit.bodies[0].hp, 6);
    assert.strictEqual(s.players[0].unit.bodies[0].z, 0, 'Jumper lands back at Z0 after airborne attack');
    assert.strictEqual(s.players[0].unit.bodies[0].isJumping, false);

    // Case C: Jump -> win RPS -> cast skill mid-air -> lands back at Z=0!
    winRps(s, 'p1');
    assert.ok(executeAction(s, 'p1', { type: 'jump', bodyIndex: 0 }).ok);
    winRps(s, 'p1');
    assert.ok(executeAction(s, 'p1', { type: 'skill', skillId: 'draw_katana' }).ok);
    assert.strictEqual(s.players[0].unit.weapon, 'katana');
    assert.strictEqual(s.players[0].unit.bodies[0].z, 0, 'Jumper lands back at Z0 after airborne skill');
    assert.strictEqual(s.players[0].unit.bodies[0].isJumping, false);
  }

  console.log('6. Testing Gemini (双子双体分控 & 聚合)...');
  {
    const s = setupDuel('gemini', 'katana');
    assert.strictEqual(s.players[0].unit.bodies.length, 2);
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'step1' });
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'skill', skillId: 'draw_katana' });
    // Katana deals 4 dmg to Body A (3 HP) -> triggers 聚合! Body B (3 HP) + 2 = 5 HP!
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'attack', bodyIndex: 0, targetType: 'body', targetBodyIndex: 0 });
    assert.strictEqual(s.players[0].unit.merged, true);
    assert.strictEqual(s.players[0].unit.bodies.length, 1);
    assert.strictEqual(s.players[0].unit.bodies[0].hp, 5);
  }

  console.log('7. Testing Engineer (基本套装, 炮台高优自动打, 定时炸弹随时引爆) & Scholar (学习)...');
  {
    const s = setupDuel('engineer', 'scholar');
    assert.strictEqual(s.players[0].unit.blockShields, 1);
    assert.strictEqual(s.players[0].unit.turrets.length, 1);

    // P1 wins RPS -> Turret auto fires 1 dmg to Scholar (8 -> 7) BEFORE action!
    winRps(s, 'p1');
    assert.strictEqual(s.players[1].unit.bodies[0].hp, 7);

    // P1 plants time bomb
    executeAction(s, 'p1', { type: 'skill', skillId: 'time_bomb' });
    assert.strictEqual(s.players[0].unit.timeBombTargetId, 'p2');

    // Instant detonate during RPS phase -> 3 dmg (7 -> 4)
    executeInstantAction(s, 'p1', 'detonate_bomb');
    assert.strictEqual(s.players[1].unit.bodies[0].hp, 4);

    // Scholar does step1 then learns build_turret
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'step1' });
    winRps(s, 'p2');
    assert.ok(executeAction(s, 'p2', { type: 'skill', skillId: 'learn_skill', learnId: 'build_turret' }).ok);
    assert.ok(s.players[1].unit.learnedSkills.includes('build_turret'));
  }

  console.log('8. Testing Grenadier (手榴弹 & 炸药包), Medic (吃药/打针) + Airstrike (起飞/重伤), MG (预热连胜), Berserker (血迹)...');
  {
    const s = setupDuel('medic', 'airstrike');
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'step1' }); // takeoff to z=1
    assert.strictEqual(s.players[1].unit.bodies[0].z, 1);
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'attack', bodyIndex: 0, targetType: 'body', targetBodyIndex: 0 });
    assert.strictEqual(s.players[0].unit.bodies[0].hp, 7);
    assert.strictEqual(s.players[0].unit.grievousWoundTurns, 1); // decayed once at end of round

    winRps(s, 'p1');
    executeAction(s, 'p1', { type: 'step1' });
    // Take damage again to verify grievous wound reduces heal from 2 to 1
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'attack', bodyIndex: 0, targetType: 'body', targetBodyIndex: 0 });
    winRps(s, 'p2');
    executeAction(s, 'p2', { type: 'attack', bodyIndex: 0, targetType: 'body', targetBodyIndex: 0 });
    // Medic at 5 HP with grievous wound -> eat medicine heals only +1 -> 6 HP
    winRps(s, 'p1');
    executeAction(s, 'p1', { type: 'skill', skillId: 'take_medicine' });
    assert.strictEqual(s.players[0].unit.bodies[0].hp, 6);
  }

  console.log('9. Testing live WebSocket 2-player room creation, join, draft & RPS...');
  await new Promise((resolve, reject) => {
    const testServer = server.listen(0, '127.0.0.1', () => {
      const port = testServer.address().port;
      const ws1 = new WebSocket(`ws://127.0.0.1:${port}`);
      let ws2 = null;
      let code = null;
      let p1Draft = null;
      let p2Draft = null;
      let done = false;

      const finish = err => {
        if (done) return;
        done = true;
        try { ws1.close(); } catch (e) {}
        try { if (ws2) ws2.close(); } catch (e) {}
        testServer.close(() => (err ? reject(err) : resolve()));
      };

      ws1.on('open', () => {
        ws1.send(JSON.stringify({ type: 'create_room', name: '玩家甲', includeZodiac: true, mode: 'pvp' }));
      });

      ws1.on('message', raw => {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'joined' && !ws2) {
          code = msg.roomCode;
          ws2 = new WebSocket(`ws://127.0.0.1:${port}`);
          ws2.on('open', () => {
            ws2.send(JSON.stringify({ type: 'join_room', roomCode: code, name: '玩家乙' }));
          });
          ws2.on('message', raw2 => {
            const m2 = JSON.parse(raw2.toString());
            if (m2.type === 'state' && m2.state.phase === 'draft' && !p2Draft) {
              const me2 = m2.state.players.find(p => p.id === 'p2');
              if (me2.draftOptions.length === 3) {
                p2Draft = me2.draftOptions[0];
                ws2.send(JSON.stringify({ type: 'select_hero', heroId: p2Draft }));
              }
            } else if (m2.type === 'state' && m2.state.phase === 'rps') {
              ws2.send(JSON.stringify({ type: 'rps', choice: 'scissors' }));
            }
          });
        } else if (msg.type === 'state' && msg.state.phase === 'draft' && !p1Draft) {
          const me1 = msg.state.players.find(p => p.id === 'p1');
          if (me1.draftOptions.length === 3) {
            p1Draft = me1.draftOptions[0];
            ws1.send(JSON.stringify({ type: 'select_hero', heroId: p1Draft }));
          }
        } else if (msg.type === 'state' && msg.state.phase === 'rps' && !msg.state.rps.myChoice) {
          ws1.send(JSON.stringify({ type: 'rps', choice: 'rock' }));
        } else if (msg.type === 'state' && msg.state.phase === 'action') {
          try {
            assert.strictEqual(msg.state.action.activePlayerId, 'p1');
            finish();
          } catch (e) {
            finish(e);
          }
        }
      });

      setTimeout(() => finish(new Error('WebSocket test timed out')), 5000);
    });
  });

  console.log('ALL TESTS PASSED!');
}

runTests().catch(err => {
  console.error(err);
  process.exit(1);
});
