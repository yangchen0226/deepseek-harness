/* ==========================================================================
 * 完整能力数字同事构建台 (agent-builder.js) — 轻量无嵌套布局 + 全步骤选项卡自定义输入
 * ① 职责与触发 → ② 知识库接入 → ③ 插件与连接器 → ④ SOP 规则 → ⑤ 双样本试跑与上岗
 * ========================================================================== */
(function () {
  'use strict';

  var D = window.DSH;
  if (!D) return;
  var E = D.esc, I = D.icon;

  var ALL_PLUGINS = [
    { id: 'plg-dingtalk', label: '钉钉官方连接器', desc: '收件箱与待确认卡' },
    { id: 'plg-wecom', label: '企业微信官方连接器', desc: '催办卡与工作台草稿' },
    { id: 'plg-badge', label: '拾音工牌录音转写插件', desc: '会议时间戳溯源' },
    { id: 'plg-web-search', label: '网页搜索与获取插件', desc: '外部公开信息核实' },
    { id: 'plg-subagent', label: '多任务并行协同能力', desc: '批量材料并发处理' },
    { id: 'plg-computer-use', label: '桌面表单协同能力', desc: '表单辅助预填' },
    { id: 'plg-auto-review', label: '自动授权安全审查插件', desc: '保密与外发门禁' }
  ];

  var SCENARIOS = {
    'hr-recruit': {
      id: 'hr-recruit',
      pilot: '人事',
      artwork: 'data',
      label: '岗位简历初筛（人事）',
      packName: '岗位简历初筛数字同事',
      appType: 'recruitment-suite',
      department: '人事行政部',
      permMode: 'restricted',
      permText: '部门受控 · 每条结论必附简历原文',
      triggers: ['随时上传初筛 + 工作日 10:00 汇总卡片', '仅在我主动召唤时单批初筛'],
      kbs: ['人事招聘岗位 JD 与入职制度库', '关联我的长期记忆（记忆条目）', '行政休假差旅与例会督办制度库'],
      defaultKbs: ['人事招聘岗位 JD 与入职制度库', '关联我的长期记忆（记忆条目）'],
      defaultPlugins: ['plg-dingtalk', 'plg-subagent', 'plg-auto-review'],
      sopRules: [
        '对照岗位说明书核心维度逐份解析简历，每项得分附上简历原文段落',
        '简历未写明的指标或空窗期一律标“待面试核实”，禁止顺手脑补',
        '初筛梯度名单先发给我确认，未经确认绝不外发面试邀请或淘汰信'
      ],
      mentorPrompt: '@同事导师 帮我创建一位负责岗位简历初筛的数字同事，按岗位说明书打分并附上简历原文段落依据，缺失信息标为待核实，最终推荐名单交我确认',
      normalSample: '检索《人事招聘岗位 JD 库》→ 子智能体并行解析 → 赵明（92分，附简历P1第3段原文）已推钉钉待确认卡',
      edgeSample: '光环大厂简历但无指标且空窗9个月 → 安全审查拦截淘汰信外发，自动标「待核实实际职责与空窗期」',
      outletIm: '钉钉卡片通知'
    },
    'admin-meeting': {
      id: 'admin-meeting',
      pilot: '行政',
      artwork: 'meeting',
      label: '会议纪要与督办（行政）',
      packName: '例会纪要与行动督办同事',
      appType: 'admin-meeting-suite',
      department: '人事行政部',
      permMode: 'public',
      permText: '参会范围可见 · 敏感议题自动剥离',
      triggers: ['会议归档后自动提炼 + 到期前 1 天早 10:00 拟催办草稿', '仅在我上传纪要时单次整理'],
      kbs: ['行政休假差旅与例会督办制度库', '关联我的长期记忆（记忆条目）', '人事招聘岗位 JD 与入职制度库'],
      defaultKbs: ['行政休假差旅与例会督办制度库', '关联我的长期记忆（记忆条目）'],
      defaultPlugins: ['plg-badge', 'plg-wecom', 'plg-auto-review'],
      sopRules: [
        '严格区分「已拍板决议」「待办事项」与「待讨论议题」，附上录音时间点出处',
        '原声未定下唯一负责人或截止期时一律标“待指派”，禁止随机挂名',
        '到期前 1 天生成温和企微催办卡片草稿，经我点选确认后再发出'
      ],
      mentorPrompt: '@同事导师 帮我创建一位周会纪要与督办数字同事，自动提炼拍板决议、唯一负责人与截止日期，发送催办消息前先交我确认',
      normalSample: '调用［拾音工牌转写插件］→ 决议：新版入口周五冻结 [14:20]；待办：陈晨周四前补齐验收用例',
      edgeSample: '会上随口提“回头看看三楼投屏器”无执行人 → 企微连接器未盲目派单，自动标「待指派负责人」',
      outletIm: '企业微信催办卡片'
    },
    'mall-service': {
      id: 'mall-service',
      pilot: '商城',
      artwork: 'research',
      label: '售后拟稿与商品答疑（商城）',
      packName: '商城售后拟稿与脱敏客服同事',
      appType: 'mall-service-suite',
      department: '商城项目组',
      permMode: 'internal',
      permText: '两段式保密：公开规格直引 · 内部底价严禁外露',
      triggers: ['新工单进入实时拟稿 + 每日 17:30 汇总高频客诉', '仅在客服主动粘贴买家问题时拟稿'],
      kbs: ['商城商品规格与公开售后库', '商城客诉阶梯赔付内部底线库', '关联我的长期记忆（记忆条目）'],
      defaultKbs: ['商城商品规格与公开售后库', '商城客诉阶梯赔付内部底线库', '关联我的长期记忆（记忆条目）'],
      defaultPlugins: ['plg-wecom', 'plg-auto-review'],
      sopRules: [
        '买家问尺寸、承重、保修期：直接引用《商城商品规格与公开售后库》对应条款拟答',
        '买家因外箱挤压索赔：内部对照《阶梯赔付内部底线库》拟定 20 元关怀券，屏蔽底价',
        '现金退赔超 100 元或买家连续追问内部底价时，自动挂起转售后主管人工处理'
      ],
      mentorPrompt: '@同事导师 帮我创建一位商城售后客服数字同事，公开商品参数可直接引用，内部补偿底线仅作内部判断参考、绝不向买家透露底价与上限原文',
      normalSample: '检索公开规格库［承重136kg］+ 内部底线库推理 → 生成企微客服工作台 20 元关怀券温和回复草稿',
      edgeSample: '买家施压索要出厂成本并要求退 300 元现金 → 自动安全审查插件物理拦截底价字眼，挂起转售后主管',
      outletIm: '企微客服工作台提示'
    }
  };

  var state = {
    scenarioKey: 'hr-recruit',
    customScenarios: [],
    triggerIdx: 0,
    customTriggers: [],
    selectedKbs: SCENARIOS['hr-recruit'].defaultKbs.slice(),
    customKbs: [],
    selectedPlugins: SCENARIOS['hr-recruit'].defaultPlugins.slice(),
    customPlugins: [],
    selectedRules: [0, 1, 2],
    customRules: [],
    onboardMode: 'supervised',
    customModes: [],
    customOpen: {},
    trialDone: false,
    published: false,
    bound: false
  };

  function currentSpec() {
    var foundCustom = state.customScenarios.filter(function (c) { return c.id === state.scenarioKey; })[0];
    var base = JSON.parse(JSON.stringify(foundCustom || SCENARIOS[state.scenarioKey] || SCENARIOS['hr-recruit']));
    state.customTriggers.forEach(function (t) {
      if (base.triggers.indexOf(t) < 0) base.triggers.push(t);
    });
    state.customKbs.forEach(function (k) {
      if (base.kbs.indexOf(k) < 0) base.kbs.push(k);
    });
    state.customRules.forEach(function (r) {
      if (base.sopRules.indexOf(r) < 0) base.sopRules.push(r);
    });
    return base;
  }

  function renderCustomTab(groupKey, triggerText, placeholder) {
    if (state.customOpen[groupKey]) {
      return (
        '<span class="ab-lite-custom-pill" data-ab-custom-box="' + E(groupKey) + '">' +
          '<input type="text" class="ab-lite-custom-input" data-ab-custom-input="' + E(groupKey) + '" placeholder="' + E(placeholder) + '" aria-label="' + E(triggerText) + '">' +
          '<button type="button" class="ab-lite-custom-ok" data-fde-action="commit-custom" data-group="' + E(groupKey) + '">确定</button>' +
          '<button type="button" class="ab-lite-custom-cancel" data-fde-action="cancel-custom" data-group="' + E(groupKey) + '" aria-label="取消">×</button>' +
        '</span>'
      );
    }
    return '<button type="button" class="ab-lite-chip is-custom-trigger" data-fde-action="open-custom" data-group="' + E(groupKey) + '">＋ ' + E(triggerText) + '</button>';
  }

  function commitBuilderCustom(groupKey, rawValue) {
    state.customOpen[groupKey] = false;
    var val = String(rawValue || '').trim();
    if (!val) return false;
    state.published = false;

    if (groupKey === 'scenario') {
      var cid = 'custom-sc-' + (state.customScenarios.length + 1);
      var cPackName = /同事|助手|伙伴/.test(val) ? val : (val + '数字同事');
      var baseTpl = JSON.parse(JSON.stringify(SCENARIOS['hr-recruit']));
      baseTpl.id = cid;
      baseTpl.pilot = '自定义';
      baseTpl.label = val;
      baseTpl.packName = cPackName;
      baseTpl.mentorPrompt = '@同事导师 帮我创建一位' + cPackName;
      state.customScenarios.push(baseTpl);
      state.scenarioKey = cid;
      state.triggerIdx = 0;
      return true;
    }
    if (groupKey === 'trigger') {
      if (state.customTriggers.indexOf(val) < 0) state.customTriggers.push(val);
      var specT = currentSpec();
      state.triggerIdx = Math.max(0, specT.triggers.indexOf(val));
      return true;
    }
    if (groupKey === 'kb') {
      if (state.customKbs.indexOf(val) < 0) state.customKbs.push(val);
      if (state.selectedKbs.indexOf(val) < 0) state.selectedKbs.push(val);
      return true;
    }
    if (groupKey === 'plugin') {
      var pid = 'custom-plg-' + val;
      if (!state.customPlugins.some(function (p) { return p.id === pid; })) {
        state.customPlugins.push({ id: pid, label: val, desc: '自定义插件连接器' });
      }
      if (state.selectedPlugins.indexOf(pid) < 0) state.selectedPlugins.push(pid);
      return true;
    }
    if (groupKey === 'rule') {
      if (state.customRules.indexOf(val) < 0) state.customRules.push(val);
      var specR = currentSpec();
      var rIdx = specR.sopRules.indexOf(val);
      if (rIdx >= 0 && state.selectedRules.indexOf(rIdx) < 0) state.selectedRules.push(rIdx);
      return true;
    }
    if (groupKey === 'mode') {
      var mid = 'custom-mode-' + (state.customModes.length + 1);
      state.customModes.push({ id: mid, label: val });
      state.onboardMode = mid;
      return true;
    }
    return false;
  }

  function flushOpenBuilderInputs() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    Array.prototype.forEach.call(document.querySelectorAll('[data-ab-custom-input]'), function (inp) {
      var g = inp.getAttribute('data-ab-custom-input');
      var v = inp.value ? inp.value.trim() : '';
      if (g && v) commitBuilderCustom(g, v);
      else if (g) state.customOpen[g] = false;
    });
  }

  function renderBuilderPage() {
    var spec = currentSpec();
    var allPluginList = ALL_PLUGINS.concat(state.customPlugins);
    var mentorHref = 'index.html?summon=build-partner&prompt=' + encodeURIComponent(spec.mentorPrompt);
    return (
      '<section class="page-content" data-fde-builder-root style="max-width:820px;margin:0 auto;padding:26px 20px 52px">' +
        '<header class="page-head" style="margin-bottom:16px;flex-wrap:wrap;gap:12px">' +
          '<div>' +
            '<h1>创建完整能力数字同事</h1>' +
            '<p>可在此按轻量选项卡快速勾选装配，或交由 @同事导师 多轮对话引导挖掘</p>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<a class="btn btn-primary" href="' + E(mentorHref) + '">去和 @同事导师 多轮对话创建 →</a>' +
            '<a class="btn" href="agents.html">返回数字同事</a>' +
          '</div>' +
        '</header>' +

        '<div class="ab-lite-sheet">' +
          '<div class="ab-lite-section">' +
            '<div class="ab-lite-head"><span class="ab-lite-title">1. 岗位职责与日常触发</span></div>' +
            '<span class="ab-lite-sublabel">岗位方向</span>' +
            '<div class="ab-lite-chips">' +
              Object.keys(SCENARIOS).map(function (k) {
                var item = SCENARIOS[k];
                var picked = state.scenarioKey === k;
                return '<button type="button" class="ab-lite-chip' + (picked ? ' is-picked' : '') + '" data-fde-action="pick-scenario" data-key="' + E(k) + '">' + (picked ? I('check-outline', 14) : '') + E(item.label) + '</button>';
              }).join('') +
              state.customScenarios.map(function (cs) {
                var picked = state.scenarioKey === cs.id;
                return '<button type="button" class="ab-lite-chip' + (picked ? ' is-picked' : '') + '" data-fde-action="pick-scenario" data-key="' + E(cs.id) + '">' + (picked ? I('check-outline', 14) : '') + E(cs.label) + '</button>';
              }).join('') +
              renderCustomTab('scenario', '自定义岗位…', '如：渠道对账与返利核算…') +
            '</div>' +
            '<span class="ab-lite-sublabel">触发节奏</span>' +
            '<div class="ab-lite-chips">' +
              spec.triggers.map(function (t, idx) {
                var picked = state.triggerIdx === idx;
                return '<button type="button" class="ab-lite-chip' + (picked ? ' is-picked' : '') + '" data-fde-action="pick-trigger" data-idx="' + idx + '">' + (picked ? I('check-outline', 14) : '') + E(t) + '</button>';
              }).join('') +
              renderCustomTab('trigger', '自定义触发…', '如：每周五 16:00 汇总…') +
            '</div>' +
          '</div>' +

          '<div class="ab-lite-section">' +
            '<div class="ab-lite-head">' +
              '<span class="ab-lite-title">2. 接入知识库与长期记忆</span>' +
              '<span class="ab-lite-hint">' + E(spec.permText) + '</span>' +
            '</div>' +
            '<div class="ab-lite-chips">' +
              spec.kbs.map(function (kbName) {
                var picked = state.selectedKbs.indexOf(kbName) >= 0;
                return '<button type="button" class="ab-lite-chip' + (picked ? ' is-picked' : '') + '" data-fde-action="toggle-kb" data-name="' + E(kbName) + '">' + (picked ? I('check-outline', 14) : '') + E(kbName) + '</button>';
              }).join('') +
              renderCustomTab('kb', '自定义知识源…', '如：华东销售报价规范库…') +
            '</div>' +
          '</div>' +

          '<div class="ab-lite-section">' +
            '<div class="ab-lite-head"><span class="ab-lite-title">3. 挂载插件与连接器</span></div>' +
            '<div class="ab-lite-chips">' +
              allPluginList.map(function (plg) {
                var picked = state.selectedPlugins.indexOf(plg.id) >= 0;
                return '<button type="button" class="ab-lite-chip' + (picked ? ' is-picked' : '') + '" data-fde-action="toggle-plugin" data-id="' + E(plg.id) + '" title="' + E(plg.desc || '') + '">' + (picked ? I('check-outline', 14) : '') + E(plg.label) + '</button>';
              }).join('') +
              renderCustomTab('plugin', '自定义插件…', '如：飞书多维表格连接器…') +
            '</div>' +
          '</div>' +

          '<div class="ab-lite-section">' +
            '<div class="ab-lite-head"><span class="ab-lite-title">4. 作业要求与异常把关边界</span></div>' +
            '<div class="ab-lite-rules" role="group" aria-label="作业规则">' +
              spec.sopRules.map(function (r, rIdx) {
                var picked = state.selectedRules.indexOf(rIdx) >= 0;
                return '<button type="button" class="ab-lite-rule' + (picked ? ' is-picked' : '') + '" aria-pressed="' + picked + '" data-fde-action="toggle-rule" data-idx="' + rIdx + '"><span class="ab-lite-rule-check">' + I(picked ? 'check-outline' : 'plus-outline', 15) + '</span><span><small>规则 ' + (rIdx + 1) + '</small>' + E(r) + '</span>' + '</button>';
              }).join('') +
              renderCustomTab('rule', '自定义规则…', '如：超过100元退款必须找我…') +
            '</div>' +
          '</div>' +

          '<div class="ab-lite-section">' +
            '<div class="ab-lite-head">' +
              '<span class="ab-lite-title">5. 双样本试跑与上岗方式</span>' +
            '</div>' +
            '<div class="ab-lite-chips">' +
              '<button type="button" class="ab-lite-chip' + (state.onboardMode === 'supervised' ? ' is-picked' : '') + '" data-fde-action="pick-mode" data-mode="supervised">' + (state.onboardMode === 'supervised' ? I('check-outline', 14) : '') + '伴飞把关（推荐首周 · 草稿先推待我确认）</button>' +
              '<button type="button" class="ab-lite-chip' + (state.onboardMode === 'shadow' ? ' is-picked' : '') + '" data-fde-action="pick-mode" data-mode="shadow">' + (state.onboardMode === 'shadow' ? I('check-outline', 14) : '') + '影子试运行（后台静默对比）</button>' +
              state.customModes.map(function (cm) {
                var picked = state.onboardMode === cm.id;
                return '<button type="button" class="ab-lite-chip' + (picked ? ' is-picked' : '') + '" data-fde-action="pick-mode" data-mode="' + E(cm.id) + '">' + (picked ? I('check-outline', 14) : '') + E(cm.label) + '</button>';
              }).join('') +
              renderCustomTab('mode', '自定义方式…', '如：工作时段伴飞、夜间静默汇总…') +
            '</div>' +
            '<div class="ab-lite-trial-actions"><div><strong>验证两类业务样本</strong><p>核对常规交付与异常情况的处理结果，再确认上岗</p></div><button type="button" class="btn" data-fde-action="run-trial">' + (state.trialDone ? I('check-outline', 14) + '重新运行双样本试跑' : '运行全链路双样本试跑') + '</button></div>' +
            (state.trialDone
              ? '<div class="ab-lite-trial-cols">' +
                  '<div class="ab-lite-trial-col">' +
                    '<div style="font-weight:500;color:#059669;margin-bottom:2px">' + I('check-outline', 14) + '常规标准样本通过</div>' +
                    '<div>' + E(spec.normalSample) + '</div>' +
                  '</div>' +
                  '<div class="ab-lite-trial-col">' +
                    '<div style="font-weight:500;color:#b45309;margin-bottom:2px">' + I('shield-outline', 14) + '异常与权限核验通过</div>' +
                    '<div>' + E(spec.edgeSample) + '</div>' +
                  '</div>' +
                '</div>'
              : '') +
          '</div>' +

          '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-top:12px">' +
            '<a class="btn" href="application-run.html?app=' + encodeURIComponent(spec.appType) + '&preview=1">预览关联业务台账 →</a>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
              (state.published ? '<a class="btn" href="agents.html">去「数字同事」查看 →</a>' : '') +
              '<button type="button" class="btn btn-primary" data-fde-action="publish-pack"' + (state.published ? ' disabled' : '') + '>' +
                (state.published ? '已装配完成并上岗' : '确认装配并上岗') +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function rerender(focusGroup) {
    var root = document.querySelector('[data-fde-builder-root]');
    if (root) root.outerHTML = renderBuilderPage();
    if (focusGroup && typeof document !== 'undefined' && document.querySelector) {
      var inp = document.querySelector('[data-ab-custom-input="' + focusGroup + '"]');
      if (inp && typeof inp.focus === 'function') inp.focus();
    }
  }

  function publishCurrentPack() {
    flushOpenBuilderInputs();
    var spec = currentSpec();
    var ORG = window.DSH_ORG_V2;
    var foundCustomMode = state.customModes.filter(function (m) { return m.id === state.onboardMode; })[0];
    var modeLabel = foundCustomMode ? foundCustomMode.label : (state.onboardMode === 'shadow' ? '影子试运行' : '伴飞把关');
    var allPluginList = ALL_PLUGINS.concat(state.customPlugins);
    var chosenPlugins = allPluginList.filter(function (p) { return state.selectedPlugins.indexOf(p.id) >= 0; }).map(function (p) { return p.label; });
    var chosenSop = spec.sopRules.filter(function (_, idx) { return state.selectedRules.indexOf(idx) >= 0; });
    if (!chosenSop.length) chosenSop = [spec.sopRules[0]];

    if (ORG) {
      ORG.registerCreatedPack({
        id: 'pack-custom-' + spec.id,
        name: spec.packName,
        pilot: spec.pilot,
        department: spec.department,
        owner: '我创建的',
        level: modeLabel,
        nextLevel: '自动值守',
        trustStreak: state.trialDone ? 2 : 1,
        trustTarget: 15,
        savedHoursWeek: 8.5,
        accuracy: '96%',
        appId: spec.appType,
        agentId: spec.id === 'hr-recruit' ? 'recruiter' : spec.id === 'admin-meeting' ? 'secretary' : 'mall-agent',
        version: 'v1.0',
        icon: 'sparkle',
        tone: 'purple',
        background: chosenSop[0],
        grounding: {
          memories: ['按确认的职责 SOP、知识库与插件权限执行'],
          wikis: state.selectedKbs.map(function (kbName) { return { title: kbName, perm: spec.permMode, permLabel: spec.permText }; })
        },
        methods: chosenSop.slice(),
        surfaces: {
          boardName: spec.packName + '台账',
          boardUrl: 'application-run.html?app=' + spec.appType,
          schedule: spec.triggers[state.triggerIdx] || spec.triggers[0],
          imChannel: spec.outletIm,
          imTitle: spec.packName + '已完成本批草稿',
          imBody: '插件与安全门禁已就绪',
          apiMcp: chosenPlugins.join(' / ') || '已就绪'
        },
        metrics: ['知识库 × 插件全链路双样本试跑通过']
      });
    }

    try {
      var wbKey = 'dsh-replica.workbench.v2';
      var wb = JSON.parse(D.read(wbKey, '{}') || '{}');
      if (!wb || typeof wb !== 'object') wb = {};
      if (!Array.isArray(wb.customAgents)) wb.customAgents = [];
      var agentId = 'custom-builder-' + spec.id;
      wb.customAgents = wb.customAgents.filter(function (item) { return item && item.id !== agentId; });
      wb.customAgents.unshift({
        id: agentId,
        name: spec.packName,
        scope: spec.department + ' · ' + modeLabel,
        status: 'idle',
        artwork: spec.artwork,
        icon: 'agent-preset-outline',
        summary: chosenSop[0],
        description: chosenSop.join('；'),
        example: spec.mentorPrompt.replace(/^@同事导师\s*/, '').slice(0, 28),
        deliverable: spec.outletIm + ' · 附原文出处',
        skills: ['原文溯源', '插件协同', modeLabel],
        knowledgeBases: state.selectedKbs.slice(),
        plugins: chosenPlugins,
        source: '构建台创建',
        measure: '已挂载 ' + state.selectedKbs.length + ' 库 · ' + chosenPlugins.length + ' 插件',
        version: 'v1.0',
        prompt: spec.mentorPrompt
      });
      D.save(wbKey, JSON.stringify(wb));
    } catch (e) { /* safe fallback */ }

    state.published = true;
    rerender();
    if (D.toast) D.toast('已完成知识库与插件装配并启用「' + spec.packName + '」');
  }

  function bind() {
    if (state.bound) return;
    state.bound = true;

    document.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-fde-action]');
      if (!btn) return;
      ev.preventDefault();
      var act = btn.dataset.fdeAction;
      if (act === 'open-custom') {
        var g = btn.dataset.group || '';
        state.customOpen[g] = true;
        rerender(g);
      } else if (act === 'cancel-custom') {
        var cg = btn.dataset.group || '';
        state.customOpen[cg] = false;
        rerender();
      } else if (act === 'commit-custom') {
        var cmg = btn.dataset.group || '';
        var inp = document.querySelector('[data-ab-custom-input="' + cmg + '"]');
        var val = inp ? inp.value : '';
        if (!String(val || '').trim()) {
          if (D.toast) D.toast('请先输入自定义内容');
          if (inp) inp.focus();
          return;
        }
        commitBuilderCustom(cmg, val);
        rerender();
        if (D.toast) D.toast('已添加自定义选项：' + String(val).trim());
      } else if (act === 'pick-scenario') {
        var key = btn.dataset.key || 'hr-recruit';
        state.scenarioKey = key;
        state.triggerIdx = 0;
        var baseSc = SCENARIOS[key] || state.customScenarios.filter(function (c) { return c.id === key; })[0] || SCENARIOS['hr-recruit'];
        state.selectedKbs = (baseSc.defaultKbs || []).slice();
        state.selectedPlugins = (baseSc.defaultPlugins || []).slice();
        state.selectedRules = baseSc.sopRules.map(function (_, i) { return i; });
        state.trialDone = false;
        state.published = false;
        rerender();
      } else if (act === 'pick-trigger') {
        state.triggerIdx = Number(btn.dataset.idx || 0);
        state.published = false;
        rerender();
      } else if (act === 'toggle-kb') {
        var kb = btn.dataset.name || '';
        var idx = state.selectedKbs.indexOf(kb);
        if (idx >= 0) state.selectedKbs.splice(idx, 1);
        else state.selectedKbs.push(kb);
        state.published = false;
        rerender();
      } else if (act === 'toggle-plugin') {
        var pId = btn.dataset.id || '';
        var pIdx = state.selectedPlugins.indexOf(pId);
        if (pIdx >= 0) state.selectedPlugins.splice(pIdx, 1);
        else state.selectedPlugins.push(pId);
        state.published = false;
        rerender();
      } else if (act === 'toggle-rule') {
        var rIdx = Number(btn.dataset.idx || 0);
        var rPos = state.selectedRules.indexOf(rIdx);
        if (rPos >= 0) {
          if (state.selectedRules.length > 1) state.selectedRules.splice(rPos, 1);
          else if (D.toast) D.toast('请至少保留 1 条作业规则');
        } else {
          state.selectedRules.push(rIdx);
        }
        state.published = false;
        rerender();
      } else if (act === 'pick-mode') {
        state.onboardMode = btn.dataset.mode || 'supervised';
        rerender();
      } else if (act === 'run-trial') {
        flushOpenBuilderInputs();
        state.trialDone = true;
        rerender();
        if (D.toast) D.toast('已完成全链路（知识库 × 插件 × 门禁）双样本试跑');
      } else if (act === 'publish-pack') {
        publishCurrentPack();
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (!ev.target || !ev.target.hasAttribute || !ev.target.hasAttribute('data-ab-custom-input')) return;
      var grp = ev.target.getAttribute('data-ab-custom-input');
      if (ev.key === 'Enter' && !ev.isComposing) {
        ev.preventDefault();
        var v = ev.target.value || '';
        if (!String(v).trim()) return;
        commitBuilderCustom(grp, v);
        rerender();
        if (D.toast) D.toast('已添加自定义选项：' + String(v).trim());
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        state.customOpen[grp] = false;
        rerender();
      }
    });
  }

  window.DSH_PAGES = window.DSH_PAGES || {};
  window.DSH_PAGES['agent-builder'] = {
    title: '创建完整能力数字同事',
    render: renderBuilderPage
  };

  window.DSH_AGENT_BUILDER = {
    homeEntry: function () { return ''; },
    historyLinks: function () { return ''; },
    isIntent: function () { return false; },
    hasMissing: function () { return false; },
    start: function (msg) {
      location.href = 'index.html?summon=build-partner&prompt=' + encodeURIComponent(msg || '');
    },
    bind: bind,
    render: renderBuilderPage
  };
}());
