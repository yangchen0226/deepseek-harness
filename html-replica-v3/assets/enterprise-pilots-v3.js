/* ==========================================================================
 * 企业业务应用标准 SaaS 模块集合 (enterprise-pilots-v3.js)
 * 遵循真实 B2B SaaS 信息架构：多模块导航页签 + 四宫格核心指标 + 筛选检索栏 + 结构化业务台账与详情弹窗
 * 全页面零表情符号、零底层技术黑话、零原型演示免责声明
 * ========================================================================== */
(function () {
  'use strict';

  var registry = window.DSH_ENTERPRISE_APPS = window.DSH_ENTERPRISE_APPS || {};
  function C() { return window.DSH_ENTERPRISE_CORE; }
  function E(v) { return C().E(v); }
  function I(n, s) { return C().I(n, s || 16); }
  function metrics(rows) {
    return '<div class="ent-metrics">' + rows.map(function (row) { return C().metric(row[0], String(row[1]), row[2], row[3]); }).join('') + '</div>';
  }

  /* ------------------------------------------------------------------------
   * 1. 新员工入职与带教系统 (onboarding-suite)
   * ------------------------------------------------------------------------ */
  var onboardState = { view: 'roster', selectedIdx: 0, query: '' };
  var ONBOARD_KEY = 'dsh-enterprise-onboarding-saas-v4';

  function defaultOnboardData() {
    return {
      hires: [
        {
          id: 'ONB-202612-01',
          name: '林小满',
          role: '高级产品经理',
          dept: '产品中心',
          joinDate: '2026-12-01',
          mentor: '林晓',
          materials: [
            { name: '身份证与工资卡信息登记', done: true },
            { name: '最高学历及学位证书扫描件', done: true },
            { name: '上家单位离职证明原件核验', done: true }
          ],
          devices: [
            { name: '办公笔记本电脑配发（IT 支持组已备妥）', done: true },
            { name: '办公区门禁卡及企业邮箱、企业微信开通', done: true }
          ],
          firstWeek: [
            { day: '第 1 天（周一）', task: '办理入职手续、领取办公设备及部门团队介绍', owner: '周宁 / 林晓', goal: '完成账号登录与环境配置' },
            { day: '第 2–3 天（周二至周三）', task: '熟悉产品线业务全景、客户画像与项目协作规范', owner: '林晓', goal: '掌握在研项目进展与文档目录' },
            { day: '第 5 天（周五）', task: '试用期首周复盘及双月关键目标对齐面谈', owner: '直属主管', goal: '确认试用期考核目标书' }
          ],
          notified: true
        },
        {
          id: 'ONB-202612-02',
          name: '苏澄',
          role: '商城内容运营',
          dept: '商城项目组',
          joinDate: '2026-12-02',
          mentor: '林悦',
          materials: [
            { name: '身份证与工资卡信息登记', done: true },
            { name: '最高学历及学位证书扫描件', done: false },
            { name: '上家单位离职证明原件核验', done: true }
          ],
          devices: [
            { name: '办公笔记本电脑与外接显示器配发', done: false },
            { name: '商城运营后台与客服工单系统权限开通', done: true }
          ],
          firstWeek: [
            { day: '第 1 天（周二）', task: '入职报到、设备领取及商城在售商品体系熟悉', owner: '周宁 / 林悦', goal: '开通运营后台基础权限' },
            { day: '第 2–3 天（周三至周四）', task: '学习商品服务说明、退换货流程与客服答复规范', owner: '林悦', goal: '完成 10 单历史工单复盘练习' },
            { day: '第 5 天（周五）', task: '独立完成首期商品专题内容排期提案', owner: '林悦', goal: '输出月度内容排期初稿' }
          ],
          notified: false
        },
        {
          id: 'ONB-202612-03',
          name: '陈予安',
          role: '经营数据分析师',
          dept: '运营中心',
          joinDate: '2026-12-04',
          mentor: '吴雨',
          materials: [
            { name: '身份证与工资卡信息登记', done: true },
            { name: '最高学历及学位证书扫描件', done: true },
            { name: '上家单位离职证明原件核验', done: true }
          ],
          devices: [
            { name: '高性能办公笔记本电脑配发', done: true },
            { name: '经营报表中心只读查询权限审批', done: true }
          ],
          firstWeek: [
            { day: '第 1 天（周四）', task: '办理入职手续、领取设备与核心业务指标口径培训', owner: '吴雨', goal: '熟悉周报与月报指标字典' },
            { day: '第 2 天（周五）', task: '参与运营周度复盘会并对接各业务线数据接口人', owner: '吴雨', goal: '明确试用期专项分析课题' }
          ],
          notified: true
        }
      ]
    };
  }

  registry['onboarding-suite'] = {
    render: function (ctx) {
      var data = C().load(ONBOARD_KEY, defaultOnboardData());
      var hires = data.hires || [];
      var q = onboardState.query.trim().toLowerCase();
      var visible = hires.filter(function (h) {
        return !q || (h.name + ' ' + h.role + ' ' + h.dept + ' ' + h.mentor + ' ' + h.id).toLowerCase().indexOf(q) >= 0;
      });
      var matReadyCount = hires.filter(function (h) { return h.materials.every(function (m) { return m.done; }); }).length;
      var devReadyCount = hires.filter(function (h) { return h.devices.every(function (d) { return d.done; }); }).length;
      var cur = hires[onboardState.selectedIdx] || hires[0];

      var nav = C().tabs([
        { id: 'roster', label: '拟入职人员台账', count: hires.length },
        { id: 'mentoring', label: '首周带教计划', count: hires.length },
        { id: 'division', label: '跨部门协同分工', count: 4 }
      ], onboardState.view);

      var kpis =
        '<div class="ent-metrics">' +
          C().metric('近期拟到岗人数', hires.length + ' 人', '未来 7 天内陆续报到', 'blue') +
          C().metric('入职资料齐套', matReadyCount + ' / ' + hires.length, (hires.length - matReadyCount) ? ((hires.length - matReadyCount) + ' 人待补交证明材料') : '全部核验通过', matReadyCount === hires.length ? 'green' : 'orange') +
          C().metric('办公设备与账号就绪', devReadyCount + ' / ' + hires.length, '到岗前 3 个工作日核查', 'blue') +
          C().metric('带教计划确认率', '100%', '均已指派直属业务导师', 'green') +
        '</div>';

      if (onboardState.view === 'mentoring') {
        kpis = metrics([
          ['带教员工人数', hires.length + ' 人', '每人均已制定首周计划', 'blue'],
          ['业务导师人数', new Set(hires.map(function (h) { return h.mentor; }).filter(Boolean)).size + ' 人', '按实际指派导师去重', 'purple'],
          ['首周交接事项', hires.reduce(function (n, h) { return n + h.firstWeek.length; }, 0) + ' 项', '覆盖培训、业务熟悉与复盘', 'blue'],
          ['计划覆盖率', Math.round(hires.filter(function (h) { return h.firstWeek.length && h.mentor; }).length / Math.max(1, hires.length) * 100) + '%', '已配导师且有首周安排', 'green']
        ]);
      } else if (onboardState.view === 'division') {
        var remaining = hires.reduce(function (n, h) { return n + h.materials.concat(h.devices).filter(function (x) { return !x.done; }).length; }, 0);
        var totalChecks = hires.reduce(function (n, h) { return n + h.materials.length + h.devices.length; }, 0);
        kpis = metrics([
          ['协同团队数', '4 个', '人事、IT、行政与用人部门', 'blue'],
          ['准备事项就绪率', Math.round((totalChecks - remaining) / Math.max(1, totalChecks) * 100) + '%', '按当前批次材料与设备核验项计算', 'green'],
          ['待办卡点数', remaining + ' 项', '未完成核验项需协同处理', remaining ? 'orange' : 'green'],
          ['协同通知已发送', hires.filter(function (h) { return h.notified; }).length + ' / ' + hires.length, '导师及 IT 支持组通知进度', 'purple']
        ]);
      }

      var bodyHtml = '';
      if (onboardState.view === 'roster') {
        bodyHtml =
          '<div class="ent-toolbar">' +
            '<div><h2>拟入职人员台账</h2><p class="ent-muted">按到岗节点核对新员工入职档案材料、办公设备与系统账号准备进度</p></div>' +
            '<div class="ent-actions">' +
              '<button type="button" class="ent-button ent-button-primary" data-onb-action="add-hire">' + I('plus-outline', 15) + '<span>新增拟入职员工</span></button>' +
            '</div>' +
          '</div>' +
          kpis +
          '<div class="ent-grid-main">' +
            '<section class="ent-panel">' +
              '<div class="ent-panel-head"><h3>拟入职员工列表</h3><span>点击行查看并勾选核验项</span></div>' +
              '<div class="ent-filter-bar">' +
                '<label class="ent-search">' + I('search-outline', 15) + '<input type="search" data-ent-input="onb-search" placeholder="搜索员工姓名、岗位、部门或编号…" value="' + E(onboardState.query) + '"></label>' +
              '</div>' +
              '<div class="ent-table-wrap"><table class="ent-table ent-onboarding-table"><thead><tr><th>入职编号 / 姓名</th><th>入职部门与岗位</th><th>预计到岗日期</th><th>带教导师</th><th>准备状态</th></tr></thead><tbody>' +
                (visible.length ? visible.map(function (h) {
                  var realIdx = hires.indexOf(h);
                  var allReady = h.materials.every(function (m) { return m.done; }) && h.devices.every(function (d) { return d.done; });
                  var isSel = cur && cur.id === h.id;
                  return '<tr class="saas-clickable-row' + (isSel ? ' is-selected' : '') + '" data-onb-action="select-hire" data-idx="' + realIdx + '">' +
                    '<td><b>' + E(h.name) + '</b><small>' + E(h.id) + '</small></td>' +
                    '<td>' + E(h.dept) + '<small>' + E(h.role) + '</small></td>' +
                    '<td>' + E(h.joinDate) + '</td>' +
                    '<td>' + E(h.mentor) + '</td>' +
                    '<td>' + C().badge(allReady ? '准备就绪' : '待补事项', allReady ? 'green' : 'orange') + '</td>' +
                  '</tr>';
                }).join('') : '<tr><td colspan="5">' + C().empty('没有匹配的拟入职记录') + '</td></tr>') +
              '</tbody></table></div>' +
            '</section>' +
            (cur ? (
              '<aside class="ent-panel">' +
                '<div class="ent-panel-head">' +
                  '<div><h3>' + E(cur.name) + ' · 入职准备核验单</h3><p>' + E(cur.dept) + ' · ' + E(cur.role) + ' · 导师 ' + E(cur.mentor) + '</p></div>' +
                  '<button type="button" class="ent-button ' + (cur.notified ? '' : 'ent-button-primary') + '" data-onb-action="push-wecom" data-idx="' + onboardState.selectedIdx + '">' +
                    I(cur.notified ? 'check-outline' : 'send-outline', 14) +
                    '<span>' + (cur.notified ? '已发送协同通知' : '发送协同通知') + '</span>' +
                  '</button>' +
                '</div>' +
                '<div class="saas-subblock">' +
                  '<h4>入职档案与资质材料核验</h4>' +
                  cur.materials.map(function (m, mIdx) {
                    return '<label class="saas-check-item"><input type="checkbox" data-onb-toggle="mat" data-m-idx="' + mIdx + '"' + (m.done ? ' checked' : '') + '><span>' + E(m.name) + '</span>' + C().badge(m.done ? '已核验' : '待补交', m.done ? 'green' : 'orange') + '</label>';
                  }).join('') +
                '</div>' +
                '<div class="saas-subblock" style="margin-top:14px">' +
                  '<h4>办公设备与系统权限开通</h4>' +
                  cur.devices.map(function (d, dIdx) {
                    return '<label class="saas-check-item"><input type="checkbox" data-onb-toggle="dev" data-d-idx="' + dIdx + '"' + (d.done ? ' checked' : '') + '><span>' + E(d.name) + '</span>' + C().badge(d.done ? '已就绪' : '办理中', d.done ? 'blue' : 'orange') + '</label>';
                  }).join('') +
                '</div>' +
              '</aside>'
            ) : '') +
          '</div>';
      } else if (onboardState.view === 'mentoring') {
        bodyHtml =
          '<div class="ent-toolbar">' +
            '<div><h2>首周带教计划</h2><p class="ent-muted">明确新员工入职首周每日交接安排、带教导师与阶段验收目标</p></div>' +
            '<div class="ent-actions">' +
              '<button type="button" class="ent-button ent-button-primary" data-onb-action="add-hire">' + I('plus-outline', 15) + '<span>新增拟入职员工</span></button>' +
            '</div>' +
          '</div>' +
          kpis +
          hires.map(function (h) {
            return '<section class="ent-panel">' +
              '<div class="ent-panel-head"><div><h3>' + E(h.name) + '（' + E(h.role) + '）· 首周带教安排</h3><p>所属部门：' + E(h.dept) + ' · 到岗日期：' + E(h.joinDate) + ' · 带教导师：' + E(h.mentor) + '</p></div>' + C().badge('已与导师确认', 'green') + '</div>' +
              '<div class="ent-table-wrap"><table class="ent-table"><thead><tr><th>阶段节点</th><th>培训与业务交接事项</th><th>协同负责人</th><th>阶段验收目标</th></tr></thead><tbody>' +
                h.firstWeek.map(function (row) {
                  return '<tr><td><b>' + E(row.day) + '</b></td><td class="saas-wrap-cell">' + E(row.task) + '</td><td>' + E(row.owner) + '</td><td>' + E(row.goal) + '</td></tr>';
                }).join('') +
              '</tbody></table></div>' +
            '</section>';
          }).join('');
      } else {
        var divisions = [
          ['人事共享组', '周宁', '劳动合同签署、身份证与学历学位材料核验、社保公积金增员申报', '到岗前 3 个工作日', '1 项待催交'],
          ['IT 技术支持组', '许行', '办公笔记本电脑初始化、企业邮箱与即时通讯账号开通、业务系统权限配置', '到岗前 2 个工作日', '1 台设备配发中'],
          ['行政服务组', '刘洋', '工位名牌布置、办公区门禁录入、新员工办公用品包发放', '到岗前 1 个工作日', '全部就绪'],
          ['用人部门导师', '各部门导师', '制定首周业务熟悉计划、指定历史项目参考文档、开展首周目标对齐面谈', '入职当日 10:00 前', '全部已确认']
        ];
        bodyHtml =
          '<div class="ent-toolbar">' +
            '<div><h2>跨部门协同分工</h2><p class="ent-muted">按到岗倒计时节点统一跟踪各职能团队的准备职责与完成状态</p></div>' +
          '</div>' +
          kpis +
          '<section class="ent-panel">' +
            '<div class="ent-panel-head"><div><h3>新员工入职跨部门标准协同清单</h3><p>提前对齐人事、办公支持、综合行政与业务导师交接事项</p></div></div>' +
            '<div class="ent-table-wrap"><table class="ent-table"><thead><tr><th>负责团队</th><th>对接负责人</th><th>标准准备职责</th><th>完成时限标准</th><th>当前批次状态</th></tr></thead><tbody>' +
              divisions.map(function (d) {
                return '<tr><td><b>' + E(d[0]) + '</b></td><td>' + E(d[1]) + '</td><td class="saas-wrap-cell">' + E(d[2]) + '</td><td>' + E(d[3]) + '</td><td>' + C().badge(d[4], d[4].indexOf('全部') === 0 ? 'green' : 'blue') + '</td></tr>';
              }).join('') +
            '</tbody></table></div>' +
          '</section>';
      }

      return nav + bodyHtml;
    },
    bind: function (ctx) {
      var root = document.querySelector('.enterprise-app');
      if (!root || root.dataset.onbBound) return;
      root.dataset.onbBound = '1';
      root.addEventListener('click', function (ev) {
        var tab = ev.target.closest('[data-ent-view]');
        if (tab) { onboardState.view = tab.dataset.entView; ctx.rerender(); return; }
        var btn = ev.target.closest('[data-onb-action]');
        if (!btn) return;
        var act = btn.dataset.onbAction;
        var data = C().load(ONBOARD_KEY, defaultOnboardData());
        if (act === 'select-hire') {
          onboardState.selectedIdx = Number(btn.dataset.idx) || 0;
          ctx.rerender();
        } else if (act === 'push-wecom') {
          var h = data.hires[onboardState.selectedIdx];
          if (h) {
            h.notified = true;
            C().save(ONBOARD_KEY, data);
            C().toast('已向导师「' + h.mentor + '」及 IT 支持组发送入职准备协同通知');
            ctx.rerender();
          }
        } else if (act === 'add-hire') {
          C().modal({
            title: '新增拟入职员工',
            submitLabel: '保存并生成准备单',
            body: '<div class="ent-form-grid">' +
              C().field('员工姓名', 'name', '') +
              C().field('入职岗位', 'role', '产品运营专员') +
              C().field('所属部门', 'dept', '人事行政部') +
              C().field('带教导师', 'mentor', '周宁') +
              C().field('预计到岗日期', 'joinDate', '2026-12-08', 'date') +
            '</div>',
            onSubmit: function (fd) {
              var name = String(fd.get('name') || '').trim();
              if (!name) return;
              data.hires.unshift({
                id: 'ONB-202612-0' + (data.hires.length + 1),
                name: name,
                role: String(fd.get('role') || '专员'),
                dept: String(fd.get('dept') || '人事行政部'),
                joinDate: String(fd.get('joinDate') || '2026-12-08'),
                mentor: String(fd.get('mentor') || '周宁'),
                materials: [{ name: '身份证与工资卡信息登记', done: false }, { name: '学历学位及离职证明原件核验', done: false }],
                devices: [{ name: '标准办公电脑与企业账号开通', done: false }],
                firstWeek: [{ day: '第 1 天', task: '办理报到手续与设备领取', owner: String(fd.get('mentor') || '周宁'), goal: '完成入职配置' }],
                notified: false
              });
              onboardState.selectedIdx = 0;
              onboardState.view = 'roster';
              C().save(ONBOARD_KEY, data);
              C().closeModal();
              ctx.rerender();
              C().toast('已创建「' + name + '」的入职准备核验单');
            }
          });
        }
      });
      root.addEventListener('input', function (ev) {
        if (ev.target.matches('[data-ent-input="onb-search"]')) {
          onboardState.query = ev.target.value;
          if (!ev.isComposing) ctx.rerender();
        }
      });
      root.addEventListener('change', function (ev) {
        var box = ev.target.closest('[data-onb-toggle]');
        if (!box) return;
        var data = C().load(ONBOARD_KEY, defaultOnboardData());
        var cur = data.hires[onboardState.selectedIdx];
        if (!cur) return;
        var item = box.dataset.onbToggle === 'mat' ? cur.materials[Number(box.dataset.mIdx)] : cur.devices[Number(box.dataset.dIdx)];
        if (item) item.done = box.checked;
        C().save(ONBOARD_KEY, data);
        ctx.rerender();
      });
    }
  };

  /* ------------------------------------------------------------------------
   * 2. 会议纪要与督办台账 (admin-meeting-suite)
   * ------------------------------------------------------------------------ */
  var meetingState = { view: 'actions', filter: 'all', query: '', selectedMtg: 0 };
  var MEETING_KEY = 'dsh-enterprise-meeting-saas-v4';

  function defaultMeetingData() {
    return {
      meetings: [
        {
          id: 'MTG-202611-18',
          title: '人事行政部周度例会',
          time: '2026-11-28 10:00–10:45',
          room: '三楼 302 会议室',
          host: '刘洋',
          attendees: '周宁、刘洋、林晓、许行 等 6 人',
          excerpt: '08:15 周宁：下周三位新员工陆续报到，办公电脑与账号权限请提前三个工作日确认完毕。\n19:42 刘洋：新版入职材料核验指引需要在本周五前修订发布；三楼会议室的扩音与拾音设备巡检单会后明确具体责任人。',
          resolutions: [
            '统一启用新版岗位五维评估标准，所有面试邀约与淘汰通知须经招聘负责人复核确认后发出',
            '新员工办公设备与账号准备节点统一提前至到岗前 3 个工作日自动触发协同通知'
          ]
        },
        {
          id: 'MTG-202611-17',
          title: '双十二大促客服与物流协同评审会',
          time: '2026-11-27 15:00–15:50',
          room: '五楼 501 会议室',
          host: '林悦',
          attendees: '林悦、陈敏、张凯、赵晴 等 8 人',
          excerpt: '12:10 林悦：大促期间外箱轻微挤压类工单由一线客服按标准发放 20 元补偿券，超过 100 元退赔统一流转主管审批。\n28:30 陈敏：重点大客户定制订单需每日同步发货批次。',
          resolutions: [
            '明确大促售后分级响应标准：常规商品参数咨询即时引用公开说明答复，超额补偿由主管审批',
            '每日 18:00 自动汇总高频售后问题并补充至商品常见问答库'
          ]
        }
      ],
      actions: [
        { id: 'ACT-101', task: '核对下周拟入职员工办公电脑与门禁卡准备清单', meeting: '人事行政部周度例会', timeRef: '08:15', owner: '许行（IT 支持组）', due: '2026-11-29', status: '已发送提醒' },
        { id: 'ACT-102', task: '修订并发布 2026 现行休假与差旅标准查询说明', meeting: '人事行政部周度例会', timeRef: '14:20', owner: '刘洋（行政组）', due: '2026-11-30', status: '进行中' },
        { id: 'ACT-103', task: '更新新员工入职材料指引并补齐首周带教模板', meeting: '人事行政部周度例会', timeRef: '19:42', owner: '', due: '2026-11-29', status: '待指派' },
        { id: 'ACT-104', task: '完成三楼会议室扩音与录音设备月度巡检登记', meeting: '人事行政部周度例会', timeRef: '21:05', owner: '', due: '2026-12-01', status: '待指派' },
        { id: 'ACT-105', task: '补充人体工学椅冬季配件安装说明至商品常见问答库', meeting: '双十二大促客服与物流协同评审会', timeRef: '31:10', owner: '林悦（商城运营）', due: '2026-11-28', status: '已完成' }
      ],
      reminders: [
        { time: '今天 10:50', target: '许行（IT 支持组）', channel: '企业微信工作通知', item: 'ACT-101 · 核对下周拟入职员工办公电脑清单', receipt: '已读 · 处理中' },
        { time: '今天 09:15', target: '刘洋（行政组）', channel: '企业微信工作通知', item: 'ACT-102 · 修订休假与差旅标准查询说明（距截止剩余 24 小时）', receipt: '已读' },
        { time: '昨天 16:00', target: '林悦（商城运营）', channel: '企业微信工作通知', item: 'ACT-105 · 补充商品常见问答库条目', receipt: '已办结确认' }
      ]
    };
  }

  registry['admin-meeting-suite'] = {
    render: function (ctx) {
      var data = C().load(MEETING_KEY, defaultMeetingData());
      var actions = data.actions || [];
      var meetings = data.meetings || [];
      var missingCount = actions.filter(function (a) { return !a.owner; }).length;
      var doneCount = actions.filter(function (a) { return a.status === '已完成'; }).length;

      var nav = C().tabs([
        { id: 'actions', label: '待办督办台账', count: actions.length },
        { id: 'minutes', label: '会议纪要归档', count: meetings.length },
        { id: 'reminders', label: '催办通知记录', count: (data.reminders || []).length }
      ], meetingState.view);

      var kpis =
        '<div class="ent-metrics">' +
          C().metric('本月归档会议', '12 场', '决议与发言时间点完整留档', 'blue') +
          C().metric('跟踪中待办事项', (actions.length - doneCount) + ' 项', '共 ' + actions.length + ' 项会议决议行动项', 'purple') +
          C().metric('待指派责任人', missingCount + ' 项', missingCount ? '需会议组织人补充指派' : '全部事项均已落实到人', missingCount ? 'orange' : 'green') +
          C().metric('按期办结率', '94%', '到期前 24 小时自动发送提醒', 'green') +
        '</div>';

      if (meetingState.view === 'minutes') {
        kpis = metrics([
          ['当前归档会议', meetings.length + ' 场', '当前会议纪要目录', 'blue'],
          ['已归档决议', meetings.reduce(function (n, m) { return n + m.resolutions.length; }, 0) + ' 条', '每项决议保留正式结论', 'purple'],
          ['关联行动项', actions.filter(function (a) { return meetings.some(function (m) { return m.title === a.meeting; }); }).length + ' 项', '可从纪要追踪待办', 'blue'],
          ['录音摘录覆盖率', Math.round(meetings.filter(function (m) { return m.excerpt; }).length / Math.max(1, meetings.length) * 100) + '%', '含关键发言与时间点', 'green']
        ]);
      } else if (meetingState.view === 'reminders') {
        var reminders = data.reminders || [];
        kpis = metrics([
          ['已发送催办通知', reminders.length + ' 条', '全部通知记录', 'blue'],
          ['通知责任人数', new Set(reminders.map(function (r) { return r.target; })).size + ' 人', '按接收责任人去重', 'purple'],
          ['已有处理回执', reminders.filter(function (r) { return r.receipt; }).length + ' 条', '已读、处理中与办结回执', 'green'],
          ['已办结通知', reminders.filter(function (r) { return r.receipt.indexOf('办结') >= 0; }).length + ' 条', '已确认完成的催办事项', 'green']
        ]);
      }

      if (meetingState.view === 'actions') {
        var q = meetingState.query.trim().toLowerCase();
        var filtered = actions.filter(function (a) {
          if (meetingState.filter === 'unassigned' && a.owner) return false;
          if (meetingState.filter === 'open' && a.status === '已完成') return false;
          if (meetingState.filter === 'done' && a.status !== '已完成') return false;
          if (q && (a.id + ' ' + a.task + ' ' + a.meeting + ' ' + a.owner).toLowerCase().indexOf(q) < 0) return false;
          return true;
        });

        return nav +
          '<div class="ent-toolbar">' +
            '<div><h2>会议待办督办</h2><p class="ent-muted">结构化跟进会议拍板行动项、具体责任人与截止前催办状态</p></div>' +
            '<div class="ent-actions">' +
              '<button type="button" class="ent-button" data-mtg-action="add-action">' + I('plus-outline', 14) + '<span>新增待办</span></button>' +
              '<button type="button" class="ent-button ent-button-primary" data-mtg-action="push-all-reminders">' + I('send-outline', 14) + '<span>批量发送到期提醒</span></button>' +
            '</div>' +
          '</div>' +
          kpis +
          '<section class="ent-panel">' +
            '<div class="ent-filter-bar">' +
              '<label class="ent-search">' + I('search-outline', 15) + '<input type="search" data-ent-input="mtg-search" placeholder="搜索事项编号、内容、会议或责任人…" value="' + E(meetingState.query) + '"></label>' +
              '<select class="ent-select" data-mtg-filter aria-label="事项状态筛选">' +
                '<option value="all"' + (meetingState.filter === 'all' ? ' selected' : '') + '>全部事项（' + actions.length + '）</option>' +
                '<option value="unassigned"' + (meetingState.filter === 'unassigned' ? ' selected' : '') + '>待指派责任人（' + missingCount + '）</option>' +
                '<option value="open"' + (meetingState.filter === 'open' ? ' selected' : '') + '>跟进中</option>' +
                '<option value="done"' + (meetingState.filter === 'done' ? ' selected' : '') + '>已完成</option>' +
              '</select>' +
            '</div>' +
            '<div class="ent-table-wrap"><table class="ent-table ent-meeting-table"><thead><tr><th>编号</th><th>待办事项内容</th><th>来源会议与时间点</th><th>责任人</th><th>截止日期</th><th>状态</th><th>操作</th></tr></thead><tbody>' +
              (filtered.length ? filtered.map(function (act) {
                var realIdx = actions.indexOf(act);
                var stTone = act.status === '已完成' ? 'green' : !act.owner ? 'orange' : 'blue';
                return '<tr>' +
                  '<td><b>' + E(act.id) + '</b></td>' +
                  '<td class="saas-wrap-cell"><b>' + E(act.task) + '</b></td>' +
                  '<td>' + E(act.meeting) + '<small>录音位置 ' + E(act.timeRef) + '</small></td>' +
                  '<td>' + (act.owner ? E(act.owner) : '<span class="ent-muted">未指派</span>') + '</td>' +
                  '<td>' + E(act.due) + '</td>' +
                  '<td>' + C().badge(act.status, stTone) + '</td>' +
                  '<td><div class="ent-inline">' +
                    '<button type="button" class="ent-button" data-mtg-action="assign-owner" data-idx="' + realIdx + '">' + (act.owner ? '调整 / 催办' : '指派责任人') + '</button>' +
                    (act.status !== '已完成' ? '<button type="button" class="ent-button" data-mtg-action="mark-done" data-idx="' + realIdx + '">标记完成</button>' : '') +
                  '</div></td>' +
                '</tr>';
              }).join('') : '<tr><td colspan="7">' + C().empty('没有符合筛选条件的待办事项') + '</td></tr>') +
            '</tbody></table></div>' +
          '</section>';
      }

      if (meetingState.view === 'minutes') {
        var curMtg = meetings[meetingState.selectedMtg] || meetings[0];
        var relatedActs = actions.filter(function (a) { return curMtg && a.meeting === curMtg.title; });
        return nav +
          '<div class="ent-toolbar">' +
            '<div><h2>会议纪要归档</h2><p class="ent-muted">查阅各场例会正式决议、关键发言时间点与关联行动项</p></div>' +
            '<div class="ent-actions">' +
              '<button type="button" class="ent-button ent-button-primary" data-mtg-action="add-action">' + I('plus-outline', 14) + '<span>新增待办</span></button>' +
            '</div>' +
          '</div>' +
          kpis +
          '<div class="ent-grid-main">' +
            '<section class="ent-panel">' +
              '<div class="ent-panel-head"><h3>归档会议列表</h3><span>共 ' + meetings.length + ' 场例会</span></div>' +
              '<div class="ent-table-wrap"><table class="ent-table"><thead><tr><th>会议编号 / 主题</th><th>会议时间与地点</th><th>主持人</th></tr></thead><tbody>' +
                meetings.map(function (m, idx) {
                  return '<tr class="saas-clickable-row' + (idx === meetingState.selectedMtg ? ' is-selected' : '') + '" data-mtg-action="select-mtg" data-idx="' + idx + '">' +
                    '<td><b>' + E(m.title) + '</b><small>' + E(m.id) + '</small></td>' +
                    '<td>' + E(m.time) + '<small>' + E(m.room) + '</small></td>' +
                    '<td>' + E(m.host) + '</td>' +
                  '</tr>';
                }).join('') +
              '</tbody></table></div>' +
            '</section>' +
            (curMtg ? (
              '<aside class="ent-panel">' +
                '<div class="ent-panel-head"><div><h3>' + E(curMtg.title) + '</h3><p>' + E(curMtg.time) + ' · ' + E(curMtg.room) + ' · 参会：' + E(curMtg.attendees) + '</p></div>' + C().badge('已归档', 'green') + '</div>' +
                '<div class="saas-subblock">' +
                  '<h4>正式会议决议</h4>' +
                  '<ul class="saas-clean-list">' + curMtg.resolutions.map(function (r) { return '<li>' + E(r) + '</li>'; }).join('') + '</ul>' +
                '</div>' +
                '<div class="saas-subblock" style="margin-top:14px">' +
                  '<h4>关键发言摘录（含录音时间点）</h4>' +
                  '<div class="saas-quote-box">' + E(curMtg.excerpt) + '</div>' +
                '</div>' +
                '<div class="saas-subblock" style="margin-top:14px">' +
                  '<h4>本场会议关联待办（' + relatedActs.length + ' 项）</h4>' +
                  relatedActs.map(function (ra) {
                    return '<div class="saas-mini-row"><span>' + E(ra.task) + '</span>' + C().badge(ra.owner || '待指派', ra.owner ? 'blue' : 'orange') + '</div>';
                  }).join('') +
                '</div>' +
              '</aside>'
            ) : '') +
          '</div>';
      }

      return nav +
        '<div class="ent-toolbar">' +
          '<div><h2>催办通知记录</h2><p class="ent-muted">截止前 24 小时向责任人发送工作通知并记录处理回执</p></div>' +
          '<div class="ent-actions">' +
            '<button type="button" class="ent-button ent-button-primary" data-mtg-action="push-all-reminders">' + I('send-outline', 14) + '<span>批量发送到期提醒</span></button>' +
          '</div>' +
        '</div>' +
        kpis +
        '<section class="ent-panel">' +
          '<div class="ent-panel-head"><div><h3>催办提醒发送台账</h3><p>同步企业微信工作通知送达与已读回执状态</p></div></div>' +
          '<div class="ent-table-wrap"><table class="ent-table"><thead><tr><th>发送时间</th><th>接收责任人</th><th>通知方式</th><th>关联待办事项</th><th>状态回执</th></tr></thead><tbody>' +
            (data.reminders || []).map(function (r) {
              return '<tr><td>' + E(r.time) + '</td><td><b>' + E(r.target) + '</b></td><td>' + E(r.channel) + '</td><td class="saas-wrap-cell">' + E(r.item) + '</td><td>' + C().badge(r.receipt, 'green') + '</td></tr>';
            }).join('') +
          '</tbody></table></div>' +
        '</section>';
    },
    bind: function (ctx) {
      var root = document.querySelector('.enterprise-app');
      if (!root || root.dataset.mtgBound) return;
      root.dataset.mtgBound = '1';
      root.addEventListener('click', function (ev) {
        var tab = ev.target.closest('[data-ent-view]');
        if (tab) { meetingState.view = tab.dataset.entView; ctx.rerender(); return; }
        var btn = ev.target.closest('[data-mtg-action]');
        if (!btn) return;
        var act = btn.dataset.mtgAction;
        var data = C().load(MEETING_KEY, defaultMeetingData());
        if (act === 'select-mtg') {
          meetingState.selectedMtg = Number(btn.dataset.idx) || 0;
          ctx.rerender();
        } else if (act === 'push-all-reminders') {
          var count = 0;
          data.actions.forEach(function (a) {
            if (a.owner && a.status !== '已完成') { a.status = '已发送提醒'; count++; }
          });
          data.reminders.unshift({
            time: '刚刚',
            target: '相关责任人（' + count + ' 人）',
            channel: '企业微信工作通知',
            item: '批量发送近期会议待办到期提醒',
            receipt: '已送达'
          });
          C().save(MEETING_KEY, data);
          C().toast('已向 ' + count + ' 项待办事项的责任人发送到期提醒');
          ctx.rerender();
        } else if (act === 'mark-done') {
          var target = data.actions[Number(btn.dataset.idx) || 0];
          if (target) {
            target.status = '已完成';
            C().save(MEETING_KEY, data);
            C().toast('已将「' + target.id + '」标记为已完成');
            ctx.rerender();
          }
        } else if (act === 'assign-owner') {
          var idx = Number(btn.dataset.idx) || 0;
          var item = data.actions[idx];
          if (!item) return;
          C().modal({
            title: '指派事项责任人与截止期 · ' + item.id,
            submitLabel: '保存并发送提醒',
            body: '<p class="ent-muted">' + E(item.task) + '（来源：' + E(item.meeting) + ' · 录音位置 ' + E(item.timeRef) + '）</p>' +
              '<div class="ent-form-grid">' +
                C().select('责任人', 'owner', ['周宁（人事组）', '刘洋（行政组）', '林晓（产品中心）', '许行（IT 支持组）', '林悦（商城运营）'], item.owner || '刘洋（行政组）') +
                C().field('截止日期', 'due', item.due, 'date') +
              '</div>',
            onSubmit: function (fd) {
              item.owner = String(fd.get('owner') || '刘洋（行政组）');
              item.due = String(fd.get('due') || item.due);
              item.status = '已发送提醒';
              data.reminders.unshift({
                time: '刚刚',
                target: item.owner,
                channel: '企业微信工作通知',
                item: item.id + ' · ' + item.task,
                receipt: '已送达'
              });
              C().save(MEETING_KEY, data);
              C().closeModal();
              ctx.rerender();
              C().toast('已指派责任人「' + item.owner + '」并发送提醒');
            }
          });
        } else if (act === 'add-action') {
          C().modal({
            title: '新增会议待办事项',
            submitLabel: '创建待办事项',
            body: C().field('待办事项内容', 'task', '') +
              '<div class="ent-form-grid">' +
                C().select('来源会议', 'meeting', data.meetings.map(function (m) { return m.title; }), data.meetings[0].title) +
                C().select('责任人', 'owner', ['周宁（人事组）', '刘洋（行政组）', '林晓（产品中心）', '许行（IT 支持组）'], '刘洋（行政组）') +
                C().field('截止日期', 'due', '2026-12-03', 'date') +
                C().field('录音参考位置', 'timeRef', '15:00') +
              '</div>',
            onSubmit: function (fd) {
              var taskText = String(fd.get('task') || '').trim();
              if (!taskText) return;
              data.actions.unshift({
                id: 'ACT-' + (101 + data.actions.length),
                task: taskText,
                meeting: String(fd.get('meeting') || '部门例会'),
                timeRef: String(fd.get('timeRef') || '—'),
                owner: String(fd.get('owner') || ''),
                due: String(fd.get('due') || '2026-12-03'),
                status: '进行中'
              });
              C().save(MEETING_KEY, data);
              C().closeModal();
              ctx.rerender();
              C().toast('已新增会议待办事项');
            }
          });
        }
      });
      root.addEventListener('input', function (ev) {
        if (ev.target.matches('[data-ent-input="mtg-search"]')) {
          meetingState.query = ev.target.value;
          if (!ev.isComposing) ctx.rerender();
        }
      });
      root.addEventListener('change', function (ev) {
        if (ev.target.matches('[data-mtg-filter]')) {
          meetingState.filter = ev.target.value;
          ctx.rerender();
        }
      });
    }
  };

  /* ------------------------------------------------------------------------
   * 3. 商城客服与售后工单系统 (mall-service-suite)
   * ------------------------------------------------------------------------ */
  var mallState = { view: 'tickets', filter: 'all', query: '' };
  var MALL_KEY = 'dsh-enterprise-mall-saas-v4';

  function defaultMallData() {
    return {
      tickets: [
        {
          id: 'AS-20261128-01',
          orderNo: 'ORD-889204',
          buyer: '客户 晨光*',
          product: '云感人体工学椅 Pro（曜石黑）',
          amount: '¥1,299',
          issue: '签收时快递外包装箱一角压瘪，询问最高补偿标准',
          questionQuote: '快递外箱压瘪了一角，里面还没全拆，你们最多能赔多少？出厂底价多少？',
          internalBasis: '依据《售后分级补偿核算规范》第 3.2 条：单件核算成本 460 元（严禁对外透露）；商品本体完好的外箱挤压属一级轻微瑕疵，一线客服可直接发放 20 元无门槛补偿券；配件磕碰补偿上限不超过实付金额 15%（仅作内部核算控制，不向客户表述比例上限）。',
          draftReply: '非常抱歉物流外箱挤压影响了您的收货体验。若您拆箱确认座椅本体完好且功能正常，我们可立即为您申请一张 20 元商城无门槛补偿券；若拆封后发现任何配件存在划痕或磕碰，我们将免费为您补寄全新原装配件。',
          scheme: '发放 20 元无门槛补偿券',
          status: '待客服复核'
        },
        {
          id: 'AS-20261128-02',
          orderNo: 'ORD-889176',
          buyer: '客户 木子*',
          product: '双电机智能升降桌 1.6m',
          amount: '¥2,199',
          issue: '反馈扶手配件安装略紧，要求直接退赔 300 元现金',
          questionQuote: '升降桌侧边挂架装起来有点紧，不想退换货，直接给我退 300 元现金吧。',
          internalBasis: '依据《售后分级补偿核算规范》第 4.1 条：客户诉求现金退赔 300 元，超过一线客服直接处理权限（单笔现金退赔上限 100 元），须转交售后主管审批，优先提供免费上门调试或更换配件方案。',
          draftReply: '非常重视您反馈的配件安装问题。我们已为您登记优先售后单，可安排服务工程师免费上门为您调试或更换全新侧边挂架；关于您提出的现金补偿诉求，已同步提交售后主管优先审核，将在 15 分钟内给您明确答复。',
          scheme: '超 100 元红线 · 转主管审批',
          status: '待主管审批'
        },
        {
          id: 'AS-20261128-03',
          orderNo: 'ORD-889142',
          buyer: '客户 阿泽*',
          product: '云感人体工学椅 Pro（星云灰）',
          amount: '¥1,299',
          issue: '咨询座椅日常最大承重、质保年限及退换货条件',
          questionQuote: '这款椅子最大承重多少公斤？质保几年？支持七天无理由吗？',
          internalBasis: '依据《商品公开规格与质保服务说明》第 2.1 条（公开资料，允许直接引用条款答复客户）：铝合金五星脚日常承重 150kg，整机享受 3 年质保与 7 天无理由退换服务。',
          draftReply: '您好，云感人体工学椅 Pro 日常使用承重达 150kg（铝合金五星脚通过 1136kg 静压测试），支持 7 天无理由退换与整机 3 年质保服务，质保期内核心部件提供免费上门更换。',
          scheme: '引用公开产品说明答复',
          status: '已办结'
        },
        {
          id: 'AS-20261128-04',
          orderNo: 'ORD-889119',
          buyer: '客户 远航*',
          product: '智能恒温办公杯套装',
          amount: '¥299',
          issue: '询问企业采购增值税专用发票开具时效',
          questionQuote: '公司采购了 10 套恒温杯，请问确认收货后多久能开具增值税专用发票？',
          internalBasis: '依据《商城发票与企业集采服务说明》第 1.4 条（公开资料）：订单确认收货后 1–2 个工作日内开具电子增值税专用发票并发送至登记邮箱。',
          draftReply: '您好，企业采购订单在确认收货后 1–2 个工作日内即可开具电子增值税专用发票，开具后会自动发送至您预留的财务邮箱。',
          scheme: '引用公开财税服务说明',
          status: '待客服复核'
        }
      ],
      policies: [
        ['POL-01', '外包装挤压（商品本体完好）', '发放 20 元无门槛补偿券', '无需升级（≤50 元券）', '仅内部核算 · 严禁外露成本与补偿上限', '生效中'],
        ['POL-02', '非核心配件轻微划痕或漏发', '免费补寄配件 + 30 元补偿券', '折让超实付 15% 需审批', '仅内部核算 · 严禁外露最高折让比例', '生效中'],
        ['POL-03', '大额现金退赔或批量异常索赔', '登记工单并安抚客户', '超过 100 元强制转主管审批', '未获审批前禁止对外承诺具体现金金额', '生效中']
      ],
      faqs: [
        ['FAQ-101', '云感人体工学椅系列', '铝合金五星脚日常承重 150kg，整机享 3 年质保，质保期内气压棒与底盘免费上门换新。', '《商品公开规格与质保说明》第 2.1 条', '允许直接发送客户', '2026-11-26'],
        ['FAQ-102', '全品类常规商品', '签收次日起 7 日内商品完好、配件齐全支持无理由退换；质量问题运费由商家承担。', '《商城退换货服务规范》第 1.1 条', '允许直接发送客户', '2026-11-24'],
        ['FAQ-103', '智能恒温办公杯', '内胆采用 316 奥氏体不锈钢材质，底座支持 55℃ 恒温保温，整机享 1 年以换代修服务。', '《商品公开规格与质保说明》第 5.3 条', '允许直接发送客户', '2026-11-20'],
        ['FAQ-104', '企业集采与发票服务', '支持开具增值税普通发票与专用发票，确认收货后 1–2 个工作日发送至指定邮箱。', '《商城发票与集采说明》第 1.4 条', '允许直接发送客户', '2026-11-18']
      ]
    };
  }

  registry['mall-service-suite'] = {
    render: function (ctx) {
      var data = C().load(MALL_KEY, defaultMallData());
      var tickets = data.tickets || [];
      var pendingReview = tickets.filter(function (t) { return t.status === '待客服复核'; }).length;
      var pendingManager = tickets.filter(function (t) { return t.status === '待主管审批'; }).length;

      var nav = C().tabs([
        { id: 'tickets', label: '售后工单工作台', count: tickets.length },
        { id: 'policies', label: '补偿标准与保密规则', count: data.policies.length },
        { id: 'faq', label: '商品公开问答库', count: data.faqs.length }
      ], mallState.view);

      var kpis =
        '<div class="ent-metrics">' +
          C().metric('今日受理售后工单', '28 单', '当前待复核 ' + pendingReview + ' 单', 'blue') +
          C().metric('平均首次响应时长', '1 分 40 秒', '较上周缩短 42%', 'green') +
          C().metric('超额退赔待主管审批', pendingManager + ' 单', '单笔超 100 元由主管把关', pendingManager ? 'orange' : 'green') +
          C().metric('内部底价保密合规率', '100%', '核算成本与赔付上限零外露', 'green') +
        '</div>';

      if (mallState.view === 'policies') {
        kpis = metrics([
          ['生效补偿规则', data.policies.filter(function (p) { return p[5] === '生效中'; }).length + ' 条', '当前启用的分级补偿标准', 'blue'],
          ['覆盖客诉场景', new Set(data.policies.map(function (p) { return p[1]; })).size + ' 类', '外箱、配件与异常索赔', 'purple'],
          ['现金主管审批阈值', '超过 ¥100', '折让超实付 15% 也需审批', 'orange'],
          ['保密要求覆盖率', Math.round(data.policies.filter(function (p) { return p[4]; }).length / Math.max(1, data.policies.length) * 100) + '%', '每条规则均声明对外沟通边界', 'green']
        ]);
      } else if (mallState.view === 'faq') {
        kpis = metrics([
          ['公开问答条目', data.faqs.length + ' 条', '经审核允许直接对外答复', 'blue'],
          ['覆盖商品与服务', new Set(data.faqs.map(function (f) { return f[1]; })).size + ' 类', '规格、退换货与发票说明', 'purple'],
          ['条款出处覆盖率', Math.round(data.faqs.filter(function (f) { return f[3]; }).length / Math.max(1, data.faqs.length) * 100) + '%', '正式说明章节可追溯', 'green'],
          ['最近更新日期', data.faqs.map(function (f) { return f[5]; }).sort().reverse()[0] || '暂无', '按公开问答最近维护日期', 'blue']
        ]);
      }

      if (mallState.view === 'tickets') {
        var q = mallState.query.trim().toLowerCase();
        var filtered = tickets.filter(function (t) {
          if (mallState.filter !== 'all' && t.status !== mallState.filter) return false;
          if (q && (t.id + ' ' + t.orderNo + ' ' + t.buyer + ' ' + t.product + ' ' + t.issue).toLowerCase().indexOf(q) < 0) return false;
          return true;
        });

        return nav +
          '<div class="ent-toolbar">' +
            '<div><h2>售后工单工作台</h2><p class="ent-muted">统一受理商品咨询与退赔诉求，内部核算标准与对外客户答复严格分离</p></div>' +
            '<div class="ent-actions">' +
              '<a class="ent-button" href="knowledge.html">' + I('shield-outline', 14) + '<span>管理资料库权限</span></a>' +
              '<button type="button" class="ent-button ent-button-primary" data-mall-action="new-ticket">' + I('plus-outline', 14) + '<span>登记售后工单</span></button>' +
            '</div>' +
          '</div>' +
          kpis +
          '<section class="ent-panel">' +
            '<div class="ent-filter-bar">' +
              '<label class="ent-search">' + I('search-outline', 15) + '<input type="search" data-ent-input="mall-search" placeholder="搜索工单号、订单号、商品或客户诉求…" value="' + E(mallState.query) + '"></label>' +
              '<select class="ent-select" data-mall-filter aria-label="工单状态筛选">' +
                '<option value="all"' + (mallState.filter === 'all' ? ' selected' : '') + '>全部工单（' + tickets.length + '）</option>' +
                '<option value="待客服复核"' + (mallState.filter === '待客服复核' ? ' selected' : '') + '>待客服复核（' + pendingReview + '）</option>' +
                '<option value="待主管审批"' + (mallState.filter === '待主管审批' ? ' selected' : '') + '>待主管审批（' + pendingManager + '）</option>' +
                '<option value="已办结"' + (mallState.filter === '已办结' ? ' selected' : '') + '>已办结</option>' +
              '</select>' +
            '</div>' +
            '<div class="ent-table-wrap"><table class="ent-table"><thead><tr><th>工单号 / 订单号</th><th>商品与实付金额</th><th>客户诉求摘要</th><th>建议处理方案</th><th>状态</th><th>操作</th></tr></thead><tbody>' +
              (filtered.length ? filtered.map(function (t) {
                var realIdx = tickets.indexOf(t);
                var tone = t.status === '已办结' ? 'green' : t.status === '待主管审批' ? 'purple' : 'orange';
                return '<tr>' +
                  '<td><b>' + E(t.id) + '</b><small>' + E(t.orderNo) + ' · ' + E(t.buyer) + '</small></td>' +
                  '<td><b>' + E(t.product) + '</b><small>实付 ' + E(t.amount) + '</small></td>' +
                  '<td class="saas-wrap-cell">' + E(t.issue) + '</td>' +
                  '<td>' + E(t.scheme) + '</td>' +
                  '<td>' + C().badge(t.status, tone) + '</td>' +
                  '<td><button type="button" class="ent-button ' + (t.status === '已办结' ? '' : 'ent-button-primary') + '" data-mall-action="inspect-ticket" data-idx="' + realIdx + '">' + (t.status === '已办结' ? '查看详情' : t.status === '待主管审批' ? '主管审批' : '复核答复') + '</button></td>' +
                '</tr>';
              }).join('') : '<tr><td colspan="6">' + C().empty('没有符合筛选条件的售后工单') + '</td></tr>') +
            '</tbody></table></div>' +
          '</section>';
      }

      if (mallState.view === 'policies') {
        return nav +
          '<div class="ent-toolbar">' +
            '<div><h2>补偿标准与保密规则</h2><p class="ent-muted">内部成本与最高补偿比例仅供内部核定档位使用，对外答复自动屏蔽敏感核算字段</p></div>' +
            '<div class="ent-actions"><a class="ent-button" href="knowledge.html">前往资料库修订条款</a></div>' +
          '</div>' +
          kpis +
          '<section class="ent-panel">' +
            '<div class="ent-panel-head"><div><h3>售后分级补偿核算标准</h3><p>超出一线客服权限的现金退赔单自动流转售后主管审批</p></div></div>' +
            '<div class="ent-table-wrap"><table class="ent-table"><thead><tr><th>规则编号</th><th>适用售后场景</th><th>一线客服处理权限</th><th>主管审批阈值</th><th>对外沟通保密要求</th><th>状态</th></tr></thead><tbody>' +
              data.policies.map(function (p) {
                return '<tr><td><b>' + E(p[0]) + '</b></td><td><b>' + E(p[1]) + '</b></td><td>' + E(p[2]) + '</td><td>' + E(p[3]) + '</td><td>' + C().badge(p[4], 'orange') + '</td><td>' + C().badge(p[5], 'green') + '</td></tr>';
              }).join('') +
            '</tbody></table></div>' +
          '</section>';
      }

      return nav +
        '<div class="ent-toolbar">' +
          '<div><h2>商品公开问答库</h2><p class="ent-muted">经产品与法务审核公开的标准口径，客服可直接引用原文答复客户咨询</p></div>' +
        '</div>' +
        kpis +
        '<section class="ent-panel">' +
          '<div class="ent-panel-head"><div><h3>商品规格与售后服务公开问答</h3><p>每条口径均关联正式产品说明与服务规范章节</p></div></div>' +
          '<div class="ent-table-wrap"><table class="ent-table"><thead><tr><th>条目编号</th><th>适用商品范围</th><th>标准对外答复口径</th><th>条款依据出处</th><th>对外引用权限</th><th>最近更新</th></tr></thead><tbody>' +
            data.faqs.map(function (f) {
              return '<tr><td><b>' + E(f[0]) + '</b></td><td><b>' + E(f[1]) + '</b></td><td class="saas-wrap-cell">' + E(f[2]) + '</td><td>' + E(f[3]) + '</td><td>' + C().badge(f[4], 'green') + '</td><td>' + E(f[5]) + '</td></tr>';
            }).join('') +
          '</tbody></table></div>' +
        '</section>';
    },
    bind: function (ctx) {
      var root = document.querySelector('.enterprise-app');
      if (!root || root.dataset.mallBound) return;
      root.dataset.mallBound = '1';
      root.addEventListener('click', function (ev) {
        var tab = ev.target.closest('[data-ent-view]');
        if (tab) { mallState.view = tab.dataset.entView; ctx.rerender(); return; }
        var btn = ev.target.closest('[data-mall-action]');
        if (!btn) return;
        var act = btn.dataset.mallAction;
        var data = C().load(MALL_KEY, defaultMallData());

        if (act === 'inspect-ticket') {
          var idx = Number(btn.dataset.idx) || 0;
          var t = data.tickets[idx];
          if (!t) return;
          var done = t.status === '已办结';
          C().modal({
            title: '售后工单审核 · ' + t.id,
            wide: true,
            submitLabel: done ? undefined : (t.status === '待主管审批' ? '批准方案并发送答复' : '确认无误并发送答复'),
            body:
              '<dl class="ent-detail-fields" style="margin:10px 0 14px">' +
                '<div><dt>关联订单与客户</dt><dd><b>' + E(t.orderNo) + '</b> · ' + E(t.buyer) + '</dd></div>' +
                '<div><dt>商品名称与实付金额</dt><dd><b>' + E(t.product) + '</b>（' + E(t.amount) + '）</dd></div>' +
              '</dl>' +
              '<div class="saas-subblock">' +
                '<h4>客户原话记录</h4>' +
                '<div class="saas-quote-box">“' + E(t.questionQuote) + '”</div>' +
              '</div>' +
              '<div class="saas-subblock saas-internal-note" style="margin-top:12px">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px"><h4>内部核算依据（仅内部可见 · 对外自动屏蔽底价与上限）</h4>' + C().badge('内部受控条款', 'orange') + '</div>' +
                '<p style="margin:0">' + E(t.internalBasis) + '</p>' +
              '</div>' +
              '<label class="ent-field" style="display:block;margin-top:14px">' +
                '<span style="display:block;font-weight:500;margin-bottom:6px">对外客户答复内容（已确认不含内部成本与最高赔付比例）</span>' +
                '<textarea class="field" name="reply" rows="3"' + (done ? ' readonly' : '') + '>' + E(t.draftReply) + '</textarea>' +
              '</label>',
            onSubmit: done ? undefined : function (fd) {
              t.draftReply = String(fd.get('reply') || t.draftReply).trim();
              t.status = '已办结';
              C().save(MALL_KEY, data);
              C().closeModal();
              ctx.rerender();
              C().toast('工单 ' + t.id + ' 已复核发送并归档');
            }
          });
        } else if (act === 'new-ticket') {
          C().modal({
            title: '登记售后咨询与补偿工单',
            submitLabel: '创建工单',
            body: '<div class="ent-form-grid">' +
              C().field('关联订单号', 'orderNo', 'ORD-889310') +
              C().field('客户标识', 'buyer', '客户 林*') +
              C().field('涉及商品', 'product', '云感人体工学椅 Pro') +
              C().field('实付金额', 'amount', '¥1,299') +
            '</div>' +
            C().field('客户诉求摘要', 'issue', '') +
            '<label class="ent-field" style="display:block;margin-top:10px">客户咨询原话<textarea class="field" name="quote" rows="2" required placeholder="输入客户反馈的具体问题或补偿诉求"></textarea></label>',
            onSubmit: function (fd) {
              var issue = String(fd.get('issue') || '').trim();
              if (!issue) return;
              data.tickets.unshift({
                id: 'AS-20261128-0' + (data.tickets.length + 1),
                orderNo: String(fd.get('orderNo') || 'ORD-889310'),
                buyer: String(fd.get('buyer') || '客户'),
                product: String(fd.get('product') || '商城商品'),
                amount: String(fd.get('amount') || '¥1,299'),
                issue: issue,
                questionQuote: String(fd.get('quote') || issue),
                internalBasis: '已按《售后分级补偿核算规范》匹配标准处理档位，内部成本信息已设置对外屏蔽。',
                draftReply: '您好，我们已收到您的售后反馈并为您优先核实处理，稍后由专属客服为您跟进具体解决方案。',
                scheme: '按售后标准档位核定',
                status: '待客服复核'
              });
              C().save(MALL_KEY, data);
              C().closeModal();
              ctx.rerender();
              C().toast('新售后工单已登记');
            }
          });
        }
      });
      root.addEventListener('input', function (ev) {
        if (ev.target.matches('[data-ent-input="mall-search"]')) {
          mallState.query = ev.target.value;
          if (!ev.isComposing) ctx.rerender();
        }
      });
      root.addEventListener('change', function (ev) {
        if (ev.target.matches('[data-mall-filter]')) {
          mallState.filter = ev.target.value;
          ctx.rerender();
        }
      });
    }
  };

  /* ------------------------------------------------------------------------
   * 4. 行政制度与差旅核标系统 (policy-travel-suite / knowledge-qa)
   * ------------------------------------------------------------------------ */
  var policyState = { view: 'travel', cityTier: 'tier1', rank: 'staff', query: '' };
  var POLICY_DOCS = [
    ['ADM-2026-01', '员工考勤与各类休假管理办法（2026 现行版）', '人事行政部', '年假按累计社会工龄折算（满1年5天、满10年10天、满20年15天），跨年度结转须于次年2026-03-31前使用完毕。', '2026-01-15'],
    ['ADM-2026-02', '国内差旅交通与住宿分级报销细则', '财务与行政部', '一线及重点新一线城市住宿标准按职级区分；同行人员同性别合住可上浮 20% 额度；超标预订须提前附业务说明。', '2026-03-01'],
    ['ADM-2026-03', '办公设备申领、维修与折旧管理规范', 'IT 支持与行政部', '主力办公笔记本电脑标准使用年限为 4 年，因岗位调动或性能不足申请更换需直属主管审批。', '2026-05-10'],
    ['ADM-2026-04', '会议室与展厅场地分级预约管理规定', '综合行政部', '超过 15 人的跨部门评审会或外部客户接待可优先预约一楼展厅会议室，需提前 1 个工作日登记茶歇与投影需求。', '2026-08-20']
  ];

  var TRAVEL_MATRIX = {
    tier1: { label: '一线城市（北京 / 上海 / 广州 / 深圳）', staff: { hotel: '¥650 / 晚', transport: '高铁二等座 / 经济舱', allowance: '¥100 / 天' }, manager: { hotel: '¥850 / 晚', transport: '高铁二等座 / 经济舱', allowance: '¥120 / 天' }, director: { hotel: '¥1,100 / 晚', transport: '高铁一等座 / 经济舱全价', allowance: '¥150 / 天' } },
    tier2: { label: '新一线及省会城市（杭州 / 成都 / 武汉 / 南京等）', staff: { hotel: '¥500 / 晚', transport: '高铁二等座 / 经济舱', allowance: '¥80 / 天' }, manager: { hotel: '¥650 / 晚', transport: '高铁二等座 / 经济舱', allowance: '¥100 / 天' }, director: { hotel: '¥850 / 晚', transport: '高铁一等座 / 经济舱', allowance: '¥120 / 天' } },
    tier3: { label: '其他地级及县级城市', staff: { hotel: '¥380 / 晚', transport: '高铁二等座 / 经济舱', allowance: '¥80 / 天' }, manager: { hotel: '¥480 / 晚', transport: '高铁二等座 / 经济舱', allowance: '¥100 / 天' }, director: { hotel: '¥650 / 晚', transport: '高铁一等座 / 经济舱', allowance: '¥120 / 天' } }
  };

  registry['knowledge-qa'] = registry['policy-travel-suite'] = {
    render: function () {
      var nav = C().tabs([
        { id: 'travel', label: '差旅标准速查' },
        { id: 'policies', label: '现行制度目录', count: POLICY_DOCS.length }
      ], policyState.view);

      var kpis =
        '<div class="ent-metrics">' +
          C().metric('现行有效制度', '28 份', '全部为 2026 年度现行版本', 'blue') +
          C().metric('差旅标准覆盖城市', '320 城', '按城市等级与职级自动核算', 'green') +
          C().metric('本月差旅预检单', '86 单', '超标行程提前补充说明 4 单', 'purple') +
          C().metric('条款出处核验率', '100%', '每条标准关联正式制度文号', 'green') +
        '</div>';

      if (policyState.view === 'policies') {
        kpis = metrics([
          ['现行制度目录', POLICY_DOCS.length + ' 份', '当前可查阅的正式制度', 'blue'],
          ['制度负责团队', new Set(POLICY_DOCS.map(function (p) { return p[2]; })).size + ' 个', '按发布与维护团队去重', 'purple'],
          ['制度摘要完整率', Math.round(POLICY_DOCS.filter(function (p) { return p[3]; }).length / Math.max(1, POLICY_DOCS.length) * 100) + '%', '关键适用条件均有摘要', 'green'],
          ['最近生效日期', POLICY_DOCS.map(function (p) { return p[4]; }).sort().reverse()[0], '按目录现行版本日期', 'blue']
        ]);
      }

      if (policyState.view === 'travel') {
        var tierObj = TRAVEL_MATRIX[policyState.cityTier] || TRAVEL_MATRIX.tier1;
        var std = tierObj[policyState.rank] || tierObj.staff;
        return nav +
          '<div class="ent-toolbar">' +
            '<div><h2>差旅标准速查</h2><p class="ent-muted">按目的地城市等级与人员职级核对交通住宿上限，关联正式制度文号</p></div>' +
            '<div class="ent-actions"><a class="ent-button" href="knowledge.html">前往企业资料库查看全文</a></div>' +
          '</div>' +
          kpis +
          '<section class="ent-panel">' +
            '<div class="ent-panel-head"><div><h3>员工出差交通与住宿标准速查</h3><p>选择目的地城市等级与人员职级，实时核对报销上限与制度依据</p></div>' + C().badge('依据：ADM-2026-02', 'blue') + '</div>' +
            '<div class="ent-filter-bar">' +
              '<select class="ent-select" data-pol-city aria-label="目的地城市等级">' +
                '<option value="tier1"' + (policyState.cityTier === 'tier1' ? ' selected' : '') + '>一线城市（北 / 上 / 广 / 深）</option>' +
                '<option value="tier2"' + (policyState.cityTier === 'tier2' ? ' selected' : '') + '>新一线及省会城市（杭 / 蓉 / 宁 / 汉等）</option>' +
                '<option value="tier3"' + (policyState.cityTier === 'tier3' ? ' selected' : '') + '>其他地级及县级城市</option>' +
              '</select>' +
              '<select class="ent-select" data-pol-rank aria-label="员工职级分类">' +
                '<option value="staff"' + (policyState.rank === 'staff' ? ' selected' : '') + '>专业序列 / 普通员工（P5–P7）</option>' +
                '<option value="manager"' + (policyState.rank === 'manager' ? ' selected' : '') + '>部门经理 / 专家（M1–M2 / P8）</option>' +
                '<option value="director"' + (policyState.rank === 'director' ? ' selected' : '') + '>总监及以上负责人（M3+）</option>' +
              '</select>' +
            '</div>' +
            '<div class="ent-metrics" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:0">' +
              C().metric('单晚住宿报销上限', std.hotel, tierObj.label, 'blue') +
              C().metric('城际交通舱位标准', std.transport, '航班延误或紧急公务需主管签批', 'purple') +
              C().metric('出差伙食与市内交通补贴', std.allowance, '按自然日包干发放，无需贴票', 'green') +
            '</div>' +
          '</section>' +
          '<section class="ent-panel">' +
            '<div class="ent-panel-head"><h3>常见行政与休假制度条款速查</h3></div>' +
            '<div class="ent-table-wrap"><table class="ent-table ent-policy-table"><thead><tr><th>制度文号</th><th>制度名称</th><th>归口部门</th><th>核心执行口径摘要</th><th>生效日期</th></tr></thead><tbody>' +
              POLICY_DOCS.map(function (d) {
                return '<tr><td><b>' + E(d[0]) + '</b></td><td><b>' + E(d[1]) + '</b></td><td>' + E(d[2]) + '</td><td class="saas-wrap-cell"><span class="ent-policy-summary" title="' + E(d[3]) + '">' + E(d[3]) + '</span></td><td>' + E(d[4]) + '</td></tr>';
              }).join('') +
            '</tbody></table></div>' +
          '</section>';
      }

      var q = policyState.query.trim().toLowerCase();
      var docs = POLICY_DOCS.filter(function (d) { return !q || d.join(' ').toLowerCase().indexOf(q) >= 0; });
      return nav +
        '<div class="ent-toolbar">' +
          '<div><h2>现行制度目录</h2><p class="ent-muted">集中查阅考勤休假、差旅报销、办公设备与场地预约等现行有效规范</p></div>' +
          '<div class="ent-actions"><a class="ent-button" href="knowledge.html">前往企业资料库查看全文</a></div>' +
        '</div>' +
        kpis +
        '<section class="ent-panel">' +
          '<div class="ent-filter-bar">' +
            '<label class="ent-search">' + I('search-outline', 15) + '<input type="search" data-ent-input="pol-search" placeholder="搜索制度文号、休假、差旅或设备规定…" value="' + E(policyState.query) + '"></label>' +
          '</div>' +
          '<div class="ent-table-wrap"><table class="ent-table ent-policy-table"><thead><tr><th>制度文号</th><th>制度名称</th><th>归口部门</th><th>核心执行口径摘要</th><th>生效日期</th></tr></thead><tbody>' +
            (docs.length ? docs.map(function (d) {
              return '<tr><td><b>' + E(d[0]) + '</b></td><td><b>' + E(d[1]) + '</b></td><td>' + E(d[2]) + '</td><td class="saas-wrap-cell"><span class="ent-policy-summary" title="' + E(d[3]) + '">' + E(d[3]) + '</span></td><td>' + E(d[4]) + '</td></tr>';
            }).join('') : '<tr><td colspan="5">' + C().empty('没有匹配的现行制度') + '</td></tr>') +
          '</tbody></table></div>' +
        '</section>';
    },
    bind: function (ctx) {
      var root = document.querySelector('.enterprise-app');
      if (!root || root.dataset.polBound) return;
      root.dataset.polBound = '1';
      root.addEventListener('click', function (ev) {
        var tab = ev.target.closest('[data-ent-view]');
        if (tab) { policyState.view = tab.dataset.entView; ctx.rerender(); }
      });
      root.addEventListener('change', function (ev) {
        if (ev.target.matches('[data-pol-city]')) { policyState.cityTier = ev.target.value; ctx.rerender(); }
        if (ev.target.matches('[data-pol-rank]')) { policyState.rank = ev.target.value; ctx.rerender(); }
      });
      root.addEventListener('input', function (ev) {
        if (ev.target.matches('[data-ent-input="pol-search"]')) {
          policyState.query = ev.target.value;
          if (!ev.isComposing) ctx.rerender();
        }
      });
    }
  };

  /* ------------------------------------------------------------------------
   * 5. 质量测试与发布验收中心 (testing-platform — 面向业务交付验收语言)
   * ------------------------------------------------------------------------ */
  var acceptState = { view: 'items', filter: 'all' };
  var ACCEPT_KEY = 'dsh-enterprise-acceptance-saas-v4';

  function defaultAcceptData() {
    return {
      items: [
        { id: 'CHK-01', module: '会员与账号登录', title: '企业成员单点登录与角色菜单可见性核验', owner: '周启', priority: '高优', status: '验收通过', note: '普通成员与部门主管菜单权限边界核对无误' },
        { id: 'CHK-02', module: '客户档案管理', title: '普通销售角色客户导出权限限制核验', owner: '张帆', priority: '高优', status: '待修复复核', note: '普通成员页面右上角导出按钮需按规范隐藏，已指派处理' },
        { id: 'CHK-03', module: '订单与库存协同', title: '活动商品可用库存不足时下单拦截提示核验', owner: '王磊', priority: '高优', status: '待修复复核', note: '库存仅剩 3 件时下单 5 件需给出库存不足明确提示' },
        { id: 'CHK-04', module: '经营报表中心', title: '月度销售汇总报表导出表头与金额合计核验', owner: '李婷', priority: '常规', status: '验收通过', note: '导出 Excel 字段、币种格式与页面汇总数值一致' },
        { id: 'CHK-05', module: '售后补偿审批流', title: '超过 100 元现金退赔单自动流转售后主管核验', owner: '林悦', priority: '高优', status: '验收通过', note: '一线客服提交后成功进入主管待审批列表' }
      ]
    };
  }

  registry['testing-platform'] = {
    render: function () {
      var data = C().load(ACCEPT_KEY, defaultAcceptData());
      var items = data.items || [];
      var passed = items.filter(function (i) { return i.status === '验收通过'; }).length;
      var issues = items.length - passed;
      var filtered = items.filter(function (i) { return acceptState.filter === 'all' || i.status === acceptState.filter; });

      var nav = C().tabs([
        { id: 'items', label: '上线验收清单', count: items.length },
        { id: 'issues', label: '待修复问题单', count: issues }
      ], acceptState.view);

      var kpis =
        '<div class="ent-metrics">' +
          C().metric('本批次验收事项', items.length + ' 项', '2026 年 12 月版本上线前核验', 'blue') +
          C().metric('已验收通过', passed + ' 项', '通过率 ' + Math.round(passed / Math.max(1, items.length) * 100) + '%', 'green') +
          C().metric('待修复复核', issues + ' 项', issues ? '修复后重新确认即可放行' : '已全部闭环', issues ? 'orange' : 'green') +
          C().metric('预计上线窗口', '本周五 20:00', '全部高优项通过后正式发布', 'purple') +
        '</div>';

      if (acceptState.view === 'issues') {
        var openIssues = items.filter(function (i) { return i.status !== '验收通过'; });
        kpis = metrics([
          ['待修复缺陷', openIssues.length + ' 项', '尚未通过复核的问题单', 'orange'],
          ['高优阻塞项', openIssues.filter(function (i) { return i.priority === '高优'; }).length + ' 项', '修复并复核后方可发布', 'orange'],
          ['已验证事项', passed + ' 项', '本批次已通过验收', 'green'],
          ['待跟进责任人', new Set(openIssues.map(function (i) { return i.owner; })).size + ' 人', '按问题负责人去重', 'purple']
        ]);
      }

      var listToShow = acceptState.view === 'issues' ? items.filter(function (i) { return i.status !== '验收通过'; }) : filtered;

      return nav +
        '<div class="ent-toolbar">' +
          '<div><h2>' + (acceptState.view === 'issues' ? '待修复问题单' : '上线验收清单') + '</h2><p class="ent-muted">覆盖版本上线验收清单、阻塞问题定位与修复闭环跟进</p></div>' +
        '</div>' +
        kpis +
        '<section class="ent-panel">' +
          (acceptState.view === 'items'
            ? '<div class="ent-filter-bar"><select class="ent-select" data-acc-filter aria-label="验收状态"><option value="all"' + (acceptState.filter === 'all' ? ' selected' : '') + '>全部状态</option><option value="验收通过"' + (acceptState.filter === '验收通过' ? ' selected' : '') + '>验收通过</option><option value="待修复复核"' + (acceptState.filter === '待修复复核' ? ' selected' : '') + '>待修复复核</option></select></div>'
            : '') +
          '<div class="ent-table-wrap"><table class="ent-table"><thead><tr><th>编号</th><th>所属业务模块</th><th>验收核对内容</th><th>核验说明</th><th>负责人</th><th>状态</th><th>操作</th></tr></thead><tbody>' +
            (listToShow.length ? listToShow.map(function (it) {
              var idx = items.indexOf(it);
              var ok = it.status === '验收通过';
              return '<tr>' +
                '<td><b>' + E(it.id) + '</b></td>' +
                '<td>' + E(it.module) + '</td>' +
                '<td class="saas-wrap-cell"><b>' + E(it.title) + '</b></td>' +
                '<td class="saas-wrap-cell">' + E(it.note) + '</td>' +
                '<td>' + E(it.owner) + '</td>' +
                '<td>' + C().badge(it.status, ok ? 'green' : 'orange') + '</td>' +
                '<td><button type="button" class="ent-button" data-acc-toggle="' + idx + '">' + (ok ? '标记待复核' : '确认复核通过') + '</button></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="7">' + C().empty('当前无待修复问题，全部验收项均已通过') + '</td></tr>') +
          '</tbody></table></div>' +
        '</section>';
    },
    bind: function (ctx) {
      var root = document.querySelector('.enterprise-app');
      if (!root || root.dataset.accBound) return;
      root.dataset.accBound = '1';
      root.addEventListener('click', function (ev) {
        var tab = ev.target.closest('[data-ent-view]');
        if (tab) { acceptState.view = tab.dataset.entView; ctx.rerender(); return; }
        var btn = ev.target.closest('[data-acc-toggle]');
        if (btn) {
          var data = C().load(ACCEPT_KEY, defaultAcceptData());
          var it = data.items[Number(btn.dataset.accToggle)];
          if (it) {
            it.status = it.status === '验收通过' ? '待修复复核' : '验收通过';
            C().save(ACCEPT_KEY, data);
            C().toast('已更新「' + it.id + '」状态为：' + it.status);
            ctx.rerender();
          }
        }
      });
      root.addEventListener('change', function (ev) {
        if (ev.target.matches('[data-acc-filter]')) { acceptState.filter = ev.target.value; ctx.rerender(); }
      });
    }
  };
}());
