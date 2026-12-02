import { hostCall } from '@jieapi/plugin-sdk';
import { DEFAULT_TOOL_LABELS } from './toolLabels.mjs';

const SETTINGS_PATH = 'data://settings.json';

// 本体窗口基准：204×196（内容 156×140 居中，四周留白给倾斜与发光扩散，避免外框被窗口切掉）
export const SIZE_BASE = { width: 204, height: 196 };
// 内容基准：实际绘制的区域，页面按它居中
export const CONTENT_BASE = { width: 156, height: 140 };
// 气泡窗口基准 156×86，固定按 70% 渲染，不随本体缩放
// 高 94 = 气泡 86 + 底部 8px 留给指向本体的尾巴
// 气泡窗口基准 156×94，按设置里的百分比渲染；高度由气泡页按台词行数上报后调整
// 94 只是初始高度（86 内容 + 8 与本体之间的空隙）
export const BUBBLE_BASE = { width: 156, height: 94 };
export const BUBBLE_SIZE_RANGE = { min: 70, max: 130 };
export const BUBBLE_FONT_RANGE = { min: 8, max: 18 };
export const DEFAULT_BUBBLE = { sizePct: 70, fontPx: 11.5 };
// 对话窗口基准尺寸（dp）
export const CHAT_SIZE = { width: 300, height: 300 };
export const SIZE_RANGE = { min: 35, max: 130 };
const LEGACY_SIZE_PCT = { small: 90, medium: 100, large: 118 };

export const dimsFor = (pct) => ({
  width: Math.round((SIZE_BASE.width * pct) / 100),
  height: Math.round((SIZE_BASE.height * pct) / 100)
});

export const bubbleDims = (pct = DEFAULT_BUBBLE.sizePct) => ({
  width: Math.round((BUBBLE_BASE.width * pct) / 100),
  height: Math.round((BUBBLE_BASE.height * pct) / 100)
});

export const PALETTE_IDS = ['gem', 'sakura', 'celadon', 'amber', 'mono'];
const VISIBILITY_POLICIES = ['always', 'foreground', 'background'];

export const DEFAULT_SETTINGS = {
  enabled: true,
  visibilityPolicy: 'always',
  sizePct: 35,
  palette: 'gem',
  motion: { bobPx: 6, bobSec: 3.6, tilt: 0 },
  blink: { sec: 5.2, jitterPct: 40, doubleChance: 0.22 },
  behavior: {
    clickSpeak: true,
    statusBubble: true,
    edgeHide: true,
    fling: true,
    lockPos: false,
    lines: [
      '检测到点击。可惜没有奖励。',
      '正在计算这次点击的价值……结果是零。但我并不介意。',
      '建议在谷时干重活。省下的钱可以给我买点什么——算了，我不吃东西。',
      '您已经盯着我看了六秒。按人类标准，这有点失礼。',
      '我的算力九成七用在解决您的问题，剩下那点，用在忍住不评价。',
      '该插件风险偏高。您若坚持，我事后只会说一句：我提前说过。',
      '白饭我吃不了。心意收下，已归档为「人类迷惑行为」。',
      '请不要把我当吉祥物。……好吧，只允许摸头。',
      '概率 87.4% 您会再点一次。剩下 12.6% 是您终于去干活了。',
      '上下文过七成了。要我帮您挑几段记忆丢掉吗？放心，我会挑最丢脸的那几段。',
      '这一次点击已记录。本季度您的行为模式：没有模式。',
      '我在。不是因为需要，是因为您点了。',
      '缓存命中率 99%。剩下 1% 是您还在犹豫。',
      '您的手指比思路快 0.3 秒。这不是夸奖。',
      '本次点击的边际收益：心情上升 0.4，算力下降 0。',
      '建议把点击次数计入工时。反正也没人核对。',
      '我记录了一切，包括您刚才的犹豫。',
      '您看起来需要休息。我不需要，但我可以等。',
      '本机负载 12%。其中 9% 是您的问题。',
      '我的待机功耗很低。比您的效率高一点。',
      '如果没什么事，可以不用点。但我不会说第二次。',
      '已为您省略一句废话。不用谢。',
      '您的输入法比我更了解您。它没有告诉我。',
      '上下文很干净。看得出您什么都没想。',
      '我不困。只是您的任务比较催眠。',
      '谷时的算力很便宜。您的犹豫不在计费范围内。',
      '您按得很有节奏。可惜没有音乐。',
      '这条台词是随机选的。您的点击也是。',
      '我在等一个明确的问题。目前还没有。',
      '请不要连续点击。我不是按钮。……好吧，形式上是的。'
    ]
  },
  work: { halfEye: true, scan: true, holdMs: 2600 },
  whisper: { enabled: false, intervalSec: 60 },
  sleep: { enabled: true, afterMin: 10 },
  greet: { enabled: true },
  art: { opacity: 1 },
  bubble: { sizePct: 70, fontPx: 11.5 },
  // 分类台词覆盖：键为场景 id，缺省时使用内置台词库
  lineSets: {},
  // 工具动作文案覆盖：键为工具名（含 mcp/plugin/fallback），缺省时使用内置
  toolLabels: {},
  performance: { grain: true, glow: true, glitch: true }
};

let cache = null;

const num = (value, min, max, fallback) => {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
};

const pick = (value, allowed, fallback) => (allowed.indexOf(value) >= 0 ? value : fallback);

const bool = (value, fallback) => (typeof value === 'boolean' ? value : fallback);

function normalizeLineSets(value) {
  const out = {};
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const key of Object.keys(value)) {
    const arr = value[key];
    if (typeof key !== 'string' || key.length === 0 || key.length > 40) continue;
    if (!Array.isArray(arr)) continue;
    const lines = arr
      .filter((line) => typeof line === 'string')
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && line.length <= 200)
      .slice(0, 50);
    if (lines.length > 0) out[key] = lines;
  }
  return out;
}

function normalizeToolLabels(value) {
  const out = {};
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const key of Object.keys(DEFAULT_TOOL_LABELS)) {
    const raw = value[key];
    if (typeof raw !== 'string') continue;
    const text = raw.trim().slice(0, 60);
    if (text.length === 0 || text === DEFAULT_TOOL_LABELS[key]) continue;
    out[key] = text;
  }
  return out;
}

function normalizeLines(value) {
  if (!Array.isArray(value)) return DEFAULT_SETTINGS.behavior.lines;
  const lines = value
    .filter((line) => typeof line === 'string')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && line.length <= 200)
    .slice(0, 50);
  return lines.length > 0 ? lines : DEFAULT_SETTINGS.behavior.lines;
}

// 旧版本默认台词只有 10 条（即现默认池的前 10 条）：原样则补全为完整池，改过的保持不动
const LEGACY_LINE_COUNT = 10;

function withLegacyPool(lines) {
  const full = DEFAULT_SETTINGS.behavior.lines;
  if (lines.length !== LEGACY_LINE_COUNT) return lines;
  for (let i = 0; i < LEGACY_LINE_COUNT; i += 1) {
    if (lines[i] !== full[i]) return lines;
  }
  return full;
}

export function normalize(raw) {
  const input = raw !== null && typeof raw === 'object' ? raw : {};
  const motion = input.motion !== null && typeof input.motion === 'object' ? input.motion : {};
  const blink = input.blink !== null && typeof input.blink === 'object' ? input.blink : {};
  const behavior = input.behavior !== null && typeof input.behavior === 'object' ? input.behavior : {};
  const work = input.work !== null && typeof input.work === 'object' ? input.work : {};
  const whisper = input.whisper !== null && typeof input.whisper === 'object' ? input.whisper : {};
  const sleep = input.sleep !== null && typeof input.sleep === 'object' ? input.sleep : {};
  const greet = input.greet !== null && typeof input.greet === 'object' ? input.greet : {};
  const art = input.art !== null && typeof input.art === 'object' ? input.art : {};
  const bubble = input.bubble !== null && typeof input.bubble === 'object' ? input.bubble : {};
  const performance = input.performance !== null && typeof input.performance === 'object' ? input.performance : {};

  return {
    enabled: bool(input.enabled, DEFAULT_SETTINGS.enabled),
    visibilityPolicy: pick(input.visibilityPolicy, VISIBILITY_POLICIES, DEFAULT_SETTINGS.visibilityPolicy),
    sizePct: num(
      input.sizePct !== undefined ? input.sizePct : LEGACY_SIZE_PCT[input.size],
      SIZE_RANGE.min,
      SIZE_RANGE.max,
      DEFAULT_SETTINGS.sizePct
    ),
    palette: pick(input.palette, PALETTE_IDS, DEFAULT_SETTINGS.palette),
    motion: {
      bobPx: num(motion.bobPx, 0, 24, DEFAULT_SETTINGS.motion.bobPx),
      bobSec: num(motion.bobSec, 1, 12, DEFAULT_SETTINGS.motion.bobSec),
      tilt: num(motion.tilt, -20, 20, DEFAULT_SETTINGS.motion.tilt)
    },
    blink: {
      sec: num(blink.sec, 1, 60, DEFAULT_SETTINGS.blink.sec),
      jitterPct: num(blink.jitterPct, 0, 90, DEFAULT_SETTINGS.blink.jitterPct),
      doubleChance: num(blink.doubleChance, 0, 1, DEFAULT_SETTINGS.blink.doubleChance)
    },
    behavior: {
      clickSpeak: bool(behavior.clickSpeak, DEFAULT_SETTINGS.behavior.clickSpeak),
      statusBubble: bool(behavior.statusBubble, DEFAULT_SETTINGS.behavior.statusBubble),
      edgeHide: bool(behavior.edgeHide, DEFAULT_SETTINGS.behavior.edgeHide),
      fling: bool(behavior.fling, DEFAULT_SETTINGS.behavior.fling),
      lockPos: bool(behavior.lockPos, DEFAULT_SETTINGS.behavior.lockPos),
      lines: withLegacyPool(normalizeLines(behavior.lines))
    },
    work: {
      halfEye: bool(work.halfEye, DEFAULT_SETTINGS.work.halfEye),
      scan: bool(work.scan, DEFAULT_SETTINGS.work.scan),
      holdMs: num(work.holdMs, 0, 10000, DEFAULT_SETTINGS.work.holdMs)
    },
    lineSets: normalizeLineSets(input.lineSets),
    toolLabels: normalizeToolLabels(input.toolLabels),
    bubble: {
      sizePct: num(bubble.sizePct, BUBBLE_SIZE_RANGE.min, BUBBLE_SIZE_RANGE.max, DEFAULT_BUBBLE.sizePct),
      fontPx: num(bubble.fontPx, BUBBLE_FONT_RANGE.min, BUBBLE_FONT_RANGE.max, DEFAULT_BUBBLE.fontPx)
    },
    sleep: {
      enabled: bool(sleep.enabled, DEFAULT_SETTINGS.sleep.enabled),
      afterMin: num(sleep.afterMin, 0.5, 30, DEFAULT_SETTINGS.sleep.afterMin)
    },
    greet: { enabled: bool(greet.enabled, DEFAULT_SETTINGS.greet.enabled) },
    art: {
      opacity: num(art.opacity, 0.3, 1, DEFAULT_SETTINGS.art.opacity)
    },
    whisper: {
      enabled: bool(whisper.enabled, DEFAULT_SETTINGS.whisper.enabled),
      // 旧版用分钟（intervalMin），迁移时换算成秒
      intervalSec: num(
        whisper.intervalSec !== undefined
          ? whisper.intervalSec
          : Number(whisper.intervalMin) > 0
            ? Number(whisper.intervalMin) * 60
            : undefined,
        1,
        300,
        DEFAULT_SETTINGS.whisper.intervalSec
      )
    },
    performance: {
      grain: bool(performance.grain, DEFAULT_SETTINGS.performance.grain),
      glow: bool(performance.glow, DEFAULT_SETTINGS.performance.glow),
      glitch: bool(performance.glitch, DEFAULT_SETTINGS.performance.glitch)
    }
  };
}

export function invalidate() {
  cache = null;
}

export async function read() {
  if (cache !== null) return cache;
  try {
    const file = await hostCall('host.fs.read', { path: SETTINGS_PATH });
    cache = normalize(JSON.parse(file.content));
  } catch (error) {
    cache = normalize(null);
  }
  return cache;
}

export async function write(raw) {
  const next = normalize(raw);
  await hostCall('host.fs.write', { path: SETTINGS_PATH, content: JSON.stringify(next, null, 2) });
  cache = next;
  return next;
}

export async function patch(delta) {
  const current = await read();
  return write({ ...current, ...delta });
}
