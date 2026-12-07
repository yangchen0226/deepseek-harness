(function () {
  'use strict';
  var D = window.DSH;
  if (!D) return;

  var KEY_GW = 'dsh-replica.v4.modelGateway';
  var KEY_BOTS = 'dsh-replica.v4.bots';
  var KEY_MEM = 'dsh-replica.v4.hybridMemory';
  var KEY_TICKET_CLAIM_PREFIX = 'dsh-replica.v4.ticket-claim.';
  var seqCounter = 0;

  function uniqueId(prefix) {
    seqCounter += 1;
    var rand = '';
    try {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        rand = crypto.randomUUID().replace(/-/g, '').slice(0, 10);
      }
    } catch (ignoreCrypto) {}
    if (!rand) {
      rand = Math.random().toString(36).slice(2, 10);
    }
    return prefix + '-' + Date.now().toString(36) + '-' + seqCounter + '-' + rand;
  }

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function nowTime() {
    var d = new Date();
    var hh = String(d.getHours()).padStart(2, '0');
    var mm = String(d.getMinutes()).padStart(2, '0');
    return hh + ':' + mm;
  }
  function localDateKey(d) {
    var dt = d instanceof Date ? d : new Date();
    var y = dt.getFullYear();
    var m = String(dt.getMonth() + 1).padStart(2, '0');
    var day = String(dt.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }
  function daysBetweenKeys(oldKey, newKey) {
    if (!oldKey || !newKey || oldKey === newKey) return 0;
    var a = oldKey.split('-').map(Number);
    var b = newKey.split('-').map(Number);
    if (a.length !== 3 || b.length !== 3) return 1;
    var tA = Date.UTC(a[0], a[1] - 1, a[2]);
    var tB = Date.UTC(b[0], b[1] - 1, b[2]);
    return Math.floor((tB - tA) / 86400000);
  }
  function offsetDateKey(baseKey, deltaDays) {
    var parts = String(baseKey || localDateKey()).split('-').map(Number);
    if (parts.length !== 3) return localDateKey();
    var dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + (deltaDays || 0)));
    return dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0') + '-' + String(dt.getUTCDate()).padStart(2, '0');
  }
  function emptyUsageBucket() {
    return {
      requests: 0,
      inputTokens: 0,
      outputTokens: 0,
      cachedTokens: 0,
      costCny: 0,
      byModel: [],
      byAgent: []
    };
  }
  function escapeCsvCell(val, isText) {
    var s = val == null ? '' : String(val);
    if (isText && /^[=+\-@\t\r]/.test(s)) {
      s = "'" + s;
    }
    if (/[",\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }
  function quotePosixShell(val) {
    return "'" + String(val == null ? '' : val).replace(/'/g, "'\\''") + "'";
  }
  function shortHash(str) {
    var h = 2166136261;
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'h' + (h >>> 0).toString(16).padStart(8, '0');
  }
  function emitChange(includeWorkbench) {
    window.dispatchEvent(new Event('v4-runtime-change'));
    if (includeWorkbench) window.dispatchEvent(new Event('workbench-data-change'));
  }

  /* 跨标签页原子工单 CAS 存储（Web Locks + IndexedDB 强一致事务 + localStorage 同步） */
  var CAS_DB_NAME = 'ml-v4-ticket-cas-db';
  var CAS_STORE = 'claims';
  var casChannel = null;
  try {
    if (typeof BroadcastChannel === 'function') {
      casChannel = new BroadcastChannel('ml-v4:ticket-cas');
      casChannel.onmessage = function () {
        emitChange(true);
      };
    }
  } catch (ignoreBc) {}

  function openCasDb() {
    return new Promise(function (resolve) {
      if (typeof indexedDB === 'undefined') { resolve(null); return; }
      try {
        var req = indexedDB.open(CAS_DB_NAME, 1);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains(CAS_STORE)) {
            db.createObjectStore(CAS_STORE, { keyPath: 'ticketId' });
          }
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
      } catch (e) {
        resolve(null);
      }
    });
  }

  function idbGetClaim(db, ticketId) {
    return new Promise(function (resolve) {
      if (!db) { resolve(null); return; }
      try {
        var tx = db.transaction(CAS_STORE, 'readonly');
        var req = tx.objectStore(CAS_STORE).get(ticketId);
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function () { resolve(null); };
      } catch (e) {
        resolve(null);
      }
    });
  }

  function idbAddClaim(db, record) {
    return new Promise(function (resolve) {
      if (!db) { resolve({ inserted: true, existing: null }); return; }
      try {
        var tx = db.transaction(CAS_STORE, 'readwrite');
        var store = tx.objectStore(CAS_STORE);
        var addReq = store.add(record);
        var inserted = false;
        addReq.onsuccess = function () { inserted = true; };
        addReq.onerror = function (ev) {
          ev.preventDefault();
          inserted = false;
        };
        tx.oncomplete = function () {
          if (inserted) {
            resolve({ inserted: true, existing: null });
          } else {
            idbGetClaim(db, record.ticketId).then(function (existing) {
              resolve({ inserted: false, existing: existing });
            });
          }
        };
        tx.onabort = function () {
          idbGetClaim(db, record.ticketId).then(function (existing) {
            resolve({ inserted: false, existing: existing });
          });
        };
      } catch (e) {
        resolve({ inserted: true, existing: null });
      }
    });
  }

  function idbDeleteClaim(db, ticketId) {
    return new Promise(function (resolve) {
      if (!db) { resolve(); return; }
      try {
        var tx = db.transaction(CAS_STORE, 'readwrite');
        tx.objectStore(CAS_STORE).delete(ticketId);
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { resolve(); };
      } catch (e) {
        resolve();
      }
    });
  }

  function withCrossTabLock(lockName, fn) {
    if (typeof navigator !== 'undefined' && navigator.locks && typeof navigator.locks.request === 'function') {
      return navigator.locks.request(lockName, fn);
    }
    return Promise.resolve().then(fn);
  }

  function readLocalTicketClaim(ticketId) {
    try {
      var raw = D.read(KEY_TICKET_CLAIM_PREFIX + ticketId, '');
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveLocalTicketClaim(ticketId, claim) {
    try {
      D.save(KEY_TICKET_CLAIM_PREFIX + ticketId, JSON.stringify(claim));
    } catch (ignoreSave) {}
  }

  /* =========================================================================
   * 1. 本地模型网关（供应商列表 / Agent 接入 / 用量统计 + 独立一级本地记忆配置）
   *    独立键 modelGateway，与 v3-connectors.js::localGateway 保持解耦
   * ========================================================================= */
  var DEFAULT_PROVIDER_ADVANCED = {
    strategy: 'quota_first',
    stays: 'auto',
    concurrency: 8,
    rpm: 60,
    priceRate: 1,
    proxyUrl: '',
    extraHeaders: ''
  };

  var PROVIDER_PRESETS = {
    /* 订阅账号（免 Key 登录） */
    'sub-claude': {
      category: 'subscription',
      billingType: 'plan',
      name: 'Claude 订阅',
      protocol: 'Anthropic',
      baseURL: 'https://api.anthropic.com',
      models: ['claude-sonnet-5', 'claude-opus-4-6'],
      noKeyRequired: true,
      note: 'OAuth 浏览器登录 · 复用现有订阅额度'
    },
    'sub-codex': {
      category: 'subscription',
      billingType: 'plan',
      name: 'Codex / ChatGPT',
      protocol: 'OpenAI Responses',
      baseURL: 'https://api.openai.com/v1',
      models: ['gpt-5.4', 'gpt-5.4-mini'],
      noKeyRequired: true,
      note: 'OAuth 账号登录 · 支持按窗口配额调度'
    },
    'sub-copilot': {
      category: 'subscription',
      billingType: 'plan',
      name: 'GitHub Copilot',
      protocol: 'OpenAI 兼容',
      baseURL: 'https://api.githubcopilot.com',
      models: ['claude-sonnet-5', 'gpt-5.4'],
      noKeyRequired: true,
      note: 'Device Code 授权登录'
    },
    'sub-gemini': {
      category: 'subscription',
      billingType: 'plan',
      name: 'Gemini 订阅',
      protocol: 'Gemini 原生',
      baseURL: 'https://generativelanguage.googleapis.com/v1beta',
      models: ['gemini-3-pro', 'gemini-2.5-flash'],
      noKeyRequired: true,
      note: 'Google 账号登录'
    },
    /* 官方厂商 API */
    deepseek: {
      category: 'vendor',
      billingType: 'payg',
      name: 'DeepSeek 官方',
      protocol: 'OpenAI 兼容',
      baseURL: 'https://api.deepseek.com/v1',
      models: ['deepseek-v4-pro', 'deepseek-chat', 'deepseek-reasoner']
    },
    openai: {
      category: 'vendor',
      billingType: 'payg',
      name: 'OpenAI',
      protocol: 'OpenAI Responses',
      baseURL: 'https://api.openai.com/v1',
      models: ['gpt-5.4', 'gpt-5.4-mini']
    },
    anthropic: {
      category: 'vendor',
      billingType: 'payg',
      name: 'Anthropic',
      protocol: 'Anthropic',
      baseURL: 'https://api.anthropic.com',
      models: ['claude-sonnet-5', 'claude-opus-4-6']
    },
    gemini: {
      category: 'vendor',
      billingType: 'payg',
      name: 'Google Gemini',
      protocol: 'Gemini 原生',
      baseURL: 'https://generativelanguage.googleapis.com/v1beta',
      models: ['gemini-3-pro', 'gemini-2.5-flash']
    },
    bailian: {
      category: 'vendor',
      billingType: 'payg',
      name: '阿里云百炼',
      protocol: 'OpenAI 兼容',
      baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      regions: {
        cn: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
        global: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1'
      },
      models: ['qwen3-max', 'qwen3-coder']
    },
    volcengine: {
      category: 'vendor',
      billingType: 'payg',
      name: '火山方舟',
      protocol: 'OpenAI 兼容',
      baseURL: 'https://ark.cn-beijing.volces.com/api/v3',
      models: ['doubao-1.5-pro', 'deepseek-v4-ark']
    },
    zhipu: {
      category: 'vendor',
      billingType: 'payg',
      name: '智谱 GLM',
      protocol: 'OpenAI 兼容',
      baseURL: 'https://open.bigmodel.cn/api/paas/v4',
      regions: {
        cn: 'https://open.bigmodel.cn/api/paas/v4',
        global: 'https://api.z.ai/api/paas/v4'
      },
      models: ['glm-4.6', 'glm-4.5-air']
    },
    minimax: {
      category: 'vendor',
      billingType: 'payg',
      name: 'MiniMax',
      protocol: 'OpenAI 兼容',
      baseURL: 'https://api.minimax.chat/v1',
      regions: {
        cn: 'https://api.minimax.chat/v1',
        global: 'https://api.minimaxi.chat/v1'
      },
      models: ['MiniMax-M2', 'MiniMax-Text-01']
    },
    /* 聚合中转站 */
    openrouter: {
      category: 'relay',
      billingType: 'payg',
      name: 'OpenRouter',
      protocol: 'OpenAI 兼容',
      baseURL: 'https://openrouter.ai/api/v1',
      models: ['anthropic/claude-sonnet-5', 'deepseek/deepseek-v4-pro', 'google/gemini-3-pro']
    },
    siliconflow: {
      category: 'relay',
      billingType: 'payg',
      name: '硅基流动',
      protocol: 'OpenAI 兼容',
      baseURL: 'https://api.siliconflow.cn/v1',
      models: ['deepseek-ai/DeepSeek-V4', 'Qwen/Qwen3-Coder']
    },
    aihubmix: {
      category: 'relay',
      billingType: 'payg',
      name: 'AiHubMix',
      protocol: 'OpenAI 兼容',
      baseURL: 'https://aihubmix.com/v1',
      models: ['claude-sonnet-5', 'gpt-5.4', 'deepseek-v4-pro']
    },
    oneapi: {
      category: 'relay',
      billingType: 'payg',
      name: 'OneAPI / NewAPI',
      protocol: 'OpenAI 兼容',
      baseURL: 'https://relay.example.com/v1',
      models: ['deepseek-v4-pro', 'claude-sonnet-5']
    },
    /* 本机服务与自定义 */
    ollama: {
      category: 'local',
      kind: 'local',
      billingType: 'local',
      name: 'Ollama（本机免 Key）',
      protocol: 'OpenAI 兼容',
      baseURL: 'http://localhost:11434/v1',
      models: ['qwen3-coder', 'deepseek-r1-local'],
      noKeyRequired: true
    },
    lmstudio: {
      category: 'local',
      kind: 'local',
      billingType: 'local',
      name: 'LM Studio（本机）',
      protocol: 'OpenAI 兼容',
      baseURL: 'http://localhost:1234/v1',
      models: ['qwen3-32b-local', 'llama-4-scout'],
      noKeyRequired: true
    },
    custom: {
      category: 'local',
      kind: 'custom',
      billingType: 'payg',
      name: '自定义兼容服务',
      protocol: 'OpenAI 兼容',
      baseURL: 'https://api.example.com/v1',
      models: ['custom-model'],
      noKeyRequired: false
    }
  };

  var AGENT_TEMPLATES = [
    {
      id: 'claude-code',
      name: 'Claude Code',
      category: '终端编程',
      protocol: 'Anthropic',
      configPath: '~/.claude/settings.json',
      defaultModel: 'speedbear-hub/claude-sonnet-5',
      supportsRoles: true,
      desc: 'Anthropic 官方命令行编码 Agent，写入环境变量与模型映射即可生效'
    },
    {
      id: 'codex',
      name: 'Codex CLI',
      category: '终端编程',
      protocol: 'OpenAI Responses',
      configPath: '~/.codex/config.toml',
      defaultModel: 'speedbear-hub/gpt-5.4',
      supportsRoles: true,
      desc: 'OpenAI Codex 终端 Agent，支持 Responses 协议与推理强度配置'
    },
    {
      id: 'cursor',
      name: 'Cursor',
      category: 'AI IDE',
      protocol: 'OpenAI 兼容',
      configPath: 'Cursor Settings → Models',
      defaultModel: 'speedbear-hub/claude-sonnet-5',
      supportsRoles: false,
      desc: '在 Cursor 自定义 OpenAI Base URL 中填入本地网关地址'
    },
    {
      id: 'opencode',
      name: 'OpenCode',
      category: '终端编程',
      protocol: 'OpenAI / Anthropic',
      configPath: '~/.config/opencode/opencode.json',
      defaultModel: 'speedbear-hub/deepseek-v4-pro',
      supportsRoles: true,
      desc: '开源多模型终端编码 Agent，支持自动同步模型清单'
    },
    {
      id: 'gemini-cli',
      name: 'Gemini CLI',
      category: '终端编程',
      protocol: 'Gemini 原生',
      configPath: '~/.gemini/settings.json',
      defaultModel: 'speedbear-hub/gemini-3-pro',
      supportsRoles: false,
      desc: 'Google Gemini 命令行 Agent，通过原生协议经本地网关转发'
    },
    {
      id: 'cline',
      name: 'Cline',
      category: 'IDE 扩展',
      protocol: 'OpenAI 兼容',
      configPath: 'VS Code · Cline 扩展设置',
      defaultModel: 'speedbear-hub/deepseek-v4-pro',
      supportsRoles: false,
      desc: 'VS Code 自主编码插件，选择 OpenAI Compatible 模式接入'
    },
    {
      id: 'roo-code',
      name: 'Roo Code',
      category: 'IDE 扩展',
      protocol: 'OpenAI 兼容',
      configPath: 'VS Code · Roo Code 扩展设置',
      defaultModel: 'speedbear-hub/claude-sonnet-5',
      supportsRoles: true,
      desc: '多模式自主研发 VS Code 插件，通过 OpenAI Compatible 端点统一接入'
    },
    {
      id: 'aider',
      name: 'Aider',
      category: '终端编程',
      protocol: 'OpenAI 兼容',
      configPath: '~/.aider.conf.yml',
      defaultModel: 'speedbear-hub/deepseek-v4-pro',
      supportsRoles: true,
      desc: 'Git 协同终端编程助手，写入 YAML 配置后开箱即用'
    },
    {
      id: 'cherry-studio',
      name: 'Cherry Studio',
      category: '桌面客户端',
      protocol: 'OpenAI 兼容',
      configPath: '模型服务商导入',
      defaultModel: 'speedbear-hub/kimi-k3',
      supportsRoles: false,
      desc: '多模型桌面对话客户端，将本地网关地址填为统一服务商'
    },
    {
      id: 'custom',
      name: '自定义 Agent',
      category: '自定义',
      protocol: 'OpenAI 兼容',
      configPath: 'API 接入配置',
      defaultModel: 'speedbear-hub/deepseek-v4-pro',
      supportsRoles: false,
      desc: '适用于自研脚本、内部工具或任何兼容 OpenAI / Anthropic 协议的 Agent'
    }
  ];

  var DEFAULT_GATEWAY = {
    schemaVersion: 3,
    enabled: true,
    mode: 'managed',
    state: 'running',
    port: 3425,
    origin: 'http://localhost:3425',
    probeEndpoint: 'GET /',
    version: '1.0.0',
    noAccountDiscovery: true,
    noAccounts: true,
    keyRef: 'SPEEDBEAR_GATEWAY_KEY',
    routingGroup: 'smart',
    fallbackDirect: true,
    hookIngestEnabled: true,
    hideAccounts: false,
    discoveredImportsDismissed: false,
    favoriteModels: ['speedbear-hub/deepseek-v4-pro', 'speedbear-hub/claude-sonnet-5'],
    lastProbeAt: '16:20 · GET / HTTP 200 (14ms)',
    lastProbeMs: 14,
    lastError: '',
    defaultProviderId: 'speedbear-hub',
    providers: [
      {
        id: 'speedbear-hub',
        name: 'SpeedBear 模型广场',
        kind: 'hub',
        billingType: 'hub',
        builtin: true,
        isDefault: true,
        enabled: true,
        sourceLabel: '默认内置 · 官方聚合广场',
        protocol: 'OpenAI / Anthropic / Gemini',
        baseURL: 'https://hub.speedbear.ai/v1',
        models: ['deepseek-v4-pro', 'claude-sonnet-5', 'gpt-5.4', 'gemini-3-pro', 'kimi-k3', 'qwen3-max'],
        defaultModel: 'deepseek-v4-pro',
        modelHealth: {
          'deepseek-v4-pro': 'ok',
          'claude-sonnet-5': 'ok',
          'gpt-5.4': 'ok',
          'gemini-3-pro': 'ok',
          'kimi-k3': 'ok',
          'qwen3-max': 'ok'
        },
        keys: [
          {
            id: 'hub-acct',
            label: 'SpeedBear 主账号',
            masked: 'SpeedBear 账号自动授权',
            protocol: 'any',
            status: 'ok',
            restNote: '',
            pausedUntil: '',
            weight: 1,
            enabled: true
          }
        ],
        advanced: clone(DEFAULT_PROVIDER_ADVANCED),
        status: 'connected',
        latencyMs: 185,
        apiKeyMasked: 'SpeedBear 账号自动授权',
        note: '统一额度结算，开箱即用'
      }
    ],
    agents: [
      {
        id: 'ag-claude-code',
        templateId: 'claude-code',
        name: 'Claude Code',
        category: '终端编程',
        protocol: 'Anthropic',
        configPath: '~/.claude/settings.json',
        modelRef: 'speedbear-hub/claude-sonnet-5',
        fastModelRef: 'speedbear-hub/deepseek-v4-pro',
        subagentModelRef: 'speedbear-hub/deepseek-v4-pro',
        effort: 'high',
        modelExposure: 'all',
        viaGateway: true,
        configured: true,
        connected: true,
        detected: true,
        installedVersion: '2.1.4',
        drift: false,
        driftReason: '',
        hidden: false,
        enabled: true,
        applied: true,
        memoryShared: true,
        updatedAt: '今天 16:10',
        backupConfig: {
          savedAt: '今天 16:10',
          modelRef: 'speedbear-hub/claude-sonnet-5',
          fastModelRef: 'speedbear-hub/deepseek-v4-pro',
          subagentModelRef: 'speedbear-hub/deepseek-v4-pro',
          effort: 'high',
          modelExposure: 'all',
          memoryShared: true,
          viaGateway: true
        }
      },
      {
        id: 'ag-codex',
        templateId: 'codex',
        name: 'Codex CLI',
        category: '终端编程',
        protocol: 'OpenAI Responses',
        configPath: '~/.codex/config.toml',
        modelRef: 'speedbear-hub/gpt-5.4',
        fastModelRef: 'speedbear-hub/deepseek-v4-pro',
        subagentModelRef: 'speedbear-hub/gpt-5.4',
        effort: 'high',
        modelExposure: 'all',
        viaGateway: true,
        configured: true,
        connected: true,
        detected: true,
        installedVersion: '0.44.0',
        drift: false,
        driftReason: '',
        hidden: false,
        enabled: true,
        applied: true,
        memoryShared: true,
        updatedAt: '今天 15:42',
        backupConfig: {
          savedAt: '今天 15:42',
          modelRef: 'speedbear-hub/gpt-5.4',
          fastModelRef: 'speedbear-hub/deepseek-v4-pro',
          subagentModelRef: 'speedbear-hub/gpt-5.4',
          effort: 'high',
          modelExposure: 'all',
          memoryShared: true,
          viaGateway: true
        }
      },
      {
        id: 'ag-cursor',
        templateId: 'cursor',
        name: 'Cursor',
        category: 'AI IDE',
        protocol: 'OpenAI 兼容',
        configPath: 'Cursor Settings → Models',
        modelRef: 'speedbear-hub/deepseek-v4-pro',
        fastModelRef: '',
        subagentModelRef: '',
        effort: 'medium',
        modelExposure: 'default_provider',
        viaGateway: true,
        configured: true,
        connected: true,
        detected: true,
        installedVersion: '1.3.2',
        drift: true,
        driftReason: '检测到 Cursor 客户端更新覆盖了自定义 Base URL，当前未走本地网关',
        hidden: false,
        enabled: true,
        applied: false,
        memoryShared: false,
        updatedAt: '检测到配置漂移',
        backupConfig: {
          savedAt: '今天 14:05',
          modelRef: 'speedbear-hub/deepseek-v4-pro',
          fastModelRef: '',
          subagentModelRef: '',
          effort: 'medium',
          modelExposure: 'default_provider',
          memoryShared: false,
          viaGateway: true
        }
      },
      {
        id: 'ag-opencode',
        templateId: 'opencode',
        name: 'OpenCode',
        category: '终端编程',
        protocol: 'OpenAI / Anthropic',
        configPath: '~/.config/opencode/opencode.json',
        modelRef: 'speedbear-hub/deepseek-v4-pro',
        fastModelRef: '',
        subagentModelRef: '',
        effort: 'medium',
        modelExposure: 'all',
        viaGateway: true,
        configured: false,
        connected: false,
        detected: true,
        installedVersion: '0.15.2',
        drift: false,
        driftReason: '',
        hidden: false,
        enabled: true,
        applied: false,
        memoryShared: true,
        updatedAt: '未配置'
      },
      {
        id: 'ag-gemini-cli',
        templateId: 'gemini-cli',
        name: 'Gemini CLI',
        category: '终端编程',
        protocol: 'Gemini 原生',
        configPath: '~/.gemini/settings.json',
        modelRef: 'speedbear-hub/gemini-3-pro',
        fastModelRef: '',
        subagentModelRef: '',
        effort: 'medium',
        modelExposure: 'all',
        viaGateway: true,
        configured: false,
        connected: false,
        detected: true,
        installedVersion: '0.9.1',
        drift: false,
        driftReason: '',
        hidden: false,
        enabled: true,
        applied: false,
        memoryShared: true,
        updatedAt: '未配置'
      },
      {
        id: 'ag-cline',
        templateId: 'cline',
        name: 'Cline',
        category: 'IDE 扩展',
        protocol: 'OpenAI 兼容',
        configPath: 'VS Code · Cline 扩展设置',
        modelRef: 'speedbear-hub/deepseek-v4-pro',
        fastModelRef: '',
        subagentModelRef: '',
        effort: 'medium',
        modelExposure: 'all',
        viaGateway: true,
        configured: false,
        connected: false,
        detected: true,
        installedVersion: '3.14.0',
        drift: false,
        driftReason: '',
        hidden: false,
        enabled: true,
        applied: false,
        memoryShared: false,
        updatedAt: '未配置'
      },
      {
        id: 'ag-roo-code',
        templateId: 'roo-code',
        name: 'Roo Code',
        category: 'IDE 扩展',
        protocol: 'OpenAI 兼容',
        configPath: 'VS Code · Roo Code 扩展设置',
        modelRef: 'speedbear-hub/claude-sonnet-5',
        fastModelRef: '',
        subagentModelRef: '',
        effort: 'medium',
        modelExposure: 'all',
        viaGateway: true,
        configured: false,
        connected: false,
        detected: false,
        installedVersion: '',
        drift: false,
        driftReason: '',
        hidden: false,
        enabled: true,
        applied: false,
        memoryShared: false,
        updatedAt: '未配置'
      },
      {
        id: 'ag-aider',
        templateId: 'aider',
        name: 'Aider',
        category: '终端编程',
        protocol: 'OpenAI 兼容',
        configPath: '~/.aider.conf.yml',
        modelRef: 'speedbear-hub/deepseek-v4-pro',
        fastModelRef: '',
        subagentModelRef: '',
        effort: 'medium',
        modelExposure: 'all',
        viaGateway: true,
        configured: false,
        connected: false,
        detected: true,
        installedVersion: '0.82.0',
        drift: false,
        driftReason: '',
        hidden: false,
        enabled: true,
        applied: false,
        memoryShared: false,
        updatedAt: '未配置'
      },
      {
        id: 'ag-cherry-studio',
        templateId: 'cherry-studio',
        name: 'Cherry Studio',
        category: '桌面客户端',
        protocol: 'OpenAI 兼容',
        configPath: '模型服务商导入',
        modelRef: 'speedbear-hub/kimi-k3',
        fastModelRef: '',
        subagentModelRef: '',
        effort: 'medium',
        modelExposure: 'all',
        viaGateway: true,
        configured: false,
        connected: false,
        detected: false,
        installedVersion: '',
        drift: false,
        driftReason: '',
        hidden: false,
        enabled: true,
        applied: false,
        memoryShared: false,
        updatedAt: '未配置'
      }
    ],
    profiles: [
      {
        id: 'prof-balanced',
        name: '日常均衡',
        desc: '主力编程走 Claude / GPT，日常问答与 IDE 走 DeepSeek V4',
        active: true,
        assignments: {
          'ag-claude-code': { modelRef: 'speedbear-hub/claude-sonnet-5', effort: 'medium', modelExposure: 'all', memoryShared: true },
          'ag-codex': { modelRef: 'speedbear-hub/gpt-5.4', effort: 'medium', modelExposure: 'all', memoryShared: true },
          'ag-cursor': { modelRef: 'speedbear-hub/deepseek-v4-pro', effort: 'medium', modelExposure: 'default_provider', memoryShared: false }
        }
      },
      {
        id: 'prof-coding-max',
        name: '冲刺满血',
        desc: '全部已连接 Agent 统一拉满高强度推理档位',
        active: false,
        assignments: {
          'ag-claude-code': { modelRef: 'speedbear-hub/claude-sonnet-5', effort: 'high', modelExposure: 'all', memoryShared: true },
          'ag-codex': { modelRef: 'speedbear-hub/gpt-5.4', effort: 'high', modelExposure: 'all', memoryShared: true },
          'ag-cursor': { modelRef: 'speedbear-hub/claude-sonnet-5', effort: 'high', modelExposure: 'all', memoryShared: false }
        }
      }
    ],
    localMemory: {
      enabled: true,
      extractMode: 'auto',
      shareScope: 'all_agents',
      privacyFilter: true,
      ignoreTerms: '薪资明细, 内部成本线, 测试密钥',
      cloudSync: 'local_only',
      retentionDays: 90,
      storagePath: '$DSH_HOME/memory/',
      storageSizeKb: 1840,
      lastCompactAt: '今天 14:20'
    },
    usage: {
      today: {
        requests: 142,
        inputTokens: 486200,
        outputTokens: 128400,
        cachedTokens: 214500,
        costCny: 6.48,
        byModel: [
          { modelRef: 'speedbear-hub/deepseek-v4-pro', modelName: 'deepseek-v4-pro', providerName: 'SpeedBear 模型广场', requests: 68, inputTokens: 234000, outputTokens: 61200, cacheHitRate: 48, costCny: 1.42 },
          { modelRef: 'speedbear-hub/claude-sonnet-5', modelName: 'claude-sonnet-5', providerName: 'SpeedBear 模型广场', requests: 41, inputTokens: 158400, outputTokens: 42100, cacheHitRate: 44, costCny: 3.35 },
          { modelRef: 'speedbear-hub/gpt-5.4', modelName: 'gpt-5.4', providerName: 'SpeedBear 模型广场', requests: 22, inputTokens: 68800, outputTokens: 18900, cacheHitRate: 36, costCny: 1.46 },
          { modelRef: 'speedbear-hub/gemini-3-pro', modelName: 'gemini-3-pro', providerName: 'SpeedBear 模型广场', requests: 11, inputTokens: 25000, outputTokens: 6200, cacheHitRate: 28, costCny: 0.25 }
        ],
        byAgent: [
          { agentName: 'Claude Code', topModel: 'claude-sonnet-5', requests: 48, totalTokens: 218400, costCny: 3.42 },
          { agentName: '超级小熊 · 主对话', topModel: 'deepseek-v4-pro', requests: 44, totalTokens: 176200, costCny: 1.18 },
          { agentName: 'Codex CLI', topModel: 'gpt-5.4', requests: 29, totalTokens: 132600, costCny: 1.52 },
          { agentName: '常驻值守 Bots', topModel: 'deepseek-v4-pro', requests: 21, totalTokens: 87400, costCny: 0.36 }
        ]
      },
      '7d': {
        requests: 964,
        inputTokens: 3420800,
        outputTokens: 892400,
        cachedTokens: 1526000,
        costCny: 42.90,
        byModel: [
          { modelRef: 'speedbear-hub/deepseek-v4-pro', modelName: 'deepseek-v4-pro', providerName: 'SpeedBear 模型广场', requests: 462, inputTokens: 1620400, outputTokens: 418000, cacheHitRate: 46, costCny: 9.85 },
          { modelRef: 'speedbear-hub/claude-sonnet-5', modelName: 'claude-sonnet-5', providerName: 'SpeedBear 模型广场', requests: 278, inputTokens: 1124000, outputTokens: 296000, cacheHitRate: 45, costCny: 22.40 },
          { modelRef: 'speedbear-hub/gpt-5.4', modelName: 'gpt-5.4', providerName: 'SpeedBear 模型广场', requests: 146, inputTokens: 482000, outputTokens: 128400, cacheHitRate: 39, costCny: 8.92 },
          { modelRef: 'speedbear-hub/gemini-3-pro', modelName: 'gemini-3-pro', providerName: 'SpeedBear 模型广场', requests: 78, inputTokens: 194400, outputTokens: 50000, cacheHitRate: 31, costCny: 1.73 }
        ],
        byAgent: [
          { agentName: 'Claude Code', topModel: 'claude-sonnet-5', requests: 332, totalTokens: 1542000, costCny: 22.80 },
          { agentName: '超级小熊 · 主对话', topModel: 'deepseek-v4-pro', requests: 298, totalTokens: 1218000, costCny: 7.95 },
          { agentName: 'Codex CLI', topModel: 'gpt-5.4', requests: 196, totalTokens: 924000, costCny: 9.65 },
          { agentName: '常驻值守 Bots', topModel: 'deepseek-v4-pro', requests: 138, totalTokens: 629200, costCny: 2.50 }
        ]
      },
      '30d': {
        requests: 3840,
        inputTokens: 13840000,
        outputTokens: 3560000,
        cachedTokens: 6180000,
        costCny: 168.50,
        byModel: [
          { modelRef: 'speedbear-hub/deepseek-v4-pro', modelName: 'deepseek-v4-pro', providerName: 'SpeedBear 模型广场', requests: 1860, inputTokens: 6520000, outputTokens: 1680000, cacheHitRate: 47, costCny: 39.20 },
          { modelRef: 'speedbear-hub/claude-sonnet-5', modelName: 'claude-sonnet-5', providerName: 'SpeedBear 模型广场', requests: 1090, inputTokens: 4480000, outputTokens: 1180000, cacheHitRate: 44, costCny: 87.60 },
          { modelRef: 'speedbear-hub/gpt-5.4', modelName: 'gpt-5.4', providerName: 'SpeedBear 模型广场', requests: 580, inputTokens: 1960000, outputTokens: 510000, cacheHitRate: 38, costCny: 34.80 },
          { modelRef: 'speedbear-hub/gemini-3-pro', modelName: 'gemini-3-pro', providerName: 'SpeedBear 模型广场', requests: 310, inputTokens: 880000, outputTokens: 190000, cacheHitRate: 32, costCny: 6.90 }
        ],
        byAgent: [
          { agentName: 'Claude Code', topModel: 'claude-sonnet-5', requests: 1310, totalTokens: 6180000, costCny: 89.40 },
          { agentName: '超级小熊 · 主对话', topModel: 'deepseek-v4-pro', requests: 1190, totalTokens: 4860000, costCny: 31.80 },
          { agentName: 'Codex CLI', topModel: 'gpt-5.4', requests: 790, totalTokens: 3740000, costCny: 37.20 },
          { agentName: '常驻值守 Bots', topModel: 'deepseek-v4-pro', requests: 550, totalTokens: 2620000, costCny: 10.10 }
        ]
      },
      recentCalls: [
        { id: 'uc-1', time: '16:18', agentName: 'Claude Code', modelName: 'claude-sonnet-5', providerName: 'SpeedBear 模型广场', inputTokens: 4280, outputTokens: 1120, latencyMs: 310, costCny: 0.09, status: 'ok' },
        { id: 'uc-2', time: '16:12', agentName: '超级小熊 · 主对话', modelName: 'deepseek-v4-pro', providerName: 'SpeedBear 模型广场', inputTokens: 3150, outputTokens: 840, latencyMs: 185, costCny: 0.02, status: 'ok' },
        { id: 'uc-3', time: '16:04', agentName: 'Codex CLI', modelName: 'gpt-5.4', providerName: 'SpeedBear 模型广场', inputTokens: 5120, outputTokens: 1460, latencyMs: 390, costCny: 0.11, status: 'ok' },
        { id: 'uc-4', time: '15:56', agentName: '常驻值守 Bots', modelName: 'deepseek-v4-pro', providerName: 'SpeedBear 模型广场', inputTokens: 2640, outputTokens: 680, latencyMs: 195, costCny: 0.01, status: 'ok' },
        { id: 'uc-5', time: '15:48', agentName: 'Claude Code', modelName: 'claude-sonnet-5', providerName: 'SpeedBear 模型广场', inputTokens: 6420, outputTokens: 1820, latencyMs: 340, costCny: 0.13, status: 'ok' }
      ]
    },
    routes: [
      {
        id: 'gw-deepseek',
        label: 'SpeedBear · DeepSeek V4',
        adapter: 'llm-deepseek',
        api: 'anthropic-messages',
        baseURL: 'http://localhost:3425',
        modelId: 'speedbear-hub/deepseek-v4-pro',
        authHeader: 'x-api-key',
        nativeMemory: true,
        memoryProtocol: 'framed-json-v1',
        multimodal: false,
        reasoningEfforts: ['medium', 'high'],
        healthy: true,
        quotaLeft: 88,
        tokensToday: 295200,
        latencyMs: 185
      },
      {
        id: 'gw-anthropic',
        label: 'SpeedBear · Claude Sonnet 5',
        adapter: 'llm-pi-ai',
        api: 'anthropic-messages',
        baseURL: 'http://localhost:3425',
        modelId: 'speedbear-hub/claude-sonnet-5',
        authHeader: 'x-api-key',
        nativeMemory: false,
        memoryProtocol: '',
        multimodal: true,
        reasoningEfforts: ['low', 'medium', 'high'],
        healthy: true,
        quotaLeft: 91,
        tokensToday: 200500,
        latencyMs: 310
      },
      {
        id: 'gw-responses',
        label: 'SpeedBear · GPT-5.4',
        adapter: 'llm-pi-ai',
        api: 'openai-responses',
        baseURL: 'http://localhost:3425/v1',
        modelId: 'speedbear-hub/gpt-5.4',
        authHeader: 'Authorization: Bearer',
        nativeMemory: false,
        memoryProtocol: '',
        multimodal: true,
        reasoningEfforts: ['low', 'medium', 'high', 'xhigh'],
        healthy: true,
        quotaLeft: 84,
        tokensToday: 87700,
        latencyMs: 360
      },
      {
        id: 'gw-gemini',
        label: 'SpeedBear · Gemini 3 Pro',
        adapter: 'llm-pi-ai',
        api: 'google-generative-ai',
        baseURL: 'http://localhost:3425/v1beta',
        modelId: 'speedbear-hub/gemini-3-pro',
        authHeader: 'x-goog-api-key',
        nativeMemory: false,
        memoryProtocol: '',
        multimodal: true,
        reasoningEfforts: ['low', 'medium', 'high'],
        healthy: true,
        quotaLeft: 96,
        tokensToday: 31200,
        latencyMs: 280
      }
    ]
  };

  function makeKeyFingerprint(secret) {
    return shortHash(secret || uniqueId('k')).slice(1, 6);
  }

  function maskSecretTail(secret, prefixHint) {
    var clean = String(secret || '').trim();
    if (!clean) return '免 Key / 本机服务';
    if (clean.length >= 10) return clean.slice(0, 6) + '••••' + clean.slice(-4);
    return (prefixHint || 'sk-') + '••••' + makeKeyFingerprint(clean);
  }

  function parseSmartPaste(rawText) {
    var text = String(rawText || '').trim();
    if (!text) return null;
    var urlMatch = text.match(/https?:\/\/[^\s'"`\\]+/i);
    var rawUrl = urlMatch ? urlMatch[0].replace(/\/(chat\/completions|responses|messages|models).*$/i, '') : '';
    var allKeyMatches = text.match(/\b(?:sk-ant-[A-Za-z0-9_-]{8,}|sk-or-v1-[A-Za-z0-9_-]{8,}|sk-proj-[A-Za-z0-9_-]{8,}|sk-[A-Za-z0-9_-]{8,}|AIza[0-9A-Za-z_-]{16,}|gsk_[A-Za-z0-9_-]{8,})\b/g) || [];
    var envKeyMatch = text.match(/(?:API_KEY|TOKEN|AUTH_TOKEN)\s*=\s*['"]?([^\s'"#]+)['"]?/i);
    var bearerMatch = text.match(/Bearer\s+([A-Za-z0-9._-]{8,})/i);
    var allKeys = allKeyMatches.slice();
    if (!allKeys.length) {
      var fallbackKey = (bearerMatch && bearerMatch[1]) || (envKeyMatch && envKeyMatch[1]) || '';
      if (fallbackKey) allKeys.push(fallbackKey);
    }
    var primaryKey = allKeys[0] || '';
    var apiKey = allKeys.join('\n');
    var modelMatch = text.match(/["']?model["']?\s*[:=]\s*["']([^"'\s,}]+)["']/i);
    var envUrlMatch = text.match(/(?:BASE_URL|API_BASE|API_URL|ENDPOINT)\s*=\s*['"]?(https?:\/\/[^\s'"#]+)['"]?/i);
    if (!rawUrl && envUrlMatch) rawUrl = envUrlMatch[1];

    var looksLikeConfig = Boolean(
      primaryKey ||
      /^curl\b/i.test(text) ||
      /^https?:\/\//i.test(text) ||
      /(?:BASE_URL|API_KEY|OPENAI_|ANTHROPIC_|DEEPSEEK_|OPENROUTER_)/i.test(text)
    );
    if (!looksLikeConfig) return null;

    var name = '自定义兼容服务';
    var protocol = 'OpenAI 兼容';
    var model = (modelMatch && modelMatch[1]) || 'custom-model';
    var urlLower = rawUrl.toLowerCase();

    if (/sk-ant-/.test(primaryKey) || urlLower.indexOf('anthropic.com') >= 0) {
      name = 'Anthropic';
      protocol = 'Anthropic';
      rawUrl = rawUrl || 'https://api.anthropic.com';
      if (model === 'custom-model') model = 'claude-sonnet-5';
    } else if (/sk-or-v1-/.test(primaryKey) || urlLower.indexOf('openrouter.ai') >= 0) {
      name = 'OpenRouter';
      rawUrl = rawUrl || 'https://openrouter.ai/api/v1';
      if (model === 'custom-model') model = 'deepseek/deepseek-v4-pro';
    } else if (/AIza/.test(primaryKey) || urlLower.indexOf('generativelanguage.googleapis.com') >= 0) {
      name = 'Google Gemini';
      protocol = 'Gemini 原生';
      rawUrl = rawUrl || 'https://generativelanguage.googleapis.com/v1beta';
      if (model === 'custom-model') model = 'gemini-3-pro';
    } else if (urlLower.indexOf('deepseek.com') >= 0 || /DEEPSEEK_/i.test(text)) {
      name = 'DeepSeek 官方';
      rawUrl = rawUrl || 'https://api.deepseek.com/v1';
      if (model === 'custom-model') model = 'deepseek-v4-pro';
    } else if (urlLower.indexOf('volces.com') >= 0) {
      name = '火山方舟';
      if (model === 'custom-model') model = 'doubao-1.5-pro';
    } else if (urlLower.indexOf('dashscope.aliyuncs.com') >= 0) {
      name = '阿里云百炼';
      if (model === 'custom-model') model = 'qwen3-max';
    } else if (urlLower.indexOf('siliconflow.cn') >= 0) {
      name = '硅基流动';
      if (model === 'custom-model') model = 'Qwen/Qwen3-Coder';
    } else if (urlLower.indexOf('localhost:11434') >= 0 || urlLower.indexOf('127.0.0.1:11434') >= 0) {
      name = 'Ollama（本机）';
      rawUrl = 'http://localhost:11434/v1';
      if (model === 'custom-model') model = 'qwen3-coder';
    } else if (/sk-proj-/.test(primaryKey) || urlLower.indexOf('openai.com') >= 0 || (/^sk-[A-Za-z0-9_-]{8,}$/.test(primaryKey) && !rawUrl)) {
      name = 'OpenAI';
      protocol = 'OpenAI Responses';
      rawUrl = rawUrl || 'https://api.openai.com/v1';
      if (model === 'custom-model') model = 'gpt-5.4-mini';
    } else if (rawUrl) {
      try {
        var parsedHost = new URL(rawUrl).hostname.replace(/^api\./, '');
        if (parsedHost) name = parsedHost;
      } catch (ignoreUrlParse) {}
    }

    var sourceKind = /^curl\b/i.test(text)
      ? 'curl'
      : (/(?:BASE_URL|API_KEY)=/i.test(text)
          ? '.env'
          : (allKeys.length > 1 ? ('多行 API Key（' + allKeys.length + ' 组）') : 'API Key'));

    return {
      sourceKind: sourceKind,
      name: name,
      protocol: protocol,
      baseURL: rawUrl || 'https://api.openai.com/v1',
      model: model,
      models: [model],
      apiKey: apiKey,
      apiKeys: allKeys,
      keyCount: allKeys.length
    };
  }

  function buildAgentConfigSnippet(agent, gw) {
    var origin = String((gw && gw.origin) || 'http://localhost:3425').replace(/[\r\n]+/g, '');
    var modelRef = String((agent && agent.modelRef) || 'speedbear-hub/deepseek-v4-pro');
    var tpl = (agent && agent.templateId) || 'custom';
    if (tpl === 'claude-code') {
      return JSON.stringify({
        env: {
          ANTHROPIC_BASE_URL: origin,
          ANTHROPIC_AUTH_TOKEN: 'speedbear-local-gateway',
          ANTHROPIC_MODEL: modelRef
        }
      }, null, 2);
    }
    if (tpl === 'codex') {
      return '# ~/.codex/config.toml\nmodel = ' + JSON.stringify(modelRef) + '\nmodel_provider = "speedbear"\n\n[model_providers.speedbear]\nname = "SpeedBear Gateway"\nbase_url = ' + JSON.stringify(origin + '/v1') + '\nwire_api = "responses"';
    }
    if (tpl === 'gemini-cli') {
      return '# 终端环境变量或 ~/.gemini/settings.json\nexport GOOGLE_GEMINI_BASE_URL=' + quotePosixShell(origin + '/v1beta') + '\nexport GEMINI_MODEL=' + quotePosixShell(modelRef);
    }
    if (tpl === 'opencode') {
      return JSON.stringify({
        provider: {
          speedbear: {
            baseURL: origin + '/v1',
            model: modelRef
          }
        }
      }, null, 2);
    }
    if (tpl === 'aider') {
      return '# ~/.aider.conf.yml\nopenai-api-base: ' + JSON.stringify(origin + '/v1') + '\nmodel: ' + JSON.stringify('openai/' + modelRef);
    }
    return JSON.stringify({
      baseURL: origin + '/v1',
      apiKey: 'speedbear-local-gateway',
      model: modelRef
    }, null, 2);
  }

  function normalizeDayBucket(b) {
    var src = b || {};
    var byModel = Array.isArray(src.byModel) ? src.byModel.map(function (m) {
      var inT = Math.max(0, Number(m.inputTokens) || 0);
      var cachedT = (m.cachedTokens !== undefined && m.cachedTokens !== null && Number.isFinite(Number(m.cachedTokens)))
        ? Math.max(0, Math.round(Number(m.cachedTokens)))
        : Math.round(inT * (Number(m.cacheHitRate) || 0) / 100);
      return {
        modelRef: m.modelRef || ('custom/' + (m.modelName || 'default')),
        modelName: String(m.modelName || 'default'),
        providerName: String(m.providerName || '自定义供应商'),
        requests: Math.max(0, Number(m.requests) || 0),
        inputTokens: inT,
        outputTokens: Math.max(0, Number(m.outputTokens) || 0),
        cachedTokens: cachedT,
        cacheHitRate: inT ? Math.round((cachedT / inT) * 100) : 0,
        costCny: Math.round(Math.max(0, Number(m.costCny) || 0) * 100) / 100
      };
    }).filter(function (m) { return m.requests > 0; }) : [];
    var byAgent = Array.isArray(src.byAgent) ? src.byAgent.map(function (a) {
      return {
        agentName: String(a.agentName || '配置测试'),
        topModel: String(a.topModel || '—'),
        requests: Math.max(0, Number(a.requests) || 0),
        totalTokens: Math.max(0, Number(a.totalTokens) || 0),
        costCny: Math.round(Math.max(0, Number(a.costCny) || 0) * 100) / 100
      };
    }).filter(function (a) { return a.requests > 0; }) : [];
    return {
      requests: Math.max(0, Number(src.requests) || 0),
      inputTokens: Math.max(0, Number(src.inputTokens) || 0),
      outputTokens: Math.max(0, Number(src.outputTokens) || 0),
      cachedTokens: Math.max(0, Number(src.cachedTokens) || 0),
      costCny: Math.round(Math.max(0, Number(src.costCny) || 0) * 100) / 100,
      byModel: byModel,
      byAgent: byAgent
    };
  }

  function subtractUsageBucket(larger, smaller) {
    var big = normalizeDayBucket(larger);
    var small = normalizeDayBucket(smaller);
    var smallModelMap = Object.create(null);
    small.byModel.forEach(function (m) {
      smallModelMap[m.providerName + '\u0000' + m.modelName] = m;
    });
    var smallAgentMap = Object.create(null);
    small.byAgent.forEach(function (a) {
      smallAgentMap[a.agentName] = a;
    });
    var outModels = [];
    big.byModel.forEach(function (m) {
      var sm = smallModelMap[m.providerName + '\u0000' + m.modelName];
      var reqs = Math.max(0, m.requests - (sm ? sm.requests : 0));
      if (reqs <= 0) return;
      var inT = Math.max(0, m.inputTokens - (sm ? sm.inputTokens : 0));
      var outT = Math.max(0, m.outputTokens - (sm ? sm.outputTokens : 0));
      var cachedT = Math.max(0, m.cachedTokens - (sm ? sm.cachedTokens : 0));
      var cost = Math.max(0, Math.round((m.costCny - (sm ? sm.costCny : 0)) * 100) / 100);
      outModels.push({
        modelRef: m.modelRef,
        modelName: m.modelName,
        providerName: m.providerName,
        requests: reqs,
        inputTokens: inT,
        outputTokens: outT,
        cachedTokens: cachedT,
        cacheHitRate: inT ? Math.round((cachedT / inT) * 100) : 0,
        costCny: cost
      });
    });
    var outAgents = [];
    big.byAgent.forEach(function (a) {
      var sa = smallAgentMap[a.agentName];
      var reqs = Math.max(0, a.requests - (sa ? sa.requests : 0));
      if (reqs <= 0) return;
      outAgents.push({
        agentName: a.agentName,
        topModel: a.topModel,
        requests: reqs,
        totalTokens: Math.max(0, a.totalTokens - (sa ? sa.totalTokens : 0)),
        costCny: Math.max(0, Math.round((a.costCny - (sa ? sa.costCny : 0)) * 100) / 100)
      });
    });
    return {
      requests: Math.max(0, big.requests - small.requests),
      inputTokens: Math.max(0, big.inputTokens - small.inputTokens),
      outputTokens: Math.max(0, big.outputTokens - small.outputTokens),
      cachedTokens: Math.max(0, big.cachedTokens - small.cachedTokens),
      costCny: Math.max(0, Math.round((big.costCny - small.costCny) * 100) / 100),
      byModel: outModels,
      byAgent: outAgents
    };
  }

  function seedDailyFromUsage(usage, anchorDate) {
    var daily = {};
    var todayB = normalizeDayBucket(usage && usage.today);
    if (todayB.requests > 0) daily[anchorDate] = todayB;
    var delta7 = subtractUsageBucket(usage && usage['7d'], todayB);
    if (delta7.requests > 0) daily[offsetDateKey(anchorDate, -3)] = delta7;
    var delta30 = subtractUsageBucket(usage && usage['30d'], usage && usage['7d']);
    if (delta30.requests > 0) daily[offsetDateKey(anchorDate, -15)] = delta30;
    return daily;
  }

  function aggregateDays(daily, todayKey, windowDays) {
    var agg = emptyUsageBucket();
    var modelMap = Object.create(null);
    var agentMap = Object.create(null);
    var keys = Object.keys(daily || {});
    keys.forEach(function (dKey) {
      if (!Object.prototype.hasOwnProperty.call(daily, dKey)) return;
      var age = daysBetweenKeys(dKey, todayKey);
      if (age < 0 || age >= windowDays) return;
      var day = normalizeDayBucket(daily[dKey]);
      agg.requests += day.requests;
      agg.inputTokens += day.inputTokens;
      agg.outputTokens += day.outputTokens;
      agg.cachedTokens += day.cachedTokens;
      agg.costCny = Math.round((agg.costCny + day.costCny) * 100) / 100;
      day.byModel.forEach(function (m) {
        var mk = m.providerName + '\u0000' + m.modelName;
        var acc = modelMap[mk];
        if (!acc) {
          acc = {
            modelRef: m.modelRef,
            modelName: m.modelName,
            providerName: m.providerName,
            requests: 0,
            inputTokens: 0,
            outputTokens: 0,
            cachedTokens: 0,
            cacheHitRate: 0,
            costCny: 0
          };
          modelMap[mk] = acc;
        }
        acc.requests += m.requests;
        acc.inputTokens += m.inputTokens;
        acc.outputTokens += m.outputTokens;
        acc.cachedTokens += m.cachedTokens;
        acc.costCny = Math.round((acc.costCny + m.costCny) * 100) / 100;
        acc.cacheHitRate = acc.inputTokens ? Math.round((acc.cachedTokens / acc.inputTokens) * 100) : 0;
      });
      day.byAgent.forEach(function (a) {
        var accA = agentMap[a.agentName];
        if (!accA) {
          accA = {
            agentName: a.agentName,
            topModel: a.topModel,
            _topModelReqs: a.requests,
            requests: 0,
            totalTokens: 0,
            costCny: 0
          };
          agentMap[a.agentName] = accA;
        } else if (a.requests >= accA._topModelReqs) {
          accA.topModel = a.topModel;
          accA._topModelReqs = a.requests;
        }
        accA.requests += a.requests;
        accA.totalTokens += a.totalTokens;
        accA.costCny = Math.round((accA.costCny + a.costCny) * 100) / 100;
      });
    });
    agg.byModel = Object.keys(modelMap).map(function (k) { return modelMap[k]; }).sort(function (a, b) {
      return (b.requests - a.requests) || (b.costCny - a.costCny);
    });
    agg.byAgent = Object.keys(agentMap).map(function (k) {
      var item = agentMap[k];
      return {
        agentName: item.agentName,
        topModel: item.topModel,
        requests: item.requests,
        totalTokens: item.totalTokens,
        costCny: item.costCny
      };
    }).sort(function (a, b) {
      return (b.requests - a.requests) || (b.costCny - a.costCny);
    });
    return agg;
  }

  function syncUsageWindows(usage, todayKey) {
    if (!usage) return;
    var nowDate = todayKey || localDateKey();
    var prevDate = usage.todayDate || '';
    if (!usage.daily || typeof usage.daily !== 'object' || Array.isArray(usage.daily)) {
      usage.daily = seedDailyFromUsage(usage, prevDate || nowDate);
    }
    var pruned = {};
    Object.keys(usage.daily).forEach(function (dKey) {
      if (!Object.prototype.hasOwnProperty.call(usage.daily, dKey)) return;
      var age = daysBetweenKeys(dKey, nowDate);
      if (age >= 0 && age < 30) {
        pruned[dKey] = normalizeDayBucket(usage.daily[dKey]);
      }
    });
    usage.daily = pruned;
    usage.today = aggregateDays(usage.daily, nowDate, 1);
    usage['7d'] = aggregateDays(usage.daily, nowDate, 7);
    usage['30d'] = aggregateDays(usage.daily, nowDate, 30);
    if (prevDate && prevDate !== nowDate && Array.isArray(usage.recentCalls)) {
      usage.recentCalls = usage.recentCalls.filter(function (c) {
        return c && c.date === nowDate;
      });
    }
    usage.todayDate = nowDate;
  }

  function recordGatewayUsageCall(cur, call) {
    if (!cur.usage) cur.usage = clone(DEFAULT_GATEWAY.usage);
    var todayKey = localDateKey();
    syncUsageWindows(cur.usage, todayKey);
    var inTok = (call.inputTokens !== undefined && call.inputTokens !== null && Number.isFinite(Number(call.inputTokens)))
      ? Math.max(0, Math.round(Number(call.inputTokens)))
      : 1200;
    var outTok = (call.outputTokens !== undefined && call.outputTokens !== null && Number.isFinite(Number(call.outputTokens)))
      ? Math.max(0, Math.round(Number(call.outputTokens)))
      : 340;
    var totalTok = inTok + outTok;
    var cost = (call.costCny !== undefined && call.costCny !== null && Number.isFinite(Number(call.costCny)))
      ? Math.max(0, Math.round(Number(call.costCny) * 100) / 100)
      : 0.02;
    var entry = {
      id: uniqueId('uc'),
      date: todayKey,
      time: nowTime(),
      agentName: call.agentName || '配置测试',
      modelName: call.modelName || 'deepseek-v4-pro',
      providerName: call.providerName || 'SpeedBear 模型广场',
      inputTokens: inTok,
      outputTokens: outTok,
      latencyMs: (call.latencyMs !== undefined && call.latencyMs !== null && Number.isFinite(Number(call.latencyMs)))
        ? Math.max(0, Math.round(Number(call.latencyMs)))
        : 190,
      costCny: cost,
      status: call.status || 'ok'
    };
    if (!Array.isArray(cur.usage.recentCalls)) cur.usage.recentCalls = [];
    cur.usage.recentCalls.unshift(entry);
    cur.usage.recentCalls = cur.usage.recentCalls.slice(0, 24);

    var dayBucket = Object.prototype.hasOwnProperty.call(cur.usage.daily, todayKey)
      ? cur.usage.daily[todayKey]
      : emptyUsageBucket();
    dayBucket.requests = (dayBucket.requests || 0) + 1;
    dayBucket.inputTokens = (dayBucket.inputTokens || 0) + inTok;
    dayBucket.outputTokens = (dayBucket.outputTokens || 0) + outTok;
    dayBucket.costCny = Math.round(((dayBucket.costCny || 0) + cost) * 100) / 100;
    var mRow = (dayBucket.byModel || []).find(function (m) { return m.modelName === entry.modelName && m.providerName === entry.providerName; });
    if (mRow) {
      mRow.requests += 1;
      mRow.inputTokens += inTok;
      mRow.outputTokens += outTok;
      mRow.costCny = Math.round((mRow.costCny + cost) * 100) / 100;
      mRow.cacheHitRate = mRow.inputTokens ? Math.round(((mRow.cachedTokens || 0) / mRow.inputTokens) * 100) : 0;
    } else {
      dayBucket.byModel.push({
        modelRef: (call.providerId || 'custom') + '/' + entry.modelName,
        modelName: entry.modelName,
        providerName: entry.providerName,
        requests: 1,
        inputTokens: inTok,
        outputTokens: outTok,
        cachedTokens: 0,
        cacheHitRate: 0,
        costCny: cost
      });
    }
    var aRow = (dayBucket.byAgent || []).find(function (a) { return a.agentName === entry.agentName; });
    if (aRow) {
      aRow.requests += 1;
      aRow.totalTokens += totalTok;
      aRow.costCny = Math.round((aRow.costCny + cost) * 100) / 100;
    } else {
      dayBucket.byAgent.push({
        agentName: entry.agentName,
        topModel: entry.modelName,
        requests: 1,
        totalTokens: totalTok,
        costCny: cost
      });
    }
    cur.usage.daily[todayKey] = dayBucket;
    syncUsageWindows(cur.usage, todayKey);
    return entry;
  }

  function isLocalEndpointUrl(baseURL, name) {
    return /^(https?:\/\/)?(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(String(baseURL || '').trim()) ||
      /\bollama\b|\blm\s*studio\b/i.test(String(name || ''));
  }

  function isFailingKey(k) {
    return Boolean(k && (k.status === 'failed' || k.status === 'invalid'));
  }

  function ensureUniqueKeyId(baseId, existingKeys) {
    var used = Object.create(null);
    if (Array.isArray(existingKeys)) {
      existingKeys.forEach(function (item) {
        if (item && item.id) used[String(item.id)] = true;
      });
    }
    var candidate = String(baseId || ('k-' + makeKeyFingerprint('key')));
    if (!used[candidate]) return candidate;
    var n = 2;
    while (used[candidate + '-' + n]) n += 1;
    return candidate + '-' + n;
  }

  function hasCustomAdvanced(prov) {
    if (!prov || !prov.advanced || typeof prov.advanced !== 'object') return false;
    var a = prov.advanced;
    var conc = (a.concurrency !== undefined && a.concurrency !== null && String(a.concurrency).trim() !== '')
      ? Number(a.concurrency)
      : DEFAULT_PROVIDER_ADVANCED.concurrency;
    var rpm = (a.rpm !== undefined && a.rpm !== null && String(a.rpm).trim() !== '')
      ? Number(a.rpm)
      : DEFAULT_PROVIDER_ADVANCED.rpm;
    var rate = (a.priceRate !== undefined && a.priceRate !== null && String(a.priceRate).trim() !== '')
      ? Number(a.priceRate)
      : DEFAULT_PROVIDER_ADVANCED.priceRate;
    return (
      (a.strategy && a.strategy !== DEFAULT_PROVIDER_ADVANCED.strategy) ||
      (a.stays && a.stays !== DEFAULT_PROVIDER_ADVANCED.stays) ||
      (Number.isFinite(conc) && conc !== DEFAULT_PROVIDER_ADVANCED.concurrency) ||
      (Number.isFinite(rpm) && rpm !== DEFAULT_PROVIDER_ADVANCED.rpm) ||
      (Number.isFinite(rate) && rate !== DEFAULT_PROVIDER_ADVANCED.priceRate) ||
      Boolean(String(a.proxyUrl || '').trim()) ||
      Boolean(String(a.extraHeaders || '').trim())
    );
  }

  function buildKeyEntry(rawKey, idx, protocol, existingKeys) {
    var clean = String(rawKey || '').trim();
    var fp = makeKeyFingerprint(clean || ('key-' + idx));
    var id = ensureUniqueKeyId('k-' + fp, existingKeys);
    return {
      id: id,
      label: 'Key #' + (idx + 1),
      masked: maskSecretTail(clean, 'sk-'),
      protocol: protocol || 'any',
      status: 'ok',
      restNote: '',
      pausedUntil: '',
      pausedUntilTs: 0,
      pausedByUser: false,
      invalidHint: /invalid|expired|revoked|bad-key|401/i.test(clean),
      weight: 1,
      enabled: true
    };
  }

  function reconcilePausedKeys(gw) {
    if (!gw || !Array.isArray(gw.providers)) return false;
    var now = Date.now();
    var changed = false;
    gw.providers.forEach(function (prov) {
      if (!prov || !Array.isArray(prov.keys)) return;
      prov.keys.forEach(function (k) {
        if (!k) return;
        var untilTs = Number(k.pausedUntilTs) || 0;
        if (k.status === 'resting' && untilTs > 0 && now >= untilTs) {
          k.enabled = true;
          k.status = 'ok';
          k.restNote = '';
          k.pausedUntil = '';
          k.pausedUntilTs = 0;
          k.pausedByUser = false;
          changed = true;
        }
      });
    });
    return changed;
  }

  function captureAgentBackupSnapshot(ag, gw) {
    if (!ag) return null;
    return {
      savedAt: '今天 ' + nowTime(),
      modelRef: String(ag.modelRef || 'speedbear-hub/deepseek-v4-pro'),
      fastModelRef: String(ag.fastModelRef || ''),
      subagentModelRef: String(ag.subagentModelRef || ''),
      effort: String(ag.effort || 'medium'),
      modelExposure: String(ag.modelExposure || 'all'),
      memoryShared: ag.memoryShared !== false,
      viaGateway: ag.viaGateway !== false,
      configSnapshot: buildAgentConfigSnippet(ag, gw)
    };
  }

  function applyAgentBackupSnapshot(ag) {
    if (!ag || !ag.backupConfig || typeof ag.backupConfig !== 'object') return false;
    var bk = ag.backupConfig;
    if (bk.modelRef) ag.modelRef = String(bk.modelRef);
    ag.fastModelRef = typeof bk.fastModelRef === 'string' ? bk.fastModelRef : '';
    ag.subagentModelRef = typeof bk.subagentModelRef === 'string' ? bk.subagentModelRef : '';
    if (bk.effort) ag.effort = String(bk.effort);
    if (bk.modelExposure) ag.modelExposure = String(bk.modelExposure);
    if (typeof bk.memoryShared === 'boolean') ag.memoryShared = bk.memoryShared;
    if (typeof bk.viaGateway === 'boolean') ag.viaGateway = bk.viaGateway;
    ag.lastRestoredConfig = clone(bk);
    return true;
  }

  function summarizeProviderKeys(prov) {
    if (prov.builtin) return prov.apiKeyMasked || '已自动授权（SpeedBear 账号）';
    if (prov.kind === 'local' || prov.billingType === 'local') return '本机免 Key';
    if (prov.kind === 'subscription' || prov.billingType === 'plan') {
      var accts = Array.isArray(prov.keys) ? prov.keys : [];
      if (accts.length > 1) return (accts[0].masked || accts[0].label || '主账号') + ' 等 ' + accts.length + ' 个账号';
      return (accts[0] && (accts[0].masked || accts[0].label)) || prov.apiKeyMasked || 'OAuth 订阅账号已登录';
    }
    var keys = Array.isArray(prov.keys) ? prov.keys : [];
    if (keys.length > 1) {
      return (keys[0].masked || keys[0].id || 'Key #1') + ' 等 ' + keys.length + ' 组 Key';
    }
    if (keys.length === 1) {
      return keys[0].masked || keys[0].id || '已配置 API Key';
    }
    return prov.apiKeyMasked || '已配置 API Key';
  }

  function normalizeProviderEntry(raw, fallbackIdx) {
    if (!raw || typeof raw !== 'object') return null;
    var preserved = clone(raw);
    var id = String(raw.id || '').trim() || ('custom-' + (fallbackIdx + 1));
    var name = String(raw.name || id).trim() || id;
    var baseURL = String(raw.baseURL || raw.baseUrl || 'https://api.example.com/v1').trim();
    var protocol = String(
      raw.protocol ||
      (Array.isArray(raw.protocols) && raw.protocols.length ? raw.protocols.join(' / ') : '') ||
      'OpenAI 兼容'
    ).trim();
    var models = Array.isArray(raw.models)
      ? raw.models.map(function (s) { return String(s || '').trim(); }).filter(Boolean)
      : [];
    if (!models.length && typeof raw.modelsText === 'string') {
      models = raw.modelsText.split(/[,，\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    }
    if (!models.length && raw.model) models = [String(raw.model).trim()];
    if (!models.length) models = ['custom-model'];
    var defaultModel = (typeof raw.defaultModel === 'string' && models.indexOf(raw.defaultModel.trim()) >= 0)
      ? raw.defaultModel.trim()
      : models[0];
    var isSub = raw.kind === 'subscription' || raw.billingType === 'plan';
    var isLocal = !isSub && (
      raw.billingType === 'local' ||
      (raw.kind === 'local' && raw.billingType !== 'payg') ||
      (raw.kind !== 'custom' && raw.billingType !== 'payg' && isLocalEndpointUrl(baseURL, name))
    );
    var kind = raw.kind || (isSub ? 'subscription' : (isLocal ? 'local' : 'vendor'));
    if (kind === 'local' && !isLocal) kind = 'custom';
    var billingType = raw.billingType || (isSub ? 'plan' : (isLocal ? 'local' : 'payg'));
    var enabled = raw.enabled !== false && raw.paused !== true && raw.status !== 'disabled';
    var keys = Array.isArray(preserved.keys) ? preserved.keys : null;
    if (keys) {
      var seenKeyIds = [];
      keys.forEach(function (k, kIdx) {
        if (!k || typeof k !== 'object') return;
        var baseKId = String(k.id || ('k-' + makeKeyFingerprint(id + '-' + kIdx)));
        k.id = ensureUniqueKeyId(baseKId, seenKeyIds);
        seenKeyIds.push({ id: k.id });
      });
    }
    if (!keys && !isLocal) {
      var initMask = raw.apiKeyMasked || (raw.apiKey ? maskSecretTail(raw.apiKey, 'sk-') : (isSub ? 'OAuth 账号已登录' : '已配置 API Key'));
      keys = [{
        id: 'k-' + makeKeyFingerprint(id + initMask),
        label: isSub ? '主账号' : 'Key #1',
        masked: initMask,
        protocol: 'any',
        status: enabled ? 'ok' : 'disabled',
        restNote: '',
        pausedUntil: '',
        pausedUntilTs: 0,
        pausedByUser: false,
        weight: 1,
        enabled: enabled
      }];
    }
    var adv = Object.assign(clone(DEFAULT_PROVIDER_ADVANCED), (raw.advanced && typeof raw.advanced === 'object') ? raw.advanced : {});
    var modelHealth = (raw.modelHealth && typeof raw.modelHealth === 'object') ? clone(raw.modelHealth) : {};
    var out = Object.assign(preserved, {
      id: id,
      name: name,
      kind: kind,
      billingType: billingType,
      region: String(raw.region || ''),
      builtin: false,
      isDefault: Boolean(raw.isDefault),
      enabled: enabled,
      sourceLabel: raw.sourceLabel || (isSub ? '订阅账号 · 免 Key' : (isLocal ? '本机服务 · 免 Key' : (kind === 'relay' ? '聚合中转站' : '自定义供应商'))),
      protocol: protocol,
      baseURL: baseURL,
      models: models,
      defaultModel: defaultModel,
      modelHealth: modelHealth,
      advanced: adv,
      status: enabled ? 'connected' : 'disabled',
      latencyMs: Number(raw.latencyMs) || (isLocal ? 42 : 220),
      note: raw.note || (isSub ? '订阅额度调度' : (isLocal ? '本机推理服务' : '自定义 API Key 接入'))
    });
    if (keys) out.keys = keys;
    out.apiKeyMasked = raw.apiKeyMasked || summarizeProviderKeys(out);
    return out;
  }

  function normalizeAgentEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var tpl = AGENT_TEMPLATES.find(function (t) { return t.id === raw.templateId; }) || AGENT_TEMPLATES[AGENT_TEMPLATES.length - 1];
    var configured = typeof raw.configured === 'boolean' ? raw.configured : true;
    var connected = typeof raw.connected === 'boolean' ? raw.connected : (configured && raw.enabled !== false);
    var drift = Boolean(raw.drift);
    return Object.assign(clone(raw), {
      id: String(raw.id || uniqueId('ag')),
      templateId: raw.templateId || tpl.id,
      name: String(raw.name || tpl.name),
      category: String(raw.category || tpl.category || '自定义'),
      protocol: String(raw.protocol || tpl.protocol || 'OpenAI 兼容'),
      configPath: String(raw.configPath || tpl.configPath || 'API 接入配置'),
      modelRef: String(raw.modelRef || tpl.defaultModel || 'speedbear-hub/deepseek-v4-pro'),
      fastModelRef: String(raw.fastModelRef || ''),
      subagentModelRef: String(raw.subagentModelRef || ''),
      effort: raw.effort || 'medium',
      modelExposure: raw.modelExposure || 'all',
      viaGateway: raw.viaGateway !== false,
      configured: configured,
      connected: connected,
      detected: typeof raw.detected === 'boolean' ? raw.detected : true,
      installedVersion: String(raw.installedVersion || ''),
      drift: drift,
      driftReason: String(raw.driftReason || ''),
      hidden: Boolean(raw.hidden),
      enabled: raw.enabled !== false,
      applied: typeof raw.applied === 'boolean' ? raw.applied : (connected && !drift),
      memoryShared: raw.memoryShared !== false,
      updatedAt: String(raw.updatedAt || (connected ? '已同步' : '未配置'))
    });
  }

  function ensureDefaultProviderValid(cur) {
    if (!cur || !Array.isArray(cur.providers) || !cur.providers.length) return null;
    var target = cur.providers.find(function (p) { return p.id === cur.defaultProviderId && p.enabled !== false; });
    if (!target) {
      target = cur.providers.find(function (p) { return p.isDefault && p.enabled !== false; });
    }
    if (!target) {
      target = cur.providers.find(function (p) { return p.id === 'speedbear-hub' && p.enabled !== false; });
    }
    if (!target) {
      target = cur.providers.find(function (p) { return p.enabled !== false; });
    }
    if (!target) {
      target = cur.providers.find(function (p) { return p.id === 'speedbear-hub'; }) || cur.providers[0];
      target.enabled = true;
      target.status = 'connected';
    }
    cur.defaultProviderId = target.id;
    cur.providers.forEach(function (p) {
      p.isDefault = p.id === target.id;
    });
    return target;
  }

  function rebindAgentsAwayFromProvider(cur, providerId, reasonWord, cleanFavorites) {
    var fallbackDef = ensureDefaultProviderValid(cur);
    var fallbackModelRef = fallbackDef
      ? (fallbackDef.id + '/' + (fallbackDef.defaultModel || (fallbackDef.models && fallbackDef.models[0]) || 'deepseek-v4-pro'))
      : 'speedbear-hub/deepseek-v4-pro';
    var reboundCount = 0;
    var prefix = providerId + '/';
    if (cleanFavorites && Array.isArray(cur.favoriteModels)) {
      cur.favoriteModels = cur.favoriteModels.filter(function (ref) { return String(ref || '').indexOf(prefix) !== 0; });
    }
    (cur.agents || []).forEach(function (ag) {
      if (!ag) return;
      var touched = false;
      var mainRebound = false;
      if (String(ag.fastModelRef || '').indexOf(prefix) === 0) {
        ag.fastModelRef = '';
        touched = true;
      }
      if (String(ag.subagentModelRef || '').indexOf(prefix) === 0) {
        ag.subagentModelRef = '';
        touched = true;
      }
      if (String(ag.modelRef || '').indexOf(prefix) === 0) {
        ag.modelRef = fallbackModelRef;
        mainRebound = true;
        touched = true;
      }
      if (touched) {
        ag.applied = false;
        ag.drift = ag.connected ? true : false;
        ag.driftReason = ag.connected
          ? (mainRebound
              ? ('原绑定供应商已' + reasonWord + '，主力模型已自动回退至默认模型，请点击「重新应用」写入配置')
              : ('原绑定供应商已' + reasonWord + '，已清理关联的 Fast / Subagent 角色模型绑定，请点击「重新应用」同步配置'))
          : '';
        ag.updatedAt = mainRebound ? '已回退默认模型 · 待重新写入' : '角色模型已调整 · 待重新写入';
        reboundCount += 1;
      }
    });
    return { fallbackDef: fallbackDef, reboundCount: reboundCount };
  }

  function loadGateway() {
    try {
      var raw = D.read(KEY_GW, '');
      if (!raw) {
        var fresh = clone(DEFAULT_GATEWAY);
        var freshDate = localDateKey();
        fresh.usage.todayDate = freshDate;
        syncUsageWindows(fresh.usage, freshDate);
        return fresh;
      }
      var parsed = JSON.parse(raw);
      var base = clone(DEFAULT_GATEWAY);
      var merged = Object.assign(base, parsed);
      merged.port = Number(merged.port) || 3425;
      if (!merged.origin || (/:3425$/.test(merged.origin) && merged.origin.indexOf('localhost') < 0)) {
        merged.origin = 'http://localhost:' + merged.port;
      }
      var noAcc = typeof parsed.noAccountDiscovery === 'boolean'
        ? parsed.noAccountDiscovery
        : (typeof parsed.noAccounts === 'boolean' ? parsed.noAccounts : true);
      merged.noAccountDiscovery = noAcc;
      merged.noAccounts = noAcc;
      merged.keyRef = 'SPEEDBEAR_GATEWAY_KEY';
      merged.hideAccounts = Boolean(parsed.hideAccounts);
      merged.discoveredImportsDismissed = Boolean(parsed.discoveredImportsDismissed);
      merged.favoriteModels = Array.isArray(parsed.favoriteModels) ? parsed.favoriteModels : clone(DEFAULT_GATEWAY.favoriteModels);
      merged.routes = Array.isArray(parsed.routes) && parsed.routes.length ? parsed.routes : clone(DEFAULT_GATEWAY.routes);

      // 无缝合并：始终保留内置 SpeedBear 模型广场并无损保留旧版自定义供应商、顺序与多 Key 字段
      var rawProviders = Array.isArray(parsed.providers) ? parsed.providers : [];
      var hasExplicitOrder = rawProviders.some(function (p) { return p && p.id === 'speedbear-hub'; });
      var existingHub = rawProviders.find(function (p) { return p && p.id === 'speedbear-hub'; });
      var hubEntry = clone(DEFAULT_GATEWAY.providers[0]);
      if (existingHub) {
        var hubModels = Array.isArray(existingHub.models)
          ? existingHub.models.map(function (s) { return String(s || '').trim(); }).filter(Boolean)
          : [];
        if (hubModels.length) hubEntry.models = hubModels;
        if (typeof existingHub.defaultModel === 'string' && hubEntry.models.indexOf(existingHub.defaultModel.trim()) >= 0) {
          hubEntry.defaultModel = existingHub.defaultModel.trim();
        } else {
          hubEntry.defaultModel = hubEntry.models[0];
        }
        if (typeof existingHub.enabled === 'boolean') hubEntry.enabled = existingHub.enabled;
        hubEntry.status = hubEntry.enabled ? 'connected' : 'disabled';
        if (Number(existingHub.latencyMs) > 0) hubEntry.latencyMs = Number(existingHub.latencyMs);
        if (existingHub.modelHealth && typeof existingHub.modelHealth === 'object') hubEntry.modelHealth = clone(existingHub.modelHealth);
        if (existingHub.advanced && typeof existingHub.advanced === 'object') hubEntry.advanced = Object.assign(clone(DEFAULT_PROVIDER_ADVANCED), existingHub.advanced);
      }

      var mergedProviders = hasExplicitOrder ? [] : [hubEntry];
      var seenIds = Object.create(null);
      if (!hasExplicitOrder) seenIds['speedbear-hub'] = true;
      rawProviders.forEach(function (rp, idx) {
        if (!rp) return;
        if (rp.id === 'speedbear-hub') {
          if (!seenIds['speedbear-hub']) {
            seenIds['speedbear-hub'] = true;
            mergedProviders.push(hubEntry);
          }
          return;
        }
        var norm = normalizeProviderEntry(rp, idx);
        if (!norm || seenIds[norm.id]) return;
        seenIds[norm.id] = true;
        mergedProviders.push(norm);
      });
      if (!seenIds['speedbear-hub']) mergedProviders.unshift(hubEntry);
      merged.providers = mergedProviders;
      if (typeof parsed.defaultProviderId === 'string' && parsed.defaultProviderId.trim()) {
        merged.defaultProviderId = parsed.defaultProviderId.trim();
      } else {
        var explicitCustomDefault = mergedProviders.find(function (p) { return !p.builtin && p.isDefault && p.enabled !== false; });
        merged.defaultProviderId = explicitCustomDefault ? explicitCustomDefault.id : 'speedbear-hub';
      }
      ensureDefaultProviderValid(merged);
      var keysRecovered = reconcilePausedKeys(merged);

      merged.schemaVersion = 3;
      if (Array.isArray(parsed.agents)) {
        var normAgents = parsed.agents.map(normalizeAgentEntry).filter(Boolean);
        // 若从旧 v2 升级（仅存已配置的 3 个 Agent），补全本机自动发现的未配置主流模版
        if (Number(parsed.schemaVersion || 0) < 3) {
          var seenTpl = Object.create(null);
          normAgents.forEach(function (a) { seenTpl[a.templateId] = true; });
          DEFAULT_GATEWAY.agents.forEach(function (defAg) {
            if (!defAg.configured && !seenTpl[defAg.templateId]) {
              normAgents.push(clone(defAg));
            }
          });
        }
        merged.agents = normAgents;
      } else {
        merged.agents = clone(DEFAULT_GATEWAY.agents);
      }
      merged.profiles = Array.isArray(parsed.profiles) && parsed.profiles.length
        ? parsed.profiles
        : clone(DEFAULT_GATEWAY.profiles);
      merged.localMemory = Object.assign(clone(DEFAULT_GATEWAY.localMemory), parsed.localMemory || {});
      merged.usage = (parsed.usage && parsed.usage.today && Array.isArray(parsed.usage.recentCalls))
        ? parsed.usage
        : clone(DEFAULT_GATEWAY.usage);
      syncUsageWindows(merged.usage, localDateKey());
      if (keysRecovered) {
        try { D.save(KEY_GW, JSON.stringify(merged)); } catch (ignoreSaveRec) {}
      }
      return merged;
    } catch (e) {
      var fallback = clone(DEFAULT_GATEWAY);
      var fbDate = localDateKey();
      fallback.usage.todayDate = fbDate;
      syncUsageWindows(fallback.usage, fbDate);
      return fallback;
    }
  }
  function saveGateway(next) {
    next.schemaVersion = 3;
    next.noAccounts = Boolean(next.noAccountDiscovery);
    if (next.usage) syncUsageWindows(next.usage, localDateKey());
    ensureDefaultProviderValid(next);
    D.save(KEY_GW, JSON.stringify(next));
    emitChange(false);
    return next;
  }

  /* =========================================================================
   * 2. Orca Bots、群聊房间、Session Epoch、SOUL/MEMORY 与非阻塞审批工单
   * ========================================================================= */
  var DEFAULT_BOTS_STATE = {
    bots: [
      {
        id: 'bot-recruit-guard',
        name: '招聘值守 Bot',
        handle: '@招聘值守',
        folder: '人事与行政',
        agentRef: 'recruiter',
        status: 'running',
        privateMemory: true,
        homeRef: '$DSH_HOME/bots/bot-recruit-guard/',
        modelRouteId: 'gw-deepseek',
        schedule: '工作日 10:00 · 触发时解析当前活动 Epoch',
        worktree: '.agents/worktrees/dsh-bot-recruit',
        channels: [
          { kind: 'dingtalk', label: '钉钉 · 产品研发招聘群', mode: 'replies' },
          { kind: 'wecom', label: '企微 · 面试官提醒通道', mode: 'proactive' }
        ],
        soulRevision: 3,
        soulText: '## 职责与目标\n作为「招聘值守 Bot（SOUL）」，负责招聘流程的日常值守与协同推进，自动执行简历初筛、面试安排、邀约外发准备、进度跟踪与关键节点提醒，并在需要时提交人工确认。\n\n## 工作规则\n1. 接收并解析招聘需求（岗位、数量、要求、时间），每条候选人推荐评分必须附简历原文出处。\n2. 自动筛选候选人并给出匹配度与推荐理由；未写明指标标注「待面试核实」。\n3. 生成面试安排与外发邀约卡，涉及外部沟通或重要变更时必须通过 `bot_request_action` 提交人工确认。\n4. 持续跟踪面试反馈、推进状态，并按约定频率汇报。\n\n## 协作关系\n- 与「周会督办 Bot」协同同步招聘进展至周会。\n- 与企业微信、钉钉、日历、人才库等通道打通。\n- 如遇异常（如候选人拒绝、时间冲突），主动发起协商并给出替代方案。\n\n## 约束与边界\n- 不直接对外发送正式文件，需在人工确认后执行。\n- 涉及薪酬、offer、敏感个人信息时，必须走人工审批。\n- 遵循公司招聘合规与数据安全规范。',
        memoryMd: '# MEMORY.md — 私有工作记忆（tenant:redbear / bot-recruit-guard）\n\n- [2026-12-03] 招聘负责人周宁偏好：B 端产品岗优先筛查有「0-1 权限改造」完整上线闭环的候选人。\n- [2026-12-04] 高级产品经理二面面试官林晓每周四下午 14:00-17:00 有空。\n- [隔离声明] 本文件为 Bot 私有投影视图，不自动写入企业共享记忆。',
        lastWrittenMemoryHash: ''
      },
      {
        id: 'bot-meeting-ops',
        name: '周会督办 Bot',
        handle: '@周会督办',
        folder: '人事与行政',
        agentRef: 'secretary',
        status: 'running',
        privateMemory: true,
        homeRef: '$DSH_HOME/bots/bot-meeting-ops/',
        modelRouteId: 'gw-anthropic',
        schedule: '周会结束后 5 分钟 · 到期前 1 天 10:00 巡检',
        worktree: '',
        channels: [
          { kind: 'wecom', label: '企微 · 人事行政周会群', mode: 'replies' },
          { kind: 'badge', label: '拾音工牌录音归档 Webhook', mode: 'replies' }
        ],
        soulRevision: 2,
        soulText: '## 职责与目标\n负责例会与周会录音纪要提炼、缺项负责人补齐以及行动项到期前巡检督办，确保关键决议有闭环。\n\n## 工作规则\n1. 所有行动项必须附录音时间戳出处，缺少负责人或截止期时标为「待指派」，禁止臆造人名。\n2. 发起企微催办卡前必须经 `bot_request_action` 提交工单并等待人工批准。\n\n## 协作关系\n- 与「招聘值守 Bot」联动汇总人事行政周会重点。\n- 承接拾音工牌归档 Webhook 自动入站。\n\n## 约束与边界\n- 不向外部群静默群发催办，仅在审批通过后触发。\n- 私有备忘隔离保存，不自动外泄至公共记忆。',
        memoryMd: '# MEMORY.md — 私有工作记忆（tenant:redbear / bot-meeting-ops）\n\n- [2026-12-02] 三楼大会议室投影仪维修统一抄送行政刘洋。\n- [2026-12-04] 周五例会时间自本周起固定调整为下午三点。',
        lastWrittenMemoryHash: ''
      },
      {
        id: 'bot-mall-triage',
        name: '商城售后值守 Bot',
        handle: '@售后值守',
        folder: '商城与客诉',
        agentRef: 'mall-agent',
        status: 'waiting',
        privateMemory: true,
        homeRef: '$DSH_HOME/bots/bot-mall-triage/',
        modelRouteId: 'gw-deepseek',
        schedule: '售后工单实时入站 · 每日 17:30 客诉复盘',
        worktree: '',
        channels: [
          { kind: 'wecom', label: '企微 · 商城售后值班群', mode: 'proactive' }
        ],
        soulRevision: 4,
        soulText: '## 职责与目标\n负责商城高优售后工单的一线初判、脱敏话术拟稿与超额退赔审批流转，保证响应速度与赔付合规。\n\n## 工作规则\n1. 公开商品参数允许原文引用；内部阶梯赔付底线与成本价严禁对外输出。\n2. 现金退赔超过 100 元或主动给买家发补偿券，一律调用 `bot_request_action` 挂起待确认工单，绝不阻塞同群其他普通咨询。\n\n## 协作关系\n- 每日 17:30 向值班主管汇总当日客诉趋势与高优工单。\n\n## 约束与边界\n- 严禁未经授权承诺超额现金赔付或暴露内部成本线。',
        memoryMd: '# MEMORY.md — 私有工作记忆（tenant:redbear / bot-mall-triage）\n\n- [2026-12-03] 云感人体工学椅外箱压瘪标准首轮安抚：20 元无门槛关怀券 + 免费补寄配件。\n- [2026-12-04] 华东仓冬季大促发货时效由 24h 临时放宽至 48h。',
        lastWrittenMemoryHash: ''
      },
      {
        id: 'bot-release-watch',
        name: '变更巡检 Bot',
        handle: '@变更巡检',
        folder: '研发与运维',
        agentRef: 'policy',
        status: 'idle',
        privateMemory: true,
        homeRef: '$DSH_HOME/bots/bot-release-watch/',
        modelRouteId: 'gw-responses',
        schedule: '每 30 分钟巡检 CI 与工单变更',
        worktree: '.agents/worktrees/dsh-bot-release',
        channels: [
          { kind: 'feishu', label: '飞书 · 发布变更告警群', mode: 'replies' }
        ],
        soulRevision: 1,
        soulText: '## 职责与目标\n定时巡检仓库 diff、CI 构建状态与发布清单，第一时间预警异常并输出排障建议。\n\n## 工作规则\n1. 只读扫描仓库 diff、CI 状态与发布 checklist；代码改动必须隔离在专属 Git Worktree。\n2. 任何生产回滚、合入主干或群发变更广播必须提交 `bot_request_action` 审批工单。\n\n## 约束与边界\n- 严禁输出或上传含密钥、令牌与内网凭据的调试日志。',
        memoryMd: '# MEMORY.md — 私有工作记忆（tenant:redbear / bot-release-watch）\n\n- [2026-12-04] 严禁将含 `sk-` / `Bearer` 的调试日志同步至远端记忆熊。',
        lastWrittenMemoryHash: ''
      }
    ],
    rooms: [
      {
        id: 'room-hr-ops',
        title: '人事行政协作间',
        folder: '人事与行政',
        channelLabel: '企微 · 人事行政协作群（外部绑定）',
        externalRoomId: 'wecom:grp-hr-2026',
        members: ['bot-recruit-guard', 'bot-meeting-ops'],
        primaryBotId: 'bot-recruit-guard',
        speakOrder: 'ordered',
        maxRounds: 3,
        tokenBudget: 20000,
        usedTokens: 3420,
        lastStopReason: 'completed',
        messages: [
          {
            id: 'msg-hr-1',
            role: 'user',
            author: '你（负责人）',
            time: '10:02',
            epochNo: 2,
            sessionId: 'bot-ep-hr-002',
            text: '汇总今天高级产品经理初筛推荐，并把周五例会缺失负责人的两项督办发给周宁确认。'
          },
          {
            id: 'msg-hr-2',
            role: 'bot',
            botId: 'bot-recruit-guard',
            author: '招聘值守 Bot',
            handle: '@招聘值守',
            time: '10:02',
            epochNo: 2,
            sessionId: 'bot-ep-hr-002',
            soulRevision: 3,
            routeLabel: 'gw-deepseek · framed-json-v1',
            tokens: 1680,
            text: '已完成 18 份简历初筛（依据 JD v3 权重）：推荐赵明（92分，含 B 端权限改造闭环出处）、许宁（87分）进入一面；涉及向钉钉招聘群外发面试排期，已调用 `bot_request_action` 生成审批工单，当前会话锁已释放，可继续处理其他消息。',
            ticketId: 'tk-bot-hr-001'
          },
          {
            id: 'msg-hr-3',
            role: 'bot',
            botId: 'bot-meeting-ops',
            author: '周会督办 Bot',
            handle: '@周会督办',
            time: '10:03',
            epochNo: 2,
            sessionId: 'bot-ep-hr-002',
            soulRevision: 2,
            routeLabel: 'gw-anthropic · pi-ai',
            tokens: 1740,
            text: '已衔接周会录音（[08:12]、[14:40]）：三楼会议室设备清单与入职指引更新仍缺负责人。已按发言顺序收口（本轮 2/3 轮，累计 3,420 / 20,000 tokens），未触发群聊循环。'
          }
        ]
      },
      {
        id: 'room-mall-duty',
        title: '商城高优客诉值班室',
        folder: '商城与客诉',
        channelLabel: '企微 · 商城售后值班群（外部绑定）',
        externalRoomId: 'wecom:grp-mall-vip',
        members: ['bot-mall-triage', 'bot-meeting-ops'],
        primaryBotId: 'bot-mall-triage',
        speakOrder: 'mention',
        maxRounds: 3,
        tokenBudget: 20000,
        usedTokens: 2150,
        lastStopReason: 'completed',
        messages: [
          {
            id: 'msg-mall-1',
            role: 'user',
            author: '企微入站 · 客服小陈',
            time: '11:18',
            epochNo: 1,
            sessionId: 'bot-ep-mall-001',
            text: '@售后值守 订单 #M20261204 买家反馈椅背刮花要求 150 元现金赔付，请先拟定脱敏回复并申请超额赔付确认。'
          },
          {
            id: 'msg-mall-2',
            role: 'bot',
            botId: 'bot-mall-triage',
            author: '商城售后值守 Bot',
            handle: '@售后值守',
            time: '11:18',
            epochNo: 1,
            sessionId: 'bot-ep-mall-001',
            soulRevision: 4,
            routeLabel: 'gw-deepseek · framed-json-v1',
            tokens: 2150,
            text: '已触发内部底线脱敏拦截（屏蔽成本价与最高赔付比例），因 150 元超过 100 元自动放行阈值，已通过 `bot_request_action` 提交工单 `tk-bot-mall-002` 至「待我确认」，同时执行 `concludeTurn()` 释放值班室锁，群内其余普通咨询可照常响应。',
            ticketId: 'tk-bot-mall-002'
          }
        ]
      },
      {
        id: 'room-release-ops',
        title: '研发变更巡检室',
        folder: '研发与运维',
        channelLabel: '飞书 · 发布变更告警群（外部绑定）',
        externalRoomId: 'feishu:oc-rel-009',
        members: ['bot-release-watch'],
        primaryBotId: 'bot-release-watch',
        speakOrder: 'ordered',
        maxRounds: 3,
        tokenBudget: 20000,
        usedTokens: 980,
        lastStopReason: 'completed',
        messages: [
          {
            id: 'msg-rel-1',
            role: 'bot',
            botId: 'bot-release-watch',
            author: '变更巡检 Bot',
            handle: '@变更巡检',
            time: '12:00',
            epochNo: 1,
            sessionId: 'bot-ep-rel-001',
            soulRevision: 1,
            routeLabel: 'gw-responses · pi-ai',
            tokens: 980,
            text: '定时巡检完成（Worktree `.agents/worktrees/dsh-bot-release`）：近 30 分钟无失败 CI，本地记忆 Outbox 0 条阻塞。'
          }
        ]
      }
    ],
    epochs: [
      { botId: 'bot-recruit-guard', roomId: 'room-hr-ops', epochNo: 1, sessionId: 'bot-ep-hr-001', state: 'rotated', openedAt: '昨天 09:30', closedAt: '今天 09:00', turnCount: 14, summary: '昨日招聘初筛与 JD 权重对齐（已轮转归档，不污染最近会话）' },
      { botId: 'bot-recruit-guard', roomId: 'room-hr-ops', epochNo: 2, sessionId: 'bot-ep-hr-002', state: 'active', openedAt: '今天 09:00', closedAt: '', turnCount: 3, summary: '今日高优产品岗初筛与跨 Bot 协同' },
      { botId: 'bot-mall-triage', roomId: 'room-mall-duty', epochNo: 1, sessionId: 'bot-ep-mall-001', state: 'active', openedAt: '今天 08:30', closedAt: '', turnCount: 2, summary: '大促期间高优售后脱敏值守' },
      { botId: 'bot-release-watch', roomId: 'room-release-ops', epochNo: 1, sessionId: 'bot-ep-rel-001', state: 'active', openedAt: '今天 08:00', closedAt: '', turnCount: 1, summary: '定时 CI 与网关健康巡检' }
    ],
    tickets: [
      {
        id: 'tk-bot-hr-001',
        callId: 'call-hr-001',
        botId: 'bot-recruit-guard',
        botName: '招聘值守 Bot',
        agentRef: 'recruiter',
        roomId: 'room-hr-ops',
        roomTitle: '人事行政协作间',
        sourceSessionId: 'bot-ep-hr-002',
        sourceEpochNo: 2,
        action: 'im.send_card',
        target: '钉钉 · 产品研发招聘群',
        title: '[Bot工单] 外发面试邀约卡（2 位初筛候选人）',
        summary: '招聘值守 Bot 通过 bot_request_action 提交外发申请（已释放群聊锁，不阻塞后续消息）',
        args: { channel: 'dingtalk', group: '产品研发招聘群', candidates: ['赵明 (92分)', '许宁 (87分)'], redacted: true },
        state: 'pending',
        createdAt: '10:02',
        decidedBy: '',
        decisionAt: '',
        decisionNote: '',
        executionKey: '',
        resultRef: ''
      },
      {
        id: 'tk-bot-mall-002',
        callId: 'call-mall-002',
        botId: 'bot-mall-triage',
        botName: '商城售后值守 Bot',
        agentRef: 'mall-agent',
        roomId: 'room-mall-duty',
        roomTitle: '商城高优客诉值班室',
        sourceSessionId: 'bot-ep-mall-001',
        sourceEpochNo: 1,
        action: 'refund.issue_compensation',
        target: '企微 · 商城售后值班群 / 订单 #M20261204',
        title: '[Bot工单] 订单 #M20261204 超额 150 元赔付方案与脱敏回复外发',
        summary: '商城售后值守 Bot 已拦截内部成本底线词，需主管拍板超额补偿后回传执行回执',
        args: { orderId: 'M20261204', amountYuan: 150, draft: '为您申请 150 元专项关怀补贴并免费补寄扶手配件', redactionChecked: true },
        state: 'pending',
        createdAt: '11:18',
        decidedBy: '',
        decisionAt: '',
        decisionNote: '',
        executionKey: '',
        resultRef: ''
      }
    ]
  };

  DEFAULT_BOTS_STATE.bots.forEach(function (b) {
    b.lastWrittenMemoryHash = shortHash(b.memoryMd);
  });

  function loadBotsState() {
    try {
      var raw = D.read(KEY_BOTS, '');
      if (!raw) {
        var freshDefault = clone(DEFAULT_BOTS_STATE);
        freshDefault.storeGen = '';
        return freshDefault;
      }
      var parsed = JSON.parse(raw);
      return {
        storeGen: typeof parsed.storeGen === 'string' ? parsed.storeGen : '',
        bots: Array.isArray(parsed.bots) && parsed.bots.length ? parsed.bots : clone(DEFAULT_BOTS_STATE.bots),
        rooms: Array.isArray(parsed.rooms) && parsed.rooms.length ? parsed.rooms : clone(DEFAULT_BOTS_STATE.rooms),
        epochs: Array.isArray(parsed.epochs) && parsed.epochs.length ? parsed.epochs : clone(DEFAULT_BOTS_STATE.epochs),
        tickets: Array.isArray(parsed.tickets) ? parsed.tickets : clone(DEFAULT_BOTS_STATE.tickets)
      };
    } catch (e) {
      var fallbackDefault = clone(DEFAULT_BOTS_STATE);
      fallbackDefault.storeGen = '';
      return fallbackDefault;
    }
  }
  function trySaveBotsState(next, syncWorkbench) {
    if (!next.storeGen) next.storeGen = uniqueId('gen');
    var ok = D.save(KEY_BOTS, JSON.stringify(next));
    if (!ok) return false;
    emitChange(Boolean(syncWorkbench));
    return true;
  }
  function saveBotsState(next, syncWorkbench) {
    trySaveBotsState(next, syncWorkbench);
    return next;
  }

  /* =========================================================================
   * 3. Local-First 混合记忆引擎（独立 node:sqlite WAL + RedactionGate + MemoryBear 异步 Outbox）
   * ========================================================================= */
  var DEFAULT_HYBRID_MEM = {
    remoteOnline: true,
    idempotencyUpgrade: false,
    policyVersion: 'redact-v2.4',
    lastSyncAt: '13:28',
    items: [
      {
        id: 'hm-01',
        scopeKind: 'workspace',
        scopeId: '人事行政与商城试点',
        layer: 'org',
        syncTier: 'synced',
        source: 'DSH 会话（memory-autosave）',
        redactedText: '报销制度要求发票抬头必须为红熊科技，差旅住宿一线城市上限 600 元/晚。',
        createdAt: '今天 09:40',
        taskId: 'mb-task-88412a',
        policyVersion: 'redact-v2.4'
      },
      {
        id: 'hm-02',
        scopeKind: 'workspace',
        scopeId: '人事行政与商城试点',
        layer: 'project',
        syncTier: 'synced',
        source: '网关 Hook（dsh-ingest.hooks.ts）',
        redactedText: '红熊科技 Q4 产品经理面试二面统一安排在周四下午，优先考察权限系统 0-1 落地案例。',
        createdAt: '今天 10:22',
        taskId: 'mb-task-88429f',
        policyVersion: 'redact-v2.4'
      },
      {
        id: 'hm-03',
        scopeKind: 'personal',
        scopeId: 'local',
        layer: 'personal',
        syncTier: 'pending',
        source: 'DSH 会话（本地 L0 缓冲）',
        redactedText: '周五例会改到下午三点，三楼投影仪报修通知已脱敏联系人手机 138****5678。',
        createdAt: '刚刚 13:25',
        taskId: '',
        policyVersion: 'redact-v2.4'
      },
      {
        id: 'hm-04',
        scopeKind: 'personal',
        scopeId: 'local',
        layer: 'personal',
        syncTier: 'uncertain',
        source: '网关 Hook（dsh-ingest.hooks.ts）',
        redactedText: '商城华东仓大促发货时效由 24 小时临时调整为 48 小时，售后客服口径同步更新。',
        createdAt: '今天 12:51',
        taskId: '',
        policyVersion: 'redact-v2.4'
      },
      {
        id: 'hm-05',
        scopeKind: 'bot',
        scopeId: 'bot-recruit-guard',
        layer: 'personal',
        syncTier: 'local-only',
        source: 'Bot 私有 MEMORY.md（不自动上云）',
        redactedText: '[Bot私有 · bot-recruit-guard] 招聘负责人周宁偏好先看候选人 B 端实战产出再看学历背景。',
        createdAt: '今天 11:05',
        taskId: '',
        policyVersion: 'redact-v2.4'
      },
      {
        id: 'hm-06',
        scopeKind: 'personal',
        scopeId: 'local',
        layer: 'personal',
        syncTier: 'local-only',
        source: 'RedactionGate 拦截审计',
        redactedText: '[已拦截出云 · 命中 SEC-KEY-BLOCK] 检测到疑似上游 API Key 前缀 sk-***，已阻断明文落盘与远端上传。',
        createdAt: '今天 11:42',
        taskId: '',
        policyVersion: 'redact-v2.4',
        blockedReason: 'secret'
      }
    ],
    outbox: [
      {
        id: 'ob-101',
        itemId: 'hm-03',
        idempotencyKey: 'idem-wk-20261204-003',
        scopeLabel: '个人记忆 (personal)',
        preview: '周五例会改到下午三点，三楼投影仪报修通知已脱敏联系人手机 138****5678。',
        state: 'pending',
        attempts: 0,
        nextAt: '待下批推送',
        receiptTaskId: '',
        lastError: '',
        policyVersion: 'redact-v2.4',
        updatedAt: '13:25'
      },
      {
        id: 'ob-102',
        itemId: 'hm-04',
        idempotencyKey: 'idem-gw-20261204-004',
        scopeLabel: '个人记忆 (personal)',
        preview: '商城华东仓大促发货时效由 24 小时临时调整为 48 小时，售后客服口径同步更新。',
        state: 'uncertain',
        attempts: 1,
        nextAt: '已停止自动重试（须人工核对或启用 Idempotency-Key）',
        receiptTaskId: '',
        lastError: 'POST /v1/memory/write 发包后读响应超时（8000ms），旧服务端非幂等禁止自动重发',
        policyVersion: 'redact-v2.4',
        updatedAt: '12:51'
      },
      {
        id: 'ob-100',
        itemId: 'hm-01',
        idempotencyKey: 'idem-wk-20261204-001',
        scopeLabel: '工作区记忆 (workspace)',
        preview: '报销制度要求发票抬头必须为红熊科技，差旅住宿一线城市上限 600 元/晚。',
        state: 'acked',
        attempts: 1,
        nextAt: '远端已受理（单值 data.task_id 兼容解码）',
        receiptTaskId: 'mb-task-88412a',
        lastError: '',
        policyVersion: 'redact-v2.4',
        updatedAt: '09:40'
      }
    ]
  };

  function loadHybridMem() {
    try {
      var raw = D.read(KEY_MEM, '');
      if (!raw) return clone(DEFAULT_HYBRID_MEM);
      var parsed = JSON.parse(raw);
      return {
        remoteOnline: typeof parsed.remoteOnline === 'boolean' ? parsed.remoteOnline : true,
        idempotencyUpgrade: Boolean(parsed.idempotencyUpgrade),
        policyVersion: parsed.policyVersion || 'redact-v2.4',
        lastSyncAt: parsed.lastSyncAt || '13:28',
        items: Array.isArray(parsed.items) && parsed.items.length ? parsed.items : clone(DEFAULT_HYBRID_MEM.items),
        outbox: Array.isArray(parsed.outbox) ? parsed.outbox : clone(DEFAULT_HYBRID_MEM.outbox)
      };
    } catch (e) {
      return clone(DEFAULT_HYBRID_MEM);
    }
  }
  function saveHybridMem(next) {
    D.save(KEY_MEM, JSON.stringify(next));
    emitChange(false);
    return next;
  }

  function runRedactionGate(rawText) {
    var text = String(rawText || '').trim();
    if (!text) return { ok: false, reason: 'empty', rules: ['EMPTY'], redactedText: '' };
    var secretPatterns = [
      { re: /\bsk-[A-Za-z0-9_-]{6,}\b/i, rule: 'SEC-OPENAI-SK' },
      { re: /\bghp_[A-Za-z0-9]{6,}\b/i, rule: 'SEC-GITHUB-PAT' },
      { re: /\bBearer\s+[A-Za-z0-9._-]{8,}\b/i, rule: 'SEC-BEARER-TOKEN' },
      { re: /\bAKIA[0-9A-Z]{8,}\b/, rule: 'SEC-AWS-KEY' },
      { re: /(API_KEY|SECRET|PASSWORD)\s*[:=]\s*\S+/i, rule: 'SEC-ENV-CREDENTIAL' }
    ];
    for (var i = 0; i < secretPatterns.length; i++) {
      if (secretPatterns[i].re.test(text)) {
        return {
          ok: false,
          reason: 'secret',
          rules: [secretPatterns[i].rule],
          redactedText: '[已拦截出云 · 命中 ' + secretPatterns[i].rule + '] 检测到高危密钥/凭据，Fail-Closed 阻断明文落盘与上传'
        };
      }
    }
    var rules = [];
    var out = text;
    if (/1[3-9]\d{9}/.test(out)) {
      out = out.replace(/(1[3-9]\d)\d{4}(\d{4})/g, '$1****$2');
      rules.push('PII-PHONE');
    }
    if (/\b\d{17}[\dXx]\b/.test(out)) {
      out = out.replace(/\b(\d{4})\d{10}(\d{3}[\dXx])\b/g, '$1**********$2');
      rules.push('PII-IDCARD');
    }
    if (/\b(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b/.test(out)) {
      out = out.replace(/\b(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b/g, '[内网IP已脱敏]');
      rules.push('NET-PRIVATE-IP');
    }
    if (/\/Users\/[^\s，。；]+/.test(out)) {
      out = out.replace(/\/Users\/[^\s，。；]+/g, '[本机路径已脱敏]');
      rules.push('PATH-LOCAL-HOME');
    }
    if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(out)) {
      out = out.replace(/([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*(@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g, '$1***$2');
      rules.push('PII-EMAIL');
    }
    return {
      ok: true,
      masked: rules.length > 0,
      rules: rules,
      redactedText: out
    };
  }

  /* =========================================================================
   * 公开 API：window.DSH_V4
   * ========================================================================= */
  var api = {
    gateway: {
      PROVIDER_PRESETS: PROVIDER_PRESETS,
      AGENT_TEMPLATES: AGENT_TEMPLATES,
      get: loadGateway,
      parseSmartPaste: parseSmartPaste,
      buildAgentConfigSnippet: function (agent) {
        return buildAgentConfigSnippet(agent, loadGateway());
      },
      listAllModels: function () {
        var cur = loadGateway();
        var list = [];
        (cur.providers || []).forEach(function (p) {
          if (p.enabled === false) return;
          (p.models || []).forEach(function (m) {
            list.push({
              ref: p.id + '/' + m,
              providerId: p.id,
              providerName: p.name,
              modelId: m,
              label: m + '（' + p.name + '）'
            });
          });
        });
        return list;
      },
      update: function (patch) {
        var cur = loadGateway();
        return saveGateway(Object.assign({}, cur, patch || {}));
      },
      toggleEnabled: function (nextBool) {
        var cur = loadGateway();
        var on = typeof nextBool === 'boolean' ? nextBool : !cur.enabled;
        cur.enabled = on;
        cur.state = on ? (cur.mode === 'attached' ? 'attached' : 'running') : 'stopped';
        cur.lastError = '';
        cur.lastProbeMs = on ? 14 : 0;
        cur.lastProbeAt = on ? (nowTime() + ' · GET / HTTP 200 (14ms)') : (nowTime() + ' · 已停止，模型回落直连');
        return saveGateway(cur);
      },
      toggleNoAccounts: function (nextBool) {
        var cur = loadGateway();
        var nextVal = typeof nextBool === 'boolean' ? nextBool : !cur.noAccountDiscovery;
        cur.noAccountDiscovery = nextVal;
        cur.noAccounts = nextVal;
        return saveGateway(cur);
      },
      toggleMode: function (mode) {
        var cur = loadGateway();
        cur.mode = mode === 'attached' ? 'attached' : 'managed';
        if (cur.enabled && cur.state !== 'unavailable') {
          cur.state = cur.mode === 'attached' ? 'attached' : 'running';
        }
        return saveGateway(cur);
      },
      toggleHookIngest: function (nextBool) {
        var cur = loadGateway();
        cur.hookIngestEnabled = typeof nextBool === 'boolean' ? nextBool : !cur.hookIngestEnabled;
        return saveGateway(cur);
      },
      probe: function () {
        var cur = loadGateway();
        if (!cur.enabled) {
          cur.state = 'stopped';
          cur.lastProbeMs = 0;
          cur.lastProbeAt = nowTime() + ' · 网关未启动';
          cur.lastError = '';
        } else {
          cur.state = cur.mode === 'attached' ? 'attached' : 'running';
          cur.lastProbeMs = 14;
          cur.lastProbeAt = nowTime() + ' · GET / HTTP 200 (14ms) · ' + (cur.providers ? cur.providers.length : 0) + ' 个供应商就绪';
          cur.lastError = '';
          cur.routes = (cur.routes || []).map(function (r) { return Object.assign({}, r, { healthy: true }); });
        }
        return saveGateway(cur);
      },
      simulateConflict: function () {
        var cur = loadGateway();
        cur.state = 'unavailable';
        cur.lastProbeMs = 0;
        cur.lastError = '端口 ' + (cur.port || 3425) + ' 被其他本地进程占用（GET / 身份校验不匹配），已 fail loud 且未误杀陌生进程，模型自动回落直连';
        cur.lastProbeAt = nowTime() + ' · 探活失败（已回落直连）';
        return saveGateway(cur);
      },
      /* ---- 1. 供应商列表（多 Key 池、优先级排序、批量测活、协议探测与高级折叠） ---- */
      hasCustomAdvanced: hasCustomAdvanced,
      isFailingKey: isFailingKey,
      toggleHideAccounts: function () {
        var cur = loadGateway();
        cur.hideAccounts = !cur.hideAccounts;
        return saveGateway(cur);
      },
      dismissDiscoveredLocal: function () {
        var cur = loadGateway();
        cur.discoveredImportsDismissed = true;
        return saveGateway(cur);
      },
      importDiscoveredLocal: function () {
        var cur = loadGateway();
        cur.discoveredImportsDismissed = true;
        var added = [];
        var candidates = [
          {
            id: 'deepseek-imported',
            name: 'DeepSeek 官方（本机导入）',
            kind: 'vendor',
            billingType: 'payg',
            protocol: 'OpenAI 兼容',
            baseURL: 'https://api.deepseek.com/v1',
            models: ['deepseek-v4-pro', 'deepseek-chat', 'deepseek-reasoner'],
            apiKey: 'sk-ds-local98a2f4c1'
          },
          {
            id: 'anthropic-imported',
            name: 'Anthropic（本机导入）',
            kind: 'vendor',
            billingType: 'payg',
            protocol: 'Anthropic',
            baseURL: 'https://api.anthropic.com',
            models: ['claude-sonnet-5', 'claude-opus-4-6'],
            apiKey: 'sk-ant-local72c9e8b3'
          }
        ];
        candidates.forEach(function (c) {
          if (cur.providers.some(function (p) { return p.id === c.id || p.baseURL === c.baseURL; })) return;
          var keyObj = buildKeyEntry(c.apiKey, 0, 'any');
          var prov = {
            id: c.id,
            name: c.name,
            kind: c.kind,
            billingType: c.billingType,
            region: '',
            builtin: false,
            isDefault: false,
            enabled: true,
            sourceLabel: '从本机工具配置导入',
            protocol: c.protocol,
            baseURL: c.baseURL,
            models: c.models,
            defaultModel: c.models[0],
            modelHealth: {},
            keys: [keyObj],
            advanced: clone(DEFAULT_PROVIDER_ADVANCED),
            status: 'connected',
            latencyMs: 195,
            apiKeyMasked: keyObj.masked,
            note: '自动导入自本机 CLI 凭据'
          };
          cur.providers.push(prov);
          added.push(prov);
        });
        saveGateway(cur);
        return { ok: true, count: added.length, providers: added };
      },
      addProvider: function (opts) {
        opts = opts || {};
        var name = String(opts.name || '').trim();
        if (!name) return { ok: false, message: '请填写供应商名称' };
        var cur = loadGateway();
        var baseURL = String(opts.baseURL || '').trim() || 'https://api.example.com/v1';
        var protocol = String(opts.protocol || 'OpenAI 兼容').trim() || 'OpenAI 兼容';
        var models = Array.isArray(opts.models)
          ? opts.models.map(function (s) { return String(s || '').trim(); }).filter(Boolean)
          : [];
        if (!models.length) {
          models = String(opts.modelsText || opts.model || 'custom-model').split(/[,，\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
        }
        if (!models.length) models = ['custom-model'];

        var rawKeyText = String(opts.apiKey || '').trim();
        var rawKeys = rawKeyText ? rawKeyText.split(/[\n,，]+/).map(function (s) { return s.trim(); }).filter(Boolean) : [];
        var isSub = opts.kind === 'subscription' || opts.billingType === 'plan';
        var isLocalUrl = isLocalEndpointUrl(baseURL, name);
        var isLocal = !isSub && (
          opts.billingType === 'local' ||
          (opts.kind === 'local' && opts.billingType !== 'payg') ||
          (opts.kind !== 'custom' && opts.billingType !== 'payg' && isLocalUrl)
        );
        var kind = isSub
          ? 'subscription'
          : (isLocal ? 'local' : (opts.kind === 'relay' ? 'relay' : (opts.kind === 'custom' ? 'custom' : 'vendor')));
        var billingType = isSub ? 'plan' : (isLocal ? 'local' : 'payg');

        var slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom';
        var id = slug;
        while (cur.providers.some(function (p) { return p.id === id; })) {
          id = slug + '-' + uniqueId('p').slice(-4);
        }

        var keys = [];
        if (isSub) {
          keys.push({
            id: ensureUniqueKeyId('acct-' + makeKeyFingerprint(id + Date.now()), keys),
            label: '主订阅账号',
            masked: rawKeyText || (name + ' · OAuth 已登录'),
            protocol: 'any',
            status: 'ok',
            restNote: '',
            pausedUntil: '',
            pausedUntilTs: 0,
            pausedByUser: false,
            weight: 1,
            enabled: true
          });
        } else if (!isLocal) {
          if (rawKeys.length) {
            rawKeys.forEach(function (k, idx) { keys.push(buildKeyEntry(k, idx, 'any', keys)); });
          } else {
            keys.push(buildKeyEntry('', 0, 'any', keys));
          }
        } else if (rawKeys.length) {
          rawKeys.forEach(function (k, idx) { keys.push(buildKeyEntry(k, idx, 'any', keys)); });
        }

        var prov = {
          id: id,
          name: name,
          kind: kind,
          billingType: billingType,
          region: String(opts.region || ''),
          builtin: false,
          isDefault: false,
          enabled: true,
          sourceLabel: isSub ? '订阅账号 · 免 Key' : (isLocal ? '本机服务 · 免 Key' : (kind === 'relay' ? '聚合中转站' : '自定义供应商')),
          protocol: protocol,
          baseURL: baseURL,
          models: models,
          defaultModel: models[0],
          modelHealth: {},
          keys: keys,
          advanced: clone(DEFAULT_PROVIDER_ADVANCED),
          status: 'connected',
          latencyMs: isLocal ? 42 : (isSub ? 210 : 220),
          apiKeyMasked: '',
          note: isSub ? '订阅额度自动调度' : (isLocal ? '本机推理服务' : 'API Key 凭据池')
        };
        prov.apiKeyMasked = summarizeProviderKeys(prov);
        cur.providers.push(prov);
        saveGateway(cur);
        return { ok: true, provider: prov, keyCount: keys.length };
      },
      updateProvider: function (providerId, patch) {
        patch = patch || {};
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov) return { ok: false };
        if (!prov.builtin && typeof patch.name === 'string' && patch.name.trim()) prov.name = patch.name.trim();
        if (!prov.builtin && typeof patch.baseURL === 'string' && patch.baseURL.trim()) prov.baseURL = patch.baseURL.trim();
        if (!prov.builtin && typeof patch.protocol === 'string' && patch.protocol.trim()) prov.protocol = patch.protocol.trim();
        if (!prov.builtin && typeof patch.region === 'string') prov.region = patch.region;
        var modelsUpdated = false;
        if (typeof patch.modelsText === 'string' && patch.modelsText.trim()) {
          var seen = Object.create(null);
          var nextModels = patch.modelsText.split(/[,，\n]+/).map(function (s) { return s.trim(); }).filter(function (s) {
            if (!s || seen[s]) return false;
            seen[s] = true;
            return true;
          });
          if (nextModels.length) {
            prov.models = nextModels;
            modelsUpdated = true;
            if (nextModels.indexOf(prov.defaultModel) < 0) prov.defaultModel = nextModels[0];
          }
        }
        if (typeof patch.defaultModel === 'string' && patch.defaultModel.trim()) {
          var reqDef = patch.defaultModel.trim();
          if (prov.models.indexOf(reqDef) >= 0) {
            prov.defaultModel = reqDef;
          } else if (!modelsUpdated) {
            prov.defaultModel = reqDef;
            prov.models.unshift(reqDef);
          } else {
            prov.defaultModel = prov.models[0];
          }
        }
        if (!prov.builtin && typeof patch.apiKey === 'string' && patch.apiKey.trim()) {
          var extraKeys = patch.apiKey.split(/[\n,，]+/).map(function (s) { return s.trim(); }).filter(Boolean);
          if (!Array.isArray(prov.keys)) prov.keys = [];
          extraKeys.forEach(function (k) {
            prov.keys.push(buildKeyEntry(k, prov.keys.length, 'any', prov.keys));
          });
          prov.apiKeyMasked = summarizeProviderKeys(prov);
        }
        saveGateway(cur);
        return { ok: true, provider: prov };
      },
      moveProvider: function (providerId, direction) {
        var cur = loadGateway();
        var enabledList = cur.providers.filter(function (p) { return p.enabled !== false; });
        var disabledList = cur.providers.filter(function (p) { return p.enabled === false; });
        var idx = enabledList.findIndex(function (p) { return p.id === providerId; });
        var nextIdx = idx + (direction < 0 ? -1 : 1);
        if (idx < 0 || nextIdx < 0 || nextIdx >= enabledList.length) return { ok: false };
        var tmp = enabledList[idx];
        enabledList[idx] = enabledList[nextIdx];
        enabledList[nextIdx] = tmp;
        cur.providers = enabledList.concat(disabledList);
        saveGateway(cur);
        return { ok: true, provider: tmp };
      },
      detectProviderProtocols: function (providerId) {
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov) return { ok: false };
        var url = String(prov.baseURL || '').trim().replace(/\/+$/, '');
        var detected = 'OpenAI 兼容';
        if (/anthropic\.com/i.test(url)) detected = 'Anthropic';
        else if (/generativelanguage\.googleapis\.com/i.test(url)) detected = 'Gemini 原生';
        else if (/openai\.com/i.test(url)) detected = 'OpenAI Responses / Chat';
        else if (/localhost:11434|localhost:1234/i.test(url)) detected = 'OpenAI 兼容（本机）';
        else detected = 'OpenAI 兼容 / Anthropic';
        if (!prov.builtin) {
          if (url && !/\/v1(beta)?$|\/v[234]$|anthropic\.com$/i.test(url)) {
            prov.baseURL = url + '/v1';
          }
          prov.protocol = detected;
        }
        saveGateway(cur);
        return { ok: true, provider: prov, protocol: detected };
      },
      fetchProviderModels: function (providerId) {
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov) return { ok: false };
        var extras = prov.kind === 'local'
          ? ['qwen3-coder', 'deepseek-r1-local', 'llama-4-scout']
          : (prov.protocol.indexOf('Anthropic') >= 0
              ? ['claude-sonnet-5', 'claude-opus-4-6']
              : (prov.protocol.indexOf('Gemini') >= 0
                  ? ['gemini-3-pro', 'gemini-2.5-flash']
                  : ['deepseek-v4-pro', 'gpt-5.4-mini']));
        var seen = Object.create(null);
        var next = [];
        (prov.models || []).concat(extras).forEach(function (m) {
          if (m && !seen[m]) { seen[m] = true; next.push(m); }
        });
        prov.models = next;
        saveGateway(cur);
        return { ok: true, provider: prov, count: next.length };
      },
      testProviderModels: function (providerId, candidateModels) {
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov) return { ok: false };
        if (prov.enabled === false) return { ok: false, message: '该供应商已停用，请先启用后再批量测活' };
        var targetModels = (Array.isArray(candidateModels) && candidateModels.length)
          ? candidateModels.map(function (s) { return String(s || '').trim(); }).filter(Boolean)
          : (prov.models || []);
        var health = Object.create(null);
        var okCount = 0;
        var failCount = 0;
        var seen = Object.create(null);
        targetModels.forEach(function (m) {
          if (!m || seen[m]) return;
          seen[m] = true;
          var isBad = /deprecated|invalid|broken|offline|404/i.test(m);
          health[m] = isBad ? 'failed' : 'ok';
          if (isBad) failCount += 1;
          else okCount += 1;
        });
        prov.modelHealth = health;
        if (Array.isArray(prov.keys)) {
          prov.keys.forEach(function (k) {
            if (k && k.invalidHint) {
              k.status = 'failed';
              k.enabled = false;
              k.restNote = '鉴权失败 (401)';
            }
          });
        }
        prov.status = 'connected';
        prov.latencyMs = prov.builtin ? 178 : (prov.kind === 'local' ? 38 : 210);
        recordGatewayUsageCall(cur, {
          agentName: '批量测活',
          providerId: prov.id,
          providerName: prov.name,
          modelName: prov.defaultModel || (prov.models && prov.models[0]) || 'default',
          inputTokens: 120,
          outputTokens: 32,
          latencyMs: prov.latencyMs,
          costCny: 0.00
        });
        saveGateway(cur);
        return { ok: true, provider: prov, okCount: okCount, failCount: failCount };
      },
      keepWorkingModelsOnly: function (providerId) {
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov) return { ok: false };
        var health = prov.modelHealth || {};
        var working = (prov.models || []).filter(function (m) {
          return !(Object.prototype.hasOwnProperty.call(health, m) && health[m] === 'failed');
        });
        if (!working.length) return { ok: false, message: '暂无可用模型，请先检查配置或重新拉取模型列表' };
        var removed = (prov.models || []).length - working.length;
        prov.models = working;
        if (working.indexOf(prov.defaultModel) < 0) prov.defaultModel = working[0];
        saveGateway(cur);
        return { ok: true, provider: prov, removed: removed };
      },
      toggleProviderModel: function (providerId, modelName) {
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov || !modelName) return { ok: false };
        var idx = (prov.models || []).indexOf(modelName);
        if (idx >= 0) {
          if (prov.models.length <= 1) return { ok: false, message: '每个供应商至少保留 1 个启用模型' };
          prov.models.splice(idx, 1);
          if (prov.defaultModel === modelName) prov.defaultModel = prov.models[0];
        } else {
          prov.models.push(modelName);
        }
        saveGateway(cur);
        return { ok: true, provider: prov };
      },
      addProviderKeys: function (providerId, rawKeysText, protocol) {
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov || prov.builtin) return { ok: false };
        var items = String(rawKeysText || '').split(/[\n,，]+/).map(function (s) { return s.trim(); }).filter(Boolean);
        if (!items.length) return { ok: false, message: '请输入至少一条 API Key 或账号标识' };
        if (!Array.isArray(prov.keys)) prov.keys = [];
        items.forEach(function (k) {
          if (prov.kind === 'subscription') {
            prov.keys.push({
              id: ensureUniqueKeyId('acct-' + makeKeyFingerprint(k + prov.keys.length), prov.keys),
              label: '账号 #' + (prov.keys.length + 1),
              masked: k,
              protocol: 'any',
              status: 'ok',
              restNote: '',
              pausedUntil: '',
              pausedUntilTs: 0,
              pausedByUser: false,
              weight: 1,
              enabled: true
            });
          } else {
            prov.keys.push(buildKeyEntry(k, prov.keys.length, protocol || 'any', prov.keys));
          }
        });
        prov.apiKeyMasked = summarizeProviderKeys(prov);
        saveGateway(cur);
        return { ok: true, provider: prov, added: items.length };
      },
      makeKeyFirst: function (providerId, keyId) {
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov || !Array.isArray(prov.keys)) return { ok: false };
        var idx = prov.keys.findIndex(function (k) { return k.id === keyId; });
        if (idx <= 0) return { ok: true, provider: prov };
        var picked = prov.keys.splice(idx, 1)[0];
        prov.keys.unshift(picked);
        prov.apiKeyMasked = summarizeProviderKeys(prov);
        saveGateway(cur);
        return { ok: true, provider: prov };
      },
      unrestKey: function (providerId, keyId) {
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov || !Array.isArray(prov.keys)) return { ok: false };
        var k = prov.keys.find(function (x) { return x.id === keyId; });
        if (!k) return { ok: false };
        k.status = 'ok';
        k.enabled = true;
        k.restNote = '';
        k.pausedUntil = '';
        k.pausedUntilTs = 0;
        k.pausedByUser = false;
        saveGateway(cur);
        return { ok: true, provider: prov, key: k };
      },
      pauseKey: function (providerId, keyId, mode) {
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov || !Array.isArray(prov.keys)) return { ok: false };
        var k = prov.keys.find(function (x) { return x.id === keyId; });
        if (!k) return { ok: false };
        if (mode === 'on' || (mode !== '1h' && mode !== '1d' && k.enabled === false)) {
          k.enabled = true;
          k.status = 'ok';
          k.pausedUntil = '';
          k.pausedUntilTs = 0;
          k.pausedByUser = false;
          k.restNote = '';
        } else if (mode === '1h') {
          k.enabled = false;
          k.status = 'resting';
          k.pausedByUser = true;
          k.pausedUntilTs = Date.now() + 60 * 60 * 1000;
          k.pausedUntil = '1 小时后自动恢复';
          k.restNote = '定时暂停 · 1h';
        } else if (mode === '1d') {
          k.enabled = false;
          k.status = 'resting';
          k.pausedByUser = true;
          k.pausedUntilTs = Date.now() + 24 * 60 * 60 * 1000;
          k.pausedUntil = '24 小时后自动恢复';
          k.restNote = '定时暂停 · 1d';
        } else {
          k.enabled = false;
          k.status = 'disabled';
          k.pausedByUser = true;
          k.pausedUntil = '';
          k.pausedUntilTs = 0;
          k.restNote = '手动停用';
        }
        saveGateway(cur);
        return { ok: true, provider: prov, key: k };
      },
      setKeyProtocol: function (providerId, keyId, protocol) {
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov || !Array.isArray(prov.keys)) return { ok: false };
        var k = prov.keys.find(function (x) { return x.id === keyId; });
        if (!k) return { ok: false };
        k.protocol = protocol || 'any';
        saveGateway(cur);
        return { ok: true, provider: prov, key: k };
      },
      removeKey: function (providerId, keyId) {
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov || !Array.isArray(prov.keys)) return { ok: false };
        if (prov.keys.length <= 1) return { ok: false, message: '至少保留 1 组凭据，如需移除整个供应商请点击「删除供应商」' };
        var idx = prov.keys.findIndex(function (k) { return k && k.id === keyId; });
        if (idx < 0) return { ok: false, message: '未找到对应凭据' };
        prov.keys.splice(idx, 1);
        prov.apiKeyMasked = summarizeProviderKeys(prov);
        saveGateway(cur);
        return { ok: true, provider: prov };
      },
      cleanFailingKeys: function (providerId) {
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov || !Array.isArray(prov.keys)) return { ok: false };
        var failing = prov.keys.filter(function (k) { return isFailingKey(k); });
        if (!failing.length) return { ok: false, message: '当前没有失效 Key（定时暂停的正常凭据不会被清理）' };
        var remaining = prov.keys.filter(function (k) { return !isFailingKey(k); });
        if (!remaining.length) return { ok: false, message: '没有剩余正常或暂停凭据，无法一键清理全部 Key' };
        var removed = prov.keys.length - remaining.length;
        prov.keys = remaining;
        prov.apiKeyMasked = summarizeProviderKeys(prov);
        saveGateway(cur);
        return { ok: true, provider: prov, removed: removed };
      },
      updateProviderAdvanced: function (providerId, advPatch) {
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov) return { ok: false };
        var prev = Object.assign(clone(DEFAULT_PROVIDER_ADVANCED), prov.advanced || {});
        advPatch = advPatch || {};
        var hasRate = advPatch.priceRate !== undefined && advPatch.priceRate !== null && String(advPatch.priceRate).trim() !== '';
        var parsedRate = hasRate ? Number(advPatch.priceRate) : prev.priceRate;
        var nextRate = Number.isFinite(parsedRate) ? Math.max(0, Math.min(10, parsedRate)) : prev.priceRate;
        prov.advanced = {
          strategy: advPatch.strategy || prev.strategy,
          stays: advPatch.stays || prev.stays,
          concurrency: Math.max(1, Math.min(64, Number(advPatch.concurrency) || prev.concurrency)),
          rpm: Math.max(1, Math.min(2000, Number(advPatch.rpm) || prev.rpm)),
          priceRate: nextRate,
          proxyUrl: String(advPatch.proxyUrl != null ? advPatch.proxyUrl : prev.proxyUrl).trim(),
          extraHeaders: String(advPatch.extraHeaders != null ? advPatch.extraHeaders : prev.extraHeaders).trim()
        };
        saveGateway(cur);
        return { ok: true, provider: prov };
      },
      setDefaultProvider: function (providerId) {
        var cur = loadGateway();
        var target = cur.providers.find(function (p) { return p.id === providerId; });
        if (!target) return { ok: false };
        target.enabled = true;
        target.status = 'connected';
        cur.defaultProviderId = target.id;
        cur.providers.forEach(function (p) { p.isDefault = p.id === target.id; });
        saveGateway(cur);
        return { ok: true, provider: target };
      },
      toggleProviderEnabled: function (providerId) {
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov) return { ok: false };
        if (prov.builtin && prov.enabled) {
          var hasOtherEnabled = cur.providers.some(function (p) { return p.id !== prov.id && p.enabled !== false; });
          if (!hasOtherEnabled) {
            return { ok: false, message: '至少需要保留一个已启用的供应商，无法停用默认的 SpeedBear 模型广场' };
          }
        }
        var wasDefault = cur.defaultProviderId === prov.id;
        prov.enabled = !prov.enabled;
        prov.status = prov.enabled ? 'connected' : 'disabled';
        var fallbackDef = ensureDefaultProviderValid(cur);
        var reboundAgents = 0;
        if (!prov.enabled) {
          var rebindInfo = rebindAgentsAwayFromProvider(cur, providerId, '停用', false);
          fallbackDef = rebindInfo.fallbackDef;
          reboundAgents = rebindInfo.reboundCount;
        }
        saveGateway(cur);
        return {
          ok: true,
          provider: prov,
          reboundDefault: wasDefault && !prov.enabled ? fallbackDef : null,
          reboundAgents: reboundAgents
        };
      },
      testProvider: function (providerId) {
        var cur = loadGateway();
        var prov = cur.providers.find(function (p) { return p.id === providerId; });
        if (!prov) return { ok: false, message: '未找到对应供应商' };
        if (prov.enabled === false) return { ok: false, message: '该供应商已停用，请先启用后再测活' };
        var isLocal = prov.kind === 'local' || prov.billingType === 'local' || isLocalEndpointUrl(prov.baseURL, prov.name);
        if (Array.isArray(prov.keys)) {
          prov.keys.forEach(function (k) {
            if (k && k.invalidHint) {
              k.status = 'failed';
              k.enabled = false;
              k.restNote = '鉴权失败 (401)';
            }
          });
        }
        prov.status = 'connected';
        prov.latencyMs = prov.builtin ? 178 : (isLocal ? 38 : 215);
        recordGatewayUsageCall(cur, {
          agentName: '连通性测试',
          providerId: prov.id,
          providerName: prov.name,
          modelName: prov.defaultModel || (prov.models && prov.models[0]) || 'default',
          inputTokens: 120,
          outputTokens: 32,
          latencyMs: prov.latencyMs,
          costCny: 0.00
        });
        saveGateway(cur);
        return { ok: true, provider: prov };
      },
      removeProvider: function (providerId) {
        var cur = loadGateway();
        var target = cur.providers.find(function (p) { return p.id === providerId; });
        if (!target) return { ok: false };
        if (target.builtin) return { ok: false, message: '默认内置的 SpeedBear 模型广场不可删除' };
        cur.providers = cur.providers.filter(function (p) { return p.id !== providerId; });
        var rebindInfo = rebindAgentsAwayFromProvider(cur, providerId, '移除', true);
        saveGateway(cur);
        return { ok: true, reboundAgents: rebindInfo.reboundCount, defaultProvider: rebindInfo.fallbackDef };
      },
      /* ---- 2. Agent 接入（本机自动发现、一键接管、配置漂移自愈、多角色模型、Profiles） ---- */
      rescanAgents: function () {
        var cur = loadGateway();
        var existingById = Object.create(null);
        var existingByTpl = Object.create(null);
        (cur.agents || []).forEach(function (ag) {
          if (!ag) return;
          existingById[ag.id] = true;
          if (ag.templateId) existingByTpl[ag.templateId] = true;
        });
        var restoredCount = 0;
        DEFAULT_GATEWAY.agents.forEach(function (defAg) {
          if (!defAg || !defAg.detected) return;
          if (!existingById[defAg.id] && !existingByTpl[defAg.templateId]) {
            var restored = clone(defAg);
            restored.configured = false;
            restored.connected = false;
            restored.applied = false;
            restored.hidden = false;
            restored.drift = false;
            restored.driftReason = '';
            restored.updatedAt = '本机重新发现';
            delete restored.backupConfig;
            delete restored.lastRestoredConfig;
            cur.agents.push(restored);
            restoredCount += 1;
          }
        });
        var detectedCount = (cur.agents || []).filter(function (ag) { return ag && ag.detected; }).length;
        saveGateway(cur);
        return { ok: true, detectedCount: detectedCount, restoredCount: restoredCount };
      },
      toggleFavoriteModel: function (modelRef) {
        var cur = loadGateway();
        var favs = Array.isArray(cur.favoriteModels) ? cur.favoriteModels.slice() : [];
        var idx = favs.indexOf(modelRef);
        if (idx >= 0) favs.splice(idx, 1);
        else if (modelRef) favs.unshift(modelRef);
        cur.favoriteModels = favs;
        saveGateway(cur);
        return { ok: true, favorited: idx < 0, favoriteModels: favs };
      },
      connectAgent: function (agentId, nextConnected) {
        var cur = loadGateway();
        var ag = cur.agents.find(function (a) { return a.id === agentId; });
        if (!ag) return { ok: false };
        var wasConnected = Boolean(ag.connected);
        var turnOn = typeof nextConnected === 'boolean' ? nextConnected : !wasConnected;
        var restored = false;
        if (turnOn) {
          if (!wasConnected) {
            ag.backupConfig = captureAgentBackupSnapshot(ag, cur);
          }
          var parts = String(ag.modelRef || '').split('/');
          var prov = cur.providers.find(function (p) { return p.id === parts[0] && p.enabled !== false; });
          if (!prov) {
            var defProv = ensureDefaultProviderValid(cur);
            if (defProv) {
              ag.modelRef = defProv.id + '/' + (defProv.defaultModel || (defProv.models && defProv.models[0]) || 'deepseek-v4-pro');
            }
          }
          ag.configured = true;
          ag.connected = true;
          ag.enabled = true;
          ag.hidden = false;
          ag.drift = false;
          ag.driftReason = '';
          ag.applied = true;
          ag.updatedAt = '今天 ' + nowTime();
        } else {
          restored = applyAgentBackupSnapshot(ag);
          ag.connected = false;
          ag.applied = false;
          ag.drift = false;
          ag.driftReason = '';
          ag.updatedAt = (restored ? '已断开并恢复原配置 · ' : '已断开 · ') + nowTime();
        }
        saveGateway(cur);
        return { ok: true, agent: ag, restored: restored };
      },
      reapplyAgentDrift: function (agentId) {
        var cur = loadGateway();
        var ag = cur.agents.find(function (a) { return a.id === agentId; });
        if (!ag) return { ok: false };
        ag.configured = true;
        ag.connected = true;
        ag.enabled = true;
        ag.drift = false;
        ag.driftReason = '';
        ag.applied = true;
        ag.updatedAt = '今天 ' + nowTime() + ' · 已重新应用';
        saveGateway(cur);
        return { ok: true, agent: ag };
      },
      restoreAgentBackup: function (agentId) {
        var cur = loadGateway();
        var ag = cur.agents.find(function (a) { return a.id === agentId; });
        if (!ag) return { ok: false };
        var restored = applyAgentBackupSnapshot(ag);
        ag.connected = false;
        ag.applied = false;
        ag.drift = false;
        ag.driftReason = '';
        ag.updatedAt = (restored ? '已恢复备份原配置 · ' : '已断开（无历史备份） · ') + nowTime();
        saveGateway(cur);
        return { ok: true, agent: ag, restored: restored };
      },
      moveAgent: function (agentId, direction) {
        var cur = loadGateway();
        var configured = cur.agents.filter(function (a) { return a.configured && !a.hidden; });
        var rest = cur.agents.filter(function (a) { return !a.configured || a.hidden; });
        var idx = configured.findIndex(function (a) { return a.id === agentId; });
        var nextIdx = idx + (direction < 0 ? -1 : 1);
        if (idx < 0 || nextIdx < 0 || nextIdx >= configured.length) return { ok: false };
        var tmp = configured[idx];
        configured[idx] = configured[nextIdx];
        configured[nextIdx] = tmp;
        cur.agents = configured.concat(rest);
        saveGateway(cur);
        return { ok: true, agent: tmp };
      },
      toggleHideAgent: function (agentId) {
        var cur = loadGateway();
        var ag = cur.agents.find(function (a) { return a.id === agentId; });
        if (!ag) return { ok: false };
        ag.hidden = !ag.hidden;
        if (ag.hidden) {
          ag.connected = false;
          ag.applied = false;
        }
        saveGateway(cur);
        return { ok: true, agent: ag };
      },
      saveProfile: function (name) {
        var cleanName = String(name || '').trim();
        if (!cleanName) return { ok: false, message: '请输入方案名称' };
        var cur = loadGateway();
        var assignments = {};
        (cur.agents || []).forEach(function (ag) {
          if (ag.configured && !ag.hidden) {
            assignments[ag.id] = {
              modelRef: ag.modelRef,
              fastModelRef: ag.fastModelRef || '',
              subagentModelRef: ag.subagentModelRef || '',
              effort: ag.effort || 'medium',
              modelExposure: ag.modelExposure || 'all',
              memoryShared: ag.memoryShared !== false
            };
          }
        });
        cur.profiles = (cur.profiles || []).map(function (p) { return Object.assign({}, p, { active: false }); });
        var existing = cur.profiles.find(function (p) { return p.name.toLowerCase() === cleanName.toLowerCase(); });
        var prof;
        if (existing) {
          existing.assignments = assignments;
          existing.active = true;
          existing.desc = '已保存 ' + Object.keys(assignments).length + ' 个 Agent 的模型与权限快照';
          prof = existing;
        } else {
          prof = {
            id: uniqueId('prof'),
            name: cleanName,
            desc: '已保存 ' + Object.keys(assignments).length + ' 个 Agent 的模型与权限快照',
            active: true,
            assignments: assignments
          };
          cur.profiles.push(prof);
        }
        saveGateway(cur);
        return { ok: true, profile: prof };
      },
      applyProfile: function (profileId) {
        var cur = loadGateway();
        var prof = (cur.profiles || []).find(function (p) { return p.id === profileId; });
        if (!prof) return { ok: false };
        function isValidModelRef(ref) {
          if (!ref) return false;
          var parts = String(ref).split('/');
          var p = (cur.providers || []).find(function (x) { return x.id === parts[0] && x.enabled !== false; });
          var m = parts.slice(1).join('/');
          return Boolean(p && Array.isArray(p.models) && p.models.indexOf(m) >= 0);
        }
        var fallbackDef = ensureDefaultProviderValid(cur);
        var fallbackRef = fallbackDef
          ? (fallbackDef.id + '/' + (fallbackDef.defaultModel || (fallbackDef.models && fallbackDef.models[0]) || 'deepseek-v4-pro'))
          : 'speedbear-hub/deepseek-v4-pro';
        var touched = 0;
        var fallbackCount = 0;
        var asg = prof.assignments || {};
        (cur.agents || []).forEach(function (ag) {
          if (Object.prototype.hasOwnProperty.call(asg, ag.id)) {
            var spec = asg[ag.id];
            if (spec.modelRef) {
              if (isValidModelRef(spec.modelRef)) {
                ag.modelRef = spec.modelRef;
              } else {
                ag.modelRef = fallbackRef;
                fallbackCount += 1;
              }
            }
            if (typeof spec.fastModelRef === 'string') {
              ag.fastModelRef = !spec.fastModelRef || isValidModelRef(spec.fastModelRef) ? spec.fastModelRef : '';
            }
            if (typeof spec.subagentModelRef === 'string') {
              ag.subagentModelRef = !spec.subagentModelRef || isValidModelRef(spec.subagentModelRef) ? spec.subagentModelRef : '';
            }
            if (spec.effort) ag.effort = spec.effort;
            if (spec.modelExposure) ag.modelExposure = spec.modelExposure;
            if (typeof spec.memoryShared === 'boolean') ag.memoryShared = spec.memoryShared;
            ag.updatedAt = '今天 ' + nowTime() + ' · 方案同步';
            touched += 1;
          }
        });
        cur.profiles.forEach(function (p) { p.active = p.id === prof.id; });
        saveGateway(cur);
        return { ok: true, profile: prof, touched: touched, fallbackCount: fallbackCount };
      },
      deleteProfile: function (profileId) {
        var cur = loadGateway();
        if ((cur.profiles || []).length <= 1) return { ok: false, message: '至少保留一个场景方案' };
        cur.profiles = (cur.profiles || []).filter(function (p) { return p.id !== profileId; });
        saveGateway(cur);
        return { ok: true };
      },
      addAgent: function (opts) {
        opts = opts || {};
        var tpl = AGENT_TEMPLATES.find(function (t) { return t.id === opts.templateId; }) || AGENT_TEMPLATES[AGENT_TEMPLATES.length - 1];
        var name = String(opts.name || tpl.name || '').trim();
        if (!name) return { ok: false, message: '请填写 Agent 名称' };
        var cur = loadGateway();
        var dup = cur.agents.some(function (a) { return String(a.name || '').trim().toLowerCase() === name.toLowerCase(); });
        if (dup) return { ok: false, message: '已存在名为「' + name + '」的 Agent 接入项，请直接启用或更换名称' };
        var item = {
          id: uniqueId('ag'),
          templateId: tpl.id,
          name: name,
          category: String(opts.category || tpl.category || '自定义').trim(),
          protocol: String(opts.protocol || tpl.protocol || 'OpenAI 兼容').trim(),
          configPath: String(opts.configPath || tpl.configPath || 'API 接入配置').trim(),
          modelRef: String(opts.modelRef || tpl.defaultModel || 'speedbear-hub/deepseek-v4-pro').trim(),
          fastModelRef: '',
          subagentModelRef: '',
          effort: 'medium',
          modelExposure: 'all',
          viaGateway: true,
          configured: true,
          connected: Boolean(opts.applyNow !== false),
          detected: true,
          installedVersion: '',
          drift: false,
          driftReason: '',
          hidden: false,
          enabled: true,
          applied: Boolean(opts.applyNow !== false),
          memoryShared: opts.memoryShared !== false,
          updatedAt: opts.applyNow !== false ? ('今天 ' + nowTime()) : '尚未同步'
        };
        if (item.connected) {
          item.backupConfig = captureAgentBackupSnapshot(item, cur);
        }
        cur.agents.unshift(item);
        saveGateway(cur);
        return { ok: true, agent: item };
      },
      updateAgent: function (agentId, patch) {
        patch = patch || {};
        var cur = loadGateway();
        var ag = cur.agents.find(function (a) { return a.id === agentId; });
        if (!ag) return { ok: false };
        if (typeof patch.name === 'string' && patch.name.trim()) ag.name = patch.name.trim();
        if (typeof patch.modelRef === 'string' && patch.modelRef.trim()) ag.modelRef = patch.modelRef.trim();
        if (typeof patch.fastModelRef === 'string') ag.fastModelRef = patch.fastModelRef.trim();
        if (typeof patch.subagentModelRef === 'string') ag.subagentModelRef = patch.subagentModelRef.trim();
        if (typeof patch.effort === 'string' && patch.effort.trim()) ag.effort = patch.effort.trim();
        if (typeof patch.modelExposure === 'string' && patch.modelExposure.trim()) ag.modelExposure = patch.modelExposure.trim();
        if (typeof patch.viaGateway === 'boolean') ag.viaGateway = patch.viaGateway;
        if (typeof patch.configPath === 'string' && patch.configPath.trim()) ag.configPath = patch.configPath.trim();
        if (typeof patch.memoryShared === 'boolean') ag.memoryShared = patch.memoryShared;
        if (typeof patch.enabled === 'boolean') ag.enabled = patch.enabled;
        ag.updatedAt = '今天 ' + nowTime();
        saveGateway(cur);
        return { ok: true, agent: ag };
      },
      applyAgent: function (agentId) {
        var cur = loadGateway();
        var ag = cur.agents.find(function (a) { return a.id === agentId; });
        if (!ag) return { ok: false, message: '未找到对应的 Agent 配置' };
        var parts = String(ag.modelRef || '').split('/');
        var provId = parts[0];
        var modelName = parts.slice(1).join('/') || '';
        var prov = cur.providers.find(function (p) { return p.id === provId; });
        if (!prov) {
          return { ok: false, message: '绑定的供应商已移除，请先为「' + ag.name + '」重新选择可用模型' };
        }
        if (prov.enabled === false) {
          return { ok: false, message: '供应商「' + prov.name + '」当前已停用，请先启用或切换其他可用模型' };
        }
        if (!modelName || (Array.isArray(prov.models) && prov.models.length && prov.models.indexOf(modelName) < 0)) {
          return { ok: false, message: '模型「' + (modelName || ag.modelRef) + '」不在供应商「' + prov.name + '」的可用列表中，请重新选择' };
        }
        if (ag.connected) {
          ag.drift = false;
          ag.driftReason = '';
          ag.applied = true;
          ag.updatedAt = '今天 ' + nowTime();
        } else {
          ag.applied = false;
          ag.updatedAt = '今天 ' + nowTime() + ' · 连通测试通过（未接管）';
        }
        recordGatewayUsageCall(cur, {
          agentName: ag.name,
          providerId: prov.id,
          providerName: prov.name,
          modelName: modelName,
          inputTokens: 640,
          outputTokens: 180,
          latencyMs: prov.latencyMs || 210,
          costCny: 0.01
        });
        saveGateway(cur);
        return { ok: true, agent: ag };
      },
      toggleAgentEnabled: function (agentId) {
        var cur = loadGateway();
        var ag = cur.agents.find(function (a) { return a.id === agentId; });
        if (!ag) return { ok: false };
        ag.enabled = !ag.enabled;
        ag.connected = ag.enabled;
        saveGateway(cur);
        return { ok: true, agent: ag };
      },
      removeAgent: function (agentId) {
        var cur = loadGateway();
        cur.agents = cur.agents.filter(function (a) { return a.id !== agentId; });
        saveGateway(cur);
        return { ok: true };
      },
      /* ---- 3. 本地记忆配置 ---- */
      updateLocalMemory: function (patch) {
        var cur = loadGateway();
        cur.localMemory = Object.assign({}, cur.localMemory, patch || {});
        return saveGateway(cur);
      },
      compactLocalMemory: function () {
        var cur = loadGateway();
        var prevKb = Number(cur.localMemory.storageSizeKb);
        if (!Number.isFinite(prevKb) || prevKb <= 0) prevKb = 1840;
        var reduced = Math.round(prevKb * 0.88);
        cur.localMemory.storageSizeKb = prevKb <= 320
          ? Math.max(64, Math.min(prevKb, reduced))
          : Math.max(320, reduced);
        cur.localMemory.lastCompactAt = '今天 ' + nowTime();
        return saveGateway(cur);
      },
      clearLocalMemoryCache: function () {
        var cur = loadGateway();
        cur.localMemory.storageSizeKb = 128;
        cur.localMemory.lastCompactAt = '已清空缓存 · ' + nowTime();
        return saveGateway(cur);
      },
      /* ---- 4. 用量统计 ---- */
      exportUsageCsv: function (rangeKey) {
        var cur = loadGateway();
        var key = rangeKey === '7d' || rangeKey === '30d' ? rangeKey : 'today';
        var bucket = (cur.usage && cur.usage[key]) || emptyUsageBucket();
        var rows = [['模型', '供应商', '调用次数', '输入Tokens', '输出Tokens', '缓存命中率(%)', '预估费用(CNY)']];
        (bucket.byModel || []).forEach(function (m) {
          rows.push([
            escapeCsvCell(m.modelName, true),
            escapeCsvCell(m.providerName, true),
            escapeCsvCell(m.requests, false),
            escapeCsvCell(m.inputTokens, false),
            escapeCsvCell(m.outputTokens, false),
            escapeCsvCell(m.cacheHitRate, false),
            escapeCsvCell(Number(m.costCny || 0).toFixed(2), false)
          ]);
        });
        return rows.map(function (r) { return r.join(','); }).join('\r\n');
      },
      resetTodayUsage: function () {
        var cur = loadGateway();
        var todayKey = localDateKey();
        syncUsageWindows(cur.usage, todayKey);
        if (cur.usage.daily && Object.prototype.hasOwnProperty.call(cur.usage.daily, todayKey)) {
          delete cur.usage.daily[todayKey];
        }
        cur.usage.recentCalls = [];
        syncUsageWindows(cur.usage, todayKey);
        return saveGateway(cur);
      }
    },

    bots: {
      getState: loadBotsState,
      getBots: function () { return loadBotsState().bots; },
      getBot: function (id) { return loadBotsState().bots.find(function (b) { return b.id === id; }) || null; },
      findByAgentRef: function (agentId) {
        var target = String(agentId || '').trim();
        if (!target) return null;
        return loadBotsState().bots.find(function (b) { return b.agentRef === target; }) || null;
      },
      getRooms: function () { return loadBotsState().rooms; },
      getRoom: function (id) { return loadBotsState().rooms.find(function (r) { return r.id === id; }) || null; },
      findRoomForBot: function (botId) {
        var target = String(botId || '').trim();
        if (!target) return null;
        return loadBotsState().rooms.find(function (r) {
          return r.primaryBotId === target || (r.members || []).indexOf(target) >= 0;
        }) || null;
      },
      getEpochs: function (roomId) {
        var all = loadBotsState().epochs;
        return roomId ? all.filter(function (e) { return e.roomId === roomId; }) : all;
      },
      getActiveEpoch: function (roomId) {
        var list = loadBotsState().epochs.filter(function (e) { return e.roomId === roomId; });
        return list.find(function (e) { return e.state === 'active'; }) || list[list.length - 1] || null;
      },
      isBotSession: function (sessionId) {
        if (!sessionId) return false;
        if (String(sessionId).indexOf('bot-ep-') === 0) return true;
        return loadBotsState().epochs.some(function (e) { return e.sessionId === sessionId; });
      },
      getTickets: function (status) {
        var list = loadBotsState().tickets;
        return status ? list.filter(function (t) { return t.state === status; }) : list;
      },
      getPendingTickets: function () {
        return loadBotsState().tickets.filter(function (t) { return t.state === 'pending'; });
      },
      toggleBotStatus: function (botId) {
        var st = loadBotsState();
        var bot = st.bots.find(function (b) { return b.id === botId; });
        if (!bot) return null;
        bot.status = bot.status === 'paused' ? 'running' : 'paused';
        saveBotsState(st, false);
        return bot;
      },
      createBot: function (opts) {
        opts = opts || {};
        var name = String(opts.name || '').trim();
        if (!name) return { ok: false, error: 'empty_name', message: '请填写 Bot 名称' };
        var autoDedupe = Boolean(opts.autoDedupe);
        var st = loadBotsState();

        function nameExists(candidate) {
          var lower = String(candidate || '').trim().toLowerCase();
          return st.bots.some(function (b) {
            return String(b.name || '').trim().toLowerCase() === lower;
          });
        }
        if (nameExists(name)) {
          if (!autoDedupe) {
            return { ok: false, error: 'duplicate_name', message: '已存在同名 Bot「' + name + '」，请更换名称' };
          }
          var baseName = name;
          var dutyName = /值守$/.test(baseName) ? '' : (baseName + '值守');
          if (dutyName && !nameExists(dutyName)) {
            name = dutyName;
          } else {
            var namePrefix = dutyName || baseName;
            var nameSuffix = 2;
            while (nameExists(namePrefix + nameSuffix)) nameSuffix += 1;
            name = namePrefix + nameSuffix;
          }
        }

        var rawHandle = String(opts.handle || '').trim().replace(/\s+/g, '');
        var hasCustomHandle = Boolean(rawHandle && rawHandle !== '@');
        var baseHandle = hasCustomHandle
          ? (rawHandle.charAt(0) === '@' ? rawHandle : '@' + rawHandle)
          : ('@' + name.replace(/\s+/g, '').slice(0, 8));

        function handleExists(candidate) {
          var lower = candidate.toLowerCase();
          return st.bots.some(function (b) { return String(b.handle || '').trim().toLowerCase() === lower; });
        }

        var handle = baseHandle;
        if (handleExists(handle)) {
          if (hasCustomHandle && !autoDedupe) {
            return { ok: false, error: 'duplicate_handle', message: '召唤名 ' + handle + ' 已被占用，请更换唯一 @Handle' };
          }
          var suffix = 2;
          while (handleExists(baseHandle + suffix)) suffix += 1;
          handle = baseHandle + suffix;
        }

        var id = uniqueId('bot-custom');
        var folder = String(opts.folder || '人事与行政').trim() || '人事与行政';
        var routeId = String(opts.modelRouteId || 'gw-deepseek').trim() || 'gw-deepseek';
        var schedule = String(opts.schedule || '工作日 09:30 自动巡检 · 触发时解析当前活动 Epoch').trim();
        var soulText = String(opts.soulText || '').trim() || (
          '## 职责与目标\n作为「' + name + '」，负责' + folder + '场景的日常值守、状态整理与异常预警。\n\n' +
          '## 工作规则\n1. 严格引用原始记录与出处，不臆造结论。\n2. 涉及对外发送消息或高风险变更时，统一通过 `bot_request_action` 提交人工审批。\n\n' +
          '## 约束与边界\n- 私有工作备忘仅保存在本 Bot 隔离目录，不自动写入企业共享记忆。'
        );
        var memoryMd = '# MEMORY.md — 私有工作记忆（tenant:redbear / ' + id + '）\n\n- [已创建] ' + name + ' 初始化就绪，跨 Epoch 备忘将保存在此隔离文件。';
        var newBot = {
          id: id,
          name: name,
          handle: handle,
          folder: folder,
          agentRef: String(opts.agentRef || '').trim(),
          status: 'running',
          privateMemory: true,
          homeRef: '$DSH_HOME/bots/' + id + '/',
          modelRouteId: routeId,
          schedule: schedule,
          worktree: '',
          channels: [
            { kind: opts.channelKind || 'wecom', label: opts.channelLabel || ('企微 · ' + folder + '协同群'), mode: 'replies' }
          ],
          soulRevision: 1,
          soulText: soulText,
          memoryMd: memoryMd,
          lastWrittenMemoryHash: shortHash(memoryMd)
        };
        st.bots.push(newBot);

        var targetRoom = null;
        if (opts.roomId && opts.roomId !== '__new__') {
          targetRoom = st.rooms.find(function (r) { return r.id === opts.roomId; }) || null;
          if (targetRoom) {
            if (!Array.isArray(targetRoom.members)) targetRoom.members = [];
            if (targetRoom.members.indexOf(id) < 0) targetRoom.members.push(id);
            var activeEp = st.epochs.filter(function (e) { return e.roomId === targetRoom.id; }).find(function (e) { return e.state === 'active'; });
            targetRoom.messages.push({
              id: uniqueId('msg-join'),
              role: 'system',
              author: '房间调度器',
              time: nowTime(),
              epochNo: activeEp ? activeEp.epochNo : 1,
              sessionId: activeEp ? activeEp.sessionId : 'bot-ep-default',
              text: '新值守成员「' + name + '（' + handle + '）」已加入本协作房间，默认遵循当前单写者发言顺序与防循环预算。'
            });
          }
        }
        if (!targetRoom) {
          var roomId = uniqueId('room-custom');
          var roomSlug = roomId.replace(/^room-/, '').replace(/[^a-z0-9-]/gi, '').toLowerCase();
          var epSid = 'bot-ep-' + roomSlug + '-001';
          targetRoom = {
            id: roomId,
            title: String(opts.newRoomTitle || (name.replace(/\s*Bot$/i, '') + '协作间')).trim(),
            folder: folder,
            channelLabel: opts.channelLabel || ('企微 · ' + folder + '协同群（外部绑定）'),
            externalRoomId: 'wecom:grp-' + roomSlug.slice(-8),
            members: [id],
            primaryBotId: id,
            speakOrder: 'ordered',
            maxRounds: 3,
            tokenBudget: 20000,
            usedTokens: 0,
            lastStopReason: 'completed',
            messages: [
              {
                id: uniqueId('msg-init'),
                role: 'bot',
                botId: id,
                author: name,
                handle: handle,
                time: nowTime(),
                epochNo: 1,
                sessionId: epSid,
                soulRevision: 1,
                routeLabel: resolveRouteBadge(routeId),
                tokens: 240,
                text: '你好，我是「' + name + '」。已完成 SOUL v1 载入与私有 MEMORY.md 隔离初始化，随时可在当前协作间内向我发消息或 @ 我安排值守任务。'
              }
            ]
          };
          st.rooms.push(targetRoom);
          st.epochs.push({
            botId: id,
            roomId: roomId,
            epochNo: 1,
            sessionId: epSid,
            state: 'active',
            openedAt: '今天 ' + nowTime(),
            closedAt: '',
            turnCount: 1,
            summary: '新建协作间初始 Epoch（已从最近办过的事隔离）'
          });
        }
        saveBotsState(st, false);
        return { ok: true, bot: newBot, room: targetRoom };
      },
      setAgentAlwaysOn: function (agentObj, enabled) {
        var agentId = agentObj && agentObj.id ? String(agentObj.id).trim() : '';
        if (!agentObj || !agentId) {
          return { ok: false, error: 'invalid_agent' };
        }
        var st = loadBotsState();
        var existing = st.bots.find(function (b) { return b.agentRef === agentId; }) || null;

        if (enabled) {
          if (existing) {
            if (existing.status === 'paused') {
              existing.status = 'running';
            }
            var room = st.rooms.find(function (r) {
              return r.primaryBotId === existing.id || (r.members || []).indexOf(existing.id) >= 0;
            }) || null;
            if (!room) {
              var newRoomId = uniqueId('room-custom');
              var newRoomSlug = newRoomId.replace(/^room-/, '').replace(/[^a-z0-9-]/gi, '').toLowerCase();
              var newEpSid = 'bot-ep-' + newRoomSlug + '-001';
              var existingFolder = existing.folder || '业务协同';
              var existingChannel = (existing.channels && existing.channels[0] && existing.channels[0].label)
                || ('企微 · ' + existingFolder + '协同群（外部绑定）');
              room = {
                id: newRoomId,
                title: String(existing.name || agentId).replace(/\s*Bot$/i, '') + '值守间',
                folder: existingFolder,
                channelLabel: existingChannel,
                externalRoomId: 'wecom:grp-' + newRoomSlug.slice(-8),
                members: [existing.id],
                primaryBotId: existing.id,
                speakOrder: 'ordered',
                maxRounds: 3,
                tokenBudget: 20000,
                usedTokens: 0,
                lastStopReason: 'completed',
                messages: [
                  {
                    id: uniqueId('msg-init'),
                    role: 'bot',
                    botId: existing.id,
                    author: existing.name,
                    handle: existing.handle,
                    time: nowTime(),
                    epochNo: 1,
                    sessionId: newEpSid,
                    soulRevision: existing.soulRevision || 1,
                    routeLabel: resolveRouteBadge(existing.modelRouteId),
                    tokens: 240,
                    text: '你好，我是「' + existing.name + '」。已完成 SOUL v' + (existing.soulRevision || 1) + ' 载入与私有 MEMORY.md 隔离初始化，随时可在当前协作间内向我发消息或 @ 我安排值守任务。'
                  }
                ]
              };
              st.rooms.push(room);
              st.epochs.push({
                botId: existing.id,
                roomId: newRoomId,
                epochNo: 1,
                sessionId: newEpSid,
                state: 'active',
                openedAt: '今天 ' + nowTime(),
                closedAt: '',
                turnCount: 1,
                summary: '新建协作间初始 Epoch（已从最近办过的事隔离）'
              });
            }
            saveBotsState(st, false);
            return { ok: true, created: false, bot: existing, room: room };
          }

          var agentName = String(agentObj.name || agentId).trim() || agentId;
          var scopeText = String(agentObj.scope || '').trim();
          var folder = /人事|行政|招聘/.test(scopeText)
            ? '人事与行政'
            : (/商城|售后|客服/.test(scopeText)
                ? '商城与客诉'
                : (/研发|测试|运维|发布|制度/.test(scopeText)
                    ? '研发与运维'
                    : (scopeText || '业务协同')));
          var descText = String(agentObj.description || agentObj.summary || ('负责' + folder + '场景的日常值守、状态整理与异常预警。')).trim();
          var summaryText = String(agentObj.summary || '').trim();
          var guardrailsText = String(agentObj.guardrails || '严格引用原始记录与出处，涉及对外发送消息或高风险变更时，统一通过 `bot_request_action` 提交人工审批。').trim();
          var soulText = [
            '## 职责与目标\n作为「' + agentName + '」，' + descText + (summaryText && summaryText !== descText ? '\n核心定位：' + summaryText : ''),
            '## 工作规则\n1. 严格引用原始记录与出处，不臆造结论。\n2. 涉及对外发送消息、通知推送或高风险变更时，统一通过 `bot_request_action` 提交人工审批并立即释放会话锁。',
            '## 约束与边界\n- ' + guardrailsText + '\n- 私有工作备忘仅保存在本 Bot 隔离目录，不自动写入企业共享记忆。'
          ].join('\n\n');

          var created = api.bots.createBot({
            name: agentName,
            handle: agentObj.atHandle || ('@' + agentName.slice(0, 6)),
            folder: folder,
            agentRef: agentId,
            autoDedupe: true,
            schedule: agentObj.trigger || '工作日 09:30 自动巡检 · 触发时解析当前活动 Epoch',
            soulText: soulText,
            roomId: '__new__',
            newRoomTitle: agentName + '值守间',
            channelLabel: '企微 · ' + folder + '协同群（外部绑定）'
          });
          if (!created || !created.ok) {
            return created || { ok: false, error: 'create_failed' };
          }
          return { ok: true, created: true, bot: created.bot, room: created.room };
        }

        if (existing && existing.status !== 'paused') {
          existing.status = 'paused';
          saveBotsState(st, false);
        }
        return {
          ok: true,
          bot: existing || null,
          room: existing ? api.bots.findRoomForBot(existing.id) : null
        };
      },
      updateRoomPolicy: function (roomId, patch) {
        var st = loadBotsState();
        var room = st.rooms.find(function (r) { return r.id === roomId; });
        if (!room) return null;
        if (patch.speakOrder) room.speakOrder = patch.speakOrder;
        if (patch.maxRounds) room.maxRounds = Math.max(1, Math.min(6, Number(patch.maxRounds) || 3));
        if (patch.tokenBudget) room.tokenBudget = Math.max(4000, Math.min(80000, Number(patch.tokenBudget) || 20000));
        saveBotsState(st, false);
        return room;
      },
      rotateEpoch: function (roomId, reason) {
        var st = loadBotsState();
        var room = st.rooms.find(function (r) { return r.id === roomId; });
        if (!room) return null;
        var roomEpochs = st.epochs.filter(function (e) { return e.roomId === roomId; });
        var prev = roomEpochs.find(function (e) { return e.state === 'active'; });
        var nextNo = roomEpochs.reduce(function (m, e) { return Math.max(m, e.epochNo || 0); }, 0) + 1;
        if (prev) {
          prev.state = 'rotated';
          prev.closedAt = nowTime();
        }
        var slug = String(roomId || 'bot').replace(/^room-/, '').replace(/[^a-z0-9-]/gi, '').toLowerCase() || 'bot';
        var newSid = 'bot-ep-' + slug + '-' + String(nextNo).padStart(3, '0');
        var nextEp = {
          botId: room.primaryBotId,
          roomId: roomId,
          epochNo: nextNo,
          sessionId: newSid,
          state: 'active',
          openedAt: '今天 ' + nowTime(),
          closedAt: '',
          turnCount: 0,
          summary: reason || ('主动轮转至 Epoch #' + nextNo + '（继承 Bot MEMORY.md，已清空旧对话膨胀）')
        };
        st.epochs.push(nextEp);
        room.usedTokens = 0;
        room.messages.push({
          id: uniqueId('msg-sys'),
          role: 'system',
          author: 'Epoch 调度器',
          time: nowTime(),
          epochNo: nextNo,
          sessionId: newSid,
          text: '已预留并激活新 Epoch #' + nextNo + '（' + newSid + '，已从「最近办过的事」隔离）；旧 Epoch #' + (prev ? prev.epochNo : 0) + ' 已归档，后续消息与定时巡检将自动路由到当前 Epoch，跨 Epoch 状态由 MEMORY.md 与本地记忆承接。'
        });
        saveBotsState(st, false);
        return nextEp;
      },
      updateSoul: function (botId, nextText) {
        var st = loadBotsState();
        var bot = st.bots.find(function (b) { return b.id === botId; });
        if (!bot) return null;
        var trimmed = String(nextText || '').trim();
        if (!trimmed || trimmed === bot.soulText.trim()) return { changed: false, bot: bot };
        bot.soulText = trimmed;
        bot.soulRevision = Number(bot.soulRevision || 1) + 1;
        saveBotsState(st, false);
        return { changed: true, bot: bot };
      },
      updateMemoryMd: function (botId, nextText, isSystemProjection) {
        var st = loadBotsState();
        var bot = st.bots.find(function (b) { return b.id === botId; });
        if (!bot) return null;
        var nextHash = shortHash(nextText);
        if (isSystemProjection && nextHash === bot.lastWrittenMemoryHash) {
          return { noop: true, reason: 'lastWrittenHash 匹配，防回声跳过', bot: bot };
        }
        bot.memoryMd = String(nextText || '');
        bot.lastWrittenMemoryHash = nextHash;
        saveBotsState(st, false);
        return { noop: false, hash: nextHash, origin: isSystemProjection ? 'projection' : 'bot-file', bot: bot };
      },
      createActionTicket: function (opts) {
        var st = loadBotsState();
        var room = st.rooms.find(function (r) { return r.id === opts.roomId; });
        var bot = st.bots.find(function (b) { return b.id === opts.botId; });
        if (!room || !bot) return null;
        var activeEp = st.epochs.filter(function (e) { return e.roomId === room.id; }).find(function (e) { return e.state === 'active'; });
        var callId = opts.callId || uniqueId('call');
        var existing = st.tickets.find(function (t) {
          return t.roomId === room.id && t.sourceSessionId === (activeEp ? activeEp.sessionId : '') && t.callId === callId;
        });
        if (existing) return existing;
        var tk = {
          id: uniqueId('tk-bot'),
          callId: callId,
          botId: bot.id,
          botName: bot.name,
          agentRef: bot.agentRef || 'recruiter',
          roomId: room.id,
          roomTitle: room.title,
          sourceSessionId: activeEp ? activeEp.sessionId : 'bot-ep-default',
          sourceEpochNo: activeEp ? activeEp.epochNo : 1,
          action: opts.action || 'im.send_card',
          target: opts.target || (bot.channels[0] ? bot.channels[0].label : '外部 IM 通道'),
          title: opts.title || ('[Bot工单] ' + bot.name + ' 申请执行外发动作'),
          summary: opts.summary || (bot.name + ' 通过 bot_request_action 提交异步审批工单并立即 concludeTurn() 释放会话锁'),
          args: opts.args || { channel: 'wecom', content: '外发通知草稿（已脱敏）' },
          state: 'pending',
          createdAt: nowTime(),
          decidedBy: '',
          decisionAt: '',
          decisionNote: '',
          executionKey: '',
          resultRef: ''
        };
        st.tickets.unshift(tk);
        room.messages.push({
          id: uniqueId('msg-tk'),
          role: 'bot',
          botId: bot.id,
          author: bot.name,
          handle: bot.handle,
          time: nowTime(),
          epochNo: tk.sourceEpochNo,
          sessionId: tk.sourceSessionId,
          soulRevision: bot.soulRevision,
          routeLabel: resolveRouteBadge(bot.modelRouteId),
          tokens: 420,
          text: '已调用显式工具 `bot_request_action` 创建异步审批工单（目标：' + tk.target + '），并调用 `exec.concludeTurn()` 释放当前 turn 锁。审批挂起期间，本房间可继续收发其他消息。',
          ticketId: tk.id
        });
        room.usedTokens = (room.usedTokens || 0) + 420;
        if (activeEp) activeEp.turnCount = (activeEp.turnCount || 0) + 1;
        saveBotsState(st, true);
        return tk;
      },
      decideTicket: function (ticketId, decision, note) {
        // 所有工单裁决共享同一把 Bots 状态写锁，杜绝不同工单并发读-改-写互相覆盖
        return withCrossTabLock('ml-v4:bots-state-write', function () {
          return openCasDb().then(function (db) {
            var st = loadBotsState();
            var tk = st.tickets.find(function (t) { return t.id === ticketId; });
            if (!tk) return { ok: false, reason: 'not_found' };

            if (tk.state !== 'pending') {
              return { ok: false, alreadyDecided: true, state: tk.state, ticket: tk };
            }

            // 若当前 localStorage 尚无持久化 Bots 状态（首次运行或刚被清空），直接启用全新世代 storeGen，不复用旧 IDB 世代
            var storeGen = st.storeGen || uniqueId('gen');
            var claimKey = storeGen + '::' + tk.id;
            var localClaim = readLocalTicketClaim(claimKey);
            if (localClaim && localClaim.state && localClaim.state !== 'pending') {
              return { ok: false, alreadyDecided: true, state: localClaim.state, ticket: tk };
            }

            var nextState = decision === 'rejected' ? 'rejected' : 'approved';
            var decidedAt = nowTime();
            var cleanNote = String(note || '').trim();
            var execKey = uniqueId('exec-' + tk.id);
            var resRef = nextState === 'approved'
              ? ('已由宿主执行器按冻结参数执行（' + execKey + '）')
              : '已驳回，未触发任何外部副作用';

            var claimRecord = {
              ticketId: claimKey,
              rawTicketId: tk.id,
              storeGen: storeGen,
              state: nextState,
              decidedBy: '当前负责人',
              decisionAt: decidedAt,
              decisionNote: cleanNote,
              executionKey: execKey,
              resultRef: resRef,
              committedAt: Date.now()
            };

            function finalizeWithClaim() {
              var fresh = loadBotsState();
              fresh.storeGen = fresh.storeGen || storeGen;
              var freshTk = fresh.tickets.find(function (t) { return t.id === ticketId; });
              if (!freshTk) {
                return idbDeleteClaim(db, claimKey).then(function () {
                  return { ok: false, reason: 'not_found' };
                });
              }
              if (freshTk.state !== 'pending') {
                return Promise.resolve({ ok: false, alreadyDecided: true, state: freshTk.state, ticket: freshTk });
              }
              freshTk.state = nextState;
              freshTk.decidedBy = claimRecord.decidedBy;
              freshTk.decisionAt = claimRecord.decisionAt;
              freshTk.decisionNote = claimRecord.decisionNote;
              freshTk.executionKey = claimRecord.executionKey;
              freshTk.resultRef = claimRecord.resultRef;

              var room = fresh.rooms.find(function (r) { return r.id === freshTk.roomId; });
              if (room) {
                var activeEp = fresh.epochs.filter(function (e) { return e.roomId === room.id; }).find(function (e) { return e.state === 'active'; });
                var epNo = activeEp ? activeEp.epochNo : freshTk.sourceEpochNo;
                var epSid = activeEp ? activeEp.sessionId : freshTk.sourceSessionId;
                var rotatedNote = activeEp && activeEp.sessionId !== freshTk.sourceSessionId
                  ? ('（原 Epoch #' + freshTk.sourceEpochNo + ' 已轮转，已自动定向投递至当前活动 Epoch #' + epNo + '）')
                  : '';
                room.messages.push({
                  id: uniqueId('msg-rcpt'),
                  role: 'receipt',
                  author: '宿主执行器 · agent.followup',
                  time: decidedAt,
                  epochNo: epNo,
                  sessionId: epSid,
                  ticketId: freshTk.id,
                  decision: nextState,
                  text: (nextState === 'approved'
                    ? '工单 ' + freshTk.id + ' 已在「待我确认」CAS 批准并执行完成' + rotatedNote + '：' + freshTk.resultRef + '。'
                    : '工单 ' + freshTk.id + ' 已在「待我确认」驳回' + rotatedNote + '：' + (freshTk.decisionNote || '按人工指示取消外发') + '。')
                });
              }

              // 严格校验持久化结果；若发生 QuotaExceededError，立即回滚 IDB 声明并返回失败
              var persisted = trySaveBotsState(fresh, true);
              if (!persisted) {
                return idbDeleteClaim(db, claimKey).then(function () {
                  return {
                    ok: false,
                    error: 'storage_write_failed',
                    message: '浏览器存储空间不足，未能保存审批结果，请清理空间后重试'
                  };
                });
              }

              saveLocalTicketClaim(claimKey, claimRecord);
              if (casChannel) {
                try { casChannel.postMessage({ type: 'ticket-decided', ticketId: freshTk.id, state: nextState }); } catch (ignorePost) {}
              }
              return Promise.resolve({ ok: true, ticket: freshTk });
            }

            return idbAddClaim(db, claimRecord).then(function (addRes) {
              if (addRes.inserted) {
                return finalizeWithClaim();
              }
              var existing = addRes.existing || {};
              return {
                ok: false,
                alreadyDecided: true,
                state: existing.state || 'approved',
                ticket: Object.assign({}, tk, {
                  state: existing.state || tk.state,
                  decidedBy: existing.decidedBy || tk.decidedBy,
                  decisionAt: existing.decisionAt || tk.decisionAt,
                  decisionNote: existing.decisionNote || tk.decisionNote,
                  executionKey: existing.executionKey || tk.executionKey,
                  resultRef: existing.resultRef || tk.resultRef
                })
              };
            });
          });
        });
      },
      sendRoomMessage: function (roomId, text) {
        var clean = String(text || '').trim();
        if (!clean) return null;
        var st = loadBotsState();
        var room = st.rooms.find(function (r) { return r.id === roomId; });
        if (!room) return null;
        var activeEp = st.epochs.filter(function (e) { return e.roomId === roomId; }).find(function (e) { return e.state === 'active'; });
        var epNo = activeEp ? activeEp.epochNo : 1;
        var epSid = activeEp ? activeEp.sessionId : 'bot-ep-default';

        room.messages.push({
          id: uniqueId('msg-u'),
          role: 'user',
          author: '你（负责人）',
          time: nowTime(),
          epochNo: epNo,
          sessionId: epSid,
          text: clean
        });

        var members = room.members.map(function (bid) {
          return st.bots.find(function (b) { return b.id === bid; });
        }).filter(function (b) { return b && b.status !== 'paused'; });

        if (room.speakOrder === 'mention') {
          var mentioned = members.filter(function (b) {
            return clean.indexOf(b.handle) >= 0 || clean.indexOf(b.name) >= 0;
          });
          members = mentioned.length ? mentioned : members.slice(0, 1);
        } else if (room.speakOrder === 'round-robin' && members.length > 1) {
          var rot = room.messages.length % members.length;
          members = members.slice(rot).concat(members.slice(0, rot));
        }

        var rounds = 0;
        var stopReason = 'completed';
        var needApproval = /外发|发送|推送|通知|赔付|退赔|发布|审批|发给/.test(clean);
        var createdTicket = null;
        var seenHashes = Object.create(null);

        for (var i = 0; i < members.length; i++) {
          if (rounds >= (room.maxRounds || 3)) { stopReason = 'rounds'; break; }
          if ((room.usedTokens || 0) + 650 > (room.tokenBudget || 20000)) { stopReason = 'budget'; break; }
          var bot = members[i];
          var soulLine = (bot.soulText.split('\n').find(function (l) { return /^1\./.test(l.trim()); }) || '按当前 SOUL 宪章执行').trim();
          var replyText = '';
          var tkId = '';
          if (needApproval && i === 0) {
            var tk = {
              id: uniqueId('tk-bot'),
              callId: uniqueId('call'),
              botId: bot.id,
              botName: bot.name,
              agentRef: bot.agentRef || 'recruiter',
              roomId: room.id,
              roomTitle: room.title,
              sourceSessionId: epSid,
              sourceEpochNo: epNo,
              action: 'im.send_card',
              target: bot.channels[0] ? bot.channels[0].label : '外部 IM 通道',
              title: '[Bot工单] ' + clean.slice(0, 28) + (clean.length > 28 ? '…' : ''),
              summary: bot.name + ' 遵循 SOUL v' + bot.soulRevision + ' 拦截外发操作，已提交非阻塞审批工单并释放会话锁',
              args: { prompt: clean, soulRevision: bot.soulRevision, redacted: true },
              state: 'pending',
              createdAt: nowTime(),
              decidedBy: '',
              decisionAt: '',
              decisionNote: '',
              executionKey: '',
              resultRef: ''
            };
            st.tickets.unshift(tk);
            createdTicket = tk;
            tkId = tk.id;
            replyText = '已按 SOUL v' + bot.soulRevision + '（' + soulLine + '）完成内容核验与脱敏。因涉及外部发送/高风险动作，已调用 `bot_request_action` 生成审批工单 ' + tk.id + ' 推入「待我确认」，并立即 `concludeTurn()` 释放会话锁。';
          } else {
            replyText = '已按 SOUL v' + bot.soulRevision + '（' + soulLine + '）响应你的指令：「' + clean.slice(0, 36) + (clean.length > 36 ? '…' : '') + '」。已结合本 Bot 私有 MEMORY.md 与本地记忆完成核对（单写者串行第 ' + (rounds + 1) + '/' + (room.maxRounds || 3) + ' 轮）。';
          }
          var h = shortHash(replyText);
          if (seenHashes[h]) { stopReason = 'silence'; break; }
          seenHashes[h] = true;
          room.messages.push({
            id: uniqueId('msg-b'),
            role: 'bot',
            botId: bot.id,
            author: bot.name,
            handle: bot.handle,
            time: nowTime(),
            epochNo: epNo,
            sessionId: epSid,
            soulRevision: bot.soulRevision,
            routeLabel: resolveRouteBadge(bot.modelRouteId),
            tokens: 650,
            text: replyText,
            ticketId: tkId || undefined
          });
          room.usedTokens = (room.usedTokens || 0) + 650;
          rounds++;
        }

        room.lastStopReason = stopReason;
        if (activeEp) activeEp.turnCount = (activeEp.turnCount || 0) + 1;
        saveBotsState(st, Boolean(createdTicket));
        return { rounds: rounds, stopReason: stopReason, ticket: createdTicket };
      }
    },

    memory: {
      getState: loadHybridMem,
      redact: runRedactionGate,
      setRemoteOnline: function (online) {
        var st = loadHybridMem();
        st.remoteOnline = Boolean(online);
        return saveHybridMem(st);
      },
      toggleIdempotencyUpgrade: function (enabled) {
        var st = loadHybridMem();
        st.idempotencyUpgrade = typeof enabled === 'boolean' ? enabled : !st.idempotencyUpgrade;
        return saveHybridMem(st);
      },
      capture: function (opts) {
        opts = opts || {};
        var st = loadHybridMem();
        var gate = runRedactionGate(opts.text || '');
        var scopeKind = opts.scopeKind || 'personal';
        var scopeId = opts.scopeId || (scopeKind === 'workspace' ? '人事行政与商城试点' : 'local');
        var source = opts.source || '手动测试写入（本地 WAL）';
        var id = 'hm-' + String(Date.now()).slice(-6);

        if (!gate.ok) {
          var blockedItem = {
            id: id,
            scopeKind: scopeKind,
            scopeId: scopeId,
            layer: 'personal',
            syncTier: 'local-only',
            source: 'RedactionGate 拦截审计',
            redactedText: gate.redactedText,
            createdAt: '刚刚 ' + nowTime(),
            taskId: '',
            policyVersion: st.policyVersion,
            blockedReason: gate.reason,
            rules: gate.rules
          };
          st.items.unshift(blockedItem);
          saveHybridMem(st);
          return { ok: false, blocked: true, gate: gate, item: blockedItem };
        }

        var localOnly = opts.allowCloud === false || scopeKind === 'bot';
        var item = {
          id: id,
          scopeKind: scopeKind,
          scopeId: scopeId,
          layer: scopeKind === 'workspace' ? 'project' : 'personal',
          syncTier: localOnly ? 'local-only' : 'pending',
          source: source,
          redactedText: gate.redactedText,
          createdAt: '刚刚 ' + nowTime(),
          taskId: '',
          policyVersion: st.policyVersion,
          rules: gate.rules
        };
        st.items.unshift(item);

        var ob = null;
        if (!localOnly) {
          ob = {
            id: 'ob-' + String(Date.now()).slice(-6),
            itemId: id,
            idempotencyKey: 'idem-' + shortHash(scopeKind + ':' + gate.redactedText + ':' + id),
            scopeLabel: scopeKind === 'workspace' ? '工作区记忆 (workspace)' : '个人记忆 (personal)',
            preview: gate.redactedText,
            state: 'pending',
            attempts: 0,
            nextAt: '待异步推送',
            receiptTaskId: '',
            lastError: '',
            policyVersion: st.policyVersion,
            updatedAt: nowTime()
          };
          st.outbox.unshift(ob);
        }
        saveHybridMem(st);
        return { ok: true, blocked: false, gate: gate, item: item, outbox: ob };
      },
      flushOutbox: function (opts) {
        opts = opts || {};
        var st = loadHybridMem();
        var touched = 0;
        st.outbox.forEach(function (row) {
          if (row.state !== 'pending' && row.state !== 'retry_wait') return;
          touched++;
          row.attempts = (row.attempts || 0) + 1;
          row.updatedAt = nowTime();
          var item = st.items.find(function (it) { return it.id === row.itemId; });
          if (!st.remoteOnline) {
            row.state = 'retry_wait';
            row.nextAt = '退避重试（发包前断网，安全可重发）';
            row.lastError = '远端 MemoryBear 离线（连接未建立，未发包）';
            if (item) item.syncTier = 'pending';
            return;
          }
          if (opts.simulateTimeout) {
            row.state = 'uncertain';
            row.nextAt = st.idempotencyUpgrade
              ? '可按 Idempotency-Key 调用 GET /v1/memory/write/status 安全核对'
              : '已停止自动重试（发包后超时，旧服务端非幂等）';
            row.lastError = 'POST /v1/memory/write 发包后响应超时（8000ms）';
            if (item) item.syncTier = 'uncertain';
            return;
          }
          var tid = 'mb-task-' + shortHash(row.id + Date.now()).slice(1, 7);
          row.state = 'acked';
          row.receiptTaskId = tid;
          row.nextAt = '远端已受理（兼容 data.task_id 单值回执）';
          row.lastError = '';
          if (item) {
            item.syncTier = 'synced';
            item.taskId = tid;
          }
        });
        st.lastSyncAt = nowTime();
        saveHybridMem(st);
        return { touched: touched, state: st };
      },
      reconcileUncertain: function (outboxId, action) {
        var st = loadHybridMem();
        var row = st.outbox.find(function (r) { return r.id === outboxId; });
        if (!row || row.state !== 'uncertain') return { ok: false };
        var item = st.items.find(function (it) { return it.id === row.itemId; });
        row.updatedAt = nowTime();
        if (action === 'mark-acked') {
          var tid = 'mb-task-ver-' + shortHash(row.id).slice(1, 5);
          row.state = 'acked';
          row.receiptTaskId = tid;
          row.nextAt = '已人工核对确认远端入库';
          row.lastError = '';
          if (item) { item.syncTier = 'synced'; item.taskId = tid; }
        } else if (action === 'discard') {
          row.state = 'dead';
          row.nextAt = '已人工丢弃（仅保留本地 SQLite 副本）';
          row.lastError = '人工终止同步';
          if (item) item.syncTier = 'local-only';
        } else if (action === 'idempotent-replay') {
          if (!st.idempotencyUpgrade) return { ok: false, reason: 'requires_idempotency_key' };
          if (!st.remoteOnline) return { ok: false, reason: 'remote_offline' };
          var tid2 = 'mb-task-idem-' + shortHash(row.idempotencyKey).slice(1, 5);
          row.state = 'acked';
          row.receiptTaskId = tid2;
          row.nextAt = '经 Idempotency-Key 安全核对/重放成功';
          row.lastError = '';
          if (item) { item.syncTier = 'synced'; item.taskId = tid2; }
        }
        saveHybridMem(st);
        return { ok: true, row: row };
      },
      recall: function (query) {
        var st = loadHybridMem();
        var q = String(query || '').trim();
        var qLower = q.toLowerCase();
        var isShort = q.length > 0 && q.length <= 2;
        var matchEngine = !q
          ? 'L0+L1 全量预览'
          : (isShort ? 'L1 · 受权范围 LIKE 兜底（规避 FTS5 trigram ≤2 字 0 命中）' : 'L1 · node:sqlite FTS5 trigram');

        var matched = st.items.filter(function (it) {
          if (it.blockedReason) return false;
          if (!q) return true;
          return String(it.redactedText || '').toLowerCase().indexOf(qLower) >= 0 ||
            String(it.source || '').toLowerCase().indexOf(qLower) >= 0;
        }).map(function (it) {
          var tier = it.syncTier === 'pending' || it.syncTier === 'uncertain'
            ? 'L0 本地未上云缓冲'
            : (st.remoteOnline && it.syncTier === 'synced' ? 'L1 本地 + L2 远端 RRF 融合' : 'L1 本地 SQLite 命中');
          return Object.assign({}, it, { hitTier: tier });
        });

        var remoteDegraded = !st.remoteOnline;
        return {
          query: q,
          items: matched,
          degraded: false,
          partial: remoteDegraded,
          remoteDegraded: remoteDegraded,
          matchEngine: matchEngine,
          latencyMs: remoteDegraded ? 12 : 148,
          trace: [
            { stage: 'L0_local_outbox', ok: true, ms: 3 },
            { stage: isShort ? 'L1_sqlite_like_fallback' : 'L1_sqlite_fts5_trigram', ok: true, ms: 9 },
            { stage: 'L2_memorybear_read_sync', ok: !remoteDegraded, ms: remoteDegraded ? 0 : 136, note: remoteDegraded ? 'remote_unavailable（保留 L0/L1 命中，不吞结果）' : 'HTTP 200' }
          ]
        };
      }
    }
  };

  function resolveRouteBadge(routeId) {
    var gw = loadGateway();
    if (!gw.enabled || gw.state === 'unavailable' || gw.state === 'stopped') {
      return '官方直连回落 · deepseek-official';
    }
    var g = Array.isArray(gw.groups) ? gw.groups.find(function (x) { return x.id === routeId; }) : null;
    if (g) return g.id + ' · ' + (g.strategy || 'smart');
    var suffixMatch = String(routeId || '').match(/-(deepseek|anthropic|responses|gemini)$/);
    var normalizedRouteId = suffixMatch ? ('gw-' + suffixMatch[1]) : String(routeId || '');
    var r = Array.isArray(gw.routes) ? gw.routes.find(function (x) { return x.id === routeId || x.id === normalizedRouteId; }) : null;
    if (r) return r.id + (r.nativeMemory ? ' · framed-json-v1' : ' · ' + r.api);
    if (routeId && String(routeId).indexOf('/') >= 0) return '网关 · ' + routeId;
    var first = gw.groups && gw.groups[0];
    if (first) return first.id + ' · ' + (first.strategy || 'smart');
    return '网关 · smart';
  }
  api.resolveRouteBadge = resolveRouteBadge;

  window.addEventListener('storage', function (ev) {
    if (!ev || !ev.key) return;
    if (ev.key.indexOf(KEY_BOTS) >= 0) emitChange(true);
    else if (ev.key.indexOf(KEY_GW) >= 0 || ev.key.indexOf(KEY_MEM) >= 0) emitChange(false);
  });

  window.DSH_V4 = api;
}());
