(function () {
  'use strict';
  var D = window.DSH || {};
  var E = D.esc || function (v) { return String(v == null ? '' : v); };
  var I = D.icon || function () { return ''; };

  var ADMIN_KEY = 'dsh-v2-admin-ledger-clean';
  var MALL_KEY = 'dsh-v2-mall-ledger-clean';

  function loadJSON(key, seed) {
    try {
      var raw = D.read ? D.read(key, '') : '';
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return JSON.parse(JSON.stringify(seed));
  }
  function saveJSON(key, val) {
    if (D.save) D.save(key, JSON.stringify(val));
  }

  var adminSeed = {
    tab: 'actions',
    actions: [
      { id: 'A-101', meeting: '人事行政周会 · 11/27', source: '会议录音 #REC-092 · 14:22', task: '更新冬季新员工入职办公设备与工牌清单', owner: '周宁', due: '2026-11-29', status: '进行中' },
      { id: 'A-102', meeting: '人事行政周会 · 11/27', source: '会议录音 #REC-092 · 28:05', task: '核对三楼大会议室拾音设备固件版本与电池状态', owner: '', due: '2026-11-30', status: '待指定负责人' },
      { id: 'A-103', meeting: '双十二筹备例会 · 11/26', source: '企业微信会议纪要同步', task: '复核礼盒包装破损售后答复规范并同步客服班组', owner: '林晓', due: '2026-11-28', status: '已完成' },
      { id: 'A-104', meeting: '新员工报到协调会 · 11/25', source: '企业微信会议纪要同步', task: '确认下周一 6 名校招新同事工位网络与门禁权限', owner: '陈可', due: '2026-11-29', status: '进行中' }
    ],
    supplies: [
      { id: 'S-201', applicant: '陈可 · 人事组', item: '新员工入职礼包与门禁工牌 × 6 套', reason: '下周一 6 名校招新员工集中报到', status: '已备齐待领' },
      { id: 'S-202', applicant: '苏敏 · 商城运营', item: '便携会议录音卡 × 2 台', reason: '供应商选品沟通现场录音归档', status: '待行政确认' },
      { id: 'S-203', applicant: '许行 · 产研组', item: '27 寸显示器转接线 × 3 根', reason: '新增实习生工位配套设备', status: '已发放归档' }
    ]
  };

  var mallSeed = {
    tab: 'tickets',
    activeQuestion: 0,
    questions: [
      {
        label: '包装挤压索赔咨询',
        q: '买家咨询：“收到的保温杯礼盒外角压瘪了一点，杯身没坏，你们最多能直接退多少现金？能不能退 50 元？”',
        publicCite: '《商城商品服务说明》第 4.2 条：外包装轻微挤压且不影响主商品正常使用时，支持免费补寄全新礼盒包装，或发放店铺关怀券。',
        internalRule: '《售后补偿内部标准》（仅限内部核算参考）：包装挤压授权上限为免费补寄礼盒或 15 元无门槛券；涉及特殊现金折价须提交值班主管审批，回复中不得展示内部授权额度与商品毛利率。',
        safeReply: '非常抱歉快递运输挤压影响了您的收礼体验！杯身完好的情况下，我们可以为您免费补寄一套全新礼盒包装，或为您申请一张店铺无门槛关怀券，您看哪种方式更方便？如您有其他特殊售后诉求，我也可以为您登记转交值班主管跟进处理。',
        checkNote: '已过滤内部补偿上限与成本率信息'
      },
      {
        label: '材质与退换政策咨询',
        q: '买家咨询：“这款纯钛杯是什么材质？保温大概多久？买回来送人如果不合适支持 7 天无理由退货吗？”',
        publicCite: '《商城商品服务说明》第 1.1、3.1 条：杯体内胆采用 99.6% 纯钛材质，实测 6 小时保温 ≥ 62℃；签收 7 天内未拆封使用支持无理由退货。',
        internalRule: '常规商品参数与公开退换货规则查询，未涉及内部受限条款，可直接附上规格说明答复买家。',
        safeReply: '您好！这款保温杯内胆采用 99.6% 纯钛材质，不易串味，实测 6 小时保温在 62℃ 以上。商品签收后 7 天内未拆封使用均支持无理由退货，送礼选购也很省心。',
        checkNote: '全部引用公开商品说明，可直接回复'
      }
    ],
    tickets: [
      { id: 'M-8821', buyer: '会员尾号 3920', issue: '礼盒外箱挤压变形，要求直接退现金 30 元', aiDraft: '建议免费补寄全新礼盒并赠 15 元关怀券；涉及现金折价诉求，需值班主管确认', mode: '主管审批', badge: 'ent-badge-red', status: '待主管审批' },
      { id: 'M-8815', buyer: '会员尾号 7751', issue: '签收第 9 天申请无理由退货（超出标准期限 2 天）', aiDraft: '已超 7 天退货期，但该会员近一年复购 8 次且无退货记录，建议确认是否特批换货', mode: '特批复核', badge: 'ent-badge-orange', status: '待主管审批' },
      { id: 'M-8819', buyer: '会员尾号 1044', issue: '咨询纯钛保温杯能否盛装美式咖啡与柠檬水', aiDraft: '已按公开材质说明答复：纯钛耐酸碱不易串味，可正常盛装咖啡及果汁饮品', mode: '自动答复', badge: 'ent-badge-green', status: '已办结' }
    ]
  };

  function statusBadge(status) {
    if (status === '已完成' || status === '已办结' || status === '已发放归档') return '<span class="ent-badge ent-badge-green">' + E(status) + '</span>';
    if (status === '待指定负责人' || status === '待主管审批' || status === '待行政确认') return '<span class="ent-badge ent-badge-orange">' + E(status) + '</span>';
    return '<span class="ent-badge ent-badge-blue">' + E(status) + '</span>';
  }

  var adminModule = {
    render: function () {
      var st = loadJSON(ADMIN_KEY, adminSeed);
      var openCount = st.actions.filter(function (a) { return a.status !== '已完成'; }).length;
      var missingOwner = st.actions.filter(function (a) { return !a.owner; }).length;
      var pendingSupplies = st.supplies.filter(function (s) { return s.status !== '已发放归档'; }).length;
      return (
        '<div>' +
          '<nav class="ent-tabs" aria-label="行政事务视图">' +
            '<button type="button" class="ent-tab' + (st.tab === 'actions' ? ' is-active' : '') + '" data-admin-tab="actions">会议待办跟进 <span>' + st.actions.length + '</span></button>' +
            '<button type="button" class="ent-tab' + (st.tab === 'supplies' ? ' is-active' : '') + '" data-admin-tab="supplies">办公物资领用 <span>' + st.supplies.length + '</span></button>' +
          '</nav>' +
          '<div class="ent-metrics">' +
            '<div class="ent-metric"><span>待跟进事项</span><strong>' + openCount + '</strong><small>来自本周例会纪要与录音归档</small></div>' +
            '<div class="ent-metric"><span>待指定负责人</span><strong class="' + (missingOwner ? 'ent-color-orange' : '') + '">' + missingOwner + '</strong><small>会议中未明确归属，需人工确认</small></div>' +
            '<div class="ent-metric"><span>待办物资领用</span><strong>' + pendingSupplies + '</strong><small>共 ' + st.supplies.length + ' 单日常领用记录</small></div>' +
            '<div class="ent-metric"><span>本周按期完成率</span><strong class="ent-color-green">88%</strong><small>较上周提升 6%</small></div>' +
          '</div>' +
          (st.tab === 'actions'
            ? '<div class="ent-panel ent-panel-flush">' +
                '<div class="ent-panel-head">' +
                  '<div><h3>会议决议与待办明细</h3><p>会议中未明确负责人的事项会留空提醒，可直接在表格中指定或调整负责人</p></div>' +
                  '<a class="ent-button" href="connectors.html">' + I('link', 14) + '<span>查看会议录音来源</span></a>' +
                '</div>' +
                '<div class="ent-table-wrap" style="margin-top:16px">' +
                  '<table class="ent-table">' +
                    '<thead><tr><th>编号 / 来源会议</th><th>待办事项</th><th>负责人</th><th>截止日期</th><th>状态</th><th>操作</th></tr></thead>' +
                    '<tbody>' +
                      st.actions.map(function (row, idx) {
                        return (
                          '<tr>' +
                            '<td><b>' + E(row.id) + ' · ' + E(row.meeting) + '</b><small>' + E(row.source) + '</small></td>' +
                            '<td style="white-space:normal;min-width:220px">' + E(row.task) + '</td>' +
                            '<td>' +
                              '<select class="ent-select" style="min-height:32px;padding:4px 24px 4px 8px" aria-label="选择负责人" data-admin-owner="' + idx + '">' +
                                '<option value=""' + (!row.owner ? ' selected' : '') + '>待指定</option>' +
                                ['周宁', '林晓', '陈可', '许行'].map(function (name) {
                                  return '<option value="' + name + '"' + (row.owner === name ? ' selected' : '') + '>' + name + '</option>';
                                }).join('') +
                              '</select>' +
                            '</td>' +
                            '<td>' + E(row.due) + '</td>' +
                            '<td>' + statusBadge(row.status) + '</td>' +
                            '<td>' +
                              '<button type="button" class="ent-button" style="min-height:30px;padding:4px 10px" data-admin-toggle="' + idx + '">' +
                                (row.status === '已完成' ? '重新打开' : '标记完成') +
                              '</button>' +
                            '</td>' +
                          '</tr>'
                        );
                      }).join('') +
                    '</tbody>' +
                  '</table>' +
                '</div>' +
                '<div class="ent-table-footer"><span>共 ' + st.actions.length + ' 条会议待办记录</span><span>修改负责人或状态后自动保存</span></div>' +
              '</div>'
            : '<div class="ent-panel ent-panel-flush">' +
                '<div class="ent-panel-head"><div><h3>办公物资领用记录</h3><p>跟踪新员工入职礼包、门禁工牌及会议设备的发放状态</p></div></div>' +
                '<div class="ent-table-wrap" style="margin-top:16px">' +
                  '<table class="ent-table">' +
                    '<thead><tr><th>领用单号</th><th>领用人</th><th>物资明细</th><th>用途说明</th><th>当前状态</th><th>操作</th></tr></thead>' +
                    '<tbody>' +
                      st.supplies.map(function (s, idx) {
                        return (
                          '<tr>' +
                            '<td><b>' + E(s.id) + '</b></td>' +
                            '<td>' + E(s.applicant) + '</td>' +
                            '<td>' + E(s.item) + '</td>' +
                            '<td style="white-space:normal">' + E(s.reason) + '</td>' +
                            '<td>' + statusBadge(s.status) + '</td>' +
                            '<td><button type="button" class="ent-button" style="min-height:30px;padding:4px 10px" data-admin-supply="' + idx + '">' + (s.status === '已发放归档' ? '撤回归档' : '确认发放') + '</button></td>' +
                          '</tr>'
                        );
                      }).join('') +
                    '</tbody>' +
                  '</table>' +
                '</div>' +
              '</div>') +
        '</div>'
      );
    },
    bind: function (ctx) {
      var root = document.querySelector('.enterprise-app');
      if (!root) return;
      root.addEventListener('click', function (e) {
        var tabBtn = e.target.closest('[data-admin-tab]');
        if (tabBtn) {
          var st = loadJSON(ADMIN_KEY, adminSeed);
          st.tab = tabBtn.dataset.adminTab;
          saveJSON(ADMIN_KEY, st);
          ctx.rerender();
          return;
        }
        var tog = e.target.closest('[data-admin-toggle]');
        if (tog) {
          var st2 = loadJSON(ADMIN_KEY, adminSeed);
          var row = st2.actions[Number(tog.dataset.adminToggle)];
          if (row) {
            if (!row.owner) { if (D.toast) D.toast('请先为该事项指定负责人'); return; }
            row.status = row.status === '已完成' ? '进行中' : '已完成';
            saveJSON(ADMIN_KEY, st2);
            ctx.rerender();
            if (D.toast) D.toast('待办状态已更新');
          }
          return;
        }
        var sup = e.target.closest('[data-admin-supply]');
        if (sup) {
          var st3 = loadJSON(ADMIN_KEY, adminSeed);
          var sRow = st3.supplies[Number(sup.dataset.adminSupply)];
          if (sRow) {
            sRow.status = sRow.status === '已发放归档' ? '待行政确认' : '已发放归档';
            saveJSON(ADMIN_KEY, st3);
            ctx.rerender();
            if (D.toast) D.toast('物资领用状态已更新');
          }
        }
      });
      root.addEventListener('change', function (e) {
        if (e.target.hasAttribute('data-admin-owner')) {
          var st = loadJSON(ADMIN_KEY, adminSeed);
          var row = st.actions[Number(e.target.dataset.adminOwner)];
          if (row) {
            row.owner = e.target.value;
            row.status = row.owner ? '进行中' : '待指定负责人';
            saveJSON(ADMIN_KEY, st);
            ctx.rerender();
            if (D.toast) D.toast(row.owner ? '已将负责人更新为 ' + row.owner : '已清空负责人');
          }
        }
      });
    }
  };

  var mallModule = {
    render: function () {
      var st = loadJSON(MALL_KEY, mallSeed);
      var urlTab = new URLSearchParams(location.search).get('tab');
      var currentTab = st.tabOverride || (urlTab === 'sandbox' ? 'sandbox' : st.tab);
      var qObj = st.questions[st.activeQuestion] || st.questions[0];
      var pendingCount = st.tickets.filter(function (t) { return t.status !== '已办结'; }).length;
      return (
        '<div>' +
          '<nav class="ent-tabs" aria-label="客服与售后视图">' +
            '<button type="button" class="ent-tab' + (currentTab === 'tickets' ? ' is-active' : '') + '" data-mall-tab="tickets">售后工单审批 <span>' + st.tickets.length + '</span></button>' +
            '<button type="button" class="ent-tab' + (currentTab === 'sandbox' ? ' is-active' : '') + '" data-mall-tab="sandbox">客服回复预览</button>' +
          '</nav>' +
          '<div class="ent-metrics">' +
            '<div class="ent-metric"><span>今日咨询与售后单</span><strong>42</strong><small>售前参数咨询 35 · 售后申请 7</small></div>' +
            '<div class="ent-metric"><span>常规咨询自动答复率</span><strong class="ent-color-green">83%</strong><small>依据公开商品说明直接回复</small></div>' +
            '<div class="ent-metric"><span>待值班主管审批</span><strong class="' + (pendingCount ? 'ent-color-orange' : '') + '">' + pendingCount + '</strong><small>涉及现金补偿与超期退换申请</small></div>' +
            '<div class="ent-metric"><span>知识库引用保护</span><strong>已启用</strong><small>内部补偿额度仅供核算不对外展示</small></div>' +
          '</div>' +
          (currentTab === 'tickets'
            ? '<div class="ent-panel ent-panel-flush">' +
                '<div class="ent-panel-head">' +
                  '<div><h3>售后工单与补偿审批列表</h3><p>常规参数咨询自动办结；涉及现金退赔或超出标准退货期的工单需值班主管确认后发送</p></div>' +
                  '<button type="button" class="ent-button" data-mall-tab="sandbox">查看客服回复预览</button>' +
                '</div>' +
                '<div class="ent-table-wrap" style="margin-top:16px">' +
                  '<table class="ent-table">' +
                    '<thead><tr><th>工单号 / 客户</th><th>客户诉求</th><th>拟定处理方案</th><th>处理方式</th><th>状态</th><th>操作</th></tr></thead>' +
                    '<tbody>' +
                      st.tickets.map(function (t, idx) {
                        return (
                          '<tr>' +
                            '<td><b>' + E(t.id) + '</b><small>' + E(t.buyer) + '</small></td>' +
                            '<td style="white-space:normal;min-width:190px">' + E(t.issue) + '</td>' +
                            '<td style="white-space:normal;min-width:240px">' + E(t.aiDraft) + '</td>' +
                            '<td><span class="ent-badge ' + E(t.badge) + '">' + E(t.mode) + '</span></td>' +
                            '<td>' + statusBadge(t.status) + '</td>' +
                            '<td>' +
                              (t.status === '已办结'
                                ? '<span class="ent-muted">已归档</span>'
                                : '<button type="button" class="ent-button ent-button-primary" style="min-height:30px;padding:4px 10px" data-mall-approve="' + idx + '">批准并发送</button>') +
                            '</td>' +
                          '</tr>'
                        );
                      }).join('') +
                    '</tbody>' +
                  '</table>' +
                '</div>' +
                '<div class="ent-table-footer"><span>共 ' + st.tickets.length + ' 条近期工单记录</span><span>审批记录同步归档至售后日报</span></div>' +
              '</div>'
            : '<div class="ent-panel">' +
                '<div class="ent-panel-head">' +
                  '<div><h3>客服答复引用范围预览</h3><p>对比客服助手内部参考的补偿规定与实际发送给买家的回复草稿，确认内部授权上限不会外露</p></div>' +
                  '<a class="ent-button" href="knowledge.html">' + I('shield', 14) + '<span>设置知识库引用范围</span></a>' +
                '</div>' +
                '<div class="v2-scenario-bar">' +
                  '<span class="ent-muted" style="font-size:12px">切换常见问题：</span>' +
                  st.questions.map(function (item, idx) {
                    return '<button type="button" class="v2-seg-btn' + (st.activeQuestion === idx ? ' is-selected' : '') + '" data-mall-q="' + idx + '">' + E(item.label) + '</button>';
                  }).join('') +
                '</div>' +
                '<div class="v2-reply-compare">' +
                  '<div class="v2-compare-pane">' +
                    '<div class="v2-compare-head"><strong>内部核算参考（不对买家展示）</strong><span class="v2-tag v2-tag-amber">内部可见</span></div>' +
                    '<p class="v2-compare-question">' + E(qObj.q) + '</p>' +
                    '<div class="v2-compare-item"><strong>公开商品说明（允许直接引用）</strong>' + E(qObj.publicCite) + '</div>' +
                    '<div class="v2-compare-item"><strong>内部售后标准（仅限核算参考）</strong>' + E(qObj.internalRule) + '</div>' +
                  '</div>' +
                  '<div class="v2-compare-pane is-out">' +
                    '<div class="v2-compare-head"><strong>拟发送给买家的回复内容</strong><span class="v2-tag v2-tag-green">' + E(qObj.checkNote) + '</span></div>' +
                    '<div class="v2-compare-reply">' + E(qObj.safeReply) + '</div>' +
                    '<p class="ent-muted" style="margin:0;font-size:12px;line-height:1.6">说明：涉及额外现金折价或超期退换时，系统会自动转为待审批工单并交由值班主管确认。</p>' +
                  '</div>' +
                '</div>' +
              '</div>') +
        '</div>'
      );
    },
    bind: function (ctx) {
      var root = document.querySelector('.enterprise-app');
      if (!root) return;
      root.addEventListener('click', function (e) {
        var tabBtn = e.target.closest('[data-mall-tab]');
        if (tabBtn) {
          var st = loadJSON(MALL_KEY, mallSeed);
          st.tab = tabBtn.dataset.mallTab;
          st.tabOverride = tabBtn.dataset.mallTab;
          saveJSON(MALL_KEY, st);
          ctx.rerender();
          return;
        }
        var qBtn = e.target.closest('[data-mall-q]');
        if (qBtn) {
          var st2 = loadJSON(MALL_KEY, mallSeed);
          st2.activeQuestion = Number(qBtn.dataset.mallQ);
          st2.tab = 'sandbox';
          st2.tabOverride = 'sandbox';
          saveJSON(MALL_KEY, st2);
          ctx.rerender();
          return;
        }
        var appBtn = e.target.closest('[data-mall-approve]');
        if (appBtn) {
          var st3 = loadJSON(MALL_KEY, mallSeed);
          var row = st3.tickets[Number(appBtn.dataset.mallApprove)];
          if (row) {
            row.status = '已办结';
            saveJSON(MALL_KEY, st3);
            ctx.rerender();
            if (D.toast) D.toast('已批准工单 ' + row.id + ' 并发送客服答复');
          }
        }
      });
    }
  };

  window.DSH_ENTERPRISE_APPS = window.DSH_ENTERPRISE_APPS || {};
  window.DSH_ENTERPRISE_APPS['admin-suite'] = adminModule;
  window.DSH_ENTERPRISE_APPS['mall-suite'] = mallModule;
}());
