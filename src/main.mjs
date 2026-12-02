import { definePlugin, hostCall } from '@jieapi/plugin-sdk';
import { PALETTE_IDS, SIZE_BASE, SIZE_RANGE, bubbleDims, dimsFor, invalidate, patch, read, write, CONTENT_BASE } from './settings.mjs';
import { LINES, LINES_EXTRA } from './lines.mjs';
import { DEFAULT_TOOL_LABELS, TOOL_LABEL_ITEMS } from './toolLabels.mjs';
import * as overlay from './overlay.mjs';

const PLUGIN_VERSION = '0.12.1';

let busy = false;
let holdTimer = null;
let previewUntil = 0;
let previewTimer = null;
let statusTimer = null;
let metrics = null;
let metricsTimer = null;
const metricsLog = [];

// 气泡状态
let petPos = null;
let petEdge = null;
let snapCount = 0;
let lastSnap = null;
let sayUntil = 0;
let sayTimer = null;
let pendingStatus = '';
let bubbleHideTimer = null;

// 工作状态：request 级思考计时；活跃工具按 callId 关联
let runStartedAt = 0;
let requestStartedAt = 0;
let lastRequestElapsed = '0 秒';
let runToolCount = 0;
let runPhase = '';
let retryCount = 0;
let retryLabel = '';
let statusTicker = null;
const activeTools = new Map();
const statusLog = [];
let lastBubbleLog = '';
let lastBubbleLogAt = 0;
let httpRetryKey = '';
let httpRetryAt = 0;
let httpRetryCount = 0;
let retryPaletteOn = false;
let retrySuppressed = false;

const PALETTE_NAMES = { gem: '宝石蓝', sakura: '樱粉', celadon: '青瓷', amber: '琥珀金', mono: '灰白' };

const PALETTE_BODIES = {
  gem: '#2b46c8',
  sakura: '#cf6b93',
  celadon: '#6fa495',
  amber: '#d99b22',
  mono: '#8a93a3'
};

const STATUS_CANCELLED = '已取消 · 用时 {elapsed}';

// 触发节奏
// 连击合并：最后一次点击后等这么久再出气泡，期间的点击并入同一轮
const TAP_MERGE_MS = 240;
const IDLE_MINUTES = 30;
const WORKING_MINUTES = 5;
const WHISPER_SECONDS_DEFAULT = 60;

let lastActivity = Date.now();
let tapBatchCount = 0;
let tapBatchTimer = null;
let workingTimer = null;
let idleTimer = null;
let sleepTimer = null;
let sleepSeq = 0;
let sleepQueueAt = 0;
let whisperTimer = null;
let lastIdleAt = 0;
let sleeping = false;
let lastGreetAt = 0;
let lastWhisperAt = 0;
let lastFlingAt = 0;
let lastBootSayAt = 0;

function touch() {
  lastActivity = Date.now();
  queueSleepSchedule();
}

function queueSleepSchedule() {
  const now = Date.now();
  if (now - sleepQueueAt < 1000) return;
  sleepQueueAt = now;
  void scheduleSleep();
}

// 按闲置时长精确调度入睡，30 秒档位不必等到下一次轮询
async function scheduleSleep() {
  const seq = (sleepSeq += 1);
  if (sleepTimer !== null) {
    clearTimeout(sleepTimer);
    sleepTimer = null;
  }
  const settings = await read();
  if (seq !== sleepSeq || !settings.sleep.enabled) return;
  const wait = settings.sleep.afterMin * 60 * 1000 - (Date.now() - lastActivity);
  if (wait <= 0) {
    void trySleep();
    return;
  }
  sleepTimer = setTimeout(() => {
    sleepTimer = null;
    void trySleep();
  }, wait);
}

async function trySleep() {
  if (sleeping) return;
  // AI 正在干活时不能睡：思考/工具/余韵阶段都不入睡
  if (busy || runStartedAt > 0) return;
  const settings = await read();
  if (!settings.sleep.enabled) return;
  if (Date.now() - lastActivity < settings.sleep.afterMin * 60 * 1000) {
    void scheduleSleep();
    return;
  }
  logStatus('idle.sleep', { afterMin: settings.sleep.afterMin, idleSec: Math.round((Date.now() - lastActivity) / 1000) });
  await setSleeping(true);
}

function hourCategory() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 18 && hour < 23) return 'evening';
  if (hour >= 23 || hour < 5) return 'late_night';
  return 'random';
}

// 分类取词：优先使用用户在配置页覆盖的台词，否则用内置池；连续两次不重复
const lastPick = {};

export function pickFor(category, settings) {
  const custom = settings && settings.lineSets ? settings.lineSets[category] : null;
  const pool = Array.isArray(custom) && custom.length > 0 ? custom : LINES[category] || LINES_EXTRA[category];
  if (!Array.isArray(pool) || pool.length === 0) return '……';
  if (pool.length === 1) return pool[0];
  let index = Math.floor(Math.random() * pool.length);
  if (pool[index] === lastPick[category]) index = (index + 1) % pool.length;
  lastPick[category] = pool[index];
  return pool[index];
}

async function sayFromPool(category, holdMs) {
  if (sleeping && category !== 'sleep' && category !== 'wake') return false;
  const settings = await read();
  return showSayLine(pickFor(category, settings), holdMs || 3000, 'say');
}

// 甩动可能同时被拖动距离与页面速度两次上报，1.5 秒内只播一次
function sayFling() {
  const now = Date.now();
  if (now - lastFlingAt < 1500) return;
  lastFlingAt = now;
  void sayFromPool('fling', 3000);
}

// 插件重装/重启只会走 hooks.boot，开机问候要在这里说；与 enabled 去重
function sayBootLine() {
  const now = Date.now();
  if (now - lastBootSayAt < 5000) return;
  lastBootSayAt = now;
  void sayFromPool('boot', 3000);
}

async function setSleeping(on, silent) {
  if (sleeping === on) return;
  sleeping = on;
  if (sleepTimer !== null) {
    clearTimeout(sleepTimer);
    sleepTimer = null;
  }
  sleepSeq += 1;
  const settings = await read();
  if (overlay.status().petId === null) await overlay.ensure(settings);
  let posted = await overlay.post({ type: 'sleep', sleeping: on });
  if (!posted) {
    await overlay.ensure(settings);
    posted = await overlay.post({ type: 'sleep', sleeping: on });
  }
  logStatus('sleep', { on, posted, petId: overlay.status().petId });
  if (!on) void scheduleSleep();
  if (silent) return;
  if (settings.behavior.statusBubble === false) return;
  await sayFromPool(on ? 'sleep' : 'wake', 2600);
}
async function syncWhisper() {
  if (whisperTimer !== null) {
    clearInterval(whisperTimer);
    whisperTimer = null;
  }
  const settings = await read();
  const whisper = settings.whisper || {};
  if (!whisper.enabled) return;
  const seconds = Number(whisper.intervalSec) > 0 ? Number(whisper.intervalSec) : WHISPER_SECONDS_DEFAULT;
  const intervalMs = seconds * 1000;
  // 定时器按半个间隔检查，避免 1 秒级间隔被拉长
  whisperTimer = setInterval(() => {
    const now = Date.now();
    if (now - lastActivity < intervalMs) return;
    if (now - lastWhisperAt < intervalMs) return;
    lastWhisperAt = now;
    void sayFromPool('random', 3000);
  }, Math.max(1000, Math.round(intervalMs / 2)));
}

function startWorkingLoop() {
  stopWorkingLoop();
  workingTimer = setInterval(() => {
    if (!busy) return;
    void sayFromPool('working', 3000);
  }, WORKING_MINUTES * 60 * 1000);
}

function stopWorkingLoop() {
  if (workingTimer !== null) {
    clearInterval(workingTimer);
    workingTimer = null;
  }
}

function startIdleLoop() {
  if (idleTimer !== null) return;
  idleTimer = setInterval(() => {
    const now = Date.now();
    void (async () => {
      const settings = await read();
      logStatus('idle.tick', {
        idleSec: Math.round((now - lastActivity) / 1000),
        afterMin: settings.sleep.afterMin,
        sleeping,
        enabled: settings.sleep.enabled
      });
      if (settings.sleep.enabled && !busy && runStartedAt <= 0 && !sleeping && now - lastActivity >= settings.sleep.afterMin * 60 * 1000) {
        await setSleeping(true);
        return;
      }
      if (sleeping) return;
      if (now - lastActivity < IDLE_MINUTES * 60 * 1000) return;
      if (now - lastIdleAt < IDLE_MINUTES * 60 * 1000) return;
      lastIdleAt = now;
      await sayFromPool(hourCategory(), 3000);
    })();
  }, 10 * 1000);
}

function stopIdleLoop() {
  if (idleTimer !== null) {
    clearInterval(idleTimer);
    idleTimer = null;
  }
}

const WAITING_TOOLS = ['askUserQuestion'];

const SPECIAL_TOOL_KEYS = ['mcp', 'plugin', 'fallback'];

const toolHints = new Map();

function hintFromArguments(toolName, params) {
  if (!params || typeof params !== 'object') return '';
  const read = (key) => (typeof params[key] === 'string' ? params[key] : '');
  let raw = '';
  if (toolName === 'bash' || toolName === 'terminal') raw = read('command');
  else if (toolName === 'webfetch') raw = read('url');
  else if (toolName === 'search' || toolName === 'websearch') raw = read('query') || read('pattern');
  else raw = read('path') || read('file') || read('query') || read('command') || read('pattern');
  if (raw.length === 0) return '';
  const base = raw.split(/[\\/]/).pop() || raw;
  return base.trim().slice(0, 22);
}

function logStatus(kind, detail) {
  statusLog.push({ at: new Date().toISOString(), kind, ...detail });
  if (statusLog.length > 120) statusLog.shift();
  void hostCall('host.fs.write', {
    path: 'data://status-log.json',
    content: JSON.stringify(statusLog, null, 2)
  }).catch(() => {});
}

function hashText(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16);
}

// 宿主在同一个模型请求内部重试时不会发 request.started/finished，只能靠
// 同一 URL、同一请求体在短时间内重复发出识别重试。
// 重试期间整体切成樱粉，直到取消/终止或下一轮思考开始
async function setRetryPalette(on) {
  if (on === retryPaletteOn) return;
  retryPaletteOn = on;
  const settings = await read();
  if (overlay.status().petId === null) await overlay.ensure(settings);
  const name = on ? 'sakura' : settings.palette;
  const sentPet = await overlay.post({ type: 'palette', name });
  const sentBubble = await overlay.post({ type: 'bubble.theme', body: PALETTE_BODIES[name] }, 'bubble');
  logStatus('palette', {
    on,
    name,
    sentPet,
    sentBubble,
    petId: overlay.status().petId,
    bubbleId: overlay.status().bubbleId
  });
  // 页面刚重建或消息丢失时重发一次，与 tools.palette 的做法一致
  setTimeout(() => {
    void overlay.post({ type: 'palette', name });
  }, 150);
}

function noteHttpAttempt(payload) {
  if (retrySuppressed || runStartedAt <= 0) return;
  const body = payload && payload.body;
  if (typeof body !== 'string') return;
  if (body.indexOf('"messages"') < 0 && body.indexOf('"input"') < 0) return;
  const key = (payload.url || '') + '|' + body.length + '|' + hashText(body);
  const now = Date.now();
  if (key === httpRetryKey && now - httpRetryAt < 180000) {
    httpRetryCount += 1;
    retryCount = httpRetryCount;
    retryLabel = '服务端错误';
    runPhase = 'retry';
    requestStartedAt = now;
    void setRetryPalette(true);
    logStatus('http.retry', { count: httpRetryCount });
    void (async () => {
      const settings = await read();
      if (settings.behavior.statusBubble === false) return;
      await pushStatus(runStateLine(settings), 0);
    })();
  } else {
    httpRetryKey = key;
    httpRetryCount = 0;
  }
  logStatus('http.attempt', {
    url: payload && payload.url,
    length: body.length,
    hash: key.slice(-8),
    retry: httpRetryCount
  });
  httpRetryAt = now;
}

function formatElapsed(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  if (total < 60) return total + ' 秒';
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return seconds === 0 ? minutes + ' 分' : minutes + ' 分 ' + seconds + ' 秒';
}

function fillTemplate(template, data) {
  const source = typeof template === 'string' ? template : '';
  if (source.length === 0) return '';
  return source
    .replace(/\{elapsed\}/g, data && data.elapsed !== undefined ? String(data.elapsed) : '')
    .replace(/\{count\}/g, data && data.count !== undefined ? String(data.count) : '')
    .replace(/\{action\}/g, data && data.action ? String(data.action) : '')
    .replace(/\{error\}/g, data && data.error ? String(data.error) : '')
    .replace(/\s*·\s*$/, '')
    .trim();
}

// 状态类台词固定取第一句作模板，支持 {elapsed} / {count} / {action}
function stateTemplate(category, settings) {
  const custom = settings && settings.lineSets ? settings.lineSets[category] : null;
  if (Array.isArray(custom) && custom.length > 0 && typeof custom[0] === 'string') return custom[0];
  const pool = LINES[category] || LINES_EXTRA[category];
  return Array.isArray(pool) && pool.length > 0 ? pool[0] : '';
}

function latestActiveTool() {
  let last = null;
  for (const tool of activeTools.values()) last = tool;
  return last;
}

function isMainScope(args) {
  return !args || args.scope === undefined || args.scope === 'main';
}

function thinkingElapsedText() {
  const start = requestStartedAt > 0 ? requestStartedAt : runStartedAt;
  return formatElapsed(start > 0 ? Date.now() - start : 0);
}

function runStateLine(settings) {
  let body = '';
  if (runPhase === 'retry') {
    const elapsed = requestStartedAt > 0 ? thinkingElapsedText() : lastRequestElapsed;
    body = fillTemplate(stateTemplate('ws_retry', settings), {
      error: retryLabel,
      count: retryCount,
      elapsed
    });
  } else if (runPhase === 'tool' || runPhase === 'waiting') {
    const tool = latestActiveTool();
    if (tool) {
      const category = runPhase === 'waiting' ? 'ws_waiting' : 'ws_working';
      body = fillTemplate(stateTemplate(category, settings), { count: runToolCount, action: tool.action });
    }
  }
  if (body === '') {
    body =
      runPhase === 'done'
        ? fillTemplate(stateTemplate('ws_result', settings), { elapsed: lastRequestElapsed })
        : fillTemplate(stateTemplate('ws_thinking', settings), { elapsed: thinkingElapsedText() });
  }
  // 运行期间两行：第一行本次总用时（每秒刷新），第二行当前状态
  if (runStartedAt > 0) return '总用时 ' + formatElapsed(Date.now() - runStartedAt) + '\n' + body;
  return body;
}

function toolLabel(labels, key) {
  const custom = labels && typeof labels[key] === 'string' ? labels[key].trim() : '';
  return custom.length > 0 ? custom : DEFAULT_TOOL_LABELS[key];
}

function toolStatusBase(toolName, labels) {
  if (typeof toolName !== 'string' || toolName.length === 0) return toolLabel(labels, 'fallback');
  if (DEFAULT_TOOL_LABELS[toolName]) return toolLabel(labels, toolName);
  // 宿主与配置文件里的工具名大小写不统一（如 Bash/bash），逐项忽略大小写比对
  const lower = toolName.toLowerCase();
  for (const key of Object.keys(DEFAULT_TOOL_LABELS)) {
    if (SPECIAL_TOOL_KEYS.indexOf(key) >= 0) continue;
    if (key.toLowerCase() === lower) return toolLabel(labels, key);
  }
  if (toolName.indexOf('mcp__') === 0) {
    const name = toolName.split('__')[1] || '';
    return toolLabel(labels, 'mcp').replace(/\{name\}/g, name);
  }
  if (toolName.indexOf('plugin__') === 0) {
    const name = toolName.split('__')[1] || '';
    return toolLabel(labels, 'plugin').replace(/\{name\}/g, name);
  }
  return toolLabel(labels, 'fallback');
}

function toolActionText(toolName, hint, labels) {
  const base = toolStatusBase(toolName, labels);
  const detail = typeof hint === 'string' && hint.length > 0 ? ' · ' + hint.slice(0, 14) : '';
  return base + detail;
}

function errorLabel(args) {
  const code = args && (args.errorCode || args.stopReason);
  const text = typeof code === 'string' ? code.trim().slice(0, 12) : '';
  return text.length > 0 ? '服务端错误 ' + text : '服务端错误';
}

function startStatusTicker() {
  if (statusTicker !== null) {
    clearInterval(statusTicker);
    statusTicker = null;
  }
  statusTicker = setInterval(() => {
    // 运行期间每秒刷新，首行总用时持续走动，不只在思考阶段
    if (runStartedAt <= 0) return;
    void (async () => {
      const settings = await read();
      if (chatVisible) void overlay.post({ type: 'tool.run', run: runSnapshot() }, 'chat');
      if (settings.behavior.statusBubble === false) return;
      await pushStatus(runStateLine(settings), 0);
    })();
  }, 1000);
}

function stopStatusTicker() {
  if (statusTicker !== null) {
    clearInterval(statusTicker);
    statusTicker = null;
  }
}

const busyNow = () => busy || Date.now() < previewUntil;

function pluginError(code, message) {
  const error = new Error(message || code);
  error.code = code;
  return error;
}

async function pushState() {
  await overlay.post({ type: 'state', busy: busyNow() });
}

async function pushSettings() {
  const settings = await read();
  await overlay.postSettings(settings);
  await overlay.post({ type: 'bubble.theme', body: PALETTE_BODIES[settings.palette] }, 'bubble');
  return settings;
}

function clearHold() {
  if (holdTimer !== null) {
    clearTimeout(holdTimer);
    holdTimer = null;
  }
}

// 一轮结束后不立刻变回空闲：等 holdMs 让"收尾"有个余韵
async function scheduleHold() {
  clearHold();
  const settings = await read();
  if (settings.work.holdMs <= 0) {
    busy = false;
    await pushState();
    touch();
    return;
  }
  holdTimer = setTimeout(() => {
    holdTimer = null;
    busy = false;
    void pushState();
    // 一轮结束才算一次新的闲置起点，之后再按设置入睡
    touch();
  }, settings.work.holdMs);
}

async function syncEnabled() {
  const settings = await read();
  if (!settings.enabled) {
    await hideBubble();
    await overlay.closeAll();
    return { ok: true, visible: false };
  }
  const result = await overlay.ensure(settings);
  return { ok: result.ok, visible: result.ok, error: result.error };
}

async function applyVisibility(next) {
  await patch({ enabled: next });
  return syncEnabled();
}

/* ── 工具面板 ── */

let toolTimer = null;
let toolTimerMinutes = 0;
let alertPending = false;

function runSnapshot() {
  const tool = latestActiveTool();
  return {
    running: runStartedAt > 0,
    phase: runPhase,
    action: tool ? tool.action : '',
    elapsedSec: runStartedAt > 0 ? Math.floor((Date.now() - runStartedAt) / 1000) : 0,
    tools: runToolCount,
    sleeping
  };
}

async function postToolState() {
  const settings = await read();
  await overlay.post(
    {
      type: 'tool.state',
      timerActive: toolTimerMinutes > 0,
      timerMinutes: toolTimerMinutes,
      palette: settings.palette,
      petVisible: overlay.status().petId !== null,
      settings,
      version: PLUGIN_VERSION,
      run: runSnapshot(),
      pos: petPos,
      edge: petEdge,
      snaps: snapCount
    },
    'chat'
  );
}

async function pushToolState(text) {
  let spoken = false;
  if (chatVisible && !alertPending && typeof text === 'string' && text.length > 0) {
    spoken = await showSayLine(text, 1800, 'state');
  }
  await postToolState();
  if (!spoken && typeof text === 'string' && text.length > 0) {
    await overlay.post({ type: 'tool.toast', text }, 'chat');
  }
}

function clearToolTimer() {
  if (toolTimer !== null) {
    clearTimeout(toolTimer);
    toolTimer = null;
  }
  toolTimerMinutes = 0;
}

async function startToolTimer(seconds) {
  clearToolTimer();
  if (!(seconds > 0)) {
    alertPending = false;
    await pushToolState('计时已取消。');
    return;
  }
  toolTimerMinutes = seconds / 60;
  toolTimer = setTimeout(() => {
    toolTimer = null;
    toolTimerMinutes = 0;
    alertPending = true;
    void overlay.post({ type: 'alert', ms: 3200 });
    void (async () => {
      const settings = await read();
      const line = pickFor('timer_done', settings);
      await pushToolState('时间到。点一下桌宠确认。');
      if (settings.behavior.statusBubble !== false) {
        await showSayLine(line, 0, 'say');
      }
    })();
  }, seconds * 1000);
  const label = seconds >= 60 ? Math.round(seconds / 60) + ' 分钟' : seconds + ' 秒';
  await pushToolState('计时 ' + label + '。到点我叫您。');
}

/* ── 对话 ── */

let chatVisible = false;
let bubbleReady = false;
let bubbleVisible = false;

async function openChat() {
  const settings = await read();
  const created = await overlay.ensureChat(settings);
  if (!created.ok) return false;
  // 先置位：页面加载后会立即 chat.ready，此时必须已认作“我们开的窗”
  chatVisible = true;
  if (created.created) await overlay.setVisible('chat', false);
  await overlay.setVisible('chat', true);
  chatVisible = true;
  await avoidPetArea();
  await overlay.post({ type: 'chat.open' }, 'chat');
  return true;
}

// 窗口比内容大（四周留白给倾斜与发光扩散），气泡与避让按本体的可视矩形算
function petVisualRect() {
  const base = currentPetPos();
  if (base === null) return null;
  const scale = Math.min(base.width / SIZE_BASE.width, base.height / SIZE_BASE.height);
  const width = CONTENT_BASE.width * scale;
  const height = CONTENT_BASE.height * scale;
  // 页面在贴边时把内容抵住屏幕边（不再居中），气泡要按同一偏移算
  let x = base.x + (base.width - width) / 2;
  if (petEdge === 'left') x = base.x;
  else if (petEdge === 'right') x = base.x + base.width - width;
  let y = base.y + (base.height - height) / 2;
  if (petEdge === 'top') y = base.y;
  else if (petEdge === 'bottom') y = base.y + base.height - height;
  return {
    x,
    y,
    width,
    height
  };
}

// 气泡固定贴在本体上方；窗口若压住这块区域就把窗口挪到空处，避免遮住气泡
async function avoidPetArea() {
  const box = overlay.boxOf('chat');
  const pet = petVisualRect();
  if (box === null || pet === null) return;
  const bubble = bubbleDims((await read()).bubble.sizePct);
  const left = Math.min(pet.x, pet.x + pet.width / 2 - bubble.width / 2) - 8;
  const right = Math.max(pet.x + pet.width, pet.x + pet.width / 2 + bubble.width / 2) + 8;
  const top = pet.y - bubble.height - 8;
  const bottom = pet.y + pet.height + 8;
  const overlapX = box.x < right && box.x + box.width > left;
  const overlapY = box.y < bottom && box.y + box.height > top;
  if (!overlapX || !overlapY) return;
  const aboveY = top - box.height - 12;
  const targetY = aboveY > 8 ? aboveY : bottom + 12;
  await overlay.move('chat', 0, targetY - box.y);
}

async function closeChat() {
  // 让页面回到透明态：宿主可能把旧窗口原样恢复出来，画着东西就会闪一下
  await overlay.post({ type: 'chat.hide' }, 'chat');
  const result = await overlay.setVisible('chat', false);
  // ids 丢了也要能关：进程重启后残留的窗口只能按 surface 关
  if (!result.ok) await overlay.closeSurface('chat');
  chatVisible = false;
}

/* ── 气泡 ── */

function clearSayTimer() {
  if (sayTimer !== null) {
    clearTimeout(sayTimer);
    sayTimer = null;
  }
}

function clearBubbleHide() {
  if (bubbleHideTimer !== null) {
    clearTimeout(bubbleHideTimer);
    bubbleHideTimer = null;
  }
}

function currentPetPos() {
  // 只用页面上报的 dp 坐标；overlay.boxOf 是屏幕像素，不能用来摆气泡
  return petPos;
}

// 重载后页面还没上报位置时，等它报到再弹气泡，避免气泡落在屏幕右下角
let petPosWait = null;
function ensurePetPos(timeoutMs = 2000) {
  if (petPos !== null) return Promise.resolve(true);
  if (petPosWait === null) {
    petPosWait = new Promise((resolve) => {
      const startedAt = Date.now();
      const tick = () => {
        if (petPos !== null) {
          petPosWait = null;
          resolve(true);
          return;
        }
        if (Date.now() - startedAt > timeoutMs) {
          petPosWait = null;
          resolve(false);
          return;
        }
        setTimeout(tick, 50);
      };
      tick();
    });
  }
  return petPosWait;
}

function bubblePosition(base, settings) {
  if (base === null) return null;
  const size = bubbleDims(settings.bubble.sizePct);
  // 贴左右边时，气泡放到本体另一侧并垂直居中，避免出屏或被本体挤出
  if (petEdge === 'left' || petEdge === 'right') {
    const x = petEdge === 'left' ? base.x + base.width + 4 : base.x - size.width - 4;
    const y = base.y + Math.round((base.height - size.height) / 2);
    return { x: Math.round(x), y: Math.round(y), tail: petEdge };
  }
  const x = Math.round(base.x + base.width / 2 - size.width / 2);
  // 上方放不下（贴顶或被甩到屏幕顶部）就放到下方，否则气泡会被宿主编到 0 而盖住本体
  if (base.y >= size.height) {
    return { x, y: Math.round(base.y - size.height), tail: 'bottom' };
  }
  return { x, y: Math.round(base.y + base.height), tail: 'top' };
}

async function showBubble(text, mode, holdMs) {
  if (!(await ensurePetPos())) return false;
  const settings = await read();
  const base = petVisualRect();
  const pos = bubblePosition(base, settings);
  if (pos === null) return false;
  // 在创建前清标记：新页面的 ready 可能很快到，避免把它当成旧状态吞掉
  if (overlay.status().bubbleId === null) bubbleReady = false;
  const created = await overlay.ensureBubble(settings);
  if (!created.ok) return false;
  // 新建窗口先藏再显示，避免闪一个空气泡；已有窗口也补一次显示，防止上一次 hide 后不再出现
  if (created.created) {
    await overlay.setVisible('bubble', false);
    bubbleVisible = false;
  }
  // 新气泡页可能还没加载完，直接 post 会丢掉；等它报到再推
  if (!bubbleReady) await waitBubbleReady(created.created ? 900 : 300);
  if (!bubbleVisible) {
    const shown = await overlay.setVisible('bubble', true);
    if (shown.ok) bubbleVisible = true;
  }
  await overlay.post(
    {
      type: 'bubble.show',
      text,
      mode,
      holdMs,
      pos: { x: pos.x, y: pos.y },
      tail: pos.tail,
      edge: petEdge,
      anchor: base,
      sizePct: settings.bubble.sizePct,
      fontPx: settings.bubble.fontPx
    },
    'bubble'
  );
  return true;
}

function waitBubbleReady(timeoutMs = 900) {
  if (bubbleReady) return Promise.resolve(true);
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const tick = () => {
      if (bubbleReady) return resolve(true);
      if (Date.now() - startedAt > timeoutMs) return resolve(false);
      setTimeout(tick, 30);
    };
    tick();
  });
}

async function hideBubble() {
  clearBubbleHide();
  await overlay.post({ type: 'bubble.hide' }, 'bubble');
  await overlay.setVisible('bubble', false);
  bubbleVisible = false;
}

// 点击本体的台词 / 吸附提示：占用期间优先于工作状态，结束后恢复状态
async function showSayLine(text, holdMs, mode) {
  const raw = Number(holdMs);
  const duration = raw === 0 ? 0 : raw > 0 ? raw : 3000;
  const kind = mode === 'state' ? 'state' : 'say';
  clearSayTimer();
  clearBubbleHide();
  sayUntil = Date.now() + duration;
  const shown = await showBubble(text, kind, duration);
  if (!shown) {
    sayUntil = 0;
    return false;
  }
  if (duration > 0) {
    sayTimer = setTimeout(() => {
      sayTimer = null;
      sayUntil = 0;
      if (pendingStatus.length > 0) void showBubble(pendingStatus, 'state', 0);
      else void hideBubble();
    }, duration);
  }
  return true;
}

const EDGE_KEYS = ['left', 'right', 'top', 'bottom'];

function setPetEdge(next, silent) {
  const value = EDGE_KEYS.indexOf(next) >= 0 ? next : null;
  const changed = value !== petEdge;
  petEdge = value;
  if (value !== null && changed) {
    snapCount += 1;
    lastSnap = { at: Date.now(), edge: value };
    // 页面重启后恢复贴边姿势不算一次“吸附”，不抢开机问候的台词
    if (silent !== true) void sayFromPool('edge', 3000);
  }
  return value;
}

async function pushStatus(text, holdMs) {
  const settings = await read();
  const enabled = settings.behavior.statusBubble !== false;
  const value = enabled ? text || '' : '';
  if (value !== lastBubbleLog) {
    lastBubbleLog = value;
    if (runPhase !== 'thinking' || Date.now() - lastBubbleLogAt >= 10000) {
      lastBubbleLogAt = Date.now();
      logStatus('bubble', { phase: runPhase, text: value });
    }
  }
  pendingStatus = value;
  if (Date.now() < sayUntil) return;
  clearBubbleHide();
  if (value.length === 0) {
    await hideBubble();
    return;
  }
  const shown = await showBubble(value, 'state', 0);
  if (shown && holdMs > 0) {
    bubbleHideTimer = setTimeout(() => {
      bubbleHideTimer = null;
      pendingStatus = '';
      void hideBubble();
    }, holdMs);
  }
}

function randomLine(settings) {
  const custom = settings.lineSets ? settings.lineSets.tap : null;
  const lines = Array.isArray(custom) && custom.length > 0 ? custom : settings.behavior.lines;
  if (!Array.isArray(lines) || lines.length === 0) return '……';
  return lines[Math.floor(Math.random() * lines.length)];
}

// 单击排一句；连击期间不逐次弹气泡，等最后一次点击后再合并成一句
function queueTapBubbles() {
  tapBatchCount += 1;
  if (tapBatchTimer !== null) clearTimeout(tapBatchTimer);
  tapBatchTimer = setTimeout(() => {
    tapBatchTimer = null;
    void flushTapBubbles();
  }, TAP_MERGE_MS);
}

async function flushTapBubbles() {
  const count = tapBatchCount;
  tapBatchCount = 0;
  if (count <= 0) return;
  if (count >= 2) {
    await sayFromPool('tap_many', 3000);
    return;
  }
  const settings = await read();
  if (settings.behavior.clickSpeak === false) return;
  await showSayLine(randomLine(settings), 3000, 'say');
}

function cancelTapBubbles() {
  if (tapBatchTimer !== null) {
    clearTimeout(tapBatchTimer);
    tapBatchTimer = null;
  }
  tapBatchCount = 0;
}

function writeStatusFile(extra) {
  void hostCall('host.fs.write', {
    path: 'data://overlay-status.json',
    content: JSON.stringify({ status: overlay.status(), metrics, at: Date.now(), ...extra }, null, 2)
  }).catch(() => {});
}

definePlugin({
  handlers: {
    'hooks.boot': async () => {
      logStatus('boot', { enabled: true });
      const settings = await read();
      if (!settings.enabled) return { logs: ['fairy disabled in settings'] };
      // 进程重启不会关掉旧窗口：先清掉可能残留的窗口/气泡，避免“本体和窗口同时出现”
      await overlay.closeSurface('chat');
      await overlay.closeSurface('bubble');
      bubbleReady = false;
      bubbleVisible = false;
      chatVisible = false;
      const result = await overlay.ensure(settings);
      // 位置由页面上报（dp），创建返回的 x/y 是屏幕像素，不能直接用
      // 宿主也可能在本进程起来之后才把上一轮的工具窗恢复出来（页面不重载就不会报到），补一次
      setTimeout(() => {
        if (!chatVisible) void overlay.closeSurface('chat');
      }, 2500);
      startIdleLoop();
      await syncWhisper();
      void scheduleSleep();
      if (result.ok) sayBootLine();
      return { logs: [result.ok ? 'overlay created' : `overlay failed: ${result.error}`] };
    },

    'hooks.enabled': async () => {
      const result = await syncEnabled();
      startIdleLoop();
      await syncWhisper();
      void scheduleSleep();
      if (result.ok) sayBootLine();
      return result;
    },

    'hooks.disabled': async () => {
      clearHold();
      clearSayTimer();
      cancelTapBubbles();
      stopStatusTicker();
      void setRetryPalette(false);
      if (sleepTimer !== null) {
        clearTimeout(sleepTimer);
        sleepTimer = null;
      }
      runPhase = '';
      runStartedAt = 0;
      requestStartedAt = 0;
      runToolCount = 0;
      activeTools.clear();
      stopWorkingLoop();
      stopIdleLoop();
      if (whisperTimer !== null) {
        clearInterval(whisperTimer);
        whisperTimer = null;
      }
      if (statusTimer !== null) {
        clearTimeout(statusTimer);
        statusTimer = null;
      }
      sleeping = false;
      clearToolTimer();
      await hideBubble();
      await overlay.closeAll();
      bubbleReady = false;
      return { ok: true };
    },

    'hooks.httpBefore': async (args) => {
      noteHttpAttempt(args);
      return {};
    },

    'hooks.runStarted': async (args) => {
      if (!isMainScope(args)) return { ok: true };
      retrySuppressed = false;
      logStatus('run.started', { scope: args && args.scope, runId: args && args.runId });
      clearHold();
      touch();
      // 开始干活就该醒过来，不能一边弹“正在思考”一边闭着眼
      if (sleeping) await setSleeping(false, true);
      busy = true;
      await pushState();
      const settings = await read();
      runStartedAt = Date.now();
      requestStartedAt = runStartedAt;
      lastRequestElapsed = '0 秒';
      runToolCount = 0;
      retryCount = 0;
      retryLabel = '';
      void setRetryPalette(false);
      httpRetryKey = '';
      httpRetryCount = 0;
      activeTools.clear();
      runPhase = 'thinking';
      startStatusTicker();
      await pushStatus(runStateLine(settings), 0);
      startWorkingLoop();
      return { ok: true };
    },

    'hooks.requestStarted': async (args) => {
      if (!isMainScope(args)) return { ok: true };
      retrySuppressed = false;
      logStatus('request.started', { requestId: args && args.requestId });
      if (runStartedAt <= 0) runStartedAt = Date.now();
      requestStartedAt = Date.now();
      activeTools.clear();
      runPhase = 'thinking';
      void setRetryPalette(false);
      startStatusTicker();
      const settings = await read();
      await pushStatus(runStateLine(settings), 0);
      return { ok: true };
    },

    'hooks.toolStarted': async (args) => {
      if (!isMainScope(args)) return { ok: true };
      const callId = args && args.callId;
      const name = args && args.toolName;
      const hint = callId && toolHints.has(callId) ? toolHints.get(callId) : '';
      if (callId && toolHints.has(callId)) toolHints.delete(callId);
      logStatus('tool.started', { callId, toolName: name });
      runToolCount += 1;
      const waiting = WAITING_TOOLS.indexOf(name) >= 0;
      const settings = await read();
      activeTools.set(callId || 'tool-' + runToolCount, {
        action: toolActionText(name, hint, settings.toolLabels),
        waiting
      });
      runPhase = waiting ? 'waiting' : 'tool';
      if (runStartedAt <= 0) runStartedAt = Date.now();
      await pushStatus(runStateLine(settings), 0);
      return { ok: true };
    },

    // transform：只读取参数做提示，原样回传
    'hooks.toolBefore': async (args) => {
      const params = args && args.arguments;
      if (!isMainScope(args)) return { arguments: params };
      const callId = args && args.callId;
      const name = args && args.toolName;
      if (callId && typeof name === 'string') {
        const hint = hintFromArguments(name, params);
        if (hint.length > 0) {
          toolHints.set(callId, hint);
          if (toolHints.size > 40) {
            const oldest = toolHints.keys().next().value;
            toolHints.delete(oldest);
          }
        }
      }
      return { arguments: params };
    },

    'hooks.backupExport': async (args) => {
      const settings = await read();
      await hostCall('host.fs.write', {
        path: args.dir + '/global/fairy-settings.json',
        content: JSON.stringify(settings, null, 2)
      });
      return { logs: ['fairy settings exported'] };
    },

    'hooks.backupImport': async (args) => {
      const file = await hostCall('host.fs.read', { path: args.dir + '/global/fairy-settings.json' }).catch(() => null);
      if (file && typeof file.content === 'string') {
        try {
          await write(JSON.parse(file.content));
          invalidate();
        } catch (error) {
          return { logs: ['fairy settings import failed'] };
        }
      }
      return { logs: ['fairy settings restored'] };
    },

    'hooks.requestFinished': async (args) => {
      if (!isMainScope(args)) return { ok: true };
      const settings = await read();
      const rawDuration = Number(args && args.durationMs);
      lastRequestElapsed = formatElapsed(
        Number.isFinite(rawDuration) && rawDuration >= 0
          ? rawDuration
          : requestStartedAt > 0
            ? Date.now() - requestStartedAt
            : 0
      );
      requestStartedAt = 0;
      const status = typeof (args && args.status) === 'string' ? args.status : '';
      logStatus('request.finished', {
        status,
        errorCode: args && args.errorCode,
        stopReason: args && args.stopReason,
        durationMs: args && args.durationMs,
        inputTokens: args && args.inputTokens
      });
      if (status === 'error') {
        retryCount += 1;
        retryLabel = errorLabel(args);
        runPhase = 'retry';
        requestStartedAt = Date.now();
        void setRetryPalette(true);
        if (settings.behavior.statusBubble !== false) {
          await pushStatus(runStateLine(settings), 0);
        }
      } else if (status === 'cancelled') {
        retryCount = 0;
        retryLabel = '';
        void setRetryPalette(false);
      } else {
        retryCount = 0;
        retryLabel = '';
        void setRetryPalette(false);
        if (settings.behavior.statusBubble !== false && (runPhase === 'thinking' || runPhase === 'retry')) {
          runPhase = 'done';
          await pushStatus(runStateLine(settings), 0);
        }
      }
      return { ok: true };
    },

    'hooks.toolFinished': async (args) => {
      if (!isMainScope(args)) return { ok: true };
      logStatus('tool.finished', {
        callId: args && args.callId,
        toolName: args && args.toolName,
        status: args && args.status,
        durationMs: args && args.durationMs
      });
      const callId = args && args.callId;
      if (callId && activeTools.has(callId)) {
        activeTools.delete(callId);
      } else if (activeTools.size > 0) {
        activeTools.delete(activeTools.keys().next().value);
      }
      if (!busy) {
        runPhase = '';
        return { ok: true };
      }
      const remaining = latestActiveTool();
      if (remaining) {
        runPhase = remaining.waiting ? 'waiting' : 'tool';
      } else {
        runPhase = 'thinking';
        // 工具结束后到下一次 request.started 之间先按此刻起算，避免显示整轮耗时
        requestStartedAt = Date.now();
        startStatusTicker();
      }
      const settings = await read();
      await pushStatus(runStateLine(settings), 0);
      return { ok: true };
    },

    'hooks.runFinished': async (args) => {
      if (!isMainScope(args)) return { ok: true };
      logStatus('run.finished', { status: args && args.status, errorCode: args && args.errorCode, toolCalls: args && args.toolCalls });
      await scheduleHold();
      stopWorkingLoop();
      stopStatusTicker();
      const status = args && args.status;
      const settings = await read();
      const total = formatElapsed(runStartedAt > 0 ? Date.now() - runStartedAt : 0);
      const line =
        status === 'error'
          ? fillTemplate(stateTemplate('ws_error', settings), { elapsed: total })
          : status === 'cancelled'
            ? fillTemplate(STATUS_CANCELLED, { elapsed: total })
            : fillTemplate(stateTemplate('ws_success', settings), { elapsed: total });
      runPhase = '';
      runStartedAt = 0;
      requestStartedAt = 0;
      runToolCount = 0;
      retryCount = 0;
      retryLabel = '';
      retrySuppressed = true;
      void setRetryPalette(false);
      activeTools.clear();
      await pushStatus(line, 2600);
      return { ok: true };
    },

    'overlay.message': async (args) => {
      const payload = args && typeof args.payload === 'object' && args.payload !== null ? args.payload : {};
      const type = typeof payload.type === 'string' ? payload.type : '';

      if (type === 'pet.ready' || type === 'bubble.ready') {
        if (type === 'bubble.ready') bubbleReady = true;
        if (type === 'pet.ready')
          logStatus('pet.ready', {
            v: payload.v || null,
            fling: payload.fling === true,
            petId: overlay.status().petId
          });
        await pushSettings();
        await pushState();
        return { ok: true };
      }

      if (type === 'pet.settings') {
        logStatus('settings.applied', payload);
        return { ok: true };
      }

      if (type === 'pet.tap') {
        touch();
        if (payload.pos && payload.pos.width > 0 && payload.pos.height > 0) {
          petPos = {
            x: Number(payload.pos.x),
            y: Number(payload.pos.y),
            width: Number(payload.pos.width),
            height: Number(payload.pos.height)
          };
          setPetEdge(payload.edge, true);
        }
        if (alertPending) {
          alertPending = false;
          await hideBubble();
          await showSayLine('知道了。下次我会提前一点叫您。', 2600, 'state');
          return { ok: true };
        }
        if (sleeping) {
          await setSleeping(false);
          return { ok: true };
        }
        const settings = await read();
        if (settings.behavior.clickSpeak === false) return { ok: true };
        queueTapBubbles();
        return { ok: true };
      }

      if (type === 'pet.tool') {
        touch();
        if (payload.pos && payload.pos.width > 0 && payload.pos.height > 0) {
          petPos = {
            x: Number(payload.pos.x),
            y: Number(payload.pos.y),
            width: Number(payload.pos.width),
            height: Number(payload.pos.height)
          };
          setPetEdge(payload.edge, true);
        }
        if (chatVisible) {
          await closeChat();
          return { ok: true };
        }
        const opened = await openChat();
        if (opened) await pushToolState('');
        return { ok: true };
      }

      if (type === 'pet.toolClose') {
        touch();
        await closeChat();
        return { ok: true };
      }

      if (type === 'chat.ready') {
        // 页面会主动报到：我们没打算打开它，说明是宿主恢复的残留窗口
        if (!chatVisible) {
          await overlay.closeSurface('chat');
          return { ok: true };
        }
        await overlay.post({ type: 'chat.open' }, 'chat');
        await pushToolState('');
        return { ok: true };
      }

      if (type === 'tool.say') {
        touch();
        const settings = await read();
        await showSayLine(randomLine(settings), 3000, 'say');
        return { ok: true };
      }

      if (type === 'tool.timer') {
        touch();
        const seconds = Number(payload.seconds) > 0 ? Number(payload.seconds) : Number(payload.minutes) * 60 || 0;
        await startToolTimer(seconds);
        return { ok: true };
      }

      if (type === 'tool.palette') {
        touch();
        const settings = await read();
        const requested =
          typeof payload.name === 'string' && PALETTE_IDS.indexOf(payload.name) >= 0 ? payload.name : null;
        const next = requested || PALETTE_IDS[(PALETTE_IDS.indexOf(settings.palette) + 1) % PALETTE_IDS.length];
        const updated = await patch({ palette: next });
        // 本体与气泡都要刷新：palette 消息驱动本体，postSettings 携带完整设置
        await overlay.post({ type: 'palette', name: next });
        await overlay.postSettings(updated);
        await overlay.post({ type: 'bubble.theme', body: PALETTE_BODIES[next] }, 'bubble');
        setTimeout(() => {
          void overlay.post({ type: 'palette', name: next });
        }, 150);
        await pushToolState('配色：' + PALETTE_NAMES[next]);
        void showSayLine('配色：' + PALETTE_NAMES[next], 2000, 'state');
        return { ok: true };
      }

      if (type === 'tool.toggle') {
        touch();
        const key = payload.key;
        const settings = await read();
        if (key === 'whisper') {
          await patch({ whisper: { ...settings.whisper, enabled: settings.whisper.enabled !== true } });
          await syncWhisper();
        } else if (key === 'statusBubble') {
          await patch({
            behavior: { ...settings.behavior, statusBubble: settings.behavior.statusBubble === false }
          });
        } else if (key === 'sleep') {
          await patch({ sleep: { ...settings.sleep, enabled: settings.sleep.enabled === false } });
        }
        await overlay.postSettings(await read());
        await pushToolState('已更新开关。');
        return { ok: true };
      }

      if (type === 'tool.stop') {
        touch();
        try {
          const sessions = await hostCall('host.chat.listSessions', { limit: 1 });
          const first = sessions && Array.isArray(sessions.sessions) ? sessions.sessions[0] : null;
          if (!first || !first.id) {
            await pushToolState('没有找到会话。');
          } else {
            await hostCall('host.chat.stop', { sessionId: first.id });
            await pushToolState('已请求停止当前会话的轮次。');
          }
        } catch (error) {
          await pushToolState('停止失败：' + (error && error.message ? error.message : '未知原因'));
        }
        return { ok: true };
      }

      if (type === 'tool.resetpos') {
        touch();
        await overlay.post({ type: 'resetpos' }, 'pet');
        await pushToolState('已复位到默认位置。');
        return { ok: true };
      }

      if (type === 'tool.visible') {
        touch();
        const wantVisible = payload.visible === true;
        if (wantVisible) {
          const settings = await read();
          await overlay.ensure(settings);
          await pushToolState('桌宠已显示。');
        } else {
          await overlay.close('pet');
          await hideBubble();
          await pushToolState('桌宠已隐藏。');
        }
        return { ok: true };
      }

      if (type === 'tool.set') {
        touch();
        const current = await read();
        const patchValue = payload.patch && typeof payload.patch === 'object' ? payload.patch : null;
        if (patchValue !== null) {
          const updated = await write({ ...current, ...patchValue });
          const needsWhisper = Object.prototype.hasOwnProperty.call(patchValue, 'whisper');
          if (needsWhisper) await syncWhisper();
          if (patchValue.sizePct !== undefined && updated.sizePct !== current.sizePct) {
            const rebuilt = await overlay.recreate(updated);
            if (!rebuilt.ok) await overlay.applySettings(updated);
          } else {
            await overlay.applySettings(updated);
          }
          await overlay.postSettings(updated);
          if (patchValue.bubble && updated.bubble.sizePct !== current.bubble.sizePct) {
            await overlay.close('bubble');
            bubbleVisible = false;
          }
          if (updated.behavior.statusBubble === false) {
            pendingStatus = '';
            await hideBubble();
          }
        }
        await pushToolState('设置已保存。');
        return { ok: true };
      }

      if (type === 'chat.close') {
        await closeChat();
        return { ok: true };
      }

      if (type === 'pet.wake') {
        touch();
        if (sleeping) await setSleeping(false);
        return { ok: true };
      }

      if (type === 'pet.appstate') {
        metricsLog.push({
          at: Date.now(),
          event: 'appstate',
          foreground: payload.foreground === true,
          visuals: payload.visuals && typeof payload.visuals === 'object' ? payload.visuals : null
        });
        if (metricsLog.length > 20) metricsLog.shift();
        void hostCall('host.fs.write', {
          path: 'data://metrics-log.json',
          content: JSON.stringify(metricsLog, null, 2)
        }).catch(() => {});
        if (payload.foreground === true) {
          touch();
          const settings = await read();
          if (settings.greet.enabled && Date.now() - lastGreetAt > 2 * 60 * 60 * 1000) {
            lastGreetAt = Date.now();
            await sayFromPool(hourCategory(), 3000);
          }
        }
        return { ok: true };
      }

      if (type === 'pet.pos' && payload.pos) {
        touch();
        const pos = payload.pos;
        if (pos.width > 0 && pos.height > 0) {
          petPos = {
            x: Number(pos.x),
            y: Number(pos.y),
            width: Number(pos.width),
            height: Number(pos.height)
          };
        }
        setPetEdge(payload.edge, payload.restored === true);
        return { ok: true };
      }

      if (type === 'pet.fling') {
        touch();
        const pos = payload.pos;
        if (pos && pos.width > 0 && pos.height > 0) {
          petPos = {
            x: Number(pos.x),
            y: Number(pos.y),
            width: Number(pos.width),
            height: Number(pos.height)
          };
          setPetEdge(payload.edge, true);
        }
        logStatus('pet.fling', { pos: petPos, edge: petEdge });
        sayFling();
        return { ok: true };
      }

      if (type === 'bubble.diag') {
        logStatus('bubble.diag', payload.diag || null);
        return { ok: true };
      }

      if (type === 'pet.diag') {
        logStatus('pet.diag', payload.diag || null);
        return { ok: true };
      }

      if (type === 'pet.edge') {
        setPetEdge(payload.edge);
        return { ok: true };
      }

      if (type === 'pet.paletteApplied') {
        metricsLog.push({ at: Date.now(), event: 'paletteApplied', name: payload.name });
        if (metricsLog.length > 20) metricsLog.shift();
        void hostCall('host.fs.write', {
          path: 'data://metrics-log.json',
          content: JSON.stringify(metricsLog, null, 2)
        }).catch(() => {});
        return { ok: true };
      }

      if (type === 'pet.sleepApplied') {
        logStatus('sleep.applied', { sleeping: payload.sleeping === true });
        return { ok: true };
      }

      if (type === 'pet.metrics') {
        metrics = payload.metrics && typeof payload.metrics === 'object' ? payload.metrics : null;
        if (metrics !== null) {
          metricsLog.push({ at: Date.now(), ...metrics });
          if (metricsLog.length > 20) metricsLog.shift();
          void hostCall('host.fs.write', {
            path: 'data://metrics-log.json',
            content: JSON.stringify(metricsLog, null, 2)
          }).catch(() => {});
        }
        return { ok: true };
      }

      return { ok: false, message: 'UNKNOWN_MESSAGE' };
    },

    'chat.open': async () => {
      const ok = await openChat();
      return { ok };
    },

    'config.get': async () => {
      const settings = await read();
      void hostCall('host.fs.write', {
        path: 'data://overlay-status.json',
        content: JSON.stringify({
          status: overlay.status(),
          metrics,
          sizePct: settings.sizePct,
          petPos,
          petBox: overlay.boxOf('pet'),
          petEdge,
          snapCount,
          lastSnap
        }, null, 2)
      }).catch(() => {});
      return {
        settings,
        overlay: overlay.status(),
        size: { base: SIZE_BASE, min: SIZE_RANGE.min, max: SIZE_RANGE.max, current: dimsFor(settings.sizePct) },
        palettes: PALETTE_IDS,
        lineDefaults: Object.assign({}, LINES, LINES_EXTRA),
        toolDefaults: DEFAULT_TOOL_LABELS,
        toolItems: TOOL_LABEL_ITEMS,
        metrics,
        petPos,
        petBox: overlay.boxOf('pet'),
        petEdge,
        snapCount,
        lastSnap
      };
    },

    'config.set': async (args) => {
      const previous = await read();
      const settings = await write(args && typeof args.settings === 'object' ? args.settings : null);

      // 尺寸变化走重建：overlay.update 与 create 在宿主侧对同一尺寸的处理不一致，重建能保证与手动重建同尺寸
      const sizeChanged = settings.sizePct !== previous.sizePct;
      const bubbleSizeChanged = settings.bubble.sizePct !== previous.bubble.sizePct;
      if (!settings.enabled) {
        await hideBubble();
        await overlay.closeAll();
      } else if (!previous.enabled) {
        await overlay.ensure(settings);
      } else if (sizeChanged) {
        const rebuilt = await overlay.recreate(settings);
        if (!rebuilt.ok) await overlay.applySettings(settings);
      } else await overlay.applySettings(settings);

      // 气泡尺寸变了就关掉旧窗口，下次弹气泡按新尺寸重建，避免第一次显示沿用旧尺寸
      if (bubbleSizeChanged) {
        await overlay.close('bubble');
        bubbleVisible = false;
      }

      await overlay.postSettings(settings);
      logStatus('settings.posted', { fling: settings.behavior.fling, petId: overlay.status().petId });
      await overlay.post({ type: 'bubble.theme', body: PALETTE_BODIES[settings.palette] }, 'bubble');
      if (settings.palette !== previous.palette) {
        void showSayLine('配色：' + PALETTE_NAMES[settings.palette], 2000, 'state');
      }
      if (!settings.behavior.statusBubble) {
        pendingStatus = '';
        await hideBubble();
      }
      await syncWhisper();
      void scheduleSleep();
      return { ok: true, settings, overlay: overlay.status(), petPos, petBox: overlay.boxOf('pet'), petEdge, snapCount };
    },

    'config.reset': async () => {
      const settings = await write(null);
      // 气泡尺寸回到默认后旧窗口尺寸不再匹配，关掉让下次按新尺寸重建
      await overlay.close('bubble');
      bubbleVisible = false;
      const rebuilt = await overlay.recreate(settings);
      if (!rebuilt.ok) await overlay.applySettings(settings);
      await overlay.postSettings(settings);
      await overlay.post({ type: 'bubble.theme', body: PALETTE_BODIES[settings.palette] }, 'bubble');
      pendingStatus = '';
      await hideBubble();
      writeStatusFile({ sizePct: settings.sizePct, resetAt: Date.now() });
      return { ok: rebuilt.ok, settings, overlay: overlay.status(), petPos, petBox: overlay.boxOf('pet'), petEdge, snapCount, error: rebuilt.error };
    },

    'overlay.recreate': async () => {
      const settings = await read();
      const result = await overlay.recreate(settings);
      await overlay.postSettings(settings);
      await pushState();
      writeStatusFile({ sizePct: settings.sizePct });
      return { ok: result.ok, overlay: overlay.status(), petPos, petBox: overlay.boxOf('pet'), petEdge, snapCount, error: result.error };
    },

    'tools.say': async (args) => {
      const settings = await read();
      const given = typeof args.text === 'string' ? args.text.trim().slice(0, 200) : '';
      const text = given.length > 0 ? given : randomLine(settings);
      const shown = await showSayLine(text);
      if (!shown) throw pluginError(overlay.status().lastError || 'OVERLAY_NOT_VISIBLE', '桌宠浮层不可用');
      return { ok: true, text };
    },

    'tools.palette': async (args) => {
      const name = PALETTE_IDS.indexOf(args.name) >= 0 ? args.name : null;
      if (name === null) throw pluginError('PALETTE_UNKNOWN', `未知配色：${args.name}`);
      const settings = await patch({ palette: name });
      await overlay.ensure(settings);
      await overlay.postSettings(settings);
      await overlay.post({ type: 'bubble.theme', body: PALETTE_BODIES[name] }, 'bubble');
      return { ok: true, palette: name };
    },

    'tools.visible': async (args) => {
      const visible = typeof args.visible === 'boolean' ? args.visible : !overlay.status().petId;
      const result = await applyVisibility(visible);
      return { ok: result.ok, visible: result.visible, error: result.error };
    },

    'tools.preview': async (args) => {
      const raw = Number(args && args.seconds);
      const seconds = Number.isFinite(raw) ? Math.min(120, Math.max(1, raw)) : 30;
      const settings = await read();
      if (!settings.enabled) throw pluginError('OVERLAY_DISABLED', '桌宠已在设置中关闭');
      await overlay.ensure(settings);
      previewUntil = Date.now() + seconds * 1000;
      if (previewTimer !== null) clearTimeout(previewTimer);
      previewTimer = setTimeout(() => {
        previewTimer = null;
        previewUntil = 0;
        void pushState();
      }, seconds * 1000);
      await pushState();
      return { ok: true, seconds };
    }
  }
});
