(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BINGSHA_HEROES = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const BOARD_MIN_X = -6;
  const BOARD_MAX_X = 6;
  const BOARD_MAX_Z = 1;

  const HEROES = [
    {
      id: 'shield',
      name: '盾兵',
      title: '铁壁守卫',
      hp: 6,
      tier: 'standard',
      color: '#38bdf8',
      icon: 'shield',
      startOffset: 0,
      startZ: 0,
      baseSpeed: 1,
      step1Skill: 'pickup_blade',
      step1Label: '拾刀',
      role: '防御 · 博弈',
      skills: [
        {
          id: 'pickup_blade',
          name: '拾刀',
          type: 'locked',
          desc: '锁定技，行动第一步必须拿刀（伤害2）。'
        },
        {
          id: 'raise_shield',
          name: '抬盾',
          type: 'limited',
          desc: '限定技，将武器换成8血护盾，普攻伤害变为1；护盾被破坏后换回枪（远程伤害2）并获得【举盾】。'
        },
        {
          id: 'hold_shield',
          name: '举盾',
          type: 'limited',
          desc: '限定技（抬盾破盾后解锁），将枪换成4血护盾，普攻伤害变为1；盾破后换回枪。'
        },
        {
          id: 'block_duel',
          name: '格挡',
          type: 'gamble',
          desc: '博弈技，濒死时与击杀者进行石头剪刀布博弈，赢了血量变为1，输了直接死亡。'
        }
      ]
    },
    {
      id: 'grenadier',
      name: '手雷兵',
      title: '爆破专家',
      hp: 10,
      tier: 'standard',
      color: '#f97316',
      icon: 'grenade',
      startOffset: -2,
      startZ: 0,
      baseSpeed: 1,
      step1Skill: 'pickup_grenade',
      step1Label: '拾取手雷',
      role: '范围 · 击退',
      skills: [
        {
          id: 'distance',
          name: '距离',
          type: 'passive',
          desc: '被动，开局直接在己方后撤2格（-2/+2）位置出现。'
        },
        {
          id: 'grenade',
          name: '手榴弹',
          type: 'locked',
          desc: '锁定技，第一步拾取手雷；可投掷0~2距离，爆炸半径1，范围内敌方受2伤，友方受1伤。'
        },
        {
          id: 'c4_pack',
          name: '炸药包',
          type: 'limited',
          desc: '限定技，从自身引爆，将自己往一个方向炸退1格并掉1血；敌人往反方向炸退1格并掉2血。'
        }
      ]
    },
    {
      id: 'katana',
      name: '武士刀兵',
      title: '居合斩者',
      hp: 10,
      tier: 'standard',
      color: '#ef4444',
      icon: 'katana',
      startOffset: 0,
      startZ: 0,
      baseSpeed: 1,
      step1Skill: 'pickup_blade',
      step1Label: '拾刀',
      role: '近战 · 爆发',
      skills: [
        {
          id: 'pickup_blade',
          name: '拾刀',
          type: 'locked',
          desc: '锁定技，行动第一步必须拿刀（基础伤害2）。'
        },
        {
          id: 'draw_katana',
          name: '拔刀',
          type: 'damage',
          desc: '伤害技，将武器换为武士刀，近战伤害为4，可攻击3次；用完自动切回枪（远程伤害2）。'
        }
      ]
    },
    {
      id: 'pistol',
      name: '手枪兵',
      title: '绝命枪手',
      hp: 10,
      tier: 'standard',
      color: '#eab308',
      icon: 'pistol',
      startOffset: 0,
      startZ: 0,
      baseSpeed: 1,
      step1Skill: 'pickup_gun',
      step1Label: '拾枪',
      role: '蓄力 · 斩杀',
      skills: [
        {
          id: 'pickup_gun',
          name: '拾枪',
          type: 'locked',
          desc: '锁定技，行动第一步必须拿枪（远程伤害2）。'
        },
        {
          id: 'one_shot',
          name: '一枪',
          type: 'damage',
          desc: '伤害技，上膛3次打出一枪秒杀（有格挡武器/护盾则仅破盾）；上膛5次直接让1人消失（最高优先级）；上膛7次让除自己外所有人消失。'
        }
      ]
    },
    {
      id: 'medic',
      name: '医疗兵',
      title: '战地医师',
      hp: 8,
      tier: 'standard',
      color: '#22c55e',
      icon: 'medic',
      startOffset: 0,
      startZ: 0,
      baseSpeed: 1,
      step1Skill: 'pickup_medkit',
      step1Label: '提箱',
      role: '回复 · 续航',
      skills: [
        {
          id: 'pickup_medkit',
          name: '提箱',
          type: 'locked',
          desc: '锁定技，第一步拿医疗箱，近战伤害1血。'
        },
        {
          id: 'take_medicine',
          name: '吃药',
          type: 'damage',
          desc: '伤害技，使己方一名单位（1v1为自己）回复2血。'
        },
        {
          id: 'injection',
          name: '打针',
          type: 'limited',
          desc: '限定技，使己方一名单位（1v1为自己）直接回满血。'
        }
      ]
    },
    {
      id: 'airstrike',
      name: '空袭兵',
      title: '低空突袭',
      hp: 8,
      tier: 'standard',
      color: '#06b6d4',
      icon: 'jetpack',
      startOffset: 0,
      startZ: 0,
      baseSpeed: 1,
      maxZ: 1,
      step1Skill: 'takeoff',
      step1Label: '起飞',
      role: '制空 · 禁疗',
      skills: [
        {
          id: 'takeoff',
          name: '起飞',
          type: 'locked',
          desc: '锁定技，第一步必须飞起来至高度1 (x, 1)。'
        },
        {
          id: 'elbow_strike',
          name: '肘击',
          type: 'damage',
          desc: '伤害技，伤害1血，攻击距离1（可打击同格及相邻地面/低空目标）。'
        },
        {
          id: 'grievous_wound',
          name: '重伤',
          type: 'passive',
          desc: '被动，被自己攻击的敌人2回合内所有治疗或回血量-1。'
        }
      ]
    },
    {
      id: 'mg',
      name: '机枪兵',
      title: '火力压制',
      hp: 10,
      tier: 'standard',
      color: '#f59e0b',
      icon: 'minigun',
      startOffset: 0,
      startZ: 0,
      baseSpeed: 1,
      step1Skill: 'pickup_mg',
      step1Label: '拿机枪',
      role: '远程 · 连胜',
      skills: [
        {
          id: 'pickup_mg',
          name: '拿机枪',
          type: 'locked',
          desc: '锁定技，第一步必须拿机枪。'
        },
        {
          id: 'spin_up',
          name: '预热',
          type: 'damage',
          desc: '伤害技，只有预热后才能射击；预热后只要不断连胜每次射击3点伤害，连胜中断需重新预热。'
        }
      ]
    },
    {
      id: 'combo',
      name: '连击兵',
      title: '斗气连斩',
      hp: 10,
      tier: 'standard',
      color: '#ec4899',
      icon: 'fist',
      startOffset: 0,
      startZ: 0,
      baseSpeed: 1,
      step1Skill: null,
      role: '近战 · 滚雪球',
      skills: [
        {
          id: 'punch',
          name: '拳击',
          type: 'damage',
          desc: '伤害技，近战伤害1血。'
        },
        {
          id: 'combo_streak',
          name: '连击',
          type: 'damage',
          desc: '伤害技，只要一直赢，每赢一局猜拳（无论执行什么行动）攻击伤害+1，输掉则重置。'
        }
      ]
    },
    {
      id: 'berserker',
      name: '敢死队',
      title: '背水死士',
      hp: 11,
      tier: 'standard',
      color: '#dc2626',
      icon: 'skull',
      startOffset: 0,
      startZ: 0,
      baseSpeed: 1,
      step1Skill: 'pickup_berserker_gun',
      step1Label: '拾枪',
      role: '卖血 · 狂暴',
      skills: [
        {
          id: 'pickup_berserker_gun',
          name: '拾枪',
          type: 'locked',
          desc: '锁定技，第一步必须先拿枪，此枪基础远程伤害为1血。'
        },
        {
          id: 'blood_trail',
          name: '血迹',
          type: 'passive',
          desc: '被动，每损失2点生命值，攻击伤害+1。'
        }
      ]
    },
    {
      id: 'engineer',
      name: '工程师',
      title: '阵地技师',
      hp: 6,
      tier: 'standard',
      color: '#fbbf24',
      icon: 'wrench',
      startOffset: 0,
      startZ: 0,
      baseSpeed: 1,
      step1Skill: null,
      role: '召唤 · 防守',
      skills: [
        {
          id: 'starter_kit',
          name: '基本套装',
          type: 'passive',
          desc: '被动，开局自带1层护盾与1座炮台（自带基础扳手/手枪1点伤害）。'
        },
        {
          id: 'build_shield',
          name: '造盾',
          type: 'damage',
          desc: '伤害技，为自己（或队友）加1层护盾，每层抵挡1次伤害，最多2层。'
        },
        {
          id: 'build_turret',
          name: '炮台',
          type: 'damage',
          desc: '伤害技，建造炮台（最多3座），每局高优先级自动攻击敌人1血，可被攻击摧毁。'
        },
        {
          id: 'time_bomb',
          name: '定时炸弹',
          type: 'limited',
          desc: '限定技，安放在一名敌人身上，之后可随时免费引爆造成3点伤害。'
        }
      ]
    },
    {
      id: 'swift',
      name: '迅捷兵',
      title: '疾风尖兵',
      hp: 8,
      tier: 'standard',
      color: '#14b8a6',
      icon: 'bolt',
      startOffset: 0,
      startZ: 0,
      baseSpeed: 2,
      step1Skill: 'pickup_blade',
      step1Label: '拾刀',
      role: '高机动 · 突进',
      skills: [
        {
          id: 'speed_passive',
          name: '速度',
          type: 'passive',
          desc: '被动，速度+1（每次移动最多可移动2格）。'
        },
        {
          id: 'pickup_blade',
          name: '拾刀',
          type: 'locked',
          desc: '锁定技，行动第一步必须拿刀（近战伤害2）。'
        }
      ]
    },
    {
      id: 'scholar',
      name: '学者',
      title: '战术通晓',
      hp: 8,
      tier: 'standard',
      color: '#a855f7',
      icon: 'book',
      startOffset: 0,
      startZ: 0,
      baseSpeed: 1,
      step1Skill: 'pickup_gun',
      step1Label: '拾枪',
      role: '复制 · 全能',
      skills: [
        {
          id: 'pickup_gun',
          name: '拾枪',
          type: 'locked',
          desc: '锁定技，开局第一步必须拿枪（远程伤害2）。'
        },
        {
          id: 'learn_skill',
          name: '学习',
          type: 'damage',
          desc: '伤害技，可学习其他英雄除锁定技以外的技能（可叠加多个）。'
        }
      ]
    },
    {
      id: 'sagittarius',
      name: '射手座',
      title: '星穹神射',
      hp: 6,
      tier: 'zodiac',
      upgradeOf: '手雷兵',
      color: '#818cf8',
      icon: 'bow',
      startOffset: -2,
      startZ: 0,
      baseSpeed: 1,
      maxZ: 1,
      step1Skill: 'pickup_bow',
      step1Label: '拾弓',
      role: '星座 · 超远程',
      skills: [
        {
          id: 'distance',
          name: '距离',
          type: 'passive',
          desc: '被动，开局直接在己方后撤2格（-2/+2）位置出现。'
        },
        {
          id: 'pickup_bow',
          name: '拾弓',
          type: 'locked',
          desc: '锁定技，开局第一步必须先拿弓。'
        },
        {
          id: 'divine_shot',
          name: '神射',
          type: 'damage',
          desc: '伤害技，全图远程射击，伤害为 1 + 与目标相隔距离（位于Z1或飞升后计算高度+距离）。'
        },
        {
          id: 'ascend',
          name: '飞升',
          type: 'passive',
          desc: '被动，当有敌人与你水平距离≤1且你在地面时，自动飞升至空中(z=1)，神射伤害计算高度+距离。'
        }
      ]
    },
    {
      id: 'taurus',
      name: '金牛座',
      title: '黄金圣壁',
      hp: 6,
      tier: 'zodiac',
      upgradeOf: '盾兵',
      color: '#facc15',
      icon: 'bull',
      startOffset: 0,
      startZ: 0,
      baseSpeed: 1,
      step1Skill: null,
      role: '星座 · 绝对防御',
      skills: [
        {
          id: 'punch',
          name: '拳击',
          type: 'damage',
          desc: '近战伤害1血。'
        },
        {
          id: 'golden_armor',
          name: '金甲',
          type: 'passive',
          desc: '被动，受到的所有伤害除以2（保留0.5血精度）。'
        },
        {
          id: 'golden_shield',
          name: '金盾',
          type: 'limited',
          desc: '拥有6个金盾，可随时免费激活，为自己（或任意角色）抵挡下一次伤害。'
        }
      ]
    },
    {
      id: 'scorpio',
      name: '天蝎座',
      title: '穹顶剧毒',
      hp: 4,
      tier: 'zodiac',
      upgradeOf: '空袭兵',
      color: '#c026d3',
      icon: 'scorpion',
      startOffset: 0,
      startZ: 1,
      baseSpeed: 1,
      maxZ: 1,
      step1Skill: 'scorpion_tail',
      step1Label: '蝎尾',
      role: '星座 · 制空毒伤',
      skills: [
        {
          id: 'sky_flight',
          name: '飞天',
          type: 'passive',
          desc: '被动，开局直接飞在空中 (0, 1)。'
        },
        {
          id: 'scorpion_tail',
          name: '蝎尾',
          type: 'locked',
          desc: '锁定技，第一步亮出蝎尾，可从空中向下蛰刺（水平距离≤1，无视1格高度差），伤害1血。'
        },
        {
          id: 'venom',
          name: '剧毒',
          type: 'damage',
          desc: '伤害技，被攻击过的敌人中毒，每回合结束血量-1；自身死亡后毒伤+1。'
        }
      ]
    },
    {
      id: 'gemini',
      name: '双子座',
      title: '双生幻影',
      hp: 3,
      twinHp: 3,
      tier: 'zodiac',
      upgradeOf: '迅捷兵',
      color: '#34d399',
      icon: 'gemini',
      startOffset: 0,
      startZ: 0,
      baseSpeed: 2,
      step1Skill: null,
      role: '星座 · 双体分控',
      skills: [
        {
          id: 'twin_bodies',
          name: '双子',
          type: 'passive',
          desc: '被动，操控两个3血身体（双子A/B），赢一次可操控其中1个行动1次，各伤害1、速度2。'
        },
        {
          id: 'converge',
          name: '聚合',
          type: 'limited',
          desc: '限定技，当其中一个身体被打至濒死时，双体合二为一，血量为存活者+2，伤害变为2，速度-1。'
        }
      ]
    }
  ];

  // Learnable skills catalog for Scholar (non-locked skills from all heroes)
  const LEARNABLE_SKILLS = [
    { id: 'raise_shield', heroId: 'shield', name: '抬盾', desc: '限定技：获得8血盾，攻变1；破盾换枪并获举盾。' },
    { id: 'block_duel', heroId: 'shield', name: '格挡', desc: '博弈技：濒死时与击杀者猜拳，赢则变1血。' },
    { id: 'c4_pack', heroId: 'grenadier', name: '炸药包', desc: '限定技：自身引爆退1格掉1血，敌方反方向退1格掉2血。' },
    { id: 'draw_katana', heroId: 'katana', name: '拔刀', desc: '换为武士刀（近战4伤，可攻3次），用完切回枪。' },
    { id: 'one_shot', heroId: 'pistol', name: '一枪', desc: '可上膛：3次秒杀/破盾，5次抹除1人，7次清场。' },
    { id: 'take_medicine', heroId: 'medic', name: '吃药', desc: '回复自己2点血量。' },
    { id: 'injection', heroId: 'medic', name: '打针', desc: '限定技：直接回满血量。' },
    { id: 'grievous_wound', heroId: 'airstrike', name: '重伤', desc: '被动：攻击敌人使其2回合内回血-1。' },
    { id: 'spin_up', heroId: 'mg', name: '预热', desc: '预热后连胜期间远程伤害提升至3。' },
    { id: 'combo_streak', heroId: 'combo', name: '连击', desc: '每连胜1局猜拳，伤害+1。' },
    { id: 'blood_trail', heroId: 'berserker', name: '血迹', desc: '被动：每损失2血伤害+1。' },
    { id: 'build_shield', heroId: 'engineer', name: '造盾', desc: '加1层抵伤护盾（最多2层）。' },
    { id: 'build_turret', heroId: 'engineer', name: '炮台', desc: '造1座每局高优打1血的炮台（最多3座）。' },
    { id: 'time_bomb', heroId: 'engineer', name: '定时炸弹', desc: '限定技：安放炸弹并随时免费引爆造3伤。' },
    { id: 'speed_passive', heroId: 'swift', name: '速度', desc: '被动：移动速度+1。' },
    { id: 'divine_shot', heroId: 'sagittarius', name: '神射', desc: '远程攻击附加与目标的距离加成。' },
    { id: 'golden_armor', heroId: 'taurus', name: '金甲', desc: '被动：受到伤害减半。' },
    { id: 'golden_shield', heroId: 'taurus', name: '金盾', desc: '获得2个可随时激活的金盾（学习版）。' },
    { id: 'venom', heroId: 'scorpio', name: '剧毒', desc: '攻击附加每回合-1血的中毒状态。' }
  ];

  const HERO_MAP = {};
  HEROES.forEach(function (h) {
    HERO_MAP[h.id] = h;
  });

  const LEARNABLE_MAP = {};
  LEARNABLE_SKILLS.forEach(function (s) {
    LEARNABLE_MAP[s.id] = s;
  });

  return {
    BOARD_MIN_X: BOARD_MIN_X,
    BOARD_MAX_X: BOARD_MAX_X,
    BOARD_MAX_Z: BOARD_MAX_Z,
    HEROES: HEROES,
    HERO_MAP: HERO_MAP,
    LEARNABLE_SKILLS: LEARNABLE_SKILLS,
    LEARNABLE_MAP: LEARNABLE_MAP
  };
});
