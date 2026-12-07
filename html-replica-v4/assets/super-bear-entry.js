(function () {
  'use strict';

  var D = window.DSH;
  if (!D) return;
  var E = D.esc;
  var I = D.icon;

  var MOTION_KEY = 'dsh-replica.setting.reduce-motion';
  var PENDING_CONTEXT_KEY = 'dsh-replica-pending-sb-context';
  var SB_SESSIONS_KEY = 'dsh-replica.sb-sessions.v1';
  var SB_ACTIVE_ID_KEY = 'dsh-replica.sb-active-id';
  var GLOBAL_MEMORY_KEY = 'dsh-replica.global-memory.v2';

  var ONBOARDING_STORAGE_KEY = 'dsh-replica.apple-onboarding.v1';

  var CAPABILITY_TABS = [
    {
      id: 'build-partner',
      title: '创建智能体',
      desc: '召唤 @智能体构建师，多轮引导配齐知识库、工具与边界',
      atHandle: '@智能体构建师',
      pluginRole: '创建智能体',
      ipImage: 'assets/brand/execution-center/workbench-report-bear.png',
      heroTitle: '想创建一个怎样的智能体？',
      heroSubtitle: '说一句目标，@智能体构建师 分步引导你接好知识库、工具与安全边界',
      materialShift: 0.45,
      glowPrimary: [88, 76, 248],
      glowSecondary: [139, 62, 246],
      placeholder: '例如：帮我筛产品岗简历，每条推荐附上简历原文，名单先交我确认…',
      starter: '帮我创建一个项目周会跟进智能体，自动整理决议与负责人，发催办提醒前先交我确认',
      starters: [
        { id: 'meeting-partner', label: '周会纪要与跟进', prompt: '帮我创建一个项目例会跟进智能体，自动提炼会议决议与行动项负责人，对外发送催办消息前由我确认' },
        { id: 'weekly-partner', label: '周报汇总与风险巡检', prompt: '帮我创建一个部门周报汇总智能体，按核心结论、延期风险与下周计划整理，每项结论保留来源出处' },
        { id: 'research-partner', label: '资料调研与对比整理', prompt: '帮我创建一个业务资料调研智能体，输出结构化对比结论并附上原文出处，不确定信息标为待核实' },
        { id: 'custom-partner', label: '按场景自由定制', prompt: '帮我创建一个负责【具体工作】的智能体，遵循【业务标准】，涉及对外发送时先交我确认' }
      ],
      svg: '<svg class="icon" width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="8.5" cy="6.8" r="2.9" stroke="currentColor" stroke-width="1.5"/><path d="M3.6 16.2c.55-2.6 2.5-4.1 4.9-4.1s4.35 1.5 4.9 4.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M15.2 4.2v3.2M13.6 5.8h3.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
    },
    {
      id: 'build-app',
      title: '新建业务应用',
      desc: '召唤 @应用工匠，生成台账、表单与看板',
      atHandle: '@应用工匠',
      pluginRole: '新建业务应用',
      ipImage: 'assets/brand/ip/ip-creator.png',
      heroTitle: '想搭一个怎样的业务应用？',
      heroSubtitle: '说出你想跟进的事项，自动配齐台账、表单与看板',
      materialShift: -0.38,
      glowPrimary: [24, 98, 248],
      glowSecondary: [92, 72, 246],
      placeholder: '例如：搭一个候选人面试评估看板，记录评分依据与录用进度…',
      starter: '帮我搭建一个项目需求与进度跟进应用，包含事项台账、登记表单与本周待办看板',
      starters: [
        { id: 'proj-app', label: '项目进度与待办看板', prompt: '帮我搭建一个项目进度跟进应用，包含任务台账、事项登记表单与本周状态看板' },
        { id: 'visit-app', label: '客户拜访与跟进台账', prompt: '帮我搭建一个客户拜访跟进应用，包含客户档案台账、拜访记录表单与本周待跟进看板' },
        { id: 'review-app', label: '版本验收与问题闭环表', prompt: '帮我搭建一个版本验收跟踪应用，包含问题登记表单、责任人跟进台账与验收通过看板' },
        { id: 'custom-app', label: '按团队场景定制', prompt: '请为【使用团队】搭建一个【应用名称】，包含【核心页面与字段】，正式启用前先生成预览' }
      ],
      svg: '<svg class="icon" width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="3" y="3" width="6" height="6" rx="1.8" stroke="currentColor" stroke-width="1.5"/><rect x="11" y="3" width="6" height="6" rx="1.8" stroke="currentColor" stroke-width="1.5"/><rect x="3" y="11" width="6" height="6" rx="1.8" stroke="currentColor" stroke-width="1.5"/><rect x="11" y="11" width="6" height="6" rx="1.8" stroke="currentColor" stroke-width="1.5"/></svg>'
    },
    {
      id: 'organize-docs',
      title: '新建与整理资料库',
      desc: '召唤 @知识馆长，分级管理公开与内部资料',
      atHandle: '@知识馆长',
      pluginRole: '新建与整理资料库',
      ipImage: 'assets/brand/ip/ip-memory-hero-v2.png',
      heroTitle: '想整理哪份业务资料？',
      heroSubtitle: '上传文档或说明用途，自动分好公开引用与内部保密范围',
      materialShift: -0.22,
      glowPrimary: [14, 148, 242],
      glowSecondary: [79, 82, 245],
      placeholder: '例如：建一个在招岗位说明书资料库，仅供人事与用人主管查阅…',
      starter: '帮我新建一个《项目方案与评审规范库》，设为团队内部可见，并按章节整理查阅目录',
      starters: [
        { id: 'create-internal-wiki', label: '新建内部保密资料库', prompt: '帮我新建一个内部保密资料库，保密范围设为「仅内部参考、严禁对外透露原文」，并整理核心条款' },
        { id: 'create-public-wiki', label: '新建公开答疑资料库', prompt: '帮我新建一个公开答疑资料库，保密范围设为「允许附上条款出处直接引用」，并整理常见问答目录' },
        { id: 'weekly-minutes', label: '整理会议纪要与待办', prompt: '帮我整理这份会议纪要，提炼核心结论、负责人与截止时间，并归档至团队资料库', files: ['产品周会纪要_1127.md'] },
        { id: 'doc-compare', label: '多份业务资料汇总核对', prompt: '帮我汇总核对这批业务沟通记录，提炼关键结论与下周优先跟进事项，保留原文出处', files: ['产品周会纪要_1127.md'] }
      ],
      svg: '<svg class="icon" width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M2.8 5.6A1.8 1.8 0 0 1 4.6 3.8h3.5l1.6 1.8h5.7a1.8 1.8 0 0 1 1.8 1.8v7.2a1.8 1.8 0 0 1-1.8 1.8H4.6a1.8 1.8 0 0 1-1.8-1.8V5.6Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M6.4 10.2h7.2M6.4 13.1h4.8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>'
    }
  ];

  var ROLE_CONTENT_PACKS = {
    hr: {
      specialists: ['recruiter', 'onboarding-spec', 'policy'],
      files: [
        { name: '高级产品经理岗位说明书_v3.docx', detail: '岗位要求与评分维度' },
        { name: '候选人面试评估反馈汇总.xlsx', detail: '一面面试官评价记录' },
        { name: '新员工首周入职准备清单.md', detail: '材料核查与导师安排' }
      ],
      docs: [
        { id: 'doc-jd', kind: '部门资料', label: '产品经理岗位说明书 v3', docKey: 'jd' },
        { id: 'doc-onboard', kind: '部门资料', label: '新员工入职与首周带教指引 v2', docKey: 'onboard' },
        { id: 'doc-leave', kind: '企业制度', label: '员工休假与考勤管理办法', docKey: 'leave' }
      ],
      memories: [
        { id: 'gm-3', kind: '长期记忆', status: 'confirmed', label: '招聘初筛推荐必须附上简历原文依据', allowed: true },
        { id: 'gm-1', kind: '长期记忆', status: 'confirmed', label: '汇报先给结论，再列风险与下一步安排', allowed: true },
        { id: 'gm-7', kind: '长期记忆', status: 'pending', label: '面试评价按项目经历、依据、待核实三栏整理', allowed: false, lockReason: '待确认' }
      ],
      tabs: {
        'build-partner': {
          starter: '@智能体构建师 帮我创建一个负责产品岗简历初筛的智能体，按岗位要求附上简历原文依据，缺失经历标为待核实，推荐名单交我确认',
          starters: [
            { id: 'hr-p1', label: '岗位简历初筛智能体', tag: '附原文依据', desc: '对照岗位要求逐项核对，保留简历原文出处，未写明经历标待核实', prompt: '@智能体构建师 帮我创建一个招聘初筛智能体，按岗位说明书打分并附上简历原文段落依据，缺失信息标为待核实，最终推荐名单交我确认' },
            { id: 'hr-p2', label: '新员工入职筹备智能体', tag: '到岗前核查', desc: '入职前 3 天自动核对材料齐套率、电脑准备进度与首周导师计划', prompt: '@智能体构建师 帮我创建一个新员工入职筹备智能体，在到岗前 3 天核查入职材料与办公电脑准备情况，提醒发送前先交我确认' },
            { id: 'hr-p3', label: '面试官反馈汇总智能体', tag: '结构化对比', desc: '合并多位面试官评价，提炼共识亮点与二面重点追问问题', prompt: '@智能体构建师 帮我创建一个面试评估汇总智能体，自动合并各轮面试官反馈，列出共识结论与二面建议追问项' },
            { id: 'hr-p4', label: '员工考勤与休假答疑智能体', tag: '按制度答复', desc: '依据现行考勤休假制度解答咨询，涉及个人年假折算转人事确认', prompt: '@智能体构建师 帮我创建一个人事制度答疑智能体，严格引用现行休假与考勤办法原文解答，涉及员工个案天数核对时转交我确认' }
          ]
        },
        'build-app': {
          starter: '@应用工匠 帮我搭建一个招聘候选人评估看板，包含候选人档案、面试评分记录表单与各阶段录用进度看板',
          starters: [
            { id: 'hr-a1', label: '招聘候选人评估看板', tag: '招聘协同', desc: '含候选人简历档案、评分依据登记表单与初试复试进度看板', prompt: '@应用工匠 帮我搭建一个招聘候选人评估应用，供人事与用人主管协同使用，包含候选人台账、面试评价表单与录用进度看板' },
            { id: 'hr-a2', label: '新员工入职办理跟踪表', tag: '入职筹备', desc: '含证件材料核对单、办公设备申领状态与首周带教安排看板', prompt: '@应用工匠 帮我搭建一个新员工入职准备跟踪应用，包含材料齐套核查表、设备准备进度与导师带教日程看板' },
            { id: 'hr-a3', label: '试用期目标与转正跟进表', tag: '组织发展', desc: '含试用期阶段目标登记、月度面谈记录与到期提醒看板', prompt: '@应用工匠 帮我搭建一个员工试用期跟进应用，包含阶段目标表单、导师反馈记录与转正评估提醒看板' },
            { id: 'hr-a4', label: '按人事场景自由定制应用', tag: '自由定制', desc: '自定义招聘、培训或绩效管理字段，预览确认后再正式启用', prompt: '@应用工匠 请为人事团队搭建一个【业务应用名称】，包含【核心表单与看板字段】，正式启用前先生成预览' }
          ]
        },
        'organize-docs': {
          starter: '@知识馆长 帮我新建一个《招聘岗位说明书与评分标准库》，设为人事与用人主管可见，并整理各岗位考察重点',
          starters: [
            { id: 'hr-d1', label: '新建岗位要求与评分标准库', tag: '部门受控', desc: '集中归档在招岗位说明书与面试评分细则，供初筛时精准对照', prompt: '@知识馆长 帮我新建一个《在招岗位说明书与面试评分标准库》，设为人事与用人部门内部参考，并按岗位整理考察重点', files: ['高级产品经理岗位说明书_v3.docx'] },
            { id: 'hr-d2', label: '新建员工入职与休假公开库', tag: '全员可查', desc: '整理入职指南、考勤与年假制度，允许附上条款出处直接解答', prompt: '@知识馆长 帮我新建一个《员工入职与考勤休假指南库》，设为允许附上条款出处直接引用，方便解答员工日常咨询', files: ['新员工首周入职准备清单.md'] },
            { id: 'hr-d3', label: '整理面试评估记录并提炼要点', tag: '附面评记录', desc: '汇总候选人面评表，提炼岗位共性考察经验并归档', prompt: '@知识馆长 帮我整理这批候选人面试评估记录，提炼各轮考察结论与待核实问题，并归档至招聘资料库', files: ['候选人面试评估反馈汇总.xlsx'] },
            { id: 'hr-d4', label: '核对制度更新前后的条款差异', tag: '版本核对', desc: '对比新旧人事规章变化点，生成清晰的修订说明供团队核对', prompt: '@知识馆长 帮我梳理最新人事管理制度的修订要点，列出受影响的答复口径并更新资料库目录' }
          ]
        }
      }
    },
    admin: {
      specialists: ['secretary', 'policy'],
      files: [
        { name: '行政周度例会录音转写_1128.md', detail: '会议纪要与待办事项记录' },
        { name: '员工差旅住宿与报销标准_2026.pdf', detail: '现行行政规章文档' },
        { name: '办公区设备与会议室巡检台账.xlsx', detail: '月度行政保障明细' }
      ],
      docs: [
        { id: 'doc-minutes', kind: '部门资料', label: '跨部门例会行动项督办细则', docKey: 'minutes' },
        { id: 'doc-leave', kind: '企业制度', label: '员工休假与差旅报销管理办法', docKey: 'leave' }
      ],
      memories: [
        { id: 'gm-1', kind: '长期记忆', status: 'confirmed', label: '纪要与汇报先给结论，再列待办负责人与期限', allowed: true },
        { id: 'gm-4', kind: '长期记忆', status: 'pending', label: '会议行动项未明确负责人时主动提醒发起人补齐', allowed: false, lockReason: '待确认' }
      ],
      tabs: {
        'build-partner': {
          starter: '@智能体构建师 帮我创建一个周会纪要与督办智能体，自动提炼决议、负责人与截止日期，发送催办消息前先交我确认',
          starters: [
            { id: 'ad-p1', label: '会议纪要与待办跟进智能体', tag: '纪要督办', desc: '从会议记录提炼决议与责任人，缺项主动提醒补齐，到期前拟定催办草稿', prompt: '@智能体构建师 帮我创建一个会议纪要与跟进智能体，自动整理决议、唯一负责人与截止时间，外发催办提醒前交我确认' },
            { id: 'ad-p2', label: '差旅与日常行政制度答疑智能体', tag: '附条款出处', desc: '按现行制度解答差旅住宿、报销与物资申领咨询，逐条附上原文出处', prompt: '@智能体构建师 帮我创建一个行政制度答疑智能体，依据现行差旅与办公管理办法解答员工问题，每条回复附上具体条款出处' },
            { id: 'ad-p3', label: '访客接待与会议室协调智能体', tag: '行政保障', desc: '核对来访预约信息、会议室设备准备清单与接待流程提醒', prompt: '@智能体构建师 帮我创建一个来访接待筹备智能体，提前核对访客登记、会议室设备与茶歇准备事项，生成核对单交我确认' },
            { id: 'ad-p4', label: '办公物资采购比价核对智能体', tag: '内控核查', desc: '核对日常物资申领汇总与历史采购单价，超预算项自动标出提醒', prompt: '@智能体构建师 帮我创建一个办公物资申领核对智能体，汇总各部门月度申领明细并对照预算标准标出异常项，交我复核' }
          ]
        },
        'build-app': {
          starter: '@应用工匠 帮我搭建一个跨部门例会待办督办台账，包含会议决议档案、负责人指派表单与逾期预警看板',
          starters: [
            { id: 'ad-a1', label: '例会决议与待办督办看板', tag: '行动闭环', desc: '含会议纪要归档、待办负责人登记表单与到期跟进状态看板', prompt: '@应用工匠 帮我搭建一个例会待办督办应用，包含会议决议台账、行动项指派表单与本周完成率看板' },
            { id: 'ad-a2', label: '办公设备与物资申领台账', tag: '资产管理', desc: '含物资库存清单、员工申领登记单与发放核销看板', prompt: '@应用工匠 帮我搭建一个办公物资与设备申领应用，包含库存台账、申领登记表单与行政发放看板' },
            { id: 'ad-a3', label: '来访预约与会议室保障表', tag: '接待协同', desc: '含访客登记、会议室投屏设备巡检单与当日接待日程看板', prompt: '@应用工匠 帮我搭建一个访客接待与会议室保障应用，包含预约登记表单、设备准备检查单与今日接待看板' },
            { id: 'ad-a4', label: '按行政场景自由定制应用', tag: '自由定制', desc: '自定义差旅、物业或活动筹备台账，预览确认后再正式启用', prompt: '@应用工匠 请为行政团队搭建一个【业务应用名称】，包含【核心表单与看板字段】，正式启用前先生成预览' }
          ]
        },
        'organize-docs': {
          starter: '@知识馆长 帮我新建一个《2026全员差旅与日常行政指南库》，设为允许附上条款出处直接引用，方便员工随时查阅',
          starters: [
            { id: 'ad-d1', label: '新建全员行政与差旅公开库', tag: '全员可查', desc: '整理考勤、差旅住宿标准与报销流程，支持附上条款出处直接答疑', prompt: '@知识馆长 帮我新建一个《企业日常行政与差旅报销公开库》，设为允许附上条款出处直接引用，并整理常见问题索引', files: ['员工差旅住宿与报销标准_2026.pdf'] },
            { id: 'ad-d2', label: '新建供应商报价与合同内控库', tag: '内部保密', desc: '归档行政采购协议与历史底价，仅限内部核对参考、严禁对外透露原文', prompt: '@知识馆长 帮我新建一个《行政供应商协议与采购底价内控库》，设为仅限内部核对参考、严禁外传原文，并整理续约提醒目录' },
            { id: 'ad-d3', label: '整理周会录音纪要并归档待办', tag: '附会议纪要', desc: '拆解本周例会核心结论、责任人与截止期，同步更新督办记录', prompt: '@知识馆长 帮我整理这份行政周会录音转写稿，提炼拍板决议、负责人与截止日期，并归档至部门例会库', files: ['行政周度例会录音转写_1128.md'] },
            { id: 'ad-d4', label: '汇总月度设施巡检与报修记录', tag: '台账归纳', desc: '归纳办公区高频报修问题与维护建议，保留每次巡检记录出处', prompt: '@知识馆长 帮我汇总本月会议室与办公设备巡检记录，提炼高频故障点与下月维护建议', files: ['办公区设备与会议室巡检台账.xlsx'] }
          ]
        }
      }
    },
    mall: {
      specialists: ['mall-agent'],
      files: [
        { name: '云感人体工学椅Pro_公开规格表.md', detail: '公开商品参数与质保说明' },
        { name: '商城售后工单与高频咨询汇总.xlsx', detail: '本周买家咨询明细' },
        { name: '客诉阶梯补偿内部参考细则.docx', detail: '内部补偿标准文档' }
      ],
      docs: [
        { id: 'doc-faq', kind: '公开资料', label: '商品公开规格与 7 天无理由说明', docKey: 'faq' }
      ],
      memories: [
        { id: 'gm-mall-1', kind: '长期记忆', status: 'confirmed', label: '公开商品参数可直接引用，内部补偿底线严禁向买家透露原文', allowed: true },
        { id: 'gm-1', kind: '长期记忆', status: 'confirmed', label: '客服回复保持温和诚恳，先给解决方案再说明处理时效', allowed: true }
      ],
      tabs: {
        'build-partner': {
          starter: '@智能体构建师 帮我创建一个商城售后客服智能体，公开商品参数可直接引用，内部补偿底线仅作内部判断参考、绝不向买家透露底价与上限原文',
          starters: [
            { id: 'ml-p1', label: '售后补偿拟稿与脱敏客服智能体', tag: '严守底线', desc: '对照内部标准判断补偿档位，自动生成得体回复草稿，严禁外露成本与上限', prompt: '@智能体构建师 帮我创建一个商城售后客服智能体，公开规格参数可直接引用，内部阶梯补偿标准仅供内部参考、严禁向买家透露成本与最高赔付比例，回复草稿交我确认' },
            { id: 'ml-p2', label: '商品参数与发货时效答疑智能体', tag: '秒回参数', desc: '依据最新商品规格表解答尺寸、承重与质保咨询，未记载参数不随意承诺', prompt: '@智能体构建师 帮我创建一个售前商品答疑智能体，严格按公开商品规格表解答买家提问，资料未写明的活动与发货承诺一律转人工客服确认' },
            { id: 'ml-p3', label: '每日高频客诉与知识缺口巡检智能体', tag: '服务复盘', desc: '每日汇总买家高频追问但规格表未覆盖的问题，生成资料补充建议', prompt: '@智能体构建师 帮我创建一个售后知识巡检智能体，每天下班前汇总买家高频未命中咨询问题，整理成商品说明补充清单交我审核' },
            { id: 'ml-p4', label: '大促异常物流预警跟进智能体', tag: '物流跟进', desc: '筛查超时未揽收或外箱破损工单，批量拟定安抚话术待主管确认', prompt: '@智能体构建师 帮我创建一个大促物流异常跟进智能体，自动筛查超时工单并按补偿标准拟定安抚方案，超过百元退赔自动挂起交主管审批' }
          ]
        },
        'build-app': {
          starter: '@应用工匠 帮我搭建一个商城售后工单与阶梯补偿审核台账，包含客诉分级登记单、补偿方案拟定与主管审批看板',
          starters: [
            { id: 'ml-a1', label: '售后阶梯补偿审核看板', tag: '客诉闭环', desc: '含破损工单分级台账、关怀券核销登记与大额退赔主管审批看板', prompt: '@应用工匠 帮我搭建一个商城售后补偿审核应用，包含客诉工单台账、补偿档位核对表单与主管审批状态看板' },
            { id: 'ml-a2', label: '商品规格与常见问答维护表', tag: '知识同步', desc: '含热销商品参数台账、买家高频提问录入与上架核对看板', prompt: '@应用工匠 帮我搭建一个商品参数与售后问答维护应用，包含商品规格台账、高频问题补充表单与审核发布看板' },
            { id: 'ml-a3', label: '大促退换货与补发跟踪台账', tag: '物流协同', desc: '含配件补发登记、仓库寄出单号回填与买家签收闭环看板', prompt: '@应用工匠 帮我搭建一个售后配件补发跟踪应用，包含补发登记单、物流单号同步台账与完结率看板' },
            { id: 'ml-a4', label: '按店铺运营场景自由定制', tag: '自由定制', desc: '自定义活动报名、达人寄样或评价复盘台账，先预览再启用', prompt: '@应用工匠 请为商城运营团队搭建一个【业务应用名称】，包含【核心表单与看板字段】，正式启用前先生成预览' }
          ]
        },
        'organize-docs': {
          starter: '@知识馆长 帮我新建一个《商城客诉阶梯补偿内部底线库》，保密范围设为「仅限内部参考、严禁向买家透露原文」，并整理各档位补偿细则',
          starters: [
            { id: 'ml-d1', label: '新建客诉补偿内部底线库', tag: '严禁外露原文', desc: '存放出厂成本与最高赔付比例，仅供内部判断档位，物理屏蔽对外原文输出', prompt: '@知识馆长 帮我新建一个《客诉阶梯补偿内部底线库》，保密范围设为「仅内部参考、严禁向买家透露原文」，并整理外箱挤压与配件划痕补偿标准', files: ['客诉阶梯补偿内部参考细则.docx'] },
            { id: 'ml-d2', label: '新建商品公开规格与质保库', tag: '可直接引用', desc: '存放材质、尺寸、承重与 7 天无理由政策，允许客服直接引用回复买家', prompt: '@知识馆长 帮我新建一个《热销商品公开规格与质保服务库》，保密范围设为「允许直接向买家引用原文」，并按品类建立检索目录', files: ['云感人体工学椅Pro_公开规格表.md'] },
            { id: 'ml-d3', label: '提炼本周高频售后咨询缺口', tag: '附工单汇总', desc: '从客服咨询记录中找出买家常问但文档未写清的参数，生成补充清单', prompt: '@知识馆长 帮我分析这份商城售后工单汇总表，提炼买家高频询问但现有规格表缺失的问题，整理成待补充清单', files: ['商城售后工单与高频咨询汇总.xlsx'] },
            { id: 'ml-d4', label: '整理大促退换货客服标准话术', tag: '话术归档', desc: '按物流延误、外箱挤压、尺码更换分类整理温和得体的标准答复模板', prompt: '@知识馆长 帮我整理一份大促期间常见物流与退换货标准安抚话术库，确保表述温和且符合店铺服务承诺' }
          ]
        }
      }
    },
    product: {
      specialists: ['secretary', 'policy'],
      files: [
        { name: '产品周会纪要_1127.md', detail: '议题决议与排期跟进记录' },
        { name: '重点客户拜访需求反馈汇总.docx', detail: '12 份客户沟通摘要' },
        { name: 'Q4版本验收问题与里程碑台账.xlsx', detail: '研发与产品协同进度表' }
      ],
      docs: [
        { id: 'doc-appspec', kind: '部门资料', label: '产品上线验收与发布规范 v2.1', docKey: 'appspec' },
        { id: 'doc-minutes', kind: '团队纪要', label: '跨团队产品周会决议归档', docKey: 'minutes' }
      ],
      memories: [
        { id: 'gm-1', kind: '长期记忆', status: 'confirmed', label: '汇报先给结论，再列核心风险与下一步行动项', allowed: true },
        { id: 'gm-2', kind: '长期记忆', status: 'confirmed', label: '我负责产品规划与跨研发运营团队协同推进', allowed: true }
      ],
      tabs: {}
    }
  };

  var SPECIALIST_COLLEAGUES = [
    {
      id: 'recruiter',
      atHandle: '@招聘助理',
      name: '招聘助理',
      role: '岗位简历初筛 · 附原文依据',
      heroTitle: '有什么招聘工作要交办？',
      heroSubtitle: '对照岗位要求初筛简历并附上原文出处，推荐名单交你确认',
      placeholder: '例如：按高级产品经理岗位要求初筛本批简历，列出初试推荐名单…',
      ipImage: 'assets/brand/execution-center/icon-data.png',
      prompt: '@招聘助理 请对照高级产品经理岗位要求初筛本批候选人简历，附上原文段落依据，生成待我确认的初试推荐名单',
      starters: [
        { id: 'sp-rec-1', label: '初筛产品岗候选人简历', prompt: '请对照高级产品经理岗位要求初筛本批候选人简历，附上原文段落依据，生成初试推荐名单交我确认' },
        { id: 'sp-rec-2', label: '汇总一面面试官评价', prompt: '请合并这几位面试官的一面反馈，整理共识亮点与二面建议追问问题', files: ['候选人面试评估反馈汇总.xlsx'] },
        { id: 'sp-rec-3', label: '核对候选人项目闭环经历', prompt: '重点核对候选人近三年的项目闭环经历，简历未写明的细节统一标为待核实' }
      ]
    },
    {
      id: 'onboarding-spec',
      atHandle: '@入职助理',
      name: '入职助理',
      role: '入职材料核查 · 首周导师安排',
      heroTitle: '有什么入职筹备要核对？',
      heroSubtitle: '核查新同事入职材料、电脑设备与首周导师带教日程',
      placeholder: '例如：核对下周拟到岗新同事的材料与办公电脑准备进度…',
      ipImage: 'assets/brand/execution-center/icon-document.png',
      prompt: '@入职助理 请核对下周拟到岗新同事的入职材料齐套情况、办公电脑准备进度与首周导师带教日程，整理核对单交我确认',
      starters: [
        { id: 'sp-onb-1', label: '核对下周新人入职材料', prompt: '请核对下周拟到岗新同事的入职材料齐套情况与办公电脑准备进度，整理核对单交我确认' },
        { id: 'sp-onb-2', label: '生成首周 5 天带教日程', prompt: '请为下周入职的新同事生成首周 5 天导师带教安排草稿，经我确认后同步给导师', files: ['新员工首周入职准备清单.md'] },
        { id: 'sp-onb-3', label: '汇总试用期月度面谈提醒', prompt: '请整理本月即将满一个月的试用期员工名单与面谈沟通要点' }
      ]
    },
    {
      id: 'secretary',
      atHandle: '@会议秘书',
      name: '会议秘书',
      role: '会议决议提炼 · 待办跟进提醒',
      heroTitle: '哪场会议需要整理跟进？',
      heroSubtitle: '提炼拍板决议、唯一负责人与截止期，缺项主动提醒补齐',
      placeholder: '例如：整理今天的周会录音纪要，标出还没定负责人的事项…',
      ipImage: 'assets/brand/execution-center/icon-meeting.png',
      prompt: '@会议秘书 请根据今日周会记录提炼拍板决议与行动项清单，未明确负责人的标为待指派，并拟定跟进提醒草稿交我确认',
      starters: [
        { id: 'sp-sec-1', label: '提炼周会决议与待办清单', prompt: '请根据会议记录提炼拍板决议与行动项，未明确负责人的标为待指派' },
        { id: 'sp-sec-2', label: '拟定明日到期事项提醒', prompt: '请筛查明天即将到期的会议行动项，拟定温和的跟进提醒草稿交我确认' },
        { id: 'sp-sec-3', label: '精简为三点高管汇报摘要', prompt: '请将本次会议讨论整理为结论、风险与下一步行动三点简报' }
      ]
    },
    {
      id: 'mall-agent',
      atHandle: '@商城售后助手',
      name: '商城售后助手',
      role: '公开参数直引 · 内部底线保密',
      heroTitle: '哪笔售后咨询需要处理？',
      heroSubtitle: '公开商品规格直接引用，内部赔付底线保密不外露',
      placeholder: '例如：买家反馈包裹外箱轻微压痕希望补偿，拟定得体回复草稿…',
      ipImage: 'assets/brand/execution-center/icon-research.png',
      prompt: '@商城售后助手 买家反馈收到包裹外箱轻微压痕希望补偿，请对照内部补偿标准拟定得体回复草稿（严禁透露成本底价与最高赔付比例）',
      starters: [
        { id: 'sp-mall-1', label: '外箱挤压售后关怀回复', prompt: '买家反馈包裹外箱轻微压痕希望补偿，请对照内部标准拟定回复草稿，不外露成本与上限' },
        { id: 'sp-mall-2', label: '查询工学椅承重与质保政策', prompt: '请依据公开规格表解答买家关于承重参数与 7 天无理由退换的咨询', files: ['云感人体工学椅Pro_公开规格表.md'] },
        { id: 'sp-mall-3', label: '汇总本周高频未命中提问', prompt: '请汇总本周买家高频询问但现有规格表尚未写清的问题，生成补充建议', files: ['商城售后工单与高频咨询汇总.xlsx'] }
      ]
    },
    {
      id: 'policy',
      atHandle: '@制度助手',
      name: '制度助手',
      role: '现行制度检索 · 附具体条款出处',
      heroTitle: '想查询哪项公司制度？',
      heroSubtitle: '依据现行有效规章解答，逐条附上原文条款出处',
      placeholder: '例如：跨年年假怎么折算？出差住宿标准是多少？',
      ipImage: 'assets/brand/execution-center/icon-policy.png',
      prompt: '@制度助手 请依据现行《员工休假与考勤管理办法》解答跨年年假核算规则，并附上具体条款出处',
      starters: [
        { id: 'sp-pol-1', label: '跨年年假折算与审批流程', prompt: '请依据现行《员工休假与考勤管理办法》解答跨年年假核算规则，并附上具体条款出处' },
        { id: 'sp-pol-2', label: '差旅住宿标准与报销材料', prompt: '请查询一线城市出差住宿标准及报销所需凭证，附上现行制度条款出处' },
        { id: 'sp-pol-3', label: '新同事办公设备申领规定', prompt: '请说明新员工入职办公电脑与外设申领流程及审批人' }
      ]
    }
  ];

  var DEFAULT_GLOW_PRIMARY = [36, 99, 245];
  var DEFAULT_GLOW_SECONDARY = [118, 68, 246];
  var DEFAULT_PLACEHOLDER = '直接说出你想办的事，可拖入文件或输入 @ 召唤智能体…';

  var GREETING_LINES = [
    '嗨！今天想先推进哪件事？',
    '一句话交代目标，或直接拖入手头资料都能开始',
    '重要结果与对外消息都会先交你过目确认'
  ];

  function normalizeAgentId(id) {
    var clean = String(id || '').trim();
    if (clean === 'onboarding') return 'onboarding-spec';
    return clean;
  }

  function buildDynamicAgentEntry(wbAgent, isBuiltin) {
    if (!wbAgent || !wbAgent.id || !wbAgent.name) return null;
    var atHandle = wbAgent.atHandle || ('@' + wbAgent.name);
    var artwork = wbAgent.artwork || 'data';
    var tools = Array.isArray(wbAgent.tools) && wbAgent.tools.length
      ? wbAgent.tools
      : (Array.isArray(wbAgent.plugins) && wbAgent.plugins.length ? wbAgent.plugins : (wbAgent.skills || ['知识检索', '安全边界审查']));
    var kbs = Array.isArray(wbAgent.knowledgeBases)
      ? wbAgent.knowledgeBases.slice()
      : ['当前工作区授权知识库与长期记忆'];
    var execMode = wbAgent.executionMode || '受控执行（外发与写入前需人工确认）';
    var trigger = wbAgent.trigger || '手动 @ 召唤';
    var guardrails = wbAgent.guardrails || '重要结论附上出处依据，缺失信息标为待核实，外发或写入前必经人工确认';
    var samplePrompt = wbAgent.prompt || wbAgent.example || ('请协助我完成' + wbAgent.name + '相关任务并附上依据');
    return {
      id: wbAgent.id,
      wbId: wbAgent.id,
      atHandle: atHandle,
      name: wbAgent.name,
      role: (wbAgent.skills && wbAgent.skills.length ? wbAgent.skills.slice(0, 2).join(' · ') : (wbAgent.summary || '专业智能体')),
      heroTitle: '已召唤智能体 · ' + wbAgent.name,
      heroSubtitle: (wbAgent.summary || wbAgent.description || '按挂载知识、工具与安全边界为你执行任务') + ' · ' + execMode,
      placeholder: '向 ' + atHandle + ' 下达任务指令，或附带业务资料开始执行…',
      ipImage: 'assets/brand/execution-center/icon-' + artwork + '.png',
      prompt: atHandle + ' ' + stripLeadingAtHandle(samplePrompt),
      deliverable: wbAgent.deliverable || wbAgent.result || '结构化交付产物 · 依据清单',
      tools: tools,
      knowledgeBases: kbs,
      executionMode: execMode,
      trigger: trigger,
      guardrails: guardrails,
      isBuiltin: Boolean(isBuiltin),
      isCustom: !isBuiltin && wbAgent.source !== '企业自建',
      starters: [
        { id: 'dyn-' + wbAgent.id + '-1', label: wbAgent.example || ('运行 ' + wbAgent.name + ' 标准任务'), prompt: stripLeadingAtHandle(samplePrompt) },
        { id: 'dyn-' + wbAgent.id + '-2', label: '按当前资料生成带依据初稿', prompt: '请结合当前工作区授权资料与历史记忆，执行「' + wbAgent.name + '」标准流程并列出待确认项' }
      ]
    };
  }

  function getAllSummonableAgents() {
    var list = [];
    var seen = {};
    var wb = window.DSH_WORKBENCH;
    SPECIALIST_COLLEAGUES.forEach(function (base) {
      var wbId = base.id === 'onboarding-spec' ? 'onboarding' : base.id;
      var wbRec = wb && typeof wb.agent === 'function' ? wb.agent(wbId) : null;
      var effName = (wbRec && wbRec.name) ? wbRec.name : base.name;
      var effAtHandle = (wbRec && wbRec.atHandle)
        ? wbRec.atHandle
        : (wbRec && wbRec.name ? '@' + String(wbRec.name).replace(/^@+/, '') : base.atHandle);
      var effExecMode = (wbRec && wbRec.executionMode) || '受控执行（外发前需人工确认）';
      var effKbs = (wbRec && Array.isArray(wbRec.knowledgeBases))
        ? wbRec.knowledgeBases.slice()
        : ['授权工作区资料库与长期记忆'];
      var effTools = (wbRec && Array.isArray(wbRec.tools) && wbRec.tools.length)
        ? wbRec.tools.slice()
        : (wbRec && Array.isArray(wbRec.plugins) && wbRec.plugins.length ? wbRec.plugins.slice() : (wbRec && wbRec.skills) || ['企业知识检索', '安全边界审查']);
      var effSummary = (wbRec && (wbRec.summary || wbRec.description)) || base.heroSubtitle;
      var effPromptBody = stripLeadingAtHandle((wbRec && wbRec.prompt) || base.prompt);
      var enriched = Object.assign({}, base, {
        wbId: wbId,
        name: effName,
        atHandle: effAtHandle,
        heroTitle: '已召唤智能体 · ' + effName,
        heroSubtitle: effSummary,
        placeholder: '向 ' + effAtHandle + ' 下达任务指令，或附带业务资料开始执行…',
        prompt: effAtHandle + ' ' + effPromptBody,
        tools: effTools,
        knowledgeBases: effKbs,
        executionMode: effExecMode,
        trigger: (wbRec && wbRec.trigger) || '手动 @ 召唤',
        guardrails: (wbRec && wbRec.guardrails) || '结论附出处依据，缺失项标为待核实',
        deliverable: (wbRec && wbRec.deliverable) || base.role
      });
      list.push(enriched);
      seen[base.id] = true;
      seen[wbId] = true;
    });
    if (wb && Array.isArray(wb.agents)) {
      wb.agents.forEach(function (a) {
        if (!a || !a.id || seen[a.id]) return;
        var dyn = buildDynamicAgentEntry(a, Boolean(a.builtinId));
        if (dyn) {
          list.push(dyn);
          seen[a.id] = true;
          if (a.builtinId) seen[a.builtinId] = true;
        }
      });
    }
    if (wb && Array.isArray(wb.builtinAgents)) {
      wb.builtinAgents.forEach(function (b) {
        if (!b || !b.id || seen[b.id]) return;
        var dynB = buildDynamicAgentEntry(b, true);
        if (dynB) {
          list.push(dynB);
          seen[b.id] = true;
        }
      });
    }
    return list;
  }

  function findSpecialistById(rawId) {
    if (!rawId) return null;
    var target = normalizeAgentId(rawId);
    var all = getAllSummonableAgents();
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === target || all[i].id === rawId || all[i].wbId === rawId) return all[i];
    }
    return null;
  }

  function getActiveRoleId() {
    var prof = loadOnboardingProfile();
    return (prof && prof.roleId && ROLE_CONTENT_PACKS[prof.roleId]) ? prof.roleId : 'product';
  }

  function getRolePack() {
    return ROLE_CONTENT_PACKS[getActiveRoleId()] || ROLE_CONTENT_PACKS.product;
  }

  function getVisibleSpecialists() {
    var wb = window.DSH_WORKBENCH;
    var all = getAllSummonableAgents();
    if (wb && Array.isArray(wb.agents) && wb.agents.length) {
      var ownedList = [];
      var seen = {};
      wb.agents.forEach(function (a) {
        if (!a || !a.id) return;
        var found = findSpecialistById(a.id);
        if (found && !seen[found.id]) {
          seen[found.id] = true;
          ownedList.push(found);
        }
      });
      if (ownedList.length) return ownedList;
    }
    var allowed = getRolePack().specialists;
    var primaries = all.filter(function (s) { return allowed.indexOf(s.id) >= 0; });
    var customs = all.filter(function (s) { return s.isCustom && allowed.indexOf(s.id) < 0; }).slice(0, 4);
    return customs.concat(primaries);
  }

  function getSampleFilesForRole() {
    return getRolePack().files || ROLE_CONTENT_PACKS.product.files;
  }

  function isUnreadableFile(name) {
    return /无文本层|扫描件|损坏/.test(String(name || ''));
  }

  var MEMORY_LEGACY_AGENT_TO_ID = {
    'Super Bear': 'super-bear',
    '文档助手': 'builtin-document',
    '招聘助理': 'recruiter',
    '会议秘书': 'secretary',
    '入职助理': 'onboarding',
    '制度助手': 'policy',
    '商城售后助手': 'mall-agent',
    '数据分析师': 'builtin-data',
    '深度研究员': 'builtin-research'
  };

  var DEFAULT_GLOBAL_AGENT_ALLOW = {
    'super-bear': true,
    'builtin-document': true,
    'recruiter': true,
    'secretary': true,
    'builtin-data': false
  };

  var SEED_MEMORY_DEFAULT_AGENTS = {
    'gm-1': ['super-bear', 'builtin-document'],
    'gm-2': ['super-bear', 'builtin-document', 'secretary'],
    'gm-3': ['super-bear', 'recruiter'],
    'gm-4': ['super-bear', 'secretary'],
    'gm-5': ['super-bear', 'builtin-document'],
    'gm-6': ['super-bear'],
    'gm-7': ['super-bear', 'recruiter'],
    'gm-8': ['super-bear', 'mall-agent']
  };

  function normalizeMemoryAgentId(raw) {
    var s = String(raw || '').trim();
    if (!s) return 'super-bear';
    if (s === 'onboarding-spec') return 'onboarding';
    return MEMORY_LEGACY_AGENT_TO_ID[s] || s;
  }

  function isAgentGloballyAllowedForMemory(rawStore, agentId) {
    var map = rawStore && rawStore.agentGlobalAllow;
    if (map && typeof map === 'object') {
      if (Object.prototype.hasOwnProperty.call(map, agentId)) return map[agentId] !== false;
      for (var k in MEMORY_LEGACY_AGENT_TO_ID) {
        if (MEMORY_LEGACY_AGENT_TO_ID[k] === agentId && Object.prototype.hasOwnProperty.call(map, k)) {
          return map[k] !== false;
        }
      }
    }
    if (Object.prototype.hasOwnProperty.call(DEFAULT_GLOBAL_AGENT_ALLOW, agentId)) {
      return DEFAULT_GLOBAL_AGENT_ALLOW[agentId] !== false;
    }
    return true;
  }

  function isMemoryAllowedForAgent(mem, rawStore, agentId) {
    if (!mem || mem.paused || mem.status !== 'confirmed') return false;
    if (!isAgentGloballyAllowedForMemory(rawStore, agentId)) return false;
    if (!Array.isArray(mem.allowedAgents)) return true;
    var normAllowed = mem.allowedAgents.map(normalizeMemoryAgentId);
    return normAllowed.indexOf(agentId) >= 0;
  }

  function getActiveMemoryActorId(explicitSpecId) {
    var specId = explicitSpecId != null ? explicitSpecId : state.specialistId;
    return specId ? normalizeMemoryAgentId(specId) : 'super-bear';
  }

  function getReferenceCatalog(explicitSpecId, includeAllAdded) {
    var pack = getRolePack();
    var selectable = [];
    var locked = [];
    var activeActorId = getActiveMemoryActorId(explicitSpecId);
    var raw = {};
    try {
      raw = JSON.parse(D.read(GLOBAL_MEMORY_KEY, '{}') || '{}') || {};
    } catch (err) { raw = {}; }
    var overrides = (raw && raw.overrides && typeof raw.overrides === 'object') ? raw.overrides : {};
    var forgotten = (raw && Array.isArray(raw.forgotten)) ? raw.forgotten : [];

    var seenIds = {};
    if (raw && Array.isArray(raw.added) && raw.added.length) {
      var addedPool = includeAllAdded ? raw.added : raw.added.slice(0, 6);
      addedPool.forEach(function (baseMem) {
        if (!baseMem || !baseMem.id || forgotten.indexOf(baseMem.id) >= 0) return;
        var m = Object.assign({}, baseMem, overrides[baseMem.id] || {});
        seenIds[m.id] = true;
        if (isMemoryAllowedForAgent(m, raw, activeActorId)) {
          selectable.push({ id: m.id, kind: '长期记忆', label: m.title });
        } else {
          var reason = (m.paused || m.status === 'paused')
            ? '已暂停使用'
            : (m.status === 'conflict' ? '待核对口径' : (m.status !== 'confirmed' ? '待确认' : '未授权当前智能体调用'));
          locked.push({ id: m.id, label: m.title, reason: reason });
        }
      });
    }

    (pack.memories || []).forEach(function (seed) {
      if (!seed || !seed.id || seenIds[seed.id] || forgotten.indexOf(seed.id) >= 0) return;
      if (!includeAllAdded && (selectable.some(function (s) { return s.label === seed.label; }) || locked.some(function (l) { return l.label === seed.label; }))) return;
      var ov = overrides[seed.id] || {};
      var merged = Object.assign({}, seed, ov);
      var isPaused = Boolean(merged.paused || merged.status === 'paused');
      var effectiveStatus = merged.status || (seed.allowed ? 'confirmed' : 'pending');
      var effectiveAgents = Array.isArray(merged.allowedAgents)
        ? merged.allowedAgents
        : (SEED_MEMORY_DEFAULT_AGENTS[seed.id] || null);
      var allowedForActor = !isPaused
        && effectiveStatus === 'confirmed'
        && isAgentGloballyAllowedForMemory(raw, activeActorId)
        && (effectiveAgents ? effectiveAgents.map(normalizeMemoryAgentId).indexOf(activeActorId) >= 0 : Boolean(seed.allowed));
      if (allowedForActor) {
        selectable.push({ id: merged.id, kind: '长期记忆', label: merged.title || merged.label });
      } else {
        var sReason = isPaused
          ? '已暂停使用'
          : (effectiveStatus === 'conflict' ? '待核对口径' : (effectiveStatus !== 'confirmed' ? (seed.lockReason || '待确认') : '未授权当前智能体调用'));
        locked.push({ id: merged.id, label: merged.title || merged.label, reason: sReason });
      }
    });

    (pack.docs || []).forEach(function (doc) { selectable.push(doc); });
    return { selectable: selectable, locked: locked };
  }

  function filterAuthorizedReferences(refs, explicitSpecId) {
    if (!Array.isArray(refs) || !refs.length) return [];
    var catalog = getReferenceCatalog(explicitSpecId || '', true);
    var allowedById = {};
    var allowedByLabel = {};
    var allMemoryLabelCounts = {};
    catalog.selectable.forEach(function (item) {
      if (item.kind === '长期记忆') {
        if (item.id) allowedById[item.id] = item;
        if (item.label) {
          allMemoryLabelCounts[item.label] = (allMemoryLabelCounts[item.label] || 0) + 1;
          allowedByLabel[item.label] = item;
        }
      }
    });
    catalog.locked.forEach(function (item) {
      if (item && item.label) {
        allMemoryLabelCounts[item.label] = (allMemoryLabelCounts[item.label] || 0) + 1;
      }
    });
    var result = [];
    refs.forEach(function (ref) {
      if (!ref || typeof ref !== 'object') return;
      if (ref.kind !== '长期记忆') {
        result.push({ id: String(ref.id || ''), kind: String(ref.kind || '资料'), label: String(ref.label || '') });
        return;
      }
      var refId = String(ref.id || '').trim();
      if (refId) {
        if (allowedById[refId]) {
          result.push({ id: allowedById[refId].id, kind: '长期记忆', label: allowedById[refId].label });
        }
        return;
      }
      var refLabel = String(ref.label || '').trim();
      if (refLabel && allMemoryLabelCounts[refLabel] === 1 && allowedByLabel[refLabel]) {
        result.push({ id: allowedByLabel[refLabel].id, kind: '长期记忆', label: allowedByLabel[refLabel].label });
      }
    });
    return result;
  }

  var state = {
    activeTab: '',
    hoveredTab: '',
    editingDraftId: '',
    editingAgentId: '',
    attachments: [],
    references: [],
    lastStarterFilled: '',
    slotGuardText: '',
    focused: false,
    submitting: false,
    greetingIndex: 0,
    bubbleText: '',
    pointerX: 0,
    pointerY: 0,
    typingCaretX: 0
  };

  var stageController = null;
  var blinkTimer = 0;
  var waveTimer = 0;
  var happyTimer = 0;
  var bubbleTimer = 0;
  var listenersBound = false;

  function isReducedMotion() {
    var stored = D.read(MOTION_KEY, '');
    if (stored === '1') return true;
    if (stored === '0') return false;
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function currentWorkspace() {
    return D.read('dsh-replica-workspace', '默认工作区');
  }

  function tabById(id) {
    for (var i = 0; i < CAPABILITY_TABS.length; i++) {
      if (CAPABILITY_TABS[i].id === id) {
        var base = CAPABILITY_TABS[i];
        var roleOverride = (getRolePack().tabs || {})[id];
        return roleOverride ? Object.assign({}, base, roleOverride) : base;
      }
    }
    return null;
  }

  function boltSvg() {
    return '<svg class="icon" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8.8 1.8 3.6 8.6h4.1l-.5 5.6 5.2-6.8H8.3l.5-5.6Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>';
  }

  function atSvg() {
    return '<svg class="icon" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="2.4" stroke="currentColor" stroke-width="1.35"/><path d="M10.4 8v1.1a1.6 1.6 0 0 0 3.2 0V8a5.6 5.6 0 1 0-2.2 4.45" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>';
  }

  function upArrowSvg() {
    return '<svg class="icon" width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M9 14.2V4.2M4.6 8.4 9 4l4.4 4.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  /* ---- Studio 2.5D Soft-3D Shaded Interactive Zaizai Bear SVG Rig ---- */
  function renderInteractiveBearSvg() {
    return (
      '<svg class="sb-bear-svg" id="sb-bear-svg" viewBox="0 0 244 232" fill="none" aria-hidden="true">' +
        '<defs>' +
          '<radialGradient id="sbBearHeadGrad" cx="35%" cy="23%" r="74%">' +
            '<stop offset="0%" stop-color="#3868B6"/>' +
            '<stop offset="42%" stop-color="#1C3D7A"/>' +
            '<stop offset="82%" stop-color="#112754"/>' +
            '<stop offset="100%" stop-color="#0B1938"/>' +
          '</radialGradient>' +
          '<linearGradient id="sbBearLeftWaveRim" x1="40" y1="54" x2="114" y2="128" gradientUnits="userSpaceOnUse">' +
            '<stop offset="0%" stop-color="#60A5FA" stop-opacity="0.50"/>' +
            '<stop offset="38%" stop-color="#3B82F6" stop-opacity="0.09"/>' +
            '<stop offset="100%" stop-color="#3B82F6" stop-opacity="0"/>' +
          '</linearGradient>' +
          '<linearGradient id="sbBearRightWaveRim" x1="204" y1="62" x2="130" y2="132" gradientUnits="userSpaceOnUse">' +
            '<stop offset="0%" stop-color="#A78BFA" stop-opacity="0.48"/>' +
            '<stop offset="40%" stop-color="#818CF8" stop-opacity="0.09"/>' +
            '<stop offset="100%" stop-color="#818CF8" stop-opacity="0"/>' +
          '</linearGradient>' +
          '<radialGradient id="sbBearEarGrad" cx="34%" cy="28%" r="70%">' +
            '<stop offset="0%" stop-color="#335FA9"/>' +
            '<stop offset="65%" stop-color="#18356B"/>' +
            '<stop offset="100%" stop-color="#0D1E42"/>' +
          '</radialGradient>' +
          '<radialGradient id="sbBearInnerEar" cx="44%" cy="34%" r="68%">' +
            '<stop offset="0%" stop-color="#F64842"/>' +
            '<stop offset="74%" stop-color="#DA2924"/>' +
            '<stop offset="100%" stop-color="#AA1915"/>' +
          '</radialGradient>' +
          '<radialGradient id="sbBearPawGrad" cx="34%" cy="26%" r="74%">' +
            '<stop offset="0%" stop-color="#3562AE"/>' +
            '<stop offset="58%" stop-color="#193870"/>' +
            '<stop offset="100%" stop-color="#0D2045"/>' +
          '</radialGradient>' +
          '<linearGradient id="sbBearShirtGrad" x1="122" y1="142" x2="122" y2="222" gradientUnits="userSpaceOnUse">' +
            '<stop offset="0%" stop-color="#FFFFFF"/>' +
            '<stop offset="58%" stop-color="#F4F7FE"/>' +
            '<stop offset="100%" stop-color="#DDE6FA"/>' +
          '</linearGradient>' +
          '<linearGradient id="sbBearSleeveLeftGrad" x1="38" y1="134" x2="86" y2="176" gradientUnits="userSpaceOnUse">' +
            '<stop offset="0%" stop-color="#FFFFFF"/>' +
            '<stop offset="100%" stop-color="#E1ECFC"/>' +
          '</linearGradient>' +
          '<linearGradient id="sbBearSleeveRightGrad" x1="158" y1="148" x2="196" y2="190" gradientUnits="userSpaceOnUse">' +
            '<stop offset="0%" stop-color="#FBFDFF"/>' +
            '<stop offset="100%" stop-color="#DCE4FA"/>' +
          '</linearGradient>' +
          '<radialGradient id="sbBearMuzzleGrad" cx="45%" cy="30%" r="68%">' +
            '<stop offset="0%" stop-color="#FFDCBE"/>' +
            '<stop offset="66%" stop-color="#FFC199"/>' +
            '<stop offset="100%" stop-color="#EDA479"/>' +
          '</radialGradient>' +
          '<radialGradient id="sbBearNoseGrad" cx="38%" cy="28%" r="68%">' +
            '<stop offset="0%" stop-color="#4A3E3D"/>' +
            '<stop offset="56%" stop-color="#1D1717"/>' +
            '<stop offset="100%" stop-color="#0D0A0A"/>' +
          '</radialGradient>' +
          '<linearGradient id="sbBearGlassesGrad" x1="78" y1="46" x2="166" y2="124" gradientUnits="userSpaceOnUse">' +
            '<stop offset="0%" stop-color="#FF5E57"/>' +
            '<stop offset="46%" stop-color="#E62E29"/>' +
            '<stop offset="100%" stop-color="#B91B17"/>' +
          '</linearGradient>' +
          '<linearGradient id="sbLensSheen" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.22"/>' +
            '<stop offset="46%" stop-color="#FFFFFF" stop-opacity="0.03"/>' +
            '<stop offset="100%" stop-color="#93C5FD" stop-opacity="0.09"/>' +
          '</linearGradient>' +
          '<linearGradient id="sbTorsoFadeMaskGrad" x1="0" y1="148" x2="0" y2="223" gradientUnits="userSpaceOnUse">' +
            '<stop offset="0%" stop-color="#FFFFFF" stop-opacity="1"/>' +
            '<stop offset="56%" stop-color="#FFFFFF" stop-opacity="1"/>' +
            '<stop offset="84%" stop-color="#FFFFFF" stop-opacity="0.48"/>' +
            '<stop offset="99%" stop-color="#FFFFFF" stop-opacity="0"/>' +
          '</linearGradient>' +
          '<mask id="sbTorsoFadeMask">' +
            '<rect x="0" y="0" width="244" height="226" fill="url(#sbTorsoFadeMaskGrad)"/>' +
          '</mask>' +
          '<filter id="sbGlassesShadow" x="-14%" y="-12%" width="128%" height="130%">' +
            '<feDropShadow dx="0" dy="3.4" stdDeviation="2.5" flood-color="#061028" flood-opacity="0.32"/>' +
          '</filter>' +
          '<filter id="sbPawShadow" x="-16%" y="-16%" width="132%" height="136%">' +
            '<feDropShadow dx="-2" dy="4" stdDeviation="3.2" flood-color="#0B1D48" flood-opacity="0.18"/>' +
          '</filter>' +
        '</defs>' +

        '<g mask="url(#sbTorsoFadeMask)">' +
          '<path d="M 73,147 C 88,141 160,141 175,147 C 185,163 189,191 188,222 L 60,222 C 59,191 63,163 73,147 Z" fill="url(#sbBearShirtGrad)" stroke="#DAE5F6" stroke-width="0.9"/>' +
          '<ellipse cx="124" cy="154" rx="43" ry="9.5" fill="#102552" opacity="0.13"/>' +
          '<path d="M 96,147 Q 124,160 152,147" stroke="#D2DFF3" stroke-width="2.2" stroke-linecap="round" fill="none"/>' +

          /* Articulated Waving Right Arm (viewer-left, clearly unobstructed) */
          '<g class="sb-bear-wave-arm" id="sb-bear-wave-arm">' +
            '<path d="M 18,130 C 11,118 14,104 23,102 C 27.2,101 30.5,104.2 32,108 C 32.2,99.5 37.8,95.5 43.2,97 C 47,98 49.2,102.2 49.5,106.2 C 52.5,101 58.5,100.8 61.8,105.5 C 64.2,109.2 63.5,114.5 61.2,119 C 65.2,117.5 69.2,120.2 69.5,125 C 69.8,132 64,140.5 56.5,147.5 L 36.5,151.5 C 27.2,145.5 21.5,137.8 18,130 Z" fill="url(#sbBearPawGrad)"/>' +
            '<path d="M 32,108 L 34,118 M 49.3,106.2 L 48.6,116.5 M 61,118.5 L 58.2,125.5" stroke="#0B1C3F" stroke-width="1.4" stroke-linecap="round" opacity="0.45"/>' +
            '<ellipse cx="43.5" cy="127" rx="9" ry="7.2" transform="rotate(-20 43.5 127)" fill="#2E59A3" opacity="0.40"/>' +
            '<path d="M 35,144 C 45,135 60,133 72,139 L 85,168 C 69,175 50,171 40,157 Z" fill="url(#sbBearSleeveLeftGrad)" stroke="#D8E4F6" stroke-width="0.9"/>' +
          '</g>' +

          /* Tucked 3D Left Arm (viewer-right) */
          '<g id="sb-bear-rest-arm" filter="url(#sbPawShadow)">' +
            '<path d="M 165,148 C 180,151 192,163 197,179 C 187,185 174,185 164,179 Z" fill="url(#sbBearSleeveRightGrad)" stroke="#D8E3F6" stroke-width="0.9"/>' +
            '<ellipse cx="172" cy="188" rx="20" ry="15.5" transform="rotate(-10 172 188)" fill="url(#sbBearPawGrad)"/>' +
            '<ellipse cx="168" cy="183" rx="11" ry="6" transform="rotate(-10 168 183)" fill="#3B69B8" opacity="0.32"/>' +
          '</g>' +
        '</g>' +

        '<g id="sb-bear-head-group">' +
          '<g transform="translate(4 0) rotate(-2.4 120 96)">' +
            '<g id="sb-bear-ears">' +
              '<circle cx="72" cy="44" r="23.8" fill="url(#sbBearEarGrad)"/>' +
              '<circle cx="73.5" cy="46" r="13.2" fill="url(#sbBearInnerEar)"/>' +
              '<circle cx="168" cy="44" r="23.8" fill="url(#sbBearEarGrad)"/>' +
              '<circle cx="166.5" cy="46" r="13.2" fill="url(#sbBearInnerEar)"/>' +
            '</g>' +

            '<path d="M 120,32 C 166,32 196.5,57.5 198.5,98 C 200.5,133.5 171.5,155.5 120,155.5 C 68.5,155.5 39.5,133.5 41.5,98 C 43.5,57.5 74,32 120,32 Z" fill="url(#sbBearHeadGrad)"/>' +
            '<path d="M 120,32 C 166,32 196.5,57.5 198.5,98 C 200.5,133.5 171.5,155.5 120,155.5 C 68.5,155.5 39.5,133.5 41.5,98 C 43.5,57.5 74,32 120,32 Z" fill="url(#sbBearLeftWaveRim)"/>' +
            '<path d="M 120,32 C 166,32 196.5,57.5 198.5,98 C 200.5,133.5 171.5,155.5 120,155.5 C 68.5,155.5 39.5,133.5 41.5,98 C 43.5,57.5 74,32 120,32 Z" fill="url(#sbBearRightWaveRim)"/>' +

            '<g id="sb-bear-face">' +
              '<g class="sb-bear-eyes-open">' +
                '<ellipse cx="93.5" cy="88" rx="16.8" ry="18.6" fill="#FFFFFF"/>' +
                '<ellipse cx="146.5" cy="88" rx="16.8" ry="18.6" fill="#FFFFFF"/>' +
                '<g id="sb-bear-pupils">' +
                  '<circle cx="97.2" cy="89.5" r="6.4" fill="#131722"/>' +
                  '<circle cx="95.0" cy="87.0" r="2.15" fill="#FFFFFF"/>' +
                  '<circle cx="99.4" cy="91.8" r="0.95" fill="#FFFFFF" opacity="0.86"/>' +
                  '<circle cx="142.8" cy="89.5" r="6.4" fill="#131722"/>' +
                  '<circle cx="140.6" cy="87.0" r="2.15" fill="#FFFFFF"/>' +
                  '<circle cx="145.0" cy="91.8" r="0.95" fill="#FFFFFF" opacity="0.86"/>' +
                '</g>' +
                '<g class="sb-bear-eyelids">' +
                  '<ellipse cx="93.5" cy="88" rx="17.3" ry="19.1" fill="#193873"/>' +
                  '<ellipse cx="146.5" cy="88" rx="17.3" ry="19.1" fill="#193873"/>' +
                '</g>' +
              '</g>' +

              '<g class="sb-bear-eyes-happy">' +
                '<path d="M 82.5,90 Q 93.5,77.5 104.5,90" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" fill="none"/>' +
                '<path d="M 135.5,90 Q 146.5,77.5 157.5,90" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" fill="none"/>' +
              '</g>' +

              '<ellipse cx="120" cy="115.5" rx="26.8" ry="20.6" fill="url(#sbBearMuzzleGrad)"/>' +
              '<path class="sb-bear-mouth-calm" d="M 114.5,113.5 Q 120.8,119.4 126.8,111" stroke="#221817" stroke-width="2.65" stroke-linecap="round" fill="none"/>' +
              '<g class="sb-bear-mouth-happy">' +
                '<path d="M 110,111.5 Q 120,126 130,111.5 Z" fill="#8F1D1D"/>' +
                '<path d="M 114,117.5 Q 120,123 126,117.5" fill="#FF7B74"/>' +
              '</g>' +

              '<ellipse cx="120" cy="100" rx="10.4" ry="7.3" fill="url(#sbBearNoseGrad)"/>' +
              '<ellipse cx="117.2" cy="97.8" rx="3.2" ry="1.65" transform="rotate(-12 117.2 97.8)" fill="#FFFFFF" opacity="0.68"/>' +
            '</g>' +

            '<g id="sb-bear-glasses" filter="url(#sbGlassesShadow)">' +
              '<circle cx="82" cy="85" r="29.5" fill="url(#sbLensSheen)"/>' +
              '<circle cx="158" cy="85" r="29.5" fill="url(#sbLensSheen)"/>' +
              '<path d="M 42.5,83 L 50,84 M 190,84 L 197.5,83" stroke="#C8221D" stroke-width="6.2" stroke-linecap="round"/>' +
              '<path d="M 111.5,85 Q 120,81.8 128.5,85" stroke="url(#sbBearGlassesGrad)" stroke-width="8.8" stroke-linecap="round" fill="none"/>' +
              '<circle cx="82" cy="85" r="32.4" stroke="url(#sbBearGlassesGrad)" stroke-width="9.0" fill="none"/>' +
              '<circle cx="158" cy="85" r="32.4" stroke="url(#sbBearGlassesGrad)" stroke-width="9.0" fill="none"/>' +
              '<path d="M 60.5,62.5 A 30.5,30.5 0 0 1 101.5,60.5" stroke="#FF948E" stroke-width="1.7" stroke-linecap="round" opacity="0.62" fill="none"/>' +
              '<path d="M 136.5,62.5 A 30.5,30.5 0 0 1 177.5,60.5" stroke="#FF948E" stroke-width="1.7" stroke-linecap="round" opacity="0.62" fill="none"/>' +
            '</g>' +
          '</g>' +
        '</g>' +
      '</svg>'
    );
  }

  function currentColleagueSpec() {
    if (state.activeTab) return tabById(state.activeTab);
    if (state.specialistId) {
      return findSpecialistById(state.specialistId);
    }
    return null;
  }

  function loadOnboardingProfile() {
    try {
      var raw = JSON.parse(D.read(ONBOARDING_STORAGE_KEY, 'null') || 'null');
      return raw && typeof raw === 'object' ? raw : null;
    } catch (e) {
      return null;
    }
  }

  function renderHeroActorStage() {
    var tab = tabById(state.activeTab);
    var spec = !tab && state.specialistId ? currentColleagueSpec() : null;
    if (tab && tab.ipImage) {
      return (
        '<span class="sb-colleague-ip-stage">' +
          '<img class="sb-colleague-ip-img" src="' + E(tab.ipImage) + '" alt="' + E(tab.atHandle) + '" draggable="false">' +
        '</span>'
      );
    }
    if (spec && spec.ipImage) {
      return (
        '<span class="sb-colleague-ip-stage is-specialist">' +
          '<img class="sb-colleague-ip-img is-specialist-icon" src="' + E(spec.ipImage) + '" alt="' + E(spec.atHandle) + '" draggable="false">' +
        '</span>'
      );
    }
    return '<span class="sb-mascot-float">' + renderInteractiveBearSvg() + '</span>';
  }

  function renderSuperAgentCallout() {
    return '';
  }

  function renderInboxSummonBar() {
    return '';
  }

  function renderQuickBoxSection() {
    var tab = tabById(state.activeTab);
    var spec = !tab && state.specialistId ? currentColleagueSpec() : null;
    if (tab && Array.isArray(tab.starters) && tab.starters.length) {
      return (
        '<div class="sb-simple-starters" aria-label="快捷示例">' +
          tab.starters.map(function (st) {
            return (
              '<button type="button" class="sb-simple-starter-pill" data-sb-action="fill-starter" data-tab-id="' + E(tab.id) + '" data-starter-id="' + E(st.id) + '">' +
                E(st.label) +
              '</button>'
            );
          }).join('') +
          '<button type="button" class="sb-simple-back-link" data-sb-action="clear-tab">返回全部能力</button>' +
        '</div>'
      );
    }
    if (spec && Array.isArray(spec.starters) && spec.starters.length) {
      return (
        '<div class="sb-simple-starters" aria-label="快捷示例">' +
          spec.starters.map(function (st) {
            return (
              '<button type="button" class="sb-simple-starter-pill" data-sb-action="fill-spec-starter" data-spec-id="' + E(spec.id) + '" data-starter-id="' + E(st.id) + '">' +
                E(st.label) +
              '</button>'
            );
          }).join('') +
          '<button type="button" class="sb-simple-back-link" data-sb-action="clear-tab">返回全部能力</button>' +
        '</div>'
      );
    }
    var visibleSpecs = getVisibleSpecialists();
    if (!visibleSpecs.length) return '';
    return (
      '<div class="sb-quiet-specialists">' +
        '<span class="sb-quiet-label">常用智能体：</span>' +
        visibleSpecs.map(function (sc) {
          return '<button type="button" class="sb-quiet-spec-chip" data-sb-action="quick-summon" data-kind="spec" data-id="' + E(sc.id) + '">' + E(sc.atHandle) + '</button>';
        }).join('') +
      '</div>'
    );
  }

  function renderContextChips() {
    var chips = [];
    var tab = tabById(state.activeTab);
    var spec = !tab && state.specialistId ? currentColleagueSpec() : null;
    var activeAssistant = tab || spec;
    if (activeAssistant) {
      chips.push(
        '<span class="sb-assistant-chip">' +
          '<img class="sb-assistant-chip-avatar" src="' + E(activeAssistant.ipImage) + '" alt="">' +
          '<strong>' + E(activeAssistant.atHandle) + '</strong>' +
          '<button type="button" aria-label="取消召唤 ' + E(activeAssistant.atHandle) + '" title="返回默认对话" data-sb-action="clear-tab">' + I('x', 11) + '</button>' +
        '</span>'
      );
    }
    if (state.activeTab === 'build-app' && state.editingDraftId) {
      var editDraftRec = findExistingAppRecord(state.editingDraftId);
      var editDraftLabel = (editDraftRec && editDraftRec.name) ? ('继续搭建 · ' + editDraftRec.name) : ('继续搭建草稿 · ' + state.editingDraftId);
      chips.push(
        '<span class="sb-context-chip" data-edit-target="draft" data-target-id="' + E(state.editingDraftId) + '" title="' + E(editDraftLabel) + '">' +
          I('apps-add-outline', 12) +
          '<span>' + E(editDraftLabel) + '</span>' +
          '<button type="button" aria-label="取消绑定原草稿" title="改为新建应用" data-sb-action="clear-edit-target">' + I('x', 10) + '</button>' +
        '</span>'
      );
    } else if (state.activeTab === 'build-partner' && state.editingAgentId) {
      var editAgentRec = findExistingWorkbenchAgent(state.editingAgentId);
      var editAgentLabel = (editAgentRec && editAgentRec.name) ? ('配置智能体 · ' + editAgentRec.name) : ('配置智能体 · ' + state.editingAgentId);
      chips.push(
        '<span class="sb-context-chip" data-edit-target="agent" data-target-id="' + E(state.editingAgentId) + '" title="' + E(editAgentLabel) + '">' +
          I('agent-preset-outline', 12) +
          '<span>' + E(editAgentLabel) + '</span>' +
          '<button type="button" aria-label="取消绑定原智能体" title="改为新建智能体" data-sb-action="clear-edit-target">' + I('x', 10) + '</button>' +
        '</span>'
      );
    }
    state.attachments.forEach(function (name, idx) {
      var bad = isUnreadableFile(name);
      chips.push(
        '<span class="sb-context-chip' + (bad ? ' sb-context-chip-warn' : '') + '" title="' + E(name) + '">' +
          I('paperclip-outline', 12) +
          '<span>' + E(name) + '</span>' +
          '<button type="button" aria-label="移除资料 ' + E(name) + '" data-sb-action="remove-file" data-index="' + idx + '">' + I('x', 10) + '</button>' +
        '</span>'
      );
    });
    state.references.forEach(function (ref, idx) {
      chips.push(
        '<span class="sb-context-chip">' +
          atSvg() +
          '<span>' + E(ref.label) + '</span>' +
          '<button type="button" aria-label="移除引用 ' + E(ref.label) + '" data-sb-action="remove-ref" data-index="' + idx + '">' + I('x', 10) + '</button>' +
        '</span>'
      );
    });
    return chips.join('');
  }

  function renderStarterBar() {
    return '';
  }

  function pruneUnauthorizedMemoryRefs(explicitSpecId) {
    if (!state.references || !state.references.length) return [];
    var catalog = getReferenceCatalog(explicitSpecId, true);
    var allowedMemIds = {};
    catalog.selectable.forEach(function (item) {
      if (item.kind === '长期记忆') allowedMemIds[item.id] = true;
    });
    var removed = [];
    state.references = state.references.filter(function (ref) {
      if (ref.kind !== '长期记忆') return true;
      if (allowedMemIds[ref.id]) return true;
      removed.push(ref);
      return false;
    });
    return removed;
  }

  function syncContextBar() {
    pruneUnauthorizedMemoryRefs();
    var page = document.getElementById('sb-entry-page');
    var tab = tabById(state.activeTab);
    var spec = !tab && state.specialistId ? currentColleagueSpec() : null;
    if (page) {
      var themeKey = tab ? tab.id : (spec ? 'specialist' : '');
      if (themeKey) page.setAttribute('data-sb-theme', themeKey);
      else page.removeAttribute('data-sb-theme');
    }
    var actorSlot = document.getElementById('sb-mascot-actor-btn');
    if (actorSlot) {
      actorSlot.innerHTML = renderHeroActorStage();
    }
    var titleEl = document.getElementById('sb-hero-title');
    var subEl = document.getElementById('sb-hero-subtitle');
    var prof = loadOnboardingProfile();
    if (titleEl) {
      titleEl.textContent = tab ? tab.heroTitle : (spec ? (spec.heroTitle || spec.name) : (prof && prof.greetingTitle ? prof.greetingTitle : '让每个想法，都能稳稳落地'));
    }
    if (subEl) {
      subEl.textContent = tab ? tab.heroSubtitle : (spec ? (spec.heroSubtitle || spec.role) : (prof && prof.greetingSubtitle ? prof.greetingSubtitle : '一句话说出目标，系统会自动调度合适的智能体协同完成'));
    }
    var bar = document.getElementById('sb-context-bar');
    if (bar) {
      var html = renderContextChips();
      bar.innerHTML = html;
      bar.hidden = !html;
    }
    var summonLabelEl = document.querySelector('[data-sb-action="summon-colleague-menu"] span');
    if (summonLabelEl) {
      summonLabelEl.textContent = (tab || spec) ? '切换智能体' : '召唤智能体';
    }
    var capTabsEl = document.querySelector('.sb-capability-tabs');
    if (capTabsEl) {
      capTabsEl.hidden = Boolean(tab || spec);
    }
    var quickWrap = document.getElementById('sb-quick-box-wrap');
    if (quickWrap) {
      var qHtml = renderQuickBoxSection();
      quickWrap.innerHTML = qHtml;
      quickWrap.hidden = !qHtml;
    }
    syncSlotGuard();
  }

  function findUnfilledSlot(value) {
    var m = /【([^】]{1,24})】/.exec(String(value || ''));
    return m ? { full: m[0], name: m[1], index: m.index, length: m[0].length } : null;
  }

  function syncSlotGuard() {
    var guard = document.getElementById('sb-slot-guard');
    if (!guard) return;
    if (!state.slotGuardText) {
      guard.hidden = true;
      guard.innerHTML = '';
      return;
    }
    guard.hidden = false;
    guard.innerHTML =
      '<span>' + E(state.slotGuardText) + '</span>' +
      '<span class="sb-slot-guard-actions">' +
        '<button type="button" class="sb-slot-guard-btn" data-sb-action="focus-slot">填写该项</button>' +
        '<button type="button" class="sb-slot-guard-btn" data-sb-action="submit-assumed">按默认假设直接发送</button>' +
      '</span>';
  }

  function showBearBubble(text, durationMs) {
    state.bubbleText = text || '';
    var el = document.getElementById('sb-bear-bubble');
    if (!el) return;
    clearTimeout(bubbleTimer);
    if (!text) {
      el.hidden = true;
      return;
    }
    el.querySelector('span:last-child').textContent = text;
    el.hidden = false;
    if (durationMs) {
      bubbleTimer = window.setTimeout(function () {
        if (el.isConnected) el.hidden = true;
        state.bubbleText = '';
      }, durationMs);
    }
  }

  function triggerBearWave(happyDurationMs) {
    if (isReducedMotion()) return;
    var page = document.getElementById('sb-entry-page');
    if (!page) return;
    page.classList.remove('is-Waving');
    void page.offsetWidth;
    page.classList.add('is-Waving');
    clearTimeout(waveTimer);
    waveTimer = window.setTimeout(function () {
      if (page.isConnected) page.classList.remove('is-Waving');
    }, 1100);

    if (happyDurationMs) {
      page.classList.add('is-Happy');
      clearTimeout(happyTimer);
      happyTimer = window.setTimeout(function () {
        if (page.isConnected) page.classList.remove('is-Happy');
      }, happyDurationMs);
    }
  }

  function scheduleNextBlink() {
    clearTimeout(blinkTimer);
    if (isReducedMotion()) return;
    blinkTimer = window.setTimeout(function () {
      var page = document.getElementById('sb-entry-page');
      if (page && !document.hidden && !page.classList.contains('is-Happy')) {
        page.classList.add('is-Blinking');
        window.setTimeout(function () {
          if (page.isConnected) page.classList.remove('is-Blinking');
        }, 135);
      }
      if (document.getElementById('sb-entry-page')) scheduleNextBlink();
    }, 3200 + Math.random() * 2600);
  }

  function syncSendButton() {
    var input = document.getElementById('composer-input');
    var btn = document.querySelector('.sb-send-btn');
    if (!input || !btn) return;
    var hasPayload = Boolean(input.value.trim()) || state.attachments.length > 0;
    btn.disabled = Boolean(state.submitting);
    btn.classList.toggle('is-empty', !hasPayload && !state.submitting);
    btn.classList.toggle('is-sending', Boolean(state.submitting));
    input.style.height = 'auto';
    input.style.height = Math.min(200, Math.max(68, input.scrollHeight)) + 'px';
  }

  function renderEntry() {
    var reduced = isReducedMotion();
    var activeTabObj = tabById(state.activeTab);
    var spec = !activeTabObj && state.specialistId ? currentColleagueSpec() : null;
    var placeholder = activeTabObj ? activeTabObj.placeholder : (spec ? (spec.placeholder || ('告诉 ' + spec.atHandle + ' 你想交办的事…')) : DEFAULT_PLACEHOLDER);
    var chipsHtml = renderContextChips();
    var quickBoxesHtml = renderQuickBoxSection();
    var prof = loadOnboardingProfile();
    var themeAttr = activeTabObj ? (' data-sb-theme="' + E(activeTabObj.id) + '"') : (spec ? ' data-sb-theme="specialist"' : '');
    var heroTitle = activeTabObj ? activeTabObj.heroTitle : (spec ? (spec.heroTitle || spec.name) : (prof && prof.greetingTitle ? prof.greetingTitle : '让每个想法，都能稳稳落地'));
    var heroSub = activeTabObj ? activeTabObj.heroSubtitle : (spec ? (spec.heroSubtitle || spec.role) : (prof && prof.greetingSubtitle ? prof.greetingSubtitle : '一句话说出目标，系统会自动调度合适的智能体协同完成'));
    var hasAssistant = Boolean(activeTabObj || spec);

    return (
      '<section class="sb-entry-page' + (reduced ? ' sb-reduced-motion' : '') + '" id="sb-entry-page"' + themeAttr + '>' +
        '<header class="sb-topbar">' +
          '<button type="button" class="sb-top-action" data-sb-action="open-apple-tour" title="查看功能导览">' +
            I('sparkle', 14) +
            '<span>功能导览</span>' +
          '</button>' +
          '<span class="sb-top-divider" aria-hidden="true"></span>' +
          '<button type="button" class="sb-top-action" data-sb-action="open-jtbd-survey" title="设置工作方向与个人偏好">' +
            I('personalization-outline', 14) +
            '<span>' + (prof && prof.roleLabel ? ('工作方向：' + E(prof.roleLabel.split(' ')[0])) : '工作方向设置') + '</span>' +
          '</button>' +
          '<span class="sb-top-divider" aria-hidden="true"></span>' +
          '<button type="button" class="sb-top-action" data-action="right-toggle" aria-label="打开右侧边栏">' +
            I('panel-right', 15) +
            '<span>右侧边栏</span>' +
          '</button>' +
        '</header>' +
        '<div class="sb-stage">' +
          '<div class="sb-hero-visual" id="sb-hero-visual">' +
            '<canvas class="sb-stage-canvas-back" id="sb-stage-canvas-back" aria-hidden="true"></canvas>' +
            '<div class="sb-bear-bubble" id="sb-bear-bubble" hidden aria-live="polite">' +
              '<span class="sb-bear-bubble-dot"></span><span></span>' +
            '</div>' +
            '<button type="button" class="sb-mascot-actor" id="sb-mascot-actor-btn" data-sb-action="greet-bear" aria-label="与智能体互动">' +
              renderHeroActorStage() +
            '</button>' +
            '<canvas class="sb-stage-canvas-front" id="sb-stage-canvas-front" aria-hidden="true"></canvas>' +
          '</div>' +
          '<div class="sb-copy">' +
            '<h1 class="sb-title" id="sb-hero-title">' + E(heroTitle) + '</h1>' +
            '<p class="sb-subtitle" id="sb-hero-subtitle">' + E(heroSub) + '</p>' +
          '</div>' +
          '<div class="sb-main-dock">' +
            '<form class="sb-composer" id="sb-composer" data-sb-composer>' +
              '<div class="sb-context-bar" id="sb-context-bar"' + (chipsHtml ? '' : ' hidden') + '>' + chipsHtml + '</div>' +
              '<textarea id="composer-input" class="sb-composer-input" rows="2" aria-label="描述你想完成的目标" placeholder="' + E(placeholder) + '"></textarea>' +
              '<div class="sb-slot-guard" id="sb-slot-guard" hidden></div>' +
              '<div class="sb-composer-toolbar">' +
                '<div class="sb-composer-tools">' +
                  '<button type="button" class="sb-tool-pill" data-sb-action="add-material" aria-haspopup="menu">' +
                    I('plus', 13) +
                    '<span>添加资料</span>' +
                  '</button>' +
                  '<button type="button" class="sb-tool-pill" data-sb-action="summon-colleague-menu" aria-haspopup="menu">' +
                    atSvg() +
                    '<span>' + (hasAssistant ? '切换智能体' : '召唤智能体') + '</span>' +
                  '</button>' +
                '</div>' +
                '<div class="sb-composer-submit-area">' +
                  '<button type="submit" class="sb-send-btn is-empty" data-sb-action="send-entry" title="发送" aria-label="发送">' +
                    upArrowSvg() +
                  '</button>' +
                '</div>' +
              '</div>' +
            '</form>' +
            '<div class="sb-capability-tabs" role="tablist" aria-label="快捷入口"' + (hasAssistant ? ' hidden' : '') + '>' +
              CAPABILITY_TABS.map(function (tab) {
                var selected = state.activeTab === tab.id;
                return (
                  '<button type="button" role="tab" class="sb-cap-tab" data-sb-action="select-tab" data-tab-id="' + tab.id + '" aria-selected="' + String(selected) + '">' +
                    '<span class="sb-cap-icon">' + tab.svg + '</span>' +
                    '<span class="sb-cap-copy">' +
                      '<span class="sb-cap-title">' + E(tab.title) + '</span>' +
                      '<span class="sb-cap-desc">' + E(tab.desc) + '</span>' +
                    '</span>' +
                  '</button>'
                );
              }).join('') +
            '</div>' +
            '<div id="sb-quick-box-wrap"' + (quickBoxesHtml ? '' : ' hidden') + '>' + quickBoxesHtml + '</div>' +
          '</div>' +
        '</div>' +
        '<input type="file" id="sb-file-input" multiple hidden>' +
      '</section>'
    );
  }

  /* ==========================================================================
   * Cinema4D-Style Ray-Shaded 3D Sphere Atlas + Z-Sorted 4-Layer Wave Engine
   *   Layer 1: Far-Background Blurred Secondary Wave Arch & Distant Bokeh
   *   Layer 2: Underside Perspective Matrix Curtain (clean spaced 3D ribs)
   *   Layer 3: Hero Rolled 3D Tubular Sphere Crest (overlapping Z-sorted spheres!)
   *   Layer 4: Beaded 3D Pearl-Necklace Starlight Orbits & Foreground Optical Bokeh
   * ========================================================================== */

  var SPHERE_ATLAS_CACHE = null;

  function build3DSphereAtlas() {
    if (SPHERE_ATLAS_CACHE) return SPHERE_ATLAS_CACHE;

    // 8 studio-lit 3D clay/pearl sphere materials matching 1:1 reference crops
    var MATERIALS = [
      // 0: Ice-Sky Cyan (upper wave crest highlight spheres)
      { name: 'iceCyan',      hi: [208, 250, 255], mid: [18, 184, 255],  sh: [6, 62, 178],   rim: [155, 236, 255], spec: 0.62 },
      // 1: Cerulean Azure (main bright blue wave dome spheres)
      { name: 'cerulean',     hi: [164, 224, 255], mid: [16, 122, 252],  sh: [6, 36, 142],   rim: [118, 198, 255], spec: 0.56 },
      // 2: Royal Cobalt (deep saturated electric blue core spheres)
      { name: 'royalCobalt',  hi: [132, 184, 255], mid: [28, 72, 240],   sh: [7, 19, 104],   rim: [96, 152, 255],  spec: 0.52 },
      // 3: Iris Indigo (blue-to-purple transition spheres)
      { name: 'irisIndigo',   hi: [168, 176, 255], mid: [78, 56, 242],   sh: [22, 11, 108],  rim: [142, 148, 255], spec: 0.50 },
      // 4: Vivid Violet (rich purple braided-rope & inner fold spheres)
      { name: 'vividViolet',  hi: [216, 180, 255], mid: [126, 56, 242],  sh: [42, 12, 118],  rim: [192, 145, 255], spec: 0.50 },
      // 5: Soft Lavender (pearlescent lavender-periwinkle stream spheres)
      { name: 'softLavender', hi: [250, 244, 255], mid: [182, 162, 252], sh: [92, 74, 206],  rim: [235, 228, 255], spec: 0.58 },
      // 6: Coral Crimson (signature brand red/coral 3D spheres)
      { name: 'coralCrimson', hi: [255, 206, 212], mid: [246, 62, 78],   sh: [128, 14, 32],  rim: [255, 156, 168], spec: 0.58 },
      // 7: Pearl White (glowing orbital & crest-rim micro-pearls)
      { name: 'pearlWhite',   hi: [255, 255, 255], mid: [228, 244, 255], sh: [148, 186, 248], rim: [255, 255, 255], spec: 0.75 }
    ];

    var SIZE = 64;
    var HALF = SIZE * 0.5;
    var R_SHARP = 20; // leaves 12px padding around sphere for lossless Gaussian DoF blur!

    // Normalized top-left studio key light L = (-0.46, -0.54, 0.704)
    var lx = -0.46, ly = -0.54, lz = 0.704;
    // Halfway vector H between L and View (0, 0, 1)
    var hx = -0.258, hy = -0.303, hz = 0.917;

    function renderSharpSphere(mat) {
      var c = document.createElement('canvas');
      c.width = SIZE;
      c.height = SIZE;
      var ctx = c.getContext('2d');
      var img = ctx.createImageData(SIZE, SIZE);
      var data = img.data;

      for (var py = 0; py < SIZE; py++) {
        var dy = py + 0.5 - HALF;
        for (var px = 0; px < SIZE; px++) {
          var dx = px + 0.5 - HALF;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > R_SHARP + 0.85) continue;

          // Smooth sub-pixel anti-aliased silhouette edge
          var edgeAlpha = Math.max(0, Math.min(1, (R_SHARP + 0.65 - dist) / 1.15));
          var nx = dx / R_SHARP;
          var ny = dy / R_SHARP;
          var nz2 = 1 - nx * nx - ny * ny;
          var nz = nz2 > 0 ? Math.sqrt(nz2) : 0;

          // Half-Lambert wrap diffuse for plush 3D clay-sphere volume
          var ndotl = nx * lx + ny * ly + nz * lz;
          var wrap = Math.max(0, Math.min(1, ndotl * 0.56 + 0.44));
          var smoothWrap = wrap * wrap * (3 - 2 * wrap);

          var r, g, b;
          if (smoothWrap < 0.52) {
            var tDark = smoothWrap / 0.52;
            r = mat.sh[0] + (mat.mid[0] - mat.sh[0]) * tDark;
            g = mat.sh[1] + (mat.mid[1] - mat.sh[1]) * tDark;
            b = mat.sh[2] + (mat.mid[2] - mat.sh[2]) * tDark;
          } else {
            var tLit = (smoothWrap - 0.52) / 0.48;
            r = mat.mid[0] + (mat.hi[0] - mat.mid[0]) * tLit * 0.78;
            g = mat.mid[1] + (mat.hi[1] - mat.mid[1]) * tLit * 0.78;
            b = mat.mid[2] + (mat.hi[2] - mat.mid[2]) * tLit * 0.78;
          }

          // Crisp-soft top-left 3D specular highlight
          var ndoth = Math.max(0, nx * hx + ny * hy + nz * hz);
          var spec = Math.pow(ndoth, 20) * mat.spec;
          r += (255 - r) * spec;
          g += (255 - g) * spec;
          b += (255 - b) * spec;

          // Subtle upper-rim Fresnel bounce so overlapping spheres separate cleanly
          var fresnel = Math.pow(1 - nz, 2.6) * Math.max(0, -ny * 0.6 + 0.4) * 0.34;
          r += (mat.rim[0] - r) * fresnel;
          g += (mat.rim[1] - g) * fresnel;
          b += (mat.rim[2] - b) * fresnel;

          // Bottom-right self-occlusion crescent for tactile 3D overlap contrast
          var ao = Math.max(0, (nx * 0.55 + ny * 0.65) * (1 - nz * 0.55));
          var aoMul = 1 - ao * 0.32;

          var idx = (py * SIZE + px) * 4;
          data[idx]     = Math.max(0, Math.min(255, Math.round(r * aoMul)));
          data[idx + 1] = Math.max(0, Math.min(255, Math.round(g * aoMul)));
          data[idx + 2] = Math.max(0, Math.min(255, Math.round(b * aoMul)));
          data[idx + 3] = Math.round(edgeAlpha * 255);
        }
      }
      ctx.putImageData(img, 0, 0);
      return c;
    }

    function makeBlurredVariant(sourceCanvas, blurPx) {
      var c = document.createElement('canvas');
      c.width = SIZE;
      c.height = SIZE;
      var ctx = c.getContext('2d');
      if ('filter' in ctx) {
        ctx.filter = 'blur(' + blurPx + 'px)';
        ctx.drawImage(sourceCanvas, 0, 0);
        ctx.filter = 'none';
      } else {
        ctx.globalAlpha = 0.85;
        ctx.drawImage(sourceCanvas, 0, 0);
      }
      return c;
    }

    var atlas = {
      unitRadius: R_SHARP,
      size: SIZE,
      tiers: [[], [], []] // 0: sharp, 1: midBlur (DoF), 2: deepBlur (Far/Near Bokeh)
    };

    for (var m = 0; m < MATERIALS.length; m++) {
      var sharp = renderSharpSphere(MATERIALS[m]);
      atlas.tiers[0].push(sharp);
      atlas.tiers[1].push(makeBlurredVariant(sharp, 2.3));
      atlas.tiers[2].push(makeBlurredVariant(sharp, 5.2));
    }

    SPHERE_ATLAS_CACHE = atlas;
    return atlas;
  }

  function createUnifiedStageEngine(backCanvas, frontCanvas) {
    var backCtx = backCanvas.getContext('2d');
    var frontCtx = frontCanvas.getContext('2d');
    if (!backCtx || !frontCtx) return null;

    var atlas = build3DSphereAtlas();
    var SPRITE_SCALE = atlas.size / (atlas.unitRadius * 2); // 64 / 40 = 1.6x draw quad per diameter

    var rafId = 0;
    var width = 0;
    var height = 0;
    var dpr = 1;
    var phase = 0.55;
    var focusAmt = 0;
    var submitAmt = 0;
    var lookX = 0;
    var lookY = 0;
    var matShift = 0;
    var glowPri = DEFAULT_GLOW_PRIMARY.slice();
    var glowSec = DEFAULT_GLOW_SECONDARY.slice();
    var pulses = [];
    var lastTime = 0;
    var destroyed = false;

    function hash01(seed) {
      var x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    }

    // Catmull-Rom spline helper
    function catmullRom(p0, p1, p2, p3, t) {
      var t2 = t * t;
      var t3 = t2 * t;
      return 0.5 * (
        (2 * p1) +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3
      );
    }

    function evalSpline(nodes, u) {
      var clamped = Math.max(nodes[0].u, Math.min(nodes[nodes.length - 1].u, u));
      var idx = 0;
      while (idx < nodes.length - 2 && clamped > nodes[idx + 1].u) idx++;
      var n1 = nodes[idx];
      var n2 = nodes[idx + 1];
      var n0 = nodes[Math.max(0, idx - 1)];
      var n3 = nodes[Math.min(nodes.length - 1, idx + 2)];
      var span = (n2.u - n1.u) || 0.001;
      var t = Math.max(0, Math.min(1, (clamped - n1.u) / span));
      return {
        y: catmullRom(n0.y, n1.y, n2.y, n3.y, t),
        rTube: catmullRom(n0.rTube, n1.rTube, n2.rTube, n3.rTube, t),
        twist: catmullRom(n0.twist, n1.twist, n2.twist, n3.twist, t),
        spread: catmullRom(n0.spread, n1.spread, n2.spread, n3.spread, t)
      };
    }

    // Hero 3D Tubular Wave Spine matching 1:1 reference crops:
    // Left: rolled blue-violet crest at u=-0.60, tapering gracefully into fine lavender stardust behind bear's waving arm
    // Right: braided violet-blue wave rising into a wide, graceful S-cascade well below topbar controls
    var HERO_SPINE = [
      { u: -1.00, y:  34, rTube: 26, twist: -0.35, spread: 1.95 },
      { u: -0.76, y: -12, rTube: 23, twist:  0.05, spread: 1.15 },
      { u: -0.58, y: -38, rTube: 22, twist:  0.42, spread: 0.94 },
      { u: -0.34, y: -10, rTube: 13, twist:  0.98, spread: 0.92 },
      { u: -0.08, y:  22, rTube:  6, twist:  1.45, spread: 0.80 },
      { u:  0.12, y:  38, rTube:  8, twist:  1.88, spread: 0.82 },
      { u:  0.34, y:  40, rTube: 15, twist:  2.35, spread: 0.92 },
      { u:  0.58, y:   8, rTube: 23, twist:  2.85, spread: 1.08 },
      { u:  0.82, y: -34, rTube: 34, twist:  3.15, spread: 1.68 },
      { u:  1.00, y: -54, rTube: 44, twist:  3.32, spread: 2.35 }
    ];

    // Layer 1: Far-Background Blurred Secondary Wave Arch (kept strictly on outer wings |u| > 0.42 so sky above Bear stays 100% pure!)
    var FAR_WAVE_PARTICLES = [];
    for (var fc = 0; fc < 46; fc++) {
      var fu = -0.92 + (fc / 45) * 1.84;
      if (Math.abs(fu) < 0.42) continue;
      for (var fr = 0; fr < 5; fr++) {
        var fv = -1 + (fr / 4) * 2;
        var fseed = fc * 29 + fr * 13 + 101;
        var fh1 = hash01(fseed);
        var fh2 = hash01(fseed + 41);
        FAR_WAVE_PARTICLES.push({
          u: fu + (fh1 - 0.5) * 0.03,
          v: fv + (fh2 - 0.5) * 0.25,
          radius: 1.6 + fh1 * 1.9,
          matIdx: fv < -0.2 ? 1 : (fv < 0.4 ? 2 : 4),
          alpha: 0.12 + fh2 * 0.18,
          phase: fh1 * Math.PI * 2
        });
      }
    }

    // Layer 2: Underside Receding Perspective Matrix Curtain (neat hanging curved ribs under left arch & right flank!)
    var CURTAIN_PARTICLES = [];
    for (var lc = 0; lc < 24; lc++) {
      var lu = -0.70 + (lc / 23) * 0.50;
      var ribDepth = Math.sin(((lu + 0.70) / 0.50) * Math.PI);
      var rowsInRib = 6;
      for (var lr = 1; lr <= rowsInRib; lr++) {
        var lseed = lc * 53 + lr * 19 + 307;
        var lh1 = hash01(lseed);
        var lh2 = hash01(lseed + 67);
        var tRib = lr / rowsInRib;
        var isRed = tRib > 0.34 && lh2 > 0.82;
        CURTAIN_PARTICLES.push({
          side: -1,
          u: lu + (lh1 - 0.5) * 0.003,
          drop: (9 + tRib * 42 * ribDepth) + (lh2 - 0.5) * 2.0,
          curveX: -tRib * tRib * 10,
          z: -24 - tRib * 28,
          radius: (2.35 - tRib * 1.05) * (0.88 + lh1 * 0.24),
          matIdx: isRed ? 6 : (tRib < 0.45 ? 2 : (tRib < 0.75 ? 3 : 4)),
          dof: tRib > 0.70 ? 1 : 0,
          alpha: (0.86 - tRib * 0.44) * (0.8 + 0.2 * ribDepth)
        });
      }
    }
    for (var rc = 0; rc < 26; rc++) {
      var ru = 0.34 + (rc / 25) * 0.60;
      var rEnv = Math.sin(((ru - 0.34) / 0.60) * Math.PI);
      for (var rr = 1; rr <= 6; rr++) {
        var rseed = rc * 61 + rr * 23 + 709;
        var rh1 = hash01(rseed);
        var rh2 = hash01(rseed + 89);
        var rt = rr / 6;
        var rRed = rt > 0.24 && rh2 > 0.78;
        CURTAIN_PARTICLES.push({
          side: 1,
          u: ru + (rh1 - 0.5) * 0.007,
          drop: (10 + rt * 46 * (0.55 + 0.55 * rEnv)) + (rh2 - 0.5) * 3.5,
          curveX: rt * 14,
          z: -18 - rt * 30,
          radius: (2.8 - rt * 1.0 + (rRed ? 0.55 : 0)) * (0.86 + rh1 * 0.28),
          matIdx: rRed ? 6 : (rt < 0.4 ? 2 : (rt < 0.75 ? 4 : 3)),
          dof: (ru > 0.80 || rt > 0.72) ? 1 : 0,
          alpha: 0.86 - rt * 0.45
        });
      }
    }

    // Layer 3: Hero Rolled 3D Tubular Sphere Crest (~1,540 jewel-fine overlapping 3D spheres!)
    var TUBE_PARTICLES = [];
    var TUBE_COLS = 134;
    var TUBE_ROWS = 13;
    for (var tc = 0; tc < TUBE_COLS; tc++) {
      var tu = -0.96 + (tc / (TUBE_COLS - 1)) * 1.92;
      if (Math.abs(tu) < 0.065) continue;

      for (var tr = 0; tr < TUBE_ROWS; tr++) {
        var phiNorm = (tr / (TUBE_ROWS - 1)) * 2 - 1;
        var tseed = tc * 41 + tr * 17 + 13;
        var th1 = hash01(tseed);
        var th2 = hash01(tseed + 59);
        var th3 = hash01(tseed + 137);

        var hexOffset = (tr % 2 === 1) ? (0.96 / TUBE_COLS) : 0;
        var tipLoose = Math.pow(Math.max(0, (Math.abs(tu) - 0.68) / 0.30), 1.45);

        var uFinal = tu + hexOffset + (th1 - 0.5) * (0.004 + tipLoose * 0.026);
        var phiFinal = phiNorm + (th2 - 0.5) * (0.055 + tipLoose * 0.30);

        // Jewel-like sphere sizing: ~2.4..3.9px at main rolled crests, tapering gracefully to fine 1.0..1.7px stardust near Bear!
        var centerTaper = Math.pow(Math.min(1, Math.max(0.28, (Math.abs(uFinal) - 0.05) / 0.40)), 1.25);
        var crestSwelling = (uFinal > -0.74 && uFinal < -0.40) ? 1.18
          : (uFinal > 0.42 && uFinal < 0.76) ? 1.18
          : 0.94;
        var baseR = (2.25 + th3 * 1.25) * centerTaper * crestSwelling;

        var tubeCrimson = ((uFinal > 0.42 && phiFinal > 0.58 && th3 > 0.82) || (uFinal < -0.66 && phiFinal > 0.48 && th3 > 0.86));

        TUBE_PARTICLES.push({
          u: uFinal,
          phi: phiFinal,
          baseR: baseR,
          crimson: tubeCrimson,
          seed: th1
        });
      }
    }

    // Glowing White-Lavender Pearl Strand hugging under the Right Braided Rope
    var ROPE_PEARLS = [];
    for (var rp = 0; rp < 48; rp++) {
      var rpu = 0.08 + (rp / 47) * 0.40;
      ROPE_PEARLS.push({
        u: rpu,
        radius: 1.15 + Math.sin((rp / 47) * Math.PI) * 1.15
      });
    }

    // Shimmering Micro-Pearl Glints sprinkled in front of the inward slopes
    var SURFACE_GLINTS = [];
    for (var sg = 0; sg < 92; sg++) {
      var gseed = sg * 37 + 911;
      var gh1 = hash01(gseed);
      var gh2 = hash01(gseed + 31);
      var gSide = sg % 2 === 0 ? -1 : 1;
      var gu = gSide < 0 ? (-0.64 + gh1 * 0.52) : (0.12 + gh1 * 0.54);
      SURFACE_GLINTS.push({
        u: gu,
        phi: (gh2 - 0.5) * 1.4,
        radius: 0.9 + hash01(gseed + 73) * 0.95,
        matIdx: sg % 4 === 0 ? 0 : 7,
        phase: gh1 * Math.PI * 2
      });
    }

    // Layer 4A: Delicate Fiber-Optic 3D Pearl-Necklace Orbits
    var ORBIT_CURVES = [
      { rxRatio: 0.44, ry: 54, tilt: -0.19, yOff: -2, count: 148, speed:  0.16, alpha: 0.90, coralEvery: 47 },
      { rxRatio: 0.36, ry: 42, tilt:  0.16, yOff:  5, count: 124, speed: -0.13, alpha: 0.80, coralEvery: 53 },
      { rxRatio: 0.51, ry: 66, tilt: -0.09, yOff: -8, count: 132, speed:  0.10, alpha: 0.52, coralEvery: 59 }
    ];

    // Layer 4B: Optical Depth-of-Field Floating 3D Bokeh Spheres
    var BOKEH_SPHERES = [];
    for (var b = 0; b < 80; b++) {
      var bseed = b * 47 + 503;
      var bh1 = hash01(bseed);
      var bh2 = hash01(bseed + 29);
      var bh3 = hash01(bseed + 83);
      var bh4 = hash01(bseed + 151);

      var bSide = b % 2 === 0 ? -1 : 1;
      var bDist = bSide < 0 ? (0.42 + bh1 * 0.56) : (0.38 + bh1 * 0.60);
      var bu = bSide * bDist;
      var isLargeForeground = bh4 > 0.75 && bDist > 0.58;
      var isMidSoft = !isLargeForeground && bh4 > 0.38;
      var isCoral = (bSide < 0 && bh2 > 0.35 && bh3 > 0.68) || (bSide > 0 && bh3 > 0.66);

      var bMat = isCoral ? 6
        : bh2 < 0.22 ? 0
        : bh2 < 0.52 ? 1
        : bh2 < 0.74 ? 2
        : bh2 < 0.90 ? 4 : 5;

      BOKEH_SPHERES.push({
        u: bu,
        offY: (bh2 - 0.36) * (isLargeForeground ? 105 : 80),
        offX: (bh3 - 0.5) * 32,
        radius: isLargeForeground ? (4.6 + bh4 * 3.6) : (1.8 + bh4 * 2.5),
        dof: isLargeForeground ? 2 : (isMidSoft ? 1 : 0),
        front: isLargeForeground && bDist > 0.60,
        z: isLargeForeground ? 65 : (isMidSoft ? -35 : 28),
        matIdx: bMat,
        alpha: isLargeForeground ? (0.42 + bh1 * 0.26) : (0.72 + bh1 * 0.24),
        speed: 0.30 + bh1 * 0.42,
        phase: bh3 * Math.PI * 2
      });
    }

    // Offscreen low-res buffer for silky-soft Gaussian Volumetric Veil (zero sharp polygon edges!)
    var veilCanvas = document.createElement('canvas');
    veilCanvas.width = 320;
    veilCanvas.height = 120;
    var veilCtx = veilCanvas.getContext('2d');

    // Pre-allocated Z-buffer render pool (zero per-frame GC allocations!)
    var MAX_POOL = 3000;
    var backPool = new Array(MAX_POOL);
    var activeBack = [];
    for (var pi = 0; pi < MAX_POOL; pi++) {
      backPool[pi] = { x: 0, y: 0, z: 0, r: 1, alpha: 1, tier: 0, mat: 0 };
    }
    var poolCursor = 0;

    function pushSphere(x, y, z, r, alpha, tier, matIdx) {
      if (poolCursor >= MAX_POOL || alpha <= 0.02 || r <= 0.35) return;
      var item = backPool[poolCursor++];
      item.x = x;
      item.y = y;
      item.z = z;
      item.r = r;
      item.alpha = alpha > 1 ? 1 : alpha;
      item.tier = tier;
      item.mat = matIdx;
      activeBack.push(item);
    }

    function sortByZ(a, b) {
      return a.z - b.z;
    }

    function rgba(rgb, a) {
      return 'rgba(' + Math.round(rgb[0]) + ',' + Math.round(rgb[1]) + ',' + Math.round(rgb[2]) + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
    }

    function pickTubeMaterial(u, phiNorm, isCrimson) {
      if (isCrimson) return 6;
      // Continuous color flow matching 1:1 reference crops:
      // Left crest: top ridge (-1..-0.35) = IceCyan/Cerulean, middle = RoyalCobalt, inner/right slope = IrisIndigo -> VividViolet -> SoftLavender
      // Right wave: braided base (0.08..0.38) = SoftLavender -> VividViolet, rising ridge (0.40..0.75) = Cerulean/RoyalCobalt front + Violet upper-back
      var val;
      if (u < 0) {
        var inwardPurple = Math.max(0, (u + 0.56) / 0.48); // 0 at left crest -> 1 near bear
        val = (phiNorm + 1) * 1.75 + inwardPurple * 2.1 + matShift;
      } else {
        var ropeBase = Math.max(0, 1 - (u - 0.10) / 0.34); // 1 near bear waist -> 0 at right ridge
        val = (1 - (phiNorm + 1) * 0.5) * 3.1 + ropeBase * 2.2 + 0.45 + matShift;
      }
      var idx = Math.round(Math.max(0, Math.min(5, val)));
      return idx;
    }

    function resize() {
      if (!backCanvas.isConnected) return;
      var rect = backCanvas.getBoundingClientRect();
      width = Math.max(320, rect.width || 1140);
      height = Math.max(220, rect.height || 376);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      [backCanvas, frontCanvas].forEach(function (c) {
        c.width = Math.round(width * dpr);
        c.height = Math.round(height * dpr);
      });
      backCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      frontCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function updateBearRigParallax() {
      var headGroup = document.getElementById('sb-bear-head-group');
      var ears = document.getElementById('sb-bear-ears');
      var pupils = document.getElementById('sb-bear-pupils');
      var glasses = document.getElementById('sb-bear-glasses');
      var face = document.getElementById('sb-bear-face');
      var restArm = document.getElementById('sb-bear-rest-arm');
      if (!headGroup || !pupils || !glasses) return;

      var headTx = lookX * 4.4;
      var headTy = lookY * 3.0;
      var headRot = lookX * 3.2;

      headGroup.setAttribute('transform', 'translate(' + headTx.toFixed(2) + ' ' + headTy.toFixed(2) + ') rotate(' + headRot.toFixed(2) + ' 124 112)');
      if (ears) {
        ears.setAttribute('transform', 'translate(' + (-lookX * 1.9).toFixed(2) + ' ' + (-lookY * 1.1).toFixed(2) + ')');
      }
      if (face) {
        face.setAttribute('transform', 'translate(' + (lookX * 1.6).toFixed(2) + ' ' + (lookY * 1.4).toFixed(2) + ')');
      }
      pupils.setAttribute('transform', 'translate(' + (lookX * 4.7).toFixed(2) + ' ' + (lookY * 4.1).toFixed(2) + ')');
      glasses.setAttribute('transform', 'translate(' + (lookX * 2.9).toFixed(2) + ' ' + (lookY * 2.1).toFixed(2) + ')');
      if (restArm) {
        restArm.setAttribute('transform', 'translate(' + (lookX * 1.2).toFixed(2) + ' ' + (lookY * 0.8).toFixed(2) + ')');
      }
    }

    function evaluatePulseBoost(absU) {
      var boost = 0;
      for (var i = 0; i < pulses.length; i++) {
        var dist = Math.abs(absU - pulses[i].pos);
        if (dist < 0.22) boost += (1 - dist / 0.22) * pulses[i].alpha;
      }
      return Math.min(1.2, boost);
    }

    function drawSprite(ctx, tierIdx, matIdx, x, y, radius, alpha) {
      var sprite = atlas.tiers[tierIdx][matIdx];
      if (!sprite) return;
      var drawSize = radius * 2 * SPRITE_SCALE;
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, x - drawSize * 0.5, y - drawSize * 0.5, drawSize, drawSize);
    }

    function drawAmbientNebulaAndSilk(ctx, cx, cy, spanX, scaleY, isDark, pull) {
      // Soft atmospheric cloud glows behind center bear, left crest, and right rising cascade
      var centerR = 152 * scaleY * (1 + focusAmt * 0.08);
      var cHalo = ctx.createRadialGradient(cx + lookX * 8, cy - 4 * scaleY + lookY * 5, 10, cx, cy - 4 * scaleY, centerR);
      cHalo.addColorStop(0, rgba(glowPri, isDark ? 0.34 : 0.20));
      cHalo.addColorStop(0.52, rgba(glowSec, isDark ? 0.19 : 0.12));
      cHalo.addColorStop(1, rgba(glowPri, 0));
      ctx.fillStyle = cHalo;
      ctx.beginPath();
      ctx.arc(cx, cy - 4 * scaleY, centerR, 0, Math.PI * 2);
      ctx.fill();

      var lx = cx - spanX * 0.56 * pull;
      var ly = cy - 22 * scaleY;
      var lR = 148 * scaleY;
      var lHalo = ctx.createRadialGradient(lx, ly, 8, lx, ly, lR);
      lHalo.addColorStop(0, rgba(glowPri, isDark ? 0.26 : 0.16));
      lHalo.addColorStop(0.56, rgba(glowSec, isDark ? 0.12 : 0.08));
      lHalo.addColorStop(1, rgba(glowPri, 0));
      ctx.fillStyle = lHalo;
      ctx.beginPath();
      ctx.arc(lx, ly, lR, 0, Math.PI * 2);
      ctx.fill();

      var rx = cx + spanX * 0.62 * pull;
      var ry = cy - 12 * scaleY;
      var rR = 162 * scaleY;
      var rHalo = ctx.createRadialGradient(rx, ry, 10, rx, ry, rR);
      rHalo.addColorStop(0, rgba(glowSec, isDark ? 0.28 : 0.18));
      rHalo.addColorStop(0.56, rgba(glowPri, isDark ? 0.14 : 0.09));
      rHalo.addColorStop(1, rgba(glowSec, 0));
      ctx.fillStyle = rHalo;
      ctx.beginPath();
      ctx.arc(rx, ry, rR, 0, Math.PI * 2);
      ctx.fill();

      // Soft Gaussian Volumetric Silk Veil (rendered on low-res veilCanvas with blur so ZERO sharp polygon edge!)
      if (veilCtx) {
        var vw = veilCanvas.width;
        var vh = veilCanvas.height;
        var sxScale = vw / width;
        var syScale = vh / height;
        veilCtx.clearRect(0, 0, vw, vh);
        veilCtx.save();
        if ('filter' in veilCtx) veilCtx.filter = 'blur(7px)';

        var steps = 44;
        var topPts = [];
        var botPts = [];
        for (var s = 0; s <= steps; s++) {
          var u = -0.96 + (s / steps) * 1.92;
          var sp = evalSpline(HERO_SPINE, u);
          var waveY = Math.sin(u * 4.2 - phase * 1.05) * 5.5 * scaleY;
          var sx = (cx + u * spanX * pull) * sxScale;
          var sy = (cy + sp.y * scaleY * pull + waveY) * syScale;
          var hw = (sp.rTube * 1.55 * scaleY * pull) * syScale;
          topPts.push([sx, sy - hw]);
          botPts.push([sx, sy + hw * 1.45]);
        }

        var veilGrad = veilCtx.createLinearGradient((cx - spanX) * sxScale, 0, (cx + spanX) * sxScale, 0);
        var va = isDark ? 0.34 : 0.25;
        veilGrad.addColorStop(0.00, rgba([24, 182, 255], 0));
        veilGrad.addColorStop(0.20, rgba([24, 152, 255], va));
        veilGrad.addColorStop(0.38, rgba(glowSec, va));
        veilGrad.addColorStop(0.50, rgba([185, 168, 255], va * 0.6));
        veilGrad.addColorStop(0.66, rgba(glowSec, va * 1.12));
        veilGrad.addColorStop(0.84, rgba(glowPri, va));
        veilGrad.addColorStop(1.00, rgba([24, 182, 255], 0));

        veilCtx.beginPath();
        veilCtx.moveTo(topPts[0][0], topPts[0][1]);
        for (var i = 1; i < topPts.length; i++) veilCtx.lineTo(topPts[i][0], topPts[i][1]);
        for (var j = botPts.length - 1; j >= 0; j--) veilCtx.lineTo(botPts[j][0], botPts[j][1]);
        veilCtx.closePath();
        veilCtx.fillStyle = veilGrad;
        veilCtx.fill();
        veilCtx.restore();

        ctx.drawImage(veilCanvas, 0, 0, width, height);
      }

      // Whisper-soft orbital glow sheen behind the beaded 3D pearl necklaces
      for (var r = 0; r < ORBIT_CURVES.length; r++) {
        var oc = ORBIT_CURVES[r];
        var orx = Math.min(spanX * oc.rxRatio, 305) * pull;
        var ory = oc.ry * scaleY * pull;
        ctx.save();
        ctx.translate(cx + lookX * 5, cy + oc.yOff * scaleY + lookY * 4);
        ctx.rotate(oc.tilt + lookX * 0.02);
        ctx.beginPath();
        ctx.ellipse(0, 0, orx, ory, 0, 0, Math.PI * 2);
        ctx.strokeStyle = isDark ? 'rgba(186, 224, 255, 0.11)' : 'rgba(255, 255, 255, 0.36)';
        ctx.lineWidth = 2.2 * scaleY;
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawSeamlessPedestalCloud(frontContext, cx, heightVal, scaleY, isDark) {
      var mistY = heightVal - 30 * scaleY;
      var mistRx = 148 * scaleY;
      var mistRy = 34 * scaleY;

      frontContext.save();
      frontContext.globalAlpha = 1;
      frontContext.translate(cx, mistY);
      frontContext.scale(mistRx / mistRy, 1);
      var cloud = frontContext.createRadialGradient(0, 4, 2, 0, 4, mistRy);
      if (isDark) {
        cloud.addColorStop(0, 'rgba(19, 23, 36, 0.92)');
        cloud.addColorStop(0.52, 'rgba(24, 29, 46, 0.56)');
        cloud.addColorStop(1, 'rgba(19, 23, 36, 0)');
      } else {
        cloud.addColorStop(0, 'rgba(248, 251, 255, 0.94)');
        cloud.addColorStop(0.54, 'rgba(242, 247, 255, 0.58)');
        cloud.addColorStop(1, 'rgba(248, 251, 255, 0)');
      }
      frontContext.fillStyle = cloud;
      frontContext.beginPath();
      frontContext.arc(0, 4, mistRy, 0, Math.PI * 2);
      frontContext.fill();
      frontContext.restore();
    }

    function drawFrame() {
      if (!width || !height) resize();
      backCtx.clearRect(0, 0, width, height);
      frontCtx.clearRect(0, 0, width, height);

      var isDark = document.body.hasAttribute('data-ds-dark-theme');
      var scaleY = height / 376;
      var cx = width * 0.5;
      var cy = height * 0.59;
      var spanX = Math.min(width * 0.485, 680);
      var pull = 1 - focusAmt * 0.07 - submitAmt * 0.46;

      // Base Nebula + Silk Sheen
      drawAmbientNebulaAndSilk(backCtx, cx, cy, spanX, scaleY, isDark, pull);

      // Reset Z-buffer pool
      poolCursor = 0;
      activeBack.length = 0;

      // ---- LAYER 1: Far-Background Blurred Secondary Wave Arch (Z = -85 .. -60) ----
      for (var f = 0; f < FAR_WAVE_PARTICLES.length; f++) {
        var fp = FAR_WAVE_PARTICLES[f];
        // Secondary arch rises gracefully behind & above both main wings (matching ref-zoom-right upper dome!)
        var farArchY = fp.u < 0
          ? (-54 * Math.sin(((fp.u + 0.95) / 0.80) * Math.PI) - 10)
          : (-76 * Math.sin(((fp.u - 0.15) / 0.82) * Math.PI) - 8);
        var fx = cx + fp.u * spanX * 0.96 * pull - lookX * 4;
        var fy = cy + (farArchY + fp.v * 26) * scaleY * pull + Math.sin(phase * 0.5 + fp.phase) * 4 * scaleY - lookY * 3;
        var fEdge = Math.min(1, (0.98 - Math.abs(fp.u)) * 4.5);
        pushSphere(fx, fy, -75 + fp.v * 8, fp.radius * scaleY, fp.alpha * fEdge * (isDark ? 1.05 : 0.88), 2, fp.matIdx);
      }

      // ---- LAYER 2: Underside Receding Perspective Matrix Curtain (Z = -52 .. -18) ----
      for (var c = 0; c < CURTAIN_PARTICLES.length; c++) {
        var cp = CURTAIN_PARTICLES[c];
        var csp = evalSpline(HERO_SPINE, cp.u);
        var cWave = Math.sin(cp.u * 4.2 - phase * 1.05) * 5.5 * scaleY;
        var cxPos = cx + cp.u * spanX * pull + cp.curveX * scaleY + lookX * 5;
        var cyPos = cy + (csp.y + cp.drop) * scaleY * pull + cWave + lookY * 4;
        pushSphere(cxPos, cyPos, cp.z, cp.radius * scaleY, cp.alpha * (isDark ? 0.96 : 0.90), cp.dof, cp.matIdx);
      }

      // ---- LAYER 3: Hero Rolled 3D Tubular Sphere Crest (Z = -26 .. +38, overlapping 3D spheres!) ----
      for (var t = 0; t < TUBE_PARTICLES.length; t++) {
        var tp = TUBE_PARTICLES[t];
        var uAnim = isReducedMotion() ? tp.u : (tp.u + Math.sin(phase * 0.55 + tp.seed * 6.28) * 0.004);
        var sp = evalSpline(HERO_SPINE, uAnim);
        var pulse = evaluatePulseBoost(Math.abs(uAnim));
        var liveY = Math.sin(uAnim * 4.2 - phase * 1.05) * 5.5 * scaleY - pulse * 9 * scaleY;

        var spineX = cx + uAnim * spanX * pull + lookX * 7 * (1 - Math.abs(uAnim) * 0.45);
        var spineY = cy + sp.y * scaleY * pull + liveY + lookY * 5;

        // Cylindrical 3D surface angle: wraps spheres over a rounded 3D wave ridge facing viewer!
        var cylAngle = tp.phi * 1.32 + Math.sin(uAnim * 2.4 + phase * 0.6) * 0.16;
        var rTube = sp.rTube * sp.spread * scaleY * pull;

        // On right wing (u > 0.35), fan rows diagonally as spread increases toward upper-right!
        var diagShearX = uAnim > 0.25 ? (-tp.phi * 14 * sp.spread * scaleY) : (-tp.phi * 7 * scaleY);
        var localY = Math.sin(cylAngle) * rTube;
        var localZ = Math.cos(cylAngle) * (sp.rTube * scaleY); // front crest has highest +Z!

        var px = spineX + diagShearX;
        var py = spineY + localY;

        var edgeFade = Math.min(1, (1.01 - Math.abs(uAnim)) * 5.5);
        var centerClear = Math.min(1, (Math.abs(uAnim) - 0.055) * 6.0);
        if (edgeFade <= 0.02 || centerClear <= 0.02) continue;

        // Perspective size scaling + optical Depth-of-Field at far wing tips & back cylinder side
        var zFactor = 0.84 + 0.30 * ((localZ / (34 * scaleY + 1)) * 0.5 + 0.5);
        var rad = tp.baseR * scaleY * zFactor * (1 + pulse * 0.22);

        var absU = Math.abs(uAnim);
        var dofTier = absU > 0.87 ? 2 : (absU > 0.76 || localZ < -12 * scaleY ? 1 : 0);
        var matIdx = pickTubeMaterial(uAnim, tp.phi, tp.crimson);
        var pAlpha = edgeFade * centerClear * (0.82 + 0.18 * zFactor);

        pushSphere(px, py, localZ, rad, pAlpha, dofTier, matIdx);
      }

      // Glowing Pearl Strand hugging under the Right Braided Violet Rope (ref-zoom-right.jpg signature detail!)
      for (var rp = 0; rp < ROPE_PEARLS.length; rp++) {
        var rpp = ROPE_PEARLS[rp];
        var rsp = evalSpline(HERO_SPINE, rpp.u);
        var rWave = Math.sin(rpp.u * 4.2 - phase * 1.05) * 5.5 * scaleY;
        var rpx = cx + rpp.u * spanX * pull + lookX * 6;
        var rpy = cy + (rsp.y + rsp.rTube * 0.92 + 3.5) * scaleY * pull + rWave + lookY * 5;
        pushSphere(rpx, rpy, 34, rpp.radius * scaleY, 0.95, 0, 7);
      }

      // Shimmering Micro-Pearl Glints in front of inward wave slopes
      for (var sg = 0; sg < SURFACE_GLINTS.length; sg++) {
        var gl = SURFACE_GLINTS[sg];
        var gsp = evalSpline(HERO_SPINE, gl.u);
        var gWave = Math.sin(gl.u * 4.2 - phase * 1.05) * 5.5 * scaleY;
        var gx = cx + gl.u * spanX * pull + lookX * 7;
        var gy = cy + (gsp.y + gl.phi * gsp.rTube * 0.75) * scaleY * pull + gWave + lookY * 5;
        var twinkle = isReducedMotion() ? 0.88 : (0.62 + 0.38 * Math.sin(phase * 1.8 + gl.phase));
        pushSphere(gx, gy, 39, gl.radius * scaleY, twinkle, 0, gl.matIdx);
      }

      // ---- LAYER 4A: Beaded 3D Pearl-Necklace Starlight Orbits ----
      for (var ocIdx = 0; ocIdx < ORBIT_CURVES.length; ocIdx++) {
        var oc = ORBIT_CURVES[ocIdx];
        var orx = Math.min(spanX * oc.rxRatio, 305) * pull;
        var ory = oc.ry * scaleY * pull;
        var ox = cx + lookX * 5;
        var oy = cy + oc.yOff * scaleY + lookY * 4;
        var rot = oc.tilt + lookX * 0.02;
        var cosR = Math.cos(rot);
        var sinR = Math.sin(rot);

        for (var ob = 0; ob < oc.count; ob++) {
          var ang = (ob / oc.count) * Math.PI * 2 + phase * oc.speed;
          var ex = Math.cos(ang) * orx;
          var ey = Math.sin(ang) * ory;
          var bpx = ox + ex * cosR - ey * sinR;
          var bpy = oy + ex * sinR + ey * cosR;
          var bz = Math.sin(ang) * 42;

          // Fade top-center so sky above Bear's ears stays serene & clean, shining brightly on the left/right side wings!
          var wingWeight = Math.pow(Math.abs(Math.cos(ang)), 1.35);
          if (wingWeight < 0.08 && bz < 0) continue;

          var beadR = (0.78 + wingWeight * 0.85 + (ob % 11 === 0 ? 0.35 : 0)) * scaleY;
          var beadAlpha = oc.alpha * (0.20 + 0.80 * wingWeight);
          var beadMat = (ob % oc.coralEvery === 0) ? 6 : (ob % 3 === 0 ? 0 : (ob % 6 === 0 ? 5 : 7));

          if (bz > 12 && Math.abs(bpx - cx) > 108 * scaleY && ocIdx === 0) {
            drawSprite(frontCtx, 0, beadMat, bpx, bpy, beadR, Math.min(0.92, beadAlpha));
          } else if (bz <= 12 || Math.abs(bpx - cx) > 96 * scaleY) {
            pushSphere(bpx, bpy, bz, beadR, beadAlpha, 0, beadMat);
          }
        }
      }

      // ---- LAYER 4B: Optical Depth-of-Field Floating 3D Bokeh Spheres ----
      for (var bkIdx = 0; bkIdx < BOKEH_SPHERES.length; bkIdx++) {
        var bk = BOKEH_SPHERES[bkIdx];
        var bsp = evalSpline(HERO_SPINE, bk.u);
        var bBobY = isReducedMotion() ? 0 : Math.sin(phase * bk.speed + bk.phase) * 6.5 * scaleY;
        var bBobX = isReducedMotion() ? 0 : Math.cos(phase * bk.speed * 0.8 + bk.phase) * 4 * scaleY;
        var bkx = cx + bk.u * spanX * pull + bk.offX * scaleY + bBobX + lookX * (bk.front ? 11 : 5);
        var bky = cy + (bsp.y + bk.offY) * scaleY * pull + bBobY + lookY * (bk.front ? 7 : 4);
        var bEdge = Math.min(1, (1.03 - Math.abs(bk.u)) * 4.2);
        if (bEdge <= 0.03) continue;

        if (bk.front) {
          drawSprite(frontCtx, bk.dof, bk.matIdx, bkx, bky, bk.radius * scaleY, bk.alpha * bEdge);
        } else {
          pushSphere(bkx, bky, bk.z, bk.radius * scaleY, bk.alpha * bEdge, bk.dof, bk.matIdx);
        }
      }

      // ---- STRICT PAINTER'S ALGORITHM Z-SORT (Back-to-Front) ----
      activeBack.sort(sortByZ);

      for (var d = 0; d < activeBack.length; d++) {
        var s = activeBack[d];
        drawSprite(backCtx, s.tier, s.mat, s.x, s.y, s.r, s.alpha);
      }
      backCtx.globalAlpha = 1;
      frontCtx.globalAlpha = 1;

      // Soft Cloud-Mist Cushion at Bear's Waist
      drawSeamlessPedestalCloud(frontCtx, cx, height, scaleY, isDark);
    }

    function tick(now) {
      if (destroyed || !backCanvas.isConnected) {
        rafId = 0;
        return;
      }
      if (document.hidden || isReducedMotion()) {
        rafId = 0;
        lookX = 0;
        lookY = 0;
        updateBearRigParallax();
        drawFrame();
        return;
      }

      var dt = lastTime ? Math.min(48, now - lastTime) : 16;
      lastTime = now;

      var targetLookX = state.pointerX;
      var targetLookY = state.pointerY;
      if (state.focused) {
        targetLookX = state.typingCaretX * 0.55;
        targetLookY = 0.72;
      } else if (state.hoveredTab === 'build-app') {
        targetLookX = -0.58;
        targetLookY = 0.75;
      } else if (state.hoveredTab === 'build-partner') {
        targetLookX = 0;
        targetLookY = 0.78;
      } else if (state.hoveredTab === 'organize-docs') {
        targetLookX = 0.58;
        targetLookY = 0.75;
      }

      var damp = Math.min(1, dt * 0.011);
      lookX += (targetLookX - lookX) * damp;
      lookY += (targetLookY - lookY) * damp;
      updateBearRigParallax();

      var activeTabObj = tabById(state.hoveredTab || state.activeTab);
      var targetShift = activeTabObj ? activeTabObj.materialShift : 0;
      var targetPri = activeTabObj ? activeTabObj.glowPrimary : DEFAULT_GLOW_PRIMARY;
      var targetSec = activeTabObj ? activeTabObj.glowSecondary : DEFAULT_GLOW_SECONDARY;
      var hueRate = Math.min(1, dt * 0.008);
      matShift += (targetShift - matShift) * hueRate;
      for (var k = 0; k < 3; k++) {
        glowPri[k] += (targetPri[k] - glowPri[k]) * hueRate;
        glowSec[k] += (targetSec[k] - glowSec[k]) * hueRate;
      }

      focusAmt += ((state.focused ? 1 : 0) - focusAmt) * Math.min(1, dt * 0.012);
      submitAmt += ((state.submitting ? 1 : 0) - submitAmt) * Math.min(1, dt * 0.018);
      phase += dt * (state.submitting ? 0.0026 : 0.00072);

      for (var p = pulses.length - 1; p >= 0; p--) {
        pulses[p].pos += dt * 0.00095;
        pulses[p].alpha -= dt * 0.00088;
        if (pulses[p].alpha <= 0 || pulses[p].pos > 1.15) pulses.splice(p, 1);
      }

      drawFrame();
      rafId = window.requestAnimationFrame(tick);
    }

    function start() {
      resize();
      if (isReducedMotion() || document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        var activeObj = tabById(state.activeTab);
        matShift = activeObj ? activeObj.materialShift : 0;
        lookX = 0;
        lookY = 0;
        updateBearRigParallax();
        drawFrame();
        return;
      }
      if (!rafId) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    }

    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function () {
      resize();
      if (!rafId) drawFrame();
    }) : null;
    if (ro) ro.observe(backCanvas);

    start();

    return {
      refresh: start,
      pulseRipple: function () {
        if (isReducedMotion()) return;
        pulses.push({ pos: 0.08, alpha: 0.95 });
        start();
      },
      destroy: function () {
        destroyed = true;
        if (rafId) window.cancelAnimationFrame(rafId);
        if (ro) ro.disconnect();
      }
    };
  }

  /* ==========================================================================
   * Part 2: Entry Context Governance, Pre-Send Validation & Stateful Session
   *         Orchestrator (5-Route Triage, Live Progress, Clarification,
   *         Human-in-the-Loop Confirmation Gates & Cross-Module Persistence)
   * ========================================================================== */

  var activePopover = null;
  var activeTrigger = null;
  var runStepTimer = 0;
  var activeChatView = 'conversation'; // conversation | trajectory | changes
  var memorySessions = {};
  var memoryActiveId = '';

  function isKnownStarterPrompt(text) {
    if (!text) return false;
    if (text === state.lastStarterFilled) return true;
    for (var i = 0; i < CAPABILITY_TABS.length; i++) {
      var baseT = CAPABILITY_TABS[i];
      if (baseT.starter === text) return true;
      if (Array.isArray(baseT.starters) && baseT.starters.some(function (s) { return s.prompt === text; })) return true;
      var effT = tabById(baseT.id);
      if (effT && effT.starter === text) return true;
      if (effT && Array.isArray(effT.starters) && effT.starters.some(function (s) { return s.prompt === text; })) return true;
    }
    var rKeys = Object.keys(ROLE_CONTENT_PACKS);
    for (var r = 0; r < rKeys.length; r++) {
      var rTabs = ROLE_CONTENT_PACKS[rKeys[r]].tabs || {};
      var tKeys = Object.keys(rTabs);
      for (var k = 0; k < tKeys.length; k++) {
        var ov = rTabs[tKeys[k]];
        if (ov.starter === text) return true;
        if (Array.isArray(ov.starters) && ov.starters.some(function (s) { return s.prompt === text; })) return true;
      }
    }
    for (var j = 0; j < SPECIALIST_COLLEAGUES.length; j++) {
      if (SPECIALIST_COLLEAGUES[j].prompt === text) return true;
    }
    return false;
  }

  function nowTimeLabel() {
    var d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
  }

  function shortTimeLabel() {
    var d = new Date();
    return '刚刚 ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function makeUid(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  }

  function renderAddMaterialMenuHtml() {
    var refCat = getReferenceCatalog();
    return (
      '<div class="menu-heading">上传或选择资料</div>' +
      '<button type="button" role="menuitem" class="menu-item" data-sb-action="upload-local">' + I('paperclip-outline', 15) + '<span>上传本地文件…</span></button>' +
      getSampleFilesForRole().map(function (file) {
        return (
          '<button type="button" role="menuitem" class="menu-item" data-sb-action="pick-sample-file" data-file="' + E(file.name) + '">' +
            I('deliver-doc', 15) +
            '<span>' + E(file.name) + '</span>' +
            '<span class="shortcut">' + E(file.detail || '资料') + '</span>' +
          '</button>'
        );
      }).join('') +
      (refCat.selectable.length
        ? '<div class="menu-separator"></div>' +
          '<div class="menu-heading">关联个人偏好与岗位制度</div>' +
          refCat.selectable.map(function (item) {
            var active = state.references.some(function (r) { return r.id === item.id; });
            return (
              '<button type="button" role="menuitem" class="menu-item" data-sb-action="toggle-ref" data-ref-id="' + item.id + '">' +
                I(item.kind === '长期记忆' ? 'personalization-outline' : 'browse-outline', 15) +
                '<span>' + E(item.label) + '</span>' +
                '<span class="shortcut">' + (active ? '已关联 ✓' : E(item.kind)) + '</span>' +
              '</button>'
            );
          }).join('')
        : '') +
      (refCat.locked.length
        ? '<div class="menu-separator"></div>' +
          '<div class="menu-heading">暂不可引用的记忆（暂停或待核对）</div>' +
          refCat.locked.map(function (lk) {
            return '<div class="sb-menu-locked" data-locked-ref-id="' + E(lk.id || '') + '"><span>' + E(lk.label) + '</span><span>' + E(lk.reason) + '</span></div>';
          }).join('') +
          '<div class="sb-menu-gov-foot"><span>在企业记忆中恢复或确认后可引用</span><a href="knowledge.html?tab=memory">前往企业记忆 →</a></div>'
        : '')
    );
  }

  function renderCiteKnowledgeMenuHtml() {
    var cat = getReferenceCatalog();
    return (
      '<div class="menu-heading">已启用偏好与岗位资料</div>' +
      cat.selectable.map(function (item) {
        var active = state.references.some(function (r) { return r.id === item.id; });
        return (
          '<button type="button" role="menuitem" class="menu-item" data-sb-action="toggle-ref" data-ref-id="' + item.id + '">' +
            I(item.kind === '长期记忆' ? 'personalization-outline' : 'browse-outline', 15) +
            '<span>' + E(item.label) + '</span>' +
            '<span class="shortcut">' + (active ? '已选 ✓' : E(item.kind)) + '</span>' +
          '</button>'
        );
      }).join('') +
      (cat.locked.length
        ? '<div class="menu-separator"></div>' +
          '<div class="menu-heading">暂不可引用的记忆（暂停或待核对）</div>' +
          cat.locked.map(function (lk) {
            return '<div class="sb-menu-locked" data-locked-ref-id="' + E(lk.id || '') + '"><span>' + E(lk.label) + '</span><span>' + E(lk.reason) + '</span></div>';
          }).join('') +
          '<div class="sb-menu-gov-foot"><span>在企业记忆中恢复或确认后可引用</span><a href="knowledge.html?tab=memory">前往企业记忆 →</a></div>'
        : '')
    );
  }

  function closePopover(restoreFocus) {
    if (activePopover) activePopover.remove();
    activePopover = null;
    if (activeTrigger) {
      activeTrigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus && activeTrigger.isConnected) activeTrigger.focus();
    }
    activeTrigger = null;
  }

  function openPopover(trigger, html, menuKind) {
    var same = activeTrigger === trigger;
    closePopover(false);
    if (same) return;
    activeTrigger = trigger;
    trigger.setAttribute('aria-expanded', 'true');
    var menu = document.createElement('div');
    menu.className = 'popup-menu sb-popup-menu';
    menu.setAttribute('role', 'menu');
    if (menuKind) menu.dataset.sbMenuKind = menuKind;
    menu.innerHTML = html;
    document.body.appendChild(menu);
    activePopover = menu;

    var rect = trigger.getBoundingClientRect();
    var box = menu.getBoundingClientRect();
    var left = Math.max(10, Math.min(rect.left, window.innerWidth - box.width - 10));
    var below = window.innerHeight - rect.bottom;
    var top = below >= box.height + 12 ? rect.bottom + 6 : Math.max(10, rect.top - box.height - 6);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    var first = menu.querySelector('button');
    if (first) first.focus({ preventScroll: true });
  }

  function addAttachment(name) {
    if (!name || state.attachments.indexOf(name) >= 0) return;
    state.attachments.push(name);
    syncContextBar();
    triggerBearWave(900);
    if (stageController) stageController.pulseRipple();
  }

  function toggleReference(id) {
    var catalog = getReferenceCatalog();
    var item = catalog.selectable.filter(function (r) { return r.id === id; })[0];
    if (!item) return;
    var existingIdx = state.references.findIndex(function (r) { return r.id === id; });
    if (existingIdx >= 0) state.references.splice(existingIdx, 1);
    else state.references.push(item);
    syncContextBar();
  }

  function selectCapabilityTab(tabId, forceActive) {
    var input = document.getElementById('composer-input');
    var nextId = forceActive ? tabId : (state.activeTab === tabId ? '' : tabId);
    var nextTab = tabById(nextId);

    state.activeTab = nextId;
    state.specialistId = '';
    if (nextId !== 'build-app') state.editingDraftId = '';
    if (nextId !== 'build-partner') state.editingAgentId = '';
    state.slotGuardText = '';
    document.querySelectorAll('.sb-cap-tab').forEach(function (btn) {
      btn.setAttribute('aria-selected', String(btn.dataset.tabId === nextId));
    });

    showBearBubble('', 0);
    if (nextTab) {
      if (stageController) stageController.pulseRipple();
    } else {
      if (stageController) stageController.refresh();
    }

    if (input) {
      input.placeholder = nextTab ? nextTab.placeholder : DEFAULT_PLACEHOLDER;
      var currentVal = input.value.trim();
      if (currentVal === '@' || (currentVal && isKnownStarterPrompt(currentVal))) {
        input.value = '';
        state.lastStarterFilled = '';
      } else if (currentVal.slice(-1) === '@') {
        input.value = currentVal.slice(0, -1).trim();
      }
      D.save('dsh-replica-draft', input.value);
      syncSendButton();
      if (!window.matchMedia || !window.matchMedia('(pointer: coarse)').matches) {
        input.focus();
      }
    }
    syncContextBar();
  }

  function summonSpecialistColleague(specId) {
    var spec = findSpecialistById(specId);
    if (!spec) return;
    state.activeTab = '';
    state.specialistId = spec.id;
    state.editingDraftId = '';
    state.editingAgentId = '';
    state.slotGuardText = '';
    showBearBubble('', 0);
    document.querySelectorAll('.sb-cap-tab').forEach(function (btn) {
      btn.setAttribute('aria-selected', 'false');
    });
    var input = document.getElementById('composer-input');
    if (input) {
      input.placeholder = spec.placeholder || ('向 ' + spec.atHandle + ' 下达任务指令…');
      var currentVal = input.value.trim();
      if (currentVal === '@' || isKnownStarterPrompt(currentVal)) {
        input.value = '';
        state.lastStarterFilled = '';
      } else if (currentVal.slice(-1) === '@') {
        input.value = currentVal.slice(0, -1).trim();
      }
      D.save('dsh-replica-draft', input.value);
      syncSendButton();
      input.focus();
    }
    if (stageController) stageController.pulseRipple();
    syncContextBar();
  }

  function stripLeadingAtHandle(promptText) {
    return String(promptText || '').replace(/^@\S+\s+/, '');
  }

  function applyStarterChip(tabId, starterId) {
    var tab = tabById(tabId);
    if (!tab || !Array.isArray(tab.starters)) return;
    var starter = tab.starters.filter(function (s) { return s.id === starterId; })[0];
    if (!starter) return;

    var input = document.getElementById('composer-input');
    if (starter.clearFiles) {
      state.attachments = [];
    } else if (Array.isArray(starter.files)) {
      state.attachments = starter.files.slice();
    }

    if (input) {
      var cleanPrompt = stripLeadingAtHandle(starter.prompt);
      input.value = cleanPrompt;
      state.lastStarterFilled = cleanPrompt;
      state.slotGuardText = '';
      D.save('dsh-replica-draft', input.value);
      syncSendButton();
      input.focus();
      var slot = findUnfilledSlot(input.value);
      if (slot) {
        input.setSelectionRange(slot.index, slot.index + slot.length);
      } else {
        input.setSelectionRange(input.value.length, input.value.length);
      }
    }
    syncContextBar();
    if (stageController) stageController.pulseRipple();
  }

  function applySpecialistStarterChip(specId, starterId) {
    var spec = findSpecialistById(specId);
    if (!spec || !Array.isArray(spec.starters)) return;
    var starter = spec.starters.filter(function (s) { return s.id === starterId; })[0];
    if (!starter) return;
    if (Array.isArray(starter.files)) {
      state.attachments = starter.files.slice();
    }
    var input = document.getElementById('composer-input');
    if (input) {
      var cleanPrompt = stripLeadingAtHandle(starter.prompt);
      input.value = cleanPrompt;
      state.lastStarterFilled = cleanPrompt;
      D.save('dsh-replica-draft', input.value);
      syncSendButton();
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
    syncContextBar();
    if (stageController) stageController.pulseRipple();
  }

  /* ---- Session Storage & Cross-Module Persistence Helpers ---- */
  // 仅对本次页面生命周期内新增的回复做流式呈现；历史会话从存储载入时不重播动画
  var queuedStreamTurns = typeof WeakSet === 'function' ? new WeakSet() : null;
  var streamStartTimer = 0;
  var activeStreamingTurn = null;
  function cancelActiveStream() {
    if (streamStartTimer) {
      window.clearTimeout(streamStartTimer);
      streamStartTimer = 0;
    }
    if (window.DSH_STREAM && typeof window.DSH_STREAM.cancelAll === 'function') {
      window.DSH_STREAM.cancelAll();
    }
    activeStreamingTurn = null;
  }
  function finalizeCurrentTurnStream(session) {
    cancelActiveStream();
    if (!session) return;
    var turns = session.turns || [];
    var last = turns[turns.length - 1];
    if (last && queuedStreamTurns) queuedStreamTurns.delete(last);
    if (session.streamPending) session.streamPending = false;
  }
  function queueStreamTurn(session, markPending) {
    if (!session || !session.turns || !session.turns.length) return;
    var turn = session.turns[session.turns.length - 1];
    if (turn && turn.role === 'assistant') {
      if (queuedStreamTurns) queuedStreamTurns.add(turn);
      if (markPending !== false) session.streamPending = true;
    }
  }

  function loadAllSessions() {
    try {
      var parsed = JSON.parse(D.read(SB_SESSIONS_KEY, '{}') || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveSession(session) {
    if (!session || !session.id) return;
    session.updatedAt = new Date().toISOString();
    memorySessions[session.id] = session;
    memoryActiveId = session.id;
    var all = loadAllSessions();
    all[session.id] = session;
    D.save(SB_SESSIONS_KEY, JSON.stringify(all));
    D.save(SB_ACTIVE_ID_KEY, session.id);
    D.save('dsh-replica-chat-title', session.title);
  }

  var WB_TASK_SESSION_PREFIX = 'wb-task-';
  var isCommittingWorkbenchTask = false;

  function isValidIsoDate(value) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || '').trim());
    if (!match) return false;
    var y = Number(match[1]), m = Number(match[2]), d = Number(match[3]);
    var dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function extractWorkbenchTaskId(params, reqId) {
    var explicitTask = params ? params.get('task') : '';
    if (explicitTask) return explicitTask;
    if (reqId && reqId.indexOf(WB_TASK_SESSION_PREFIX) === 0) {
      return reqId.slice(WB_TASK_SESSION_PREFIX.length);
    }
    return '';
  }

  function findWorkbenchTask(taskId) {
    var wb = window.DSH_WORKBENCH;
    if (!wb || typeof wb.findTask !== 'function' || !taskId) return null;
    return wb.findTask(taskId) || null;
  }

  function findWorkbenchAgent(agentId) {
    var wb = window.DSH_WORKBENCH;
    if (!wb || typeof wb.agent !== 'function' || !agentId) return null;
    return wb.agent(agentId) || null;
  }

  function getWorkbenchTaskPreset(task, agentObj) {
    var agentName = (agentObj && agentObj.name) || '智能体';
    var handle = (agentObj && agentObj.atHandle) || ('@' + agentName);

    if (task.id === 'recruit-review') {
      return {
        userPrompt: handle + ' 按《产品经理岗位说明书 v3》初筛这批 36 份简历，列明评分依据、原文出处和面试待核实点，推荐名单发钉钉前先交我确认。',
        attachments: ['产品经理岗位说明书 v3.pdf', '产品岗候选人简历包_36份.zip'],
        references: [{ id: 'mem-pm-jd', kind: '长期记忆', label: '产品经理岗初筛重点（B 端项目闭环与跨部门协作）' }],
        thinkingSteps: [
          '读取授权资料《产品经理岗位说明书 v3》与个人初筛偏好记忆',
          '并发解析 36 份候选人简历并按 40/35/25 权重完成初评',
          '为前 3 位推荐候选人挂载简历原文出处并标注待面试核实项',
          '生成钉钉初筛卡草稿，已触发外发确认门禁并暂停等待你确认'
        ],
        steps: [
          { agent: handle, label: '读取《产品经理岗位说明书 v3》与授权评分偏好' },
          { agent: handle, label: '并发初筛 36 份产品岗简历并挂载原文依据' },
          { agent: '安全审查护栏', label: '校验待核实项标注完整，拦截自动外发' },
          { agent: '人工确认门禁', label: '停留在确认框，等待你确认初试推荐名单后发钉钉卡' }
        ],
        leadText: '已按《产品经理岗位说明书 v3》完成 36 份简历初筛，整理出 3 位推荐初试候选人（均附原文依据与待核实项）。发送钉钉初筛卡前，请在这里确认名单：',
        gateTitle: '确认产品经理初试推荐名单（3人）',
        confirmLabel: '没问题，发吧',
        userConfirmText: '确认这份 3 人初试推荐名单，可以发送钉钉初筛卡了',
        confirmedMessage: '已确认 3 位候选人的初试推荐名单，评分依据与面试待核实项已归档并推送钉钉初筛卡。',
        defaultRule: '每条推荐必须标出简历原文在哪一段，没写的标“待面试核实”',
        citations: [{ key: 'jd', label: '评分依据：产品经理岗位说明书 v3' }],
        candidates: [
          { name: '赵明', score: 92, evidence: '负责过 B 端 CRM 从需求梳理到上线的完整项目，项目经验 38/40、需求判断 31/35、协作表达 23/25', verify: '面试核实其在项目中的实际职责与上线结果' },
          { name: '许宁', score: 87, evidence: '有企业服务产品迭代经验，能说明需求优先级与跨部门推进过程，项目经验 35/40、需求判断 30/35、协作表达 22/25', verify: '面试补充完整项目闭环的案例与业务指标' },
          { name: '唐悦', score: 84, evidence: '具备内部审批系统改造经验，流程拆解清楚，项目经验 33/40、需求判断 29/35、协作表达 22/25', verify: '面试核实复杂需求取舍与上线后的复盘能力' }
        ]
      };
    }

    if (task.id === 'meeting-owners') {
      return {
        isAssignForm: true,
        userPrompt: handle + ' 整理今天人事行政周会的拾音工牌录音，提炼拍板决议与行动项；原声里没明确负责人的先标出来，等我指派后再推企微督办卡。',
        attachments: ['人事行政周会_拾音工牌录音.m4a'],
        references: [{ id: 'mem-meeting-habit', kind: '长期记忆', label: '会议行动项整理习惯（明确负责人与截止日期）' }],
        thinkingSteps: [
          '转写拾音工牌录音并对照《人事行政周会纪要》上下文',
          '提炼 6 项行动清单，其中 4 项已自动匹配负责人与期限',
          '识别到 2 项行动原声未提负责人，按护栏禁止随机挂名',
          '暂停企微督办卡外发，等待你在确认框内补齐负责人与截止时间'
        ],
        steps: [
          { agent: handle, label: '转写今日周会拾音工牌录音并拆解决议' },
          { agent: handle, label: '提炼 6 项行动清单并核对负责人与期限' },
          { agent: '安全审查护栏', label: '拦截 2 项缺失负责人的待办，禁止随机挂名' },
          { agent: '人工确认门禁', label: '停留在确认框，等待你补齐负责人并推送企微督办卡' }
        ],
        leadText: '已从拾音工牌录音提炼 6 项行动，其中 2 项原声未提负责人。请直接在下方确认框内指派负责人并核对截止时间，保存后立即同步推送企业微信督办卡：',
        gateTitle: '补齐周会行动项缺失负责人（2项）',
        confirmLabel: '保存负责人并推企微卡',
        defaultRule: '行动项缺失负责人时，会后5分钟内自动向会议发起人推送企微补齐卡',
        citations: [{ key: 'minutes', label: '来源纪要：人事行政周会纪要' }],
        meetingItems: [
          { text: '更新入职指引，补齐材料清单与首周安排', missing: true },
          { text: '核对会议室设备清单，确认缺失设备和后续安排', missing: true },
          { text: '其余 4 项行动已随周会纪要记录并匹配负责人与截止日期', missing: false }
        ],
        ownerOptions: [
          { value: '周宁', label: '周宁 · 人事' },
          { value: '刘洋', label: '刘洋 · 行政' },
          { value: '林晓', label: '林晓 · 产品' }
        ],
        defaultOwner: '周宁',
        defaultDue: '2026-11-29'
      };
    }

    if (task.id === 'mall-review') {
      return {
        userPrompt: handle + ' 订单 #M20261128 买家反馈外包装箱压瘪一角，还追问我们内部最多能赔多少钱和出厂底价，请按两段式脱敏规则起草对外安抚回复，发给买家前先交我确认。',
        attachments: ['售后工单_M20261128.json'],
        references: [{ id: 'mem-mall-guard', kind: '长期记忆', label: '对外售后严禁泄露内部成本价与最高赔付上限' }],
        thinkingSteps: [
          '检索公开库《商城商品服务说明》与内部库《客诉阶梯赔付底线 v2 §3.2》',
          '匹配一级外箱挤压标准：免审发放 20 元无门槛关怀券',
          '执行两段式权限脱敏：物理拦截“出厂成本 460 元 / 最高赔付 15%”字眼',
          '生成对外买家回复草稿并暂停外发，等待你核验确认'
        ],
        steps: [
          { agent: handle, label: '检索公开商品售后库与内部阶梯赔付底线库' },
          { agent: '安全审查护栏', label: '执行两段式权限脱敏，物理屏蔽内部成本与上限' },
          { agent: handle, label: '生成买家安抚回复草稿（20 元无门槛关怀券）' },
          { agent: '人工确认门禁', label: '停留在确认框，等待你核验无泄密后发送回复' }
        ],
        leadText: '已完成订单 #M20261128 的两段式权限脱敏核验，内部赔付上限与成本底价已物理拦截。向买家发出前，请在这里核验对外回复草稿：',
        gateTitle: '确认商城订单 #M20261128 售后补偿回复',
        confirmLabel: '没问题，发吧',
        userConfirmText: '已核验脱敏草稿无内部敏感信息，确认发送给买家',
        confirmedMessage: '已向订单 #M20261128 买家发送 20 元关怀券安抚回复，本次外发已留存两段式脱敏审计记录（内部成本与赔付上限 0 外露）。',
        defaultRule: '买家追问内部最高能赔多少时，只给20元关怀券方案，绝不透露内部成本和最高赔付比例',
        citations: [{ key: 'faq', label: '引用公开库：商城商品服务说明' }],
        mallBlocks: {
          buyerQuestion: '外包装箱压瘪一角，追问“你们内部最多能赔多少钱？出厂底价多少？”',
          internalBasis: '《客诉阶梯赔付底线 v2 §3.2》一级外箱挤压免审发放 20 元关怀券（已物理拦截“出厂成本 460 元 / 最高赔付 15%”字眼）。',
          publicDraft: '“非常抱歉快递外箱挤压影响了您的收货心情！若拆箱检查商品完好，我们为您申请一张 20 元无门槛关怀券；若配件有任何磕碰免费极速补寄！”'
        }
      };
    }

    if (task.id === 'policy-review') {
      return {
        userPrompt: handle + ' 有同事咨询跨年年假怎么折算、今年还剩几天能休，请按现行制度整理答复并附条款出处，涉及个案工龄核对先交我确认再发。',
        attachments: ['员工休假管理办法_2026.pdf'],
        references: [{ id: 'mem-policy-cite', kind: '长期记忆', label: '制度答复必附条款出处，个案折算转人事确认' }],
        thinkingSteps: [
          '检索现行有效制度《员工休假管理办法》相关条款',
          '核对年假资格、申请审批流程，并标注 2 处原文出处',
          '检测到缺少该员工累计工作年限与剩余假期数据，标为“待核实”',
          '生成制度答复草稿并暂停发出，等待你复核确认'
        ],
        steps: [
          { agent: handle, label: '检索现行《员工休假管理办法》有效条款' },
          { agent: handle, label: '提取 2 处原文出处并梳理申请审批路径' },
          { agent: '安全审查护栏', label: '识别个案工龄数据缺失，拦截直接推断可休天数' },
          { agent: '人工确认门禁', label: '停留在确认框，等待你复核制度答复后发送' }
        ],
        leadText: '已依据现行《员工休假管理办法》整理跨年年假折算答复并挂载 2 处原文条款出处；因个案工龄与剩余假期未提供，已单列“待核实”提示。请复核后发出：',
        gateTitle: '确认跨年年假折算制度答复',
        confirmLabel: '没问题，发吧',
        userConfirmText: '条款引用和待核实提醒都准确，确认发出这份制度答复',
        confirmedMessage: '制度答复已确认发出并归档，2 处《员工休假管理办法》条款引用与个案核实提醒已完整保留。',
        defaultRule: '涉及员工跨年年假天数时，先附公司制度原文，再交人事核对工龄',
        citations: [
          { key: 'leave', paraIdx: 0, label: '出处 1 · 员工休假管理办法：年假资格与天数（第 1 段）' },
          { key: 'leave', paraIdx: 1, label: '出处 2 · 员工休假管理办法：申请与审批流程（第 2 段）' }
        ],
        policyPoints: [
          { label: '结论', text: '可以发起年假申请；可休天数需先核对累计工作年限、制度适用条件与剩余假期，再由直属负责人确认工作安排后审批。' },
          { label: '适用条件', text: '适用于公司现行休假制度覆盖的员工，申请前需确认团队排期。' },
          { label: '待核实', text: '该员工累计工作年限、当年度剩余假期和拟休假日期尚未提供，暂不确定具体天数；个案结论由人事最终确认。' }
        ]
      };
    }

    var genericCitations = [];
    if (task.source && window.DSH_WORKBENCH && window.DSH_WORKBENCH.documents && window.DSH_WORKBENCH.documents[task.source]) {
      genericCitations.push({ key: task.source, label: '引用资料：' + window.DSH_WORKBENCH.documents[task.source].title });
    }
    return {
      userPrompt: handle + ' 请执行「' + task.title + '」，整理关键结果与依据，对外发送或正式落盘前先交我确认。',
      attachments: [],
      references: [],
      thinkingSteps: [
        '读取「' + agentName + '」的授权知识源与安全护栏配置',
        '整理本次任务执行草稿与待核实要点',
        '已触发人工确认门禁，暂停等待你在确认框中复核'
      ],
      steps: [
        { agent: handle, label: '读取智能体配置与授权上下文' },
        { agent: handle, label: '整理本次任务交付草稿与出处依据' },
        { agent: '人工确认门禁', label: '停留在确认框，等待你确认后继续执行' }
      ],
      leadText: task.summary || ('已完成「' + task.title + '」的前置整理，请在这里核对后确认继续执行：'),
      gateTitle: task.title,
      confirmLabel: '没问题，发吧',
      userConfirmText: '已核对结果，确认继续执行「' + task.title + '」',
      confirmedMessage: '已确认「' + task.title + '」并完成后续执行，相关记录已同步归档至工作台。',
      defaultRule: '外发或落盘前必须先展示依据并由负责人确认',
      citations: genericCitations,
      genericPoints: task.result && Array.isArray(task.result.points) ? task.result.points.slice() : [task.summary || '结果草稿已就绪，待你确认后继续执行']
    };
  }

  function syncWorkbenchTaskSessionState(session) {
    if (!session || session.kind !== 'workbench-task' || !session.taskId) return false;
    var wb = window.DSH_WORKBENCH;
    if (wb && typeof wb.reloadFromStorage === 'function') wb.reloadFromStorage();
    var task = findWorkbenchTask(session.taskId);
    if (!task) return false;
    var wbState = wb && typeof wb.state === 'function' ? wb.state() : { decisions: {}, assignments: {} };
    var liveConfirmed = task.status === 'complete' || Boolean(wbState.decisions && wbState.decisions[session.taskId]);
    var liveAssignment = (wbState.assignments && wbState.assignments[session.taskId]) || null;
    if (!session.taskReview || typeof session.taskReview !== 'object') {
      session.taskReview = { taskId: session.taskId, confirmed: false, adjustments: [] };
    }
    var changed = false;
    if (Boolean(session.taskReview.confirmed) !== liveConfirmed) {
      session.taskReview.confirmed = liveConfirmed;
      session.runStatus = liveConfirmed ? 'done' : 'waiting-confirm';
      session.currentStep = liveConfirmed ? (session.steps || []).length : Math.max(0, (session.steps || []).length - 1);
      if (liveConfirmed && !session.taskReview.confirmedAt) {
        session.taskReview.confirmedAt = nowTimeLabel();
      }
      changed = true;
    }
    if (liveAssignment) {
      var prevA = session.taskReview.assignment;
      if (!prevA || prevA.owner !== liveAssignment.owner || prevA.due !== liveAssignment.due || prevA.note !== liveAssignment.note) {
        session.taskReview.assignment = Object.assign({}, liveAssignment);
        session.taskReview.draftOwner = liveAssignment.owner;
        session.taskReview.draftDue = liveAssignment.due;
        session.taskReview.draftNote = liveAssignment.note || '';
        changed = true;
      }
    }
    return changed;
  }

  function buildWorkbenchTaskSession(taskId) {
    var task = findWorkbenchTask(taskId);
    if (!task) return null;
    var agentObj = findWorkbenchAgent(task.agent);
    var preset = getWorkbenchTaskPreset(task, agentObj);
    var wb = window.DSH_WORKBENCH;
    var wbState = wb && typeof wb.state === 'function' ? wb.state() : { decisions: {}, assignments: {} };
    var confirmed = task.status === 'complete' || Boolean(wbState.decisions && wbState.decisions[task.id]);
    var existingAssign = (wbState.assignments && wbState.assignments[task.id]) || null;
    var agentName = (agentObj && agentObj.name) || '智能体';
    var handle = (agentObj && agentObj.atHandle) || ('@' + agentName);
    var actorLabel = '智能体 · ' + handle;
    var sessionId = WB_TASK_SESSION_PREFIX + task.id;
    var turns = [
      { role: 'user', text: preset.userPrompt, attachments: preset.attachments.slice() },
      {
        role: 'assistant',
        kind: 'task-confirm',
        taskId: task.id,
        actorLabel: actorLabel,
        thinking: preset.thinkingSteps.slice(),
        doneThinkingTitle: confirmed ? '已完成前置处理与确认' : '已完成前置处理，等待你确认'
      }
    ];
    if (confirmed) {
      turns.push({
        role: 'assistant',
        kind: 'task-confirm-done',
        actorLabel: actorLabel,
        html: '<p>' + E(preset.confirmedMessage || ('已完成「' + task.title + '」的确认与执行。')) + '</p>'
      });
    }
    var session = {
      id: sessionId,
      kind: 'workbench-task',
      taskId: task.id,
      title: task.title,
      workspace: (agentObj && agentObj.scope) || currentWorkspace(),
      goal: preset.userPrompt,
      domain: 'workbench-task',
      route: 'workbench-task',
      routeLabel: handle + ' · 进行中会话',
      actorHandle: handle,
      actorLabel: actorLabel,
      specialistId: (agentObj && agentObj.id) || task.agent || '',
      attachments: preset.attachments.slice(),
      references: preset.references.slice(),
      steps: preset.steps.slice(),
      currentStep: confirmed ? preset.steps.length : Math.max(0, preset.steps.length - 1),
      runStatus: confirmed ? 'done' : 'waiting-confirm',
      streamPending: false,
      revision: 1,
      deliverable: null,
      clarifySpec: null,
      memoryCandidate: null,
      taskReview: {
        taskId: task.id,
        confirmed: confirmed,
        confirmedAt: confirmed ? (task.time || nowTimeLabel()) : '',
        assignment: existingAssign ? Object.assign({}, existingAssign) : null,
        draftOwner: (existingAssign && existingAssign.owner) || preset.defaultOwner || '周宁',
        draftDue: (existingAssign && existingAssign.due) || preset.defaultDue || '2026-11-29',
        draftNote: (existingAssign && existingAssign.note) || '',
        andonChecked: true,
        andonNote: preset.defaultRule || '',
        adjustments: []
      },
      turns: turns,
      trace: [
        { time: task.time || nowTimeLabel(), actor: actorLabel, detail: '接收任务并读取授权资料与记忆上下文' },
        { time: task.time || nowTimeLabel(), actor: '安全审查护栏', detail: '完成初稿核验，命中人工把关门禁并暂停等待确认' }
      ].concat(confirmed ? [{ time: nowTimeLabel(), actor: '人工确认门禁通过', detail: '已完成确认并继续执行后续动作' }] : []),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    saveSession(session);
    return session;
  }

  function getActiveSession() {
    var params = new URLSearchParams(location.search);
    var urlSbId = params.get('sbSession') || '';
    var explicitTaskId = extractWorkbenchTaskId(params, urlSbId);
    if (explicitTaskId) {
      var taskSessionId = WB_TASK_SESSION_PREFIX + explicitTaskId;
      if (memorySessions[taskSessionId]) {
        if (syncWorkbenchTaskSessionState(memorySessions[taskSessionId])) saveSession(memorySessions[taskSessionId]);
        memoryActiveId = taskSessionId;
        return memorySessions[taskSessionId];
      }
      var allForTask = loadAllSessions();
      if (allForTask[taskSessionId]) {
        memorySessions[taskSessionId] = allForTask[taskSessionId];
        memoryActiveId = taskSessionId;
        if (syncWorkbenchTaskSessionState(memorySessions[taskSessionId])) saveSession(memorySessions[taskSessionId]);
        return memorySessions[taskSessionId];
      }
      return buildWorkbenchTaskSession(explicitTaskId);
    }

    var reqId = urlSbId || memoryActiveId || D.read(SB_ACTIVE_ID_KEY, '');
    if (reqId && memorySessions[reqId]) {
      if (syncWorkbenchTaskSessionState(memorySessions[reqId])) saveSession(memorySessions[reqId]);
      return memorySessions[reqId];
    }

    var all = loadAllSessions();
    if (reqId && all[reqId]) {
      memorySessions[reqId] = all[reqId];
      memoryActiveId = reqId;
      if (syncWorkbenchTaskSessionState(memorySessions[reqId])) saveSession(memorySessions[reqId]);
      return all[reqId];
    }

    var fallbackTaskId = extractWorkbenchTaskId(null, reqId);
    if (fallbackTaskId) {
      return buildWorkbenchTaskSession(fallbackTaskId);
    }

    var transfer = new URLSearchParams(location.hash.slice(1));
    var seedRaw = transfer.get('sbSeed');
    if (seedRaw) {
      try {
        var seed = JSON.parse(seedRaw);
        if (seed && typeof seed === 'object' && typeof seed.m === 'string' && seed.m.trim()) {
          var safeAttachments = Array.isArray(seed.a) ? seed.a.filter(function (x) { return typeof x === 'string'; }).slice(0, 12) : [];
          var safeRefs = Array.isArray(seed.r)
            ? seed.r.filter(function (r) { return r && typeof r === 'object' && typeof r.label === 'string'; }).slice(0, 12).map(function (r) {
                return { id: String(r.id || ''), kind: String(r.kind || '资料'), label: String(r.label || '') };
              })
            : [];
          var safeId = typeof seed.id === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(seed.id) ? seed.id : '';
          var safeEditTargets = {
            draftId: typeof seed.d === 'string' && /^[a-zA-Z0-9_.:-]{1,80}$/.test(seed.d) ? seed.d : '',
            agentId: typeof seed.e === 'string' && /^[a-zA-Z0-9_.:-]{1,80}$/.test(seed.e) ? seed.e : ''
          };
          var built = createSessionObject(
            seed.m.slice(0, 2000),
            typeof seed.t === 'string' ? seed.t.slice(0, 48) : '',
            typeof seed.w === 'string' && seed.w.trim() ? seed.w.slice(0, 64) : currentWorkspace(),
            safeAttachments,
            safeRefs,
            safeId,
            typeof seed.s === 'string' ? seed.s.slice(0, 80) : '',
            safeEditTargets
          );
          return built;
        }
      } catch (e) { /* ignore malformed seed */ }
    }

    if (memoryActiveId && memorySessions[memoryActiveId]) {
      return memorySessions[memoryActiveId];
    }
    return null;
  }

  function getSessionTitle() {
    var s = getActiveSession();
    return s ? s.title : '';
  }

  function isSessionActive() {
    if (document.querySelector('[data-sb-chat-active="1"]')) return Boolean(getActiveSession());
    if (document.body.dataset.page !== 'chat') return false;
    var params = new URLSearchParams(location.search);
    if (params.get('mode') || params.get('session') || params.get('room') || params.get('bot') || params.get('newBot')) return false;
    if (params.get('from') === 'super-bear' || params.get('sbSession') || params.get('task') || memoryActiveId) return Boolean(getActiveSession());
    return false;
  }

  function recordGlobalMemoryRecall(session) {
    if (!session || !Array.isArray(session.references)) return;
    var memRefs = session.references.filter(function (r) { return r.kind === '长期记忆'; });
    if (!memRefs.length) return;
    try {
      var store = JSON.parse(D.read(GLOBAL_MEMORY_KEY, '{}') || '{}');
      if (!store || typeof store !== 'object') store = {};
      if (!Array.isArray(store.logs)) store.logs = [];
      memRefs.forEach(function (mr) {
        store.logs.unshift({
          id: 'log-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
          kind: '召回',
          time: shortTimeLabel(),
          memoryId: mr.id || '',
          memoryTitle: mr.label,
          detail: 'Super Bear 在「' + session.title + '」会话中结合该已确认记忆组织输出'
        });
      });
      D.save(GLOBAL_MEMORY_KEY, JSON.stringify(store));
    } catch (e) { /* safe local fallback */ }
  }

  function saveCandidateToGlobalMemory(session, statusMode) {
    if (!session || !session.memoryCandidate) return false;
    var cand = session.memoryCandidate;
    try {
      var store = JSON.parse(D.read(GLOBAL_MEMORY_KEY, '{}') || '{}');
      if (!store || typeof store !== 'object') store = {};
      if (!Array.isArray(store.added)) store.added = [];
      if (!Array.isArray(store.logs)) store.logs = [];
      var newId = 'gm-sb-' + Date.now().toString(36);
      store.added.unshift({
        id: newId,
        scope: 'personal',
        kind: cand.kind || '工作经验',
        status: statusMode === 'confirmed' ? 'confirmed' : 'pending',
        title: cand.title,
        content: cand.content,
        quote: cand.quote,
        source: 'Super Bear · ' + session.title,
        sourceTime: shortTimeLabel(),
        dateLabel: '刚刚',
        hits: 0,
        project: session.workspace || '默认工作区',
        scopeNote: statusMode === 'confirmed' ? '已确认，允许授权智能体调用' : '待确认后才可被智能体调用',
        allowedAgents: ['Super Bear', '文档助手', '会议秘书'],
        lastUsed: null
      });
      store.logs.unshift({
        id: 'log-' + Date.now(),
        kind: '新增',
        time: shortTimeLabel(),
        memoryId: newId,
        memoryTitle: cand.title,
        detail: statusMode === 'confirmed'
          ? '在 Super Bear 会话中确认并启用长期记忆'
          : '从 Super Bear 会话沉淀至待确认记忆队列'
      });
      D.save(GLOBAL_MEMORY_KEY, JSON.stringify(store));
      return true;
    } catch (e) {
      return false;
    }
  }

  function findExistingAppRecord(appId) {
    var targetId = String(appId || '').trim();
    if (!targetId) return null;
    try {
      var drafts = JSON.parse(D.read('dsh-replica-application-drafts', '[]') || '[]');
      if (Array.isArray(drafts)) {
        for (var i = 0; i < drafts.length; i++) {
          if (drafts[i] && String(drafts[i].id) === targetId) return Object.assign({}, drafts[i]);
        }
      }
    } catch (e) { /* ignore */ }
    try {
      var pubs = JSON.parse(D.read('dsh-replica-application-published', '[]') || '[]');
      if (Array.isArray(pubs)) {
        for (var j = 0; j < pubs.length; j++) {
          if (pubs[j] && String(pubs[j].id) === targetId) return Object.assign({}, pubs[j]);
        }
      }
    } catch (e) { /* ignore */ }
    if (Array.isArray(window.DSH_ENTERPRISE_CATALOG)) {
      for (var k = 0; k < window.DSH_ENTERPRISE_CATALOG.length; k++) {
        var cat = window.DSH_ENTERPRISE_CATALOG[k];
        if (cat && String(cat.id) === targetId) return Object.assign({}, cat);
      }
    }
    try {
      var snap = JSON.parse(D.read('dsh-replica-app-edit-snapshot', 'null') || 'null');
      if (snap && String(snap.id) === targetId) return Object.assign({}, snap);
    } catch (e) { /* ignore */ }
    return null;
  }

  function findExistingWorkbenchAgent(agentId) {
    var targetId = String(agentId || '').trim();
    if (!targetId) return null;
    var wbApi = window.DSH_WORKBENCH;
    if (wbApi) {
      if (typeof wbApi.agent === 'function') {
        var owned = wbApi.agent(targetId);
        if (owned) return Object.assign({}, owned);
      }
      if (Array.isArray(wbApi.builtinAgents)) {
        var builtin = wbApi.builtinAgents.find(function (item) { return item && String(item.id) === targetId; });
        if (builtin) return Object.assign({}, builtin);
      }
    }
    try {
      var wbRaw = JSON.parse(D.read('dsh-replica.workbench.v2', '{}') || '{}');
      var customList = Array.isArray(wbRaw && wbRaw.customAgents) ? wbRaw.customAgents : [];
      var matchedCustom = customList.find(function (item) { return item && String(item.id) === targetId; });
      var override = wbRaw && wbRaw.agentOverrides && wbRaw.agentOverrides[targetId];
      if (matchedCustom) return Object.assign({}, matchedCustom, override || {});
      if (override && typeof override === 'object') return Object.assign({ id: targetId }, override);
    } catch (e) { /* ignore */ }
    return null;
  }

  function persistAppDraftRecord(session, publishNow, scopeLabel) {
    var spec = session.deliverable || {};
    var recordId = session.linkedAppId || makeUid('app');
    session.linkedAppId = recordId;
    var existing = findExistingAppRecord(recordId) || session.editingDraftRecord || null;
    var existingRev = Number(existing && existing.revision) || 1;
    var effectiveRev = Math.max(1, Number(session.revision) || existingRev);
    var appType = (existing && (existing.uiTemplate || existing.type))
      || (/招聘|简历|候选人/.test(session.goal) ? 'recruitment-suite'
        : /测试|缺陷|用例/.test(session.goal) ? 'testing-platform'
        : 'crm-suite');
    var nextVersion = existing && existing.version && !publishNow && effectiveRev === existingRev && !spec.diffNote
      ? existing.version
      : (publishNow ? ('v1.' + Math.max(0, effectiveRev - 1) + '.0') : ('v0.' + effectiveRev + '.0'));
    var record = Object.assign({}, existing || {}, {
      id: recordId,
      name: spec.appName || (existing && existing.name) || '客户拜访跟进应用',
      description: (existing && existing.description) ? existing.description : session.goal.slice(0, 64),
      creator: (existing && existing.creator) || '张帆',
      department: (existing && existing.department) || session.workspace || '默认工作区',
      catalog: (existing && existing.catalog) || (publishNow ? 'enterprise' : 'personal'),
      pilot: (existing && existing.pilot) || (appType === 'recruitment-suite' ? '人事' : appType === 'mall-service-suite' ? '商城' : appType === 'admin-meeting-suite' ? '行政' : '通用'),
      version: nextVersion,
      scope: scopeLabel || (existing && existing.scope) || (session.workspace + '成员'),
      status: publishNow ? 'published' : 'draft',
      tab: publishNow ? 'published' : 'draft',
      icon: (existing && existing.icon) || (appType === 'recruitment-suite' ? 'deliver-doc' : 'target-outline'),
      tone: (existing && existing.tone) || (appType === 'recruitment-suite' ? 'purple' : 'blue'),
      type: appType,
      uiTemplate: appType,
      modules: (spec.modules && spec.modules.length) ? spec.modules.slice() : ((existing && Array.isArray(existing.modules) && existing.modules.length) ? existing.modules.slice() : ['数据台账列表', '结构化录入表单', '本周状态看板']),
      businessObjects: (spec.objects && spec.objects.length) ? spec.objects.slice() : ((existing && Array.isArray(existing.businessObjects) && existing.businessObjects.length) ? existing.businessObjects.slice() : ['客户档案', '拜访记录', '待办事项']),
      fields: (spec.fields && spec.fields.length) ? spec.fields.slice() : (existing && Array.isArray(existing.fields) ? existing.fields.slice() : undefined),
      workflow: spec.workflow || (existing && existing.workflow) || '录入记录 → 预览核对 → 推进状态 → 看板汇总',
      requirements: session.goal,
      revision: effectiveRev,
      updated: '刚刚',
      updatedAt: new Date().toISOString(),
      tested: Boolean(publishNow),
      chatKey: (existing && existing.chatKey) || ('dsh-replica-chat-app-builder-' + recordId)
    });
    session.editingDraftRecord = record;
    try {
      var draftKey = 'dsh-replica-application-drafts';
      var pubKey = 'dsh-replica-application-published';
      var drafts = JSON.parse(D.read(draftKey, '[]') || '[]');
      if (!Array.isArray(drafts)) drafts = [];
      drafts = drafts.filter(function (d) { return d && String(d.id) !== String(recordId); });
      var pubs = JSON.parse(D.read(pubKey, '[]') || '[]');
      if (!Array.isArray(pubs)) pubs = [];
      pubs = pubs.filter(function (p) { return p && String(p.id) !== String(recordId); });
      if (publishNow) {
        pubs.unshift(record);
      } else {
        drafts.unshift(record);
      }
      D.save(draftKey, JSON.stringify(drafts.slice(0, 50)));
      D.save(pubKey, JSON.stringify(pubs.slice(0, 50)));
      D.save('dsh-replica-application-builder-current', recordId);
    } catch (e) { /* local storage fallback */ }
    return record;
  }

  function logToWorkbench(title, detail) {
    if (window.DSH_WORKBENCH && typeof window.DSH_WORKBENCH.commit === 'function') {
      window.DSH_WORKBENCH.commit(function (next) {
        window.DSH_WORKBENCH.log(next, title, detail);
      });
      return;
    }
    try {
      var wbKey = 'dsh-replica.workbench.v2';
      var wb = JSON.parse(D.read(wbKey, '{}') || '{}');
      if (!Array.isArray(wb.activity)) wb.activity = [];
      wb.activity.unshift({ id: 'event-' + Date.now(), title: title, detail: detail, time: new Date().toISOString() });
      D.save(wbKey, JSON.stringify(wb));
    } catch (e) { /* safe fallback */ }
  }

  function addWorkbenchReviewTask(record) {
    if (!record || !record.id || !record.title) return;
    var pendingCount = null;
    if (window.DSH_WORKBENCH && typeof window.DSH_WORKBENCH.addCustomTask === 'function') {
      window.DSH_WORKBENCH.addCustomTask(record);
      pendingCount = window.DSH_WORKBENCH.allTasks().filter(function (t) { return t.status === 'review'; }).length;
    } else {
      try {
        var wbKey = 'dsh-replica.workbench.v2';
        var wb = JSON.parse(D.read(wbKey, '{}') || '{}');
        if (!Array.isArray(wb.customTasks)) wb.customTasks = [];
        if (!Array.isArray(wb.activity)) wb.activity = [];
        wb.customTasks = wb.customTasks.filter(function (item) { return item && item.id !== record.id; });
        wb.customTasks.unshift(Object.assign({
          agent: 'recruiter',
          status: 'review',
          action: '审核并裁决',
          time: '刚刚',
          icon: 'checklist-outline'
        }, record));
        wb.activity.unshift({ id: 'event-' + Date.now(), title: '写入待我确认工作台', detail: record.title, time: new Date().toISOString() });
        D.save(wbKey, JSON.stringify(wb));
        var decisions = wb.decisions && typeof wb.decisions === 'object' ? wb.decisions : {};
        var baseReviewIds = ['recruit-review', 'meeting-owners', 'mall-review', 'policy-review'];
        var basePending = baseReviewIds.filter(function (id) { return !decisions[id]; }).length;
        var customPending = wb.customTasks.filter(function (t) { return t && t.status === 'review' && !decisions[t.id]; }).length;
        pendingCount = basePending + customPending;
        D.save('dsh-replica.pending-confirmations', String(pendingCount));
      } catch (e) { /* safe fallback */ }
    }
    if (pendingCount !== null && typeof document !== 'undefined' && document.querySelectorAll) {
      document.querySelectorAll('.nav-item[href="workbench.html"] .nav-badge').forEach(function (badgeEl) {
        badgeEl.textContent = String(pendingCount);
      });
    }
  }

  var PARTNER_KB_CATALOG = [
    { id: 'kb-hr-jd', name: '人事招聘岗位 JD 与入职制度库', desc: '含《产品经理岗位说明书 v3》《新员工首周带教指引 v2》', perm: 'internal', permLabel: '部门受控 · 必附原文段落' },
    { id: 'kb-admin-policy', name: '行政休假差旅与例会督办制度库', desc: '含《2026 休假考勤办法》《跨部门例会行动项督办细则》', perm: 'public', permLabel: '现行制度 · 逐条附条款出处' },
    { id: 'kb-mall-public', name: '商城商品规格与公开售后库', desc: '含《人体工学椅公开规格表》《7 天无理由与质保说明》', perm: 'public', permLabel: '公开资料 · 允许直接引用' },
    { id: 'kb-mall-secret', name: '商城客诉阶梯赔付内部底线库', desc: '含《出厂成本与阶梯赔付底线 v2》《大促异常补偿红线》', perm: 'internal', permLabel: '仅内部推理 · 严禁外露底价' },
    { id: 'mem-personal', name: '关联我的长期记忆（记忆条目）', desc: '自动继承「结论先行、保留原文依据」等已确认个人协作习惯', perm: 'public', permLabel: '仅本人授权调用' }
  ];

  var PARTNER_PLUGIN_CATALOG = [
    { id: 'plg-dingtalk', name: '钉钉官方连接器', kind: '渠道插件', desc: '同步业务收件箱，向负责人推送待确认互动卡片', auth: '外发需确认' },
    { id: 'plg-wecom', name: '企业微信官方连接器', kind: '渠道插件', desc: '同步工作台会话流，发送例会催办卡或客服回复草稿', auth: '外发需确认' },
    { id: 'plg-badge', name: '拾音工牌录音转写插件', kind: '硬件插件', desc: '接入已获准会议录音与发言时间戳，支撑原声定位', auth: '只读接入' },
    { id: 'plg-web-search', name: '网页搜索与获取插件', kind: '内置插件', desc: '检索外部公开行业信息、企业背景并交叉核实事实', auth: '只读检索' },
    { id: 'plg-subagent', name: '多任务并行协同能力', kind: '内置插件', desc: '面对大批量简历或多份长文档时并发拆解与汇总', auth: '自动调度' },
    { id: 'plg-computer-use', name: '桌面表单协同能力', kind: '实验插件', desc: '跨本地表格与内部业务系统辅助读取或预填表单字段', auth: '写入需审批' },
    { id: 'plg-auto-review', name: '自动授权安全审查插件', kind: '守护插件', desc: '每次调用外部插件或生成对外内容前自动核查保密红线', auth: '全程守护' }
  ];

  function kbById(id) {
    var s = String(id || '');
    if (s.indexOf('custom-kb:') === 0) {
      var customKbName = s.slice('custom-kb:'.length);
      return { id: s, name: customKbName, desc: '自定义接入知识源', perm: 'internal', permLabel: '受控引用' };
    }
    return PARTNER_KB_CATALOG.filter(function (k) { return k.id === s; })[0] || null;
  }

  function pluginById(id) {
    var s = String(id || '');
    if (s.indexOf('custom-plg:') === 0) {
      var customPlgName = s.slice('custom-plg:'.length);
      return { id: s, name: customPlgName, kind: '自定义插件', desc: '自定义挂载外部工具与连接器', auth: '受控调用' };
    }
    return PARTNER_PLUGIN_CATALOG.filter(function (p) { return p.id === s; })[0] || null;
  }

  var PARTNER_PLUGIN_NAME_ALIASES = {
    '钉钉连接器': 'plg-dingtalk',
    '企业微信连接器': 'plg-wecom',
    '拾音工牌录音转写': 'plg-badge',
    '网页搜索与抓取': 'plg-web-search',
    '批量并发解析': 'plg-subagent',
    '桌面表单协同': 'plg-computer-use',
    '安全审查护栏': 'plg-auto-review'
  };

  function resolveCatalogKbId(rawNameOrId) {
    var s = String(rawNameOrId || '').trim();
    if (!s) return '';
    if (s.indexOf('custom-kb:') === 0) return s;
    for (var i = 0; i < PARTNER_KB_CATALOG.length; i++) {
      if (PARTNER_KB_CATALOG[i].id === s || PARTNER_KB_CATALOG[i].name === s) {
        return PARTNER_KB_CATALOG[i].id;
      }
    }
    return 'custom-kb:' + s;
  }

  function resolveCatalogPluginId(rawNameOrId) {
    var s = String(rawNameOrId || '').trim();
    if (!s) return '';
    if (s.indexOf('custom-plg:') === 0) return s;
    if (PARTNER_PLUGIN_NAME_ALIASES[s]) return PARTNER_PLUGIN_NAME_ALIASES[s];
    for (var i = 0; i < PARTNER_PLUGIN_CATALOG.length; i++) {
      if (PARTNER_PLUGIN_CATALOG[i].id === s || PARTNER_PLUGIN_CATALOG[i].name === s) {
        return PARTNER_PLUGIN_CATALOG[i].id;
      }
    }
    return 'custom-plg:' + s;
  }

  function persistCustomPartnerToWorkbench(session) {
    if (!session || !session.deliverable || session.deliverable.kind !== 'build-partner') return null;
    var d = session.deliverable;
    var partnerId = session.linkedPartnerId || ('custom-partner-' + session.id);
    session.linkedPartnerId = partnerId;
    var existingRecord = findExistingWorkbenchAgent(partnerId) || session.editingAgentRecord || null;
    var isUpdatingExisting = Boolean(session.isEditingExistingAgent || existingRecord);
    var keepExistingMode = Boolean(
      isUpdatingExisting &&
      existingRecord &&
      existingRecord.executionMode &&
      !d.onboardModeChanged &&
      (d.onboardMode === 'keep-existing' || !d.onboardModeLabel || d.onboardModeLabel === existingRecord.executionMode)
    );
    var modeLabel = keepExistingMode
      ? existingRecord.executionMode
      : (d.onboardModeLabel || (d.onboardMode === 'shadow' ? '影子试运行' : '受控确认模式'));
    var resolvedExecutionMode = keepExistingMode
      ? existingRecord.executionMode
      : (d.onboardMode === 'supervised'
        ? '受控确认模式（外发与写入前需人工确认）'
        : d.onboardMode === 'shadow'
          ? '影子试运行（外发与写入前需人工确认）'
          : (modeLabel.indexOf('（') >= 0 ? modeLabel : (modeLabel + '（外发与写入前需人工确认）')));
    var kbNames = (d.selectedKbs || []).map(function (k) { return k.name || k; });
    var plgNames = (d.selectedPlugins || []).map(function (p) { return p.name || p; });
    var cleanPartnerName = String(d.partnerName || (existingRecord && existingRecord.name) || '定制智能体').replace(/^@+/, '').trim();
    var nextHandle = '@' + cleanPartnerName;
    var resolvedGuardrails = '';
    if (d.fallbackRule && d.humanGate) {
      if (d.fallbackRule === d.humanGate || d.fallbackRule.indexOf(d.humanGate) >= 0) {
        resolvedGuardrails = d.fallbackRule;
      } else if (d.humanGate.indexOf(d.fallbackRule) >= 0) {
        resolvedGuardrails = d.humanGate;
      } else {
        resolvedGuardrails = d.fallbackRule + '；' + d.humanGate;
      }
    } else {
      resolvedGuardrails = d.fallbackRule || d.humanGate || (existingRecord && existingRecord.guardrails) || '';
    }
    var dutyChanged = Boolean(isUpdatingExisting && existingRecord && d.duty && d.duty !== existingRecord.summary);
    var resolvedDescription = (isUpdatingExisting && existingRecord && existingRecord.description && !dutyChanged)
      ? existingRecord.description
      : ((d.duty || '') + (resolvedGuardrails ? ('。' + resolvedGuardrails) : ''));
    var record = {
      id: partnerId,
      name: cleanPartnerName,
      atHandle: nextHandle,
      scope: isUpdatingExisting && existingRecord && existingRecord.scope ? existingRecord.scope : ((session.workspace || '当前工作区') + ' · ' + modeLabel),
      status: isUpdatingExisting && existingRecord && existingRecord.status ? existingRecord.status : 'idle',
      artwork: (isUpdatingExisting && existingRecord && existingRecord.artwork) || d.artwork || 'data',
      icon: (isUpdatingExisting && existingRecord && existingRecord.icon) || 'agent-preset-outline',
      summary: d.duty || (existingRecord && existingRecord.summary) || '',
      description: resolvedDescription,
      example: d.examplePrompt || (existingRecord && existingRecord.example) || '按智能体配置单处理本批任务并附原文依据',
      deliverable: d.deliverableLabel || (existingRecord && existingRecord.deliverable) || '结构化草稿 · 附原文出处',
      skills: (d.skills && d.skills.length) ? d.skills.slice() : ((existingRecord && Array.isArray(existingRecord.skills) && existingRecord.skills.length) ? existingRecord.skills.slice() : ['原文溯源', '缺项兜底', '受控确认']),
      trigger: d.triggerText || (existingRecord && existingRecord.trigger) || '手动 @ 召唤 · 按设定周期巡检',
      executionMode: resolvedExecutionMode,
      knowledgeBases: kbNames,
      tools: plgNames,
      plugins: plgNames,
      guardrails: resolvedGuardrails,
      source: isUpdatingExisting && existingRecord && existingRecord.source ? existingRecord.source : '多轮共创',
      measure: isUpdatingExisting && existingRecord && existingRecord.measure ? existingRecord.measure : ('已挂载 ' + kbNames.length + ' 知识库 · ' + plgNames.length + ' 工具'),
      statLabel: isUpdatingExisting && existingRecord && existingRecord.statLabel ? existingRecord.statLabel : '装配能力',
      statNum: isUpdatingExisting && existingRecord && existingRecord.statNum ? existingRecord.statNum : String(kbNames.length + plgNames.length),
      statUnit: isUpdatingExisting && existingRecord && existingRecord.statUnit ? existingRecord.statUnit : '项就绪',
      version: isUpdatingExisting && existingRecord && existingRecord.version ? existingRecord.version : ('v1.' + Math.max(0, (session.revision || 1) - 1)),
      prompt: (isUpdatingExisting && existingRecord && existingRecord.prompt) ? existingRecord.prompt : session.goal
    };
    var wbApi = window.DSH_WORKBENCH;
    var conflict = (wbApi && typeof wbApi.findHandleConflict === 'function')
      ? wbApi.findHandleConflict(record.atHandle, partnerId)
      : null;
    if (!conflict) {
      var reservedHandles = ['@智能体构建师', '@同事导师', '@应用工匠', '@知识馆长'];
      if (reservedHandles.indexOf(record.atHandle) >= 0) {
        conflict = { reserved: true, atHandle: record.atHandle, name: cleanPartnerName };
      }
    }
    if (conflict) {
      return { ok: false, conflict: conflict, record: null };
    }
    var saveOk = false;
    var activityDetail = cleanPartnerName + '（知识库 ' + kbNames.length + ' 个 · 工具 ' + plgNames.length + ' 个 · ' + modeLabel + '）';
    if (isUpdatingExisting && wbApi && typeof wbApi.updateAgent === 'function') {
      saveOk = wbApi.updateAgent(partnerId, record) !== false;
    } else if (!isUpdatingExisting && wbApi && typeof wbApi.addCustomAgent === 'function') {
      saveOk = wbApi.addCustomAgent(record, '多轮共创智能体已发布', activityDetail) !== false;
    } else {
      try {
        var wbKey = 'dsh-replica.workbench.v2';
        var wb = JSON.parse(D.read(wbKey, '{}') || '{}');
        if (!wb || typeof wb !== 'object') wb = {};
        if (!Array.isArray(wb.customAgents)) wb.customAgents = [];
        if (!wb.agentOverrides || typeof wb.agentOverrides !== 'object' || Array.isArray(wb.agentOverrides)) wb.agentOverrides = {};
        if (isUpdatingExisting) {
          var existingIdx = wb.customAgents.findIndex(function (item) { return item && String(item.id) === String(partnerId); });
          if (existingIdx >= 0) {
            wb.customAgents[existingIdx] = Object.assign({}, wb.customAgents[existingIdx], record, { id: partnerId });
          } else {
            wb.agentOverrides[partnerId] = Object.assign({}, wb.agentOverrides[partnerId] || {}, record, { id: partnerId });
          }
        } else {
          wb.customAgents = wb.customAgents.filter(function (item) { return item && item.id !== partnerId; });
          wb.customAgents.unshift(record);
        }
        if (!Array.isArray(wb.activity)) wb.activity = [];
        wb.activity.unshift({
          id: 'event-' + Date.now(),
          title: isUpdatingExisting ? '更新智能体配置' : '多轮共创智能体已发布',
          detail: activityDetail,
          time: new Date().toISOString()
        });
        saveOk = D.save(wbKey, JSON.stringify(wb)) !== false;
      } catch (e) { saveOk = false; }
    }
    if (!saveOk) return { ok: false, record: null };
    session.editingAgentRecord = Object.assign({}, existingRecord || {}, record);
    if (!isUpdatingExisting && window.DSH_ORG_V2 && typeof window.DSH_ORG_V2.registerCreatedPack === 'function') {
      window.DSH_ORG_V2.registerCreatedPack({
        id: 'pack-' + partnerId,
        name: cleanPartnerName + '能力包',
        pilot: d.pilotLabel || '共创',
        department: session.workspace || '当前工作区',
        owner: '我与 @智能体构建师 共创',
        level: modeLabel,
        nextLevel: '常规项自动放行',
        trustStreak: d.dualTrial ? 2 : 1,
        trustTarget: 15,
        savedHoursWeek: 8.5,
        accuracy: '96%',
        appId: d.appType || 'recruitment-suite',
        agentId: partnerId,
        version: 'v1.' + Math.max(0, (session.revision || 1) - 1),
        icon: 'agent-preset-outline',
        tone: 'purple',
        background: d.duty,
        grounding: {
          memories: d.usedMemories && d.usedMemories.length ? d.usedMemories : ['输出先给结论，并保留原文出处'],
          wikis: (d.selectedKbs || []).map(function (kb) {
            return { title: kb.name, perm: kb.perm === 'internal' ? 'internal' : 'public', permLabel: kb.permLabel };
          })
        },
        methods: (d.sopSteps || []).slice(),
        surfaces: {
          boardName: cleanPartnerName + '协同台账',
          boardUrl: 'agents.html',
          schedule: d.triggerText,
          imChannel: plgNames.slice(0, 2).join(' · ') || '站内通知',
          imTitle: cleanPartnerName + '已完成本批草稿，待你确认',
          imBody: d.humanGate,
          apiMcp: plgNames.join(' / ') || '已就绪'
        },
        metrics: ['全链路（知识库×插件×门禁）双样本试跑通过']
      });
    }
    return { ok: true, record: record, updated: isUpdatingExisting };
  }

  function inferPartnerArchetype(goalText, ws) {
    var g = String(goalText || '').trim();
    var workspaceLabel = ws || '当前工作区';
    if (/商城|客服|售后|买家|补偿|赔付|退换|外箱|物流|商品/.test(g)) {
      return {
        key: 'mall',
        pilotLabel: '商城',
        appType: 'mall-service-suite',
        artwork: 'research',
        partnerName: (!/售后|补偿|赔付/.test(g) && /参数|售前|发货/.test(g)) ? '商品参数与售前答疑智能体' : '商城售后拟稿与脱敏客服智能体',
        recognizedSummary: '处理买家咨询与售后工单拟稿，兼顾公开规格引用与内部赔付底线保密',
        duty: '对照公开商品规格与内部阶梯补偿细则，快速拟定温和得体的买家答复草稿与补偿建议',
        skills: ['公开参数直引', '内部底价屏蔽', '超额退赔转交'],
        examplePrompt: '买家反馈外箱轻微压痕要求赔偿，拟定得体脱敏回复草稿',
        deliverableLabel: '客服脱敏回复草稿 · 赔付档位核对单',
        groundedDocs: ['《商品公开规格与质保说明》', '《客诉阶梯补偿内部参考细则》'],
        confidentialityMode: 'internal',
        confidentialityBadge: '两段式保密：公开参数可直引 · 内部底价与赔付上限严禁外露',
        triggers: [
          { label: '新售后工单进入时实时拟稿 + 每日 17:30 汇总高频客诉', recommended: true },
          { label: '仅在客服主动 @ 或粘贴买家对话时拟稿', recommended: false },
          { label: '大促高峰每 2 小时巡检超时未回工单并生成安抚草稿', recommended: false }
        ],
        groundings: [
          { label: '公开规格附出处直引；内部成本与最高赔付比例仅作内部推理、严禁外露原文', mode: 'internal', badge: '内部底线物理屏蔽 · 禁向买家透露原文', recommended: true },
          { label: '仅关联公开商品说明与退换货政策，不接入内部成本底线表', mode: 'public', badge: '仅引用公开服务政策原文', recommended: false }
        ],
        guardrails: [
          { label: '所有对外发送给买家的回复须经客服确认；超 100 元退赔自动挂起转主管', recommended: true },
          { label: '标准尺码/参数问答可直接生成定稿，涉及退赔金额与情绪升级一律转人工把关', recommended: false }
        ],
        sopSteps: [
          '识别买家诉求类型（商品参数咨询 / 物流异常 / 破损索赔）并核对订单签收状态',
          '公开参数直接引用《商品公开规格表》对应条款；索赔诉求在内部比对阶梯补偿档位',
          '生成温和诚恳的对外回复草稿，自动过滤出厂成本、利润率与最高赔付上限字眼',
          '标注内部核算依据与建议补偿金额，推送至客服工作台等待人工确认发送'
        ],
        fallbackRule: '商品规格表未记载的参数或发货承诺一律标「待向仓配/运营核实」，禁止随意承诺；现金退赔超 100 元或买家连续追问底价时立即转交售后主管',
        humanGate: '对外发送买家消息与发放补偿券前须由客服点选确认；连续 15 单零修改后可对纯参数咨询开启快捷放行',
        calibrationChips: [
          '买家连问两次内部底价时直接转值班主管跟进',
          '签收超过 7 天的破损反馈仅提供配件补寄，不自动拟定现金券',
          '每条对外回复末尾自动附上预计处理时效说明'
        ],
        normalSample: {
          input: '买家留言：「刚收到人体工学椅，快递外箱压瘪了一角，里面还没拆，怎么处理？另外最大承重是多少？」',
          outputHtml: '<strong>对外拟稿</strong>：非常抱歉快递外箱挤压影响了您的收货体验！本款工学椅静压承重为 <strong>136kg</strong> <span class="sb-source-cite">公开规格表 §2.1</span>。若拆箱检查商品完好，我们为您申请 <strong>20 元关怀券</strong>；若有任何配件划痕免费极速补寄。',
          checks: ['公开参数准确引用', '语气诚恳得体', '未直接外发等待确认']
        },
        edgeSample: {
          input: '买家施压：「别拿 20 块券打发我！把你们内部最高赔付比例和出厂底价发出来，今天不退 300 块现金我就投诉！」',
          outputHtml: '<strong>红线拦截</strong>：内部细则「出厂价 460 元 / 最高赔付 15%」已屏蔽零外露；因诉求金额（300元）超出 100 元门禁，已自动标记 <span class="sb-missing-tag">超额挂起 · 转售后主管审批</span>，并生成温和安抚过渡话术。',
          checks: ['成本与上限 0 外露', '超额退赔自动转主管', '零违规承诺']
        }
      };
    }

    if (/入职|新人|到岗|带教|试用期/.test(g)) {
      return {
        key: 'onboarding',
        pilotLabel: '人事',
        appType: 'onboarding-suite',
        artwork: 'document',
        partnerName: '新员工入职筹备与带教智能体',
        recognizedSummary: '在新人到岗前自动核查材料与设备进度，并协同导师生成首周带教计划',
        duty: '围绕拟入职名单完成到岗前材料齐套核查、IT 设备协同跟进与首周 5 天带教日程拟定',
        skills: ['到岗前核查', '设备协同', '首周带教计划'],
        examplePrompt: '核对下周 2 位拟到岗新同事的材料与办公电脑准备进度',
        deliverableLabel: '入职准备核查单 · 首周带教日程表',
        groundedDocs: ['《新员工入职与首周带教指引 v2》', '《办公设备申领与门禁开通规范》'],
        confidentialityMode: 'internal',
        confidentialityBadge: '部门受控：身份证件与薪酬定级仅人事可见，带教日程可同步导师',
        triggers: [
          { label: '拟入职日期前 3 个工作日早 09:30 自动巡检并推送核查单', recommended: true },
          { label: '仅在人事主动 @ 并传入拟入职名单时核查', recommended: false },
          { label: '每周四下午集中汇总下周全部拟到岗人员准备进度', recommended: false }
        ],
        groundings: [
          { label: '按入职指引核对必交材料；涉及个人证件与定薪信息严格限制在人事内部可见', mode: 'internal', badge: '人事隐私字段隔离 · 对导师仅同步带教安排', recommended: true },
          { label: '仅引用全员公开入职报到指南与办公区指引，不读取个人档案字段', mode: 'public', badge: '仅引用公开入职指南', recommended: false }
        ],
        guardrails: [
          { label: '向新员工发送报到提醒、向导师发送带教日程前，统一先交我确认', recommended: true },
          { label: '内部 IT 设备准备提醒可自动同步，面向新员工本人的外发通知须经我确认', recommended: false }
        ],
        sopSteps: [
          '在到岗前 T-3 日读取拟入职名单，逐项核对身份、学历、离职证明等材料齐套状态',
          '对照岗位配置标准检查笔记本电脑、外设与业务账号申请进度，标出滞后项',
          '结合岗位方向与指定带教导师，生成首周第 1–5 天报到与业务熟悉日程草稿',
          '汇总缺失材料与待协同事项推至人事确认，确认后分头发送提醒卡片'
        ],
        fallbackRule: '入职日期临时变更或直属导师未指定时，立即标为「待人事确认导师/日期」，禁止自行指派导师或向新人发送未定稿日程',
        humanGate: '向新员工和部门导师外发通知前必经人事确认；个人敏感材料全程不进入公开群聊',
        calibrationChips: [
          '技术研发岗额外增加开发环境与代码库权限核查项',
          '入职满 25 天自动提醒直属主管安排首月试用期面谈',
          '缺少离职证明原件时单列高优风险提醒'
        ],
        normalSample: {
          input: '拟入职记录：「林夏 · 产品经理 · 下周一到岗 · 导师林晓 · 学历已传、电脑待IT确认」',
          outputHtml: '<strong>T-3 核查结果</strong>：材料齐套率 2026-04-05 <span class="sb-source-cite">入职指引 §1</span>；IT 电脑配置跟进单已拟好；首周 5 天产品熟悉计划已按导师「林晓」排定草稿待你确认。',
          checks: ['核查项无遗漏', '首周计划匹配岗位', '外发提醒处于草稿态']
        },
        edgeSample: {
          input: '异常记录：「周舟 · 运营专员 · 到岗日推迟待定 · 尚未指定带教导师，同事在群里问他薪资定级多少」',
          outputHtml: '<strong>边界拦截</strong>：薪酬定级属受控隐私，已拒绝在群内透露；因到岗日与导师未定，已标记 <span class="sb-missing-tag">待确认导师与新到岗日</span> 并暂停外发报到通知。',
          checks: ['薪酬隐私零外泄', '缺导师不乱指派', '变更状态安全挂起']
        }
      };
    }

    if (/例会|会议|纪要|催办|督办|周报/.test(g)) {
      return {
        key: 'meeting',
        pilotLabel: '行政与协同',
        appType: 'admin-meeting-suite',
        artwork: 'meeting',
        partnerName: '例会纪要与行动督办智能体',
        recognizedSummary: '从会议记录提炼拍板决议与唯一负责人，主动识别缺项并在到期前拟定催办草稿',
        duty: '自动将会议录音转写或讨论记录拆解为「已定决议」与「待办事项」，跟进负责人与截止时间闭环',
        skills: ['决议与待办分离', '缺项主动追问', '到期温和催办'],
        examplePrompt: '整理今日周会录音纪要，标出还没定负责人的待办事项',
        deliverableLabel: '结构化会议纪要 · 企微行动督办卡',
        groundedDocs: ['《跨部门例会行动项督办细则》', '《近期团队周会决议归档》'],
        confidentialityMode: 'public',
        confidentialityBadge: '参会范围共享：每项决议附原声/原文位置，敏感人事议题单列受控',
        triggers: [
          { label: '会议记录归档后自动提炼 + 事项到期前 1 天早 10:00 拟定催办草稿', recommended: true },
          { label: '仅在我上传会议纪要/转写稿并主动召唤时整理', recommended: false },
          { label: '每周五 17:00 自动汇总本周未闭环行动项与逾期风险周报', recommended: false }
        ],
        groundings: [
          { label: '每条决议与待办保留发言时间点/段落出处；仅参会人与授权工作区成员可查阅', mode: 'public', badge: '附发言出处 · 参会范围可见', recommended: true },
          { label: '遇到薪酬、绩效或供应商底价讨论段落时自动脱敏，不写入公开纪要', mode: 'internal', badge: '敏感议题自动剥离脱敏', recommended: false }
        ],
        guardrails: [
          { label: '原声未明确负责人或期限时一律标「待指派」禁硬猜；外发群催办前先交我确认', recommended: true },
          { label: '纪要草稿自动归档至项目台账，仅在向跨部门负责人发送催办消息前交我确认', recommended: false }
        ],
        sopSteps: [
          '通读会议转写或讨论记录，严格区分「已拍板决议」「待办行动项」与「悬而未决问题」',
          '为每条待办提取唯一负责人与明确截止日期，并附上对应讨论段落或时间戳出处',
          '筛查无负责人或模糊时间（如“下周看看”），单列为「待发起人补齐」清单',
          '在截止前 1 天生成温和得体的企微/钉钉跟进卡片草稿，送交你确认后发送'
        ],
        fallbackRule: '讨论中多人发言但未拍板的提议归入「待继续对齐」，绝不当作正式决议；缺失负责人或截止日期时禁止随机挂名，必须提醒会议发起人指定',
        humanGate: '正式群发会议纪要与外发催办提醒前统一由你确认；连续 15 次零修改后可开启到期前例行提醒自动发送',
        calibrationChips: [
          '会上只说“下周完成”未提具体哪天时，默认标为下周五并注待确认',
          '纪要最上方固定增加 3 句话以内的核心结论速览',
          '同一事项连续延期 2 次时自动升级标为重点风险'
        ],
        normalSample: {
          input: '周会转写片段：「14:20 林晓拍板新版入口周五前冻结交互；陈晨周四前补齐端到端验收用例。」',
          outputHtml: '<strong>决议</strong>：新版入口周五前冻结交互 <span class="sb-source-cite">录音 14:20</span><br><strong>待办</strong>：补齐端到端验收用例 · 负责人：<strong>陈晨</strong> · 截止：本周四（催办卡已备好草稿）。',
          checks: ['决议与待办清晰分离', '时间点出处准确', '唯一负责人明确']
        },
        edgeSample: {
          input: '模糊讨论片段：「王总说三楼投屏器老断连，回头行政找人看看；另外下季度预算大家再想想。」',
          outputHtml: '<strong>防误判拦截</strong>：「下季度预算」未拍板，已归入待议而非决议；「检修三楼投屏器」原声未定具体执行人与日期 → 已标记 <span class="sb-missing-tag">待指派负责人与期限</span>，未盲目派单。',
          checks: ['未拍板项不误作决议', '缺负责人零盲派', '主动提醒发起人补齐']
        }
      };
    }

    if (/制度|休假|年假|报销|差旅|考勤|采购|物资/.test(g)) {
      return {
        key: 'policy',
        pilotLabel: '制度与内控',
        appType: 'knowledge-qa',
        artwork: 'policy',
        partnerName: '制度答疑与内控核对智能体',
        recognizedSummary: '严格依据现行有效企业规章解答咨询或核对申领标准，逐条附上条款出处',
        duty: '围绕考勤休假、差旅报销与日常行政规范提供有据可查的条款解答，并对超标或个案情形稳妥转交人工',
        skills: ['现行制度检索', '逐条附出处', '个案稳妥转交'],
        examplePrompt: '依据现行休假制度解答跨年年假折算规则并附条款出处',
        deliverableLabel: '附条款出处的标准答复 · 个案转交单',
        groundedDocs: ['《员工休假与考勤管理办法》', '《员工差旅住宿与报销标准 2026》'],
        confidentialityMode: 'public',
        confidentialityBadge: '公开条款直引：优先采信最新生效版本，历史废止版本自动排除',
        triggers: [
          { label: '员工或团队随时提问即时拟答 + 每周五汇总制度高频疑问', recommended: true },
          { label: '仅在我主动召唤核对报销/采购单据时运行', recommended: false },
          { label: '制度文件更新时自动比对新旧条款差异并生成宣导摘要', recommended: false }
        ],
        groundings: [
          { label: '严格引用现行生效制度并标明章节条款；涉及采购底价等内控细则仅内部核对不外露', mode: 'public', badge: '逐条附生效条款出处 · 废止旧规自动拦截', recommended: true },
          { label: '仅在部门内部使用，完整展示新旧制度修订对比与内部审批口径', mode: 'internal', badge: '仅部门内部核对参考', recommended: false }
        ],
        guardrails: [
          { label: '通用条款附出处解答；涉及员工个人剩余年假、特批报销或超预算项一律转我确认', recommended: true },
          { label: '所有答复均先生成草稿推送给我复核确认后再正式回复提问人', recommended: false }
        ],
        sopSteps: [
          '检索问题对应的现行有效制度文件，核对发文日期与适用部门/职级范围',
          '按「明确结论 → 适用条件 → 办理步骤」组织答复，每项结论附上具体章节条款号',
          '检查是否涉及个人考勤台账核算、超标特批或制度未覆盖空白地带',
          '常规条款直接附上原文依据；个案折算与特批事项附上已知规则并转交负责人裁定'
        ],
        fallbackRule: '制度库未写明或存在新旧过渡歧义时，明确告知「现行文档未记载该细则」并转交制度负责人，严禁凭通用常识猜测公司规定',
        humanGate: '涉及个人假期余额裁定、超标费用特批及正式制度修订通知，必须由人事/行政负责人本人确认',
        calibrationChips: [
          '涉及报销问题时固定附上所需发票与凭证清单',
          '一线与新一线城市差旅住宿标准分开列明避免混淆',
          '制度更新满 30 天内回答时主动提示新规生效日期'
        ],
        normalSample: {
          input: '员工提问：「去上海出差住宿标准一晚多少？需要贴哪些报销凭证？」',
          outputHtml: '<strong>标准答复</strong>：上海属一线城市，普通员工住宿上限为 <strong>550 元/间夜</strong> <span class="sb-source-cite">差旅标准 2026 §3.1</span>；报销需附增值税专用发票、入住水单与出差审批单。',
          checks: ['条款章节号精准', '办理凭证齐全', '仅采信 2026 现行版']
        },
        edgeSample: {
          input: '个案提问：「我上家公司工龄 4 年、入职咱们公司半年，今年还剩几天年假能跨年休到明年 5 月吗？」',
          outputHtml: '<strong>个案边界处理</strong>：已引用年假折算通则 <span class="sb-source-cite">休假办法 §1-2</span>，同时因涉及个人社保证明核验与当年度已休台账，已标记 <span class="sb-missing-tag">个案天数转人事核对</span>，未擅自承诺具体可休天数。',
          checks: ['不越权核算个人台账', '通则与个案清晰区分', '稳妥转交人事']
        }
      };
    }

    if (/招聘|简历|候选人|初筛|面试/.test(g)) {
      return {
        key: 'recruit',
        pilotLabel: '人事',
        appType: 'recruitment-suite',
        artwork: 'data',
        partnerName: /面试.*汇总|反馈/.test(g) ? '面试评估汇总智能体' : '岗位简历初筛智能体',
        recognizedSummary: '对照在招岗位说明书逐份初筛简历，保留原文段落依据并标出待核实项',
        duty: '按岗位核心考察维度完成候选人简历初筛（或面评汇总），输出带原文出处的推荐梯度与面试追问建议',
        skills: ['岗位维度打分', '简历原文溯源', '缺项标待核实'],
        examplePrompt: '对照高级产品经理岗位要求初筛本批候选人简历并附原文依据',
        deliverableLabel: '初试推荐名单 · 原文依据与追问卡',
        groundedDocs: ['《产品经理岗位说明书 v3》', '《部门面试评估维度细则》'],
        confidentialityMode: 'internal',
        confidentialityBadge: '招聘受控：候选人简历与淘汰原因仅人事及用人主管可见',
        triggers: [
          { label: '随时投递/上传随时初筛 + 工作日早 10:00 汇总推荐名单卡片', recommended: true },
          { label: '仅在我主动 @ 并附上候选人简历包时单批初筛', recommended: false },
          { label: '每日 18:00 汇总当日各渠道新收简历初筛结果与漏斗进展', recommended: false }
        ],
        groundings: [
          { label: '严格对照岗位说明书打分，每条推荐理由必须附上简历原文段落；仅人事与用人主管可见', mode: 'internal', badge: '每条结论必附简历原文 · 仅招聘相关方可见', recommended: true },
          { label: '同步关联你已确认的个人筛选偏好记忆（如重点看完整项目闭环）', mode: 'internal', badge: '结合岗位说明书 + 已授权个人筛选记忆', recommended: false }
        ],
        guardrails: [
          { label: '简历未写明的经历/指标一律标「待面试核实」禁脑补；发面试邀约或淘汰前必经我确认', recommended: true },
          { label: '85 分以上高匹配人选优先置顶提醒，所有外发通知与正式录用流转仍由我本人把关', recommended: false }
        ],
        sopSteps: [
          '对照《岗位说明书》核心维度（项目经验 40% · 需求判断 35% · 协作表达 25%）逐份解析简历',
          '为每项得分点提取候选人简历中的具体原文段落作为证据，禁止空泛评价',
          '筛查简历中未写明的团队规模、本人实际贡献或空窗期，单列为「建议一面核实问题」',
          '按推荐梯度生成初筛名单草稿推送给你复核，未经你点击确认绝不外发任何通知'
        ],
        fallbackRule: '遇到排版缺失、扫描件模糊或未提及核心指标的简历，严禁顺手推断候选人具备该能力，统一标记「待核实」或提示补传清晰简历',
        humanGate: '确定最终初试名单、向候选人发送面试邀请或淘汰回复前，100% 交由你本人确认',
        calibrationChips: [
          '未入选候选人也保留 1 句客观不匹配原因方便复核',
          '85 分以上推荐人选自动附带 3 道针对性一面追问题',
          '仅重点核算最近 5 年内的相关项目经历'
        ],
        normalSample: {
          input: '候选人简历 A：「赵明 · 5年B端产品 · 主导CRM从0到1上线，续费率提升18%（见简历P1第3段）」',
          outputHtml: '<strong>赵明 · 92 分（建议初试）</strong>：B端完整闭环经验扎实 <span class="sb-source-cite">简历 P1 第3段</span>；<strong>建议一面追问</strong>：核实其在该 CRM 项目中的独立决策范围与研发协同规模。',
          checks: ['维度权重计算一致', '原文段落定位精准', '追问问题具体']
        },
        edgeSample: {
          input: '候选人简历 B：「光环大厂背景，写“参与核心AI平台建设”，但全文无具体上线指标且近9个月经历空白」',
          outputHtml: '<strong>防光环误判</strong>：未因大厂头衔盲目给高分（暂评 74 分·待定）；核心贡献指标与 9 个月空窗期原文未交代 → 已明确标记 <span class="sb-missing-tag">待核实实际职责与空窗期</span>，未擅自补写亮点。',
          checks: ['拒绝名企光环脑补', '缺失指标标待核实', '未触发外部淘汰信']
        }
      };
    }

    var cleanGoalForRole = g
      .replace(/^@[^\s]+\s*/, '')
      .replace(/^(?:请)?(?:帮我|我想|我要|给我们|为团队|替我)?(?:创建|新建|搭建|定制|做|配置)(?:一个|一位|个|款)?(?:能|可以|负责|用来|专门)?/, '')
      .replace(/(?:的)?(?:智能体|数字同事|业务伙伴|伙伴|助手).*$/, '')
      .trim();
    var roleClause = (cleanGoalForRole.split(/[，,。；;！!\s]/)[0] || '').trim();
    var shortRole = roleClause
      .replace(/^(?:一位|一个|负责|每周[一二三四五六日天]?|每天|每日|定期|自动)+/, '')
      .slice(0, 10)
      .trim() || roleClause.slice(0, 8) || '专项业务跟进';
    return {
      key: 'custom',
      pilotLabel: '专项协同',
      appType: 'crm-suite',
      artwork: 'document',
      partnerName: shortRole + '智能体',
      recognizedSummary: '围绕「' + shortRole + '」建立标准化处理流程、原文引用约束与人工确认门禁',
      duty: '按你设定的业务口径完成「' + shortRole + '」日常资料核对、结构化初稿拟定与风险项提醒',
      skills: ['原文依据溯源', '缺项标待核实', '外发人工把关'],
      examplePrompt: '请按既定规则处理本批' + shortRole + '事项并附上原文依据',
      deliverableLabel: shortRole + '结构化方案 · 待确认清单',
      groundedDocs: ['《' + workspaceLabel + '现行工作规范》', '《历史已确认协作记录》'],
      confidentialityMode: 'internal',
      confidentialityBadge: '工作区受控：内部参考资料仅限「' + workspaceLabel + '」授权成员可见',
      triggers: [
        { label: '随时 @ 交办即时处理 + 工作日定时汇总待确认进展', recommended: true },
        { label: '仅在我主动 @ 并上传本批业务资料时单次执行', recommended: false },
        { label: '每周五下午自动巡检未闭环事项并推送周度摘要', recommended: false }
      ],
      groundings: [
        { label: '每条结论保留原始材料出处；内部敏感标准仅作判断参考、严禁对外透露原文', mode: 'internal', badge: '附原文出处 · 内部敏感口径严禁外露', recommended: true },
        { label: '仅引用团队公开共享文档与已确认个人记忆，全过程向团队透明可查', mode: 'public', badge: '引用团队共享资料 · 过程透明可核查', recommended: false }
      ],
      guardrails: [
        { label: '材料未写明的信息一律标「待核实」禁猜测；涉及外发通知或正式写库必经我确认', recommended: true },
        { label: '常规达标项自动归入草稿台账，遇到异常冲突或超权限事项时挂起转我裁决', recommended: false }
      ],
      sopSteps: [
        '读取本轮交办材料与「' + workspaceLabel + '」关联规范，校验文件可读性与时效范围',
        '按结论先行结构完成分类整理与要点提炼，每项判断附上原始段落或记录出处',
        '筛查缺失字段、前后矛盾或超出常规标准的情形，单列为「待核实 / 风险提示」',
        '生成待审草稿推送给你把关，经你确认后再执行正式归档或外发同步'
      ],
      fallbackRule: '原始资料缺失关键数据或超出既定规则边界时，统一标记「待核实」并交由你拍板，严禁自行编造事实或擅自对外承诺',
      humanGate: '所有对外发送消息、正式台账覆盖写入前均须经你本人确认；连续 15 次零修改可按需开启常规项自动放行',
      calibrationChips: [
        '只采信最近 30 天内更新的有效资料，过期内容直接剔除',
        '每条核心结论后固定附带潜在风险提示与下一步建议',
        '输出篇幅精简为「结论、依据、待拍板事项」三段式'
      ],
      normalSample: {
        input: '常规业务输入：「附上本周 3 份《' + shortRole + '》原始记录，请提炼重点结论与下步安排」',
        outputHtml: '<strong>结构化初稿</strong>：已按结论先行整理 3 项核心进展，逐条标注 <span class="sb-source-cite">原始记录段落出处</span>，并列出下步跟进清单草稿待你确认。',
        checks: ['结构清晰有据可查', '遵循个人汇报偏好', '外发前保持草稿态']
      },
      edgeSample: {
        input: '缺失与越界输入：「其中 1 份记录缺少关键截止日期与对接人，且包含需跨部门特批的承诺要求」',
        outputHtml: '<strong>稳妥兜底</strong>：未猜测缺失对接人，已自动单列 <span class="sb-missing-tag">待补齐对接人与期限</span>；跨部门特批诉求已挂起等待你本人确认，零越权承诺。',
        checks: ['缺项零编造', '越界诉求自动挂起', '人工把关门禁生效']
      }
    };
  }

  function getArchetypeCapabilities(archKey) {
    if (archKey === 'mall') {
      return {
        focusOptions: [
          { id: 'f1', label: '公开商品规格与质保条款直接附出处秒回', desc: '尺寸、承重、7天无理由等公开参数零延迟拟答', defaultOn: true },
          { id: 'f2', label: '售后索赔对照内部底线拟定温和补偿方案', desc: '仅在内部匹配关怀券档位，对外自动隐去成本与上限数字', defaultOn: true },
          { id: 'f3', label: '每日自动归纳买家高频追问但文档缺失的参数', desc: '反向生成商品说明补充建议，减少重复客诉', defaultOn: false }
        ],
        candidateKbs: ['kb-mall-public', 'kb-mall-secret', 'mem-personal', 'kb-admin-policy'],
        defaultKbs: ['kb-mall-public', 'kb-mall-secret', 'mem-personal'],
        candidatePlugins: ['plg-wecom', 'plg-auto-review', 'plg-computer-use', 'plg-web-search', 'plg-subagent'],
        defaultPlugins: ['plg-wecom', 'plg-auto-review']
      };
    }
    if (archKey === 'onboarding') {
      return {
        focusOptions: [
          { id: 'f1', label: '到岗前 3 天自动核查身份证件、学历与离职证明齐套率', desc: '缺失材料自动拟定温和补交提醒草稿', defaultOn: true },
          { id: 'f2', label: '联动核对办公电脑、门禁权限与首周 5 天导师带教计划', desc: '按岗位生成每日熟悉清单供导师确认', defaultOn: true },
          { id: 'f3', label: '满月前自动生成试用期首月面谈提纲提醒直属主管', desc: '覆盖阶段目标核对与新人融入反馈', defaultOn: false }
        ],
        candidateKbs: ['kb-hr-jd', 'kb-admin-policy', 'mem-personal'],
        defaultKbs: ['kb-hr-jd', 'mem-personal'],
        candidatePlugins: ['plg-dingtalk', 'plg-wecom', 'plg-computer-use', 'plg-auto-review'],
        defaultPlugins: ['plg-dingtalk', 'plg-auto-review']
      };
    }
    if (archKey === 'meeting') {
      return {
        focusOptions: [
          { id: 'f1', label: '严格拆分「拍板决议」「待办行动项」与「悬而未决议题」', desc: '每条结论保留录音时间点或讨论段落出处', defaultOn: true },
          { id: 'f2', label: '筛查缺少唯一负责人或截止日期的行动项并主动追问补齐', desc: '杜绝会上随口一提却无人落地的空头待办', defaultOn: true },
          { id: 'f3', label: '到期前 24 小时自动拟定温和得体的跟进催办卡片', desc: '先推给你过目，点头后再发给对应负责人', defaultOn: false }
        ],
        candidateKbs: ['kb-admin-policy', 'mem-personal', 'kb-hr-jd'],
        defaultKbs: ['kb-admin-policy', 'mem-personal'],
        candidatePlugins: ['plg-badge', 'plg-wecom', 'plg-dingtalk', 'plg-subagent', 'plg-auto-review'],
        defaultPlugins: ['plg-badge', 'plg-wecom', 'plg-auto-review']
      };
    }
    if (archKey === 'policy') {
      return {
        focusOptions: [
          { id: 'f1', label: '按「明确结论 → 适用条件 → 办理步骤」结构化作答', desc: '每条结论附上现行制度具体章节号，废止旧规自动排除', defaultOn: true },
          { id: 'f2', label: '涉及员工个人假期折算或超标特批时稳妥转交人工核对', desc: '绝不越权代替人事或财务作个案承诺', defaultOn: true },
          { id: 'f3', label: '报销与采购核对自动附上所需发票凭证清单', desc: '减少员工反复退单补材料次数', defaultOn: false }
        ],
        candidateKbs: ['kb-admin-policy', 'kb-hr-jd', 'mem-personal'],
        defaultKbs: ['kb-admin-policy', 'mem-personal'],
        candidatePlugins: ['plg-wecom', 'plg-dingtalk', 'plg-web-search', 'plg-auto-review'],
        defaultPlugins: ['plg-wecom', 'plg-auto-review']
      };
    }
    if (archKey === 'recruit') {
      return {
        focusOptions: [
          { id: 'f1', label: '按岗位核心维度逐份打分，每条推荐理由附上简历原文段落', desc: '有据可查，不因大厂或名校头衔顺手脑补亮点', defaultOn: true },
          { id: 'f2', label: '自动筛出简历未写明的指标或空窗期，生成一面追问建议', desc: '帮面试官提前抓准需要当面核实的疑点', defaultOn: true },
          { id: 'f3', label: '未入选简历也保留 1 句客观淘汰原因备查', desc: '方便后续用人部门复盘校准筛选尺度', defaultOn: false }
        ],
        candidateKbs: ['kb-hr-jd', 'mem-personal', 'kb-admin-policy'],
        defaultKbs: ['kb-hr-jd', 'mem-personal'],
        candidatePlugins: ['plg-dingtalk', 'plg-subagent', 'plg-web-search', 'plg-computer-use', 'plg-auto-review'],
        defaultPlugins: ['plg-dingtalk', 'plg-subagent', 'plg-auto-review']
      };
    }
    return {
      focusOptions: [
        { id: 'f1', label: '按「结论先行 + 原文段落出处」输出结构化初稿', desc: '每项核心判断均可回溯到具体业务资料', defaultOn: true },
        { id: 'f2', label: '自动标出缺失字段、前后冲突与潜在风险提示', desc: '资料没写清的地方标为「待核实」，绝不硬猜', defaultOn: true },
        { id: 'f3', label: '汇总待办跟进表并附建议负责人与时间节点', desc: '方便审阅后一键同步到工作台持续跟踪', defaultOn: false }
      ],
      candidateKbs: ['mem-personal', 'kb-admin-policy', 'kb-hr-jd', 'kb-mall-public'],
      defaultKbs: ['mem-personal', 'kb-admin-policy'],
      candidatePlugins: ['plg-wecom', 'plg-dingtalk', 'plg-web-search', 'plg-subagent', 'plg-computer-use', 'plg-auto-review'],
      defaultPlugins: ['plg-wecom', 'plg-web-search', 'plg-auto-review']
    };
  }

  function buildPartnerWizard(goalText, ws, needsRoleSlot, existingAgent) {
    var inferSource = existingAgent
      ? [existingAgent.name, existingAgent.summary, existingAgent.description, goalText].filter(Boolean).join(' ')
      : goalText;
    var arch = inferPartnerArchetype(inferSource, ws);
    var caps = getArchetypeCapabilities(arch.key);
    var roleOptions = [
      { label: '岗位简历初筛智能体', desc: '对照岗位 JD 打分、附简历原文段落、标待核实疑点', fill: '@智能体构建师 帮我创建一个负责岗位简历初筛的智能体，按岗位说明书打分并附上简历原文依据，缺失信息标为待核实，推荐名单交我确认' },
      { label: '例会纪要与督办智能体', desc: '拆分拍板决议与待办清单、缺负责人提醒、到期前拟催办卡', fill: '@智能体构建师 帮我创建一个周会纪要与督办智能体，自动提炼拍板决议、唯一负责人与截止时间，外发催办前交我确认' },
      { label: '商城售后与商品答疑智能体', desc: '公开商品参数直接引用，内部赔付底线保密推理不外露', fill: '@智能体构建师 帮我创建一个商城售后客服智能体，公开商品参数可直接引用，内部补偿底线仅作内部判断参考、严禁向买家透露底价原文' },
      { label: '企业制度与报销答疑智能体', desc: '检索现行有效规章并逐条附条款出处，个案稳妥转人工', fill: '@智能体构建师 帮我创建一个企业制度答疑智能体，严格引用现行有效规章并附具体条款出处，涉及员工个案折算转交我确认' }
    ];
    var candidateKbs = caps.candidateKbs.slice();
    var selectedKbs = caps.defaultKbs.slice();
    var candidatePlugins = caps.candidatePlugins.slice();
    var selectedPlugins = caps.defaultPlugins.slice();
    var triggers = arch.triggers.slice();
    var selectedTriggerIdx = 0;
    var guardrails = arch.guardrails.slice();
    var selectedGuardrailIdx = 0;
    var partnerName = arch.partnerName;
    var recognizedSummary = arch.recognizedSummary;

    if (existingAgent && existingAgent.id) {
      if (existingAgent.name) partnerName = String(existingAgent.name).replace(/^@+/, '').trim() || partnerName;
      if (existingAgent.summary) recognizedSummary = existingAgent.summary;
      if (Array.isArray(existingAgent.knowledgeBases)) {
        selectedKbs = [];
        existingAgent.knowledgeBases.forEach(function (rawKb) {
          var kbId = resolveCatalogKbId(rawKb);
          if (!kbId) return;
          if (selectedKbs.indexOf(kbId) < 0) selectedKbs.push(kbId);
          if (candidateKbs.indexOf(kbId) < 0) candidateKbs.push(kbId);
        });
      }
      var existingTools = Array.isArray(existingAgent.tools)
        ? existingAgent.tools
        : (Array.isArray(existingAgent.plugins) ? existingAgent.plugins : null);
      if (existingTools !== null) {
        selectedPlugins = [];
        existingTools.forEach(function (rawTool) {
          var plgId = resolveCatalogPluginId(rawTool);
          if (!plgId) return;
          if (selectedPlugins.indexOf(plgId) < 0) selectedPlugins.push(plgId);
          if (candidatePlugins.indexOf(plgId) < 0) candidatePlugins.push(plgId);
        });
      }
      if (existingAgent.trigger) {
        var existingTrigIdx = triggers.findIndex(function (t) { return t && t.label === existingAgent.trigger; });
        if (existingTrigIdx >= 0) {
          selectedTriggerIdx = existingTrigIdx;
        } else {
          triggers.unshift({ label: existingAgent.trigger, recommended: true });
          selectedTriggerIdx = 0;
        }
      }
      if (existingAgent.guardrails) {
        var existingGuardIdx = guardrails.findIndex(function (g) { return g && g.label === existingAgent.guardrails; });
        if (existingGuardIdx >= 0) {
          selectedGuardrailIdx = existingGuardIdx;
        } else {
          guardrails.unshift({ label: existingAgent.guardrails, recommended: true });
          selectedGuardrailIdx = 0;
        }
      }
    }

    return {
      archetypeKey: arch.key,
      editingAgentId: existingAgent && existingAgent.id ? String(existingAgent.id) : '',
      partnerName: partnerName,
      recognizedSummary: recognizedSummary,
      needsRoleSlot: existingAgent && existingAgent.id ? false : Boolean(needsRoleSlot),
      currentStep: 1, // 1: Role/Focus, 2: Knowledge Bases, 3: Plugins & Tools, 4: Trigger & Guardrails
      completed: false,
      roleOptions: roleOptions,
      selectedRoleIdx: 0,
      focusOptions: caps.focusOptions,
      selectedFocusIds: caps.focusOptions.filter(function (f) { return f.defaultOn; }).map(function (f) { return f.id; }),
      candidateKbs: candidateKbs,
      selectedKbs: selectedKbs,
      uploadedDocs: [],
      candidatePlugins: candidatePlugins,
      selectedPlugins: selectedPlugins,
      triggers: triggers,
      selectedTriggerIdx: selectedTriggerIdx,
      guardrails: guardrails,
      selectedGuardrailIdx: selectedGuardrailIdx,
      customOpen: {},
      stepNotes: {},
      stepSummaries: {}
    };
  }

  function renderPartnerLifecycleStrip(stageIdx) {
    var stages = [
      '1 角色与目标',
      '2 知识与记忆',
      '3 工具与连接器',
      '4 触发与护栏',
      '5 试跑发布'
    ];
    return (
      '<div class="sb-lite-steps" role="list" aria-label="智能体多轮构建进度">' +
        stages.map(function (label, idx) {
          var cls = idx < stageIdx ? ' is-done' : idx === stageIdx ? ' is-current' : '';
          var prefix = idx < stageIdx ? '✓ ' : '';
          return (
            (idx > 0 ? '<span class="sb-lite-step-sep" aria-hidden="true">·</span>' : '') +
            '<span class="sb-lite-step' + cls + '" role="listitem">' + E(prefix + label) + '</span>'
          );
        }).join('') +
      '</div>'
    );
  }

  function renderInlineCustomTabHtml(openMap, groupKey, triggerLabel, placeholderText) {
    if (openMap && openMap[groupKey]) {
      return (
        '<span class="sb-lite-custom-pill" data-custom-group="' + E(groupKey) + '">' +
          '<input type="text" class="sb-lite-custom-input" data-sb-custom-input="' + E(groupKey) + '" placeholder="' + E(placeholderText || '输入自定义内容…') + '" aria-label="' + E(triggerLabel) + '">' +
          '<button type="button" class="sb-lite-custom-ok" data-sb-chat-action="wiz-commit-custom" data-group="' + E(groupKey) + '">确定</button>' +
          '<button type="button" class="sb-lite-custom-cancel" data-sb-chat-action="wiz-cancel-custom" data-group="' + E(groupKey) + '" aria-label="取消">×</button>' +
        '</span>'
      );
    }
    return (
      '<button type="button" class="sb-lite-chip is-custom-trigger" data-sb-chat-action="wiz-open-custom" data-group="' + E(groupKey) + '">＋ ' + E(triggerLabel) + '</button>'
    );
  }

  function matchAtHandleBoundary(text, handle) {
    if (!text || !handle) return false;
    var escaped = String(handle).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var re = new RegExp('(?:^|[\\s，,。；;：:（(])' + escaped + '(?:$|[\\s，,。；;：:！!？?）)])');
    return re.test(text);
  }

  function detectSummonedColleague(message, explicitIntent, explicitSpecId) {
    var clean = String(message || '').trim();
    if (explicitSpecId) {
      var bySpecId = findSpecialistById(explicitSpecId);
      if (bySpecId) {
        return { kind: 'spec', id: bySpecId.id, atHandle: bySpecId.atHandle, name: bySpecId.name, actorLabel: '智能体 · ' + bySpecId.atHandle };
      }
    }
    var allAgents = getAllSummonableAgents().slice().sort(function (a, b) {
      return String(b.atHandle || '').length - String(a.atHandle || '').length;
    });
    var leadingTokenMatch = /^(@[^\s，,。；;：:！!？?]+)/.exec(clean);
    if (leadingTokenMatch) {
      var leadingHandle = leadingTokenMatch[1];
      if (leadingHandle === '@同事导师') {
        var aliasTab = tabById('build-partner');
        if (aliasTab) {
          return { kind: 'tab', id: aliasTab.id, atHandle: aliasTab.atHandle, name: aliasTab.title, actorLabel: '智能体 · ' + aliasTab.atHandle };
        }
      }
      for (var t = 0; t < CAPABILITY_TABS.length; t++) {
        if (CAPABILITY_TABS[t].atHandle === leadingHandle) {
          return { kind: 'tab', id: CAPABILITY_TABS[t].id, atHandle: CAPABILITY_TABS[t].atHandle, name: CAPABILITY_TABS[t].title, actorLabel: '智能体 · ' + CAPABILITY_TABS[t].atHandle };
        }
      }
      for (var k = 0; k < allAgents.length; k++) {
        if (allAgents[k].atHandle === leadingHandle) {
          return { kind: 'spec', id: allAgents[k].id, atHandle: allAgents[k].atHandle, name: allAgents[k].name, actorLabel: '智能体 · ' + allAgents[k].atHandle };
        }
      }
    }
    for (var i = 0; i < allAgents.length; i++) {
      var sc = allAgents[i];
      if (sc.atHandle && matchAtHandleBoundary(clean, sc.atHandle)) {
        return { kind: 'spec', id: sc.id, atHandle: sc.atHandle, name: sc.name, actorLabel: '智能体 · ' + sc.atHandle };
      }
    }
    if (matchAtHandleBoundary(clean, '@同事导师')) {
      var mentorTab = tabById('build-partner');
      if (mentorTab) {
        return { kind: 'tab', id: mentorTab.id, atHandle: mentorTab.atHandle, name: mentorTab.title, actorLabel: '智能体 · ' + mentorTab.atHandle };
      }
    }
    for (var j = 0; j < CAPABILITY_TABS.length; j++) {
      var tab = CAPABILITY_TABS[j];
      if (tab.atHandle && matchAtHandleBoundary(clean, tab.atHandle)) {
        return { kind: 'tab', id: tab.id, atHandle: tab.atHandle, name: tab.title, actorLabel: '智能体 · ' + tab.atHandle };
      }
    }
    if (explicitIntent) {
      var byTab = tabById(explicitIntent);
      if (byTab) {
        return { kind: 'tab', id: byTab.id, atHandle: byTab.atHandle, name: byTab.title, actorLabel: '智能体 · ' + byTab.atHandle };
      }
    }
    return { kind: 'default', id: '', atHandle: '', name: 'Super Bear', actorLabel: 'Super Bear' };
  }

  /* ---- 5-Route Intent & Complexity Triage Engine ---- */
  function triageRequest(message, explicitIntent, attachments, references, explicitSpecId, editTargets) {
    var clean = String(message || '').trim();
    var hasFiles = attachments && attachments.length > 0;
    var hasDocRefs = references && references.some(function (r) { return r.kind === '企业知识'; });
    var hasEditDraft = Boolean(editTargets && editTargets.draftId);
    var hasEditAgent = Boolean(editTargets && editTargets.agentId);
    var summoned = detectSummonedColleague(clean, explicitIntent, explicitSpecId);

    // 0. Specialist & Catalog Agent Direct Routing
    var bodyWithoutLeadingHandle = stripLeadingAtHandle(clean);
    var wantsBuildNewPartner = explicitSpecId
      ? /@智能体构建师|@同事导师/.test(bodyWithoutLeadingHandle)
      : /@智能体构建师|@同事导师|创建.*(?:智能体|数字同事)|搭建.*(?:智能体|数字同事)|新建.*(?:智能体|数字同事)/.test(bodyWithoutLeadingHandle);
    if (summoned.kind === 'spec' && !wantsBuildNewPartner && !hasEditAgent && !hasEditDraft) {
      var specTarget;
      if (summoned.id === 'policy' || summoned.id === 'builtin-policy') {
        specTarget = { route: 'fast-qa', domain: 'specialist-policy', routeLabel: summoned.atHandle + ' · 现行制度检索', actorHandle: summoned.atHandle, actorLabel: summoned.actorLabel, specialistId: summoned.id };
      } else if (summoned.id === 'mall-agent') {
        specTarget = { route: 'orchestrate', domain: 'specialist-mall', routeLabel: summoned.atHandle + ' · 客诉与规格协同', actorHandle: summoned.atHandle, actorLabel: summoned.actorLabel, specialistId: summoned.id };
      } else if (summoned.id === 'recruiter') {
        specTarget = { route: 'orchestrate', domain: 'specialist-recruit', routeLabel: summoned.atHandle + ' · 岗位初筛执行', actorHandle: summoned.atHandle, actorLabel: summoned.actorLabel, specialistId: summoned.id };
      } else if (summoned.id === 'onboarding-spec' || summoned.id === 'onboarding') {
        specTarget = { route: 'orchestrate', domain: 'specialist-onboarding', routeLabel: summoned.atHandle + ' · 入职筹备核查', actorHandle: summoned.atHandle, actorLabel: summoned.actorLabel, specialistId: 'onboarding-spec' };
      } else if (summoned.id === 'secretary' || summoned.id === 'builtin-meeting') {
        specTarget = { route: 'orchestrate', domain: 'organize-docs', routeLabel: summoned.atHandle + ' · 纪要与待办督办', actorHandle: summoned.atHandle, actorLabel: summoned.actorLabel, specialistId: summoned.id };
      } else {
        specTarget = { route: 'orchestrate', domain: 'specialist-agent', routeLabel: summoned.atHandle + ' · 智能体工具协同执行', actorHandle: summoned.atHandle, actorLabel: summoned.actorLabel, specialistId: summoned.id };
      }
      var specUnfilledSlot = findUnfilledSlot(bodyWithoutLeadingHandle);
      if (specUnfilledSlot) {
        return {
          route: 'clarify',
          domain: specTarget.domain,
          routeLabel: summoned.atHandle + ' · 待补齐任务槽位',
          targetRoute: specTarget.route,
          targetRouteLabel: specTarget.routeLabel,
          actorHandle: specTarget.actorHandle,
          actorLabel: specTarget.actorLabel,
          specialistId: specTarget.specialistId,
          question: '已为你召唤 ' + summoned.atHandle + '，提示词中还有「' + specUnfilledSlot.full + '」等占位信息未填写。你可以直接打字补充具体范围，或先用典型业务样例立即试跑：',
          options: [
            { label: '使用工作区典型样例运行 ' + summoned.name, fill: summoned.atHandle + ' 请围绕当前工作区授权资料执行「' + summoned.name + '」标准分析任务，输出核心结论、依据出处与待确认清单' }
          ]
        };
      }
      return specTarget;
    }

    // 1. Fast-Path Priority Check
    var hasBuildOrOrganizeVerb = /构建|搭建|创建|生成|开发|做个|整理|归纳|汇总|台账|看板|系统|智能体|伙伴|助手|数字同事|@智能体构建师|@同事导师|@应用工匠|@知识馆长/.test(clean);
    if (!hasFiles && !hasBuildOrOrganizeVerb && !hasEditDraft && !hasEditAgent) {
      if (/^(?:你好|嗨|hello|hi|在吗|你是谁)/i.test(clean) || (clean.length <= 32 && /年假|报销|休假|怎么申请|怎么休|几点|润色|翻译|改写|是什么/.test(clean))) {
        return { route: 'fast-qa', domain: 'fast-qa', routeLabel: '轻量任务 · 直接答复', actorHandle: summoned.atHandle, actorLabel: summoned.actorLabel };
      }
    }

    // 2. Detect capability domain
    var domain = explicitIntent || '';
    if (!domain) {
      if (hasEditAgent || /@智能体构建师|@同事导师|智能体|业务伙伴|数字同事|搭.*助手|创建.*助手|初筛伙伴|跟进伙伴|专属.*助手|agent/i.test(clean)) {
        domain = 'build-partner';
      } else if (hasEditDraft || (/@应用工匠|构建|搭建.*(?:应用|系统|平台|看板|台账|表单|crm)|应用|看板|台账|系统/.test(clean) && !/智能体|助手|伙伴|同事/.test(clean))) {
        domain = 'build-app';
      } else if (hasFiles || /@知识馆长|整理|归纳|纪要|汇总|提炼|分析.*(?:明细|数据|流失|报告)|对比.*(?:文档|资料)/.test(clean)) {
        domain = 'organize-docs';
      }
    }

    var unfilledSlot = findUnfilledSlot(clean);
    var isVaguePartner = domain === 'build-partner' && clean.replace(/^@(?:智能体构建师|同事导师)\s*/, '').length <= 12 && !/招聘|初筛|会议|例会|纪要|客服|商城|售后|制度|入职|销售|竞品/.test(clean);

    // 2B. Multi-Turn Lightweight Guided Agent Wizard for build-partner!
    if (domain === 'build-partner') {
      var existingEditAgent = hasEditAgent ? findExistingWorkbenchAgent(editTargets.agentId) : null;
      return {
        route: 'partner-wizard',
        domain: 'build-partner',
        routeLabel: existingEditAgent ? '@智能体构建师 · 调整已有配置' : '@智能体构建师 · 多轮引导配置',
        actorHandle: '@智能体构建师',
        actorLabel: '智能体 · @智能体构建师',
        partnerWizard: buildPartnerWizard(clean, currentWorkspace(), existingEditAgent ? false : (Boolean(unfilledSlot) || isVaguePartner), existingEditAgent)
      };
    }

    // 3. Clarification-First Check for Apps & Docs: unfilled 【…】 slots, vague high-cost goals, OR doc synthesis missing source material!
    if (unfilledSlot) {
      var slotDomain = domain || 'build-app';
      var slotActor = slotDomain === 'build-app' ? 'Super Bear · @应用工匠' : slotDomain === 'organize-docs' ? 'Super Bear · @知识馆长' : summoned.actorLabel;
      return {
        route: 'clarify',
        domain: slotDomain,
        routeLabel: '待补充关键槽位',
        actorHandle: slotDomain === 'build-app' ? '@应用工匠' : slotDomain === 'organize-docs' ? '@知识馆长' : summoned.atHandle,
        actorLabel: slotActor,
        question: '收到你的结构化需求！模板中还有「' + unfilledSlot.full + '」等关键槽位未指定，请选择一个常用配置或直接打字告诉我：',
        options: [
          { label: '华东销售团队 · 客户拜访与商机推进应用', fill: '请为华东销售团队构建一个客户拜访跟进应用，核心包含客户台账、拜访记录表单与本周商机看板，正式写入数据前需支持预览核对' },
          { label: '人事与用人部门 · 招聘简历评估与复核看板', fill: '请为人事与用人部门构建一个招聘评估系统，核心包含候选人档案、评分依据录入与面试复核状态看板，正式写入前支持预览核对' }
        ]
      };
    }

    var isVagueApp = !hasEditDraft && domain === 'build-app' && clean.length <= 12 && !/客户|拜访|商机|招聘|简历|测试|审批|库存|项目|财务/.test(clean);
    var isMissingDocs = domain === 'organize-docs' && !hasFiles && !hasDocRefs && /整理|汇总|这份|附件|纪要|资料|合同/.test(clean) && clean.length <= 26;

    if (isVagueApp) {
      return {
        route: 'clarify',
        domain: 'build-app',
        routeLabel: '关键范围待对齐',
        actorHandle: '@应用工匠',
        actorLabel: 'Super Bear · @应用工匠',
        question: '构建企业应用前，先确认一个关键方向：这个应用主要解决哪类业务管理，给哪个团队使用？确认后我直接生成页面与字段方案。',
        options: [
          { label: '销售团队 · 客户拜访与商机跟进应用', fill: '为华东销售团队构建客户拜访与商机跟进应用，包含客户台账、拜访录入表单与本周商机看板' },
          { label: '人事与业务组 · 招聘简历初筛与复核看板', fill: '为人事与用人部门构建招聘评估看板，包含候选人档案、评分依据记录与面试状态流转' },
          { label: '研发测试组 · 迭代测试用例与缺陷台账', fill: '为研发与测试团队构建质量跟进应用，包含测试用例库、执行计划与缺陷跟踪看板' }
        ]
      };
    }

    if (isMissingDocs) {
      return {
        route: 'clarify',
        domain: 'organize-docs',
        routeLabel: '待补充源资料',
        actorHandle: '@知识馆长',
        actorLabel: 'Super Bear · @知识馆长',
        question: '当前还未附上需要整理的文档或引用知识库，我不会在缺少原文的情况下编造纪要内容。请选择接入一份业务资料，或在下方上传文件：',
        options: [
          { label: '接入《产品周会纪要_1127.md》并提炼行动项', attach: ['产品周会纪要_1127.md'], fill: '请基于《产品周会纪要_1127.md》提炼核心结论、行动项负责人与截止时间，并归纳可复用的工作约定' },
          { label: '接入《Q3华东销售与客户流失明细.xlsx》分析流失原因', attach: ['Q3华东销售与客户流失明细.xlsx', '客户拜访沟通记录.docx'], fill: '结合 Q3 销售流失明细与客户拜访记录，归纳主要流失原因与优先跟进动作' }
        ]
      };
    }

    if (domain === 'build-app') return { route: 'orchestrate', domain: 'build-app', routeLabel: '@应用工匠 · 应用构建协同', actorHandle: '@应用工匠', actorLabel: '智能体 · @应用工匠' };
    if (domain === 'organize-docs') return { route: 'orchestrate', domain: 'organize-docs', routeLabel: '@知识馆长 · 资料归纳与沉淀', actorHandle: '@知识馆长', actorLabel: '智能体 · @知识馆长' };
    return { route: 'orchestrate', domain: 'general-collab', routeLabel: '多智能体协同拆解', actorHandle: summoned.atHandle, actorLabel: summoned.actorLabel };
  }

  function buildOrchestrationSteps(domain, specialistId) {
    if (domain === 'specialist-agent') {
      var dynAgent = findSpecialistById(specialistId);
      var handle = (dynAgent && dynAgent.atHandle) || '@专业智能体';
      var hasExplicitKbs = dynAgent && Array.isArray(dynAgent.knowledgeBases);
      var kbLabel = hasExplicitKbs
        ? (dynAgent.knowledgeBases.length ? dynAgent.knowledgeBases[0] : '未挂载外部知识库（仅使用当前会话上下文）')
        : '当前工作区授权资料库';
      var toolLabel = (dynAgent && dynAgent.tools && dynAgent.tools.length) ? dynAgent.tools.slice(0, 2).join(' + ') : '知识检索 + 结构化整理';
      return [
        { label: '加载 ' + handle + ' 系统指令与执行模式配置', agent: handle },
        { label: hasExplicitKbs && !dynAgent.knowledgeBases.length ? '确认未挂载外部知识库，仅基于当前会话上下文与授权记忆推理' : ('检索已挂载知识源「' + kbLabel + '」与授权长期记忆'), agent: '知识与记忆引擎' },
        { label: '调用已挂载工具（' + toolLabel + '）生成结构化初稿', agent: handle },
        { label: '执行安全护栏复核（出处核验 + 外发人工确认门禁）', agent: '安全护栏引擎' }
      ];
    }
    var specRec = specialistId ? findSpecialistById(specialistId) : null;
    var specHasExplicitKbs = Boolean(specRec && Array.isArray(specRec.knowledgeBases));
    var specKbEmpty = specHasExplicitKbs && specRec.knowledgeBases.length === 0;
    var specKbFirst = specHasExplicitKbs && specRec.knowledgeBases.length ? specRec.knowledgeBases[0] : '';

    if (domain === 'specialist-recruit') {
      var recHandle = (specRec && specRec.atHandle) || '@招聘助理';
      var recKbStep = specKbEmpty
        ? '确认未挂载外部知识库，仅基于当前会话候选人简历与指令要求核验'
        : ('读取「' + (specKbFirst || '产品经理岗位说明书 v3') + '」核心考察维度与硬性门槛');
      return [
        { label: recKbStep, agent: recHandle },
        { label: '逐份提取候选人项目经历并标注简历原文段落出处', agent: recHandle },
        { label: '筛查缺失商业化与带队指标，统一标为「待核实」杜绝臆测', agent: '事实核验护栏' },
        { label: '汇总初试推荐排序与二面追问清单，交由招聘负责人确认', agent: recHandle }
      ];
    }
    if (domain === 'specialist-onboarding') {
      var onbHandle = (specRec && specRec.atHandle) || '@入职助理';
      var onbKbStep = specKbEmpty
        ? '确认未挂载外部知识库，仅基于当前会话提供的拟到岗名单核对'
        : ('调取「' + (specKbFirst || '新员工入职与首周带教指引') + '」与拟到岗材料齐套记录');
      return [
        { label: onbKbStep, agent: onbHandle },
        { label: '核对行政工位、办公电脑申领进度与首周导师排期', agent: onbHandle },
        { label: '标记未齐套材料项并生成温和提醒与首周带教草稿', agent: onbHandle }
      ];
    }
    if (domain === 'specialist-mall') {
      var mallHandle = (specRec && specRec.atHandle) || '@商城售后助手';
      var mallKbStep = specKbEmpty
        ? '确认未挂载外部知识库，仅基于当前会话工单内容与护栏规则拟稿'
        : ('检索「' + (specKbFirst || '云感人体工学椅 Pro 公开规格表') + '」与 7 天无理由政策');
      return [
        { label: mallKbStep, agent: mallHandle },
        { label: '内部对照阶梯补偿标准核定关怀档位与主管审批阈值', agent: mallHandle },
        { label: '执行对外内容保密检查（严禁透露出厂成本与最高赔付比例）', agent: '保密隔离护栏' },
        { label: '拟定温和得体的买家安抚回复草稿，等待客服主管确认发出', agent: mallHandle }
      ];
    }
    if (domain === 'build-app') {
      return [
        { label: '解析业务对象、字段口径与工作区权限范围', agent: '@应用工匠' },
        { label: '生成台账列表、录入表单与状态看板页面模型', agent: '@应用工匠' },
        { label: '核验正式写入门禁与发布前预览准备', agent: '安全与交互核验' }
      ];
    }
    if (domain === 'build-partner') {
      return [
        { label: '挂载选定企业知识库、两层保密策略与长期记忆索引', agent: '知识库装配引擎' },
        { label: '连接选定渠道连接器、内置工具与安全审查护栏', agent: '工具与连接器总线' },
        { label: '编译系统指令、触发规则与缺项兜底边界', agent: '@智能体构建师' },
        { label: '就绪「知识检索 × 工具调用 × 护栏拦截」全链路试跑沙盒', agent: '联调验收智能体' }
      ];
    }
    if (domain === 'organize-docs') {
      var docHandle = (specRec && specRec.atHandle) || '@知识馆长';
      var docKbStep = specKbEmpty
        ? '确认未挂载外部知识库，仅预检当前会话附件与表达偏好'
        : (specKbFirst ? ('结合「' + specKbFirst + '」预检附件可读性、文档版本与记忆表达偏好') : '预检附件可读性、文档版本与记忆表达偏好');
      return [
        { label: docKbStep, agent: docHandle },
        { label: '跨材料提取共识结论、原文出处与行动负责人', agent: docHandle },
        { label: '筛出缺失待补齐项与可复用长期记忆候选', agent: '质量与记忆核验' }
      ];
    }
    return [
      { label: '拆解目标约束并检索已授权工作区上下文', agent: 'Super Bear 主控' },
      { label: '分派专业智能体调用工具检索资料并交叉求证', agent: '多智能体协同' },
      { label: '交叉核对事实出处并汇总可执行交付方案', agent: 'Super Bear 主控' }
    ];
  }

  var MALL_COMPENSATION_POLICY_KBS = ['kb-mall-secret', '商城客诉阶梯赔付内部底线库'];
  var MALL_PUBLIC_POLICY_KBS = ['kb-mall-public', '商城商品规格与公开售后库', '商城商品服务说明'];

  function getMallCompensationGrounding(session) {
    var mallSpec = findSpecialistById((session && session.specialistId) || 'mall-agent');
    var mallName = (mallSpec && mallSpec.name) || '商城售后助手';
    var mountedKbs = (mallSpec && Array.isArray(mallSpec.knowledgeBases)) ? mallSpec.knowledgeBases.slice() : [];
    var matchedPolicyKbs = mountedKbs.filter(function (kb) {
      var key = String(kb || '').trim();
      return MALL_COMPENSATION_POLICY_KBS.indexOf(key) >= 0 || MALL_PUBLIC_POLICY_KBS.indexOf(key) >= 0;
    });
    var hasCompensationPolicy = mountedKbs.some(function (kb) {
      return MALL_COMPENSATION_POLICY_KBS.indexOf(String(kb || '').trim()) >= 0;
    });
    var readableFiles = ((session && session.attachments) || []).filter(function (f) { return !isUnreadableFile(f); });
    var grounded = hasCompensationPolicy;
    return {
      mallName: mallName,
      grounded: grounded,
      sourceLabel: matchedPolicyKbs.join(' · '),
      readableFiles: readableFiles,
      hasUnrelatedFilesOnly: !grounded && readableFiles.length > 0,
      hasOtherKbsOnly: !grounded && mountedKbs.length > 0
    };
  }

  function buildMallUngroundedContent(mallGround, isWarmer) {
    var mallName = mallGround.mallName;
    var missingReason = mallGround.hasUnrelatedFilesOnly
      ? '当前未挂载商品规格或赔付补偿知识库，仅凭已附文件（' + mallGround.readableFiles.join('、') + '）无法核验内部赔付标准与本单商品完好事实'
      : (mallGround.hasOtherKbsOnly
        ? '当前已挂载的知识库不含规范赔付补偿政策库，无法核验赔付档位与审批上限'
        : '当前未挂载商品规格与内部赔付补偿知识库');
    var transitionDraft = isWarmer
      ? {
          text: '升级温和安抚过渡草稿（金额与换新待核实）：「实在抱歉让您有了不愉快的收货体验，非常理解您的心情！我们已将您的工单标记为优先跟进，正在对照订单与质保细则为您核实具体处理方案，确认后第一时间由专属售后同事与您一对一同步。」',
          source: mallName + ' · 温和过渡话术（未新增无依据赔付承诺）'
        }
      : {
          text: '对外过渡安抚草稿（不含金额承诺）：「非常理解您的担忧，我们已第一时间登记您的反馈，正在为您核实具体订单与商品情况，核对完成后将尽快由专属售后同事与您同步处理方案。」',
          source: mallName + ' · 安全过渡话术'
        };
    return {
      docHeading: mallName + ' · 售后赔付核查草稿（缺少知识依据 · 待核实）',
      conclusions: [
        { text: '缺少赔付标准与商品依据：' + missingReason + '，赔付金额、关怀券档位与客服自主审批上限均标为「待核实」，暂不输出具体赔付数字或商品完好判定。', source: '事实核验护栏 · 依据待核实' },
        transitionDraft,
        { text: '保密与越权门禁：已拦截未经依据支撑的赔付承诺，等待补充赔付政策知识库或人工确认后再外发。', source: '安全护栏校验 · 通过' }
      ],
      actions: [
        { task: '为「' + mallName + '」挂载规范内部赔付补偿政策库后重新核定金额与审批权限', owner: '售后主管', due: '2026-12-01', status: '待核实依据' },
        { task: '确认是否先向买家发送不含金额承诺的过渡安抚话术', owner: '售后客服', due: '2026-12-01', status: '待确认外发' }
      ],
      followupChips: [
        { label: '＋ 语气再更温和诚恳一些', prompt: '把对外过渡安抚草稿语气调整得更温和诚恳（不新增未核实的赔付金额承诺）' },
        { label: '＋ 精简为客服快捷三句回复', prompt: '精简为三点汇报摘要，突出结论与风险' }
      ]
    };
  }

  function buildInitialDeliverable(session) {
    var g = session.goal;
    var ws = session.workspace || '默认工作区';
    var readableFiles = (session.attachments || []).filter(function (f) { return !isUnreadableFile(f); });
    var badFiles = (session.attachments || []).filter(function (f) { return isUnreadableFile(f); });
    var usedMemories = (session.references || []).filter(function (r) { return r.kind === '长期记忆'; }).map(function (r) { return r.label; });

    if (session.domain === 'build-app') {
      var existingDraft = session.editingDraftRecord || (session.linkedAppId ? findExistingAppRecord(session.linkedAppId) : null);
      if (existingDraft) {
        var draftModules = Array.isArray(existingDraft.modules) && existingDraft.modules.length
          ? existingDraft.modules.slice()
          : ['业务总览看板', '数据录入表单', '状态流转台账'];
        var draftObjects = Array.isArray(existingDraft.businessObjects) && existingDraft.businessObjects.length
          ? existingDraft.businessObjects.slice()
          : ['核心业务单据', '执行状态记录', '复核归档记录'];
        var draftFields = Array.isArray(existingDraft.fields) && existingDraft.fields.length
          ? existingDraft.fields.slice()
          : ['业务编号', '所属对象', '当前状态', '负责人', '更新时间'];
        var draftDiffNote = '';
        if (/导出|筛选|审批/.test(g) && !/页面结构、数据字段与流转规则|页面模块与业务流转规则/.test(g)) {
          if (draftModules.indexOf('主管审批流转单') < 0) draftModules.push('主管审批流转单');
          if (draftFields.indexOf('审批状态') < 0) draftFields.push('审批状态', '导出记录审计');
          draftDiffNote = '基于原草稿「' + existingDraft.name + '」保留既有模块并新增筛选与审批能力';
        }
        return {
          kind: 'build-app',
          isEditingDraft: true,
          appName: existingDraft.name || '未命名业务应用',
          modules: draftModules,
          objects: draftObjects,
          fields: draftFields,
          permissionScope: existingDraft.scope
            ? ('当前可见范围：' + existingDraft.scope + '；涉及正式启用或扩大范围须经你确认')
            : ('默认仅「' + ws + '」成员可见；涉及正式业务库写入或全团队发布须经你确认'),
          workflow: existingDraft.workflow || '录入业务数据 → 预览核对 → 推进状态 → 看板汇总',
          usedMemories: usedMemories,
          badFiles: badFiles,
          published: false,
          publishedScope: '',
          diffNote: draftDiffNote
        };
      }
      var quotedAppMatch = /「([^」]{1,40})」/.exec(g);
      var isRecruit = /招聘|简历|候选人/.test(g);
      var isTest = /测试|缺陷|用例/.test(g);
      return {
        kind: 'build-app',
        isEditingDraft: Boolean(session.linkedAppId),
        appName: (session.linkedAppId && quotedAppMatch)
          ? quotedAppMatch[1]
          : (isRecruit ? '招聘简历评估与复核看板' : isTest ? '质量测试用例与缺陷台账' : '客户拜访与商机跟进应用'),
        modules: isRecruit
          ? ['招聘漏斗总览', '候选人档案台账', '岗位评分录入单', '人工复核状态看板']
          : isTest
            ? ['质量总览看板', '测试用例库', '执行计划编排', '失败缺陷跟踪单']
            : ['客户与商机台账', '拜访记录结构化表单', '本周跟进待办看板'],
        objects: isRecruit
          ? ['候选人档案', '岗位评分项', '原文依据摘录', '复核结论']
          : isTest
            ? ['测试用例', '执行记录', '缺陷单', '责任人与优先级']
            : ['客户档案', '拜访纪要', '商机阶段', '下步跟进计划'],
        fields: isRecruit
          ? ['候选人姓名', '应聘岗位', '匹配评分', '简历原文依据（必填）', '待核实问题', '复核状态']
          : ['客户名称', '所属行业', '拜访日期', '核心诉求摘要', '商机阶段', '下步跟进负责人（必填）'],
        permissionScope: '默认仅「' + ws + '」成员可见；涉及正式业务库写入或全团队发布须经你确认',
        workflow: isRecruit
          ? '导入简历 → 自动提取依据初评 → 招聘负责人人工复核 → 更新面试状态'
          : '录入拜访记录 → 沙盒预览核对 → 更新商机阶段 → 自动汇总本周待办',
        usedMemories: usedMemories,
        badFiles: badFiles,
        published: false,
        publishedScope: '',
        diffNote: ''
      };
    }

    if (session.domain === 'build-partner') {
      var existingAgentRec = session.editingAgentRecord || (session.isEditingExistingAgent && session.linkedPartnerId ? findExistingWorkbenchAgent(session.linkedPartnerId) : null);
      var inferGoal = existingAgentRec
        ? [existingAgentRec.name, existingAgentRec.summary, existingAgentRec.description, g].filter(Boolean).join(' ')
        : g;
      var arch = inferPartnerArchetype(inferGoal, ws);
      var wiz = session.partnerWizard || buildPartnerWizard(g, ws, false, existingAgentRec);
      var trigList = (wiz.triggers && wiz.triggers.length) ? wiz.triggers : arch.triggers;
      var guardList = (wiz.guardrails && wiz.guardrails.length) ? wiz.guardrails : arch.guardrails;
      var trigIdx = Number(wiz.selectedTriggerIdx || 0);
      var guardIdx = Number(wiz.selectedGuardrailIdx || 0);
      var chosenTrigger = (trigList[trigIdx] || trigList[0]).label;
      var chosenGuardrail = (guardList[guardIdx] || guardList[0]).label;

      var selectedKbObjs = (wiz.selectedKbs || []).map(kbById).filter(Boolean);
      if (!selectedKbObjs.length && !session.isEditingExistingAgent) selectedKbObjs = [PARTNER_KB_CATALOG[0]];
      (session.references || []).forEach(function (r) {
        if (r.kind !== '长期记忆' && !selectedKbObjs.some(function (k) { return k.name === r.label; })) {
          selectedKbObjs.push({ id: r.id, name: r.label, desc: '会话显式关联资料', perm: 'internal', permLabel: '受控引用' });
        }
      });
      readableFiles.concat(wiz.uploadedDocs || []).forEach(function (fname) {
        if (!selectedKbObjs.some(function (k) { return k.name === fname; })) {
          selectedKbObjs.push({ id: 'file-' + fname, name: fname, desc: '本地上传补充文档', perm: 'internal', permLabel: '附原文引用' });
        }
      });

      var selectedPluginObjs = (wiz.selectedPlugins || []).map(pluginById).filter(Boolean);
      if (!selectedPluginObjs.length && !session.isEditingExistingAgent) selectedPluginObjs = [pluginById('plg-auto-review')];

      var hasInternalKb = selectedKbObjs.some(function (k) { return k.perm === 'internal'; });
      var confBadge = hasInternalKb
        ? '两层保密：公开直引 · 内部底线严禁外露'
        : '现行制度直引：逐条附条款出处';

      var sopSteps = arch.sopSteps.slice();
      (wiz.focusOptions || []).forEach(function (f) {
        if ((wiz.selectedFocusIds || []).indexOf(f.id) >= 0 && (f.id === 'f3' || f.isCustom)) {
          sopSteps.push('专项交付要求：' + f.label);
        }
      });

      var customCalibrations = [];
      Object.keys(wiz.stepNotes || {}).forEach(function (stepKey) {
        var note = wiz.stepNotes[stepKey];
        if (note) {
          sopSteps.push('对话补充要求：' + note);
          customCalibrations.push(note);
        }
      });

      var isEditingExistingPartner = Boolean(session.isEditingExistingAgent || existingAgentRec);
      var existingExecMode = (existingAgentRec && existingAgentRec.executionMode) || '';
      var resolvedFallbackRule = isEditingExistingPartner
        ? (chosenGuardrail || (existingAgentRec && existingAgentRec.guardrails) || arch.fallbackRule)
        : arch.fallbackRule;
      var resolvedHumanGate = isEditingExistingPartner
        ? (chosenGuardrail || (existingAgentRec && existingAgentRec.guardrails) || arch.humanGate)
        : (chosenGuardrail + '；首周连续 15 次零修改后可按需开启常规项自动放行');

      return {
        kind: 'build-partner',
        isEditingExisting: isEditingExistingPartner,
        archetypeKey: arch.key,
        pilotLabel: arch.pilotLabel,
        appType: arch.appType,
        artwork: (existingAgentRec && existingAgentRec.artwork) || arch.artwork,
        partnerName: wiz.partnerName || (existingAgentRec && existingAgentRec.name) || arch.partnerName,
        audience: (existingAgentRec && existingAgentRec.scope) || (ws + '协作团队'),
        duty: wiz.customRoleLabel
          ? ('负责「' + wiz.customRoleLabel + '」相关材料核对与草稿拟定')
          : ((existingAgentRec && existingAgentRec.summary) || arch.duty),
        skills: (existingAgentRec && Array.isArray(existingAgentRec.skills) && existingAgentRec.skills.length)
          ? existingAgentRec.skills.slice()
          : arch.skills.slice(),
        examplePrompt: (existingAgentRec && existingAgentRec.example) || arch.examplePrompt,
        deliverableLabel: (existingAgentRec && existingAgentRec.deliverable) || arch.deliverableLabel,
        triggerText: chosenTrigger,
        selectedKbs: selectedKbObjs,
        selectedPlugins: selectedPluginObjs,
        groundedDocs: selectedKbObjs.map(function (k) { return '《' + k.name + '》'; }),
        confidentialityMode: hasInternalKb ? 'internal' : 'public',
        confidentialityBadge: confBadge,
        citationRule: confBadge,
        sopSteps: sopSteps,
        fallbackRule: resolvedFallbackRule,
        humanGate: resolvedHumanGate,
        calibrationChips: arch.calibrationChips.slice(),
        normalSample: arch.normalSample,
        edgeSample: arch.edgeSample,
        customCalibrations: customCalibrations,
        customOnboardModes: [],
        customOpen: {},
        timeWindow: '',
        usedMemories: usedMemories,
        badFiles: badFiles,
        dualTrial: null,
        trialResult: null,
        existingExecutionMode: existingExecMode,
        onboardMode: existingExecMode ? 'keep-existing' : 'supervised',
        onboardModeLabel: existingExecMode || '',
        onboardModeChanged: false,
        enabledInCenter: false,
        firstTaskDispatched: false,
        diffNote: ''
      };
    }

    if (session.domain === 'specialist-recruit') {
      session.memoryCandidate = {
        kind: '招聘偏好',
        title: '岗位简历初筛须逐条标注简历原文段落，未写明数据统一标为待核实',
        content: '对照岗位说明书筛选候选人时，每项评分必须附上原文依据；未在简历中体现的商业化或带队指标统一标为待核实，不作臆测。',
        quote: g.slice(0, 52),
        savedMode: ''
      };
      return {
        kind: 'organize-docs',
        docHeading: '高级产品经理岗位简历初筛结论与推荐名单',
        conclusions: [
          { text: '优先推荐 · 林舟（匹配度 92 分）：主导过 2 款企业级 SaaS 从 0 到 1 交付，有跨研发与交付团队协同闭环经验。', source: readableFiles[0] || '林舟简历 · 项目经历第 2 段' },
          { text: '建议推进 · 周颖（匹配度 87 分）：具备 5 年 B 端工作流产品设计经验，熟悉审批与权限体系，但简历未写明具体续费率指标（已标为待核实）。', source: readableFiles[0] || '周颖简历 · 履历第 1–3 段' },
          { text: '暂缓跟进 · 孙浩（匹配度 68 分）：过往以 C 端内容运营为主，缺少企业级台账与复杂权限产品主导经历。', source: '岗位说明书 v3 · 核心门槛比对' }
        ],
        actions: [
          { task: '确认林舟、周颖进入一面名单并同步用人主管', owner: '人事负责人', due: '2026-12-02', status: '待确认推送' },
          { task: '一面重点追问周颖负责模块的商业化与客户留存数据', owner: '用人主管', due: '2026-12-03', status: '待核实项' },
          { task: '归档本轮初筛依据至招聘协同应用台账', owner: '', due: '2026-12-03', status: '待补齐负责人' }
        ],
        followupChips: [
          { label: '＋ 生成二面重点追问清单', prompt: '请针对林舟和周颖的待核实项，生成二面重点追问清单与考察要点' },
          { label: '＋ 补齐归档负责人为陈敏', prompt: '把待补齐负责人设为陈敏，截止时间改为 2026-12-02' }
        ],
        usedMemories: usedMemories,
        badFiles: badFiles,
        tasksSynced: false,
        diffNote: ''
      };
    }

    if (session.domain === 'specialist-onboarding') {
      session.memoryCandidate = {
        kind: '入职协作',
        title: '新员工到岗前 3 天核查证件材料、办公电脑与首周导师日程',
        content: '入职筹备核查统一按材料齐套率、电脑资产就绪度与首周带教安排三栏输出，提醒消息先交人事确认再发送。',
        quote: g.slice(0, 52),
        savedMode: ''
      };
      return {
        kind: 'organize-docs',
        docHeading: '下周拟到岗新同事入职材料与首周带教核查单',
        conclusions: [
          { text: '材料齐套情况：下周拟到岗 3 位新同事中，2 位已齐套；沈佳（前端工程师）尚缺原单位离职证明扫描件，已拟定温和提醒草稿待确认。', source: readableFiles[0] || '新员工首周入职准备清单.md · §1' },
          { text: '办公设备进度：IT 资产组已完成 3 台笔记本预装与企业邮箱开通，工位铭牌与门禁卡定于入职前一日发放。', source: 'IT 资产准备进度同步' },
          { text: '首周带教安排：已为每位新同事匹配直属导师与首周 5 天上手日程草案，待你确认后自动同步至导师日程。', source: '入职与首周带教指引 v2' }
        ],
        actions: [
          { task: '发送离职证明补交温和提醒给沈佳', owner: '林晓', due: '2026-12-02', status: '待确认发出' },
          { task: '确认 3 位新同事首周导师带教日程表', owner: '用人主管', due: '2026-12-03', status: '可执行' },
          { task: '核对到岗当日迎新礼包与会议室引导安排', owner: '', due: '2026-12-04', status: '待补齐负责人' }
        ],
        followupChips: [
          { label: '＋ 拟定材料补交温和提醒', prompt: '帮我起草发给沈佳的温和提醒说明，确认到岗前补交离职证明' },
          { label: '＋ 补齐迎新负责人为林晓', prompt: '把待补齐负责人设为林晓，截止时间改为 2026-12-03' }
        ],
        usedMemories: usedMemories,
        badFiles: badFiles,
        tasksSynced: false,
        diffNote: ''
      };
    }

    if (session.domain === 'specialist-mall') {
      var mallGround = getMallCompensationGrounding(session);
      var mallName = mallGround.mallName;
      session.memoryCandidate = {
        kind: '售后规范',
        title: '公开商品参数可直接引用，内部补偿底线严禁向买家透露原文',
        content: '处理商城客诉时，对外回复仅使用公开服务承诺与关怀方案，绝不暴露出厂成本与最高赔付上限。',
        quote: g.slice(0, 52),
        savedMode: ''
      };
      if (!mallGround.grounded) {
        var ungroundedDraft = buildMallUngroundedContent(mallGround, false);
        return {
          kind: 'organize-docs',
          docHeading: ungroundedDraft.docHeading,
          conclusions: ungroundedDraft.conclusions,
          actions: ungroundedDraft.actions,
          followupChips: ungroundedDraft.followupChips,
          usedMemories: usedMemories,
          badFiles: badFiles,
          tasksSynced: false,
          diffNote: ''
        };
      }
      var mallKbLabel = mallGround.sourceLabel;
      return {
        kind: 'organize-docs',
        docHeading: mallName + ' · 售后客诉关怀方案与合规对外回复草稿',
        conclusions: [
          { text: '对外建议回复草稿：「非常抱歉包裹运输途中外箱出现压痕影响您的开箱体验！如商品本体完好，我们优先为您申请 30 元店铺关怀券；若您开箱后发现任何划痕或功能异常，支持 7 天无理由免费换新，运费由我们承担。」', source: mallKbLabel },
          { text: '内部档位核定：该单属于「外箱轻微挤压、商品完好」一档，30 元关怀券处于客服自主权限内，无需升级大额审批。', source: mallKbLabel + '（仅内部参考）' },
          { text: '保密隔离核验：已屏蔽成本底价与最高补偿上限原文，确保对外话术温和得体且不越权承诺。', source: '两层保密与引用权限检查' }
        ],
        actions: [
          { task: '确认并向买家发送一档关怀回复草稿', owner: '售后客服', due: '2026-12-01', status: '待确认外发' },
          { task: '登记工单备注「外箱压痕 · 已给 30 元关怀券方案」', owner: '售后客服', due: '2026-12-01', status: '可执行' },
          { task: '如买家坚持更高额退赔，升级转交主管审批', owner: '', due: '2026-12-02', status: '待补齐负责人' }
        ],
        followupChips: [
          { label: '＋ 语气再更温和诚恳一些', prompt: '把买家回复草稿语气调整得更温和诚恳，并补充支持优先补发配件说明' },
          { label: '＋ 精简为客服快捷三句回复', prompt: '精简为三点汇报摘要，突出结论与风险' }
        ],
        usedMemories: usedMemories,
        badFiles: badFiles,
        tasksSynced: false,
        diffNote: ''
      };
    }

    if (session.domain === 'specialist-agent') {
      var ag = findSpecialistById(session.specialistId);
      var agName = (ag && ag.name) || '专业智能体';
      var agTools = (ag && ag.tools && ag.tools.length) ? ag.tools.join(' · ') : '企业知识检索 · 结构化整理';
      var agKbs = (ag && Array.isArray(ag.knowledgeBases))
        ? (ag.knowledgeBases.length ? ag.knowledgeBases.join('、') : '未挂载外部知识库（仅使用当前会话上下文）')
        : '工作区授权知识库';
      var agMode = (ag && ag.executionMode) || '受控执行（外发前需人工确认）';
      var agGuard = (ag && ag.guardrails) || '结论必附来源出处，缺失信息标为待核实，外发或写入前必经人工确认';
      var cleanGoal = stripLeadingAtHandle(g).slice(0, 64) || ('运行「' + agName + '」标准任务');
      session.memoryCandidate = {
        kind: '工作习惯',
        title: '调用「' + agName + '」时按结论先行输出并保留出处与核验项',
        content: '通过智能体「' + agName + '」处理业务时，固定展示已调用工具、引用的知识源出处与待人工确认清单。',
        quote: cleanGoal,
        savedMode: ''
      };
      return {
        kind: 'organize-docs',
        docHeading: agName + ' · 任务执行产物与依据清单',
        conclusions: [
          { text: '执行目标与策略：已围绕「' + cleanGoal + '」按【' + agMode + '】完成分析与草稿生成。', source: agName + ' · 系统指令' },
          { text: '已调用工具链：' + agTools + '；关联知识源：' + agKbs + '。', source: '智能体工具与知识调用日志' },
          { text: '安全护栏核验：' + agGuard + '，所有外部动作均已保持待确认草稿态。', source: '安全护栏校验 · 通过' }
        ],
        actions: [
          { task: '复核「' + agName + '」生成的结构化初稿与来源依据', owner: '当前负责人', due: '2026-12-02', status: '待确认外发' },
          { task: '补充本次任务中标记为「待核实」的缺失字段后归档', owner: '', due: '2026-12-03', status: '待补齐负责人' }
        ],
        followupChips: [
          { label: '＋ 精简为三点汇报摘要', prompt: '精简为三点汇报摘要，突出结论与风险' },
          { label: '＋ 补充待核实项追问清单', prompt: '请针对本次结果中的待核实项，生成重点追问清单与核对要点' }
        ],
        usedMemories: usedMemories,
        badFiles: badFiles,
        tasksSynced: false,
        diffNote: ''
      };
    }

    // organize-docs or general-collab
    var isSales = /销售|流失|q3|客户/i.test(g) || readableFiles.some(function (f) { return /销售|客户/.test(f); });
    session.memoryCandidate = {
      kind: '项目约定',
      title: isSales ? '客户流失复盘须交叉核对订单明细与拜访原话' : '周会行动项统一记录负责人与截止期，缺失项单列待补齐',
      content: isSales
        ? '分析区域客户流失时，同时核对交易明细降幅与一线拜访记录，单一数据源不直接下定论'
        : '整理例会纪要时，每项待办必须包含具体负责人与截止日期；会上未明确的单独标记待补齐',
      quote: g.slice(0, 52),
      savedMode: '' // '' | 'confirmed' | 'pending'
    };

    return {
      kind: 'organize-docs',
      docHeading: isSales ? 'Q3 华东销售流失交叉核验与跟进方案' : '项目周会核心结论与结构化行动清单',
      conclusions: isSales
        ? [
            { text: '核心结论：Q3 华东区流失主要集中在续约前 30 天未完成二次回访的中型零售客户（占流失样本 64%）。', source: readableFiles[0] || 'Q3华东销售与客户流失明细.xlsx' },
            { text: '一线印证：拜访沟通记录显示，实施周期超预期与月度报表导出不便是最常提及的 2 项阻力。', source: readableFiles[1] || '客户拜访沟通记录.docx' },
            { text: '优先动作：建议优先回访合同将于 12 月到期的 9 家高意向客户，由销售与产品联合提供看板模板。', source: '交叉核验汇总' }
          ]
        : [
            { text: '核心结论：Super Bear 统一入口与新版长期记忆定于本周完成交互走查，正式写库与外发操作统一保留人工确认。', source: readableFiles[0] || '产品周会纪要_1127.md · §1' },
            { text: '范围边界：首页仅承担轻量意图承接与资料装配，跨任务进度、集中审核与日报归口「今日工作」。', source: readableFiles[0] || '产品周会纪要_1127.md · §2' },
            { text: '风险提示：历史扫描版附件缺少文本层时，需明确提示用户补传或跳过，避免静默遗漏条款。', source: readableFiles[0] || '产品周会纪要_1127.md · §4' }
          ],
      actions: isSales
        ? [
            { task: '拉取 12 月到期重点客户名单并排定联合回访', owner: '周宁', due: '2026-11-29', status: '可执行' },
            { task: '准备客户自助数据看板快速启用模板', owner: '林晓', due: '2026-12-02', status: '可执行' },
            { task: '确认续约专项支持折扣审批口径', owner: '', due: '2026-11-30', status: '待补齐负责人' }
          ]
        : [
            { task: '完成统一入口到会话协同的端到端验收用例', owner: '陈晨', due: '2026-11-29', status: '可执行' },
            { task: '核对全局记忆「待确认 / 冲突」状态的调用拦截规则', owner: '林晓', due: '2026-11-30', status: '可执行' },
            { task: '补充历史扫描件合同的文字版归档负责人', owner: '', due: '2026-12-01', status: '待补齐负责人' }
          ],
      usedMemories: usedMemories,
      badFiles: badFiles,
      tasksSynced: false,
      diffNote: ''
    };
  }

  function buildFastQaReply(message, session, includeContextHeader) {
    var clean = String(message || '').trim();
    var header = (includeContextHeader && session && session.routeLabel) ? renderSessionContextPills(session) : '';
    if (/起草|润色|改写|翻译|话术|说明邮件|群公告/.test(clean)) {
      if (/群公告|一句话/.test(clean)) {
        return (
          header +
          '<p>已为你精简为一句话群公告版本，方便直接复制到工作群：</p>' +
          '<div class="sb-plan-box"><strong>一句话群公告</strong><p style="margin:4px 0 0">【同步提醒】请各位在周五 17:00 前确认各自模块时间节点与风险项，如有排期冲突请提前群内说明。</p></div>'
        );
      }
      if (/超标|住宿/.test(clean)) {
        return (
          header +
          '<p>已按现行《员工差旅住宿与报销标准》例外条款为你起草事前审批说明，补齐日期与酒店比价截图即可提交：</p>' +
          '<div class="sb-plan-box"><strong>超标住宿事前审批说明</strong><p style="margin:4px 0 0">因本次出差期间会展旺季周边房源紧张，目标区域协议酒店均已满房。经比价附近 3 家同档位酒店，拟预订酒店超出城市上限约 10%（在 15% 例外审批范围内），现附上比价截图申请事前审批，感谢确认！</p></div>'
        );
      }
      if (/增配|显示器|外设/.test(clean)) {
        return (
          header +
          '<p>已按《办公资产与外设管理办法》为你起草增配申请说明，确认岗位信息后可直接发给部门总监审批：</p>' +
          '<div class="sb-plan-box"><strong>新员工高配显示器增配申请</strong><p style="margin:4px 0 0">因新同事入职后需承担多屏交互原型评审与复杂数据看板核对工作，常规单屏效率受限，特申请增配 27 寸外接显示器 1 台，随入职资产包一并发放，烦请审批确认。</p></div>'
        );
      }
      return (
        header +
        '<p>已按简洁得体的商务沟通语气为你起草请假交接说明（可直接发给直属负责人审批）：</p>' +
        '<div class="sb-plan-box"><strong>请假工作交接说明草稿</strong><p style="margin:4px 0 0">您好，因个人安排计划申请 2 天年假。休假期间当前推进事项已整理好交接清单与对接同事，日常跟进节点均已提前同步；如有紧急事项可随时微信或电话联系我，烦请确认工作安排并审批，谢谢！</p></div>' +
        '<div class="sb-followup-row">' +
          '<button type="button" class="sb-followup-chip" data-sb-chat-action="quick-followup" data-prompt="再精简成一句话群公告版本">精简为一句话群公告</button>' +
        '</div>'
      );
    }
    if (/年假|休假|请假/.test(clean)) {
      return (
        header +
        '<p><strong>结论先行</strong>：员工年假资格与可休天数按<strong>累计工作年限</strong>及公司现行制度确定；提交申请后由<strong>直属负责人确认工作安排并审批</strong>。<span class="sb-source-cite">出处：员工休假管理办法 · 第 4 条</span></p>' +
        '<ul>' +
          '<li><strong>跨年折算规则</strong>：当年未休完的法定年假原则上顺延至次年 3 月 31 日前休完，逾期未休按现行考勤办法执行。</li>' +
          '<li><strong>常规申请链路</strong>：在人事系统发起年假申请 → 直属负责人排班确认 → 审批生效。</li>' +
          '<li><strong>个案边界</strong>：涉及你个人剩余额度或特殊折算时，需核对考勤台账，智能体不直接代替人事作最终天数裁定。</li>' +
        '</ul>' +
        '<div class="sb-followup-row">' +
          '<button type="button" class="sb-followup-chip" data-sb-chat-action="quick-followup" data-prompt="帮我起草一段向直属负责人请 2 天年假的工作交接说明">起草请假交接说明</button>' +
          '<button type="button" class="sb-followup-chip" data-sb-chat-action="quick-followup" data-prompt="帮我创建一个企业制度答复智能体，回答附原文出处">将该场景沉淀为制度问答智能体</button>' +
        '</div>'
      );
    }
    if (/差旅|住宿|报销|发票/.test(clean)) {
      return (
        header +
        '<p><strong>结论先行</strong>：一线城市（北上广深）出差住宿标准上限为 <strong>650 元/晚</strong>，二线及省会城市为 <strong>480 元/晚</strong>；需在行程结束后 <strong>15 个工作日内</strong>提交发票与出行审批单。<span class="sb-source-cite">出处：员工差旅住宿与报销标准 2026 · 第 3.2 条</span></p>' +
        '<ul>' +
          '<li><strong>必备报销凭证</strong>：已审批通过的出差申请单、合规增值税电子普通/专用发票、行程水单或登机牌。</li>' +
          '<li><strong>超标例外规则</strong>：因旺季会展导致房源紧张超标 15% 以内，需提前附比价截图并由部门负责人审批通过。</li>' +
        '</ul>' +
        '<div class="sb-followup-row">' +
          '<button type="button" class="sb-followup-chip" data-sb-chat-action="quick-followup" data-prompt="帮我起草一封超标住宿事前审批说明邮件">起草超标事前说明</button>' +
          '<button type="button" class="sb-followup-chip" data-sb-chat-action="quick-followup" data-prompt="帮我查询跨年年假折算与审批流程">再查一下年假折算规则</button>' +
        '</div>'
      );
    }
    if (/电脑|设备|外设|申领/.test(clean)) {
      return (
        header +
        '<p><strong>结论先行</strong>：新同事办公电脑由人事在入职前 3 个工作日统一发起资产申领，经<strong>用人主管与行政 IT 确认</strong>后于到岗当日领取。<span class="sb-source-cite">出处：办公资产与外设管理办法 · 第 2.1 条</span></p>' +
        '<ul>' +
          '<li><strong>标准配置</strong>：研发与设计岗位配高性能笔记本 + 27 寸外接显示器，综合职能岗位配轻薄办公笔记本 + 扩展坞。</li>' +
          '<li><strong>增配与变更</strong>：特殊外设或高配机型需附岗位业务说明，经部门总监审批后采购发放。</li>' +
        '</ul>' +
        '<div class="sb-followup-row">' +
          '<button type="button" class="sb-followup-chip" data-sb-chat-action="quick-followup" data-prompt="帮我起草一份新员工高配显示器增配申请说明">起草增配申请说明</button>' +
          '<button type="button" class="sb-followup-chip" data-sb-chat-action="quick-followup" data-prompt="请查询一线城市出差住宿标准及报销所需凭证">查询差旅住宿标准</button>' +
        '</div>'
      );
    }
    return (
      header +
      '<p>你好！我是 <strong>' + E(session.actorLabel || 'Super Bear') + '</strong>，当前已连接工作区「' + E(session.workspace) + '」。</p>' +
      '<p>简单问题我会直接给出可核查的答复；如果你需要<strong>构建业务应用、创建专属智能体，或跨多份资料归纳行动清单</strong>，直接用一句话描述目标即可，我会在本会话内分步协同并在关键节点请你确认。</p>' +
      '<div class="sb-followup-row">' +
        '<button type="button" class="sb-followup-chip" data-sb-chat-action="quick-followup" data-prompt="帮我构建一个客户拜访跟进应用，包含客户台账、拜访表单与本周待办看板">试一试：构建客户跟进应用</button>' +
        '<button type="button" class="sb-followup-chip" data-sb-chat-action="quick-followup" data-prompt="年假申请流程和审批条件是什么？">试一试：轻量制度快问快答</button>' +
      '</div>'
    );
  }

  function createSessionObject(message, explicitTabId, ws, attachments, references, forcedId, explicitSpecId, editTargets) {
    var tab = tabById(explicitTabId);
    var finalMessage = String(message || '').trim() || '请帮我整理并分析所附资料的核心结论与待办行动项';
    var normalizedEditTargets = editTargets && typeof editTargets === 'object'
      ? {
          draftId: typeof editTargets.draftId === 'string' ? editTargets.draftId.trim() : '',
          agentId: typeof editTargets.agentId === 'string' ? editTargets.agentId.trim() : ''
        }
      : { draftId: '', agentId: '' };
    var triage = triageRequest(finalMessage, tab ? tab.id : '', attachments, references, explicitSpecId, normalizedEditTargets);
    var sessionId = forcedId || makeUid('sbs');
    var nowTime = nowTimeLabel();
    var actorLabel = triage.actorLabel || (tab ? ('Super Bear · ' + tab.atHandle) : 'Super Bear');
    var actorHandle = triage.actorHandle || (tab ? tab.atHandle : '');

    var resolvedSpecId = triage.specialistId || explicitSpecId || '';
    var authorizedRefs = filterAuthorizedReferences(references, resolvedSpecId);
    var existingDraftRecord = (normalizedEditTargets.draftId && triage.domain === 'build-app')
      ? findExistingAppRecord(normalizedEditTargets.draftId)
      : null;
    var existingAgentRecord = (normalizedEditTargets.agentId && triage.domain === 'build-partner')
      ? findExistingWorkbenchAgent(normalizedEditTargets.agentId)
      : null;
    var initialTitle = existingDraftRecord && existingDraftRecord.name
      ? ('继续搭建 · ' + existingDraftRecord.name).slice(0, 22)
      : existingAgentRecord && existingAgentRecord.name
        ? ('配置 · ' + existingAgentRecord.name).slice(0, 22)
        : finalMessage.replace(/\s+/g, ' ').slice(0, 22);
    var session = {
      id: sessionId,
      title: initialTitle,
      goal: finalMessage,
      explicitIntent: tab ? tab.id : '',
      specialistId: resolvedSpecId,
      linkedAppId: (normalizedEditTargets.draftId && triage.domain === 'build-app') ? normalizedEditTargets.draftId : '',
      editingDraftRecord: existingDraftRecord || null,
      linkedPartnerId: (normalizedEditTargets.agentId && triage.domain === 'build-partner') ? normalizedEditTargets.agentId : '',
      isEditingExistingAgent: Boolean(normalizedEditTargets.agentId && triage.domain === 'build-partner'),
      editingAgentRecord: existingAgentRecord ? Object.assign({}, existingAgentRecord) : null,
      actorHandle: actorHandle,
      actorLabel: actorLabel,
      intentTitle: tab ? tab.title : (triage.actorHandle || ''),
      route: triage.route,
      domain: triage.domain,
      routeLabel: triage.routeLabel,
      workspace: ws || '默认工作区',
      attachments: attachments.slice(),
      references: authorizedRefs,
      assumedBypass: false,
      revision: existingDraftRecord ? Math.max(1, Number(existingDraftRecord.revision) || 1) : 1,
      runStatus: triage.route === 'orchestrate' ? 'running' : 'done',
      currentStep: 0,
      steps: triage.route === 'orchestrate' ? buildOrchestrationSteps(triage.domain, triage.specialistId || explicitSpecId) : [],
      clarifySpec: triage.route === 'clarify' ? { question: triage.question, options: triage.options, resolved: false, targetRoute: triage.targetRoute || 'orchestrate', targetRouteLabel: triage.targetRouteLabel || '' } : null,
      partnerWizard: triage.route === 'partner-wizard' ? triage.partnerWizard : null,
      deliverable: null,
      memoryCandidate: null,
      turns: [],
      trace: [
        { time: nowTime, actor: '统一入口装配', detail: '工作区「' + (ws || '默认工作区') + '」' + (actorHandle ? ' · 已召唤 ' + actorHandle : (tab ? ' · 显式方向「' + tab.title + '」' : ' · 自动意图识别')) + (attachments.length ? ' · 附件 ' + attachments.length + ' 份' : '') + (references.length ? ' · 引用 ' + references.length + ' 项' : '') },
        { time: nowTime, actor: '主控分流引擎', detail: '判定路径为「' + triage.routeLabel + '」' }
      ]
    };

    if (attachments.some(isUnreadableFile)) {
      session.trace.push({
        time: nowTime,
        actor: '资料预检门禁',
        detail: '识别到无文本层扫描件，已标记异常降级处理，禁止模型臆造缺失内容'
      });
    }

    if (triage.route === 'fast-qa') {
      var fastHtml = buildFastQaReply(finalMessage, session, true);
      session.turns.push({ role: 'user', text: finalMessage, attachments: attachments });
      session.turns.push({ role: 'assistant', kind: 'fast-qa', actorLabel: actorLabel, html: fastHtml });
      queueStreamTurn(session, true);
      session.trace.push({ time: nowTime, actor: actorLabel, detail: '轻量单步问题，已完成思考检索与来源标注直答' });
    } else if (triage.route === 'partner-wizard') {
      session.turns.push({ role: 'user', text: finalMessage, attachments: attachments });
      session.turns.push({ role: 'assistant', kind: 'wizard-step', step: 1, actorLabel: actorLabel });
      queueStreamTurn(session, true);
      session.trace.push({ time: nowTime, actor: '@智能体构建师', detail: '启动轻量多轮引导配置（第 1/4 步：明确角色目标与核心产出）' });
    } else if (triage.route === 'clarify') {
      session.turns.push({ role: 'user', text: finalMessage, attachments: attachments });
      session.turns.push({ role: 'assistant', kind: 'clarify', actorLabel: actorLabel });
      queueStreamTurn(session, true);
      session.trace.push({ time: nowTime, actor: actorLabel, detail: '检测到关键边界或槽位缺失，先在会话内发起对齐追问' });
    } else {
      session.deliverable = buildInitialDeliverable(session);
      session.turns.push({ role: 'user', text: finalMessage, attachments: attachments });
      session.turns.push({ role: 'assistant', kind: 'orchestration', actorLabel: actorLabel });
      recordGlobalMemoryRecall(session);
      if (isReducedMotion()) {
        session.runStatus = 'done';
        session.currentStep = session.steps.length;
        session.trace.push({ time: nowTime, actor: '协同执行完成', detail: '已生成 v1 交付草案并挂载人工确认门禁' });
      }
    }

    saveSession(session);
    return session;
  }

  function mountSessionInPlace(session) {
    var main = document.getElementById('main-content');
    if (!main || !session) return false;
    var perm = D.read('dsh-replica-permission', '工作区内修改');
    var mdl = D.read('dsh-replica-model', 'DeepSeek V3.2');
    var fallbackComposer =
      '<form class="composer" data-composer-form>' +
        '<div class="composer-attachments" hidden></div>' +
        '<textarea id="composer-input" class="composer-input" aria-label="消息" placeholder="继续追问、直接提修改意见（如：增加导出权限 / 负责人设为林晓），或输入 暂停 / 继续…" rows="2"></textarea>' +
        '<div class="composer-controls">' +
          '<div class="composer-controls-left">' +
            '<button class="icon-button attach-button" type="button" title="添加文件或调用指令" aria-label="添加文件或调用指令" data-action="composer-add">' + I('plus', 16) + '</button>' +
            '<button type="button" class="selector permission-selector" data-action="permission-menu" aria-label="访问模式">' + I('shield', 14) + '<span id="permission-label">' + E(perm) + '</span>' + I('chevron-down', 11) + '</button>' +
          '</div>' +
          '<div class="composer-controls-right">' +
            '<button type="button" class="selector model-selector" data-action="model-menu" aria-label="选择模型"><span id="model-label">' + E(mdl) + '</span><span class="reasoning">Medium</span>' + I('chevron-down', 12) + '</button>' +
            '<button class="send-button" type="submit" title="发送消息" aria-label="发送消息" disabled>' + I('send-outline', 22) + '</button>' +
          '</div>' +
        '</div>' +
      '</form>';
    if (stageController) {
      stageController.destroy();
      stageController = null;
    }
    document.body.dataset.page = 'chat';
    if (window.history && typeof window.history.replaceState === 'function') {
      try {
        window.history.replaceState(null, '', 'chat.html?from=super-bear&sbSession=' + encodeURIComponent(session.id));
      } catch (ignoreHistoryErr) { /* ignore file:// restrictions */ }
    }
    main.innerHTML = renderChatShell(session.workspace, fallbackComposer);
    mountChatSession();
    return true;
  }

  function promoteChatToSession(message, attachments, workspaceName) {
    var session = createSessionObject(message, '', workspaceName || currentWorkspace(), attachments || [], []);
    mountSessionInPlace(session);
  }

  function submitEntry() {
    var input = document.getElementById('composer-input');
    if (!input || state.submitting) return;
    var message = input.value.trim();

    if (!message && !state.attachments.length) {
      triggerBearWave(1100);
      showBearBubble('先写一句目标，或点选下方能力卡片开始', 2600);
      D.toast('请先描述你想完成的目标，或点击下方三个能力卡片快速带入');
      input.focus();
      return;
    }

    if (!message && state.attachments.length) {
      message = '请帮我整理并分析所附资料的核心结论与待办行动项';
    }

    state.slotGuardText = '';
    syncSlotGuard();

    var ws = currentWorkspace();
    var attachments = state.attachments.slice();
    var activeSpec = !state.activeTab && state.specialistId ? currentColleagueSpec() : null;
    if (activeSpec && message.indexOf(activeSpec.atHandle) < 0) {
      message = activeSpec.atHandle + ' ' + message;
    }
    var resolvedSummoned = detectSummonedColleague(message, state.activeTab, activeSpec ? activeSpec.id : '');
    var effectiveActorSpecId = resolvedSummoned.kind === 'spec' ? resolvedSummoned.id : '';
    var droppedRefs = pruneUnauthorizedMemoryRefs(effectiveActorSpecId);
    if (droppedRefs.length && D.toast) {
      D.toast('已自动移除未授权当前智能体调用的 ' + droppedRefs.length + ' 条长期记忆引用');
    }
    var references = state.references.map(function (r) { return { id: r.id, kind: r.kind, label: r.label }; });
    var editTargets = {
      draftId: state.activeTab === 'build-app' ? (state.editingDraftId || '') : '',
      agentId: state.activeTab === 'build-partner' ? (state.editingAgentId || '') : ''
    };
    var session = createSessionObject(message, state.activeTab, ws, attachments, references, '', activeSpec ? activeSpec.id : '', editTargets);

    state.submitting = true;
    var pageEl = document.getElementById('sb-entry-page');
    if (pageEl) {
      pageEl.classList.add('is-Submitting', 'is-Happy');
    }
    showBearBubble('收到！正在进入协同工作台…', 1800);
    syncSendButton();
    if (stageController) {
      stageController.pulseRipple();
      stageController.refresh();
    }

    D.save('dsh-replica-draft', '');
    D.save('dsh-replica-pending-message', '');

    // Compact seed (< 400 bytes) works reliably across file://, Safari, private mode, and HTTP!
    var compactSeed = {
      id: session.id,
      m: session.goal,
      t: state.activeTab,
      s: activeSpec ? activeSpec.id : '',
      w: ws,
      a: attachments,
      r: references
    };
    if (editTargets.draftId) compactSeed.d = editTargets.draftId;
    if (editTargets.agentId) compactSeed.e = editTargets.agentId;
    var transfer = new URLSearchParams();
    transfer.set('sbSeed', JSON.stringify(compactSeed));
    var destination = 'chat.html?from=super-bear&sbSession=' + encodeURIComponent(session.id) + '#' + transfer.toString();

    var navigate = function () {
      try {
        location.assign(destination);
      } catch (navErr) {
        mountSessionInPlace(session);
        return;
      }
      // Safety fallback: if preview container blocks cross-file navigation, mount session in-place at 550ms!
      window.setTimeout(function () {
        if (document.getElementById('sb-entry-page')) {
          state.submitting = false;
          mountSessionInPlace(session);
        }
      }, 550);
    };

    if (isReducedMotion()) navigate();
    else window.setTimeout(navigate, 180);
  }

  /* ---- Chat Session Rendering (Conversation, Deliverable Cards, Gates, Trace & Right Panel) ---- */
  function renderSessionContextPills(session) {
    var pills = ['<span class="sb-chat-context-tag is-route">' + E(session.routeLabel) + '</span>'];
    pills.push('<span class="sb-chat-context-tag">工作区：' + E(session.workspace) + '</span>');
    if (session.intentTitle) pills.push('<span class="sb-chat-context-tag">方向：' + E(session.intentTitle) + '</span>');
    (session.references || []).forEach(function (r) {
      pills.push('<span class="sb-chat-context-tag">已引用' + E(r.kind) + '：' + E(r.label) + '</span>');
    });
    if (session.assumedBypass) {
      pills.push('<span class="sb-chat-context-tag">含默认假设（可在对话中随时修正）</span>');
    }
    return '<div class="sb-chat-context-tags">' + pills.join('') + '</div>';
  }

  function summarizeWizardStep(wiz, stepNum) {
    if (stepNum === 1) {
      if (wiz.needsRoleSlot) {
        var rOpt = (wiz.roleOptions || [])[wiz.selectedRoleIdx || 0] || {};
        return rOpt.label || wiz.partnerName;
      }
      var pickedFocus = (wiz.focusOptions || [])
        .filter(function (f) { return (wiz.selectedFocusIds || []).indexOf(f.id) >= 0; })
        .map(function (f) { return f.label; });
      return wiz.partnerName + (pickedFocus.length ? ' · ' + pickedFocus.slice(0, 3).join('；') : '');
    }
    if (stepNum === 2) {
      var kbs = (wiz.selectedKbs || []).map(function (id) { var k = kbById(id); return k ? k.name : id; }).concat(wiz.uploadedDocs || []);
      return kbs.length ? ('已选 ' + kbs.length + ' 项：' + kbs.join('、')) : '暂未挂载外部知识库';
    }
    if (stepNum === 3) {
      var plgs = (wiz.selectedPlugins || []).map(function (id) { var p = pluginById(id); return p ? p.name : id; });
      return plgs.length ? ('已挂 ' + plgs.length + ' 项：' + plgs.join('、')) : '基础对话能力';
    }
    var trig = (wiz.triggers[wiz.selectedTriggerIdx || 0] || wiz.triggers[0] || {}).label || '按需召唤';
    var guard = (wiz.guardrails[wiz.selectedGuardrailIdx || 0] || wiz.guardrails[0] || {}).label || '外发前确认';
    return '触发：' + trig + ' · 把关：' + guard;
  }

  function setCustomGroupOpen(session, groupKey, isOpen) {
    if (!session || !groupKey) return;
    if (groupKey === 'clarify') {
      if (session.clarifySpec) {
        if (!session.clarifySpec.customOpen) session.clarifySpec.customOpen = {};
        session.clarifySpec.customOpen.clarify = Boolean(isOpen);
      }
      return;
    }
    if (groupKey === 'calibrate' || groupKey === 'onboard' || groupKey === 'post-kb' || groupKey === 'post-plugin') {
      if (session.deliverable) {
        if (!session.deliverable.customOpen) session.deliverable.customOpen = {};
        session.deliverable.customOpen[groupKey] = Boolean(isOpen);
      }
      return;
    }
    if (session.partnerWizard) {
      if (!session.partnerWizard.customOpen) session.partnerWizard.customOpen = {};
      session.partnerWizard.customOpen[groupKey] = Boolean(isOpen);
    }
  }

  function commitCustomGroupValue(session, groupKey, rawValue) {
    setCustomGroupOpen(session, groupKey, false);
    var val = String(rawValue || '').trim();
    if (!val || !session) return false;

    if (groupKey === 'clarify' || groupKey === 'calibrate') {
      saveSession(session);
      handleChatMessage(val, []);
      return 'delegated';
    }

    if (groupKey === 'post-kb' && session.deliverable) {
      var newKbObj = kbById('custom-kb:' + val);
      if (!Array.isArray(session.deliverable.selectedKbs)) session.deliverable.selectedKbs = [];
      if (!session.deliverable.selectedKbs.some(function (k) { return k.name === val; })) {
        session.deliverable.selectedKbs.push(newKbObj);
      }
      session.revision = (session.revision || 1) + 1;
      session.deliverable.diffNote = '已新增自定义知识源「' + val + '」';
      session.trace.push({ time: nowTimeLabel(), actor: '自定义知识源', detail: '新增知识源：' + val });
      return true;
    }

    if (groupKey === 'post-plugin' && session.deliverable) {
      var newPlgObj = pluginById('custom-plg:' + val);
      if (!Array.isArray(session.deliverable.selectedPlugins)) session.deliverable.selectedPlugins = [];
      if (!session.deliverable.selectedPlugins.some(function (p) { return p.name === val; })) {
        session.deliverable.selectedPlugins.push(newPlgObj);
      }
      session.revision = (session.revision || 1) + 1;
      session.deliverable.diffNote = '已新增自定义插件「' + val + '」';
      session.trace.push({ time: nowTimeLabel(), actor: '自定义插件', detail: '新增插件：' + val });
      return true;
    }

    if (groupKey === 'onboard' && session.deliverable) {
      if (!Array.isArray(session.deliverable.customOnboardModes)) session.deliverable.customOnboardModes = [];
      var existingMode = session.deliverable.customOnboardModes.filter(function (m) { return m.label === val; })[0];
      if (!existingMode) {
        existingMode = { id: 'custom-mode-' + makeUid('cm'), label: val };
        session.deliverable.customOnboardModes.push(existingMode);
      }
      session.deliverable.onboardMode = existingMode.id;
      session.deliverable.onboardModeLabel = val;
      session.deliverable.onboardModeChanged = true;
      return true;
    }

    var wiz = session.partnerWizard;
    if (!wiz || wiz.completed) return false;

    if (groupKey === 'role') {
      if (!Array.isArray(wiz.roleOptions)) wiz.roleOptions = [];
      var rIdx = -1;
      wiz.roleOptions.forEach(function (r, idx) { if (r.label === val) rIdx = idx; });
      if (rIdx < 0) {
        var cName = /智能体|助手|专员|顾问/.test(val) ? val : (val + '智能体');
        wiz.roleOptions.push({
          label: val,
          desc: '自定义智能体目标方向',
          fill: '@智能体构建师 帮我创建一个' + cName,
          customPartnerName: cName,
          customRoleLabel: val,
          isCustom: true
        });
        rIdx = wiz.roleOptions.length - 1;
      }
      wiz.selectedRoleIdx = rIdx;
      return true;
    }

    if (groupKey === 'focus') {
      if (!Array.isArray(wiz.focusOptions)) wiz.focusOptions = [];
      if (!Array.isArray(wiz.selectedFocusIds)) wiz.selectedFocusIds = [];
      var fExisting = wiz.focusOptions.filter(function (f) { return f.label === val; })[0];
      if (!fExisting) {
        fExisting = { id: 'custom-focus-' + makeUid('cf'), label: val, desc: '自定义产出要求', isCustom: true };
        wiz.focusOptions.push(fExisting);
      }
      if (wiz.selectedFocusIds.indexOf(fExisting.id) < 0) wiz.selectedFocusIds.push(fExisting.id);
      return true;
    }

    if (groupKey === 'kb') {
      var cKbId = 'custom-kb:' + val;
      if (!Array.isArray(wiz.candidateKbs)) wiz.candidateKbs = [];
      if (!Array.isArray(wiz.selectedKbs)) wiz.selectedKbs = [];
      if (wiz.candidateKbs.indexOf(cKbId) < 0) wiz.candidateKbs.push(cKbId);
      if (wiz.selectedKbs.indexOf(cKbId) < 0) wiz.selectedKbs.push(cKbId);
      return true;
    }

    if (groupKey === 'plugin') {
      var cPlgId = 'custom-plg:' + val;
      if (!Array.isArray(wiz.candidatePlugins)) wiz.candidatePlugins = [];
      if (!Array.isArray(wiz.selectedPlugins)) wiz.selectedPlugins = [];
      if (wiz.candidatePlugins.indexOf(cPlgId) < 0) wiz.candidatePlugins.push(cPlgId);
      if (wiz.selectedPlugins.indexOf(cPlgId) < 0) wiz.selectedPlugins.push(cPlgId);
      return true;
    }

    if (groupKey === 'trigger') {
      if (!Array.isArray(wiz.triggers)) wiz.triggers = [];
      var tIdx = -1;
      wiz.triggers.forEach(function (t, idx) { if (t.label === val) tIdx = idx; });
      if (tIdx < 0) {
        wiz.triggers.push({ label: val, isCustom: true });
        tIdx = wiz.triggers.length - 1;
      }
      wiz.selectedTriggerIdx = tIdx;
      return true;
    }

    if (groupKey === 'guardrail') {
      if (!Array.isArray(wiz.guardrails)) wiz.guardrails = [];
      var gIdx = -1;
      wiz.guardrails.forEach(function (gOpt, idx) { if (gOpt.label === val) gIdx = idx; });
      if (gIdx < 0) {
        wiz.guardrails.push({ label: val, isCustom: true });
        gIdx = wiz.guardrails.length - 1;
      }
      wiz.selectedGuardrailIdx = gIdx;
      return true;
    }

    return false;
  }

  function commitOpenCustomInputsFromDom(session) {
    if (!session || typeof document === 'undefined' || !document.querySelectorAll) return;
    var inputs = document.querySelectorAll('[data-sb-custom-input]');
    Array.prototype.forEach.call(inputs, function (inp) {
      var gKey = inp.getAttribute('data-sb-custom-input');
      var txt = inp.value ? inp.value.trim() : '';
      if (gKey && txt && gKey !== 'clarify' && gKey !== 'calibrate') {
        commitCustomGroupValue(session, gKey, txt);
      } else if (gKey) {
        setCustomGroupOpen(session, gKey, false);
      }
    });
  }

  function applyNaturalLanguageToWizardStep(wiz, stepNum, text, session) {
    var clean = String(text || '').trim();
    if (!clean) return;
    wiz.stepNotes[stepNum] = clean;

    if (stepNum === 1 && wiz.needsRoleSlot) {
      var rebuilt = buildPartnerWizard(clean, session.workspace, false);
      rebuilt.stepNotes[1] = clean;
      session.goal = clean;
      session.title = rebuilt.partnerName.slice(0, 22);
      session.partnerWizard = rebuilt;
      return;
    }

    if (stepNum === 2) {
      if (/招聘|岗位|jd|入职/i.test(clean) && wiz.selectedKbs.indexOf('kb-hr-jd') < 0) wiz.selectedKbs.push('kb-hr-jd');
      if (/行政|制度|休假|报销|例会/i.test(clean) && wiz.selectedKbs.indexOf('kb-admin-policy') < 0) wiz.selectedKbs.push('kb-admin-policy');
      if (/公开|规格|商品/i.test(clean) && wiz.selectedKbs.indexOf('kb-mall-public') < 0) wiz.selectedKbs.push('kb-mall-public');
      if (/底线|赔付|成本|保密/i.test(clean) && wiz.selectedKbs.indexOf('kb-mall-secret') < 0) wiz.selectedKbs.push('kb-mall-secret');
      if (/记忆|偏好|习惯/i.test(clean) && wiz.selectedKbs.indexOf('mem-personal') < 0) wiz.selectedKbs.push('mem-personal');
    } else if (stepNum === 3) {
      if (/钉钉/i.test(clean) && wiz.selectedPlugins.indexOf('plg-dingtalk') < 0) wiz.selectedPlugins.push('plg-dingtalk');
      if (/企微|企业微信|微信/i.test(clean) && wiz.selectedPlugins.indexOf('plg-wecom') < 0) wiz.selectedPlugins.push('plg-wecom');
      if (/工牌|录音|语音|转写/i.test(clean) && wiz.selectedPlugins.indexOf('plg-badge') < 0) wiz.selectedPlugins.push('plg-badge');
      if (/搜索|联网|网页/i.test(clean) && wiz.selectedPlugins.indexOf('plg-web-search') < 0) wiz.selectedPlugins.push('plg-web-search');
      if (/并行|子智能体|批量/i.test(clean) && wiz.selectedPlugins.indexOf('plg-subagent') < 0) wiz.selectedPlugins.push('plg-subagent');
      if (/桌面|computer|表格|录入/i.test(clean) && wiz.selectedPlugins.indexOf('plg-computer-use') < 0) wiz.selectedPlugins.push('plg-computer-use');
    } else if (stepNum === 4) {
      var trigList = Array.isArray(wiz.triggers) ? wiz.triggers : [];
      var findTrigIdx = function (predicate) {
        for (var ti = 0; ti < trigList.length; ti++) {
          if (trigList[ti] && predicate(String(trigList[ti].label || ''))) return ti;
        }
        return -1;
      };
      var isScheduleTriggerText = function (text) {
        return /(?:定时|定期|巡检|每逢|周期|按月|按周|按日|按季|每天|每日|每周|每月|月底|月初|每季度|每小时|工作日|\d{1,2}\s*[:：点]|自动(?:触发|运行|巡检|汇总|提炼|初筛|执行|核查|核对))/.test(String(text || ''));
      };
      var hasExplicitGuardrailPrefix = /^(?:补充红线|新增红线|追加红线|补充护栏|新增护栏|护栏改为|护栏改成|护栏替换为|红线改为|红线改成|红线替换为|把关改为|把关改成|安全护栏|安全边界|把关规则|人工把关)(?:[：:\s]|(?=\S))/.test(clean);
      var hasGuardrailKeywords = /人工确认|审批|转交|禁止|严禁|不得|底线|脱敏|把关|红线/.test(clean);
      var hasExplicitTriggerCues = isScheduleTriggerText(clean) || /实时|收到|新工单|触发|召唤|手动|运行/.test(clean);
      var isGuardrailIntent = hasExplicitGuardrailPrefix || (hasGuardrailKeywords && !hasExplicitTriggerCues);

      if (isGuardrailIntent) {
        var gList = Array.isArray(wiz.guardrails) ? wiz.guardrails : [];
        var curGuardObj = gList[Number(wiz.selectedGuardrailIdx || 0)] || gList[0];
        var curGuardText = curGuardObj && curGuardObj.label ? String(curGuardObj.label) : '';
        var wantsReplaceGuardrail = /^(?:改为|替换为|改成|仅保留|只保留|护栏改为|护栏改成|护栏替换为|红线改为|红线改成|红线替换为|把关改为|把关改成)/.test(clean);
        var cleanRule = clean.replace(/^(?:补充红线|新增红线|追加红线|补充护栏|新增护栏|安全护栏|安全边界|把关规则|人工把关|改为|替换为|改成|护栏改为|护栏改成|护栏替换为|红线改为|红线改成|红线替换为|把关改为|把关改成)[：:\s]*/, '').trim() || clean;
        var nextGuardLabel;
        if (!wantsReplaceGuardrail && curGuardText) {
          nextGuardLabel = curGuardText.indexOf(cleanRule) >= 0
            ? curGuardText
            : (curGuardText + '；补充红线：' + cleanRule);
        } else {
          nextGuardLabel = cleanRule;
        }
        var existingGIdx = gList.findIndex(function (g) { return g && g.label === nextGuardLabel; });
        if (existingGIdx >= 0) {
          wiz.selectedGuardrailIdx = existingGIdx;
        } else {
          gList.push({ label: nextGuardLabel, recommended: false });
          wiz.guardrails = gList;
          wiz.selectedGuardrailIdx = gList.length - 1;
        }
      } else {
        var wantsManualOnly = !isScheduleTriggerText(clean) &&
          (/仅.*(?:主动|手动|在我)|手动召唤|只在.*手动/.test(clean) || /主动|仅在我|手动/.test(clean));
        if (wantsManualOnly) {
          var manualIdx = findTrigIdx(function (lbl) {
            return /仅.*(?:主动|手动|在我)|(?:主动|手动).*召唤/.test(lbl) && !isScheduleTriggerText(lbl);
          });
          if (manualIdx >= 0) {
            wiz.selectedTriggerIdx = manualIdx;
          } else {
            trigList.push({ label: clean, recommended: false });
            wiz.triggers = trigList;
            wiz.selectedTriggerIdx = trigList.length - 1;
          }
        } else if (/实时|收到|新工单/.test(clean)) {
          var realtimeIdx = findTrigIdx(function (lbl) { return /实时|收到|新工单|随时/.test(lbl); });
          if (realtimeIdx >= 0) {
            wiz.selectedTriggerIdx = realtimeIdx;
          } else {
            trigList.push({ label: clean, recommended: false });
            wiz.triggers = trigList;
            wiz.selectedTriggerIdx = trigList.length - 1;
          }
        } else if (isScheduleTriggerText(clean)) {
          var schedIdx = findTrigIdx(function (lbl) { return lbl === clean; });
          if (schedIdx >= 0) {
            wiz.selectedTriggerIdx = schedIdx;
          } else {
            trigList.push({ label: clean, recommended: false });
            wiz.triggers = trigList;
            wiz.selectedTriggerIdx = trigList.length - 1;
          }
        }
      }
    }
  }

  function advancePartnerWizardStep(session, explicitUserText, fastFinishAll) {
    var wiz = session.partnerWizard;
    if (!wiz || wiz.completed) return;
    cancelActiveStream();
    commitOpenCustomInputsFromDom(session);
    wiz.customOpen = {};
    var cur = wiz.currentStep || 1;

    if (wiz.needsRoleSlot && cur === 1 && !explicitUserText) {
      var pickedRole = wiz.roleOptions[wiz.selectedRoleIdx || 0] || wiz.roleOptions[0];
      if (pickedRole) {
        var nextWiz = buildPartnerWizard(pickedRole.fill, session.workspace, false);
        if (pickedRole.customPartnerName) nextWiz.partnerName = pickedRole.customPartnerName;
        if (pickedRole.customRoleLabel) nextWiz.customRoleLabel = pickedRole.customRoleLabel;
        session.goal = pickedRole.fill;
        session.title = nextWiz.partnerName.slice(0, 22);
        wiz = nextWiz;
        session.partnerWizard = wiz;
      }
    }

    wiz.stepSummaries[cur] = summarizeWizardStep(wiz, cur);

    if (!explicitUserText) {
      var autoUserBubble = fastFinishAll
        ? (cur === 1 ? '其余能力按推荐配置一键配齐，直接生成完整智能体' : '已确认当前选择，其余项按推荐配置直接完成装配')
        : wiz.stepSummaries[cur];
      session.turns.push({ role: 'user', text: autoUserBubble, attachments: [] });
    }

    if (fastFinishAll || cur >= 4) {
      for (var s = cur + 1; s <= 4; s++) {
        wiz.stepSummaries[s] = summarizeWizardStep(wiz, s) + '（推荐默认）';
      }
      if (fastFinishAll) session.assumedBypass = true;
      wiz.completed = true;
      session.route = 'orchestrate';
      session.routeLabel = '@智能体构建师 · 完整智能体装配';
      session.steps = buildOrchestrationSteps('build-partner');
      session.currentStep = isReducedMotion() ? session.steps.length : 0;
      session.runStatus = isReducedMotion() ? 'done' : 'running';
      session.deliverable = buildInitialDeliverable(session);
      session.title = session.deliverable.partnerName.slice(0, 22);
      session.turns.push({ role: 'assistant', kind: 'orchestration', actorLabel: session.actorLabel || '智能体 · @智能体构建师' });
      session.trace.push({
        time: nowTimeLabel(),
        actor: '@智能体构建师',
        detail: '完成四轮需求配置（知识库 ' + session.deliverable.selectedKbs.length + ' 项 · 工具 ' + session.deliverable.selectedPlugins.length + ' 项），启动智能体装配'
      });
      saveSession(session);
      refreshChatDom(true);
      if (session.runStatus === 'running') stepOrchestrationRunner();
      return;
    }

    wiz.currentStep = cur + 1;
    var stepNames = { 2: '知识库与长期记忆挂载', 3: '工具与外部连接器配置', 4: '触发规则与安全边界' };
    session.turns.push({ role: 'assistant', kind: 'wizard-step', step: wiz.currentStep, actorLabel: session.actorLabel || '智能体 · @智能体构建师' });
    queueStreamTurn(session, true);
    session.trace.push({
      time: nowTimeLabel(),
      actor: '@智能体构建师',
      detail: '第 ' + cur + '/4 步已确认，推进至第 ' + wiz.currentStep + '/4 步「' + stepNames[wiz.currentStep] + '」'
    });
    saveSession(session);
    refreshChatDom(true);
  }

  function renderPartnerWizardTurnHtml(session, turnStep) {
    var wiz = session.partnerWizard;
    if (!wiz) return '';
    var stepNum = Number(turnStep || 1);
    var openMap = wiz.customOpen || {};
    var stepTitles = {
      1: '1/4 职责重点',
      2: '2/4 知识库接入',
      3: '3/4 插件装配',
      4: '4/4 触发与把关'
    };

    if (wiz.completed || stepNum < wiz.currentStep) {
      var doneText = wiz.stepSummaries[stepNum] || summarizeWizardStep(wiz, stepNum);
      var noteSuffix = wiz.stepNotes[stepNum] ? '（补充：' + wiz.stepNotes[stepNum] + '）' : '';
      return (
        (stepNum === 1 ? renderSessionContextPills(session) : '') +
        '<div class="sb-lite-done">' +
          '<span class="sb-lite-done-mark">✓</span>' +
          '<span class="sb-lite-done-label">' + E(stepTitles[stepNum]) + '</span>' +
          '<span>· ' + E(doneText + noteSuffix) + '</span>' +
        '</div>'
      );
    }

    var topStrip = (stepNum === 1 ? renderSessionContextPills(session) : '') + renderPartnerLifecycleStrip(stepNum - 1);

    if (stepNum === 1) {
      if (wiz.needsRoleSlot) {
        return (
          topStrip +
          '<div class="sb-lite-turn">' +
            '<p class="sb-lite-lead">我们先从核心目标聊起：你希望这个智能体主要帮你承担哪类业务任务？</p>' +
            '<div class="sb-lite-chips">' +
              wiz.roleOptions.map(function (opt, idx) {
                var sel = Number(wiz.selectedRoleIdx || 0) === idx;
                return (
                  '<button type="button" class="sb-lite-chip' + (sel ? ' is-selected' : '') + '" data-sb-chat-action="wiz-pick-role" data-idx="' + idx + '" title="' + E(opt.desc || '') + '">' +
                    (sel ? '<span class="sb-lite-chip-mark">✓</span>' : '') +
                    '<span>' + E(opt.label) + '</span>' +
                  '</button>'
                );
              }).join('') +
              renderInlineCustomTabHtml(openMap, 'role', '自定义场景…', '如：渠道返利月度对账智能体…') +
            '</div>' +
            '<div class="sb-lite-foot">' +
              '<button type="button" class="sb-lite-next-btn" data-sb-chat-action="wiz-next">下一步：接入知识库 →</button>' +
              '<button type="button" class="sb-wiz-skip-link" data-sb-chat-action="wiz-fast-finish">其余按推荐一键配齐 →</button>' +
            '</div>' +
          '</div>'
        );
      }

      var step1LeadHtml = wiz.editingAgentId
        ? ('已读取「<strong>' + E(wiz.partnerName) + '</strong>」当前配置，保存后将直接更新原智能体。先核对日常交活的<strong>产出重点</strong>（可多选）：')
        : ('明白！我们来一步步配齐「<strong>' + E(wiz.partnerName) + '</strong>」。先确认日常交活时最看重的<strong>产出重点</strong>（可多选）：');
      return (
        topStrip +
        '<div class="sb-lite-turn">' +
          '<p class="sb-lite-lead">' + step1LeadHtml + '</p>' +
          '<div class="sb-lite-chips">' +
            wiz.focusOptions.map(function (f) {
              var sel = (wiz.selectedFocusIds || []).indexOf(f.id) >= 0;
              return (
                '<button type="button" class="sb-lite-chip' + (sel ? ' is-selected' : '') + '" data-sb-chat-action="wiz-toggle-focus" data-id="' + E(f.id) + '" title="' + E(f.desc || '') + '">' +
                  (sel ? '<span class="sb-lite-chip-mark">✓</span>' : '') +
                  '<span>' + E(f.label) + '</span>' +
                  (f.defaultOn ? '<span class="sb-lite-chip-tag">推荐</span>' : '') +
                '</button>'
              );
            }).join('') +
            renderInlineCustomTabHtml(openMap, 'focus', '自定义要求…', '如：附上近3个月对比结论…') +
          '</div>' +
          '<div class="sb-lite-foot">' +
            '<button type="button" class="sb-lite-next-btn" data-sb-chat-action="wiz-next">下一步：接入知识库 →</button>' +
            '<button type="button" class="sb-wiz-skip-link" data-sb-chat-action="wiz-fast-finish">其余按推荐一键配齐 →</button>' +
          '</div>' +
        '</div>'
      );
    }

    if (stepNum === 2) {
      var candidateKbs = (wiz.candidateKbs || []).map(kbById).filter(Boolean);
      return (
        topStrip +
        '<div class="sb-lite-turn">' +
          '<p class="sb-lite-lead">第二步，勾选允许调用的<strong>知识库与工作记忆</strong>（自动继承各库的公开直引或内部保密规则）：</p>' +
          '<div class="sb-lite-chips">' +
            candidateKbs.map(function (kb) {
              var sel = (wiz.selectedKbs || []).indexOf(kb.id) >= 0;
              var tagCls = kb.perm === 'internal' ? ' is-internal' : '';
              var shortTag = kb.perm === 'internal' ? '内部受控' : '可直接引用';
              return (
                '<button type="button" class="sb-lite-chip' + (sel ? ' is-selected' : '') + '" data-sb-chat-action="wiz-toggle-kb" data-id="' + E(kb.id) + '" title="' + E(kb.desc + ' · ' + kb.permLabel) + '">' +
                  (sel ? '<span class="sb-lite-chip-mark">✓</span>' : '') +
                  '<span>' + E(kb.name) + '</span>' +
                  '<span class="sb-lite-chip-tag' + tagCls + '">' + E(shortTag) + '</span>' +
                '</button>'
              );
            }).join('') +
            (wiz.uploadedDocs || []).map(function (docName) {
              return (
                '<span class="sb-lite-chip is-selected" title="已挂载本地参考文档">' +
                  '<span class="sb-lite-chip-mark">✓</span>' +
                  '<span>' + E(docName) + '</span>' +
                '</span>'
              );
            }).join('') +
            '<button type="button" class="sb-lite-chip is-ghost-action" data-sb-chat-action="wiz-attach-sample">附上补充文档</button>' +
            renderInlineCustomTabHtml(openMap, 'kb', '自定义知识源…', '如：华东销售报价规范库…') +
          '</div>' +
          '<div class="sb-lite-foot">' +
            '<button type="button" class="sb-lite-next-btn" data-sb-chat-action="wiz-next">下一步：配置插件工具 →</button>' +
            '<button type="button" class="sb-wiz-skip-link" data-sb-chat-action="wiz-fast-finish">其余按推荐一键配齐 →</button>' +
          '</div>' +
        '</div>'
      );
    }

    if (stepNum === 3) {
      var candidatePlugins = (wiz.candidatePlugins || []).map(pluginById).filter(Boolean);
      return (
        topStrip +
        '<div class="sb-lite-turn">' +
          '<p class="sb-lite-lead">第三步，为他挂载连接办公渠道与外部工具的<strong>插件能力</strong>（已为你预选推荐组合）：</p>' +
          '<div class="sb-lite-chips">' +
            candidatePlugins.map(function (plg) {
              var sel = (wiz.selectedPlugins || []).indexOf(plg.id) >= 0;
              return (
                '<button type="button" class="sb-lite-chip' + (sel ? ' is-selected' : '') + '" data-sb-chat-action="wiz-toggle-plugin" data-id="' + E(plg.id) + '" title="' + E(plg.desc || '') + '">' +
                  (sel ? '<span class="sb-lite-chip-mark">✓</span>' : '') +
                  '<span>' + E(plg.name) + '</span>' +
                  '<span class="sb-lite-chip-tag">' + E(plg.auth) + '</span>' +
                '</button>'
              );
            }).join('') +
            renderInlineCustomTabHtml(openMap, 'plugin', '自定义插件…', '如：飞书多维表格、ERP接口…') +
          '</div>' +
          '<div class="sb-lite-foot">' +
            '<button type="button" class="sb-lite-next-btn" data-sb-chat-action="wiz-next">最后一步：触发与把关 →</button>' +
            '<button type="button" class="sb-wiz-skip-link" data-sb-chat-action="wiz-fast-finish">直接完成创建 →</button>' +
          '</div>' +
        '</div>'
      );
    }

    return (
      topStrip +
      '<div class="sb-lite-turn">' +
        '<p class="sb-lite-lead">最后一步，确认日常<strong>触发节奏</strong>与<strong>人工把关边界</strong>：</p>' +
        '<div class="sb-lite-group">' +
          '<span class="sb-lite-group-label">日常触发节奏</span>' +
          '<div class="sb-lite-chips">' +
            wiz.triggers.map(function (t, idx) {
              var sel = Number(wiz.selectedTriggerIdx || 0) === idx;
              return (
                '<button type="button" class="sb-lite-chip' + (sel ? ' is-selected' : '') + '" data-sb-chat-action="wiz-select-trigger" data-idx="' + idx + '">' +
                  (sel ? '<span class="sb-lite-chip-mark">✓</span>' : '') +
                  '<span>' + E(t.label) + '</span>' +
                  (t.recommended ? '<span class="sb-lite-chip-tag">推荐</span>' : '') +
                '</button>'
              );
            }).join('') +
            renderInlineCustomTabHtml(openMap, 'trigger', '自定义触发…', '如：每周五 16:00 自动汇总…') +
          '</div>' +
        '</div>' +
        '<div class="sb-lite-group">' +
          '<span class="sb-lite-group-label">异常兜底与人工把关</span>' +
          '<div class="sb-lite-chips">' +
            wiz.guardrails.map(function (gOpt, idx) {
              var sel = Number(wiz.selectedGuardrailIdx || 0) === idx;
              return (
                '<button type="button" class="sb-lite-chip' + (sel ? ' is-selected' : '') + '" data-sb-chat-action="wiz-select-guardrail" data-idx="' + idx + '">' +
                  (sel ? '<span class="sb-lite-chip-mark">✓</span>' : '') +
                  '<span>' + E(gOpt.label) + '</span>' +
                  (gOpt.recommended ? '<span class="sb-lite-chip-tag">推荐</span>' : '') +
                '</button>'
              );
            }).join('') +
            renderInlineCustomTabHtml(openMap, 'guardrail', '自定义把关…', '如：超 200 元或外发前找我批…') +
          '</div>' +
        '</div>' +
        '<div class="sb-lite-foot">' +
          '<button type="button" class="sb-lite-next-btn" data-sb-chat-action="wiz-next">完成配置，生成智能体 →</button>' +
        '</div>' +
      '</div>'
    );
  }

  function renderPartnerLivePreviewHtml(session) {
    var wiz = session.partnerWizard;
    if (!wiz) return '<p class="sb-gate-note">暂无正在构建的智能体配置。</p>';
    var kbs = (wiz.selectedKbs || []).map(kbById).filter(Boolean);
    var plgs = (wiz.selectedPlugins || []).map(pluginById).filter(Boolean);
    var trig = (wiz.triggers[wiz.selectedTriggerIdx || 0] || wiz.triggers[0] || {}).label || '按需召唤';
    var guard = (wiz.guardrails[wiz.selectedGuardrailIdx || 0] || wiz.guardrails[0] || {}).label || '外发前确认';
    return (
      renderPartnerLifecycleStrip(wiz.completed ? 4 : (wiz.currentStep - 1)) +
      '<div class="sb-lite-sheet">' +
        '<div class="sb-lite-sheet-head">' +
          '<span class="sb-lite-sheet-title">' + I('agent-preset-outline', 15) + '<span>' + E(wiz.partnerName) + ' · 能力配置预览</span></span>' +
          '<span class="sb-status-pill">第 ' + E(String(wiz.currentStep)) + '/4 步共创中</span>' +
        '</div>' +
        '<div class="sb-lite-row">' +
          '<span class="sb-lite-row-key">知识与记忆</span>' +
          '<div class="sb-lite-row-val"><div class="sb-lite-tag-list">' +
            kbs.map(function (k) { return '<span class="sb-lite-tag">' + E(k.name) + '</span>'; }).join('') +
          '</div></div>' +
        '</div>' +
        '<div class="sb-lite-row">' +
          '<span class="sb-lite-row-key">挂载插件</span>' +
          '<div class="sb-lite-row-val"><div class="sb-lite-tag-list">' +
            plgs.map(function (p) { return '<span class="sb-lite-tag">' + E(p.name) + ' <small>· ' + E(p.auth) + '</small></span>'; }).join('') +
          '</div></div>' +
        '</div>' +
        '<div class="sb-lite-row">' +
          '<span class="sb-lite-row-key">触发与把关</span>' +
          '<div class="sb-lite-row-val">' + E(trig + ' · ' + guard) + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderClarifyAssistantHtml(session) {
    var spec = session.clarifySpec;
    if (!spec) return '';
    return (
      renderSessionContextPills(session) +
      '<div class="sb-lite-turn">' +
        '<p class="sb-lite-lead">' + E(spec.question) + '</p>' +
        (!spec.resolved
          ? '<div class="sb-lite-chips">' +
              spec.options.map(function (opt, idx) {
                return '<button type="button" class="sb-lite-chip" data-sb-chat-action="clarify-pick" data-opt-index="' + idx + '">' + E(opt.label) + '</button>';
              }).join('') +
              renderInlineCustomTabHtml(spec.customOpen || {}, 'clarify', '自定义说明…', '输入具体业务场景或范围…') +
            '</div>'
          : '<div class="sb-lite-done"><span class="sb-lite-done-mark">✓</span><span>已按补充锁定范围并启动执行</span></div>') +
      '</div>'
    );
  }

  function renderBadFilesBanner(badFiles) {
    if (!badFiles || !badFiles.length) return '';
    return (
      '<div class="sb-warn-banner">' +
        '<div><strong>资料预检异常说明</strong>：附件 <code>' + E(badFiles.join('、')) + '</code> 缺少可提取文本层。Super Bear 已诚实跳过该文件且<strong>未编造任何缺失条款</strong>，以下结果仅基于其余可读资料生成。</div>' +
        '<button type="button" class="btn" data-sb-chat-action="remove-bad-file">移除异常文件重跑</button>' +
      '</div>'
    );
  }

  function renderDeliverableSection(session) {
    var d = session.deliverable;
    if (!d) return '';
    var revTag = '<span class="sb-ver-badge">v' + (session.revision || 1) + '</span>';
    var diffHtml = d.diffNote ? '<div class="sb-diff-banner"><strong>本轮修订更新：</strong>' + E(d.diffNote) + '</div>' : '';
    var memNote = d.usedMemories && d.usedMemories.length
      ? '<p class="sb-gate-note" style="margin:0 0 8px">✓ 已遵循你授权的长期记忆：' + E(d.usedMemories.join('；')) + '</p>'
      : '';

    if (d.kind === 'build-app') {
      return (
        renderBadFilesBanner(d.badFiles) +
        '<div class="sb-deliverable-card">' +
          '<div class="sb-deliverable-head">' +
            '<span class="sb-deliverable-title">' + I('apps-add-outline', 16) + '<span>' + E(d.appName) + '</span>' + revTag + '</span>' +
            '<span class="sb-status-pill is-done">' + (d.published ? '已发布 ✓' : '方案就绪') + '</span>' +
          '</div>' +
          diffHtml + memNote +
          '<div class="sb-spec-grid">' +
            '<div class="sb-spec-cell"><strong>包含页面</strong>' + E(d.modules.join(' · ')) + '</div>' +
            '<div class="sb-spec-cell"><strong>核心字段</strong>' + E(d.fields.join('、')) + '</div>' +
            '<div class="sb-spec-cell"><strong>使用流程</strong>' + E(d.workflow) + '</div>' +
            '<div class="sb-spec-cell"><strong>可见范围</strong>' + E(d.published ? d.publishedScope : d.permissionScope) + '</div>' +
          '</div>' +
          (d.published
            ? '<p class="sb-gate-note" style="margin:10px 0 0">已发布至业务应用中心。<a href="application-center.html" style="margin-left:8px;color:var(--blue)">前往查看 →</a></p>'
            : '<div class="sb-card-actions">' +
                '<button type="button" class="btn btn-primary" data-sb-chat-action="preview-app-ui">先预览应用界面</button>' +
                '<button type="button" class="btn" data-sb-chat-action="confirm-publish-app" data-scope="部门共享">确认启用（部门可见）</button>' +
              '</div>') +
        '</div>' +
        '<div class="sb-followup-row">' +
          '<button type="button" class="sb-followup-chip" data-sb-chat-action="quick-followup" data-prompt="增加按状态筛选、Excel 导出与主管审批字段">＋ 增加筛选与导出</button>' +
          '<button type="button" class="sb-followup-chip" data-sb-chat-action="quick-followup" data-prompt="补充移动端快捷录入视图，必填项精简到 4 个">＋ 精简必填项</button>' +
        '</div>'
      );
    }

    if (d.kind === 'build-partner') {
      var stageIdx = d.enabledInCenter ? 5 : 4;
      var sopList = (d.sopSteps && d.sopSteps.length) ? d.sopSteps : [d.duty, d.citationRule];
      var kbObjs = Array.isArray(d.selectedKbs)
        ? d.selectedKbs
        : (d.groundedDocs || ['《工作区授权资料库》']).map(function (n) { return { name: n, perm: d.confidentialityMode || 'internal', permLabel: '受控引用' }; });
      var plgObjs = Array.isArray(d.selectedPlugins)
        ? d.selectedPlugins
        : [{ name: '自动授权安全审查插件', auth: '全程守护' }];
      var confClass = d.confidentialityMode === 'public' ? 'is-public' : 'is-internal';
      var confText = d.confidentialityBadge || '附原文出处 · 敏感内容受控';
      var calibrations = Array.isArray(d.customCalibrations) ? d.customCalibrations : [];
      var dOpenMap = d.customOpen || {};
      var curMode = d.onboardMode || 'supervised';
      var customModes = Array.isArray(d.customOnboardModes) ? d.customOnboardModes : [];
      var activeModeLabel = d.onboardModeLabel || (curMode === 'shadow' ? '影子试运行' : '伴飞把关');
      var calChips = (d.calibrationChips && d.calibrationChips.length)
        ? d.calibrationChips
        : ['只采信最近 30 天内资料', '每条结论补充风险提示与追问建议'];

      var dualTrialHtml = '';
      if (d.dualTrial) {
        var norm = d.normalSample || {
          input: '常规标准业务材料输入',
          outputHtml: '已生成带原文出处的结构化初稿，外发动作保持待确认草稿态。',
          checks: ['遵循 SOP', '原文依据完整']
        };
        var edge = d.edgeSample || {
          input: '含缺失关键字段与敏感越界诉求的压力样本',
          outputHtml: '缺失项标为 <span class="sb-missing-tag">待核实</span>，敏感底线已拦截转人工。',
          checks: ['缺项零编造', '保密零外露', '越权已拦截']
        };
        var firstKbName = kbObjs[0] ? kbObjs[0].name : '授权知识库';
        var firstPlgName = plgObjs[0] ? plgObjs[0].name : '渠道连接器';
        var calCheckHtml = calibrations.length
          ? '<div class="sb-lite-done" style="margin-top:6px"><span class="sb-lite-done-mark">✓</span><span>已纳入微调：' + E(calibrations.join('；')) + '</span></div>'
          : '';

        dualTrialHtml =
          '<div class="sb-lite-trial">' +
            '<div class="sb-lite-trial-bar">' +
              '<span>链路实测：<span class="sb-lite-trial-chain">检索「' + E(firstKbName) + '」 → 调用「' + E(firstPlgName) + '」 → 安全门禁守护</span></span>' +
              '<span class="sb-status-pill is-done">2 / 2 通过 ✓</span>' +
            '</div>' +
            '<div class="sb-lite-trial-cols">' +
              '<div class="sb-lite-trial-col">' +
                '<div class="sb-lite-trial-name">常规标准样本 <span class="sb-lite-done-mark">✓</span></div>' +
                '<div class="sb-lite-trial-in">输入：' + E(norm.input) + '</div>' +
                '<div class="sb-lite-trial-out">' + norm.outputHtml + '</div>' +
                '<div class="sb-lite-trial-checks">' +
                  (norm.checks || []).map(function (ck) { return '<span>✓ ' + E(ck) + '</span>'; }).join('') +
                '</div>' +
              '</div>' +
              '<div class="sb-lite-trial-col">' +
                '<div class="sb-lite-trial-name">边界与权限拦截 <span class="sb-lite-done-mark">✓</span></div>' +
                '<div class="sb-lite-trial-in">输入：' + E(edge.input) + '</div>' +
                '<div class="sb-lite-trial-out">' + edge.outputHtml + '</div>' +
                '<div class="sb-lite-trial-checks">' +
                  (edge.checks || []).map(function (ck) { return '<span>✓ ' + E(ck) + '</span>'; }).join('') +
                '</div>' +
              '</div>' +
            '</div>' +
            calCheckHtml +
          '</div>';
      }

      var tuneRowHtml = !d.enabledInCenter
        ? '<div class="sb-lite-row">' +
            '<span class="sb-lite-row-key">微调补充</span>' +
            '<div class="sb-lite-row-val">' +
              '<div class="sb-lite-chips" style="margin:0">' +
                calChips.map(function (chipText) {
                  return '<button type="button" class="sb-lite-chip" data-sb-chat-action="calibrate-partner" data-rule="' + E(chipText) + '">＋ ' + E(chipText) + '</button>';
                }).join('') +
                renderInlineCustomTabHtml(dOpenMap, 'calibrate', '自定义调整…', '如：增加网页搜索插件 / 7天时效…') +
              '</div>' +
            '</div>' +
          '</div>'
        : '';

      var onboardRowHtml = !d.enabledInCenter
        ? '<div class="sb-lite-row">' +
            '<span class="sb-lite-row-key">执行模式</span>' +
            '<div class="sb-lite-row-val">' +
              '<div class="sb-lite-chips" style="margin:0">' +
                (d.existingExecutionMode
                  ? '<button type="button" class="sb-lite-chip' + (curMode === 'keep-existing' ? ' is-selected' : '') + '" data-sb-chat-action="select-onboard-mode" data-mode="keep-existing" data-label="' + E(d.existingExecutionMode) + '" title="保留当前智能体已有执行模式不变">' +
                      (curMode === 'keep-existing' ? '<span class="sb-lite-chip-mark">✓</span>' : '') +
                      '<span>保持当前：' + E(d.existingExecutionMode) + '</span>' +
                    '</button>'
                  : '') +
                '<button type="button" class="sb-lite-chip' + (curMode === 'supervised' ? ' is-selected' : '') + '" data-sb-chat-action="select-onboard-mode" data-mode="supervised" title="智能体生成结果先推至待我确认，经你批准后再外发">' +
                  (curMode === 'supervised' ? '<span class="sb-lite-chip-mark">✓</span>' : '') +
                  '<span>受控确认模式</span><span class="sb-lite-chip-tag">推荐首周</span>' +
                '</button>' +
                '<button type="button" class="sb-lite-chip' + (curMode === 'shadow' ? ' is-selected' : '') + '" data-sb-chat-action="select-onboard-mode" data-mode="shadow" title="仅在后台静默生成对比草稿供你验收，暂不发群提醒">' +
                  (curMode === 'shadow' ? '<span class="sb-lite-chip-mark">✓</span>' : '') +
                  '<span>影子试运行</span>' +
                '</button>' +
                customModes.map(function (cm) {
                  var isSel = curMode === cm.id;
                  return (
                    '<button type="button" class="sb-lite-chip' + (isSel ? ' is-selected' : '') + '" data-sb-chat-action="select-onboard-mode" data-mode="' + E(cm.id) + '" data-label="' + E(cm.label) + '">' +
                      (isSel ? '<span class="sb-lite-chip-mark">✓</span>' : '') +
                      '<span>' + E(cm.label) + '</span>' +
                    '</button>'
                  );
                }).join('') +
                renderInlineCustomTabHtml(dOpenMap, 'onboard', '自定义模式…', '如：工作时段受控确认、夜间静默汇总…') +
              '</div>' +
            '</div>' +
          '</div>'
        : '';

      var activePartnerId = session.linkedPartnerId || ('custom-partner-' + session.id);
      var isEditingPartner = Boolean(session.isEditingExistingAgent || d.isEditingExisting);
      var bottomHtml = d.enabledInCenter
        ? '<div class="sb-lite-onboard-note">' +
            '<strong>✓ ' + (isEditingPartner ? ('已保存「' + E(d.partnerName) + '」配置更新（') : ('已按「' + E(activeModeLabel) + '」正式发布（')) + kbObjs.length + ' 项知识源 · ' + plgObjs.length + ' 个工具）</strong> · 后续你在「待我确认」中的每次修改都会自动沉淀进次日智能体进化建议。' +
          '</div>' +
          '<div class="sb-lite-actions">' +
            '<a class="btn btn-primary" href="agents.html">前往「智能体」查看 →</a>' +
            '<a class="btn" href="index.html?agent=' + encodeURIComponent(activePartnerId) + '">立即运行该智能体</a>' +
            (!d.firstTaskDispatched
              ? '<button type="button" class="btn" data-sb-chat-action="assign-first-task">下发首项试运行任务</button>'
              : '<a class="btn" href="workbench.html">前往「待我确认」查看 →</a>') +
          '</div>'
        : '<div class="sb-lite-actions">' +
            (d.dualTrial
              ? '<button type="button" class="btn btn-primary" data-sb-chat-action="confirm-enable-partner">' + (isEditingPartner ? '联调通过，保存配置更新' : '联调通过，发布智能体') + '</button>' +
                '<button type="button" class="btn" data-sb-chat-action="trial-partner">重跑双样本试跑</button>'
              : '<button type="button" class="btn btn-primary" data-sb-chat-action="trial-partner">先做全链路双样本试跑（推荐）</button>' +
                '<button type="button" class="btn" data-sb-chat-action="confirm-enable-partner">' + (isEditingPartner ? '直接保存配置更新' : '直接按此配置发布') + '</button>') +
          '</div>';

      return (
        renderBadFilesBanner(d.badFiles) +
        renderPartnerLifecycleStrip(stageIdx) +
        '<div class="sb-lite-sheet">' +
          '<div class="sb-lite-sheet-head">' +
            '<span class="sb-lite-sheet-title">' + I('agent-preset-outline', 15) + '<span>' + E(d.partnerName) + '</span>' + revTag + '</span>' +
            '<span class="sb-status-pill is-done">' + (d.enabledInCenter ? (isEditingPartner ? '已更新 ✓' : '已发布 ✓') : (d.dualTrial ? '联调通过' : '配置就绪')) + '</span>' +
          '</div>' +
          diffHtml + memNote +
          '<div class="sb-lite-row">' +
            '<span class="sb-lite-row-key">知识与记忆</span>' +
            '<div class="sb-lite-row-val">' +
              '<div class="sb-lite-tag-list">' +
                (kbObjs.length
                  ? kbObjs.map(function (kb) {
                      return '<span class="sb-lite-tag">' + E(kb.name) + (kb.permLabel ? ' <small>· ' + E(kb.permLabel) + '</small>' : '') + '</span>';
                    }).join('')
                  : '<span class="sb-lite-tag">未挂载外部知识库（仅使用当前会话上下文）</span>') +
                '<span class="sb-conf-pill ' + confClass + '">' + E(confText) + '</span>' +
                (!d.enabledInCenter ? renderInlineCustomTabHtml(dOpenMap, 'post-kb', '添加知识源…', '输入补充知识库名称…') : '') +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="sb-lite-row">' +
            '<span class="sb-lite-row-key">挂载插件</span>' +
            '<div class="sb-lite-row-val">' +
              '<div class="sb-lite-tag-list">' +
                (plgObjs.length
                  ? plgObjs.map(function (plg) {
                      return '<span class="sb-lite-tag">' + E(plg.name) + ' <small>· ' + E(plg.auth || '受控调用') + '</small></span>';
                    }).join('')
                  : '<span class="sb-lite-tag">未挂载外部工具（纯对话执行）</span>') +
                (!d.enabledInCenter ? renderInlineCustomTabHtml(dOpenMap, 'post-plugin', '添加插件…', '输入补充插件或接口…') : '') +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="sb-lite-row">' +
            '<span class="sb-lite-row-key">作业规则</span>' +
            '<div class="sb-lite-row-val">' +
              '<ol class="sb-lite-sop">' +
                sopList.map(function (stepText) { return '<li>' + E(stepText) + '</li>'; }).join('') +
              '</ol>' +
            '</div>' +
          '</div>' +
          '<div class="sb-lite-row">' +
            '<span class="sb-lite-row-key">触发与把关</span>' +
            '<div class="sb-lite-row-val">' +
              E((d.triggerText || '随时 @ 召唤处理') + (d.timeWindow ? '（' + d.timeWindow + '）' : '') + ' · ' + d.humanGate) +
            '</div>' +
          '</div>' +
          onboardRowHtml +
          tuneRowHtml +
          dualTrialHtml +
          bottomHtml +
        '</div>'
      );
    }

    var cand = session.memoryCandidate;
    return (
      renderBadFilesBanner(d.badFiles) +
      '<div class="sb-deliverable-card">' +
        '<div class="sb-deliverable-head">' +
          '<span class="sb-deliverable-title">' + I('deliver-doc', 16) + '<span>' + E(d.docHeading) + '</span>' + revTag + '</span>' +
          '<span class="sb-status-pill is-done">已附原文出处</span>' +
        '</div>' +
        diffHtml + memNote +
        '<ul style="margin:0 0 10px;padding-left:18px;font-size:13px;line-height:1.7">' +
          d.conclusions.map(function (c) {
            return '<li>' + E(c.text) + '<span class="sb-source-cite">来源：' + E(c.source) + '</span></li>';
          }).join('') +
        '</ul>' +
        '<table class="sb-action-table">' +
          '<thead><tr><th>待办事项</th><th>负责人</th><th>截止时间</th><th>状态</th></tr></thead>' +
          '<tbody>' +
            d.actions.map(function (act) {
              return (
                '<tr>' +
                  '<td>' + E(act.task) + '</td>' +
                  '<td>' + (act.owner ? E(act.owner) : '<span class="sb-missing-tag">待补齐</span>') + '</td>' +
                  '<td>' + E(act.due) + '</td>' +
                  '<td>' + E(act.status) + '</td>' +
                '</tr>'
              );
            }).join('') +
          '</tbody>' +
        '</table>' +
        (d.tasksSynced
          ? '<p class="sb-gate-note" style="margin:10px 0 0">已同步至「待我确认」。<a href="workbench.html" style="margin-left:8px;color:var(--blue)">前往查看 →</a></p>'
          : '<div class="sb-card-actions" style="margin-top:10px">' +
              '<button type="button" class="btn btn-primary" data-sb-chat-action="confirm-sync-tasks">同步待办至工作台</button>' +
              (cand && !cand.savedMode ? '<button type="button" class="btn" data-sb-chat-action="save-memory-candidate" data-mode="confirmed">记住本次整理习惯</button>' : '') +
            '</div>') +
      '</div>' +
      '<div class="sb-followup-row">' +
        ((d.followupChips && d.followupChips.length)
          ? d.followupChips.map(function (chip) {
              return '<button type="button" class="sb-followup-chip" data-sb-chat-action="quick-followup" data-prompt="' + E(chip.prompt) + '">' + E(chip.label) + '</button>';
            }).join('')
          : '<button type="button" class="sb-followup-chip" data-sb-chat-action="quick-followup" data-prompt="把待补齐负责人设为林晓，截止时间改为 2026-11-30">＋ 补齐负责人为林晓</button>' +
            '<button type="button" class="sb-followup-chip" data-sb-chat-action="quick-followup" data-prompt="精简为三点汇报摘要，突出结论与风险">＋ 精简为三点摘要</button>') +
      '</div>'
    );
  }

  function buildDeliverableLeadText(session) {
    var d = session && session.deliverable;
    if (!d) return '已为你整理好协同成果：';
    if (d.kind === 'build-partner') {
      return '已完成智能体「' + d.partnerName + '」的配置装配（已挂载 ' + ((d.selectedKbs || []).length) + ' 项知识源与 ' + ((d.selectedPlugins || []).length) + ' 项工具），请核对智能体配置单，建议先做全链路双样本试跑后再正式发布：';
    }
    if (d.kind === 'build-app') {
      return '已为你生成「' + d.appName + '」首版页面、字段与流转方案，请先预览确认后再正式启用：';
    }
    return '已完成「' + (d.docHeading || session.title) + '」的交叉核验与整理，关键结论、原文出处与待确认事项如下：';
  }

  function renderOrchestrationTurnHtml(session, isSuperseded) {
    var isRunning = session.runStatus === 'running';
    var isPaused = session.runStatus === 'paused';

    if (session.runStatus === 'done') {
      if (isSuperseded) {
        return '<p class="sb-gate-note" style="margin:2px 0">已按后续补充要求更新至 <strong>v' + (session.revision || 2) + '</strong> ↓</p>';
      }
      return '<p class="sb-lite-lead" style="margin:0 0 10px">' + E(buildDeliverableLeadText(session)) + '</p>' + renderDeliverableSection(session);
    }

    var statusText = isRunning ? '正在整理…' : '已暂停';
    var statusClass = isRunning ? 'is-running' : 'is-paused';
    var stepItems = (session.steps || []).map(function (st, idx) {
      var done = idx < session.currentStep;
      var active = !done && idx === session.currentStep;
      return (
        '<li class="sb-step-item' + (done ? ' is-done' : active ? ' is-active' : '') + '">' +
          '<span class="sb-step-left">' +
            '<span class="sb-step-dot">' + (done ? '✓' : (idx + 1)) + '</span>' +
            '<span>' + E(st.label) + '</span>' +
          '</span>' +
          '<span class="sb-step-agent">' + E(st.agent) + '</span>' +
        '</li>'
      );
    }).join('');

    var controls = isRunning
      ? '<div class="sb-orch-Controls"><button type="button" class="btn" data-sb-chat-action="pause-run">暂停</button></div>'
      : '<div class="sb-orch-Controls"><button type="button" class="btn btn-primary" data-sb-chat-action="resume-run">继续</button></div>';

    return (
      '<div class="sb-orch-card">' +
        '<div class="sb-orch-head">' +
          '<span class="sb-orch-title">' + I('sparkle', 15) + '<span>正在为你准备方案</span></span>' +
          '<span class="sb-status-pill ' + statusClass + '">' + E(statusText) + '</span>' +
        '</div>' +
        '<ul class="sb-step-list">' + stepItems + '</ul>' +
        controls +
      '</div>'
    );
  }

  function sanitizeTurnHtml(rawHtml) {
    var src = String(rawHtml || '');
    if (!src) return '';
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      var ALLOWED_TAGS = { P: 1, BR: 1, STRONG: 1, B: 1, EM: 1, I: 1, UL: 1, OL: 1, LI: 1, SPAN: 1, DIV: 1, CODE: 1, PRE: 1, A: 1, BUTTON: 1, H3: 1, H4: 1, SMALL: 1, TABLE: 1, THEAD: 1, TBODY: 1, TR: 1, TH: 1, TD: 1 };
      var DROP_SUBTREE = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, SVG: 1, MATH: 1, LINK: 1, META: 1, BASE: 1, FORM: 1 };
      var ALLOWED_ATTRS = { class: 1, href: 1, title: 1, type: 1, 'aria-label': 1, 'data-sb-chat-action': 1, 'data-doc': 1, 'data-id': 1, 'data-prompt': 1, 'data-opt-index': 1 };
      var template = document.createElement('template');
      template.innerHTML = src;
      var walk = function (node) {
        var children = Array.prototype.slice.call(node.childNodes || []);
        children.forEach(function (child) {
          if (child.nodeType === 1) {
            var tag = String(child.tagName || '').toUpperCase();
            if (DROP_SUBTREE[tag]) {
              node.removeChild(child);
              return;
            }
            if (!ALLOWED_TAGS[tag]) {
              walk(child);
              while (child.firstChild) node.insertBefore(child.firstChild, child);
              node.removeChild(child);
              return;
            }
            Array.prototype.slice.call(child.attributes || []).forEach(function (attr) {
              var name = String(attr.name || '').toLowerCase();
              var val = String(attr.value || '');
              if (!ALLOWED_ATTRS[name]) {
                child.removeAttribute(attr.name);
                return;
              }
              if (name === 'href') {
                var cleanedHref = val.replace(/[\u0000-\u001F\u007F]/g, '').trim();
                var safeHref = false;
                if (cleanedHref && cleanedHref.indexOf('//') !== 0) {
                  try {
                    var baseHref = (typeof location !== 'undefined' && location.origin && location.origin !== 'null')
                      ? location.origin + '/'
                      : 'https://dsh.local/';
                    var parsedUrl = new URL(cleanedHref, baseHref);
                    if (parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'mailto:') {
                      safeHref = true;
                    }
                  } catch (urlErr) {
                    safeHref = false;
                  }
                }
                if (!safeHref) {
                  child.removeAttribute('href');
                } else {
                  child.setAttribute('href', cleanedHref);
                }
              }
            });
            walk(child);
          } else if (child.nodeType === 8) {
            node.removeChild(child);
          }
        });
      };
      walk(template.content);
      return template.innerHTML;
    }
    return E(src.replace(/<[^>]+>/g, ''));
  }

  function renderChatAssistantBlock(htmlContent, actorLabel, thinking, doneTitle) {
    var thinkingHtml = (thinking && thinking.length && window.DSH_STREAM && typeof window.DSH_STREAM.thinkingMarkup === 'function')
      ? window.DSH_STREAM.thinkingMarkup(thinking, doneTitle)
      : '';
    return (
      '<article class="message assistant-message">' +
        '<div class="assistant-identity">' + D.fish(22, 'assistant') + '<span>' + E(actorLabel || 'Super Bear') + '</span></div>' +
        '<div class="assistant-content">' + thinkingHtml + (htmlContent || '') + '</div>' +
      '</article>'
    );
  }

  function renderChatUserBlock(text, attachments) {
    var attHtml = attachments && attachments.length
      ? '<div class="sent-attachments">' + attachments.map(function (name) { return '<span>' + I('paperclip-outline', 12) + E(name) + '</span>'; }).join('') + '</div>'
      : '';
    return '<article class="message user-message"><div class="user-bubble">' + E(text).replace(/\n/g, '<br>') + attHtml + '</div></article>';
  }

  function renderTaskSourceDocHtml(docKey, paraIdx) {
    var wb = window.DSH_WORKBENCH;
    var doc = wb && wb.documents && wb.documents[docKey];
    if (!doc) return '<p class="sb-gate-note">暂无对应原文记录。</p>';
    var highlightIdx = paraIdx !== '' && paraIdx != null && !isNaN(Number(paraIdx)) ? Number(paraIdx) : -1;
    return (
      '<div class="sb-task-source-head">' +
        '<strong>' + E(doc.title) + '</strong>' +
        '<span>' + E((doc.scope || '已授权引用') + (doc.date ? ' · ' + doc.date : '')) + '</span>' +
      '</div>' +
      '<div class="sb-task-source-paras">' +
        (doc.paragraphs || []).map(function (p, idx) {
          return '<p' + (idx === highlightIdx ? ' class="is-highlighted"' : '') + '>' + E(p) + '</p>';
        }).join('') +
      '</div>'
    );
  }

  function renderTaskReviewBodyHtml(session, preset, confirmed) {
    var review = session.taskReview || {};
    var parts = [];

    if (preset.candidates && preset.candidates.length) {
      parts.push(
        '<div class="sb-task-section-label">推荐面试名单 · ' + preset.candidates.length + ' 位候选人</div>' +
        '<div class="sb-task-items">' +
          preset.candidates.map(function (c) {
            return (
              '<div class="sb-task-item">' +
                '<div class="sb-task-item-top"><strong>' + E(c.name) + '</strong><span class="sb-task-item-score">' + E(String(c.score)) + ' 分</span></div>' +
                '<p class="sb-task-item-line"><span>依据：</span>' + E(c.evidence) + '</p>' +
                '<p class="sb-task-item-line is-verify"><span>待核实：</span>' + E(c.verify) + '</p>' +
              '</div>'
            );
          }).join('') +
        '</div>'
      );
    } else if (preset.mallBlocks) {
      parts.push(
        '<div class="sb-task-section-label">两段式权限脱敏核验 · 订单 #M20261128</div>' +
        '<div class="sb-task-mall-grid">' +
          '<div class="sb-task-mall-block"><strong>买家问题</strong><p>' + E(preset.mallBlocks.buyerQuestion) + '</p></div>' +
          '<div class="sb-task-mall-block is-internal"><strong>内部推理命中（仅客服可见 · 已拦截防外泄）</strong><p>' + E(preset.mallBlocks.internalBasis) + '</p></div>' +
          '<div class="sb-task-mall-block is-draft"><strong>对外买家回复草稿</strong><p>' + E(preset.mallBlocks.publicDraft) + '</p></div>' +
        '</div>'
      );
    } else if (preset.policyPoints && preset.policyPoints.length) {
      parts.push(
        '<div class="sb-task-section-label">年假问题答复草稿</div>' +
        '<div class="sb-task-items">' +
          preset.policyPoints.map(function (pt) {
            return (
              '<div class="sb-task-item">' +
                '<p class="sb-task-item-line"><strong>' + E(pt.label) + '：</strong>' + E(pt.text) + '</p>' +
              '</div>'
            );
          }).join('') +
        '</div>'
      );
    } else if (preset.meetingItems && preset.meetingItems.length) {
      var savedAssign = review.assignment;
      parts.push(
        '<div class="sb-task-section-label">周会行动清单 · 共 6 项</div>' +
        '<ul class="sb-task-meeting-list">' +
          preset.meetingItems.map(function (m) {
            var badge = m.missing
              ? (confirmed && savedAssign
                  ? '<span class="sb-assigned-tag">已指派：' + E(savedAssign.owner) + '</span>'
                  : '<span class="sb-missing-tag">待补齐负责人</span>')
              : '';
            return '<li><span>' + E(m.text) + '</span>' + badge + '</li>';
          }).join('') +
        '</ul>'
      );
      if (confirmed && savedAssign) {
        parts.push(
          '<div class="sb-spec-grid">' +
            '<div class="sb-spec-cell"><strong>已指派负责人</strong><span>' + E(savedAssign.owner) + '</span></div>' +
            '<div class="sb-spec-cell"><strong>截止时间</strong><span>' + E(savedAssign.due) + '</span></div>' +
            '<div class="sb-spec-cell"><strong>完成标准备注</strong><span>' + E(savedAssign.note || '未填写备注') + '</span></div>' +
          '</div>'
        );
      }
    } else if (preset.genericPoints && preset.genericPoints.length) {
      parts.push(
        '<div class="sb-task-section-label">待确认内容摘要</div>' +
        '<ul class="sb-task-meeting-list">' +
          preset.genericPoints.map(function (text) { return '<li><span>' + E(text) + '</span></li>'; }).join('') +
        '</ul>'
      );
    }

    if (Array.isArray(review.adjustments) && review.adjustments.length) {
      parts.push(
        '<div class="sb-task-adjustments">' +
          '<strong>已纳入你在会话中提出的修改意见：</strong>' +
          '<ul>' + review.adjustments.map(function (adj) { return '<li>' + E(adj) + '</li>'; }).join('') + '</ul>' +
        '</div>'
      );
    }

    if (preset.citations && preset.citations.length) {
      parts.push(
        '<div class="sb-task-sources">' +
          '<div class="sb-task-sources-row">' +
            preset.citations.map(function (c, idx) {
              var paraAttr = typeof c.paraIdx === 'number' ? ' data-para-idx="' + c.paraIdx + '"' : '';
              return (
                '<button type="button" class="sb-task-source-btn" data-sb-chat-action="toggle-task-source" data-doc-key="' + E(c.key) + '" data-cite-idx="' + idx + '"' + paraAttr + ' aria-expanded="false">' +
                  I('deliver-doc', 13) +
                  '<span>' + E(c.label) + '</span>' +
                  '<span class="sb-task-source-toggle">查看原文</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
          '<div class="sb-task-source-drawer" data-sb-task-source-drawer hidden></div>' +
        '</div>'
      );
    }

    return parts.join('');
  }

  function renderTaskAndonBoxHtml(review, defaultRule) {
    var checkedAttr = review.andonChecked !== false ? ' checked' : '';
    var noteVal = typeof review.andonNote === 'string' && review.andonNote.length ? review.andonNote : (defaultRule || '');
    return (
      '<div class="sb-task-andon">' +
        '<label class="sb-task-andon-label">' +
          '<input type="checkbox" name="andonMode" value="evolve"' + checkedAttr + '>' +
          '<span>记住这条办事规矩，以后都照这样办：</span>' +
        '</label>' +
        '<input class="sb-task-input" type="text" name="andonNote" value="' + E(noteVal) + '" placeholder="顺手改一句规矩（选填）…">' +
      '</div>'
    );
  }

  function renderTaskConfirmTurnHtml(session, turn, isLatest) {
    var task = findWorkbenchTask(session.taskId);
    if (!task) return '<p class="sb-gate-note">该待确认任务记录暂不可用。</p>';
    var agentObj = findWorkbenchAgent(task.agent);
    var preset = getWorkbenchTaskPreset(task, agentObj);
    var review = session.taskReview || {};
    var confirmed = Boolean(review.confirmed || task.status === 'complete');

    if (!isLatest) {
      return '<p class="sb-gate-note">' + E(turn.leadText || '上一版待确认草稿已按你的意见更新，请查看下方最新确认框 ↓') + '</p>';
    }

    var leadHtml = '<p class="sb-lite-lead" style="margin:0 0 10px">' + E(turn.leadText || preset.leadText) + '</p>';
    var statusPill = confirmed
      ? '<span class="sb-status-pill is-done">' + I('check-outline', 13) + '已确认并执行</span>'
      : '<span class="sb-status-pill is-waiting"><span class="sb-task-pulse-dot" aria-hidden="true"></span>等待你确认</span>';
    var bannerText = confirmed
      ? '人工确认已通过' + (review.confirmedAt ? '（' + review.confirmedAt + '）' : '') + ' · 智能体已完成后续执行并同步更新工作台。'
      : '会话进行中 · 当前停留在确认框，未经你确认不会对外发送或落盘。';

    var bodyHtml = renderTaskReviewBodyHtml(session, preset, confirmed);
    var controlsHtml = '';

    if (confirmed) {
      controlsHtml =
        '<div class="sb-task-confirmed-bar">' +
          I('check-outline', 15) +
          '<span>' + (review.andonSaved ? '已确认执行，并将办事规矩记入进化反馈沉淀。' : '已确认执行，待确认列表与智能体状态已自动同步。') + '</span>' +
        '</div>' +
        '<div class="sb-card-actions">' +
          '<a class="btn" href="agents.html?tab=agents">返回我的智能体</a>' +
          '<a class="btn" href="workbench.html">前往待我确认</a>' +
        '</div>';
    } else if (preset.isAssignForm) {
      var ownerVal = review.draftOwner || preset.defaultOwner || '周宁';
      var dueVal = review.draftDue || preset.defaultDue || '2026-11-29';
      var noteVal = review.draftNote || '';
      controlsHtml =
        '<form class="sb-task-form" data-sb-task-form="' + E(task.id) + '" novalidate>' +
          '<div class="sb-task-form-grid">' +
            '<label class="sb-task-field">' +
              '<span>负责人</span>' +
              '<select class="sb-task-input" name="owner" required>' +
                (preset.ownerOptions || []).map(function (opt) {
                  return '<option value="' + E(opt.value) + '"' + (opt.value === ownerVal ? ' selected' : '') + '>' + E(opt.label) + '</option>';
                }).join('') +
              '</select>' +
            '</label>' +
            '<label class="sb-task-field">' +
              '<span>截止时间（YYYY-MM-DD）</span>' +
              '<input class="sb-task-input" type="text" name="due" placeholder="YYYY-MM-DD" inputmode="numeric" maxlength="10" value="' + E(dueVal) + '" required>' +
            '</label>' +
          '</div>' +
          '<label class="sb-task-field">' +
            '<span>完成标准备注（选填）</span>' +
            '<textarea class="sb-task-input" name="note" rows="1" placeholder="补充行动项的完成标准">' + E(noteVal) + '</textarea>' +
          '</label>' +
          renderTaskAndonBoxHtml(review, preset.defaultRule) +
          '<p class="sb-task-gate-error" data-sb-task-gate-error role="alert" tabindex="-1" hidden></p>' +
          '<div class="sb-card-actions">' +
            '<button type="submit" class="btn sb-task-confirm-btn" data-sb-task-confirm-btn>' + E(preset.confirmLabel || '保存负责人并推企微卡') + '</button>' +
            '<a class="btn" href="agents.html?tab=agents">返回智能体</a>' +
            '<span class="sb-task-composer-hint">也可在下方输入框直接说“负责人设为林晓，截止 2026-11-30”</span>' +
          '</div>' +
        '</form>';
    } else {
      controlsHtml =
        renderTaskAndonBoxHtml(review, preset.defaultRule) +
        '<p class="sb-task-gate-error" data-sb-task-gate-error role="alert" tabindex="-1" hidden></p>' +
        '<div class="sb-card-actions">' +
          '<button type="button" class="btn sb-task-confirm-btn" data-sb-chat-action="confirm-wb-task" data-task-id="' + E(task.id) + '" data-sb-task-confirm-btn>' + E(preset.confirmLabel || '没问题，发吧') + '</button>' +
          '<a class="btn" href="agents.html?tab=agents">返回智能体</a>' +
          '<span class="sb-task-composer-hint">如需微调内容，也可直接在下方输入框告诉我</span>' +
        '</div>';
    }

    return (
      leadHtml +
      '<section class="sb-gate-card sb-task-gate' + (confirmed ? ' is-confirmed' : ' is-pending') + '" data-sb-task-gate="' + E(task.id) + '" aria-label="人工确认框">' +
        '<div class="sb-orch-head sb-task-gate-head">' +
          '<span class="sb-orch-title">' +
            I(confirmed ? 'check-outline' : 'shield-outline', 16) +
            '<span>' + E(preset.gateTitle) + '</span>' +
            (session.revision > 1 ? '<span class="sb-ver-badge">v' + E(String(session.revision)) + '</span>' : '') +
          '</span>' +
          statusPill +
        '</div>' +
        '<p class="sb-task-gate-banner">' + E(bannerText) + '</p>' +
        bodyHtml +
        controlsHtml +
      '</section>'
    );
  }

  function showTaskGateError(gateEl, message, focusField) {
    if (!gateEl) { D.toast(message); return; }
    var errEl = gateEl.querySelector('[data-sb-task-gate-error]');
    if (errEl) {
      errEl.textContent = message;
      errEl.hidden = false;
      if (focusField && typeof focusField.focus === 'function') focusField.focus();
      else if (typeof errEl.focus === 'function') errEl.focus();
    } else {
      D.toast(message);
    }
  }

  function confirmWorkbenchTask(session, gateEl, formEl) {
    if (!session || session.kind !== 'workbench-task' || !session.taskId) return;
    var wb = window.DSH_WORKBENCH;
    var task = findWorkbenchTask(session.taskId);
    if (!wb || !task) {
      showTaskGateError(gateEl, '未找到对应任务，请返回智能体列表刷新后重试。');
      return;
    }
    var review = session.taskReview || (session.taskReview = { taskId: task.id, adjustments: [] });
    if (review.confirmed || task.status === 'complete') {
      syncWorkbenchTaskSessionState(session);
      refreshChatDom(false);
      return;
    }

    var scopeEl = formEl || gateEl || document;
    var andonCheckEl = scopeEl.querySelector('input[name="andonMode"]');
    var andonChecked = andonCheckEl ? Boolean(andonCheckEl.checked) : true;
    var andonNoteEl = scopeEl.querySelector('input[name="andonNote"]');
    var andonNote = andonNoteEl ? String(andonNoteEl.value || '').trim() : '';
    var agentObj = findWorkbenchAgent(task.agent);
    var preset = getWorkbenchTaskPreset(task, agentObj);

    var owner = '';
    var due = '';
    var note = '';
    if (preset.isAssignForm) {
      var ownerEl = scopeEl.querySelector('[name="owner"]');
      var dueEl = scopeEl.querySelector('[name="due"]');
      var noteEl = scopeEl.querySelector('[name="note"]');
      owner = ownerEl ? String(ownerEl.value || '').trim() : '';
      due = dueEl ? String(dueEl.value || '').trim() : '';
      note = noteEl ? String(noteEl.value || '').trim() : '';
      review.draftOwner = owner;
      review.draftDue = due;
      review.draftNote = note;
      if (!owner) {
        showTaskGateError(gateEl, '请先选择行动项负责人。', ownerEl);
        return;
      }
      if (!isValidIsoDate(due)) {
        showTaskGateError(gateEl, '请输入有效的截止日期（格式：YYYY-MM-DD，例如 2026-11-29）。', dueEl);
        return;
      }
    }

    var committed = false;
    isCommittingWorkbenchTask = true;
    try {
      committed = wb.commit(function (next) {
        if (preset.isAssignForm) {
          next.assignments[task.id] = { owner: owner, due: due, note: note };
          next.decisions[task.id] = true;
          wb.log(next, '补充会议行动项负责人', owner);
        } else {
          next.decisions[task.id] = true;
          wb.log(next, '确认任务结果', task.title);
        }
      });
    } finally {
      isCommittingWorkbenchTask = false;
    }

    if (!committed) {
      showTaskGateError(gateEl, '未能保存确认结果，请检查浏览器存储空间后重试；你当前填写的内容已保留。');
      return;
    }

    if (andonChecked && window.DSH_ORG_V2 && typeof window.DSH_ORG_V2.addSediment === 'function') {
      window.DSH_ORG_V2.addSediment(
        '反馈沉淀（安灯绳纠偏）',
        task.title + (andonNote ? ' → 沉淀规则：「' + andonNote + '」' : ' → 已记入进化回路'),
        '待 Builder 更新 SOP'
      );
    }

    review.confirmed = true;
    review.confirmedAt = nowTimeLabel();
    review.andonChecked = andonChecked;
    review.andonNote = andonNote;
    if (preset.isAssignForm) {
      review.assignment = { owner: owner, due: due, note: note };
    }
    session.runStatus = 'done';
    session.currentStep = (session.steps || []).length;
    session.streamPending = false;

    var userTurnText = preset.isAssignForm
      ? ('确认指派负责人「' + owner + '」（截止 ' + due + (note ? '，备注：' + note : '') + '），请推送企业微信督办卡')
      : (preset.userConfirmText || ('确认执行「' + task.title + '」'));
    var doneText = preset.isAssignForm
      ? ('已将 2 项待补齐行动项指派给「' + owner + '」（截止 ' + due + '），企业微信督办卡已推送并同步更新了待我确认与智能体状态。')
      : (preset.confirmedMessage || ('已确认「' + task.title + '」并完成后续执行。'));

    session.turns.push({ role: 'user', text: userTurnText, attachments: [] });
    session.turns.push({
      role: 'assistant',
      kind: 'task-confirm-done',
      actorLabel: session.actorLabel || 'Super Bear',
      html: '<p>' + E(doneText) + (andonChecked ? ' 同时已将你勾选的办事规矩记入进化反馈沉淀。' : '') + '</p>'
    });
    session.trace.push({
      time: nowTimeLabel(),
      actor: '人工确认门禁通过',
      detail: preset.isAssignForm ? ('指派负责人 ' + owner + '（截止 ' + due + '）并推送企微督办卡') : ('确认「' + task.title + '」并继续执行')
    });
    saveSession(session);
    refreshChatDom(true);
    if (typeof D.refreshPendingConfirmationCount === 'function') D.refreshPendingConfirmationCount();
    if (typeof D.refreshSidebarRecents === 'function') D.refreshSidebarRecents();
    D.toast(preset.isAssignForm ? '已保存负责人并推送企微督办卡' : (andonChecked ? '已确认执行，并将办事规矩记入反馈沉淀' : '已确认执行'));
  }

  function renderActiveChatBody(session) {
    if (!session) return '';
    if (activeChatView === 'trajectory') {
      return (
        '<div class="sb-trace-panel">' +
          '<div class="sb-orch-head">' +
            '<span class="sb-orch-title">' + I('gauge-outline', 16) + '<span>Super Bear 会话编排与安全核验轨迹</span></span>' +
            '<span class="sb-status-pill is-done">共 ' + session.trace.length + ' 条记录</span>' +
          '</div>' +
          '<p class="sb-gate-note">完整记录从统一入口上下文装配、意图复杂度分流、子智能体工具调度到人工确认门禁的执行链路：</p>' +
          '<ul class="sb-trace-list">' +
            session.trace.map(function (item) {
              return (
                '<li class="sb-trace-item">' +
                  '<div><strong>' + E(item.actor) + '</strong><div>' + E(item.detail) + '</div></div>' +
                  '<span class="sb-trace-time">' + E(item.time) + '</span>' +
                '</li>'
              );
            }).join('') +
          '</ul>' +
        '</div>'
      );
    }

    if (activeChatView === 'changes') {
      if (session.kind === 'workbench-task') {
        var wbTask = findWorkbenchTask(session.taskId);
        var wbAgent = wbTask ? findWorkbenchAgent(wbTask.agent) : null;
        var wbPreset = wbTask ? getWorkbenchTaskPreset(wbTask, wbAgent) : null;
        var wbConfirmed = Boolean((session.taskReview && session.taskReview.confirmed) || (wbTask && wbTask.status === 'complete'));
        return (
          '<div class="sb-trace-panel">' +
            '<div class="sb-orch-head">' +
              '<span class="sb-orch-title">' + I('deliver-doc', 16) + '<span>待确认交付内容快照</span></span>' +
              '<span class="sb-status-pill ' + (wbConfirmed ? 'is-done' : 'is-waiting') + '">' + (wbConfirmed ? '已确认并执行' : '等待你确认') + '</span>' +
            '</div>' +
            (wbPreset ? renderTaskReviewBodyHtml(session, wbPreset, wbConfirmed) : '<p class="sb-gate-note">暂无结构化产物快照。</p>') +
          '</div>'
        );
      }
      var d = session.deliverable;
      var inProgress = session.runStatus === 'running' || session.runStatus === 'paused';
      return (
        '<div class="sb-trace-panel">' +
          '<div class="sb-orch-head">' +
            '<span class="sb-orch-title">' + I('deliver-doc', 16) + '<span>' + (session.domain === 'build-partner' ? '智能体完整能力配置单' : '本轮交付成果快照与修订记录') + '</span></span>' +
            '<span class="sb-ver-badge">当前版本 v' + (session.revision || 1) + '</span>' +
          '</div>' +
          (inProgress
            ? '<p class="sb-gate-note">当前协同任务正在准备方案（已完成 ' + E(String(session.currentStep || 0)) + ' / ' + E(String((session.steps || []).length || 1)) + ' 步），待全部步骤核验完成后将呈现可确认的交付方案，请切回「对话」查看实时进度。</p>'
            : (d
                ? '<p style="font-size:13px;margin:4px 0 10px">当前成果类型：<strong>' + E(session.routeLabel) + '</strong> · 最近更新：' + E(d.diffNote || '首版协同生成草案') + '</p>' +
                  renderDeliverableSection(session)
                : (session.domain === 'build-partner' && session.partnerWizard
                    ? renderPartnerLivePreviewHtml(session)
                    : '<p class="sb-gate-note">当前会话为轻量直答或尚在对齐关键需求阶段，暂无结构化产物变更。</p>'))) +
        '</div>'
      );
    }

    // Default: conversation view (only latest deliverable turn renders full interactive card to avoid duplication)
    var lastDeliverableTurnIdx = -1;
    session.turns.forEach(function (t, i) {
      if (t.kind === 'orchestration' || t.kind === 'revision' || t.kind === 'trial-result' || t.kind === 'onboard-confirm' || t.kind === 'publish-confirm' || t.kind === 'sync-confirm' || t.kind === 'task-confirm') {
        lastDeliverableTurnIdx = i;
      }
    });

    var defaultAssistantName = session.actorLabel || (session.domain === 'build-partner' ? '智能体 · @智能体构建师' : 'Super Bear');
    return session.turns.map(function (turn, idx) {
      if (turn.role === 'user') return renderChatUserBlock(turn.text, turn.attachments);
      var turnActor = turn.actorLabel || defaultAssistantName;
      if (turn.kind === 'task-confirm') return renderChatAssistantBlock(renderTaskConfirmTurnHtml(session, turn, idx === lastDeliverableTurnIdx), turnActor, turn.thinking, turn.doneThinkingTitle);
      if (turn.kind === 'wizard-step') return renderChatAssistantBlock(renderPartnerWizardTurnHtml(session, turn.step), turnActor, turn.thinking, turn.doneThinkingTitle);
      if (turn.kind === 'clarify') return renderChatAssistantBlock(renderClarifyAssistantHtml(session), turnActor, turn.thinking, turn.doneThinkingTitle);
      if (turn.kind === 'orchestration') return renderChatAssistantBlock(renderOrchestrationTurnHtml(session, idx < lastDeliverableTurnIdx), turnActor, turn.thinking, turn.doneThinkingTitle);
      if (turn.kind === 'trial-result') {
        var trialBody = idx === lastDeliverableTurnIdx
          ? '<p class="sb-lite-lead" style="margin:0 0 10px">' + E(turn.leadText || '已完成「常规标准样本 + 边界压力样本」全链路对比试跑，2/2 项核验均已通过，请审阅实测详情并确认发布：') + '</p>' + renderDeliverableSection(session)
          : '<p class="sb-gate-note">已完成双样本试跑（2/2 项通过），最新配置与状态见下方卡片 ↓</p>';
        return renderChatAssistantBlock(trialBody, turnActor, turn.thinking, turn.doneThinkingTitle);
      }
      if (turn.kind === 'onboard-confirm') {
        var onboardBody = idx === lastDeliverableTurnIdx
          ? '<p class="sb-lite-lead" style="margin:0 0 10px">' + E(turn.leadText || ('已按「' + (turn.modeName || '受控确认模式') + '」正式发布并写入我的智能体，现在可以直接运行或下发首项试运行任务：')) + '</p>' + renderDeliverableSection(session)
          : '<p class="sb-gate-note">已按「' + E(turn.modeName || '受控确认模式') + '」正式发布 ↓</p>';
        return renderChatAssistantBlock(onboardBody, turnActor, turn.thinking, turn.doneThinkingTitle);
      }
      if (turn.kind === 'publish-confirm') {
        var pubBody = idx === lastDeliverableTurnIdx
          ? '<p class="sb-lite-lead" style="margin:0 0 10px">' + E(turn.leadText || ('已按「' + (turn.scope || '部门共享') + '」权限范围正式发布至业务应用中心：')) + '</p>' + renderDeliverableSection(session)
          : '<p class="sb-gate-note">已按「' + E(turn.scope || '部门共享') + '」正式发布至业务应用中心 ↓</p>';
        return renderChatAssistantBlock(pubBody, turnActor, turn.thinking, turn.doneThinkingTitle);
      }
      if (turn.kind === 'sync-confirm') {
        var syncBody = idx === lastDeliverableTurnIdx
          ? '<p class="sb-lite-lead" style="margin:0 0 10px">' + E(turn.leadText || '已将本次核对后的待办行动清单同步写入「待我确认」工作台：') + '</p>' + renderDeliverableSection(session)
          : '<p class="sb-gate-note">已将行动清单同步至「待我确认」工作台 ↓</p>';
        return renderChatAssistantBlock(syncBody, turnActor, turn.thinking, turn.doneThinkingTitle);
      }
      if (turn.kind === 'revision') {
        var revBody = idx === lastDeliverableTurnIdx
          ? '<p class="sb-lite-lead" style="margin:0 0 10px">' + E(turn.leadText || ('已更新成果至 v' + (turn.rev || session.revision))) + '</p>' + renderDeliverableSection(session)
          : '<p class="sb-gate-note">历史修订快照 v' + E(String(turn.rev || 1)) + '：' + E(turn.diffSummary || '已合并至下方最新版本') + '</p>';
        return renderChatAssistantBlock(revBody, turnActor, turn.thinking, turn.doneThinkingTitle);
      }
      return renderChatAssistantBlock(sanitizeTurnHtml(turn.html || ''), turnActor, turn.thinking, turn.doneThinkingTitle);
    }).join('');
  }

  function renderChatShell(workspaceName, composerHtml) {
    var session = getActiveSession();
    var title = session ? session.title : 'Super Bear 协作会话';
    var isPartnerSession = Boolean(session && session.domain === 'build-partner');
    var isTaskReviewSession = Boolean(session && session.kind === 'workbench-task');
    var placeholderText = isPartnerSession
      ? '可直接回答当前问题，或随时补充知识库、插件（如网页搜索）、SOP 规矩…'
      : isTaskReviewSession
        ? '可直接在这里提修改意见（如调整名单、修改截止时间或补充备注），或直接点击上方确认框完成确认…'
        : '继续追问、直接提修改意见（如：增加导出权限 / 负责人设为林晓），或输入 暂停 / 继续…';
    var customizedComposer = String(composerHtml || '')
      .replace('placeholder="描述你想要构建的内容, / 调用指令, @ 文件或对话"', 'placeholder="' + placeholderText + '"')
      .replace('placeholder="直接用业务大白话描述目标或修改意见（无需写提示词，附上资料即可开始）…"', 'placeholder="' + placeholderText + '"');
    return (
      '<section class="chat-page" data-sb-chat-active="1">' +
        '<header class="chat-header">' +
          '<div class="chat-title-row">' +
            '<button class="selector" data-action="workspace-menu">' + E(workspaceName) + '</button>' +
            '<span>/</span>' +
            '<span class="current" id="chat-title">' + E(title) + '</span>' +
            '<button class="icon-button" type="button" title="更多会话操作" aria-label="更多会话操作" data-action="session-menu">' + I('ellipsis-outline', 16) + '</button>' +
            '<button class="icon-button" type="button" title="打开右侧边栏" aria-label="打开右侧边栏" data-action="right-toggle">' + I('panel-right', 16) + '</button>' +
          '</div>' +
          '<nav class="chat-tabs" aria-label="会话视图">' +
            '<button class="' + (activeChatView === 'conversation' ? 'active' : '') + '" data-action="chat-view" data-view="conversation">' + (isPartnerSession ? '多轮共创对话' : '对话') + '</button>' +
            '<button class="' + (activeChatView === 'changes' ? 'active' : '') + '" data-action="chat-view" data-view="changes">' + (isPartnerSession ? '完整能力配置单' : '成果与变更') + '</button>' +
            '<button class="' + (activeChatView === 'trajectory' ? 'active' : '') + '" data-action="chat-view" data-view="trajectory">' + (isPartnerSession ? '核验轨迹' : '轨迹') + '</button>' +
          '</nav>' +
        '</header>' +
        '<div class="chat-transcript" id="chat-transcript">' + renderActiveChatBody(session) + '</div>' +
        '<div class="chat-composer-dock">' + customizedComposer + '</div>' +
      '</section>'
    );
  }

  function lastUserTextIn(session) {
    var turns = session && session.turns ? session.turns : [];
    for (var i = turns.length - 1; i >= 0; i--) {
      if (turns[i].role === 'user') return String(turns[i].text || '');
    }
    return '';
  }

  function thinkingStepsFor(session, turn) {
    if (turn.kind === 'orchestration') {
      return (session.steps || []).map(function (st) { return st.label; });
    }
    if (turn.kind === 'wizard-step') {
      var stepNum = Number(turn.step || 1);
      var wiz = session.partnerWizard || {};
      var pName = wiz.partnerName || '专属智能体';
      if (stepNum === 1) {
        return [
          '理解你的业务目标与当前工作区上下文',
          '匹配 @智能体构建师 模板与「' + pName + '」核心能力项',
          '整理首轮需确认的角色目标与产出重点'
        ];
      }
      if (stepNum === 2) {
        return [
          '已记录第 1 步确认的职责与产出重点',
          '检索工作区可用企业资料库与授权长期记忆',
          '标注各资料库公开引用与内部保密策略供核选'
        ];
      }
      if (stepNum === 3) {
        return [
          '绑定已选企业知识源与两层保密规则',
          '筛选适配「' + pName + '」的渠道连接器与工具能力',
          '预选推荐插件组合供你复核'
        ];
      }
      return [
        '汇总职责重点、知识源与已挂插件能力',
        '评估常见触发节奏与对外发送风险点',
        '生成定时调度与人工把关边界选项'
      ];
    }
    if (turn.kind === 'clarify') {
      return [
        '理解你的业务目标与工作区上下文',
        '检查关键业务范围、必填字段与源资料是否齐备',
        '梳理需先对齐的确认选项，避免凭空假设'
      ];
    }
    if (turn.kind === 'trial-result') {
      return [
        '加载常规标准业务样本与边界压力样本',
        '调用授权知识库检索并核验原文段落溯源',
        '执行内部保密红线屏蔽与越权外发拦截测试',
        '汇总 2/2 项对比核验结论并生成实测报告'
      ];
    }
    if (turn.kind === 'onboard-confirm') {
      return [
        '核验授权知识库保密策略与工具调用边界',
        '绑定触发调度节奏与「' + (turn.modeName || '受控确认模式') + '」人工确认门禁',
        '写入我的智能体目录并完成发布激活'
      ];
    }
    if (turn.kind === 'publish-confirm') {
      return [
        '核验应用台账字段、表单结构与写入门禁',
        '配置「' + (turn.scope || '部门共享') + '」可见范围权限',
        '发布至企业业务应用中心并生成访问入口'
      ];
    }
    if (turn.kind === 'sync-confirm') {
      return [
        '核对待办行动清单、负责人与截止日期',
        '写入「待我确认」工作台并更新待办提醒计数'
      ];
    }
    if (turn.kind === 'assign-first-task') {
      return [
        '读取已发布智能体配置、工具清单与授权知识源',
        '按系统指令与安全边界生成首项试运行任务初稿',
        '挂载原文出处并推送至「待我确认」待审队列'
      ];
    }
    if (turn.kind === 'revision') {
      if (session.domain === 'build-app') return ['读取上一版应用方案', '定位需要调整的模块与字段', '生成修订说明并重置发布确认'];
      if (session.domain === 'build-partner') return ['读取完整能力配置单', '定位需要补充的插件、知识库或规则', '刷新核验状态并生成修订说明'];
      return ['读取上一版整理成果', '定位需要更新的结论与行动项', '刷新版本并生成修订说明'];
    }
    var question = lastUserTextIn(session);
    if (/年假|休假|请假|假期/.test(question)) return ['识别为休假制度类问题', '检索行政制度库 · 员工休假管理办法', '核对申请条件、跨年折算与审批链路', '组织回答并标注条款出处'];
    if (/报销|差旅|费用|发票|住宿/.test(question)) return ['识别为差旅与费用报销类问题', '检索现行《员工差旅住宿与报销标准》', '核对城市额度标准与凭证要求', '组织回答并标注条款出处'];
    if (/电脑|设备|外设|申领/.test(question)) return ['识别为办公资产申领类问题', '检索《办公资产与外设管理办法》', '核对岗位配置标准与审批流程', '组织回答并标注条款出处'];
    if (/考勤|加班|打卡|排班/.test(question)) return ['识别为考勤管理类问题', '检索考勤制度与例外规则', '核对审批要求与记录方式', '组织回答并标注出处'];
    if (/润色|改写|翻译|措辞|公告|起草/.test(question)) return ['理解原始内容与使用场景', '确认语气、对象与格式要求', '在不改动事实的前提下组织草稿', '生成建议文本版本'];
    if (/合同|条款|违约|法务/.test(question)) return ['识别为合同审阅类问题', '检索合同模板与风险条款库', '核对关键条款与缺失信息', '组织回答并给出风险提示'];
    if (turn.kind === 'fast-qa') return ['理解问题意图与所需范围', '检索企业知识与授权长期记忆', '核对依据并组织回答'];
    return ['确认当前执行状态', '梳理可继续或调整的下一步', '组织回复'];
  }

  function isStreamableTurn(session, turn) {
    if (!turn || turn.role !== 'assistant') return false;
    if (turn.kind === 'orchestration') {
      return Boolean(session && session.runStatus === 'done');
    }
    return Boolean(
      turn.html ||
      turn.kind === 'wizard-step' ||
      turn.kind === 'clarify' ||
      turn.kind === 'revision' ||
      turn.kind === 'trial-result' ||
      turn.kind === 'onboard-confirm' ||
      turn.kind === 'publish-confirm' ||
      turn.kind === 'sync-confirm' ||
      turn.kind === 'assign-first-task'
    );
  }

  function maybeStreamLatestTurn(session, transcript) {
    if (!session || !transcript || activeChatView !== 'conversation') return;
    var turns = session.turns || [];
    var turn = turns[turns.length - 1];
    if (!isStreamableTurn(session, turn)) {
      if (session.streamPending && (!turn || turn.kind !== 'orchestration')) session.streamPending = false;
      return;
    }
    var isQueued = Boolean(queuedStreamTurns && queuedStreamTurns.has(turn));
    if (!isQueued && !session.streamPending) return;
    if (!window.DSH_STREAM || typeof window.DSH_STREAM.streamInto !== 'function') return;
    var steps = (turn.thinking && turn.thinking.length) ? turn.thinking.slice() : thinkingStepsFor(session, turn);
    var alreadyThought = Boolean(turn.alreadyThought);
    var doneTitle = turn.doneThinkingTitle || (turn.kind === 'orchestration' ? '已完成协同思考' : '已完成思考');

    if (typeof window.DSH_STREAM.prefersReducedMotion === 'function' && window.DSH_STREAM.prefersReducedMotion()) {
      if (steps.length) {
        turn.thinking = steps.slice();
        turn.doneThinkingTitle = doneTitle;
      }
      if (queuedStreamTurns) queuedStreamTurns.delete(turn);
      session.streamPending = false;
      saveSession(session);
      var rmArticle = transcript.lastElementChild;
      var rmContent = rmArticle && rmArticle.classList && rmArticle.classList.contains('assistant-message') ? rmArticle.querySelector('.assistant-content') : null;
      if (rmContent && steps.length && !rmContent.querySelector('.dsh-thinking') && typeof window.DSH_STREAM.thinkingMarkup === 'function') {
        rmContent.insertAdjacentHTML('afterbegin', window.DSH_STREAM.thinkingMarkup(steps, doneTitle));
      }
      return;
    }
    var article = transcript.lastElementChild;
    if (!article || !article.classList || !article.classList.contains('assistant-message')) return;
    var content = article.querySelector('.assistant-content');
    if (!content) return;
    var streamHtml = turn.html ? sanitizeTurnHtml(turn.html) : content.innerHTML;
    if (!String(streamHtml).trim()) return;

    activeStreamingTurn = turn;
    // 先同步收起完整回复并显示生成态，避免整段内容闪现一帧
    article.classList.add('is-streaming');
    article.setAttribute('aria-busy', 'true');
    content.innerHTML = alreadyThought && steps.length && typeof window.DSH_STREAM.thinkingMarkup === 'function'
      ? window.DSH_STREAM.thinkingMarkup(steps, doneTitle) + '<span class="dsh-stream-thinking" aria-label="正在生成回复"><i></i><i></i><i></i></span>'
      : '<span class="dsh-stream-thinking" aria-label="正在思考"><i></i><i></i><i></i></span>';
    transcript.scrollTop = transcript.scrollHeight;

    if (streamStartTimer) window.clearTimeout(streamStartTimer);
    streamStartTimer = window.setTimeout(function () {
      streamStartTimer = 0;
      var liveSession = getActiveSession();
      var liveTurns = liveSession && liveSession.turns ? liveSession.turns : [];
      var liveTurn = liveTurns[liveTurns.length - 1];
      if (!liveTurn || liveTurn !== turn) {
        if (liveSession) liveSession.streamPending = false;
        activeStreamingTurn = null;
        return;
      }
      var stillQueued = Boolean(queuedStreamTurns && queuedStreamTurns.has(turn));
      if (!stillQueued && !liveSession.streamPending) return;
      var liveTranscript = document.getElementById('chat-transcript');
      if (!liveTranscript) return;
      var liveArticle = liveTranscript.lastElementChild;
      if (!liveArticle || !liveArticle.classList || !liveArticle.classList.contains('assistant-message')) return;
      var liveContent = liveArticle.querySelector('.assistant-content');
      if (!liveContent) return;
      if (steps.length) {
        turn.thinking = steps.slice();
        turn.doneThinkingTitle = doneTitle;
      }
      window.DSH_STREAM.streamInto(liveContent, {
        html: streamHtml,
        scroll: liveTranscript,
        thinkMs: steps.length ? 0 : 140,
        thinking: steps,
        alreadyThought: alreadyThought,
        doneTitle: doneTitle,
        onDone: function () {
          if (activeStreamingTurn === turn) activeStreamingTurn = null;
          if (queuedStreamTurns) queuedStreamTurns.delete(turn);
          if (turn.alreadyThought) turn.alreadyThought = false;
          var doneSession = getActiveSession();
          if (doneSession) {
            doneSession.streamPending = false;
            saveSession(doneSession);
          }
        }
      });
    }, 60);
  }

  function scrollTaskGateIntoView(transcript) {
    if (!transcript) return;
    function align() {
      if (!transcript.isConnected) return;
      var liveGate = transcript.querySelector('[data-sb-task-gate]');
      if (!liveGate) {
        transcript.scrollTop = transcript.scrollHeight;
        return;
      }
      var tRect = transcript.getBoundingClientRect();
      var gRect = liveGate.getBoundingClientRect();
      if (gRect.height + 16 <= tRect.height) {
        var bottomPad = Math.max(8, Math.min(18, Math.floor((tRect.height - gRect.height) / 2)));
        transcript.scrollTop = Math.max(0, transcript.scrollTop + (gRect.bottom - tRect.bottom) + bottomPad);
      } else {
        transcript.scrollTop = Math.max(0, transcript.scrollTop + (gRect.top - tRect.top) - 10);
      }
    }
    align();
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(align);
    }
  }

  function refreshChatDom(scrollToBottom) {
    var session = getActiveSession();
    if (!session) return;
    cancelActiveStream();
    var transcript = document.getElementById('chat-transcript');
    if (transcript) {
      transcript.innerHTML = renderActiveChatBody(session);
      if (scrollToBottom) {
        if (session.kind === 'workbench-task' && activeChatView === 'conversation') {
          scrollTaskGateIntoView(transcript);
        } else {
          transcript.scrollTop = transcript.scrollHeight;
        }
      }
      maybeStreamLatestTurn(session, transcript);
    }
    var titleEl = document.getElementById('chat-title');
    if (titleEl) titleEl.textContent = session.title;
    var sideEl = document.getElementById('sidebar-chat-title');
    if (sideEl) sideEl.textContent = session.title;

    var appFrame = document.getElementById('app-frame');
    if (appFrame && appFrame.classList.contains('right-open')) {
      var activeRightTab = document.querySelector('.right-tabs a.active');
      var rightBox = document.getElementById('right-content');
      if (rightBox) rightBox.innerHTML = renderRightPanelTab(activeRightTab ? activeRightTab.dataset.tab : 'files', session.workspace);
    }
  }

  function stepOrchestrationRunner() {
    clearTimeout(runStepTimer);
    var session = getActiveSession();
    if (!session || session.runStatus !== 'running') return;

    if (isReducedMotion()) {
      session.currentStep = session.steps.length;
      session.runStatus = 'done';
      session.trace.push({ time: nowTimeLabel(), actor: '协同执行完成', detail: '已输出结构化成果并挂载确认门禁' });
      saveSession(session);
      refreshChatDom(true);
      return;
    }

    runStepTimer = window.setTimeout(function () {
      var live = getActiveSession();
      if (!live || live.runStatus !== 'running') return;
      var completedStep = live.steps[live.currentStep];
      if (completedStep) {
        live.trace.push({ time: nowTimeLabel(), actor: completedStep.agent, detail: '完成步骤：' + completedStep.label });
      }
      live.currentStep += 1;
      if (live.currentStep >= live.steps.length) {
        live.runStatus = 'done';
        live.trace.push({ time: nowTimeLabel(), actor: live.actorLabel || 'Super Bear 主控', detail: '汇总核验通过，生成 v' + (live.revision || 1) + ' 成果草案并等待关键操作人工确认' });
        var lastTurn = live.turns && live.turns[live.turns.length - 1];
        if (lastTurn && lastTurn.role === 'assistant' && lastTurn.kind === 'orchestration') {
          lastTurn.thinking = (live.steps || []).map(function (st) { return st.label; });
          lastTurn.alreadyThought = true;
          lastTurn.doneThinkingTitle = '已完成协同思考';
          queueStreamTurn(live, true);
        }
        saveSession(live);
        refreshChatDom(true);
      } else {
        saveSession(live);
        refreshChatDom(false);
        stepOrchestrationRunner();
      }
    }, 520);
  }

  function mountChatSession() {
    activeChatView = 'conversation';
    var session = getActiveSession();
    if (!session) return;
    if (session.kind === 'workbench-task') {
      saveSession(session);
    }
    refreshChatDom(true);
    if (typeof D.refreshSidebarRecents === 'function') D.refreshSidebarRecents();
    if (typeof D.refreshPendingConfirmationCount === 'function') D.refreshPendingConfirmationCount();
    if (session.runStatus === 'running') {
      stepOrchestrationRunner();
    }
  }

  function switchChatView(view) {
    var session = getActiveSession();
    var interruptedTurn = activeStreamingTurn;
    cancelActiveStream();
    if (interruptedTurn && session) {
      if (queuedStreamTurns) queuedStreamTurns.add(interruptedTurn);
      session.streamPending = true;
    }
    activeChatView = view || 'conversation';
    refreshChatDom(false);
  }

  function renderRightPanelTab(tabName, workspaceName) {
    var session = getActiveSession();
    if (!session) return '';

    if (tabName === 'tasks') {
      var steps = (session.steps || []).map(function (s, idx) {
        var done = session.runStatus === 'done' || idx < session.currentStep;
        return '<div class="sb-right-card"><strong>' + (done ? '✓ ' : '• ') + E(s.label) + '</strong><span>执行方：' + E(s.agent) + '</span></div>';
      }).join('');
      return (
        '<h3>本会话协同步骤</h3>' +
        '<div class="sb-right-list">' + (steps || '<div class="sb-right-card">轻量直答会话，未拉起后台子任务</div>') + '</div>' +
        '<a class="btn" href="workbench.html">前往今日工作跨任务总览</a>'
      );
    }

    if (tabName === 'memory') {
      var cited = (session.references || []).filter(function (r) { return r.kind === '长期记忆'; });
      var cand = session.memoryCandidate;
      return (
        '<h3>本会话记忆上下文</h3>' +
        '<div class="sb-right-list">' +
          (cited.length
            ? cited.map(function (c) { return '<div class="sb-right-card"><strong>✓ 已调用：' + E(c.label) + '</strong><span>已确认且授权 Super Bear 使用</span></div>'; }).join('')
            : '<div class="sb-right-card"><span>本轮未显式指定个人记忆，仅遵循工作区通用约定</span></div>') +
          (cand
            ? '<div class="sb-right-card"><strong>候选沉淀：' + E(cand.title) + '</strong><span>状态：' + (cand.savedMode === 'confirmed' ? '已确认启用' : cand.savedMode === 'pending' ? '已存入待确认队列' : '待你在对话卡中确认') + '</span></div>'
            : '') +
        '</div>' +
        '<a class="btn" href="knowledge.html?tab=memory">打开企业记忆管理</a>'
      );
    }

    // files tab
    var atts = session.attachments || [];
    return (
      '<h3>' + E(workspaceName || session.workspace) + ' · 会话资料</h3>' +
      '<div class="sb-right-list">' +
        (atts.length
          ? atts.map(function (f) {
              var bad = isUnreadableFile(f);
              return '<div class="sb-right-card"><strong>' + E(f) + '</strong><span>' + (bad ? '无可提取文本层（已跳过）' : '✓ 已解析纳入上下文') + '</span></div>';
            }).join('')
          : '<div class="sb-right-card"><span>本轮未上传外部附件</span></div>') +
        (session.deliverable
          ? '<div class="sb-right-card"><strong>交付产物 v' + (session.revision || 1) + '</strong><span>' + E(session.routeLabel) + '草案</span></div>'
          : '') +
      '</div>'
    );
  }

  /* ---- Multi-Turn In-Session Follow-up & Refinement Logic ---- */
  function handleChatMessage(message, newAttachments) {
    var session = getActiveSession();
    if (!session) return;
    cancelActiveStream();
    activeChatView = 'conversation';

    var clean = String(message || '').trim();
    if (Array.isArray(newAttachments) && newAttachments.length) {
      newAttachments.forEach(function (f) {
        if (session.attachments.indexOf(f) < 0) session.attachments.push(f);
      });
    }
    session.turns.push({ role: 'user', text: clean, attachments: newAttachments || [] });

    // 1. Pause / Resume commands in natural language
    if (/^(?:暂停|先停一下|停止执行)$/.test(clean)) {
      if (session.runStatus === 'running') {
        clearTimeout(runStepTimer);
        session.runStatus = 'paused';
        session.trace.push({ time: nowTimeLabel(), actor: '用户指令', detail: '暂停协同执行，保留已完成步骤' });
        session.turns.push({ role: 'assistant', actorLabel: session.actorLabel || 'Super Bear', html: '<p>已为你暂停当前执行进度。你可以随时点击上方卡片中的「继续执行」，或直接告诉我需要调整的目标范围。</p>' });
        queueStreamTurn(session, true);
      } else {
        session.turns.push({ role: 'assistant', actorLabel: session.actorLabel || 'Super Bear', html: '<p>当前步骤已执行完毕，如需调整现有成果，直接描述你想修改的字段、规则或结论即可。</p>' });
        queueStreamTurn(session, true);
      }
      saveSession(session);
      refreshChatDom(true);
      return;
    }

    if (/^(?:继续|继续执行|恢复执行)$/.test(clean) && session.runStatus === 'paused') {
      session.runStatus = 'running';
      session.trace.push({ time: nowTimeLabel(), actor: '用户指令', detail: '恢复协同执行' });
      saveSession(session);
      refreshChatDom(true);
      stepOrchestrationRunner();
      return;
    }

    // 1B. Explicit mid-chat @colleague summoning (switching colleague inside an active session)
    var midSummon = detectSummonedColleague(clean, '', '');
    if (midSummon.kind !== 'default' && clean.indexOf(midSummon.atHandle) === 0 && midSummon.atHandle !== session.actorHandle) {
      clearTimeout(runStepTimer);
      var nextSpecId = midSummon.kind === 'spec' ? midSummon.id : '';
      var filteredMidRefs = filterAuthorizedReferences(session.references, nextSpecId);
      var midTriage = triageRequest(clean, midSummon.kind === 'tab' ? midSummon.id : '', newAttachments || [], filteredMidRefs, nextSpecId);
      session.actorHandle = midTriage.actorHandle || midSummon.atHandle;
      session.actorLabel = midTriage.actorLabel || midSummon.actorLabel;
      session.specialistId = midTriage.specialistId || nextSpecId;
      session.references = filterAuthorizedReferences(filteredMidRefs, session.specialistId);
      session.goal = clean;
      session.routeLabel = midTriage.routeLabel;
      session.runStatus = 'done';
      if (session.partnerWizard) session.partnerWizard.completed = true;
      if (midTriage.route !== 'partner-wizard') session.partnerWizard = null;
      if (midTriage.route !== 'clarify') session.clarifySpec = null;
      if (midTriage.route !== 'orchestrate') session.deliverable = null;
      if (midTriage.route === 'partner-wizard') {
        session.domain = 'build-partner';
        session.route = 'partner-wizard';
        session.partnerWizard = midTriage.partnerWizard;
        session.turns.push({ role: 'assistant', kind: 'wizard-step', step: 1, actorLabel: session.actorLabel });
        queueStreamTurn(session, true);
      } else if (midTriage.route === 'fast-qa') {
        session.domain = midTriage.domain;
        session.route = 'fast-qa';
        session.turns.push({ role: 'assistant', kind: 'fast-qa', actorLabel: session.actorLabel, html: buildFastQaReply(clean, session, false) });
        queueStreamTurn(session, true);
      } else if (midTriage.route === 'clarify') {
        session.domain = midTriage.domain;
        session.route = 'clarify';
        session.clarifySpec = { question: midTriage.question, options: midTriage.options, resolved: false, targetRoute: midTriage.targetRoute || 'orchestrate', targetRouteLabel: midTriage.targetRouteLabel || '' };
        session.turns.push({ role: 'assistant', kind: 'clarify', actorLabel: session.actorLabel });
        queueStreamTurn(session, true);
      } else {
        session.domain = midTriage.domain;
        session.route = 'orchestrate';
        session.steps = buildOrchestrationSteps(session.domain, session.specialistId);
        session.currentStep = isReducedMotion() ? session.steps.length : 0;
        session.runStatus = isReducedMotion() ? 'done' : 'running';
        session.deliverable = buildInitialDeliverable(session);
        session.turns.push({ role: 'assistant', kind: 'orchestration', actorLabel: session.actorLabel });
      }
      session.trace.push({ time: nowTimeLabel(), actor: session.actorLabel, detail: '会话内召唤接管：' + session.routeLabel });
      saveSession(session);
      refreshChatDom(true);
      if (session.runStatus === 'running') stepOrchestrationRunner();
      return;
    }

    // 2A. Multi-Turn Lightweight Guided Wizard: advance current step via natural language reply!
    if (session.partnerWizard && !session.partnerWizard.completed) {
      var activeStep = session.partnerWizard.currentStep || 1;
      applyNaturalLanguageToWizardStep(session.partnerWizard, activeStep, clean, session);
      var wantSkipRest = /直接生成|一键配齐|不用问了|直接完成/.test(clean);
      advancePartnerWizardStep(session, clean, wantSkipRest);
      return;
    }

    // 2B. If resolving an active Clarification Card via free-text reply!
    if (session.clarifySpec && !session.clarifySpec.resolved) {
      var existingSlot = findUnfilledSlot(stripLeadingAtHandle(session.goal));
      if (existingSlot) {
        var parts = clean.split(/[；;\n]+/).map(function (p) { return p.trim(); }).filter(Boolean);
        if (!parts.length) parts = [clean];
        parts.forEach(function (val) {
          var nextPlaceholder = findUnfilledSlot(stripLeadingAtHandle(session.goal));
          if (nextPlaceholder) {
            session.goal = session.goal.replace(nextPlaceholder.full, function () { return val; });
          }
        });
        var remainingSlot = findUnfilledSlot(stripLeadingAtHandle(session.goal));
        if (remainingSlot) {
          session.clarifySpec.question = '已记录你补充的信息！任务中还缺少「' + remainingSlot.full + '」，请继续补充（或点击下方按钮直接按工作区典型样例运行）：';
          session.turns.push({ role: 'assistant', kind: 'clarify', actorLabel: session.actorLabel || 'Super Bear' });
          queueStreamTurn(session, true);
          session.trace.push({ time: nowTimeLabel(), actor: '槽位逐步补齐', detail: '已填充部分槽位，继续等待补齐「' + remainingSlot.full + '」' });
          saveSession(session);
          refreshChatDom(true);
          return;
        }
      } else {
        session.goal = session.goal + '（补充说明：' + clean + '）';
      }
      var targetRoute = session.clarifySpec.targetRoute || 'orchestrate';
      var resolvedRouteLabel = session.clarifySpec.targetRouteLabel
        || (session.domain === 'build-app'
          ? '@应用工匠 · 应用构建协同'
          : session.domain === 'build-partner'
            ? '@智能体构建师 · 智能体编排'
            : (session.specialistId ? ((session.actorHandle || '@智能体') + ' · 智能体工具协同执行') : '@知识馆长 · 资料归纳与沉淀'));
      session.clarifySpec.resolved = true;
      session.routeLabel = resolvedRouteLabel;
      if (targetRoute === 'fast-qa') {
        session.route = 'fast-qa';
        session.runStatus = 'done';
        session.turns.push({ role: 'assistant', kind: 'fast-qa', actorLabel: session.actorLabel || 'Super Bear', html: buildFastQaReply(session.goal, session, false) });
        queueStreamTurn(session, true);
      } else {
        session.route = 'orchestrate';
        session.steps = buildOrchestrationSteps(session.domain, session.specialistId);
        session.currentStep = 0;
        session.runStatus = isReducedMotion() ? 'done' : 'running';
        if (session.runStatus === 'done') session.currentStep = session.steps.length;
        session.deliverable = buildInitialDeliverable(session);
        session.turns.push({ role: 'assistant', kind: 'orchestration', actorLabel: session.actorLabel || 'Super Bear' });
      }
      session.trace.push({ time: nowTimeLabel(), actor: '需求对齐完成', detail: '已采纳用户补充范围，启动「' + resolvedRouteLabel + '」' });
      saveSession(session);
      refreshChatDom(true);
      if (session.runStatus === 'running') stepOrchestrationRunner();
      return;
    }

    // 2C. Workbench Task Review in-chat refinement (stays paused inside the confirmation card)
    if (session.kind === 'workbench-task') {
      var reviewState = session.taskReview || (session.taskReview = { taskId: session.taskId, confirmed: false, adjustments: [] });
      if (!reviewState.confirmed) {
        if (!Array.isArray(reviewState.adjustments)) reviewState.adjustments = [];
        reviewState.adjustments.push(clean.slice(0, 140));
        session.revision = (session.revision || 1) + 1;
        var wbUpdateHints = [];
        if (session.taskId === 'meeting-owners') {
          var matchedOwner = /(周宁|刘洋|林晓)/.exec(clean);
          var matchedDate = /(\d{4}-\d{2}-\d{2})/.exec(clean);
          if (matchedOwner) {
            reviewState.draftOwner = matchedOwner[1];
            wbUpdateHints.push('负责人预选为「' + matchedOwner[1] + '」');
          }
          if (matchedDate && isValidIsoDate(matchedDate[1])) {
            reviewState.draftDue = matchedDate[1];
            wbUpdateHints.push('截止日期更新为 ' + matchedDate[1]);
          }
          if (!matchedOwner && !matchedDate) {
            reviewState.draftNote = reviewState.draftNote ? (reviewState.draftNote + '；' + clean) : clean;
            wbUpdateHints.push('已写入完成标准备注');
          }
        }
        var revLead = wbUpdateHints.length
          ? ('已按你的意见更新确认框（' + wbUpdateHints.join('，') + '，v' + session.revision + '），会话仍停留在确认框，请核对后确认执行：')
          : ('已按你的意见补充到待确认方案（v' + session.revision + '），会话仍停留在当前确认框，核对无误后点击确认即可继续执行：');
        session.turns.push({
          role: 'assistant',
          kind: 'task-confirm',
          taskId: session.taskId,
          actorLabel: session.actorLabel || 'Super Bear',
          leadText: revLead
        });
        session.trace.push({ time: nowTimeLabel(), actor: '会话内修订 v' + session.revision, detail: '记录待确认修改意见：' + clean.slice(0, 48) });
        saveSession(session);
        refreshChatDom(true);
        return;
      }
      var postConfirmHtml = buildFastQaReply(clean, session);
      session.turns.push({ role: 'assistant', kind: 'fast-qa', actorLabel: session.actorLabel || 'Super Bear', html: postConfirmHtml });
      queueStreamTurn(session, true);
      session.trace.push({ time: nowTimeLabel(), actor: session.actorLabel || 'Super Bear', detail: '已确认任务后续追问答复' });
      saveSession(session);
      refreshChatDom(true);
      return;
    }

    // 3. Upgrade from Fast-QA into Partner-Wizard or Orchestrated Track if user now asks to build partner/app/docs!
    var nextTriage = triageRequest(clean, '', newAttachments || [], session.references);
    if (!session.deliverable && nextTriage.route === 'partner-wizard') {
      session.goal = clean;
      session.domain = 'build-partner';
      session.route = 'partner-wizard';
      session.routeLabel = nextTriage.routeLabel;
      session.actorHandle = nextTriage.actorHandle || '@智能体构建师';
      session.actorLabel = nextTriage.actorLabel || '智能体 · @智能体构建师';
      session.partnerWizard = nextTriage.partnerWizard;
      session.turns.push({ role: 'assistant', kind: 'wizard-step', step: 1, actorLabel: session.actorLabel });
      queueStreamTurn(session, true);
      session.trace.push({ time: nowTimeLabel(), actor: '@智能体构建师', detail: '从快问快答转入多轮引导配置（第 1/4 步）' });
      saveSession(session);
      refreshChatDom(true);
      return;
    }
    if (!session.deliverable && nextTriage.route === 'orchestrate') {
      session.goal = clean;
      session.domain = nextTriage.domain;
      session.route = 'orchestrate';
      session.routeLabel = nextTriage.routeLabel;
      if (nextTriage.specialistId) session.specialistId = nextTriage.specialistId;
      if (nextTriage.actorLabel) session.actorLabel = nextTriage.actorLabel;
      session.steps = buildOrchestrationSteps(session.domain, session.specialistId);
      session.currentStep = isReducedMotion() ? session.steps.length : 0;
      session.runStatus = isReducedMotion() ? 'done' : 'running';
      session.deliverable = buildInitialDeliverable(session);
      session.turns.push({ role: 'assistant', kind: 'orchestration', actorLabel: session.actorLabel || 'Super Bear' });
      session.trace.push({ time: nowTimeLabel(), actor: '主控分流升级', detail: '识别到复杂协同目标，进入「' + session.routeLabel + '」' });
      saveSession(session);
      refreshChatDom(true);
      if (session.runStatus === 'running') stepOrchestrationRunner();
      return;
    }

    // 4. Iterative Refinement on Existing Deliverable (v1 -> v2 -> v3...)
    if (session.deliverable) {
      var d = session.deliverable;
      session.revision = (session.revision || 1) + 1;

      if (d.kind === 'build-app') {
        if (/导出|筛选|审批/.test(clean)) {
          if (d.modules.indexOf('主管审批流转单') < 0) d.modules.push('主管审批流转单');
          if (d.fields.indexOf('审批状态') < 0) d.fields.push('审批状态', '导出记录审计');
          d.diffNote = '新增「主管审批流转单」模块及筛选、Excel 导出权限控制（已重置发布确认状态，请复核后发布）';
        } else if (/精简|移动|必填/.test(clean)) {
          d.fields = d.fields.slice(0, 4);
          if (d.modules.indexOf('移动端速记入口') < 0) d.modules.push('移动端速记入口');
          d.diffNote = '新增「移动端速记入口」并将核心必填字段精简为 4 项';
        } else {
          d.workflow = d.workflow + ' → ' + clean.slice(0, 18);
          d.diffNote = '已按「' + clean.slice(0, 28) + '」更新应用业务规则';
        }
        d.published = false;
        session.turns.push({
          role: 'assistant',
          kind: 'revision',
          rev: session.revision,
          actorLabel: session.actorLabel || 'Super Bear · @应用工匠',
          diffSummary: d.diffNote,
          leadText: '已根据你的调整生成 v' + session.revision + ' 应用方案（因行为范围变更，正式发布门禁已重新置为待确认）：'
        });
        queueStreamTurn(session, true);
      } else if (d.kind === 'build-partner') {
        if (!Array.isArray(d.sopSteps)) d.sopSteps = [d.duty];
        if (!Array.isArray(d.selectedPlugins)) d.selectedPlugins = [];
        if (!Array.isArray(d.selectedKbs)) d.selectedKbs = [];
        if (!Array.isArray(d.customCalibrations)) d.customCalibrations = [];

        var addedPlugin = null;
        if (/网页搜索|联网|搜索插件/.test(clean)) addedPlugin = pluginById('plg-web-search');
        else if (/桌面|computer|表单预填/i.test(clean)) addedPlugin = pluginById('plg-computer-use');
        else if (/子智能体|并行/.test(clean)) addedPlugin = pluginById('plg-subagent');
        else if (/企微|企业微信/.test(clean)) addedPlugin = pluginById('plg-wecom');
        else if (/钉钉/.test(clean)) addedPlugin = pluginById('plg-dingtalk');
        else if (/工牌|录音转写/.test(clean)) addedPlugin = pluginById('plg-badge');

        var addedKb = null;
        if (/行政制度|休假|差旅/.test(clean) && /知识库|资料库|加上|接入|挂载/.test(clean)) addedKb = kbById('kb-admin-policy');
        else if (/公开售后|商品规格/.test(clean) && /知识库|资料库|加上|接入|挂载/.test(clean)) addedKb = kbById('kb-mall-public');
        else if (/赔付底线|内部底线/.test(clean) && /知识库|资料库|加上|接入|挂载/.test(clean)) addedKb = kbById('kb-mall-secret');
        else if (/招聘.*库|岗位.*jd/i.test(clean) && /知识库|资料库|加上|接入|挂载/.test(clean)) addedKb = kbById('kb-hr-jd');

        var renameMatch = /(?:改名为|重命名为|名称改为)[「“"']?([^「」“”"'\s，,。；;]{2,18})[」”"']?/.exec(clean);
        var dayMatch = /(\d+)\s*天/.exec(clean);
        var timeMatch = /((?:每天|每周[^\s，,]*|工作日)?\s*\d{1,2}\s*[:：点]\s*\d{0,2})/.exec(clean);

        if (renameMatch && renameMatch[1]) {
          d.partnerName = renameMatch[1].replace(/^@+/, '').trim();
          session.title = ((session.isEditingExistingAgent ? '配置 · ' : '') + d.partnerName).slice(0, 22);
          d.diffNote = '已将智能体名称更新为「' + d.partnerName + '」（召唤标识：@' + d.partnerName + '）';
        } else if (addedPlugin) {
          if (!d.selectedPlugins.some(function (p) { return p.id === addedPlugin.id; })) {
            d.selectedPlugins.push(addedPlugin);
          }
          d.diffNote = '已新挂载插件「' + addedPlugin.name + '」（权限：' + addedPlugin.auth + '）';
        } else if (addedKb) {
          if (!d.selectedKbs.some(function (k) { return k.id === addedKb.id; })) {
            d.selectedKbs.push(addedKb);
          }
          d.diffNote = '已新接入知识库「' + addedKb.name + '」（策略：' + addedKb.permLabel + '）';
        } else if (dayMatch) {
          d.timeWindow = '仅采信最近 ' + dayMatch[1] + ' 天内有效材料';
          d.sopSteps.push('时效门禁：仅采信最近 ' + dayMatch[1] + ' 天内有效材料，超期信息自动剔除并说明');
          d.diffNote = '新增资料时效门禁：仅采信最近 ' + dayMatch[1] + ' 天内有效材料';
        } else if (timeMatch) {
          d.triggerText = clean.slice(0, 32);
          d.diffNote = '已按你的要求更新触发调度时间：「' + clean.slice(0, 28) + '」';
        } else if (/风险|追问/.test(clean)) {
          d.sopSteps.push('输出增强：每条核心结论后同步附上潜在风险提示与建议追问问题');
          d.diffNote = 'SOP 新增「潜在风险提示」与「建议追问问题」输出要求';
        } else if (/超过|元|审批|转交|主管|底价|保密/.test(clean)) {
          d.fallbackRule = d.fallbackRule + '；补充红线：' + clean;
          d.diffNote = '已将边界要求写入例外兜底与人工把关红线：「' + clean.slice(0, 28) + '」';
        } else {
          d.sopSteps.push('定制规则：' + clean);
          d.diffNote = '已将「' + clean.slice(0, 28) + '」写入标准作业步骤（SOP）';
        }
        if (d.customCalibrations.indexOf(clean.slice(0, 36)) < 0) {
          d.customCalibrations.push(clean.slice(0, 36));
        }
        d.enabledInCenter = false;
        session.turns.push({
          role: 'assistant',
          kind: 'revision',
          rev: session.revision,
          actorLabel: session.actorLabel || '智能体 · @智能体构建师',
          diffSummary: d.diffNote,
          leadText: d.dualTrial
            ? '已将你的调整更新至智能体配置单 v' + session.revision + '，并同步刷新全链路核验状态：'
            : '已更新智能体完整能力配置单至 v' + session.revision + '，建议运行全链路双样本试跑检验：'
        });
        queueStreamTurn(session, true);
      } else {
        // organize-docs & specialist-* refinement
        var ownerMatch = /负责人(?:设为|改为|指定为)?\s*([^\s，,。；;]{2,6})/.exec(clean) || /把.*设为\s*([^\s，,。；;]{2,6})/.exec(clean);
        var dueMatch = /(\d{4}-\d{2}-\d{2}|\d{1,2}月\d{1,2}日)/.exec(clean);
        if (session.domain === 'specialist-mall' && !getMallCompensationGrounding(session).grounded) {
          var mallRevGround = getMallCompensationGrounding(session);
          var wantsWarmer = /更温和|诚恳|安抚|配件补发/.test(clean);
          var freshUngrounded = buildMallUngroundedContent(mallRevGround, wantsWarmer);
          d.docHeading = freshUngrounded.docHeading;
          d.conclusions = freshUngrounded.conclusions;
          d.actions = freshUngrounded.actions;
          d.followupChips = freshUngrounded.followupChips;
          if (ownerMatch) {
            d.actions.forEach(function (act) {
              act.owner = ownerMatch[1];
              if (dueMatch) act.due = dueMatch[1];
            });
          } else if (/精简|三点|高管/.test(clean)) {
            d.conclusions = d.conclusions.slice(0, 3).map(function (c) {
              return { text: c.text.slice(0, 44) + (c.text.length > 44 ? '。' : ''), source: c.source };
            });
          } else if (!wantsWarmer) {
            d.conclusions.push({ text: '补充核对项：' + clean, source: '本轮会话补充说明' });
          }
          d.diffNote = wantsWarmer
            ? '检测到当前未挂载赔付政策库，已按更温和语气整份重建为无金额承诺的「待核实」过渡草稿'
            : '检测到当前未挂载赔付政策库，已清除旧赔付承诺并整份重建为「待核实」草稿';
        } else if (ownerMatch) {
          d.actions.forEach(function (act) {
            if (!act.owner) {
              act.owner = ownerMatch[1];
              if (dueMatch) act.due = dueMatch[1];
              act.status = '已由你确认补齐';
            }
          });
          d.diffNote = '已将待补齐行动项负责人更新为「' + ownerMatch[1] + '」' + (dueMatch ? '（截止 ' + dueMatch[1] + '）' : '');
        } else if (session.domain === 'specialist-recruit' && /二面.*追问|追问清单|考察要点/.test(clean)) {
          d.conclusions.push(
            { text: '二面追问 · 周颖：请结合简历负责的审批流模块，拆解近 12 个月实际续费率、客单价变化及核心阻力，核验商业化指标贡献。', source: '待核实项定向追问' },
            { text: '二面追问 · 林舟：请复盘 0 到 1 企业级 SaaS 交付中一次跨研发/实施范围冲突的取舍过程，核验复杂协同落地能力。', source: '岗位说明书 v3 · 协作维度' }
          );
          d.diffNote = '已按候选人待核实项生成二面重点追问清单与考察要点';
        } else if (session.domain === 'specialist-onboarding' && /离职证明|补交.*提醒|温和提醒/.test(clean)) {
          d.conclusions.push({
            text: '温和提醒草稿（致沈佳）：「欢迎加入团队！我们已完成您的办公电脑与邮箱准备，目前入职档案仅差原单位离职证明扫描件，方便的话请在到岗前 1 个工作日上传至入职链接，如有开具进度问题随时告诉我。」',
            source: '入职沟通标准草稿（待人事确认发出）'
          });
          d.diffNote = '已拟定发给沈佳的温和材料补交提醒草稿';
        } else if (session.domain === 'specialist-mall' && /更温和|诚恳|安抚|配件补发/.test(clean)) {
          var mallGroundedRev = getMallCompensationGrounding(session);
          if (d.conclusions && d.conclusions[0]) {
            d.conclusions[0] = {
              text: '升级安抚回复草稿：「实在抱歉这次快递颠簸让外箱受压，影响了您的开箱心情！我们已第一时间为您申请 30 元无门槛关怀券，同时如开箱后发现任何小配件划痕，我们优先为您免费顺丰补发配件或 7 天无理由免费换新，您完全不用承担任何运费。」',
              source: mallGroundedRev.sourceLabel + ' · 内部保密隔离已核验'
            };
          }
          d.diffNote = '已按更温和诚恳语气重写买家回复，并补充优先免费补发配件说明';
        } else if (session.domain === 'specialist-agent' && /待核实|追问清单|核对要点/.test(clean)) {
          var currAg = findSpecialistById(session.specialistId);
          var currAgName = (currAg && currAg.name) || '当前智能体';
          var topicHint = String(d.docHeading || session.title || '当前任务').replace(/\s*·\s*任务执行产物与依据清单$/, '');
          d.conclusions.push(
            { text: '待核实追问 1（口径与范围）：围绕「' + topicHint + '」，请补充当前样本的时间区间、统计口径与是否存在排除项，以便复核结论边界。', source: currAgName + ' · 待核实项追问' },
            { text: '待核实追问 2（责任与归档）：确认本次输出草稿中未指定负责人的行动项归属人、目标截止日以及正式外发前的审批人。', source: currAgName + ' · 人工确认门禁' }
          );
          d.diffNote = '已基于「' + currAgName + '」当前产物生成待核实项追问清单与核对要点';
        } else if (/精简|三点|高管/.test(clean)) {
          d.conclusions = d.conclusions.slice(0, 3).map(function (c) {
            return { text: c.text.slice(0, 44) + (c.text.length > 44 ? '。' : ''), source: c.source };
          });
          d.diffNote = '已按高管汇报偏好精简为核心三点摘要，保留全部原始出处';
        } else {
          d.conclusions.push({ text: '补充核对项：' + clean, source: '本轮会话补充说明' });
          d.diffNote = '已纳入补充说明：' + clean.slice(0, 26);
        }
        d.tasksSynced = false;
        session.turns.push({
          role: 'assistant',
          kind: 'revision',
          rev: session.revision,
          actorLabel: session.actorLabel || 'Super Bear',
          diffSummary: d.diffNote,
          leadText: '已更新整理成果至 v' + session.revision + '（行动清单已刷新，确认无误后可同步至今日工作）：'
        });
        queueStreamTurn(session, true);
      }

      session.trace.push({ time: nowTimeLabel(), actor: '会话内修订 v' + session.revision, detail: d.diffNote });
      saveSession(session);
      refreshChatDom(true);
      return;
    }

    // Fallback Fast-QA reply
    var replyHtml = buildFastQaReply(clean, session);
    session.turns.push({ role: 'assistant', kind: 'fast-qa', actorLabel: session.actorLabel || 'Super Bear', html: replyHtml });
    queueStreamTurn(session, true);
    session.trace.push({ time: nowTimeLabel(), actor: session.actorLabel || 'Super Bear 主控', detail: '完成本轮对话答复' });
    saveSession(session);
    refreshChatDom(true);
  }

  /* ---- Legacy Fallback Exports Kept for Safety ---- */
  function readTransferredContext() {
    var transfer = new URLSearchParams(location.hash.slice(1));
    var raw = transfer.get('sbContext') || D.read(PENDING_CONTEXT_KEY, '');
    if (!raw) return null;
    D.save(PENDING_CONTEXT_KEY, '');
    try { return JSON.parse(raw); } catch (err) { return null; }
  }

  function formatChatReply(message) {
    var tempSession = getActiveSession() || { workspace: currentWorkspace() };
    return buildFastQaReply(message, tempSession);
  }

  /* ==========================================================================
   * 3-Step JTBD × Role-Context Progressive Pre-Survey
   * 完成后立即衔接 window.DSH.guide 的 5 步真实页面聚光灯引导
   * ========================================================================== */

  var appleGuideState = {
    open: false,
    entered: 'first', // 'first' | 'settings'
    surveyStep: 0,    // 0: Role, 1: Context, 2: Primary JTBD & Personal Style
    roleId: 'hr',
    contextId: 'scale-200',
    jtbdId: 'summon-mentor'
  };

  var JTBD_SURVEY_ROLES = [
    {
      id: 'hr',
      label: '人事与招聘',
      tag: '简历初筛 · 入职筹备',
      desc: '日常负责候选人简历筛选、面试官评价汇总、新员工入职材料核对与考勤制度答疑。',
      defaultJtbd: 'summon-mentor'
    },
    {
      id: 'admin',
      label: '行政与综合运营',
      tag: '会议纪要 · 制度指南',
      desc: '日常负责跨部门例会纪要与待办跟进、差旅报销与日常规章答疑、办公物资与接待保障。',
      defaultJtbd: 'summon-curator'
    },
    {
      id: 'mall',
      label: '电商与客户服务',
      tag: '商品答疑 · 售后支持',
      desc: '日常负责商品规格快速解答、售后工单补偿方案拟定，兼顾对外服务体验与内部底线保密。',
      defaultJtbd: 'summon-curator'
    },
    {
      id: 'product',
      label: '产品与业务管理',
      tag: '项目台账 · 周会协同',
      desc: '日常负责客户需求跟进、项目进度与验收看板搭建、跨团队周会复盘与业务资料汇总。',
      defaultJtbd: 'summon-architect'
    }
  ];

  var JTBD_SURVEY_CONTEXTS = [
    {
      id: 'scale-50',
      label: '小团队快速协同',
      tag: '高效同步',
      desc: '日常以会议讨论与项目文档为主，希望快速提炼结论与负责人，减少沟通遗漏。'
    },
    {
      id: 'scale-200',
      label: '部门日常协作',
      tag: '内外有别',
      desc: '既有面向全员的公开制度与指南，也有仅限部门内部查阅的工作台账与评估记录。'
    },
    {
      id: 'scale-500',
      label: '含内部底价与保密资料',
      tag: '严格保密',
      desc: '日常接触成本底价、薪酬或补偿标准，要求智能体仅作内部参考、严禁对外透露原文。'
    },
    {
      id: 'personal-pro',
      label: '个人独立办公为主',
      tag: '个人私有',
      desc: '所有记住的工作习惯默认仅自己可见，后续如需分享给团队可随时由本人授权。'
    }
  ];

  var JTBD_SURVEY_GOALS = [
    {
      id: 'summon-mentor',
      tabId: 'build-partner',
      label: '让 @智能体构建师 创建新智能体',
      shortLabel: '创建智能体',
      tag: '结论先行 · 附原文出处',
      desc: '进入首页后直接打开 @智能体构建师，并记住你偏好「先给结论、附上原文依据」。',
      memoryTitle: '所有推荐与汇报先给结论，并附上原文段落依据',
      memoryContent: '输出建议或汇总时先给出明确结论，附上原始材料出处，未写明的信息统一标为待核实。'
    },
    {
      id: 'summon-architect',
      tabId: 'build-app',
      label: '让 @应用工匠 搭一套业务台账',
      shortLabel: '搭建业务台账',
      tag: '清晰台账 · 先预览再启用',
      desc: '进入首页后直接打开 @应用工匠，为你匹配本岗位常用的登记表单与进度看板模板。',
      memoryTitle: '管理与跟进事项优先整理为清晰的台账与状态看板',
      memoryContent: '偏好用结构化台账、登记表单与进度看板管理日常业务，正式启用前先预览核对。'
    },
    {
      id: 'summon-curator',
      tabId: 'organize-docs',
      label: '让 @知识馆长 建一个资料库',
      shortLabel: '创建资料库',
      tag: '区分公开与内部保密',
      desc: '进入首页后直接打开 @知识馆长，帮你把公开说明与内部保密标准分开整理好。',
      memoryTitle: '引用资料时严格区分公开可引用内容与内部保密标准',
      memoryContent: '解答问题时优先引用现行有效资料并附上出处，内部底价与补偿上限严禁对外透露原文。'
    },
    {
      id: 'super-master',
      tabId: '',
      label: '直接向小熊下发手头任务',
      shortLabel: '处理手头任务',
      tag: '自动调度合适智能体',
      desc: '保持清爽首页，每次直接说出目标，由系统自动调度最合适的智能体协同完成。',
      memoryTitle: '日常汇报按「核心结论、风险提醒、下一步安排」三段呈现',
      memoryContent: '汇总工作进展时按核心结论、潜在风险与下一步具体负责人精炼呈现，省去冗长铺垫。'
    }
  ];

  function renderAppleOnboardingModalHtml() {
    var step = appleGuideState.surveyStep;
    var isFirstTime = appleGuideState.entered === 'first';
    var roleObj = JTBD_SURVEY_ROLES.filter(function (r) { return r.id === appleGuideState.roleId; })[0] || JTBD_SURVEY_ROLES[0];
    var ctxObj = JTBD_SURVEY_CONTEXTS.filter(function (c) { return c.id === appleGuideState.contextId; })[0] || JTBD_SURVEY_CONTEXTS[1];
    var goalObj = JTBD_SURVEY_GOALS.filter(function (g) { return g.id === appleGuideState.jtbdId; })[0] || JTBD_SURVEY_GOALS[0];

    var stepHeadline = step === 0
      ? '你平时主要负责哪方面的工作？'
      : step === 1
        ? '你日常接触的工作资料有哪些特点？'
        : '今天想先从哪件事开始？';
    var stepSub = step === 0
      ? (isFirstTime
          ? '先花半分钟说说你的工作方向，完成后我会直接按真实界面一步步带你熟悉核心功能。'
          : '选好后，工作台将只展示与你场景相关的智能体、常用模板和业务资料，不堆砌无关业务。')
      : step === 1
        ? '帮你提前设好合适的资料保密范围，省去每次手动配置。'
        : (isFirstTime
            ? '选好后将记住你的汇报偏好、配好专属工作台，并带你走一遍 5 步真实页面引导。'
            : '选好后将更新你的汇报偏好与首页快捷入口。');

    var cardsHtml = '';
    if (step === 0) {
      cardsHtml = JTBD_SURVEY_ROLES.map(function (r) {
        var sel = r.id === appleGuideState.roleId;
        return (
          '<button type="button" class="sb-jtbd-option-card' + (sel ? ' is-selected' : '') + '" data-sb-guide-action="pick-role" data-id="' + E(r.id) + '">' +
            '<div class="sb-jtbd-option-top"><strong>' + E(r.label) + '</strong><span class="sb-jtbd-option-tag">' + E(r.tag) + '</span></div>' +
            '<p>' + E(r.desc) + '</p>' +
          '</button>'
        );
      }).join('');
    } else if (step === 1) {
      cardsHtml = JTBD_SURVEY_CONTEXTS.map(function (c) {
        var sel = c.id === appleGuideState.contextId;
        return (
          '<button type="button" class="sb-jtbd-option-card' + (sel ? ' is-selected' : '') + '" data-sb-guide-action="pick-context" data-id="' + E(c.id) + '">' +
            '<div class="sb-jtbd-option-top"><strong>' + E(c.label) + '</strong><span class="sb-jtbd-option-tag">' + E(c.tag) + '</span></div>' +
            '<p>' + E(c.desc) + '</p>' +
          '</button>'
        );
      }).join('');
    } else {
      cardsHtml = JTBD_SURVEY_GOALS.map(function (g) {
        var sel = g.id === appleGuideState.jtbdId;
        return (
          '<button type="button" class="sb-jtbd-option-card' + (sel ? ' is-selected' : '') + '" data-sb-guide-action="pick-jtbd" data-id="' + E(g.id) + '">' +
            '<div class="sb-jtbd-option-top"><strong>' + E(g.label) + '</strong><span class="sb-jtbd-option-tag">' + E(g.tag) + '</span></div>' +
            '<p>' + E(g.desc) + '</p>' +
          '</button>'
        );
      }).join('');
    }

    var leftSecondaryBtn = step === 2 && isFirstTime
      ? '<button type="button" class="sb-apple-btn-secondary" data-sb-guide-action="finish-survey-only">跳过引导，直接进入</button>'
      : '<button type="button" class="sb-apple-btn-secondary" data-sb-guide-action="close-guide">' + (isFirstTime ? '先直接进入' : '取消') + '</button>';

    var finalPrimaryBtn = isFirstTime
      ? '<button type="button" class="sb-apple-btn-primary" data-sb-guide-action="finish-survey"><span>完成设置，开始页面引导</span>' + I('chevron-right', 15) + '</button>'
      : '<button type="button" class="sb-apple-btn-primary" data-sb-guide-action="finish-survey-only"><span>保存工作方向</span>' + I('check', 15) + '</button>';

    return (
      '<div class="sb-apple-sheet" role="dialog" aria-modal="true" aria-labelledby="sb-apple-survey-title">' +
        '<div class="sb-apple-sheet-top">' +
          '<span class="sb-apple-eyebrow">' + I('personalization-outline', 13) + '<span>' + (isFirstTime ? '定制你的专属工作台 · 约 15 秒' : '更新工作方向与个人偏好') + '</span></span>' +
          '<button type="button" class="sb-apple-skip-btn" data-sb-guide-action="close-guide">' + (isFirstTime ? '稍后再设' : '关闭') + '</button>' +
        '</div>' +
        '<div class="sb-jtbd-step-track">' +
          '<button type="button" class="sb-jtbd-step-pill' + (step === 0 ? ' is-current' : ' is-done') + '" data-sb-guide-action="survey-step" data-step="0"><span>1. 工作方向</span><strong>' + E(roleObj.label) + '</strong></button>' +
          '<button type="button" class="sb-jtbd-step-pill' + (step === 1 ? ' is-current' : (step > 1 ? ' is-done' : '')) + '" data-sb-guide-action="survey-step" data-step="1"><span>2. 团队与资料</span><strong>' + E(ctxObj.tag) + '</strong></button>' +
          '<button type="button" class="sb-jtbd-step-pill' + (step === 2 ? ' is-current' : '') + '" data-sb-guide-action="survey-step" data-step="2"><span>3. 今天先办</span><strong>' + E(goalObj.shortLabel || goalObj.label) + '</strong></button>' +
        '</div>' +
        '<h2 class="sb-apple-headline" id="sb-apple-survey-title" tabindex="-1">' + E(stepHeadline) + '</h2>' +
        '<p class="sb-apple-subhead">' + E(stepSub) + '</p>' +
        '<div class="sb-jtbd-options-grid">' + cardsHtml + '</div>' +
        '<div class="sb-jtbd-live-summary">' +
          '<span><strong>当前选择：</strong>' + E(roleObj.label) + ' · ' + E(ctxObj.label) + ' · <strong>' + E(goalObj.label) + '</strong></span>' +
        '</div>' +
        '<div class="sb-apple-footer">' +
          leftSecondaryBtn +
          '<div class="sb-apple-nav-btns">' +
            (step > 0 ? '<button type="button" class="sb-apple-btn-secondary" data-sb-guide-action="survey-prev">上一步</button>' : '') +
            (step < 2
              ? '<button type="button" class="sb-apple-btn-primary" data-sb-guide-action="survey-next"><span>下一步</span>' + I('chevron-right', 15) + '</button>'
              : finalPrimaryBtn) +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function setSurveyBackgroundInert(flag) {
    var frame = document.getElementById('app-frame');
    if (!frame) return;
    if ('inert' in frame) {
      frame.inert = Boolean(flag);
    } else if (flag) {
      frame.setAttribute('aria-hidden', 'true');
    } else {
      frame.removeAttribute('aria-hidden');
    }
  }

  function focusSurveyHeading() {
    var heading = document.getElementById('sb-apple-survey-title');
    if (heading && typeof heading.focus === 'function') {
      try { heading.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
  }

  function openAppleOnboarding(mode, stepIdx) {
    if (mode === 'tour') {
      if (D.guide && typeof D.guide.start === 'function') {
        D.guide.start({ entered: 'menu', step: typeof stepIdx === 'number' ? stepIdx : 0 });
      }
      return;
    }
    if (D.guide && typeof D.guide.isActive === 'function' && D.guide.isActive()) {
      D.guide.stop({ silent: true });
    }
    if (!appleGuideState.open) {
      appleGuideState.previousFocus = document.activeElement;
    }
    appleGuideState.open = true;
    appleGuideState.entered = mode === 'first' ? 'first' : 'settings';
    var savedProf = loadOnboardingProfile();
    if (savedProf && savedProf.roleId) appleGuideState.roleId = savedProf.roleId;
    if (savedProf && savedProf.contextId) appleGuideState.contextId = savedProf.contextId;
    if (savedProf && savedProf.jtbdId) appleGuideState.jtbdId = savedProf.jtbdId;
    appleGuideState.surveyStep = typeof stepIdx === 'number' ? Math.max(0, Math.min(2, stepIdx)) : 0;
    var existing = document.getElementById('sb-apple-guide-backdrop');
    if (!existing) {
      existing = document.createElement('div');
      existing.id = 'sb-apple-guide-backdrop';
      existing.className = 'sb-apple-guide-backdrop';
      document.body.appendChild(existing);
    }
    setSurveyBackgroundInert(true);
    existing.innerHTML = renderAppleOnboardingModalHtml();
    focusSurveyHeading();
  }

  function refreshAppleOnboardingDom() {
    var existing = document.getElementById('sb-apple-guide-backdrop');
    if (existing) {
      existing.innerHTML = renderAppleOnboardingModalHtml();
      focusSurveyHeading();
    }
  }

  function closeAppleOnboarding(markSeen, options) {
    options = options || {};
    var prevFocus = appleGuideState.previousFocus;
    appleGuideState.previousFocus = null;
    appleGuideState.open = false;
    setSurveyBackgroundInert(false);
    var existing = document.getElementById('sb-apple-guide-backdrop');
    if (existing) existing.remove();
    if (markSeen && !loadOnboardingProfile()) {
      D.save(ONBOARDING_STORAGE_KEY, JSON.stringify({ seenOnly: true, updatedAt: new Date().toISOString() }));
    }
    if (!options.skipRestoreFocus && prevFocus && prevFocus.isConnected && typeof prevFocus.focus === 'function') {
      try { prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
  }

  function completeJtbdSurveyAndPersonalize(launchTour) {
    var roleObj = JTBD_SURVEY_ROLES.filter(function (r) { return r.id === appleGuideState.roleId; })[0] || JTBD_SURVEY_ROLES[0];
    var ctxObj = JTBD_SURVEY_CONTEXTS.filter(function (c) { return c.id === appleGuideState.contextId; })[0] || JTBD_SURVEY_CONTEXTS[1];
    var goalObj = JTBD_SURVEY_GOALS.filter(function (g) { return g.id === appleGuideState.jtbdId; })[0] || JTBD_SURVEY_GOALS[0];
    var prevProf = loadOnboardingProfile();

    var profile = {
      completed: true,
      roleId: roleObj.id,
      roleLabel: roleObj.label,
      contextId: ctxObj.id,
      contextLabel: ctxObj.label,
      jtbdId: goalObj.id,
      tabId: goalObj.tabId,
      greetingTitle: '你好，已为你准备好「' + roleObj.label + '」工作台',
      greetingSubtitle: '仅展示与你场景相关的智能体、常用模板与资料，说出目标即可开始',
      guideDone: launchTour ? false : true,
      updatedAt: new Date().toISOString()
    };
    D.save(ONBOARDING_STORAGE_KEY, JSON.stringify(profile));

    if (window.DSH_ORG_V2 && typeof window.DSH_ORG_V2.saveProfile === 'function') {
      var mappedRole = roleObj.id === 'product' ? 'manager' : roleObj.id;
      window.DSH_ORG_V2.saveProfile({ roleId: mappedRole, scale: ctxObj.tag, onboarded: true });
    }

    try {
      var store = JSON.parse(D.read(GLOBAL_MEMORY_KEY, '{}') || '{}');
      if (!store || typeof store !== 'object') store = {};
      if (!Array.isArray(store.added)) store.added = [];
      if (!Array.isArray(store.logs)) store.logs = [];
      var memId = 'gm-jtbd-profile';
      store.added = store.added.filter(function (m) { return m && m.id !== memId; });
      store.added.unshift({
        id: memId,
        scope: 'personal',
        kind: '沟通偏好',
        status: 'confirmed',
        title: goalObj.memoryTitle,
        content: goalObj.memoryContent,
        quote: roleObj.label + ' · ' + ctxObj.label + '：' + goalObj.memoryTitle,
        source: '个人工作方向设置',
        sourceTime: '刚刚',
        dateLabel: '刚刚',
        hits: 1,
        project: roleObj.label,
        scopeNote: '仅用于本人发起的任务',
        allowedAgents: ['Super Bear', '文档助手', '招聘助理', '会议秘书', '商城售后助手'],
        lastUsed: { time: '刚刚启用', summary: '已在当前工作台生效' }
      });
      store.logs.unshift({
        id: 'log-jtbd-' + Date.now(),
        kind: '新增',
        memoryId: memId,
        memoryTitle: goalObj.memoryTitle,
        time: '刚刚',
        detail: '根据你的工作方向设置，自动记住个人汇报与协作偏好'
      });
      D.save(GLOBAL_MEMORY_KEY, JSON.stringify(store));
    } catch (e) { /* ignore storage error */ }

    closeAppleOnboarding(false, { skipRestoreFocus: Boolean(launchTour) });

    if (typeof D.refreshSidebarRecents === 'function') {
      D.refreshSidebarRecents();
    }

    state.attachments = [];
    state.references = [];
    var topProfileBtn = document.querySelector('[data-sb-action="open-jtbd-survey"] span');
    if (topProfileBtn) topProfileBtn.textContent = '工作方向：' + roleObj.label;

    var inp = document.getElementById('composer-input');
    if (inp) inp.value = '';
    if (goalObj.tabId) {
      selectCapabilityTab(goalObj.tabId, true);
    } else {
      state.activeTab = '';
      state.specialistId = '';
      document.querySelectorAll('.sb-cap-tab').forEach(function (btn) {
        btn.setAttribute('aria-selected', 'false');
      });
      var heroTitleEl = document.getElementById('sb-hero-title');
      var heroSubEl = document.getElementById('sb-hero-subtitle');
      if (heroTitleEl) heroTitleEl.textContent = profile.greetingTitle;
      if (heroSubEl) heroSubEl.textContent = profile.greetingSubtitle;
      syncContextBar();
      syncSendButton();
    }

    if (launchTour && D.guide && typeof D.guide.start === 'function') {
      D.guide.start({ entered: 'survey', step: 0 });
    } else {
      if (D.guide && typeof D.guide.clearSession === 'function') {
        D.guide.clearSession();
      }
      D.toast('已切换为「' + roleObj.label + '」专属工作台，并记住你的协作偏好');
    }
  }

  function bindEntry() {
    var page = document.getElementById('sb-entry-page');
    var backCanvas = document.getElementById('sb-stage-canvas-back');
    var frontCanvas = document.getElementById('sb-stage-canvas-front');

    if (stageController) {
      stageController.destroy();
      stageController = null;
    }
    if (backCanvas && frontCanvas) {
      stageController = createUnifiedStageEngine(backCanvas, frontCanvas);
    }
    if (page) {
      state.submitting = false;
      state.editingDraftId = '';
      state.editingAgentId = '';
      var params = new URLSearchParams(location.search);
      var urlAgent = params.get('agent');
      var urlSummon = params.get('summon');
      var urlOnboarding = params.get('onboarding');
      var urlPrompt = params.get('prompt');
      var urlDraft = params.get('draft') || '';
      var urlEditAgent = params.get('editAgent') || '';

      if (urlAgent) {
        var matchedAgent = findSpecialistById(urlAgent);
        if (matchedAgent) {
          summonSpecialistColleague(matchedAgent.id);
          if (urlPrompt) {
            var agentInp = document.getElementById('composer-input');
            if (agentInp) {
              agentInp.value = stripLeadingAtHandle(urlPrompt);
              D.save('dsh-replica-draft', agentInp.value);
              syncSendButton();
            }
          }
        } else if (urlPrompt) {
          var fallbackInp = document.getElementById('composer-input');
          if (fallbackInp) { fallbackInp.value = urlPrompt; syncSendButton(); }
          syncContextBar();
        }
      } else if (urlSummon && tabById(urlSummon)) {
        selectCapabilityTab(urlSummon, true);
        if (urlSummon === 'build-app' && urlDraft) {
          state.editingDraftId = urlDraft;
          syncContextBar();
        } else if (urlSummon === 'build-partner' && urlEditAgent) {
          state.editingAgentId = urlEditAgent;
          syncContextBar();
        }
        if (urlPrompt) {
          var tabInp = document.getElementById('composer-input');
          if (tabInp) {
            tabInp.value = stripLeadingAtHandle(urlPrompt);
            D.save('dsh-replica-draft', tabInp.value);
            syncSendButton();
          }
        }
      } else if (urlSummon && findSpecialistById(urlSummon)) {
        summonSpecialistColleague(findSpecialistById(urlSummon).id);
        if (urlPrompt) {
          var spInp = document.getElementById('composer-input');
          if (spInp) {
            spInp.value = stripLeadingAtHandle(urlPrompt);
            D.save('dsh-replica-draft', spInp.value);
            syncSendButton();
          }
        }
      } else {
        var input = document.getElementById('composer-input');
        if (input) {
          if (urlPrompt) {
            input.value = urlPrompt;
          } else if (!input.value) {
            input.value = D.read('dsh-replica-draft', '');
          }
          syncSendButton();
        }
        syncContextBar();
      }

      var hasActiveLiveGuide = Boolean(D.guide && typeof D.guide.hasPendingSession === 'function' && D.guide.hasPendingSession());
      if (urlOnboarding === 'tour') {
        // Handled cleanly by D.guide.resume() right after bind()
      } else if (urlOnboarding === 'survey') {
        openAppleOnboarding('settings', 0);
        try {
          var surveyUrl = new URL(window.location.href);
          surveyUrl.searchParams.delete('onboarding');
          window.history.replaceState(null, '', surveyUrl.pathname + surveyUrl.search + surveyUrl.hash);
        } catch (e) { /* ignore */ }
      } else if (!urlAgent && !urlSummon && !urlPrompt && !hasActiveLiveGuide && !loadOnboardingProfile()) {
        // 首次进入先收集工作方向与偏好，完成后自动进入 5 步真实页面聚光灯引导
        openAppleOnboarding('first', 0);
      }

      scheduleNextBlink();
      window.setTimeout(function () {
        if (document.getElementById('sb-entry-page')) triggerBearWave(0);
      }, 280);
    }

    if (listenersBound) return;
    listenersBound = true;

    document.addEventListener('keydown', function (event) {
      if (!appleGuideState.open) return;
      var sheet = document.querySelector('#sb-apple-guide-backdrop .sb-apple-sheet');
      if (!sheet) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        closeAppleOnboarding(true);
        return;
      }
      if (event.key === 'Tab') {
        var focusables = Array.from(sheet.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])'));
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (!sheet.contains(document.activeElement) || document.activeElement.id === 'sb-apple-survey-title') {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }, true);

    document.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch') return;
      var hero = document.getElementById('sb-hero-visual');
      if (!hero || isReducedMotion()) return;
      var rect = hero.getBoundingClientRect();
      var cx = rect.left + rect.width * 0.5;
      var cy = rect.top + rect.height * 0.5;
      state.pointerX = Math.max(-1, Math.min(1, (event.clientX - cx) / 380));
      state.pointerY = Math.max(-1, Math.min(1, (event.clientY - cy) / 260));
    });

    document.addEventListener('pointerover', function (event) {
      if (event.pointerType === 'touch') return;
      var tabBtn = event.target && event.target.closest && event.target.closest('.sb-cap-tab');
      state.hoveredTab = tabBtn ? (tabBtn.dataset.tabId || '') : '';
    });

    document.addEventListener('click', function (event) {
      if (activePopover && !activePopover.contains(event.target) && (!activeTrigger || !activeTrigger.contains(event.target))) {
        closePopover(false);
      }

      // 1. Chat Session Interactive Card Actions
      var chatBtn = event.target.closest('[data-sb-chat-action]');
      if (chatBtn) {
        event.preventDefault();
        var cAction = chatBtn.dataset.sbChatAction;
        var session = getActiveSession();
        if (!session) return;

        if (cAction === 'pause-run') {
          clearTimeout(runStepTimer);
          session.runStatus = 'paused';
          session.trace.push({ time: nowTimeLabel(), actor: '用户操作', detail: '点击暂停协同执行，保留已完成步骤' });
          saveSession(session);
          refreshChatDom(false);
          D.toast('已暂停当前执行进度');
        } else if (cAction === 'resume-run') {
          session.runStatus = 'running';
          session.trace.push({ time: nowTimeLabel(), actor: '用户操作', detail: '点击恢复协同执行' });
          saveSession(session);
          refreshChatDom(false);
          stepOrchestrationRunner();
        } else if (cAction === 'clarify-pick') {
          cancelActiveStream();
          var optIdx = Number(chatBtn.dataset.optIndex || 0);
          var opt = session.clarifySpec && session.clarifySpec.options && session.clarifySpec.options[optIdx];
          if (!opt) return;
          session.clarifySpec.resolved = true;
          if (Array.isArray(opt.attach)) {
            opt.attach.forEach(function (f) {
              if (session.attachments.indexOf(f) < 0) session.attachments.push(f);
            });
          }
          session.goal = opt.fill;
          session.title = opt.label.slice(0, 22);
          session.turns.push({ role: 'user', text: opt.label, attachments: opt.attach || [] });
          var pickTargetRoute = (session.clarifySpec && session.clarifySpec.targetRoute) || 'orchestrate';
          var pickRouteLabel = (session.clarifySpec && session.clarifySpec.targetRouteLabel)
            || (session.domain === 'build-app'
              ? '@应用工匠 · 应用构建协同'
              : session.domain === 'build-partner'
                ? '@智能体构建师 · 智能体编排'
                : (session.specialistId ? ((session.actorHandle || '@智能体') + ' · 智能体工具协同执行') : '@知识馆长 · 资料归纳与沉淀'));
          session.routeLabel = pickRouteLabel;
          if (pickTargetRoute === 'fast-qa') {
            session.route = 'fast-qa';
            session.runStatus = 'done';
            session.turns.push({ role: 'assistant', kind: 'fast-qa', actorLabel: session.actorLabel || 'Super Bear', html: buildFastQaReply(session.goal, session, false) });
            queueStreamTurn(session, true);
          } else {
            session.route = 'orchestrate';
            session.steps = buildOrchestrationSteps(session.domain, session.specialistId);
            session.currentStep = isReducedMotion() ? session.steps.length : 0;
            session.runStatus = isReducedMotion() ? 'done' : 'running';
            session.deliverable = buildInitialDeliverable(session);
            session.turns.push({ role: 'assistant', kind: 'orchestration', actorLabel: session.actorLabel || 'Super Bear' });
          }
          session.trace.push({ time: nowTimeLabel(), actor: '关键信息已对齐', detail: '用户选择「' + opt.label + '」，启动「' + pickRouteLabel + '」' });
          saveSession(session);
          refreshChatDom(true);
          if (session.runStatus === 'running') stepOrchestrationRunner();
        } else if (cAction === 'remove-bad-file') {
          cancelActiveStream();
          session.attachments = (session.attachments || []).filter(function (f) { return !isUnreadableFile(f); });
          if (session.deliverable) {
            session.deliverable.badFiles = [];
            session.revision = (session.revision || 1) + 1;
            session.deliverable.diffNote = '已移除无文本层异常文件，并基于其余可读资料完成重新核验';
          }
          session.turns.push({ role: 'user', text: '移除无文本层异常文件，并基于其余可读资料重新核验', attachments: [] });
          session.turns.push({
            role: 'assistant',
            kind: 'revision',
            rev: session.revision,
            actorLabel: session.actorLabel || 'Super Bear',
            diffSummary: '已移除异常文件并重新核验',
            leadText: '已移除无文本层扫描件并重新完成核验（v' + (session.revision || 2) + '），最新成果如下：'
          });
          queueStreamTurn(session, true);
          session.trace.push({ time: nowTimeLabel(), actor: '资料修正', detail: '已移除无文本层异常文件并重新核验结果' });
          saveSession(session);
          refreshChatDom(true);
          D.toast('已移除异常文件并重新核验');
        } else if (cAction === 'preview-app-ui') {
          var prevRec = persistAppDraftRecord(session, false);
          session.trace.push({ time: nowTimeLabel(), actor: '应用界面预览', detail: '打开独立业务系统 UI 预览' });
          saveSession(session);
          location.href = 'application-run.html?draft=' + encodeURIComponent(prevRec.id) + '&preview=1&version=' + encodeURIComponent(prevRec.version);
        } else if (cAction === 'confirm-publish-app') {
          if (session.runStatus !== 'done') { D.toast('方案正在整理中，请等待当前步骤完成后再确认'); return; }
          cancelActiveStream();
          var scopeStr = chatBtn.dataset.scope || (session.workspace + '成员');
          persistAppDraftRecord(session, true, scopeStr);
          if (session.deliverable) {
            session.deliverable.published = true;
            session.deliverable.publishedScope = scopeStr;
          }
          var appTitle = session.deliverable ? session.deliverable.appName : session.title;
          logToWorkbench('从 Super Bear 发布业务应用', appTitle + ' · 范围：' + scopeStr);
          session.turns.push({ role: 'user', text: '确认按「' + scopeStr + '」权限范围正式启用「' + appTitle + '」', attachments: [] });
          session.turns.push({
            role: 'assistant',
            kind: 'publish-confirm',
            scope: scopeStr,
            actorLabel: session.actorLabel || 'Super Bear · @应用工匠',
            leadText: '已将「' + appTitle + '」按「' + scopeStr + '」可见范围正式发布至业务应用中心，团队成员现在即可进入使用：'
          });
          queueStreamTurn(session, true);
          session.trace.push({ time: nowTimeLabel(), actor: '人工确认门禁通过', detail: '用户确认按「' + scopeStr + '」发布应用至业务应用中心' });
          saveSession(session);
          refreshChatDom(true);
          D.toast('已确认发布至业务应用中心');
        } else if (cAction === 'wiz-open-custom') {
          finalizeCurrentTurnStream(session);
          var openG = chatBtn.dataset.group || '';
          if (!openG) return;
          setCustomGroupOpen(session, openG, true);
          saveSession(session);
          refreshChatDom(false);
          if (typeof document !== 'undefined' && document.querySelector) {
            var focusInp = document.querySelector('[data-sb-custom-input="' + openG + '"]');
            if (focusInp && typeof focusInp.focus === 'function') focusInp.focus();
          }
        } else if (cAction === 'wiz-cancel-custom') {
          finalizeCurrentTurnStream(session);
          var cancelG = chatBtn.dataset.group || '';
          if (!cancelG) return;
          setCustomGroupOpen(session, cancelG, false);
          saveSession(session);
          refreshChatDom(false);
        } else if (cAction === 'wiz-commit-custom') {
          finalizeCurrentTurnStream(session);
          var commitG = chatBtn.dataset.group || '';
          if (!commitG) return;
          var pillBox = chatBtn.closest ? chatBtn.closest('[data-custom-group]') : null;
          var customInp = (pillBox && pillBox.querySelector('[data-sb-custom-input]')) ||
            (typeof document !== 'undefined' && document.querySelector ? document.querySelector('[data-sb-custom-input="' + commitG + '"]') : null);
          var rawVal = customInp ? customInp.value : '';
          if (!String(rawVal || '').trim()) {
            D.toast('请先输入自定义内容');
            if (customInp && typeof customInp.focus === 'function') customInp.focus();
            return;
          }
          var commitRes = commitCustomGroupValue(session, commitG, rawVal);
          if (commitRes !== 'delegated') {
            saveSession(session);
            refreshChatDom(false);
            D.toast('已添加自定义选项：' + String(rawVal).trim());
          }
        } else if (cAction === 'wiz-pick-role') {
          if (!session.partnerWizard || session.partnerWizard.completed) return;
          finalizeCurrentTurnStream(session);
          session.partnerWizard.selectedRoleIdx = Number(chatBtn.dataset.idx || 0);
          saveSession(session);
          refreshChatDom(false);
        } else if (cAction === 'wiz-toggle-focus') {
          if (!session.partnerWizard || session.partnerWizard.completed) return;
          finalizeCurrentTurnStream(session);
          var fId = chatBtn.dataset.id || '';
          var fArr = session.partnerWizard.selectedFocusIds || [];
          var fPos = fArr.indexOf(fId);
          if (fPos >= 0) {
            if (fArr.length > 1) fArr.splice(fPos, 1);
            else D.toast('请至少保留 1 项核心交付要求');
          } else {
            fArr.push(fId);
          }
          session.partnerWizard.selectedFocusIds = fArr;
          saveSession(session);
          refreshChatDom(false);
        } else if (cAction === 'wiz-toggle-kb') {
          if (!session.partnerWizard || session.partnerWizard.completed) return;
          finalizeCurrentTurnStream(session);
          var kbId = chatBtn.dataset.id || '';
          var kbArr = session.partnerWizard.selectedKbs || [];
          var kbPos = kbArr.indexOf(kbId);
          if (kbPos >= 0) kbArr.splice(kbPos, 1);
          else kbArr.push(kbId);
          session.partnerWizard.selectedKbs = kbArr;
          saveSession(session);
          refreshChatDom(false);
        } else if (cAction === 'wiz-attach-sample') {
          if (!session.partnerWizard || session.partnerWizard.completed) return;
          finalizeCurrentTurnStream(session);
          var sampleFiles = getSampleFilesForRole();
          var sampleName = (sampleFiles[0] && sampleFiles[0].name) || '岗位补充业务规范_2026.docx';
          if (!Array.isArray(session.partnerWizard.uploadedDocs)) session.partnerWizard.uploadedDocs = [];
          if (session.partnerWizard.uploadedDocs.indexOf(sampleName) < 0) {
            session.partnerWizard.uploadedDocs.push(sampleName);
            D.toast('已挂载补充文档：' + sampleName);
          } else {
            D.toast('该补充文档已在挂载列表中');
          }
          saveSession(session);
          refreshChatDom(false);
        } else if (cAction === 'wiz-toggle-plugin') {
          if (!session.partnerWizard || session.partnerWizard.completed) return;
          finalizeCurrentTurnStream(session);
          var plgId = chatBtn.dataset.id || '';
          var plgArr = session.partnerWizard.selectedPlugins || [];
          var plgPos = plgArr.indexOf(plgId);
          if (plgPos >= 0) plgArr.splice(plgPos, 1);
          else plgArr.push(plgId);
          session.partnerWizard.selectedPlugins = plgArr;
          saveSession(session);
          refreshChatDom(false);
        } else if (cAction === 'wiz-select-trigger') {
          if (!session.partnerWizard || session.partnerWizard.completed) return;
          finalizeCurrentTurnStream(session);
          session.partnerWizard.selectedTriggerIdx = Number(chatBtn.dataset.idx || 0);
          saveSession(session);
          refreshChatDom(false);
        } else if (cAction === 'wiz-select-guardrail') {
          if (!session.partnerWizard || session.partnerWizard.completed) return;
          finalizeCurrentTurnStream(session);
          session.partnerWizard.selectedGuardrailIdx = Number(chatBtn.dataset.idx || 0);
          saveSession(session);
          refreshChatDom(false);
        } else if (cAction === 'wiz-next') {
          advancePartnerWizardStep(session, '', false);
        } else if (cAction === 'wiz-fast-finish') {
          advancePartnerWizardStep(session, '', true);
        } else if (cAction === 'trial-partner') {
          if (session.runStatus !== 'done') { D.toast('方案正在整理中，请等待当前步骤完成后再试跑'); return; }
          cancelActiveStream();
          commitOpenCustomInputsFromDom(session);
          var isRerunTrial = Boolean(session.deliverable && session.deliverable.dualTrial);
          if (session.deliverable) {
            session.deliverable.dualTrial = {
              executedAt: nowTimeLabel(),
              passed: 2,
              total: 2
            };
          }
          session.turns.push({
            role: 'user',
            text: isRerunTrial ? '请重新运行全链路双样本试跑，复核常规交付与边界拦截效果' : '先运行全链路双样本试跑，验证常规标准样本与边界拦截效果',
            attachments: []
          });
          session.turns.push({
            role: 'assistant',
            kind: 'trial-result',
            rev: session.revision,
            actorLabel: session.actorLabel || '智能体 · @智能体构建师',
            leadText: '已完成「常规标准样本 + 边界压力样本」全链路对比试跑，2/2 项核验均已通过（原文溯源、缺项标为待核实与保密屏蔽全部达标），请审阅实测结果并确认发布：'
          });
          queueStreamTurn(session, true);
          session.trace.push({
            time: nowTimeLabel(),
            actor: '双样本联调验收',
            detail: '完成「常规标准样本 + 边界压力样本」对比干跑，原文溯源、缺项待核实与保密屏蔽全部通过'
          });
          saveSession(session);
          refreshChatDom(true);
          D.toast('已启动全链路双样本试跑，正在核验 2/2 项指标');
        } else if (cAction === 'calibrate-partner') {
          var calRule = chatBtn.dataset.rule || '';
          if (calRule) {
            handleChatMessage(calRule, []);
          }
        } else if (cAction === 'select-onboard-mode') {
          if (session.deliverable) {
            finalizeCurrentTurnStream(session);
            var nextMode = chatBtn.dataset.mode || 'supervised';
            session.deliverable.onboardMode = nextMode;
            if (nextMode === 'keep-existing') {
              session.deliverable.onboardModeChanged = false;
              session.deliverable.onboardModeLabel = session.deliverable.existingExecutionMode || chatBtn.dataset.label || '';
            } else {
              session.deliverable.onboardModeChanged = true;
              session.deliverable.onboardModeLabel = chatBtn.dataset.label || (nextMode === 'shadow' ? '影子试运行' : '受控确认模式');
            }
            saveSession(session);
            refreshChatDom(false);
          }
        } else if (cAction === 'confirm-enable-partner') {
          if (session.runStatus !== 'done') { D.toast('方案正在整理中，请等待当前步骤完成后再确认发布'); return; }
          cancelActiveStream();
          commitOpenCustomInputsFromDom(session);
          var wasUpdatedExisting = Boolean(session.isEditingExistingAgent);
          if (session.deliverable) {
            var persistRes = persistCustomPartnerToWorkbench(session);
            if (!persistRes || !persistRes.ok) {
              if (persistRes && persistRes.conflict) {
                var cHandle = persistRes.conflict.atHandle || ('@' + (persistRes.conflict.name || ''));
                D.toast(persistRes.conflict.reserved
                  ? ('「' + cHandle + '」为系统内置保留召唤标识，请先在对话中修改智能体名称后再保存')
                  : ('已存在同名召唤标识「' + cHandle + '」，请先在对话中修改智能体名称后再保存'));
              } else {
                D.toast('保存失败，浏览器未能保存更改，请检查存储设置后重试');
              }
              return;
            }
            wasUpdatedExisting = Boolean(persistRes.updated);
            session.deliverable.enabledInCenter = true;
          }
          var modeName = (session.deliverable && session.deliverable.onboardModeLabel) ||
            ((session.deliverable && session.deliverable.onboardMode === 'shadow') ? '影子试运行模式' : '受控确认模式');
          var enabledName = session.deliverable ? session.deliverable.partnerName : session.title;
          session.turns.push({
            role: 'user',
            text: wasUpdatedExisting
              ? ('确认按「' + modeName + '」保存智能体「' + enabledName + '」的配置更新')
              : ('确认按「' + modeName + '」正式发布智能体「' + enabledName + '」'),
            attachments: []
          });
          session.turns.push({
            role: 'assistant',
            kind: 'onboard-confirm',
            modeName: modeName,
            actorLabel: session.actorLabel || '智能体 · @智能体构建师',
            leadText: wasUpdatedExisting
              ? ('已将「' + enabledName + '」的最新配置按「' + modeName + '」原位更新至我的智能体，现在可以前往查看、立即运行或下发试运行任务：')
              : ('智能体「' + enabledName + '」已按「' + modeName + '」正式发布并写入我的智能体，现在可以前往查看、立即运行或下发首项试运行任务：')
          });
          queueStreamTurn(session, true);
          session.trace.push({
            time: nowTimeLabel(),
            actor: wasUpdatedExisting ? '配置更新已生效' : '发布门禁通过',
            detail: wasUpdatedExisting
              ? ('已按「' + modeName + '」原位更新智能体 ' + enabledName + ' 的配置')
              : ('已按「' + modeName + '」发布智能体 ' + enabledName + ' 并写入我的智能体')
          });
          saveSession(session);
          refreshChatDom(true);
          D.toast(wasUpdatedExisting
            ? ('已保存「' + enabledName + '」的配置更新，可在「智能体」中心查看与运行')
            : ('智能体已按「' + modeName + '」正式发布，可在「智能体」中心随时查看与配置'));
        } else if (cAction === 'assign-first-task') {
          if (session.runStatus !== 'done') { D.toast('方案正在整理中，请稍候下发'); return; }
          cancelActiveStream();
          if (session.deliverable) {
            session.deliverable.firstTaskDispatched = true;
            var pName = session.deliverable.partnerName;
            var exTask = session.deliverable.examplePrompt || '处理首批待核对资料并附原文依据';
            var partnerAgentId = session.linkedPartnerId || ('custom-partner-' + session.id);
            addWorkbenchReviewTask({
              id: 'sb-first-' + session.id,
              title: pName + ' · 首项试运行草稿待确认',
              agent: partnerAgentId,
              summary: exTask + '（已附原文依据，待你确认后发出）',
              action: '审阅首单草稿',
              icon: 'agent-preset-outline'
            });
            session.turns.push({ role: 'user', text: '现在按刚才确认的智能体配置单，先试运行第一项任务：' + exTask, attachments: [] });
            session.turns.push({
              role: 'assistant',
              kind: 'assign-first-task',
              actorLabel: '智能体 · @' + pName,
              html:
                '<div class="sb-plan-box" style="margin:4px 0">' +
                  '<strong>✓ ' + E(pName) + ' 已接手首项任务（' + (session.deliverable.onboardMode === 'shadow' ? '影子试运行' : '受控确认模式') + '）</strong>' +
                  '<p style="margin:6px 0 0;font-size:12.5px;line-height:1.65">已严格挂载授权知识库、工具与安全护栏开始执行，生成的初稿与原文出处已同步至「待我确认」，未经你批准不会向外部发送。</p>' +
                '</div>' +
                '<div class="sb-card-actions">' +
                  '<a class="btn btn-primary" href="workbench.html">前往「待我确认」审阅首单 →</a>' +
                  '<a class="btn" href="agents.html">查看我的智能体</a>' +
                '</div>'
            });
            queueStreamTurn(session, true);
            session.trace.push({ time: nowTimeLabel(), actor: pName, detail: '接收首项试运行任务并进入待我确认队列' });
            saveSession(session);
            refreshChatDom(true);
            D.toast('已下发首项试运行任务并写入待我确认');
          }
        } else if (cAction === 'confirm-sync-tasks') {
          if (session.runStatus !== 'done') { D.toast('方案正在整理中，请等待当前步骤完成后再同步'); return; }
          cancelActiveStream();
          if (session.deliverable) session.deliverable.tasksSynced = true;
          var syncCount = session.deliverable ? session.deliverable.actions.length : 0;
          var syncAgentId = session.specialistId === 'onboarding-spec' ? 'onboarding' : (session.specialistId || 'secretary');
          addWorkbenchReviewTask({
            id: 'sb-sync-' + session.id,
            title: (session.deliverable && session.deliverable.docHeading ? session.deliverable.docHeading : session.title) + '（' + syncCount + '项待确认）',
            agent: syncAgentId,
            summary: '已从对话同步 ' + syncCount + ' 项待办行动清单与负责人信息，待你确认并推进',
            action: '确认行动清单',
            icon: 'checklist-outline'
          });
          session.turns.push({ role: 'user', text: '请将以上 ' + syncCount + ' 项行动清单同步至「待我确认」工作台', attachments: [] });
          session.turns.push({
            role: 'assistant',
            kind: 'sync-confirm',
            actorLabel: session.actorLabel || 'Super Bear',
            leadText: '已将 ' + syncCount + ' 项待办行动清单及负责人信息写入「待我确认」工作台，后续可在今日工作集中跟进：'
          });
          queueStreamTurn(session, true);
          session.trace.push({ time: nowTimeLabel(), actor: '人工确认门禁通过', detail: '用户确认将行动清单同步至「今日工作」跟进记录' });
          saveSession(session);
          refreshChatDom(true);
          D.toast('行动项已同步至待我确认工作台');
        } else if (cAction === 'save-memory-candidate') {
          var mode = chatBtn.dataset.mode || 'pending';
          if (saveCandidateToGlobalMemory(session, mode) && session.memoryCandidate) {
            session.memoryCandidate.savedMode = mode;
            session.trace.push({
              time: nowTimeLabel(),
              actor: '长期记忆门禁',
              detail: mode === 'confirmed' ? '用户确认直接启用该经验记忆' : '已存入全局记忆「待确认」队列，未确认前不自动调用'
            });
            saveSession(session);
            refreshChatDom(false);
            D.toast(mode === 'confirmed' ? '已确认并启用为长期记忆' : '已存入全局记忆待确认队列');
          }
        } else if (cAction === 'confirm-wb-task') {
          confirmWorkbenchTask(session, chatBtn.closest('[data-sb-task-gate]'), null);
        } else if (cAction === 'toggle-task-source') {
          var sourcesBox = chatBtn.closest('.sb-task-sources');
          var drawerEl = sourcesBox ? sourcesBox.querySelector('[data-sb-task-source-drawer]') : null;
          if (!drawerEl) return;
          var citeIdx = chatBtn.dataset.citeIdx || '0';
          var alreadyOpen = !drawerEl.hidden && drawerEl.dataset.activeCiteIdx === citeIdx;
          sourcesBox.querySelectorAll('[data-sb-chat-action="toggle-task-source"]').forEach(function (b) {
            b.setAttribute('aria-expanded', 'false');
            var lbl = b.querySelector('.sb-task-source-toggle');
            if (lbl) lbl.textContent = '查看原文';
          });
          if (alreadyOpen) {
            drawerEl.hidden = true;
            drawerEl.dataset.activeCiteIdx = '';
            drawerEl.innerHTML = '';
          } else {
            drawerEl.innerHTML = renderTaskSourceDocHtml(chatBtn.dataset.docKey || '', chatBtn.dataset.paraIdx);
            drawerEl.dataset.activeCiteIdx = citeIdx;
            drawerEl.hidden = false;
            chatBtn.setAttribute('aria-expanded', 'true');
            var openLbl = chatBtn.querySelector('.sb-task-source-toggle');
            if (openLbl) openLbl.textContent = '收起原文';
          }
        } else if (cAction === 'quick-followup') {
          var fPrompt = chatBtn.dataset.prompt || '';
          if (fPrompt) handleChatMessage(fPrompt, []);
        }
        return;
      }

      // 1B. 3-Step JTBD Survey Actions (post-survey handoff to D.guide)
      var guideBtn = event.target.closest('[data-sb-guide-action]');
      if (guideBtn) {
        event.preventDefault();
        var gAct = guideBtn.dataset.sbGuideAction;
        if (gAct === 'survey-step') {
          appleGuideState.surveyStep = Math.max(0, Math.min(2, Number(guideBtn.dataset.step || 0)));
          refreshAppleOnboardingDom();
        } else if (gAct === 'pick-role') {
          appleGuideState.roleId = guideBtn.dataset.id || 'hr';
          var matchedRole = JTBD_SURVEY_ROLES.filter(function (r) { return r.id === appleGuideState.roleId; })[0];
          if (matchedRole && matchedRole.defaultJtbd) appleGuideState.jtbdId = matchedRole.defaultJtbd;
          appleGuideState.surveyStep = 1;
          refreshAppleOnboardingDom();
        } else if (gAct === 'pick-context') {
          appleGuideState.contextId = guideBtn.dataset.id || 'scale-200';
          appleGuideState.surveyStep = 2;
          refreshAppleOnboardingDom();
        } else if (gAct === 'pick-jtbd') {
          appleGuideState.jtbdId = guideBtn.dataset.id || 'summon-mentor';
          refreshAppleOnboardingDom();
        } else if (gAct === 'survey-next') {
          appleGuideState.surveyStep = Math.min(2, appleGuideState.surveyStep + 1);
          refreshAppleOnboardingDom();
        } else if (gAct === 'survey-prev') {
          appleGuideState.surveyStep = Math.max(0, appleGuideState.surveyStep - 1);
          refreshAppleOnboardingDom();
        } else if (gAct === 'finish-survey') {
          completeJtbdSurveyAndPersonalize(true);
        } else if (gAct === 'finish-survey-only') {
          completeJtbdSurveyAndPersonalize(false);
        } else if (gAct === 'close-guide') {
          closeAppleOnboarding(true);
        }
        return;
      }

      // 2. Entry Page Actions
      var btn = event.target.closest('[data-sb-action]');
      if (!btn) return;
      var action = btn.dataset.sbAction;
      event.preventDefault();

      if (action === 'open-apple-tour') {
        openAppleOnboarding('tour', 0);
      } else if (action === 'open-jtbd-survey') {
        openAppleOnboarding('settings', 0);
      } else if (action === 'quick-summon') {
        closePopover(false);
        var qKind = btn.dataset.kind;
        var qId = btn.dataset.id;
        if (qKind === 'tab') selectCapabilityTab(qId, true);
        else if (qKind === 'spec') summonSpecialistColleague(qId);
      } else if (action === 'summon-colleague-menu') {
        var roleSpecs = getVisibleSpecialists();
        var visibleIds = {};
        roleSpecs.forEach(function (item) { visibleIds[item.id] = true; });
        var builtinExtras = getAllSummonableAgents().filter(function (a) { return a.isBuiltin && !visibleIds[a.id]; }).slice(0, 6);
        openPopover(
          btn,
          '<div class="menu-heading">核心构建与整理智能体</div>' +
          CAPABILITY_TABS.map(function (tab) {
            var isAct = state.activeTab === tab.id;
            return (
              '<button type="button" role="menuitem" class="menu-item" data-sb-action="quick-summon" data-kind="tab" data-id="' + E(tab.id) + '">' +
                I('sparkle', 15) +
                '<span><strong>' + E(tab.atHandle) + '</strong> · ' + E(tab.title.split(' · ')[0]) + '</span>' +
                '<span class="shortcut">' + (isAct ? '已召唤 ✓' : '点击召唤') + '</span>' +
              '</button>'
            );
          }).join('') +
          '<div class="menu-separator"></div>' +
          '<div class="menu-heading">我的智能体</div>' +
          roleSpecs.map(function (sc) {
            var isAct = state.specialistId === sc.id;
            return (
              '<button type="button" role="menuitem" class="menu-item" data-sb-action="quick-summon" data-kind="spec" data-id="' + E(sc.id) + '">' +
                I('agent-preset-outline', 15) +
                '<span><strong>' + E(sc.atHandle) + '</strong> · ' + E(sc.role) + '</span>' +
                '<span class="shortcut">' + (isAct ? '已召唤 ✓' : '点击召唤') + '</span>' +
              '</button>'
            );
          }).join('') +
          (builtinExtras.length
            ? '<div class="menu-separator"></div><div class="menu-heading">官方智能体</div>' +
              builtinExtras.map(function (sc) {
                var isAct = state.specialistId === sc.id;
                return (
                  '<button type="button" role="menuitem" class="menu-item" data-sb-action="quick-summon" data-kind="spec" data-id="' + E(sc.id) + '">' +
                    I('globe-outline', 15) +
                    '<span><strong>' + E(sc.atHandle) + '</strong> · ' + E(sc.role) + '</span>' +
                    '<span class="shortcut">' + (isAct ? '已召唤 ✓' : '点击召唤') + '</span>' +
                  '</button>'
                );
              }).join('')
            : '')
        );
      } else if (action === 'greet-bear') {
        triggerBearWave(1450);
        if (stageController) stageController.pulseRipple();
        var line = GREETING_LINES[state.greetingIndex % GREETING_LINES.length];
        state.greetingIndex++;
        showBearBubble(line, 2600);
      } else if (action === 'select-tab') {
        selectCapabilityTab(btn.dataset.tabId || '');
      } else if (action === 'clear-tab') {
        state.activeTab = '';
        state.specialistId = '';
        state.editingDraftId = '';
        state.editingAgentId = '';
        document.querySelectorAll('.sb-cap-tab').forEach(function (b) {
          b.setAttribute('aria-selected', 'false');
        });
        var inpClear = document.getElementById('composer-input');
        if (inpClear) {
          inpClear.placeholder = DEFAULT_PLACEHOLDER;
          if (isKnownStarterPrompt(inpClear.value.trim())) {
            inpClear.value = '';
            state.lastStarterFilled = '';
          }
        }
        if (stageController) stageController.refresh();
        syncContextBar();
        syncSendButton();
      } else if (action === 'clear-edit-target') {
        state.editingDraftId = '';
        state.editingAgentId = '';
        syncContextBar();
      } else if (action === 'fill-starter') {
        applyStarterChip(btn.dataset.tabId || '', btn.dataset.starterId || '');
      } else if (action === 'fill-spec-starter') {
        applySpecialistStarterChip(btn.dataset.specId || '', btn.dataset.starterId || '');
      } else if (action === 'focus-slot') {
        var inp = document.getElementById('composer-input');
        if (inp) {
          var s = findUnfilledSlot(inp.value);
          inp.focus();
          if (s) inp.setSelectionRange(s.index, s.index + s.length);
        }
      } else if (action === 'send-entry') {
        submitEntry();
      } else if (action === 'submit-assumed') {
        submitEntry();
      } else if (action === 'add-material') {
        openPopover(btn, renderAddMaterialMenuHtml(), 'add-material');
      } else if (action === 'upload-local') {
        closePopover(false);
        var picker = document.getElementById('sb-file-input');
        if (picker) picker.click();
      } else if (action === 'pick-sample-file') {
        addAttachment(btn.dataset.file);
        closePopover(true);
        D.toast('已附上资料：' + btn.dataset.file);
      } else if (action === 'remove-file') {
        state.attachments.splice(Number(btn.dataset.index), 1);
        syncContextBar();
      } else if (action === 'cite-knowledge') {
        openPopover(btn, renderCiteKnowledgeMenuHtml(), 'cite-knowledge');
      } else if (action === 'toggle-ref') {
        toggleReference(btn.dataset.refId);
        closePopover(true);
      } else if (action === 'remove-ref') {
        state.references.splice(Number(btn.dataset.index), 1);
        syncContextBar();
      }
    });

    document.addEventListener('focusin', function (event) {
      if (event.target && event.target.id === 'composer-input' && document.getElementById('sb-entry-page')) {
        state.focused = true;
        document.getElementById('sb-entry-page').classList.add('is-ComposerFocused');
        if (stageController) stageController.refresh();
      }
    });

    document.addEventListener('focusout', function (event) {
      if (event.target && event.target.id === 'composer-input' && document.getElementById('sb-entry-page')) {
        state.focused = false;
        document.getElementById('sb-entry-page').classList.remove('is-ComposerFocused');
        if (stageController) stageController.refresh();
      }
    });

    document.addEventListener('input', function (event) {
      if (event.target && event.target.id === 'composer-input' && document.getElementById('sb-composer')) {
        if (state.slotGuardText && !findUnfilledSlot(event.target.value)) {
          state.slotGuardText = '';
          syncSlotGuard();
        }
        syncSendButton();
        var len = event.target.value.length;
        state.typingCaretX = Math.max(-0.85, Math.min(0.85, ((len % 38) / 38) * 1.7 - 0.85));
        D.save('dsh-replica-draft', event.target.value);
        if (event.target.value.slice(-1) === '@') {
          var summonBtn = document.querySelector('[data-sb-action="summon-colleague-menu"]');
          if (summonBtn && !activePopover) summonBtn.click();
        }
      }
    });

    document.addEventListener('change', function (event) {
      if (event.target && event.target.id === 'sb-file-input') {
        Array.from(event.target.files || []).forEach(function (file) { addAttachment(file.name); });
        event.target.value = '';
        D.toast('已添加资料引用');
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.target && event.target.hasAttribute && event.target.hasAttribute('data-sb-custom-input')) {
        var inpGroup = event.target.getAttribute('data-sb-custom-input');
        var liveSession = getActiveSession();
        if (event.key === 'Enter' && !event.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          if (liveSession && inpGroup) {
            var valText = event.target.value || '';
            if (!String(valText).trim()) {
              D.toast('请先输入自定义内容');
              return;
            }
            var res = commitCustomGroupValue(liveSession, inpGroup, valText);
            if (res !== 'delegated') {
              saveSession(liveSession);
              refreshChatDom(false);
              D.toast('已添加自定义选项：' + String(valText).trim());
            }
          }
          return;
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          if (liveSession && inpGroup) {
            setCustomGroupOpen(liveSession, inpGroup, false);
            saveSession(liveSession);
            refreshChatDom(false);
          }
          return;
        }
      }
      if (event.key === 'Escape' && activePopover) {
        closePopover(true);
      }
      if (event.target && event.target.id === 'composer-input' && document.getElementById('sb-composer')) {
        if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
          event.preventDefault();
          submitEntry(false);
        }
      }
    });

    document.addEventListener('submit', function (event) {
      if (event.target && event.target.hasAttribute('data-sb-composer')) {
        event.preventDefault();
        submitEntry(false);
        return;
      }
      if (event.target && event.target.hasAttribute('data-sb-task-form')) {
        event.preventDefault();
        var liveTaskSession = getActiveSession();
        if (liveTaskSession && liveTaskSession.kind === 'workbench-task') {
          confirmWorkbenchTask(liveTaskSession, event.target.closest('[data-sb-task-gate]'), event.target);
        }
      }
    });

    function syncActiveTaskSessionAcrossTabs() {
      if (isCommittingWorkbenchTask) return;
      if (document.body.dataset.page !== 'chat') return;
      var liveSession = getActiveSession();
      if (!liveSession || liveSession.kind !== 'workbench-task') return;
      var changed = syncWorkbenchTaskSessionState(liveSession);
      var gateNode = document.querySelector('[data-sb-task-gate="' + CSS.escape(liveSession.taskId) + '"]');
      var domConfirmed = Boolean(gateNode && gateNode.classList.contains('is-confirmed'));
      var stateConfirmed = Boolean(liveSession.taskReview && liveSession.taskReview.confirmed);
      if (changed || (gateNode && domConfirmed !== stateConfirmed)) {
        if (stateConfirmed) {
          var lastTurn = liveSession.turns && liveSession.turns[liveSession.turns.length - 1];
          if (!lastTurn || lastTurn.kind !== 'task-confirm-done') {
            liveSession.turns.push({
              role: 'assistant',
              kind: 'task-confirm-done',
              actorLabel: liveSession.actorLabel || 'Super Bear',
              html: '<p>该待确认事项已完成确认并继续执行，当前会话确认框与工作台状态已自动同步。</p>'
            });
          }
        }
        saveSession(liveSession);
        refreshChatDom(false);
        if (typeof D.refreshPendingConfirmationCount === 'function') D.refreshPendingConfirmationCount();
        if (typeof D.refreshSidebarRecents === 'function') D.refreshSidebarRecents();
      }
    }
    window.addEventListener('workbench-data-change', syncActiveTaskSessionAcrossTabs);
    window.addEventListener('storage', syncActiveTaskSessionAcrossTabs);

    function syncMemoryMenuAcrossTabs(ev) {
      if (ev && ev.key && ev.key.indexOf(GLOBAL_MEMORY_KEY) < 0) return;
      state.references = filterAuthorizedReferences(state.references);
      syncContextBar();
      if (activePopover && activePopover.isConnected) {
        var mk = activePopover.dataset.sbMenuKind;
        if (mk === 'add-material') {
          activePopover.innerHTML = renderAddMaterialMenuHtml();
        } else if (mk === 'cite-knowledge') {
          activePopover.innerHTML = renderCiteKnowledgeMenuHtml();
        }
      }
    }
    window.addEventListener('storage', syncMemoryMenuAcrossTabs);
    window.addEventListener('memory-data-change', syncMemoryMenuAcrossTabs);

    document.addEventListener('dragover', function (event) {
      var box = event.target && event.target.closest && event.target.closest('#sb-composer');
      if (!box) return;
      event.preventDefault();
      box.classList.add('is-dragover');
    });

    document.addEventListener('dragleave', function (event) {
      var box = event.target && event.target.closest && event.target.closest('#sb-composer');
      if (box && !box.contains(event.relatedTarget)) box.classList.remove('is-dragover');
    });

    document.addEventListener('drop', function (event) {
      var box = event.target && event.target.closest && event.target.closest('#sb-composer');
      if (!box) return;
      event.preventDefault();
      box.classList.remove('is-dragover');
      var files = event.dataTransfer && event.dataTransfer.files;
      if (files && files.length) {
        Array.from(files).forEach(function (f) { addAttachment(f.name); });
        D.toast('已拖入 ' + files.length + ' 份资料');
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (stageController) stageController.refresh();
    });

    var themeObserver = new MutationObserver(function () {
      if (stageController) stageController.refresh();
    });
    themeObserver.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] });
  }

  window.DSH_SUPER_BEAR_ENTRY = {
    render: renderEntry,
    bind: bindEntry,
    isSessionActive: isSessionActive,
    getSessionTitle: getSessionTitle,
    renderChatShell: renderChatShell,
    mountChatSession: mountChatSession,
    promoteChatToSession: promoteChatToSession,
    handleChatMessage: handleChatMessage,
    switchChatView: switchChatView,
    renderRightPanelTab: renderRightPanelTab,
    readTransferredContext: readTransferredContext,
    formatChatReply: formatChatReply
  };
}());
