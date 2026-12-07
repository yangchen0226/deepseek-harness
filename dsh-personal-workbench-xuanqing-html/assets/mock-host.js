(function () {
  'use strict';

  const data = window.XUANQING_MOCK_DATA;
  const React = window.React;
  const storeKey = 'xuanqing-replica:store:v1';
  const followedKey = 'dsh-personal-workbench:followed-sessions';
  const petKey = 'dsh-personal-workbench-cat.assistantSession';
  const openKey = 'dsh-personal-workbench-cat.assistantOpen';
  const appearanceDbName = 'dsh-personal-workbench-appearance-v1';
  const defaultAssistantId = 'ae84d103-7906-41e5-b7d8-00000000000a';
  const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  const sessionPattern = /^(?:session-)?[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  const stamp = () => new Date().toISOString();
  const apiPath = '/api/dsh-personal-workbench';
  const baseURL = window.location.href;
  const noop = () => {};
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

  function fail(message, status = 400) { throw Object.assign(new Error(message), { status }); }
  function isPlainObject(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }
  function text(value, max) {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > max) fail('请输入有效的内容。');
    return value.trim();
  }
  function isValidDay(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T12:00:00Z');
    return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
  }
  function day(value) {
    if (!isValidDay(value)) fail('日期无效。');
    return value;
  }
  function shiftDay(date, offset) {
    return new Date(Date.parse(day(date) + 'T12:00:00Z') + offset * 86400000).toISOString().slice(0, 10);
  }
  function channel() {
    const listeners = new Set();
    return {
      subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      emit(value) { for (const fn of [...listeners]) fn(value); }
    };
  }
  function storeSnapshot(initial) {
    let value = initial;
    const events = channel();
    return {
      getSnapshot: () => value,
      subscribe: events.subscribe,
      set(next) { value = next; events.emit(next); }
    };
  }

  function readKey(key) {
    try { return window.localStorage.getItem(key); } catch { return null; }
  }
  function writeKey(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return { ok: true, error: null, quota: false };
    } catch (error) {
      const name = String(error?.name || '');
      const quota = name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || error?.code === 22 || error?.code === 1014;
      return { ok: false, error, quota };
    }
  }
  function removeKeySafe(storageName, key) {
    try { window[storageName].removeItem(key); return true; } catch { return false; }
  }

  if (window.crypto && !window.crypto.randomUUID) {
    Object.defineProperty(window.crypto, 'randomUUID', {
      configurable: true,
      value() {
        const bytes = window.crypto.getRandomValues(new Uint8Array(16));
        bytes[6] = (bytes[6] & 15) | 64;
        bytes[8] = (bytes[8] & 63) | 128;
        const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
        return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
      }
    });
  }
  const id = () => window.crypto.randomUUID();

  function installClipboard() {
    const clipboard = navigator.clipboard;
    const nativeWrite = clipboard?.writeText?.bind(clipboard);
    if (nativeWrite && location.protocol !== 'file:') return;
    async function writeText(value) {
      if (nativeWrite) { try { return await nativeWrite(value); } catch {} }
      const previous = document.activeElement;
      const field = document.createElement('textarea');
      field.value = String(value);
      field.style.cssText = 'position:fixed;left:-10000px;top:0;opacity:0';
      document.body.appendChild(field);
      try {
        field.select();
        if (!document.execCommand('copy')) fail('请手动复制所选内容。');
      } finally {
        field.remove();
        previous?.focus?.({ preventScroll: true });
      }
    }
    try {
      if (clipboard) Object.defineProperty(clipboard, 'writeText', { configurable: true, value: writeText });
      else Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    } catch {}
  }
  installClipboard();

  function installPictures() {
    if (!window.HTMLImageElement) return;
    const proto = window.HTMLImageElement.prototype;
    const src = Object.getOwnPropertyDescriptor(proto, 'src');
    const setAttribute = proto.setAttribute;
    function cover(value) {
      if (typeof value !== 'string' || !/briefImage|^https?:\/\//.test(value)) return value;
      let url;
      try { url = new URL(value, baseURL); } catch { return value; }
      if (url.pathname === apiPath && url.searchParams.get('action') === 'briefImage') {
        return data.getBriefCover(url.searchParams.get('date'));
      }
      const exampleDate = url.hostname === 'kimi-img.kimi.ai'
        ? '2026-11-20'
        : url.hostname === 'storage.googleapis.com'
          ? '2026-11-19'
          : url.pathname.match(/2026-11-1[78]/)?.[0];
      if (url.origin !== location.origin) return data.getBriefCover(exampleDate || data.localDay());
      return value;
    }
    if (src && src.set) {
      Object.defineProperty(proto, 'src', { ...src, set(value) { src.set.call(this, cover(value)); } });
    }
    proto.setAttribute = function (name, value) {
      return setAttribute.call(this, name, String(name).toLowerCase() === 'src' ? cover(value) : value);
    };
    function repair(img) {
      const value = img.getAttribute('src');
      const next = cover(value);
      if (next !== value) img.src = next;
    }
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'attributes') {
          if (record.target instanceof HTMLImageElement) repair(record.target);
        } else {
          for (const node of record.addedNodes) {
            if (node instanceof HTMLImageElement) repair(node);
            else if (node.nodeType === 1) node.querySelectorAll('img[src]').forEach(repair);
          }
        }
      }
    });
    observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
  }
  installPictures();

  function sanitizeConversations(raw) {
    if (!isPlainObject(raw)) return {};
    const out = {};
    for (const [sid, entry] of Object.entries(raw)) {
      if (!sessionPattern.test(sid) || !isPlainObject(entry)) continue;
      const rawMessages = Array.isArray(entry.messages) ? entry.messages : [];
      const messages = rawMessages
        .filter(row => isPlainObject(row) && typeof row.role === 'string')
        .map(row => ({
          ...row,
          id: typeof row.id === 'string' && row.id ? row.id : id(),
          text: typeof row.text === 'string' ? row.text : ''
        }));
      const pending = isPlainObject(entry.pendingInteraction) && typeof entry.pendingInteraction.key === 'string'
        ? entry.pendingInteraction
        : null;
      const epoch = Number.isInteger(entry.epoch) && entry.epoch >= 0 ? entry.epoch : 0;
      out[sid] = {
        messages,
        pendingInteraction: pending,
        epoch,
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : stamp()
      };
    }
    return out;
  }

  function normalizeState(raw, fresh) {
    if (!isPlainObject(raw)) return { ...fresh, defaultAssistantId };
    const validEditions = Array.isArray(raw.editions) && raw.editions.length > 0 && raw.editions.every(ed => isPlainObject(ed) && isValidDay(ed.date) && Array.isArray(ed.items) && ed.items.length > 0)
      ? raw.editions
      : fresh.editions;
    const validTasks = Array.isArray(raw.tasks)
      ? raw.tasks.filter(row => isPlainObject(row) && typeof row.id === 'string' && typeof row.title === 'string')
      : fresh.tasks;
    const validShortcuts = Array.isArray(raw.shortcuts)
      ? raw.shortcuts.filter(row => isPlainObject(row) && typeof row.id === 'string' && typeof row.title === 'string' && (!row.threadId || sessionPattern.test(row.threadId)))
      : fresh.shortcuts;
    const validNotes = isPlainObject(raw.notes) ? raw.notes : fresh.notes;
    const validThreads = Array.isArray(raw.threads) && raw.threads.length > 0 && raw.threads.every(row => isPlainObject(row) && typeof row.id === 'string' && sessionPattern.test(row.id))
      ? raw.threads
      : fresh.threads;
    const validCodexThreads = Array.isArray(raw.codexThreads) && raw.codexThreads.length > 0 && raw.codexThreads.every(row => isPlainObject(row) && typeof row.id === 'string' && sessionPattern.test(row.id))
      ? raw.codexThreads
      : fresh.codexThreads;
    const validAi = isPlainObject(raw.ai) && Array.isArray(raw.ai.items)
      ? {
          availability: raw.ai.availability || 'connected',
          items: raw.ai.items.filter(row => isPlainObject(row) && typeof row.id === 'string' && sessionPattern.test(row.id))
        }
      : fresh.ai;
    const validAutomations = isPlainObject(raw.automations) && Array.isArray(raw.automations.items)
      ? raw.automations
      : fresh.automations;
    const validQuota = isPlainObject(raw.quotaConnections) && Array.isArray(raw.quotaConnections.accounts)
      ? raw.quotaConnections
      : fresh.quotaConnections;
    const validAssistant = isPlainObject(raw.assistant) && typeof raw.assistant.prompt === 'string' && Number.isFinite(raw.assistant.revision)
      ? raw.assistant
      : fresh.assistant;

    return {
      today: isValidDay(raw.today) ? raw.today : fresh.today,
      editions: validEditions,
      tasks: validTasks,
      shortcuts: validShortcuts,
      notes: validNotes,
      threads: validThreads,
      codexThreads: validCodexThreads,
      ai: validAi,
      automations: validAutomations,
      usage: fresh.usage,
      redflow: fresh.redflow,
      onboarding: isPlainObject(raw.onboarding) ? raw.onboarding : fresh.onboarding,
      quotaConnections: validQuota,
      planConnection: isPlainObject(raw.planConnection) ? raw.planConnection : fresh.planConnection,
      briefConnection: isPlainObject(raw.briefConnection) ? raw.briefConnection : fresh.briefConnection,
      assistant: validAssistant,
      conversations: sanitizeConversations(raw.conversations),
      retired: Array.isArray(raw.retired) ? raw.retired.filter(item => typeof item === 'string') : [],
      defaultAssistantId: typeof raw.defaultAssistantId === 'string' && sessionPattern.test(raw.defaultAssistantId)
        ? raw.defaultAssistantId
        : defaultAssistantId
    };
  }

  const notices = channel();
  const tell = value => notices.emit(value);
  const persistenceStore = storeSnapshot({ ok: true, mode: 'local', reason: '', lastFailedAt: null });
  let lastPersistNoticeAt = 0;
  let resetting = false;
  const dirtyStreamSessions = new Set();
  const dirtySlices = new Set();
  let lastWrittenRaw = null;

  function markMainStoreDegraded(result, silent = false) {
    const reason = result.quota ? '浏览器本地存储空间已满' : '浏览器禁用了本地存储';
    const now = Date.now();
    persistenceStore.set({ ok: false, mode: 'memory', reason, lastFailedAt: now });
    if (!silent && now - lastPersistNoticeAt > 2500) {
      lastPersistNoticeAt = now;
      tell('本地保存失败（' + reason + '），当前修改仅本页有效');
    }
  }

  function reportAuxiliaryWriteFailure(result, silent = false) {
    if (result.ok) return;
    const reason = result.quota ? '浏览器本地存储空间已满' : '浏览器禁用了本地存储';
    const now = Date.now();
    if (!silent && now - lastPersistNoticeAt > 2500) {
      lastPersistNoticeAt = now;
      tell('偏好写入失败（' + reason + '），当前设置仅本页有效');
    }
  }

  const seed = data.createInitialState();
  const initialRaw = readKey(storeKey);
  let parsedInitial = null;
  let hadValidSaved = false;
  if (initialRaw) {
    try {
      const parsed = JSON.parse(initialRaw);
      if (isPlainObject(parsed)) {
        parsedInitial = parsed;
        hadValidSaved = true;
      }
    } catch {}
  }
  const state = normalizeState(parsedInitial, seed);
  if (hadValidSaved) lastWrittenRaw = initialRaw;

  function rollDate(fresh) {
    const edited = state.tasks.filter(task => task.custom || task.revision > 1);
    const keep = new Set(edited.map(task => task.id));
    state.tasks = [...fresh.tasks.filter(task => !keep.has(task.id)), ...edited];
    state.editions = fresh.editions;
    state.automations = fresh.automations;
    state.redflow = fresh.redflow;
    state.usage = fresh.usage;
    state.today = fresh.today;
  }
  let bootMutated = !hadValidSaved;
  if (state.today !== seed.today) {
    rollDate(seed);
    bootMutated = true;
  }
  if (readKey(followedKey) == null) {
    writeKey(followedKey, JSON.stringify(['source:operations', 'automation:hermes:daily-brief', 'automation:codex:weekly-review']));
  }

  // Merge latest disk state with locally unsaved edits before retrying a degraded save.
  function mergeWithLatestDiskState() {
    const raw = readKey(storeKey);
    if (!raw || raw === lastWrittenRaw) return;
    let parsed;
    try { parsed = JSON.parse(raw); } catch { return; }
    if (!isPlainObject(parsed)) return;
    const disk = normalizeState(parsed, data.createInitialState());

    // 1. Tasks: keep all disk tasks and apply newer revisions / newly created local tasks.
    const taskMap = new Map(disk.tasks.map(row => [row.id, row]));
    for (const localTask of state.tasks) {
      const existing = taskMap.get(localTask.id);
      if (!existing) {
        if (localTask.custom || dirtySlices.has('tasks')) taskMap.set(localTask.id, localTask);
      } else {
        const localRev = Number(localTask.revision || 0);
        const diskRev = Number(existing.revision || 0);
        const localUpdated = Number(localTask.updatedAt || 0);
        const diskUpdated = Number(existing.updatedAt || 0);
        if (localRev > diskRev || (localRev === diskRev && localUpdated > diskUpdated)) {
          taskMap.set(localTask.id, localTask);
        }
      }
    }
    state.tasks = [...taskMap.values()];

    // 2. Shortcuts & retired: union retired IDs, merge shortcuts by ID/revision.
    const retiredSet = new Set([...disk.retired, ...state.retired]);
    state.retired = [...retiredSet];
    const shortcutMap = new Map();
    for (const row of disk.shortcuts) {
      if (!retiredSet.has(row.id)) shortcutMap.set(row.id, row);
    }
    for (const row of state.shortcuts) {
      if (retiredSet.has(row.id)) continue;
      const existing = shortcutMap.get(row.id);
      if (!existing || Number(row.revision || 0) >= Number(existing.revision || 0)) {
        shortcutMap.set(row.id, row);
      }
    }
    state.shortcuts = [...shortcutMap.values()];

    // 3. Project notes: keep higher revision per projectId.
    const mergedNotes = { ...disk.notes };
    for (const [pid, localNote] of Object.entries(state.notes)) {
      if (retiredSet.has(pid)) {
        delete mergedNotes[pid];
        continue;
      }
      const diskNote = mergedNotes[pid];
      if (!diskNote || Number(localNote?.revision || 0) >= Number(diskNote?.revision || 0)) {
        mergedNotes[pid] = localNote;
      }
    }
    state.notes = mergedNotes;

    // 4. Conversations: higher epoch wins; otherwise newer updatedAt / fuller message list.
    const mergedConversations = { ...disk.conversations };
    for (const [sid, localConv] of Object.entries(state.conversations)) {
      const diskConv = mergedConversations[sid];
      if (!diskConv) {
        mergedConversations[sid] = localConv;
        continue;
      }
      const localEpoch = localConv.epoch || 0;
      const diskEpoch = diskConv.epoch || 0;
      if (localEpoch > diskEpoch) {
        mergedConversations[sid] = localConv;
      } else if (diskEpoch > localEpoch) {
        mergedConversations[sid] = diskConv;
      } else {
        const localTime = Date.parse(localConv.updatedAt || '') || 0;
        const diskTime = Date.parse(diskConv.updatedAt || '') || 0;
        if (localTime >= diskTime) mergedConversations[sid] = localConv;
      }
    }
    state.conversations = mergedConversations;

    // 5. Scalar slices: keep disk value unless dirty locally.
    if (!dirtySlices.has('onboarding')) state.onboarding = disk.onboarding;
    if (!dirtySlices.has('quotaConnections')) state.quotaConnections = disk.quotaConnections;
    if (!dirtySlices.has('planConnection')) state.planConnection = disk.planConnection;
    if (!dirtySlices.has('briefConnection')) state.briefConnection = disk.briefConnection;
    if (!dirtySlices.has('assistant') || Number(disk.assistant.revision || 0) > Number(state.assistant.revision || 0)) {
      state.assistant = disk.assistant;
    }
    if (!dirtySlices.has('ai')) state.ai = disk.ai;
    state.today = disk.today;
    state.editions = disk.editions;
    state.threads = disk.threads;
    state.codexThreads = disk.codexThreads;
    state.automations = disk.automations;
  }

  function save(options = {}) {
    if (resetting) return { ok: false, skipped: true };
    if (options.slice) dirtySlices.add(options.slice);
    const wasDegraded = !persistenceStore.getSnapshot().ok;
    if (wasDegraded) {
      mergeWithLatestDiskState();
    }
    const serialized = JSON.stringify(state);
    const result = writeKey(storeKey, serialized);
    if (result.ok) {
      lastWrittenRaw = serialized;
      dirtySlices.clear();
      if (wasDegraded) {
        persistenceStore.set({ ok: true, mode: 'local', reason: '', lastFailedAt: null });
        syncRoomsFromState();
      }
      return result;
    }
    markMainStoreDegraded(result, Boolean(options.silent));
    return result;
  }

  let lastRefreshDispatchAt = 0;
  let trailingRefreshTimer = null;
  function refresh() {
    if (resetting) return;
    // Trigger immediate assistant/attention refresh (unthrottled in client.js via visibilitychange)
    document.dispatchEvent(new Event('visibilitychange'));
    const now = Date.now();
    const elapsed = now - lastRefreshDispatchAt;
    if (elapsed >= 1050) {
      clearTimeout(trailingRefreshTimer);
      trailingRefreshTimer = null;
      lastRefreshDispatchAt = now;
      window.dispatchEvent(new Event('focus'));
    } else {
      clearTimeout(trailingRefreshTimer);
      trailingRefreshTimer = setTimeout(() => {
        trailingRefreshTimer = null;
        if (resetting) return;
        lastRefreshDispatchAt = Date.now();
        document.dispatchEvent(new Event('visibilitychange'));
        window.dispatchEvent(new Event('focus'));
      }, Math.max(100, 1080 - elapsed));
    }
  }

  const statusStore = storeSnapshot(new Map());
  const sessionList = storeSnapshot({ phase: 'ready', ids: [] });
  const sessionDirectory = storeSnapshot([]);
  const rooms = new Map();

  function sessionLabel(sessionId) {
    if (sessionId === (state.defaultAssistantId || defaultAssistantId)) return '个人工作台 AI 助手';
    const harness = state.threads.find(row => row.id === sessionId);
    if (harness?.title) return harness.title;
    const codex = state.codexThreads.find(row => row.id === sessionId);
    if (codex?.title) return codex.title;
    const shortcut = state.shortcuts.find(row => row.threadId === sessionId);
    if (shortcut?.title) return shortcut.title;
    return '工作台助手';
  }
  function sessionSource(sessionId) {
    if (state.codexThreads.some(row => row.id === sessionId)) return 'codex';
    return 'harness';
  }

  function syncDirectory() {
    const defId = state.defaultAssistantId || defaultAssistantId;
    const orderedIds = [...new Set([
      defId,
      ...state.threads.map(row => row.id),
      ...state.codexThreads.map(row => row.id),
      ...Object.keys(state.conversations),
      ...rooms.keys()
    ])];
    sessionList.set({ phase: 'ready', ids: orderedIds });
    const entries = orderedIds.map(sid => {
      const snap = rooms.get(sid)?.snapshot.getSnapshot() || state.conversations[sid];
      const pending = Boolean(snap?.pendingInteraction);
      const count = Array.isArray(snap?.messages) ? snap.messages.length : 0;
      const isDefault = sid === defId;
      return {
        id: sid,
        title: sessionLabel(sid),
        source: sessionSource(sid),
        isDefault,
        pending,
        messageCount: count
      };
    });
    sessionDirectory.set(entries);
  }

  function recoverMessages(rawMessages) {
    return (Array.isArray(rawMessages) ? rawMessages : []).map(row => {
      if (!row.streaming) return row;
      const preserved = typeof row.text === 'string' && row.text.trim()
        ? row.text
        : '回复在页面刷新时中断，可重新发送继续。';
      return { ...row, text: preserved, streaming: false, interrupted: true };
    });
  }

  function room(sessionId) {
    if (!sessionPattern.test(sessionId)) fail('对话编号无效。');
    if (!rooms.has(sessionId)) {
      const stored = state.conversations[sessionId] || { messages: [], pendingInteraction: null, epoch: 0, updatedAt: stamp() };
      const hadInterrupted = (stored.messages || []).some(row => row.streaming);
      const messages = recoverMessages(stored.messages);
      const epoch = Number.isInteger(stored.epoch) && stored.epoch >= 0 ? stored.epoch : 0;
      const snapshot = storeSnapshot({
        openState: 'ready',
        running: Boolean(stored.pendingInteraction),
        pendingInteraction: stored.pendingInteraction || null,
        messages,
        epoch,
        updatedAt: stored.updatedAt || stamp()
      });
      rooms.set(sessionId, { sessionId, snapshot, events: channel(), generation: 0, epoch });
      state.conversations[sessionId] = {
        messages,
        pendingInteraction: stored.pendingInteraction || null,
        epoch,
        updatedAt: stored.updatedAt || stamp()
      };
      statusStore.set(new Map(statusStore.getSnapshot()).set(sessionId, snapshot.getSnapshot()));
      if (hadInterrupted) bootMutated = true;
      syncDirectory();
    }
    return rooms.get(sessionId);
  }

  function syncAiRecord(sessionId, snap) {
    const existing = state.ai.items.find(item => item.id === sessionId);
    if (!existing) return;
    existing.pendingInput = snap.pendingInteraction?.kind === 'approval' ? ['approval'] : [];
    existing.running = Boolean(snap.running && !snap.pendingInteraction);
    existing.updatedAt = snap.updatedAt || stamp();
  }

  function publish(record, patch, persist = false) {
    const prev = record.snapshot.getSnapshot();
    const nextEpoch = Number.isInteger(patch.epoch) ? patch.epoch : record.epoch;
    record.epoch = nextEpoch;
    const snapshot = { ...prev, ...patch, epoch: nextEpoch, updatedAt: stamp() };
    state.conversations[record.sessionId] = {
      messages: snapshot.messages,
      pendingInteraction: snapshot.pendingInteraction,
      epoch: nextEpoch,
      updatedAt: snapshot.updatedAt
    };
    syncAiRecord(record.sessionId, snapshot);
    record.snapshot.set(snapshot);
    statusStore.set(new Map(statusStore.getSnapshot()).set(record.sessionId, snapshot));
    syncDirectory();
    if (persist) save({ slice: 'conversations' });
  }

  function event(record, type, payload) { record.events.emit({ event: { type, data: payload } }); }

  function append(record, message, patch = {}, persist = true) {
    publish(record, { messages: [...record.snapshot.getSnapshot().messages, { id: id(), ...message }], ...patch }, persist);
  }

  function syncRoomsFromState() {
    const nextStatuses = new Map(statusStore.getSnapshot());
    for (const [sid, record] of rooms.entries()) {
      const incoming = state.conversations[sid];
      if (!incoming) continue;
      const localSnap = record.snapshot.getSnapshot();
      const incomingEpoch = incoming.epoch || 0;
      const localEpoch = record.epoch || 0;
      const locallyStreaming = Boolean(localSnap.running && !localSnap.pendingInteraction);
      if (locallyStreaming && incomingEpoch <= localEpoch) continue;
      if (incomingEpoch > localEpoch) {
        record.generation += 1;
        record.epoch = incomingEpoch;
        dirtyStreamSessions.delete(sid);
        event(record, 'turn/end', { turn: id(), reason: { kind: 'completed' } });
      }
      const nextSnap = {
        openState: 'ready',
        running: Boolean(incoming.pendingInteraction),
        pendingInteraction: incoming.pendingInteraction || null,
        messages: recoverMessages(incoming.messages),
        epoch: Math.max(localEpoch, incomingEpoch),
        updatedAt: incoming.updatedAt || stamp()
      };
      record.snapshot.set(nextSnap);
      nextStatuses.set(sid, nextSnap);
    }
    statusStore.set(nextStatuses);
    for (const sid of Object.keys(state.conversations)) {
      if (!rooms.has(sid)) room(sid);
    }
    syncDirectory();
  }

  function syncFromStorage() {
    if (resetting || !persistenceStore.getSnapshot().ok) return;
    const raw = readKey(storeKey);
    if (!raw || raw === lastWrittenRaw) return;
    let parsed;
    try { parsed = JSON.parse(raw); } catch { return; }
    if (!isPlainObject(parsed)) return;
    const merged = normalizeState(parsed, data.createInitialState());
    state.today = merged.today;
    state.editions = merged.editions;
    state.tasks = merged.tasks;
    state.shortcuts = merged.shortcuts;
    state.notes = merged.notes;
    state.threads = merged.threads;
    state.codexThreads = merged.codexThreads;
    state.ai = merged.ai;
    state.automations = merged.automations;
    state.onboarding = merged.onboarding;
    state.quotaConnections = merged.quotaConnections;
    state.planConnection = merged.planConnection;
    state.briefConnection = merged.briefConnection;
    state.assistant = merged.assistant;
    state.retired = merged.retired;
    state.defaultAssistantId = merged.defaultAssistantId;

    const nextStatuses = new Map(statusStore.getSnapshot());
    const nextConversations = { ...merged.conversations };
    for (const [sid, record] of rooms.entries()) {
      const localSnap = record.snapshot.getSnapshot();
      const incoming = merged.conversations[sid];
      const incomingEpoch = incoming?.epoch || 0;
      const localEpoch = record.epoch || 0;
      const locallyStreaming = Boolean(localSnap.running && !localSnap.pendingInteraction);

      // If another tab explicitly cleared this session (higher epoch), abort local stream immediately.
      if (incoming && incomingEpoch > localEpoch) {
        record.generation += 1;
        record.epoch = incomingEpoch;
        dirtyStreamSessions.delete(sid);
        const nextSnap = {
          openState: 'ready',
          running: Boolean(incoming.pendingInteraction),
          pendingInteraction: incoming.pendingInteraction || null,
          messages: recoverMessages(incoming.messages),
          epoch: incomingEpoch,
          updatedAt: incoming.updatedAt || stamp()
        };
        record.snapshot.set(nextSnap);
        nextStatuses.set(sid, nextSnap);
        nextConversations[sid] = {
          messages: nextSnap.messages,
          pendingInteraction: nextSnap.pendingInteraction,
          epoch: incomingEpoch,
          updatedAt: nextSnap.updatedAt
        };
        event(record, 'turn/end', { turn: id(), reason: { kind: 'completed' } });
        continue;
      }

      if (locallyStreaming) {
        nextConversations[sid] = {
          messages: localSnap.messages,
          pendingInteraction: localSnap.pendingInteraction,
          epoch: localEpoch,
          updatedAt: localSnap.updatedAt || stamp()
        };
        continue;
      }
      if (!incoming) continue;
      const incomingMessages = recoverMessages(incoming.messages);
      const nextSnap = {
        openState: 'ready',
        running: Boolean(incoming.pendingInteraction),
        pendingInteraction: incoming.pendingInteraction || null,
        messages: incomingMessages,
        epoch: Math.max(localEpoch, incomingEpoch),
        updatedAt: incoming.updatedAt || stamp()
      };
      record.epoch = nextSnap.epoch;
      record.snapshot.set(nextSnap);
      nextStatuses.set(sid, nextSnap);
    }
    state.conversations = nextConversations;
    statusStore.set(nextStatuses);
    lastWrittenRaw = raw;
    for (const sid of Object.keys(merged.conversations)) {
      if (!rooms.has(sid)) room(sid);
    }
    syncDirectory();
  }

  window.addEventListener('storage', storageEvent => {
    if (resetting || storageEvent.key !== storeKey) return;
    syncFromStorage();
    refresh();
  });

  function flushBeforeUnload() {
    if (!resetting && dirtyStreamSessions.size > 0) {
      save({ silent: true, slice: 'conversations' });
      dirtyStreamSessions.clear();
    }
  }
  window.addEventListener('pagehide', flushBeforeUnload);
  window.addEventListener('beforeunload', flushBeforeUnload);

  function plan(date) {
    day(date);
    const groups = new Map();
    const items = [];
    for (const row of state.tasks) {
      if (row.archived || !row.dueDate || date < row.dueDate || date > (row.endDate || row.dueDate)) continue;
      const task = { ...row, text: row.title, checked: row.status === 'done' };
      items.push(task);
      const group = groups.get(row.group) || { title: row.group, tasks: [], items: [] };
      group.tasks.push(task);
      group.items.push({ type: 'task', task, children: row.note ? [{ type: 'note', id: row.id + '-note', text: row.note, children: [] }] : [] });
      groups.set(row.group, group);
    }
    return { date, source: 'profile', availability: items.length ? 'connected' : 'empty', title: '今日计划', canCheck: true, items, groups: [...groups.values()] };
  }
  function addTask(input) {
    const title = text(input.title, 200);
    const date = day(input.date);
    const task = {
      id: id(),
      title,
      dueDate: date,
      status: 'todo',
      revision: 1,
      group: '下午',
      source: 'profile',
      canCheck: true,
      owner: 'human',
      priority: 'normal',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      archived: false,
      link: null,
      custom: true
    };
    state.tasks.push(task);
    dirtySlices.add('tasks');
    return task;
  }
  function weekPlan(week) {
    if (new Date(day(week) + 'T12:00:00Z').getUTCDay() !== 1) fail('请选择周一日期。');
    const days = {};
    for (let index = 0; index < 7; index++) {
      const date = shiftDay(week, index);
      days[date] = plan(date).items;
    }
    const unscheduled = state.tasks
      .filter(task => !task.dueDate && task.weekOf >= week && task.weekOf <= shiftDay(week, 6))
      .map(task => ({ ...task, checked: task.status === 'done' }));
    return { week, days, unscheduled, source: 'profile', availability: 'connected', checkedAt: stamp() };
  }
  function calendar(month, week) {
    const first = day(month + '-01');
    const days = {};
    for (let date = first; date.startsWith(month); date = shiftDay(date, 1)) {
      if (week && (date < week || date > shiftDay(week, 6))) continue;
      const items = plan(date).items;
      if (items.length) days[date] = { status: 'available', count: items.length, done: items.filter(task => task.checked).length, first: items[0], items };
    }
    return { month, days, source: 'profile', availability: 'connected' };
  }

  function buildAiOverview() {
    const byId = new Map();
    for (const item of state.ai.items) {
      if (!sessionPattern.test(item.id)) continue;
      const snap = rooms.get(item.id)?.snapshot.getSnapshot() || state.conversations[item.id];
      const pendingInput = snap
        ? (snap.pendingInteraction?.kind === 'approval' ? ['approval'] : [])
        : (Array.isArray(item.pendingInput) ? item.pendingInput : []);
      const running = snap ? Boolean(snap.running && !snap.pendingInteraction) : Boolean(item.running);
      byId.set(item.id, {
        ...item,
        running,
        pendingInput,
        updatedAt: snap?.updatedAt || item.updatedAt || stamp()
      });
    }
    for (const [sid, record] of rooms.entries()) {
      const snap = record.snapshot.getSnapshot();
      const hasApproval = snap.pendingInteraction?.kind === 'approval';
      const isRunning = Boolean(snap.running && !snap.pendingInteraction);
      if (!byId.has(sid) && (hasApproval || isRunning)) {
        byId.set(sid, {
          id: sid,
          title: sessionLabel(sid),
          source: sessionSource(sid),
          followed: true,
          running: isRunning,
          queue: 0,
          updatedAt: snap.updatedAt || stamp(),
          pendingInput: hasApproval ? ['approval'] : []
        });
      }
    }
    return { availability: state.ai.availability || 'connected', items: [...byId.values()] };
  }

  function activity() {
    return {
      ai: buildAiOverview(),
      automations: state.automations,
      brief: { ...state.editions[0], previousReview: state.editions[1]?.review }
    };
  }

  function read(action, query) {
    syncFromStorage();
    switch (action) {
      case 'dashboard':
        return {
          today: state.today,
          checkedAt: stamp(),
          onboarding: state.onboarding,
          plan: plan(state.today),
          tasks: { today: state.today, items: state.tasks, archived: [] },
          threads: state.threads,
          organization: { projects: [], canOpenTodayPlan: true },
          canOpenTodayPlan: true,
          ...activity()
        };
      case 'assistants': return activity();
      case 'plan': return plan(query.get('date') || state.today);
      case 'weeklyPlan': return weekPlan(query.get('week'));
      case 'calendar': return calendar(query.get('month'), query.get('week'));
      case 'projects': return { shortcuts: state.shortcuts, projects: [], threads: state.codexThreads, notes: state.notes, availability: 'connected', writeBlocked: false };
      case 'projectNotes': return { notes: state.notes, writeBlocked: false };
      case 'briefArchive': {
        const date = query.get('date');
        return { today: state.today, dates: state.editions.map(row => row.date), edition: date ? state.editions.find(row => row.date === day(date)) || null : state.editions[0] };
      }
      case 'usage': {
        if (Date.now() - Date.parse(state.usage.checkedAt) >= 60000) state.usage = data.makeUsage(Date.now());
        return state.usage;
      }
      case 'quotaConnections':
      case 'planConnection':
      case 'briefConnection':
        return state[action];
      case 'releaseStatus': return { available: null };
      case 'uiRelease': return { available: false };
      default: fail('未知的读取操作。');
    }
  }

  function checkRevision(current, expected) {
    if (current !== expected) fail('记录已有变化，请刷新后重试。', 409);
  }
  function projectFields(input) {
    if (!['harness', 'codex'].includes(input.source) || !sessionPattern.test(input.threadId) || (input.source === 'codex' && !uuidPattern.test(input.threadId))) {
      fail('请选择有效的开发对话。');
    }
    return {
      title: text(input.title, 50),
      threadId: input.threadId,
      source: input.source,
      progress: String(input.progress || '').slice(0, 120),
      version: String(input.version || '').slice(0, 40),
      icon: ['app', 'code', 'writing', 'design'].includes(input.icon) ? input.icon : 'app'
    };
  }
  function shortcuts(input) {
    const list = () => ({ items: state.shortcuts, retired: state.retired, writeBlocked: false });
    const existing = fields => state.shortcuts.find(row => row.source === fields.source && row.threadId === fields.threadId);
    switch (input.action) {
      case 'list': return list();
      case 'create': {
        const fields = projectFields(input);
        const found = existing(fields);
        if (found) return found;
        const row = { ...fields, id: id(), revision: 1 };
        state.shortcuts.push(row);
        dirtySlices.add('shortcuts');
        return row;
      }
      case 'import': {
        const rows = input.items.map(item => ({ ...projectFields(item), id: item.id, revision: 1 }));
        for (const row of rows) {
          if (uuidPattern.test(row.id) && !existing(row) && !state.retired.includes(row.id) && !state.shortcuts.some(item => item.id === row.id)) {
            state.shortcuts.push(row);
          }
        }
        dirtySlices.add('shortcuts');
        return list();
      }
      case 'remove':
      case 'update': {
        const row = state.shortcuts.find(item => item.id === input.id);
        if (!row) fail('项目不存在。', 404);
        checkRevision(row.revision, input.expectedRevision);
        dirtySlices.add('shortcuts');
        if (input.action === 'update') {
          const fields = projectFields({ ...row, ...input.patch });
          if (existing(fields) && existing(fields) !== row) fail('这段对话已有项目入口。');
          Object.assign(row, fields, { revision: row.revision + 1 });
          return row;
        }
        state.shortcuts = state.shortcuts.filter(item => item !== row);
        state.retired.push(row.id);
        delete state.notes[row.id];
        dirtySlices.add('notes');
        return { removed: true, id: row.id };
      }
      default: fail('未知项目操作。');
    }
  }
  function requirements(items) {
    if (!Array.isArray(items) || items.length > 100 || new Set(items.map(row => row.id)).size !== items.length) fail('需求列表格式无效。');
    return items.map(row => {
      if (!uuidPattern.test(row.id)) fail('需求编号无效。');
      return { id: row.id, title: text(row.title, 400), done: row.done === true, createdAt: Number.isFinite(row.createdAt) ? row.createdAt : Date.now() };
    });
  }
  function notes(input) {
    const result = () => ({ notes: state.notes, writeBlocked: false });
    const empty = () => ({ revision: 0, requirements: [], progress: '' });
    if (input.action === 'list') return result();
    if (input.action === 'import') {
      const imported = { ...state.notes };
      for (const [key, value] of Object.entries(input.notes)) {
        if (!state.shortcuts.some(row => row.id === key)) continue;
        const old = imported[key] || empty();
        const extra = requirements(value.requirements || []).filter(row => !old.requirements.some(item => item.id === row.id));
        if (extra.length || (!old.progress && value.progress)) {
          imported[key] = {
            progress: old.progress || String(value.progress || ''),
            requirements: [...old.requirements, ...extra],
            revision: old.revision + 1
          };
        }
      }
      state.notes = imported;
      dirtySlices.add('notes');
      return result();
    }
    if (!state.shortcuts.some(row => row.id === input.projectId)) fail('项目不存在。', 404);
    const old = state.notes[input.projectId] || empty();
    checkRevision(old.revision, input.expectedRevision);
    const next = { ...old, revision: old.revision + 1 };
    if (input.action === 'addRequirement') {
      const title = text(input.title, 400);
      if (old.requirements.some(row => row.title === title)) return result();
      next.requirements = [...old.requirements, { id: id(), title, done: false, createdAt: Date.now() }];
    } else if (input.action === 'save') {
      if ('progress' in input.patch) next.progress = String(input.patch.progress).slice(0, 1000);
      if ('requirements' in input.patch) next.requirements = requirements(input.patch.requirements);
    } else {
      fail('未知的需求操作。');
    }
    state.notes[input.projectId] = next;
    dirtySlices.add('notes');
    return result();
  }

  function focusGridCard(gridId, extraFocusSelector) {
    const card = document.querySelector('[data-grid-id="' + gridId + '"]');
    if (!card) return false;
    if (gridId === 'news' && card.getAttribute('data-folded') === 'true') {
      card.querySelector('.pw-brief-toggle')?.click();
    }
    card.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    if (extraFocusSelector) {
      setTimeout(() => { card.querySelector(extraFocusSelector)?.focus?.({ preventScroll: true }); }, 160);
    }
    return true;
  }

  function change(action, input) {
    syncFromStorage();
    switch (action) {
      case 'addPlanTask': return addTask(input);
      case 'checkPlanTask': {
        const task = state.tasks.find(row => row.id === input.id);
        if (!task || typeof input.checked !== 'boolean') fail('待办不存在或状态无效。');
        checkRevision(task.revision, input.revision);
        Object.assign(task, { status: input.checked ? 'done' : 'todo', revision: task.revision + 1, updatedAt: Date.now() });
        dirtySlices.add('tasks');
        return task;
      }
      case 'dismissExamples':
        dirtySlices.add('onboarding');
        return state.onboarding = { showExamples: false };
      case 'unfollowAssistant': {
        const item = state.ai.items.find(row => row.id === input.id);
        if (!item) fail('找不到这段对话。', 404);
        item.followed = false;
        dirtySlices.add('ai');
        return { id: item.id, followed: false };
      }
      case 'connectQuota':
      case 'disconnectQuota': {
        if ((input.provider || input.id) !== 'harness') fail('请选择当前 Harness 账户。');
        dirtySlices.add('quotaConnections');
        state.quotaConnections.accounts = action === 'connectQuota'
          ? [{
              id: 'harness',
              provider: 'harness',
              label: 'DeepSeek Harness',
              observedAt: stamp(),
              detail: '本地演示账户',
              state: 'ready',
              entries: [{ label: '充值余额', value: '128.60', unit: 'CNY' }, { label: '赠金', value: '20.00', unit: 'CNY' }]
            }]
          : [];
        return state.quotaConnections;
      }
      case 'pickPlanLocation': return { location: '~/Documents/DailyBriefs' };
      case 'connectPlan':
      case 'connectBrief':
      case 'disconnectPlan':
      case 'disconnectBrief': {
        const key = action.endsWith('Plan') ? 'planConnection' : 'briefConnection';
        dirtySlices.add(key);
        if (action.startsWith('disconnect')) return state[key] = { provider: null, managed: false, canPick: true };
        const detail = text(input.location, 4096);
        if (key === 'briefConnection') return state[key] = { provider: 'brief', detail, managed: false, lastReadAt: stamp(), canPick: true };
        const labels = { notion: 'Notion', feishu: '飞书', file: '本机文件', obsidian: 'Obsidian' };
        if (!Object.hasOwn(labels, input.provider)) fail('请选择计划来源。');
        return state[key] = { provider: input.provider, label: labels[input.provider], detail, lastReadAt: stamp(), itemCount: plan(state.today).items.length, canPick: true, hasNotionToken: false };
      }
      case 'projectShortcuts': return shortcuts(input);
      case 'projectNotes': return notes(input);
      case 'openCodexThread': {
        const targetId = typeof input?.id === 'string' && sessionPattern.test(input.id) ? input.id : null;
        if (!targetId) fail('无效的 Codex 对话编号。');
        const label = sessionLabel(targetId);
        const targetRoom = room(targetId);
        const existingMsgs = targetRoom.snapshot.getSnapshot().messages;
        if (!existingMsgs.length) {
          append(targetRoom, {
            role: 'assistant',
            text: `已进入「${label}」的本地模拟对话（原版对应 Codex 外部会话）。你可以直接粘贴刚复制的项目待办继续演示。`
          }, {}, true);
        }
        openSession(targetId);
        return { opened: true, sessionId: targetId };
      }
      case 'openHermesDaily': {
        focusGridCard('news');
        tell('已定位到 AI 每日精选');
        return { opened: true };
      }
      case 'openTodayPlan': {
        focusGridCard('plan', '.pw-task-form input');
        tell('已定位到今日计划');
        return { opened: true };
      }
      default: fail('未知操作。');
    }
  }

  function approval(record, turn, callId, title, detail) {
    const key = id();
    append(record, { role: 'assistant', approval: { key, title, detail, status: 'pending' } }, {
      running: true,
      pendingInteraction: { kind: 'approval', key, turn, callId }
    }, true);
    refresh();
  }

  for (const item of state.ai.items) {
    if (sessionPattern.test(item.id) && Array.isArray(item.pendingInput) && item.pendingInput.includes('approval') && !state.conversations[item.id]) {
      approval(room(item.id), id(), id(), '确认本周交付清单', '是否确认工作台本周的交付清单可以进入体验走查？');
      bootMutated = true;
    }
  }
  for (const sessionId of Object.keys(state.conversations)) {
    if (sessionPattern.test(sessionId)) room(sessionId);
  }
  const defId = state.defaultAssistantId || defaultAssistantId;
  room(defId);
  syncDirectory();

  let activeId = readKey(petKey);
  if (!activeId || !sessionList.getSnapshot().ids.includes(activeId)) {
    activeId = defId;
  }
  room(activeId);
  const initialPetWrite = writeKey(petKey, activeId);
  if (!initialPetWrite.ok) removeKeySafe('localStorage', petKey);
  if (bootMutated) save({ silent: true });

  const activeView = storeSnapshot(activeId);

  function ensureDrawerOpen(contextText) {
    const drawer = document.getElementById('hbc-assistant-drawer');
    if (drawer?.dataset.open !== 'true') {
      document.querySelector('.pw-pet .hbc-dock-actions button:last-child')?.click();
    }
    if (contextText) append(room(activeId), { role: 'assistant', text: String(contextText) }, {}, true);
  }

  function persistPetSelection(targetId) {
    const res = writeKey(petKey, targetId);
    if (!res.ok) {
      removeKeySafe('localStorage', petKey);
      reportAuxiliaryWriteFailure(res, false);
    }
  }

  function openSession(sessionId, options = {}) {
    syncFromStorage();
    const label = sessionLabel(sessionId);
    room(sessionId);
    activeId = sessionId;
    persistPetSelection(activeId);
    try { window.sessionStorage.setItem(openKey, 'true'); } catch {}
    activeView.set(activeId);
    requestAnimationFrame(() => {
      ensureDrawerOpen(options.contextText);
      setTimeout(() => ensureDrawerOpen(), 60);
    });
    if (!options.silent) tell('已打开对话 · ' + label);
  }

  function switchSession(sessionId) {
    if (!sessionPattern.test(sessionId)) return;
    openSession(sessionId, { silent: true });
  }

  function resetSession(sessionId) {
    syncFromStorage();
    const targetId = sessionId || activeId;
    if (!sessionPattern.test(targetId)) return { ok: false };
    const record = room(targetId);
    record.generation += 1;
    dirtyStreamSessions.delete(targetId);
    const nextEpoch = (record.epoch || 0) + 1;
    publish(record, { messages: [], running: false, pendingInteraction: null, epoch: nextEpoch }, true);
    event(record, 'turn/end', { turn: id(), reason: { kind: 'completed' } });
    refresh();
    tell('已清空当前会话 · ' + sessionLabel(targetId));
    return { ok: true };
  }

  function observe(subscription, signal, initial) {
    return {
      [Symbol.asyncIterator]() {
        let queue = initial ? [initial()] : [];
        let pending = [];
        let closed = false;
        let remove = noop;
        function close() {
          closed = true;
          remove();
          signal?.removeEventListener('abort', close);
          queue = [];
          for (const resolve of pending.splice(0)) resolve({ done: true });
          return { done: true };
        }
        if (signal?.aborted) close();
        else {
          remove = subscription(value => {
            if (pending.length) pending.shift()({ value, done: false });
            else queue.push(value);
          });
          signal?.addEventListener('abort', close, { once: true });
        }
        return {
          next() {
            return closed
              ? Promise.resolve({ done: true })
              : queue.length
                ? Promise.resolve({ value: queue.shift(), done: false })
                : new Promise(resolve => pending.push(resolve));
          },
          return: async () => close()
        };
      }
    };
  }

  function responseText(input) {
    const todayPlan = plan(state.today);
    const todo = todayPlan.items.filter(row => !row.checked);
    if (/添加(?:一条|一个|一项)?待办|加待办|^(?:请|帮我|请帮我|给我)?安排|(?:帮我|给我)安排/.test(input)) {
      const title = input.replace(/^.*?(?:添加(?:一条|一个|一项)?待办|加待办|安排)(?:事项|任务)?[：:\s，、]*/, '').replace(/[。！]$/, '').trim();
      if (!title) return '想安排什么事？可以发“添加待办：准备周五的演示材料”。';
      syncFromStorage();
      const task = addTask({ title: title.slice(0, 200), date: state.today });
      save({ slice: 'tasks' });
      refresh();
      return `已把「${task.title}」加入今天的计划。现在还有 ${todo.length + 1} 项待办，完成后可以直接勾选。`;
    }
    const sections = [];
    if (/用量|额度/i.test(input)) {
      const usage = read('usage');
      sections.push(
        usage.day.sources.map(row => `${row.source} 今天使用了 ${row.total.toLocaleString('zh-CN')} Token，主要模型是 ${row.models[0].name}。`).join('\n')
        + '\nCodex 的 5 小时窗口剩余 ' + usage.quotas[0].windows[0].remaining + '%。'
      );
    }
    if (/日报|精选/.test(input)) {
      sections.push(`今天的头条是「${state.editions[0].items[0].title}」。\n${state.editions[0].items[0].summary}\n还有 ${state.editions[0].items.length - 1} 条简讯可以在日报卡片中展开阅读。`);
    }
    if (/进展|周报|项目/.test(input)) {
      sections.push(
        `当前关注 ${state.shortcuts.length} 个项目。\n`
        + state.shortcuts.map(row => `• ${row.title}：${state.notes[row.id]?.progress || row.progress || '已建立项目入口'}，还有 ${(state.notes[row.id]?.requirements || []).filter(item => !item.done).length} 项需求。`).join('\n')
      );
    }
    if (/计划|待办|安排/.test(input)) {
      sections.push(
        `今天共 ${todayPlan.items.length} 项安排，已完成 ${todayPlan.items.length - todo.length} 项。`
        + (todo.length ? '\n待办依次是：\n' + todo.map((task, index) => `${index + 1}. ${task.title}`).join('\n') : '今天的清单已经清空。')
      );
    }
    if (sections.length) return sections.join('\n\n');
    const role = state.assistant.revision > 1 && state.assistant.prompt ? `按你保存的工作方式「${state.assistant.prompt.slice(0, 48)}」，` : '';
    return `${role}我们可以先把「${input.slice(0, 70)}」拆成一个今天能完成的步骤。${todo.length ? `今天的清单上还有「${todo[0].title}」。` : ''}你希望我帮你梳理项目进展，还是把具体事项加进待办？`;
  }

  async function finish(record, turn, callId, reply, generation) {
    syncFromStorage();
    if (record.generation !== generation || resetting) return;
    event(record, 'tool/result', { turn, message: { toolCallId: callId } });
    const messageId = id();
    const chunks = reply.match(/[\s\S]{1,12}/gu) || [reply];
    dirtyStreamSessions.add(record.sessionId);
    append(record, { id: messageId, role: 'assistant', text: '', streaming: true }, {}, false);
    for (let index = 0; index < chunks.length; index++) {
      await delay(70);
      syncFromStorage();
      if (record.generation !== generation || resetting) {
        dirtyStreamSessions.delete(record.sessionId);
        return;
      }
      const chunk = chunks[index];
      const messages = record.snapshot.getSnapshot().messages.map(message =>
        message.id === messageId ? { ...message, text: message.text + chunk } : message
      );
      const shouldPersist = index === 0 || index % 2 === 0;
      publish(record, { messages }, shouldPersist);
      event(record, 'assistant/live-chunk', { turn, chunk: { type: 'text-delta', text: chunk } });
    }
    syncFromStorage();
    if (record.generation !== generation || resetting) {
      dirtyStreamSessions.delete(record.sessionId);
      return;
    }
    dirtyStreamSessions.delete(record.sessionId);
    const messages = record.snapshot.getSnapshot().messages.map(message =>
      message.id === messageId ? { ...message, streaming: false, interrupted: false } : message
    );
    publish(record, { messages, running: false }, true);
    event(record, 'turn/end', { turn, reason: { kind: 'completed' } });
    refresh();
  }

  async function sendMessage(sessionId, input) {
    syncFromStorage();
    const record = room(sessionId || activeId);
    const message = String(input || '').trim();
    if (!message || record.snapshot.getSnapshot().running) return;
    const generation = record.generation;
    const turn = id();
    const callId = id();
    append(record, { role: 'user', text: message }, { running: true }, true);
    refresh();
    event(record, 'turn/start', { turn });
    event(record, 'step/start', { turn });
    await delay(550);
    syncFromStorage();
    if (record.generation !== generation || resetting) return;
    event(record, 'tool/call', { turn, callId });
    await delay(650);
    syncFromStorage();
    if (record.generation !== generation || resetting) return;
    if (/审批|确认|演示等待/.test(message)) {
      approval(record, turn, callId, '确认工作台操作', '是否同意完成这次本地审批，并将结果记录在对话中？');
      return;
    }
    await finish(record, turn, callId, responseText(message), generation);
  }

  async function resolveApproval(sessionId, key, approved) {
    syncFromStorage();
    const record = room(sessionId || activeId);
    const current = record.snapshot.getSnapshot();
    const request = current.pendingInteraction;
    if (!request || request.key !== key) return;
    const generation = record.generation;
    const messages = current.messages.map(message =>
      message.approval?.key === key
        ? { ...message, approval: { ...message.approval, status: approved ? 'approved' : 'rejected' } }
        : message
    );
    publish(record, { messages, pendingInteraction: null }, true);
    refresh();
    await finish(
      record,
      request.turn,
      request.callId,
      approved ? '已记录你的同意，这项审批已完成。' : '已记录你的拒绝，这项操作已取消。',
      generation
    );
  }

  function assistantRequest(input) {
    syncFromStorage();
    if (input.action === 'read') return state.assistant;
    if (input.action === 'bind') {
      room(input.sessionId);
      activeId = input.sessionId;
      persistPetSelection(activeId);
      return { bound: true };
    }
    if (input.action !== 'save' || typeof input.prompt !== 'string' || input.prompt.length > 12000) fail('角色设置无效。');
    checkRevision(state.assistant.revision, input.revision);
    dirtySlices.add('assistant');
    return state.assistant = { revision: state.assistant.revision + 1, prompt: input.prompt };
  }

  function redflow(action, query) {
    if (action === 'status') return { connected: state.redflow.connected, account: state.redflow.account };
    if (action === 'list') return { items: state.redflow.runs.map(run => run.status === 'running' ? { ...run, heartbeat_at: stamp() } : run) };
    if (action === 'detail') return state.redflow.details[query.get('id')] || fail('内容不存在。', 404);
    fail('未知的内容操作。');
  }

  const nativeFetch = window.fetch.bind(window);
  function aborted(signal) {
    if (signal?.aborted) throw signal.reason || new DOMException('请求已取消', 'AbortError');
  }
  function json(value, status = 200) {
    return new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json;charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  window.fetch = async function (resource, options = {}) {
    const url = new URL(resource?.url || resource, baseURL);
    const signal = options.signal || resource?.signal;
    aborted(signal);
    if (url.origin !== location.origin || ![apiPath, apiPath + '/assistant', '/api/redflow-workbench'].includes(url.pathname)) {
      return nativeFetch(resource, options);
    }
    const method = String(options.method || resource?.method || 'GET').toUpperCase();
    try {
      syncFromStorage();
      if (state.today !== data.localDay()) {
        rollDate(data.createInitialState());
        save({ silent: true });
      }
      let body;
      if (method === 'POST') {
        body = JSON.parse(options.body !== undefined ? options.body : await resource.text());
        aborted(signal);
      } else if (method !== 'GET') {
        fail('不支持此请求方式。', 405);
      }
      const query = url.searchParams;
      const action = query.get('action');
      if (url.pathname === apiPath + '/assistant') {
        const value = assistantRequest(body || { action: 'read' });
        let persisted = true;
        if (body && body.action === 'save') persisted = save({ slice: 'assistant' }).ok;
        return json({ ...value, persisted });
      }
      if (url.pathname === '/api/redflow-workbench') return json({ value: redflow(action, query) });
      if (action === 'briefImage' && !body) {
        return new Response(decodeURIComponent(data.getBriefCover(query.get('date')).split(',')[1]), { headers: { 'Content-Type': 'image/svg+xml' } });
      }
      const value = body ? change(body.action, body.input || {}) : read(action, query);
      let persisted = true;
      if (body && body.input?.action !== 'list') {
        persisted = save().ok;
      }
      return json({ value, persisted });
    } catch (error) {
      aborted(signal);
      return json({ error: error.message }, error.status || 400);
    }
  };

  const slots = new Map();
  const dicts = new Map();
  const locale = storeSnapshot(readKey('xuanqing-replica:locale') === 'en' ? 'en' : 'zh');
  const SessionContext = React.createContext(null);
  const appPanel = 'dsh-personal-workbench';
  const panelInfo = storeSnapshot({ activePanelId: appPanel });

  function renderSlot(name, props) {
    const Component = slots.get(name);
    return Component ? React.createElement(Component, { ...props, renderFactorySlot }) : null;
  }
  function SessionProvider({ session, children }) {
    return React.createElement(SessionContext.Provider, { value: session.sessionId }, children);
  }
  function useSessionStatus(selector) {
    return selector(React.useSyncExternalStore(statusStore.subscribe, statusStore.getSnapshot));
  }
  function Conversation(props) {
    const sessionId = React.useContext(SessionContext) || activeId;
    return window.XUANQING_CHAT_VIEW ? React.createElement(window.XUANQING_CHAT_VIEW, { ...props, sessionId }) : null;
  }
  function AssistantSlot(props) {
    const selected = React.useSyncExternalStore(activeView.subscribe, activeView.getSnapshot);
    const Component = slots.get('dsh.personalWorkbenchCat.assistant');
    return Component ? React.createElement(Component, { ...props, key: selected, renderSlot, SessionProvider, useSessionStatus }) : null;
  }
  function renderFactorySlot(name, props) {
    if (name === 'conversation.content') return React.createElement(Conversation, props);
    if (name === 'dsh.personalWorkbenchCat.assistant') return React.createElement(AssistantSlot, props);
    return renderSlot(name, props);
  }
  function register(meta, Component) {
    slots.set(meta.name, Component);
    return () => slots.delete(meta.name);
  }
  const cleanups = [];
  const ctx = {
    effect(fn) {
      const remove = fn();
      if (typeof remove === 'function') cleanups.push(remove);
      return remove;
    },
    inject(deps, fn) { return fn(ctx); },
    locale: {
      subscribe: locale.subscribe,
      getSnapshot: locale.getSnapshot,
      register(ns, lang, dict) {
        const key = ns + ':' + lang;
        dicts.set(key, dict);
        return () => dicts.delete(key);
      },
      bind(ns) { return key => dicts.get(ns + ':' + locale.getSnapshot())?.[key] ?? key; }
    },
    slots: { register, registerFactory: register, inject(name, fn) { return fn(); } },
    layout: {
      panelInfo,
      selectPanel(panel) {
        panelInfo.set({ activePanelId: panel || appPanel });
        if (panel === 'redflow-workbench') {
          focusGridCard('activity');
          tell('离线演示模式：运营助手外部面板不可用，已定位到助手进展卡');
        } else if (panel === 'schedules') {
          focusGridCard('activity');
          tell('离线演示模式：定时任务外部面板不可用，已定位到助手进展卡');
        } else {
          tell('已切换到面板 · ' + (panel || '个人 AI 工作台'));
        }
      }
    },
    sessions: {
      list: sessionList,
      create() {
        if (activeId && rooms.has(activeId)) return activeId;
        const sessionId = id();
        room(sessionId);
        activeId = sessionId;
        save({ silent: true, slice: 'conversations' });
        return sessionId;
      },
      retain(sessionId) {
        const session = room(sessionId).snapshot;
        return { sessionId, binding: { session }, ready: Promise.resolve({ session }), release: noop };
      }
    },
    remote: {
      session: {
        observeState({ sessionId }, signal) {
          const store = room(sessionId).snapshot;
          return observe(store.subscribe, signal, store.getSnapshot);
        },
        observeEvent({ address }, signal) {
          return observe(room(address.sessionId).events.subscribe, signal);
        }
      },
      pluginManager: { async install() { return { ok: true }; } }
    },
    uiWorkspace: { openSession },
    workspaces: { list: storeSnapshot({ phase: 'ready', state: 'ready', archivedSessionIds: [] }) },
    uiSession: { sessionStatus: statusStore },
    modules: { entries: { state: storeSnapshot({ failures: [] }), reload: async () => { tell('当前已是离线工作台版本。'); } } }
  };

  window.__ModuleLoader__ = {
    load(def) {
      while (cleanups.length) cleanups.pop()();
      const mod = def.factory(name => {
        if (name === 'react') return React;
        if (name === 'react-dom') return window.ReactDOM;
        fail('缺少模块 ' + name);
      });
      mod.apply(ctx);
    }
  };

  // Clear the appearance object store directly via open(v1) + clear() instead of deleteDatabase(),
  // so another open tab never causes an un-cancellable queued database deletion after reset aborts.
  async function clearAppearanceStore() {
    let idb;
    try { idb = window.indexedDB; } catch (error) {
      return { status: 'unavailable', error };
    }
    if (!idb || typeof idb.open !== 'function') {
      return { status: 'unavailable', error: null };
    }
    if (typeof idb.databases === 'function') {
      try {
        const list = await idb.databases();
        if (Array.isArray(list) && !list.some(entry => entry && entry.name === appearanceDbName)) {
          return { status: 'deleted', error: null };
        }
      } catch {}
    }
    return new Promise(resolve => {
      let settled = false;
      let abortedEmptyUpgrade = false;
      const done = result => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(result);
      };
      const timer = setTimeout(() => done({ status: 'blocked', error: null }), 4000);
      let request;
      try {
        request = idb.open(appearanceDbName, 1);
      } catch (error) {
        return done({ status: 'unavailable', error });
      }
      request.onupgradeneeded = () => {
        // Database did not exist yet; abort upgrade so we do not create an empty database.
        abortedEmptyUpgrade = true;
        try { request.transaction.abort(); } catch {}
      };
      request.onblocked = () => done({ status: 'blocked', error: null });
      request.onerror = () => {
        if (abortedEmptyUpgrade) return done({ status: 'deleted', error: null });
        done({ status: 'error', error: request.error || null });
      };
      request.onsuccess = () => {
        const db = request.result;
        if (settled) { try { db.close(); } catch {} return; }
        if (!db.objectStoreNames.contains('preferences')) {
          try { db.close(); } catch {}
          return done({ status: 'deleted', error: null });
        }
        try {
          const tx = db.transaction('preferences', 'readwrite');
          tx.objectStore('preferences').clear();
          tx.oncomplete = () => {
            try { db.close(); } catch {}
            done({ status: 'deleted', error: null });
          };
          tx.onerror = tx.onabort = () => {
            const err = tx.error || null;
            try { db.close(); } catch {}
            done({ status: 'error', error: err });
          };
        } catch (error) {
          try { db.close(); } catch {}
          done({ status: 'error', error });
        }
      };
    });
  }

  async function resetAllData() {
    if (resetting) return { ok: false, status: 'busy', message: '正在重置中，请稍候…' };
    const idbResult = await clearAppearanceStore();
    if (idbResult.status === 'blocked') {
      const message = '外观设置数据库正被其他标签页占用，请关闭其他工作台标签页后重试。';
      tell(message);
      return { ok: false, status: 'blocked', message };
    }
    if (idbResult.status === 'error') {
      const message = '清理外观设置数据失败，请重试。';
      tell(message);
      return { ok: false, status: 'error', message };
    }
    resetting = true;
    clearTimeout(trailingRefreshTimer);
    dirtyStreamSessions.clear();
    dirtySlices.clear();
    for (const record of rooms.values()) record.generation += 1;
    for (const storageName of ['localStorage', 'sessionStorage']) {
      try {
        const storage = window[storageName];
        for (let index = storage.length - 1; index >= 0; index--) {
          const key = storage.key(index);
          if (key && /^(?:dsh-personal-workbench|xuanqing-replica)(?:[:.\-]|$)/.test(key)) {
            storage.removeItem(key);
          }
        }
      } catch {}
    }
    location.reload();
    return { ok: true, status: idbResult.status };
  }

  window.XUANQING_HOST = {
    getLocale: locale.getSnapshot,
    setLocale(lang) {
      if (!['zh', 'en'].includes(lang)) return;
      const res = writeKey('xuanqing-replica:locale', lang);
      reportAuxiliaryWriteFailure(res, false);
      locale.set(lang);
    },
    subscribeHost: locale.subscribe,
    getSidebarComponent: () => slots.get('sidebar.panellist'),
    getMainComponent: () => slots.get('main'),
    renderFactorySlot,
    persistence: {
      getSnapshot: persistenceStore.getSnapshot,
      subscribe: persistenceStore.subscribe,
      retrySave() {
        const res = save({ silent: true });
        if (res.ok) {
          refresh();
          tell('已恢复本地保存');
        } else {
          markMainStoreDegraded(res, false);
        }
        return res;
      }
    },
    sessions: {
      getMessages: sessionId => room(sessionId || activeId).snapshot.getSnapshot(),
      subscribe: (sessionId, fn) => room(sessionId || activeId).snapshot.subscribe(fn),
      getDirectory: sessionDirectory.getSnapshot,
      subscribeDirectory: sessionDirectory.subscribe,
      getActiveSessionId: () => activeId,
      getDefaultSessionId: () => state.defaultAssistantId || defaultAssistantId,
      switchSession,
      resetSession,
      sendMessage,
      resolveApproval,
      triggerApprovalDemo: sessionId => sendMessage(sessionId, '演示等待审批')
    },
    openSessionDrawer: ensureDrawerOpen,
    onNotice: notices.subscribe,
    resetAllData
  };
})();
