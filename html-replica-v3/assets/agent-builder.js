/* ==========================================================================
 * 3 步极简添帮手页面 (agent-builder.js)
 * 用户不需要看左右双栏架构图，只需要点 3 下：
 * ① 选它帮你干哪件重复活 → ② 勾选两条办事规矩 → ③ 点「立即启用帮手」
 * ========================================================================== */
(function () {
  'use strict';

  var D = window.DSH;
  if (!D) return;
  var E = D.esc;
  var I = D.icon;

  var SCENARIOS = {
    'hr-recruit': {
      id: 'hr-recruit',
      pilot: '人事',
      label: '📄 帮我初筛简历（人事）',
      packName: '招聘筛简历帮手',
      appType: 'recruitment-suite',
      department: '人事行政部',
      permMode: 'restricted',
      permText: '仅人事与主管可见',
      sopRules: [
        '每条推荐理由必须标出简历原文在哪一段，没写的标“待面试核实”',
        '每天早上 10:00 把初筛名单发钉钉卡片给我，我点确认后再发面试邀请'
      ],
      outletIm: '钉钉卡片通知',
      imTitle: '今日筛完 36 份简历，推荐 3 人进初试',
      imBody: '赵明（92分）、许宁（87分）、唐悦（84分），点开可直接核对简历原文。'
    },
    'admin-meeting': {
      id: 'admin-meeting',
      pilot: '行政',
      label: '🎙️ 帮我整会议纪要与催待办（行政）',
      packName: '会议纪要与催办帮手',
      appType: 'admin-meeting-suite',
      department: '人事行政部',
      permMode: 'public',
      permText: '参会同事可看',
      sopRules: [
        '把录音自动拆成「已定结论」和「待办事项」，每条附上录音时间点',
        '没定下负责人的待办提醒我指派；到期前 1 天自动发企微卡片催办'
      ],
      outletIm: '企业微信催办卡片',
      imTitle: '今日周会拆出 6 项待办，2 项待指定负责人',
      imBody: '「更新入职材料清单」「核对三楼会议室设备」还没定负责人，点此直接指派。'
    },
    'mall-service': {
      id: 'mall-service',
      pilot: '商城',
      label: '🛍️ 帮客服回买家售后（商城）',
      packName: '商城售后与商品答疑帮手',
      appType: 'mall-service-suite',
      department: '商城项目组',
      permMode: 'internal',
      permText: '内部底价绝不外露',
      sopRules: [
        '买家问尺寸、承重、保修期：直接查《公开商品说明》秒回',
        '买家因外箱挤压索赔：内部按底线表给 20 元券方案，绝不把内部成本价和最高赔付比例发给买家'
      ],
      outletIm: '企微客服工作台提示',
      imTitle: '订单 #M20261128 售后回复草稿已写好',
      imBody: '建议发放 20 元关怀券（已自动抹除内部底价字眼），点此确认发送。'
    }
  };

  var state = {
    scenarioKey: 'hr-recruit',
    channel: '钉钉 / 企业微信卡片通知我',
    customRule: '',
    published: false,
    bound: false
  };

  function currentSpec() {
    var base = JSON.parse(JSON.stringify(SCENARIOS[state.scenarioKey] || SCENARIOS['hr-recruit']));
    if (state.customRule) base.sopRules.push(state.customRule);
    return base;
  }

  function renderBuilderPage() {
    var spec = currentSpec();
    return (
      '<section class="page-content" data-fde-builder-root style="max-width:760px;margin:0 auto;padding:28px 20px 56px">' +
        '<header class="page-head" style="margin-bottom:18px">' +
          '<div>' +
            '<h1>添个新帮手</h1>' +
            '<p>不用写代码也不用写提示词，勾选下面 3 项，它今天就能开始替你干活</p>' +
          '</div>' +
          '<a class="btn" href="application-center.html">返回业务应用</a>' +
        '</header>' +

        '<div class="v3-fde-card" style="display:flex;flex-direction:column;gap:16px;padding:20px">' +
          '<div class="v3-fde-q">' +
            '<strong>1. 你想让它帮你分担哪件重复活？</strong>' +
            '<div class="v3-fde-choices">' +
              Object.keys(SCENARIOS).map(function (k) {
                var item = SCENARIOS[k];
                return '<button type="button" class="v3-fde-choice' + (state.scenarioKey === k ? ' is-picked' : '') + '" data-fde-action="pick-scenario" data-key="' + E(k) + '">' + E(item.label) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +

          '<div class="v3-fde-q">' +
            '<strong>2. 它默认守住这几条办事规矩（你也可以顺手加一条）：</strong>' +
            '<ul class="v3-layer-list" style="margin:6px 0 10px">' +
              spec.sopRules.map(function (r) { return '<li>✓ ' + E(r) + '</li>'; }).join('') +
            '</ul>' +
            '<form data-fde-chat-form style="display:flex;gap:8px">' +
              '<input class="field" name="fdeInput" placeholder="想再加条规矩？直接写大白话，比如：超过100元退款必须找我…" style="flex:1">' +
              '<button class="btn" type="submit">＋ 加上这条</button>' +
            '</form>' +
          '</div>' +

          '<div class="v3-fde-q">' +
            '<strong>3. 它干完活之后，你会收到这样的卡片：</strong>' +
            '<div class="v3-im-push-card" style="margin-top:6px">' +
              '<div class="v3-im-push-header"><span>📲 ' + E(spec.outletIm) + '</span><span>发出去前先等你点头</span></div>' +
              '<p class="v3-im-push-title">' + E(spec.imTitle) + '</p>' +
              '<p class="v3-im-push-body">' + E(spec.imBody) + '</p>' +
            '</div>' +
          '</div>' +

          '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-top:6px">' +
            '<a class="btn" href="application-run.html?app=' + encodeURIComponent(spec.appType) + '&preview=1">先看一眼它的工作台账 →</a>' +
            '<button type="button" class="btn btn-primary" data-fde-action="publish-pack"' + (state.published ? ' disabled' : '') + '>' +
              (state.published ? '已启用，去「业务应用」查看' : '立即启用这个应用') +
            '</button>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function rerender() {
    var root = document.querySelector('[data-fde-builder-root]');
    if (root) root.outerHTML = renderBuilderPage();
  }

  function publishCurrentPack() {
    var spec = currentSpec();
    var ORG = window.DSH_ORG_V2;
    var newId = 'pack-custom-' + spec.id;
    var record = {
      id: newId,
      name: spec.packName,
      pilot: spec.pilot,
      department: spec.department,
      owner: '我创建的',
      level: '熟练帮手',
      nextLevel: '自动值守',
      trustStreak: 1,
      trustTarget: 15,
      savedHoursWeek: 8.5,
      accuracy: '95%',
      appId: spec.appType,
      agentId: spec.id === 'hr-recruit' ? 'recruiter' : spec.id === 'admin-meeting' ? 'secretary' : 'mall-agent',
      version: 'v1.0',
      icon: 'sparkle',
      tone: 'purple',
      background: spec.sopRules[0],
      grounding: {
        memories: ['按你刚才勾选的规矩办事'],
        wikis: [{ title: spec.packName + '关联资料', perm: spec.permMode, permLabel: spec.permText }]
      },
      methods: spec.sopRules.slice(),
      surfaces: {
        boardName: spec.packName + '台账',
        boardUrl: 'application-run.html?app=' + spec.appType,
        schedule: '每天自动运行',
        imChannel: spec.outletIm,
        imTitle: spec.imTitle,
        imBody: spec.imBody,
        apiMcp: '已就绪'
      },
      metrics: ['预计每周帮省 8.5 小时']
    };
    if (ORG) ORG.registerCreatedPack(record);
    state.published = true;
    rerender();
    if (D.toast) D.toast('已启用「' + spec.packName + '」！');
  }

  function bind() {
    if (state.bound) return;
    state.bound = true;

    document.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-fde-action]');
      if (!btn) return;
      ev.preventDefault();
      var act = btn.dataset.fdeAction;
      if (act === 'pick-scenario') {
        state.scenarioKey = btn.dataset.key || 'hr-recruit';
        state.published = false;
        rerender();
      } else if (act === 'run-trial') {
        if (D.toast) D.toast('试跑通过');
      } else if (act === 'publish-pack') {
        publishCurrentPack();
      }
    });

    document.addEventListener('submit', function (ev) {
      var form = ev.target.closest('[data-fde-chat-form]');
      if (!form) return;
      ev.preventDefault();
      var inp = form.querySelector('input[name="fdeInput"]');
      var val = inp ? inp.value.trim() : '';
      if (!val) return;
      state.customRule = val;
      state.published = false;
      rerender();
      if (D.toast) D.toast('已加上这条办事规矩');
    });
  }

  window.DSH_PAGES = window.DSH_PAGES || {};
  window.DSH_PAGES['agent-builder'] = {
    title: '添个新帮手',
    render: renderBuilderPage
  };

  window.DSH_AGENT_BUILDER = {
    homeEntry: function () { return ''; },
    historyLinks: function () { return ''; },
    isIntent: function () { return false; },
    hasMissing: function () { return false; },
    start: function (msg) {
      location.href = 'agent-builder.html?prompt=' + encodeURIComponent(msg || '');
    },
    bind: bind,
    render: renderBuilderPage
  };
}());
