/* ==========================================================================
 * mem-loop 极简业务底座 (window.DSH_ORG_V2)
 * 设计准则：把一切架构复杂性藏进水下，界面只说大白话、只留最小操作成本
 * ========================================================================== */
(function () {
  'use strict';

  var D = window.DSH;
  if (!D) return;
  var E = D.esc;
  var I = D.icon;

  var PROFILE_KEY = 'org.role-profile.v3';
  var PACK_STATE_KEY = 'org.pack-state.v3';
  var SEDIMENT_KEY = 'org.sediment-log.v3';

  var ROLES = [
    {
      id: 'hr',
      name: '人事 HR',
      shortLabel: '人事 HR',
      department: '人事行政部',
      pain: '筛简历、催入职材料',
      recommendedPacks: ['pack-hr-recruit', 'pack-hr-onboard'],
      heroHint: '直接把简历拖进来，或点下方卡片开始'
    },
    {
      id: 'admin',
      name: '行政同事',
      shortLabel: '行政同事',
      department: '人事行政部',
      pain: '整会议纪要、催待办、答休假差旅',
      recommendedPacks: ['pack-admin-meeting', 'pack-admin-policy'],
      heroHint: '把会议录音或记录发给我，自动拆出待办和负责人'
    },
    {
      id: 'mall',
      name: '商城客服与运营',
      shortLabel: '商城运营',
      department: '商城项目组',
      pain: '答买家商品问题、守住赔付底线不外泄',
      recommendedPacks: ['pack-mall-service'],
      heroHint: '公开商品参数直接回买家，内部赔付底线绝不外露'
    },
    {
      id: 'manager',
      name: '团队主管',
      shortLabel: '团队主管',
      department: '全公司总览',
      pain: '看各部门帮手省了多少时间、还有哪些活能交给 AI',
      recommendedPacks: ['pack-hr-recruit', 'pack-admin-meeting', 'pack-mall-service'],
      heroHint: '随时在「待我确认」切换查看团队省时总览'
    }
  ];

  var SCALES = ['50人以内', '200人团队', '500人以上'];

  var CAPABILITY_PACKS = [
    {
      id: 'pack-hr-recruit',
      name: '招聘筛简历帮手',
      pilot: '人事',
      department: '人事行政部',
      owner: '周宁',
      level: '熟练帮手',
      nextLevel: '自动发邀约',
      trustStreak: 15,
      trustTarget: 15,
      savedHoursWeek: 14.5,
      accuracy: '94%',
      appId: 'recruitment-suite',
      agentId: 'recruiter',
      version: 'v1.3',
      icon: 'users-outline',
      tone: 'purple',
      background: '每天自动从招聘邮箱收简历、按岗位要求打分并标出简历原文；每天 10:00 发钉钉卡片等你拍板。',
      grounding: {
        memories: [
          '优先看有没有完整的项目落地经验（周宁平时的筛人习惯）'
        ],
        wikis: [
          { title: '产品经理与核心岗位招聘要求', perm: 'restricted', permLabel: '仅人事与主管可见' }
        ]
      },
      methods: [
        '每条推荐理由都在简历里标出原文位置，简历没写的统一标“待面试核实”，绝不瞎编',
        '按“专业能力 + 项目经验 + 年限匹配 + 沟通协作”综合打分排序',
        '面试邀约和淘汰通知先生成草稿，等你点确认后再发给候选人'
      ],
      surfaces: {
        boardName: '候选人打分与简历台账',
        boardUrl: 'application-run.html?app=recruitment-suite',
        schedule: '每个工作日 10:00 自动推送',
        imChannel: '钉钉卡片通知',
        imTitle: '今日筛完 36 份简历，推荐 3 人进初试',
        imBody: '赵明（92分）、许宁（87分）、唐悦（84分），点开可直接核对简历原文。',
        apiMcp: '已连接招聘邮箱与钉钉'
      },
      metrics: ['本周帮省 14.5 小时', '最近 15 次推荐你全部直接通过']
    },
    {
      id: 'pack-hr-onboard',
      name: '新员工入职准备帮手',
      pilot: '人事',
      department: '人事行政部',
      owner: '周宁',
      level: '熟练帮手',
      nextLevel: '自动提醒',
      trustStreak: 9,
      trustTarget: 15,
      savedHoursWeek: 6.5,
      accuracy: '98%',
      appId: 'onboarding-suite',
      agentId: 'onboarding',
      version: 'v1.1',
      icon: 'user-outline',
      tone: 'green',
      background: '新人入职前 3 天自动核对身份证、学历材料和办公电脑准备情况，生成第一周带教安排发给导师。',
      grounding: {
        memories: [
          '入职日期变动时，第一时间同步给 IT 和直属导师'
        ],
        wikis: [
          { title: '新员工入职办理指南', perm: 'public', permLabel: '可直接发给新员工' }
        ]
      },
      methods: [
        '入职前 3 天自动检查材料齐不齐，缺件自动写好温和的补交提醒草稿',
        '按岗位自动通知 IT 准备电脑和账号，通知导师确认首周 5 天安排'
      ],
      surfaces: {
        boardName: '新员工入职核对台账',
        boardUrl: 'application-run.html?app=onboarding-suite',
        schedule: '每周四下午自动检查下周入职名单',
        imChannel: '企业微信卡片提醒',
        imTitle: '下周 2 位新同事入职：电脑已备好，1 份学位证待补交',
        imBody: '林小满（周一到岗）全部就绪；苏澄还缺学位证明扫描件。',
        apiMcp: '已连接企业微信'
      },
      metrics: ['本周帮省 6.5 小时', '入职材料齐套率 98%']
    },
    {
      id: 'pack-admin-meeting',
      name: '会议纪要与催办帮手',
      pilot: '行政',
      department: '人事行政部',
      owner: '刘洋',
      level: '熟练帮手',
      nextLevel: '自动催办',
      trustStreak: 11,
      trustTarget: 15,
      savedHoursWeek: 11.0,
      accuracy: '93%',
      appId: 'admin-meeting-suite',
      agentId: 'secretary',
      version: 'v1.2',
      icon: 'checklist-outline',
      tone: 'blue',
      background: '开完会自动把录音牌或会议记录变成「拍板结论 + 待办清单」，到期前一天在企微上自动发卡片催负责人。',
      grounding: {
        memories: [
          '每条待办必须写清具体负责人和截止日期，会上没定下来的单独提醒我补齐'
        ],
        wikis: [
          { title: '会议室录音工牌原声记录', perm: 'restricted', permLabel: '仅参会同事可听回放' }
        ]
      },
      methods: [
        '自动把会议内容拆成「已定结论」和「待办事项」，每条附上录音时间点方便回听',
        '没定下负责人的待办单独标黄提醒你指派，绝不乱猜',
        '截止前 1 天自动生成企微催办卡片，你点一下就发给对方'
      ],
      surfaces: {
        boardName: '会议纪要与待办催办台账',
        boardUrl: 'application-run.html?app=admin-meeting-suite',
        schedule: '每天 09:15 自动检查今日到期待办',
        imChannel: '企业微信催办卡片',
        imTitle: '今日周会拆出 6 项待办，其中 2 项还没定负责人',
        imBody: '「更新入职材料清单」「核对三楼会议室设备」待指定负责人，点此直接指派。',
        apiMcp: '已连接会议录音工牌与企微'
      },
      metrics: ['本周帮省 11 小时', '会议待办按时完成率 93%']
    },
    {
      id: 'pack-mall-service',
      name: '商城售后与商品答疑帮手',
      pilot: '商城',
      department: '商城项目组',
      owner: '林悦',
      level: '熟练帮手',
      nextLevel: '常规售后直回',
      trustStreak: 10,
      trustTarget: 15,
      savedHoursWeek: 18.5,
      accuracy: '95%',
      appId: 'mall-service-suite',
      agentId: 'mall-agent',
      version: 'v1.1',
      icon: 'shield-outline',
      tone: 'orange',
      background: '买家问材质保修直接引用公开说明回答；遇到外箱破损索赔，内部参考赔付底线给客服出方案，绝不把内部底价漏给买家。',
      grounding: {
        memories: [
          '先安抚买家情绪并给20元关怀券方案，绝不向买家透露内部成本价和最高赔付比例'
        ],
        wikis: [
          { title: '商城商品规格与公开保修说明', perm: 'public', permLabel: '可直接发给买家看' },
          { title: '内部客诉赔付底线与成本表', perm: 'internal', permLabel: '仅内部参考 · 严禁发给买家' }
        ]
      },
      methods: [
        '买家问承重、尺寸、保修期：直接引用《公开保修说明》原文秒回',
        '买家因快递外箱挤压索赔：内部查底线表建议发 20 元券，对外回复自动抹掉“成本价 460 元 / 最高赔 15%”等内部敏感词',
        '买家要求退赔现金超过 100 元：自动挂起转交客服主管拍板'
      ],
      surfaces: {
        boardName: '商城售后问答与防泄密工作台',
        boardUrl: 'application-run.html?app=mall-service-suite',
        schedule: '全天实时帮客服写回复草稿',
        imChannel: '企微客服侧边栏 & 主管提醒卡',
        imTitle: '订单 #M20261128 快递外箱挤压补偿草稿已写好',
        imBody: '建议发放 20 元无门槛券（已自动隐去内部最高赔付上限），点此确认发送。',
        apiMcp: '已连接商城客服工作台'
      },
      metrics: ['本周帮省 18.5 小时', '内部底价与赔付底线 0 泄露']
    },
    {
      id: 'pack-personal-weekly',
      name: '我的周五总结整理习惯',
      pilot: '个人',
      department: '仅自己可见（张帆）',
      owner: '张帆',
      level: '个人帮手',
      nextLevel: '分享给部门',
      trustStreak: 6,
      trustTarget: 10,
      savedHoursWeek: 3.5,
      accuracy: '91%',
      appId: 'admin-meeting-suite',
      agentId: 'secretary',
      version: 'v0.9',
      icon: 'sparkle',
      tone: 'blue',
      isPersonal: true,
      background: '我平时按「本周结果 → 卡点风险 → 下周需协调事项」三段写周报的好用习惯，可一键隐去私人名字分享给部门同事。',
      grounding: {
        memories: [
          '汇报喜欢先写 3 句核心结果，再列延期风险'
        ],
        wikis: [
          { title: '我的平时周会随手记（含私聊记录）', perm: 'restricted', permLabel: '个人私密 · 分享时自动抹除' }
        ]
      },
      methods: [
        '按「拿到结果 → 卡点风险 → 需要谁帮忙」三段整理，不写空话套话',
        '延期超过 3 天的事自动标黄提醒'
      ],
      surfaces: {
        boardName: '会议纪要与待办催办台账',
        boardUrl: 'application-run.html?app=admin-meeting-suite',
        schedule: '每周五 16:30 自动提醒',
        imChannel: '工作台提醒',
        imTitle: '已帮你把本周 3 场会汇总成周五总结草稿',
        imBody: '按你习惯的三段式整理好了，点开看一眼就能发。',
        apiMcp: '个人习惯'
      },
      metrics: ['每周帮我省 3.5 小时', '分享后预计帮部门同事周省 9.5 小时']
    }
  ];

  var UNLIT_ROSTER_SLOTS = [
    {
      id: 'slot-hr-schedule',
      pilot: '人事',
      name: '约面试时间帮手',
      targetLevel: '可一键启用',
      estHoursMonth: 26,
      summary: '自动凑齐面试官和候选人都有空的时间段，发日历邀请。',
      templatePackId: 'pack-hr-recruit'
    },
    {
      id: 'slot-admin-travel',
      pilot: '行政',
      name: '出差机酒核对帮手',
      targetLevel: '可一键启用',
      estHoursMonth: 18,
      summary: '按公司差旅标准帮同事看机票酒店超没超标（不碰财务打款）。',
      templatePackId: 'pack-admin-policy'
    },
    {
      id: 'slot-mall-return',
      pilot: '商城',
      name: '退换货登记帮手',
      targetLevel: '可一键启用',
      estHoursMonth: 42,
      summary: '按快递单号自动核对退货状态，整理每日买家高频新问题。',
      templatePackId: 'pack-mall-service'
    }
  ];

  function defaultProfile() {
    return {
      roleId: 'hr',
      scale: '200人团队',
      onboardingExpanded: false,
      onboardingCompleted: true
    };
  }

  function getProfile() {
    try {
      var parsed = JSON.parse(D.read(PROFILE_KEY, 'null'));
      if (parsed && typeof parsed === 'object' && parsed.roleId) {
        return Object.assign(defaultProfile(), parsed);
      }
    } catch (e) { /* ignore */ }
    return defaultProfile();
  }

  function saveProfile(patch) {
    var next = Object.assign(getProfile(), patch || {});
    D.save(PROFILE_KEY, JSON.stringify(next));
    return next;
  }

  function getRole(roleId) {
    var target = roleId || getProfile().roleId;
    return ROLES.filter(function (r) { return r.id === target; })[0] || ROLES[0];
  }

  function getPackState() {
    var fallback = {
      l4Promoted: {},
      desensitizedPublished: {},
      litSlots: {},
      customPacks: []
    };
    try {
      var parsed = JSON.parse(D.read(PACK_STATE_KEY, 'null'));
      if (parsed && typeof parsed === 'object') {
        return Object.assign(fallback, parsed);
      }
    } catch (e) { /* ignore */ }
    return fallback;
  }

  function savePackState(mutator) {
    var st = getPackState();
    mutator(st);
    D.save(PACK_STATE_KEY, JSON.stringify(st));
    return st;
  }

  function getAllPacks() {
    var st = getPackState();
    var custom = Array.isArray(st.customPacks) ? st.customPacks : [];
    return custom.concat(CAPABILITY_PACKS).map(function (p) {
      var copy = JSON.parse(JSON.stringify(p));
      if (st.l4Promoted[copy.id]) {
        copy.level = '自动值守中';
        copy.l4Active = true;
      }
      if (st.desensitizedPublished[copy.id]) {
        copy.sharedToDept = true;
        copy.level = '部门共享帮手';
        copy.department = '人事行政部（张帆分享）';
      }
      return copy;
    });
  }

  function getPackById(id) {
    var all = getAllPacks();
    return all.filter(function (p) { return p.id === id || p.appId === id || p.agentId === id; })[0] || all[0];
  }

  function promotePackToL4(packId) {
    savePackState(function (st) {
      st.l4Promoted[packId] = { at: new Date().toISOString() };
    });
    addSediment('开启自动发送', '「招聘筛简历帮手」已开启 85 分以上自动发面试邀请', '已生效');
  }

  function revokePackL4(packId) {
    savePackState(function (st) {
      delete st.l4Promoted[packId];
    });
    addSediment('改回每次先问我', '「招聘筛简历帮手」已改回每次发邀请前先由我确认', '已生效');
  }

  function publishDesensitizedPack(packId) {
    savePackState(function (st) {
      st.desensitizedPublished[packId] = {
        at: new Date().toISOString(),
        contributor: '张帆',
        savedDeptHours: 9.5
      };
    });
    addSediment('分享给同事', '张帆把个人总结习惯隐去私人聊天后分享给部门同事', '预计周省 9.5h');
  }

  function lightUpRosterSlot(slotId) {
    var slot = UNLIT_ROSTER_SLOTS.filter(function (s) { return s.id === slotId; })[0];
    if (!slot) return null;
    savePackState(function (st) {
      st.litSlots[slotId] = { at: new Date().toISOString() };
    });
    addSediment('启用新帮手', '启用了「' + slot.name + '」（预计每月省 ' + slot.estHoursMonth + ' 小时）', slot.pilot);
    return slot;
  }

  function registerCreatedPack(packRecord) {
    savePackState(function (st) {
      if (!Array.isArray(st.customPacks)) st.customPacks = [];
      st.customPacks = st.customPacks.filter(function (x) { return x.id !== packRecord.id; });
      st.customPacks.unshift(packRecord);
    });
    addSediment('添了新帮手', '创建并启用了「' + packRecord.name + '」', packRecord.pilot || '新帮手');
  }

  function getSediments() {
    var seeds = [
      { id: 'sed-1', layer: '新记住的规矩', title: '筛简历推荐理由必须标出原文在哪一段，没写的标“待面试核实”', tag: '已照做', time: '今天 10:42' },
      { id: 'sed-2', layer: '省时记录', title: '招聘筛简历帮手连续 15 次结果你都直接通过，可开启自动发初试邀请', tag: '省时提示', time: '今天 09:50' }
    ];
    try {
      var custom = JSON.parse(D.read(SEDIMENT_KEY, '[]') || '[]');
      if (Array.isArray(custom)) return custom.concat(seeds);
    } catch (e) { /* ignore */ }
    return seeds;
  }

  function addSediment(layer, title, tag) {
    try {
      var list = JSON.parse(D.read(SEDIMENT_KEY, '[]') || '[]');
      if (!Array.isArray(list)) list = [];
      var now = new Date();
      var t = '刚刚 ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      list.unshift({ id: 'sed-' + Date.now(), layer: layer, title: title, tag: tag || '已记住', time: t });
      D.save(SEDIMENT_KEY, JSON.stringify(list.slice(0, 30)));
    } catch (e) { /* ignore */ }
  }

  function levelBadge(level, extraText) {
    var text = extraText || (level === 'L4' || level === '自动值守中' ? '自动干活中' : level === 'L2' || level === '个人帮手' ? '个人习惯' : '帮你干活中');
    var cls = (level === 'L4' || level === '自动值守中') ? 'v3-level-L4' : 'v3-level-L3';
    return '<span class="v3-level-badge ' + cls + '">' + E(text) + '</span>';
  }

  function permBadge(perm, customLabel) {
    var cls = perm === 'public' ? 'v3-perm-public' : perm === 'internal' ? 'v3-perm-internal' : 'v3-perm-restricted';
    var def = perm === 'public' ? '允许直接对外引用' : perm === 'internal' ? '仅内部参考 · 不对外展示' : '仅本部门授权角色可见';
    var clean = String(customLabel || def).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]\s*/gu, '');
    return '<span class="v3-perm-badge ' + cls + '">' + E(clean) + '</span>';
  }

  function renderFourLayerPackHtml(pack) {
    var p = pack || CAPABILITY_PACKS[0];
    return (
      '<div class="v3-pack-four-layers" data-v3-pack-inspector="' + E(p.id) + '">' +
        '<div class="v3-layer-box">' +
          '<div class="v3-layer-head"><span class="v3-layer-num">' + I('checklist-outline', 14) + '<span>执行规则与边界</span></span></div>' +
          '<ul class="v3-layer-list">' +
            (p.methods || []).map(function (m) { return '<li>' + E(m) + '</li>'; }).join('') +
          '</ul>' +
        '</div>' +
        '<div class="v3-layer-box">' +
          '<div class="v3-layer-head"><span class="v3-layer-num">' + I('browse-outline', 14) + '<span>关联资料与协作习惯</span></span></div>' +
          '<ul class="v3-layer-list">' +
            (p.grounding.memories || []).map(function (m) { return '<li>协作习惯：' + E(m) + '</li>'; }).join('') +
            (p.grounding.wikis || []).map(function (w) { return '<li>受控资料：《' + E(w.title) + '》 ' + permBadge(w.perm, w.permLabel) + '</li>'; }).join('') +
          '</ul>' +
        '</div>' +
        '<div class="v3-layer-box" style="grid-column:1 / -1">' +
          '<div class="v3-layer-head"><span class="v3-layer-num">' + I('send-outline', 14) + '<span>消息通知与结果交付</span></span><span style="font-size:12px;color:var(--v3-emerald);font-weight:600">' + E((p.metrics || [])[0] || '') + '</span></div>' +
          '<div class="v3-im-push-card">' +
            '<div class="v3-im-push-header"><span>' + E(p.surfaces.imChannel) + '</span><span>' + E(p.surfaces.schedule) + '</span></div>' +
            '<p class="v3-im-push-title">' + E(p.surfaces.imTitle) + '</p>' +
            '<p class="v3-im-push-body">' + E(p.surfaces.imBody) + '</p>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function openPackInspectorModal(packId) {
    var p = getPackById(packId);
    if (!p) return;
    var old = document.querySelector('.v3-pack-modal-shade');
    if (old) old.remove();
    var shade = document.createElement('div');
    shade.className = 'generic-shade v3-pack-modal-shade';
    shade.innerHTML =
      '<div class="generic-dialog" role="dialog" aria-modal="true" aria-label="' + E(p.name) + '" style="max-width:640px;width:92vw">' +
        '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:6px">' +
          '<div>' +
            '<h2 style="margin:0;font-size:18px">' + E(p.name) + '</h2>' +
            '<p style="margin:4px 0 0;font-size:13px;color:var(--v3-muted)">' + E(p.background) + '</p>' +
          '</div>' +
          '<button type="button" class="icon-button" data-v3-modal-close aria-label="关闭">' + I('close-outline', 18) + '</button>' +
        '</div>' +
        renderFourLayerPackHtml(p) +
        '<div class="dialog-actions" style="margin-top:12px">' +
          '<button type="button" class="btn" data-v3-modal-close>知道了</button>' +
          '<a class="btn btn-primary" href="' + E(p.surfaces.boardUrl) + '">打开工作台账 →</a>' +
        '</div>' +
      '</div>';
    shade.addEventListener('click', function (ev) {
      if (ev.target === shade || ev.target.closest('[data-v3-modal-close]')) shade.remove();
    });
    document.body.appendChild(shade);
  }

  function openDesensitizeModal(packId, onComplete) {
    var p = getPackById(packId || 'pack-personal-weekly');
    var old = document.querySelector('.v3-pack-modal-shade');
    if (old) old.remove();
    var shade = document.createElement('div');
    shade.className = 'generic-shade v3-pack-modal-shade';
    shade.innerHTML =
      '<div class="generic-dialog" role="dialog" aria-modal="true" aria-label="脱敏发布到企业应用" style="max-width:640px;width:92vw">' +
        '<h2 style="margin:0 0 6px">将个人应用脱敏发布至部门共享</h2>' +
        '<p style="margin:0 0 10px;font-size:13px;color:var(--v3-muted)">系统已自动过滤个人会话原文、具体人名与敏感数值，仅保留通用业务流转规则：</p>' +
        '<div class="v3-redact-diff">' +
          '<div class="v3-redact-col">' +
            '<strong>原始个人配置（仅保留在个人空间）</strong>' +
            '<p style="margin:6px 0 0">“每周五帮我汇总跟 <span class="v3-redact-strike">王总、李姐沟通的排期延期和82折底价</span>，按结果、风险、需协助三段发我。”</p>' +
          '</div>' +
          '<div class="v3-redact-col" style="border-color:rgba(5,150,105,0.35)">' +
            '<strong>脱敏后的部门应用规则（已去除个人隐私）</strong>' +
            '<p style="margin:6px 0 0">“按「本周核心结果 → 延期阻塞风险 → 跨部门需协调事项」三栏自动汇总部门周度复盘视图。”</p>' +
          '</div>' +
        '</div>' +
        '<p style="margin:6px 0 12px;font-size:12.5px;color:var(--v3-emerald);font-weight:600">发布后将标注创建人（张帆），供部门成员在「企业应用」中直接使用。</p>' +
        '<div class="dialog-actions">' +
          '<button type="button" class="btn" data-v3-modal-close>取消</button>' +
          '<button type="button" class="btn btn-primary" data-v3-confirm-desensitize="' + E(p.id) + '">确认发布到企业应用</button>' +
        '</div>' +
      '</div>';
    shade.addEventListener('click', function (ev) {
      if (ev.target === shade || ev.target.closest('[data-v3-modal-close]')) shade.remove();
      var confirmBtn = ev.target.closest('[data-v3-confirm-desensitize]');
      if (confirmBtn) {
        publishDesensitizedPack(confirmBtn.dataset.v3ConfirmDesensitize);
        shade.remove();
        if (D.toast) D.toast('已隐去私人信息并分享给部门同事！');
        if (typeof onComplete === 'function') onComplete();
        document.dispatchEvent(new CustomEvent('v3:pack-updated'));
      }
    });
    document.body.appendChild(shade);
  }

  function getActiveOnboardingRoleId() {
    try {
      var raw = D.read('dsh-replica.apple-onboarding.v1', 'null');
      if (!raw || raw === 'null') {
        raw = localStorage.getItem('ml-v3-lite:dsh-replica.apple-onboarding.v1') || localStorage.getItem('ml-v3:dsh-replica.apple-onboarding.v1') || 'null';
      }
      var prof = JSON.parse(raw);
      return prof && prof.roleId ? prof.roleId : '';
    } catch (e) {
      return '';
    }
  }

  function getActiveRoleDirectionLabel() {
    var roleId = getActiveOnboardingRoleId();
    if (roleId === 'hr') return '人事与招聘';
    if (roleId === 'admin') return '行政与督办';
    if (roleId === 'mall') return '商城与售后';
    if (roleId === 'manager') return '全公司总览';
    return '人事与招聘';
  }

  function getKmSummaryCounts(overrides) {
    var ov = overrides || {};
    var roleId = getActiveOnboardingRoleId();

    var libCount = ov.libCount;
    if (typeof libCount !== 'number') {
      try {
        var secRaw = D.read('dsh-replica.secondary.v3', 'null');
        if (!secRaw || secRaw === 'null') {
          secRaw = localStorage.getItem('ml-v3-lite:dsh-replica.secondary.v3') || localStorage.getItem('ml-v3:dsh-replica.secondary.v3') || 'null';
        }
        var sec = JSON.parse(secRaw) || {};
        var baseCount = 5;
        var seedNames = [
          '商城商品规格与公开售后库',
          '行政休假差旅与例会督办制度库',
          '人事招聘岗位 JD 与入职制度库',
          '商城客诉阶梯赔付内部底线库',
          '我的项目复盘与常用模板库'
        ];
        var extraCustom = Array.isArray(sec.knowledgeLibraries)
          ? sec.knowledgeLibraries.filter(function (item) {
              return Array.isArray(item) && item[0] && seedNames.indexOf(item[0]) < 0;
            }).length
          : 0;
        libCount = baseCount + extraCustom;
      } catch (e) {
        libCount = 5;
      }
    }

    var memTotal = ov.memTotal;
    var memReview = ov.memReview;
    if (typeof memReview !== 'number' || typeof memTotal !== 'number') {
      if (window.DSH_GLOBAL_MEMORY_V2 && typeof window.DSH_GLOBAL_MEMORY_V2.getCounts === 'function') {
        try {
          var liveMem = window.DSH_GLOBAL_MEMORY_V2.getCounts();
          if (liveMem && typeof liveMem.total === 'number') {
            memTotal = liveMem.total;
            memReview = typeof liveMem.review === 'number' ? liveMem.review : 0;
          }
        } catch (ignoreLiveMem) {}
      }
    }
    if (typeof memReview !== 'number' || typeof memTotal !== 'number') {
      try {
        var gm = JSON.parse(D.read('dsh-replica.global-memory.v2', '{}') || '{}');
        var overridesMap = gm.overrides || {};
        var forgotten = Array.isArray(gm.forgotten) ? gm.forgotten : [];
        var addedAll = Array.isArray(gm.added) ? gm.added : [];
        var activeShared = Array.isArray(gm.sharedRecords)
          ? gm.sharedRecords.filter(function (s) { return s && !s.revoked; }).length
          : 1;
        var seedStatuses = [
          { id: 'org-redline-1', status: 'confirmed' },
          { id: 'gm-4', status: 'pending' },
          { id: 'gm-6', status: 'conflict' },
          { id: 'gm-3', status: 'confirmed' },
          { id: 'gm-8', status: 'confirmed' },
          { id: 'gm-7', status: 'pending' },
          { id: 'gm-1', status: 'confirmed' },
          { id: 'gm-5', status: 'conflict' },
          { id: 'gm-2', status: 'confirmed' }
        ];
        var merged = addedAll.concat(seedStatuses).filter(function (it) {
          return forgotten.indexOf(it.id) < 0;
        }).map(function (it) {
          var o = overridesMap[it.id];
          return o && o.status ? { id: it.id, status: o.status } : it;
        });
        var wb = window.DSH_WORKBENCH;
        var extraOrg = wb && typeof wb.memories === 'function'
          ? (Math.min(11, wb.memories('enterprise').length) + Math.min(21, wb.memories('department').length))
          : 32;
        var extraProjPersonal = wb && typeof wb.memories === 'function'
          ? Math.min(17, Math.max(0, wb.memories('personal').length - 3))
          : 17;
        var wbForgotten = forgotten.filter(function (id) { return String(id).indexOf('wb-') === 0 || String(id).indexOf('shared-') === 0; }).length;
        memTotal = Math.max(0, merged.length + activeShared + extraOrg + extraProjPersonal - wbForgotten);
        memReview = merged.filter(function (it) { return it.status === 'pending' || it.status === 'conflict'; }).length;
      } catch (e2) {
        memTotal = 59;
        memReview = 4;
      }
    }

    var rawCount = ov.rawCount;
    if (typeof rawCount !== 'number') {
      try {
        var connV4 = JSON.parse(D.read('org.connectors-state.v4', 'null') || 'null');
        if (connV4 && connV4.channels && typeof connV4.channels === 'object') {
          rawCount = ['wecom', 'dingtalk', 'feishu', 'badge', 'localGateway', 'cloudMail'].filter(function (id) {
            var ch = connV4.channels[id];
            return Boolean(ch && ch.connected && ch.enabled);
          }).length;
        } else {
          rawCount = 4;
        }
      } catch (e3) {
        rawCount = 4;
      }
    }

    return {
      libCount: libCount,
      memTotal: memTotal,
      memReview: memReview,
      rawCount: rawCount
    };
  }

  function renderKmShellTop(opts) {
    var o = opts || {};
    var activeTab = o.activeTab || 'knowledge';
    var counts = getKmSummaryCounts(o.counts);
    var subtitle = o.subtitle || '统一管理团队业务资料、个人协作习惯与消息接入';
    var actionsHtml = o.actionsHtml || '';
    var memBadgeText = String(counts.memTotal);
    var memBadgeCls = '';

    function tab(tabKey, label, badgeHtml) {
      var active = activeTab === tabKey;
      return '<a class="km-seg-tab' + (active ? ' is-active' : '') + '" href="knowledge.html?tab=' + tabKey + '" data-km-tab="' + tabKey + '"' + (active ? ' aria-current="page"' : '') + '>' +
        '<span class="km-seg-label">' + label + '</span>' +
        badgeHtml +
      '</a>';
    }

    return (
      '<div class="km-shell-top">' +
        '<header class="km-top-header">' +
          '<div class="km-top-title-group">' +
            '<h1>资料与记忆</h1>' +
            '<p>' + E(subtitle) + '</p>' +
          '</div>' +
          (actionsHtml ? '<div class="km-top-actions">' + actionsHtml + '</div>' : '') +
        '</header>' +
        '<nav class="km-seg-bar" aria-label="资料与记忆主导航">' +
          tab('knowledge', '企业资料库', '<span class="km-seg-badge">' + counts.libCount + '</span>') +
          tab('memory', '企业记忆', '<span class="km-seg-badge' + memBadgeCls + '" data-km-memory-badge>' + E(memBadgeText) + '</span>') +
          tab('connectors', '消息与录音接入', '<span class="km-seg-badge" data-km-connectors-badge>' + counts.rawCount + '</span>') +
        '</nav>' +
      '</div>'
    );
  }

  function refreshKmConnectorBadges() {
    var nodes = document.querySelectorAll('[data-km-connectors-badge], [data-km-tab="connectors"] .km-seg-badge');
    if (!nodes.length) return;
    var count = getKmSummaryCounts().rawCount;
    nodes.forEach(function (node) {
      node.textContent = String(count);
    });
  }
  function refreshKmMemoryBadges() {
    var nodes = document.querySelectorAll('[data-km-memory-badge], [data-km-tab="memory"] .km-seg-badge');
    if (!nodes.length) return;
    var count = getKmSummaryCounts().memTotal;
    nodes.forEach(function (node) {
      node.textContent = String(count);
    });
  }
  function refreshKmLibraryBadges() {
    var nodes = document.querySelectorAll('[data-km-library-badge], [data-km-tab="knowledge"] .km-seg-badge');
    if (!nodes.length) return;
    var count = getKmSummaryCounts().libCount;
    nodes.forEach(function (node) {
      node.textContent = String(count);
    });
  }
  window.addEventListener('storage', function (ev) {
    if (!ev || !ev.key || ev.key.indexOf('dsh-replica.secondary.v3') >= 0) {
      refreshKmLibraryBadges();
    }
    if (!ev || !ev.key || ev.key.indexOf('org.connectors-state') >= 0) {
      refreshKmConnectorBadges();
    }
    if (!ev || !ev.key || ev.key.indexOf('dsh-replica.global-memory') >= 0) {
      refreshKmMemoryBadges();
    }
  });
  window.addEventListener('knowledge-data-change', refreshKmLibraryBadges);
  window.addEventListener('connectors-data-change', refreshKmConnectorBadges);
  window.addEventListener('memory-data-change', refreshKmMemoryBadges);

  window.DSH_ORG_V2 = {
    ROLES: ROLES,
    SCALES: SCALES,
    UNLIT_ROSTER_SLOTS: UNLIT_ROSTER_SLOTS,
    getProfile: getProfile,
    saveProfile: saveProfile,
    getRole: getRole,
    getPackState: getPackState,
    getAllPacks: getAllPacks,
    getPackById: getPackById,
    promotePackToL4: promotePackToL4,
    revokePackL4: revokePackL4,
    publishDesensitizedPack: publishDesensitizedPack,
    lightUpRosterSlot: lightUpRosterSlot,
    registerCreatedPack: registerCreatedPack,
    getSediments: getSediments,
    addSediment: addSediment,
    levelBadge: levelBadge,
    permBadge: permBadge,
    renderFourLayerPackHtml: renderFourLayerPackHtml,
    openPackInspectorModal: openPackInspectorModal,
    openDesensitizeModal: openDesensitizeModal,
    getKmSummaryCounts: getKmSummaryCounts,
    renderKmShellTop: renderKmShellTop
  };
}());
