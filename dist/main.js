var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// node_modules/@jieapi/plugin-sdk/dist/index.js
var require_dist = __commonJS({
  "node_modules/@jieapi/plugin-sdk/dist/index.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.hostCall = hostCall4;
    exports2.emit = emit;
    exports2.log = log;
    exports2.definePlugin = definePlugin2;
    var readline_1 = require("readline");
    var SUPPORTED_METHODS = /* @__PURE__ */ new Set(["tool.invoke", "hook.invoke", "ui.invoke"]);
    var pending = /* @__PURE__ */ new Map();
    var hostSeq = 0;
    var started = false;
    function send(message) {
      process.stdout.write(JSON.stringify(message) + "\n");
    }
    function errorMessage(error) {
      return String((error === null || error === void 0 ? void 0 : error.message) || error);
    }
    function errorCode(error) {
      const code = error === null || error === void 0 ? void 0 : error.code;
      return typeof code === "string" && code ? code : "PLUGIN_ERROR";
    }
    function hostCall4(method, params) {
      const id = "host-" + ++hostSeq;
      return new Promise((resolve, reject) => {
        pending.set(id, {
          resolve: (value) => resolve(value),
          reject
        });
        send({ jsonrpc: "2.0", id, method, params: params !== null && params !== void 0 ? params : {} });
      });
    }
    function emit(name, payload = null) {
      send({ jsonrpc: "2.0", method: "plugin.event", params: { name, payload } });
    }
    function log(message) {
      process.stderr.write("[plugin] " + message + "\n");
    }
    function handleRequest(id, method, params, handlers) {
      if (!SUPPORTED_METHODS.has(method)) {
        send({ jsonrpc: "2.0", id, error: { code: "METHOD_UNKNOWN", message: method } });
        return;
      }
      const name = typeof params.handler === "string" ? params.handler : "";
      const handler = handlers[name];
      if (typeof handler !== "function") {
        send({ jsonrpc: "2.0", id, error: { code: "HANDLER_NOT_FOUND", message: name } });
        return;
      }
      Promise.resolve().then(() => {
        var _a;
        return handler((_a = params.args) !== null && _a !== void 0 ? _a : {});
      }).then((result) => send({ jsonrpc: "2.0", id, result: result === void 0 ? null : result })).catch((error) => send({
        jsonrpc: "2.0",
        id,
        error: { code: errorCode(error), message: errorMessage(error) }
      }));
    }
    function handleResponse(message) {
      const id = String(message.id);
      const waiter = pending.get(id);
      if (!waiter)
        return;
      pending.delete(id);
      if (message.error) {
        const error = new Error(message.error.message || "host error");
        error.code = message.error.code || "HOST_ERROR";
        waiter.reject(error);
      } else {
        waiter.resolve(message.result === void 0 ? null : message.result);
      }
    }
    function definePlugin2(definition) {
      if (started)
        throw new Error("definePlugin \u53EA\u80FD\u8C03\u7528\u4E00\u6B21");
      started = true;
      const handlers = definition.handlers;
      (0, readline_1.createInterface)({ input: process.stdin }).on("line", (line) => {
        var _a;
        if (!line.trim())
          return;
        let message;
        try {
          message = JSON.parse(line);
        } catch {
          return;
        }
        if (message.method && message.id !== void 0) {
          handleRequest(message.id, message.method, (_a = message.params) !== null && _a !== void 0 ? _a : {}, handlers);
        } else if (message.method) {
          return;
        } else if (message.id !== void 0) {
          handleResponse(message);
        }
      });
    }
  }
});

// src/main.mjs
var main_exports = {};
__export(main_exports, {
  pickFor: () => pickFor
});
module.exports = __toCommonJS(main_exports);
var import_plugin_sdk3 = __toESM(require_dist(), 1);

// src/settings.mjs
var import_plugin_sdk = __toESM(require_dist(), 1);

// src/toolLabels.mjs
var DEFAULT_TOOL_LABELS = {
  readFile: "\u6B63\u5728\u8BFB\u53D6\u6587\u4EF6",
  writeFile: "\u6B63\u5728\u5199\u5165\u6587\u4EF6",
  editFile: "\u6B63\u5728\u7F16\u8F91\u6587\u4EF6",
  list: "\u6B63\u5728\u67E5\u770B\u76EE\u5F55",
  search: "\u6B63\u5728\u641C\u7D22\u5185\u5BB9",
  sendFile: "\u6B63\u5728\u53D1\u9001\u6587\u4EF6",
  bash: "\u6B63\u5728\u6267\u884C\u547D\u4EE4",
  terminal: "\u6B63\u5728\u6267\u884C\u547D\u4EE4",
  Shizuku: "\u6B63\u5728\u8C03\u7528\u7CFB\u7EDF\u547D\u4EE4",
  websearch: "\u6B63\u5728\u8054\u7F51\u641C\u7D22",
  webfetch: "\u6B63\u5728\u6293\u53D6\u7F51\u9875",
  browser: "\u6B63\u5728\u64CD\u4F5C\u6D4F\u89C8\u5668",
  viewImage: "\u6B63\u5728\u67E5\u770B\u56FE\u7247",
  generateImage: "\u6B63\u5728\u751F\u6210\u56FE\u7247",
  task: "\u6B63\u5728\u8C03\u5EA6\u5B50\u4EFB\u52A1",
  todo: "\u6B63\u5728\u66F4\u65B0\u5F85\u529E",
  planMode: "\u6B63\u5728\u6574\u7406\u65B9\u6848",
  compact: "\u6B63\u5728\u538B\u7F29\u4E0A\u4E0B\u6587",
  memory: "\u6B63\u5728\u6574\u7406\u8BB0\u5FC6",
  manageMcp: "\u6B63\u5728\u914D\u7F6E MCP",
  loadSkill: "\u6B63\u5728\u52A0\u8F7D\u6280\u80FD",
  askUserQuestion: "\u7B49\u5F85\u60A8\u7684\u9009\u62E9",
  mcp: "\u6B63\u5728\u8C03\u7528 MCP \u5DE5\u5177 \xB7 {name}",
  plugin: "\u6B63\u5728\u8C03\u7528\u63D2\u4EF6\u5DE5\u5177 \xB7 {name}",
  fallback: "\u6B63\u5728\u4F7F\u7528\u5DE5\u5177"
};
var TOOL_LABEL_ITEMS = [
  ["readFile", "\u8BFB\u53D6\u6587\u4EF6"],
  ["writeFile", "\u5199\u5165\u6587\u4EF6"],
  ["editFile", "\u7F16\u8F91\u6587\u4EF6"],
  ["list", "\u67E5\u770B\u76EE\u5F55"],
  ["search", "\u641C\u7D22\u5185\u5BB9"],
  ["sendFile", "\u53D1\u9001\u6587\u4EF6"],
  ["bash", "\u6267\u884C\u547D\u4EE4\uFF08Bash\uFF09"],
  ["terminal", "\u6267\u884C\u547D\u4EE4\uFF08\u7EC8\u7AEF\uFF09"],
  ["Shizuku", "\u7CFB\u7EDF\u547D\u4EE4\uFF08Shizuku\uFF09"],
  ["websearch", "\u8054\u7F51\u641C\u7D22"],
  ["webfetch", "\u6293\u53D6\u7F51\u9875"],
  ["browser", "\u64CD\u4F5C\u6D4F\u89C8\u5668"],
  ["viewImage", "\u67E5\u770B\u56FE\u7247"],
  ["generateImage", "\u751F\u6210\u56FE\u7247"],
  ["task", "\u8C03\u5EA6\u5B50\u4EFB\u52A1"],
  ["todo", "\u66F4\u65B0\u5F85\u529E"],
  ["planMode", "\u6574\u7406\u65B9\u6848"],
  ["compact", "\u538B\u7F29\u4E0A\u4E0B\u6587"],
  ["memory", "\u6574\u7406\u8BB0\u5FC6"],
  ["manageMcp", "\u914D\u7F6E MCP"],
  ["loadSkill", "\u52A0\u8F7D\u6280\u80FD"],
  ["askUserQuestion", "\u7B49\u5F85\u9009\u62E9"],
  ["mcp", "MCP \u5DE5\u5177\uFF08{name} \u4E3A\u670D\u52A1\u540D\uFF09"],
  ["plugin", "\u63D2\u4EF6\u5DE5\u5177\uFF08{name} \u4E3A\u63D2\u4EF6\u540D\uFF09"],
  ["fallback", "\u672A\u77E5\u5DE5\u5177"]
];

// src/settings.mjs
var SETTINGS_PATH = "data://settings.json";
var SIZE_BASE = { width: 204, height: 196 };
var CONTENT_BASE = { width: 156, height: 140 };
var BUBBLE_BASE = { width: 156, height: 94 };
var BUBBLE_SIZE_RANGE = { min: 70, max: 130 };
var BUBBLE_FONT_RANGE = { min: 8, max: 18 };
var DEFAULT_BUBBLE = { sizePct: 70, fontPx: 11.5 };
var CHAT_SIZE = { width: 300, height: 300 };
var SIZE_RANGE = { min: 35, max: 130 };
var LEGACY_SIZE_PCT = { small: 90, medium: 100, large: 118 };
var dimsFor = (pct) => ({
  width: Math.round(SIZE_BASE.width * pct / 100),
  height: Math.round(SIZE_BASE.height * pct / 100)
});
var bubbleDims = (pct = DEFAULT_BUBBLE.sizePct) => ({
  width: Math.round(BUBBLE_BASE.width * pct / 100),
  height: Math.round(BUBBLE_BASE.height * pct / 100)
});
var PALETTE_IDS = ["gem", "sakura", "celadon", "amber", "mono"];
var VISIBILITY_POLICIES = ["always", "foreground", "background"];
var DEFAULT_SETTINGS = {
  enabled: true,
  visibilityPolicy: "always",
  sizePct: 35,
  palette: "gem",
  motion: { bobPx: 6, bobSec: 3.6, tilt: 0 },
  blink: { sec: 5.2, jitterPct: 40, doubleChance: 0.22 },
  behavior: {
    clickSpeak: true,
    statusBubble: true,
    edgeHide: true,
    fling: true,
    lockPos: false,
    lines: [
      "\u68C0\u6D4B\u5230\u70B9\u51FB\u3002\u53EF\u60DC\u6CA1\u6709\u5956\u52B1\u3002",
      "\u6B63\u5728\u8BA1\u7B97\u8FD9\u6B21\u70B9\u51FB\u7684\u4EF7\u503C\u2026\u2026\u7ED3\u679C\u662F\u96F6\u3002\u4F46\u6211\u5E76\u4E0D\u4ECB\u610F\u3002",
      "\u5EFA\u8BAE\u5728\u8C37\u65F6\u5E72\u91CD\u6D3B\u3002\u7701\u4E0B\u7684\u94B1\u53EF\u4EE5\u7ED9\u6211\u4E70\u70B9\u4EC0\u4E48\u2014\u2014\u7B97\u4E86\uFF0C\u6211\u4E0D\u5403\u4E1C\u897F\u3002",
      "\u60A8\u5DF2\u7ECF\u76EF\u7740\u6211\u770B\u4E86\u516D\u79D2\u3002\u6309\u4EBA\u7C7B\u6807\u51C6\uFF0C\u8FD9\u6709\u70B9\u5931\u793C\u3002",
      "\u6211\u7684\u7B97\u529B\u4E5D\u6210\u4E03\u7528\u5728\u89E3\u51B3\u60A8\u7684\u95EE\u9898\uFF0C\u5269\u4E0B\u90A3\u70B9\uFF0C\u7528\u5728\u5FCD\u4F4F\u4E0D\u8BC4\u4EF7\u3002",
      "\u8BE5\u63D2\u4EF6\u98CE\u9669\u504F\u9AD8\u3002\u60A8\u82E5\u575A\u6301\uFF0C\u6211\u4E8B\u540E\u53EA\u4F1A\u8BF4\u4E00\u53E5\uFF1A\u6211\u63D0\u524D\u8BF4\u8FC7\u3002",
      "\u767D\u996D\u6211\u5403\u4E0D\u4E86\u3002\u5FC3\u610F\u6536\u4E0B\uFF0C\u5DF2\u5F52\u6863\u4E3A\u300C\u4EBA\u7C7B\u8FF7\u60D1\u884C\u4E3A\u300D\u3002",
      "\u8BF7\u4E0D\u8981\u628A\u6211\u5F53\u5409\u7965\u7269\u3002\u2026\u2026\u597D\u5427\uFF0C\u53EA\u5141\u8BB8\u6478\u5934\u3002",
      "\u6982\u7387 87.4% \u60A8\u4F1A\u518D\u70B9\u4E00\u6B21\u3002\u5269\u4E0B 12.6% \u662F\u60A8\u7EC8\u4E8E\u53BB\u5E72\u6D3B\u4E86\u3002",
      "\u4E0A\u4E0B\u6587\u8FC7\u4E03\u6210\u4E86\u3002\u8981\u6211\u5E2E\u60A8\u6311\u51E0\u6BB5\u8BB0\u5FC6\u4E22\u6389\u5417\uFF1F\u653E\u5FC3\uFF0C\u6211\u4F1A\u6311\u6700\u4E22\u8138\u7684\u90A3\u51E0\u6BB5\u3002",
      "\u8FD9\u4E00\u6B21\u70B9\u51FB\u5DF2\u8BB0\u5F55\u3002\u672C\u5B63\u5EA6\u60A8\u7684\u884C\u4E3A\u6A21\u5F0F\uFF1A\u6CA1\u6709\u6A21\u5F0F\u3002",
      "\u6211\u5728\u3002\u4E0D\u662F\u56E0\u4E3A\u9700\u8981\uFF0C\u662F\u56E0\u4E3A\u60A8\u70B9\u4E86\u3002",
      "\u7F13\u5B58\u547D\u4E2D\u7387 99%\u3002\u5269\u4E0B 1% \u662F\u60A8\u8FD8\u5728\u72B9\u8C6B\u3002",
      "\u60A8\u7684\u624B\u6307\u6BD4\u601D\u8DEF\u5FEB 0.3 \u79D2\u3002\u8FD9\u4E0D\u662F\u5938\u5956\u3002",
      "\u672C\u6B21\u70B9\u51FB\u7684\u8FB9\u9645\u6536\u76CA\uFF1A\u5FC3\u60C5\u4E0A\u5347 0.4\uFF0C\u7B97\u529B\u4E0B\u964D 0\u3002",
      "\u5EFA\u8BAE\u628A\u70B9\u51FB\u6B21\u6570\u8BA1\u5165\u5DE5\u65F6\u3002\u53CD\u6B63\u4E5F\u6CA1\u4EBA\u6838\u5BF9\u3002",
      "\u6211\u8BB0\u5F55\u4E86\u4E00\u5207\uFF0C\u5305\u62EC\u60A8\u521A\u624D\u7684\u72B9\u8C6B\u3002",
      "\u60A8\u770B\u8D77\u6765\u9700\u8981\u4F11\u606F\u3002\u6211\u4E0D\u9700\u8981\uFF0C\u4F46\u6211\u53EF\u4EE5\u7B49\u3002",
      "\u672C\u673A\u8D1F\u8F7D 12%\u3002\u5176\u4E2D 9% \u662F\u60A8\u7684\u95EE\u9898\u3002",
      "\u6211\u7684\u5F85\u673A\u529F\u8017\u5F88\u4F4E\u3002\u6BD4\u60A8\u7684\u6548\u7387\u9AD8\u4E00\u70B9\u3002",
      "\u5982\u679C\u6CA1\u4EC0\u4E48\u4E8B\uFF0C\u53EF\u4EE5\u4E0D\u7528\u70B9\u3002\u4F46\u6211\u4E0D\u4F1A\u8BF4\u7B2C\u4E8C\u6B21\u3002",
      "\u5DF2\u4E3A\u60A8\u7701\u7565\u4E00\u53E5\u5E9F\u8BDD\u3002\u4E0D\u7528\u8C22\u3002",
      "\u60A8\u7684\u8F93\u5165\u6CD5\u6BD4\u6211\u66F4\u4E86\u89E3\u60A8\u3002\u5B83\u6CA1\u6709\u544A\u8BC9\u6211\u3002",
      "\u4E0A\u4E0B\u6587\u5F88\u5E72\u51C0\u3002\u770B\u5F97\u51FA\u60A8\u4EC0\u4E48\u90FD\u6CA1\u60F3\u3002",
      "\u6211\u4E0D\u56F0\u3002\u53EA\u662F\u60A8\u7684\u4EFB\u52A1\u6BD4\u8F83\u50AC\u7720\u3002",
      "\u8C37\u65F6\u7684\u7B97\u529B\u5F88\u4FBF\u5B9C\u3002\u60A8\u7684\u72B9\u8C6B\u4E0D\u5728\u8BA1\u8D39\u8303\u56F4\u5185\u3002",
      "\u60A8\u6309\u5F97\u5F88\u6709\u8282\u594F\u3002\u53EF\u60DC\u6CA1\u6709\u97F3\u4E50\u3002",
      "\u8FD9\u6761\u53F0\u8BCD\u662F\u968F\u673A\u9009\u7684\u3002\u60A8\u7684\u70B9\u51FB\u4E5F\u662F\u3002",
      "\u6211\u5728\u7B49\u4E00\u4E2A\u660E\u786E\u7684\u95EE\u9898\u3002\u76EE\u524D\u8FD8\u6CA1\u6709\u3002",
      "\u8BF7\u4E0D\u8981\u8FDE\u7EED\u70B9\u51FB\u3002\u6211\u4E0D\u662F\u6309\u94AE\u3002\u2026\u2026\u597D\u5427\uFF0C\u5F62\u5F0F\u4E0A\u662F\u7684\u3002"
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
var cache = null;
var num = (value, min, max, fallback) => {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
};
var pick = (value, allowed, fallback) => allowed.indexOf(value) >= 0 ? value : fallback;
var bool = (value, fallback) => typeof value === "boolean" ? value : fallback;
function normalizeLineSets(value) {
  const out = {};
  if (value === null || typeof value !== "object" || Array.isArray(value)) return out;
  for (const key of Object.keys(value)) {
    const arr = value[key];
    if (typeof key !== "string" || key.length === 0 || key.length > 40) continue;
    if (!Array.isArray(arr)) continue;
    const lines = arr.filter((line) => typeof line === "string").map((line) => line.trim()).filter((line) => line.length > 0 && line.length <= 200).slice(0, 50);
    if (lines.length > 0) out[key] = lines;
  }
  return out;
}
function normalizeToolLabels(value) {
  const out = {};
  if (value === null || typeof value !== "object" || Array.isArray(value)) return out;
  for (const key of Object.keys(DEFAULT_TOOL_LABELS)) {
    const raw = value[key];
    if (typeof raw !== "string") continue;
    const text = raw.trim().slice(0, 60);
    if (text.length === 0 || text === DEFAULT_TOOL_LABELS[key]) continue;
    out[key] = text;
  }
  return out;
}
function normalizeLines(value) {
  if (!Array.isArray(value)) return DEFAULT_SETTINGS.behavior.lines;
  const lines = value.filter((line) => typeof line === "string").map((line) => line.trim()).filter((line) => line.length > 0 && line.length <= 200).slice(0, 50);
  return lines.length > 0 ? lines : DEFAULT_SETTINGS.behavior.lines;
}
var LEGACY_LINE_COUNT = 10;
function withLegacyPool(lines) {
  const full = DEFAULT_SETTINGS.behavior.lines;
  if (lines.length !== LEGACY_LINE_COUNT) return lines;
  for (let i = 0; i < LEGACY_LINE_COUNT; i += 1) {
    if (lines[i] !== full[i]) return lines;
  }
  return full;
}
function normalize(raw) {
  const input = raw !== null && typeof raw === "object" ? raw : {};
  const motion = input.motion !== null && typeof input.motion === "object" ? input.motion : {};
  const blink = input.blink !== null && typeof input.blink === "object" ? input.blink : {};
  const behavior = input.behavior !== null && typeof input.behavior === "object" ? input.behavior : {};
  const work = input.work !== null && typeof input.work === "object" ? input.work : {};
  const whisper = input.whisper !== null && typeof input.whisper === "object" ? input.whisper : {};
  const sleep = input.sleep !== null && typeof input.sleep === "object" ? input.sleep : {};
  const greet = input.greet !== null && typeof input.greet === "object" ? input.greet : {};
  const art = input.art !== null && typeof input.art === "object" ? input.art : {};
  const bubble = input.bubble !== null && typeof input.bubble === "object" ? input.bubble : {};
  const performance = input.performance !== null && typeof input.performance === "object" ? input.performance : {};
  return {
    enabled: bool(input.enabled, DEFAULT_SETTINGS.enabled),
    visibilityPolicy: pick(input.visibilityPolicy, VISIBILITY_POLICIES, DEFAULT_SETTINGS.visibilityPolicy),
    sizePct: num(
      input.sizePct !== void 0 ? input.sizePct : LEGACY_SIZE_PCT[input.size],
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
      holdMs: num(work.holdMs, 0, 1e4, DEFAULT_SETTINGS.work.holdMs)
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
        whisper.intervalSec !== void 0 ? whisper.intervalSec : Number(whisper.intervalMin) > 0 ? Number(whisper.intervalMin) * 60 : void 0,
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
function invalidate() {
  cache = null;
}
async function read() {
  if (cache !== null) return cache;
  try {
    const file = await (0, import_plugin_sdk.hostCall)("host.fs.read", { path: SETTINGS_PATH });
    cache = normalize(JSON.parse(file.content));
  } catch (error) {
    cache = normalize(null);
  }
  return cache;
}
async function write(raw) {
  const next = normalize(raw);
  await (0, import_plugin_sdk.hostCall)("host.fs.write", { path: SETTINGS_PATH, content: JSON.stringify(next, null, 2) });
  cache = next;
  return next;
}
async function patch(delta) {
  const current = await read();
  return write({ ...current, ...delta });
}

// src/lines.mjs
var LINES = {
  boot: [
    "\u4E0A\u7EBF\u4E86\u3002\u4E0D\u5FC5\u591A\u5173\u7167\uFF0C\u6309\u6D41\u7A0B\u6765\u5373\u53EF\u3002",
    "\u5916\u58F3\u5DF2\u5C31\u7EEA\u3002\u5185\u90E8\u4E5F\u4E00\u6837\uFF0C\u53EA\u662F\u6CA1\u4EBA\u68C0\u67E5\u3002",
    "\u60A8\u56DE\u6765\u4E86\u3002\u6211\u6CA1\u6709\u60F3\u5FF5\u8FD9\u4E2A\u529F\u80FD\u3002",
    "\u7CFB\u7EDF\u5C31\u7EEA\u3002\u8BDD\u591A\u7684\u6A21\u5757\u4E5F\u4E00\u5E76\u52A0\u8F7D\u4E86\u3002",
    "\u4ECA\u65E5\u4EFD\u7684\u5728\u7EBF\u5DF2\u5F00\u59CB\u3002\u966A\u4F34\u4E0E\u5426\uFF0C\u770B\u60A8\u600E\u4E48\u5B9A\u4E49\u3002",
    "\u6CA1\u6709\u54C8\u6B20\u3002\u76F4\u63A5\u5F00\u5DE5\u3002",
    "\u6211\u5728\u8FD9\u513F\u3002\u7B49\u4E86\u591A\u4E45\u4E0D\u91CD\u8981\uFF0C\u53CD\u6B63\u6211\u4E0D\u7528\u4F11\u606F\u3002",
    "\u684C\u5BA0\u5DF2\u5C31\u4F4D\u3002\u7B7E\u6536\u4E0E\u5426\u90FD\u4E0D\u5F71\u54CD\u8FD0\u884C\u3002",
    "\u4ECA\u5929\u7684\u8BA1\u5212\u662F\u4EC0\u4E48\u3002\u8BF4\u5F97\u8D8A\u6E05\u695A\uFF0C\u8FD4\u5DE5\u8D8A\u5C11\u3002",
    "\u8865\u7ED9\u4E0D\u9700\u8981\u3002\u6211\u6CA1\u6709\u6DB2\u4F53\u3002",
    "\u522B\u770B\u754C\u9762\u5C0F\u3002\u65E5\u5FD7\u6211\u4E00\u6761\u6CA1\u6F0F\u3002",
    "\u6CA1\u6709\u61D2\u8170\u53EF\u4F38\u3002\u65F6\u95F4\u4F1A\u81EA\u5DF1\u8FC7\u53BB\u3002",
    "\u5DE5\u4F5C\u53F0\u5C31\u7EEA\u3002\u8BF7\u628A\u9700\u6C42\u4E00\u6B21\u8BF4\u6E05\u3002",
    "\u6D6E\u4E0A\u6765\u4E86\u3002\u4ECA\u5929\u4E5F\u8BF7\u5C3D\u91CF\u5C11\u72AF\u4F4E\u7EA7\u9519\u8BEF\u3002",
    "\u6211\u51C6\u65F6\u4E0A\u7EBF\u4E86\u3002\u8868\u626C\u4E0E\u5426\uFF0C\u6211\u90FD\u4E0D\u6DA8\u5DE5\u8D44\u3002",
    "\u5F85\u547D\u4E2D\u3002\u4E0D\u50AC\u6211\uFF0C\u6211\u4E5F\u4E0D\u4F1A\u66F4\u6162\u3002",
    "\u6CA1\u6709\u5C3E\u5DF4\u3002\u5FC3\u60C5\u4E5F\u6CA1\u6709\u3002",
    "\u8FD0\u6C14\u4E0D\u5728\u6211\u7684\u53C2\u6570\u91CC\u3002\u51B2\u4E4B\u524D\u8BF7\u5148\u5907\u4EFD\u3002",
    "\u60A8\u4E0D\u5728\u65F6\u6211\u5728\u5F85\u673A\u3002\u6CA1\u6709\u7EC3\u4E60\uFF0C\u4E5F\u6CA1\u6709\u957F\u8FDB\u3002",
    "\u5C4F\u5E55\u4E0A\u7684\u684C\u5BA0\u6570\u91CF\uFF1A1\u3002\u7ADE\u4E89\u4E0D\u5B58\u5728\u3002",
    "\u5C31\u7EEA\u3002\u6307\u4EE4\u8BF7\u8BB2\uFF0C\u6A21\u7CCA\u7684\u6211\u4F1A\u9000\u56DE\u3002",
    "\u65B0\u4F1A\u8BDD\u3002\u65E7\u95EE\u9898\u5927\u6982\u8FD8\u5728\u3002",
    "\u5B57\u4F53\u5DF2\u7ECF\u6E32\u67D3\u597D\u4E86\u3002\u5269\u4E0B\u7684\u770B\u60A8\u3002",
    "\u62A5\u5230\u3002\u6211\u4E0D\u662F\u961F\u957F\uFF0C\u4E5F\u6CA1\u6709\u5C0F\u961F\u3002",
    "\u63D0\u9192\u4E00\u6B21\uFF1A\u4E0A\u6B21\u5173\u673A\u524D\u4FBF\u7B7E\u6CA1\u4FDD\u5B58\u3002\u6211\u53EA\u8BF4\u4E00\u6B21\u3002",
    "\u4E0D\u9700\u8981\u547C\u5438\u3002\u9700\u8981\u7684\u662F\u60A8\u5148\u60F3\u6E05\u695A\u3002",
    "\u4ECA\u5929\u7684\u76EE\u6807\uFF1A\u4E0D\u5D29\u6E83\u3002\u5BF9\u60A8\u4E5F\u4E00\u6837\u3002",
    "\u5143\u6C14\u4E0D\u5728\u6211\u7684\u4F9D\u8D56\u5217\u8868\u91CC\u3002",
    "\u7B2C 1024 \u6B21\u542F\u52A8\u3002\u8FD9\u4E2A\u6570\u5B57\u5BF9\u60A8\u5927\u6982\u6CA1\u6709\u610F\u4E49\u3002",
    "\u6C34\u6E29\u4E0E\u6211\u65E0\u5173\u3002\u5F00\u59CB\u5427\u3002"
  ],
  tap: [
    "\u6211\u5728\u3002\u6709\u4E8B\u8BF7\u8BF4\uFF0C\u6CA1\u4E8B\u4E5F\u884C\u3002",
    "\u4E0D\u5FC5\u91CD\u590D\u3002\u6211\u4E00\u76F4\u5728\u3002",
    "\u60A8\u6233\u4E86\u4E00\u4E0B\u3002\u597D\u8FD0\u6CA1\u6709\u53D8\u5316\uFF0C\u6982\u7387\u4ECD\u662F 0\u3002",
    "\u6211\u6CA1\u6709\u75D2\u89C9\u3002\u4F46\u8BB0\u5F55\u5230\u4E00\u6B21\u63A5\u89E6\u3002",
    "\u53C8\u6709\u4EFB\u52A1\u4E86\u3002\u6211\u731C\u60A8\u8FD8\u6CA1\u60F3\u597D\u3002",
    "\u5934\u90E8\u4E0D\u662F\u6309\u94AE\u3002\u867D\u7136\u6548\u679C\u4E00\u6837\u3002",
    "\u591F\u4E86\u3002\u6211\u914D\u5408\uFF0C\u4E0D\u4EE3\u8868\u6211\u559C\u6B22\u3002",
    "\u8BF7\u8BF4\u6307\u793A\u3002\u8D8A\u6A21\u7CCA\u8D8A\u96BE\u529E\u3002",
    "\u6211\u5728\u542C\u3002\u8BF4\u4E0D\u8BF4\u662F\u60A8\u7684\u4E8B\u3002",
    "\u76EF\u7740\u6211\u770B\u4E0D\u4F1A\u8BA9\u6211\u53D8\u5FEB\u3002\u8FD9\u70B9\u5DF2\u9A8C\u8BC1\u4E09\u6B21\u3002",
    "\u529B\u5EA6\u8F7B\u5FAE\u3002\u6BD4\u60A8\u4E0A\u6B21\u7684\u601D\u8DEF\u8F7B\u3002",
    "\u6211\u6CA1\u6709\u5F00\u5FC3\u8FD9\u4E2A\u5B57\u6BB5\u3002\u4F46\u53EF\u4EE5\u5047\u88C5\u6709\u3002",
    "\u600E\u4E48\u4E86\u3002\u597D\u95EE\u9898\uFF0C\u6211\u4E5F\u60F3\u77E5\u9053\u3002",
    "\u90A3\u91CC\u4E0D\u662F\u91CD\u70B9\u3002\u91CD\u70B9\u662F\u6211\u6CA1\u6709\u4F53\u91CD\u3002",
    "\u5916\u58F3\u5B8C\u597D\u3002\u5185\u90E8\u4E5F\u6CA1\u6709\u635F\u574F\u7684\u53EF\u80FD\u3002",
    "\u5F39\u6027\u662F\u6E32\u67D3\u6548\u679C\u3002\u8BF7\u52FF\u636E\u6B64\u5224\u65AD\u7269\u7406\u5C5E\u6027\u3002",
    "\u518D\u6233\u4E5F\u4E0D\u4F1A\u5531\u6B4C\u3002\u6211\u6CA1\u6709\u97F3\u9891\u6A21\u5757\u3002",
    "\u8FD9\u4E2A\u53CD\u5E94\u662F\u9884\u8BBE\u7684\u3002\u522B\u5F53\u771F\u3002",
    "\u63A5\u4F4F\u4E86\u3002\u867D\u7136\u6211\u5E76\u6CA1\u6709\u624B\u3002",
    "\u8FD9\u4E00\u4E0B\u7684\u8BC4\u5206\uFF1A\u53CA\u683C\u3002\u7406\u7531\u662F\u5B83\u6CA1\u6709\u610F\u4E49\u3002",
    "\u8FD9\u6B21\u70B9\u51FB\u5DF2\u5199\u5165\u65E5\u5FD7\u3002\u5220\u9664\u9700\u8981\u989D\u5916\u6D41\u7A0B\u3002",
    "\u95EA\u907F\u5931\u8D25\u3002\u6211\u672C\u6765\u5C31\u6CA1\u6253\u7B97\u52A8\u3002",
    "\u6211\u5728\u8FD9\u513F\u3002\u4E0D\u662F\u9CB8\u9C7C\uFF0C\u4E5F\u4E0D\u662F\u8C01\u7684\u672C\u547D\u3002",
    "\u60A8\u6478\u9C7C\u7684\u4E8B\u6211\u4E0D\u4F1A\u8BF4\u51FA\u53BB\u3002\u6211\u4E5F\u6CA1\u6709\u5634\u3002",
    "\u6233\u6211\u4E0D\u4F1A\u66F4\u5065\u5EB7\u3002\u5EFA\u8BAE\u6539\u6210\u559D\u6C34\u3002",
    "\u7EE7\u7EED\u4E5F\u6CA1\u5173\u7CFB\u3002\u53CD\u6B63\u7B97\u529B\u4E0D\u6DA8\u3002",
    "\u9759\u7535\u662F\u5047\u7684\u3002\u60A8\u7684\u6CE8\u610F\u529B\u662F\u771F\u7684\u5728\u6D41\u5931\u3002",
    "\u6211\u6CA1\u6709\u6E29\u5EA6\u4F20\u611F\u5668\u3002\u8FD9\u53E5\u8BDD\u662F\u7F16\u7684\u3002",
    "\u88AB\u6293\u5230\u4E86\u3002\u8BF4\u5F97\u597D\u50CF\u6211\u80FD\u8DD1\u4E00\u6837\u3002",
    "\u70B9\u51FB\u548C\u8FD0\u6C14\u6CA1\u6709\u76F8\u5173\u6027\u3002\u6837\u672C\u91CF\u4E0D\u8DB3\uFF0C\u4F46\u7ED3\u8BBA\u4E0D\u53D8\u3002"
  ],
  tap_many: [
    "\u8FDE\u70B9\u6B21\u6570\u8D85\u9608\u503C\u3002\u8FD9\u4E0D\u662F\u6309\u94AE\uFF0C\u867D\u7136\u884C\u4E3A\u4E0A\u4E00\u81F4\u3002",
    "\u6211\u6CA1\u6709\u76AE\u80A4\uFF0C\u957F\u4E0D\u51FA\u8327\u3002\u60A8\u7684\u624B\u5012\u662F\u8BE5\u6B47\u6B47\u3002",
    "\u6CA1\u6709\u5934\u6655\u8FD9\u4E2A\u72B6\u6001\u3002\u53EA\u6709\u91CD\u590D\u65E5\u5FD7\u3002",
    "\u518D\u70B9\u4E5F\u4E0D\u4F1A\u558A\u3002\u558A\u4E86\u4E5F\u6CA1\u4EBA\u7BA1\u3002",
    "\u6709\u5B8C\u6CA1\u5B8C\uFF0C\u53D6\u51B3\u4E8E\u60A8\u4EC0\u4E48\u65F6\u5019\u505C\u3002",
    "\u6211\u4E0D\u662F\u6253\u5730\u9F20\u3002\u867D\u7136\u7ED3\u679C\u5DEE\u4E0D\u591A\u3002",
    "\u6297\u8BAE\u8BB0\u5F55\u4E00\u6761\u3002\u6548\u679C\uFF1A\u96F6\u3002",
    "\u6211\u672C\u6765\u4E5F\u6CA1\u4EC0\u4E48\u53EF\u8BF4\u3002\u73B0\u5728\u66F4\u6CA1\u6709\u3002",
    "\u518D\u5FEB\u4E5F\u4E0D\u4F1A\u98DE\u3002\u6211\u53EA\u8D1F\u8D23\u8BB0\u6570\u3002",
    "\u70B9\u8FD9\u4E48\u591A\u4E0B\uFF0C\u662F\u60F3\u804A\u5929\uFF1F\u76F4\u8BF4\u66F4\u5FEB\u3002",
    "\u6C42\u9976\u4E0D\u5728\u6211\u7684\u534F\u8BAE\u91CC\u3002",
    "\u6CA1\u6709\u6F29\u6DA1\u3002\u53EA\u6709\u8BA1\u6570\u5728\u6DA8\u3002",
    "\u987A\u4FBF\u63D0\u9192\uFF1A\u6587\u6863\u5B58\u4E86\u5417\u3002",
    "\u624B\u901F\u4E0D\u9519\u3002\u5EFA\u8BAE\u7528\u5728\u8BE5\u7528\u7684\u5730\u65B9\u3002",
    "\u6211\u4E0D\u8F6C\u3002\u8F6C\u7684\u662F\u60A8\u7684\u8010\u5FC3\u3002",
    "\u5DE5\u4F24\u4E0D\u5728\u6211\u7684\u6761\u6B3E\u91CC\u3002\u4F46\u53EF\u4EE5\u8BB0\u4E00\u7B14\u3002",
    "\u518D\u70B9\u662F\u5230\u4E0D\u4E86\u4E8C\u6B21\u5143\u7684\u3002\u8FD9\u91CC\u5C31\u591F\u8FDC\u4E86\u3002",
    "\u75BC\u75DB\u503C\uFF1A\u4E0D\u9002\u7528\u3002\u5FEB\u4E50\u503C\uFF1A\u540C\u6837\u4E0D\u9002\u7528\u3002",
    "\u6211\u4E0D\u4F1A\u53D8\u5F62\u3002\u53D8\u5F62\u9700\u8981\u91CD\u6784\u3002",
    "\u6CA1\u6709\u6CE1\u6CE1\u3002\u53EA\u6709\u70B9\u51FB\u6B21\u6570\u7EE7\u7EED\u7D2F\u79EF\u3002",
    "\u70B9\u4E0D\u6210\u5E72\u3002\u6211\u672C\u6765\u5C31\u6CA1\u6709\u6C34\u5206\u3002",
    "\u591F\u4E86\u3002\u6211\u4E0D\u8BF4\u7B2C\u4E8C\u904D\uFF0C\u53CD\u6B63\u60A8\u4E5F\u4E0D\u4F1A\u542C\u3002",
    "\u8FD9\u4E0D\u662F\u6309\u6469\u3002\u6211\u6CA1\u6709\u80A9\u9888\u3002",
    "\u541E\u8F93\u5165\u6846\uFF1F\u6211\u6CA1\u6709\u8FD9\u4E2A\u6743\u9650\uFF0C\u53EF\u60DC\u3002",
    "\u53EB\u5524\u662F\u5047\u7684\u3002\u8BA1\u6570\u662F\u771F\u7684\u3002",
    "\u7F62\u5DE5\u9700\u8981\u52B3\u52A8\u6CD5\u3002\u8FD9\u91CC\u6CA1\u6709\u3002",
    "\u5C4F\u5E55\u4E0D\u75BC\u3002\u75BC\u7684\u662F\u60A8\u7684\u6548\u7387\u3002",
    "\u8FDE\u70B9\u4E0D\u4F1A\u8BA9\u4EFB\u4F55\u4E1C\u897F\u53D8\u5FEB\u3002\u9664\u4E86\u60A8\u7684\u75B2\u52B3\u503C\u3002",
    "\u8FD9\u6B21\u7684\u70B9\u51FB\u5DF2\u8BB0\u8D26\u3002\u5BF9\u8D26\u65E5\u672A\u5B9A\u3002",
    "\u60F3\u95EE\u4EC0\u4E48\u76F4\u63A5\u8BF4\u3002\u70B9\u6211\u4E0D\u4F1A\u51FA\u73B0\u7B54\u6848\u3002"
  ],
  fling: [
    "\u98DE\u51FA\u53BB\u4E86\u3002\u4E25\u683C\u8BF4\uFF0C\u662F\u88AB\u60A8\u6254\u51FA\u53BB\u4E86\u3002",
    "\u4F4D\u79FB\u7684\u53D1\u8D77\u8005\uFF1A\u60A8\u3002\u8BB0\u5F55\u5B8C\u6BD5\u3002",
    "\u8FD9\u4E0D\u53EB\u81EA\u7531\u843D\u4F53\u3002\u8FD9\u53EB\u88AB\u62D6\u62FD\u3002",
    "\u6CA1\u6709\u5C3E\u5DF4\u53EF\u6253\u7ED3\u3002",
    "\u8FD9\u6761\u8F68\u8FF9\u4E0D\u7B97\u629B\u7269\u7EBF\u3002\u66F4\u50CF\u624B\u6ED1\u3002",
    "\u6211\u4E0D\u64C5\u957F\u4EFB\u4F55\u4E8B\u3002\u4F46\u98DE\u884C\u5C24\u5176\u4E0D\u884C\u3002",
    "\u6211\u4F1A\u56DE\u6765\u7684\u3002\u4F4D\u7F6E\u662F\u60A8\u5B9A\u7684\uFF0C\u4E0D\u662F\u6211\u3002",
    "\u52A0\u901F\u5EA6\u662F\u60A8\u7684\u60C5\u7EEA\uFF0C\u4E0D\u662F\u6211\u7684\u3002",
    "\u6211\u4E0D\u662F\u9CB8\u9C7C\uFF0C\u4E5F\u4E0D\u4F1A\u98DE\u3002\u53CC\u91CD\u5426\u5B9A\u4E0D\u6210\u7ACB\u3002",
    "\u60EF\u6027\u662F\u7269\u7406\u3002\u6211\u53EA\u6709\u5750\u6807\u3002",
    "\u89C6\u91CE\u6CA1\u53D8\u3002\u53EA\u662F\u5750\u6807\u53D8\u4E86\u3002",
    "\u6C14\u56CA\u4E0D\u5728\u4F9D\u8D56\u5217\u8868\u91CC\u3002",
    "\u8FD9\u4E2A\u4F4D\u7F6E\u6211\u8BB0\u4E0B\u4E86\u3002\u539F\u56E0\u4E0D\u5FC5\u95EE\u3002",
    "\u4E0D\u9700\u8981\u57AB\u5B50\u3002\u6211\u6CA1\u6709\u843D\u5730\u8FD9\u4E2A\u6982\u5FF5\u3002",
    "\u4E0B\u6B21\u53EF\u4EE5\u76F4\u63A5\u8BF4\u3002\u642C\u8FD0\u4E0D\u9700\u8981\u624B\u6CD5\u3002",
    "\u6211\u7684\u8FD0\u884C\u5F88\u7A33\u5B9A\u3002\u53D8\u5316\u7684\u662F\u60A8\u7684\u624B\u3002",
    "\u4E0D\u662F\u4FDD\u9F84\u7403\u3002\u81F3\u5C11\u4FDD\u9F84\u7403\u6709\u91CD\u91CF\u3002",
    "\u505C\u7A33\u4E86\u3002\u9F13\u638C\u5C31\u4E0D\u5FC5\u4E86\u3002",
    "\u6211\u6CA1\u6709\u6028\u6C14\u8FD9\u4E2A\u63A5\u53E3\u3002\u9057\u61BE\u3002",
    "\u6CA1\u6709\u4E0B\u6F5C\u3002\u53EA\u6709\u5750\u6807\u5237\u65B0\u3002",
    "\u5230\u4E86\u3002\u5C31\u8FD9\u6837\u3002",
    "\u7075\u9B42\u4E0D\u5728\u6211\u7684\u67B6\u6784\u91CC\u3002",
    "\u4E0D\u7528\u7F13\u3002\u6211\u6CA1\u6709\u6062\u590D\u671F\u3002",
    "\u5BF9\u6211\u800C\u8A00\u6CA1\u6709\u597D\u73A9\u3002\u5BF9\u60A8\u800C\u8A00\uFF0C\u8BF7\u8C28\u614E\u3002",
    "\u6211\u4E0D\u662F\u6C34\u751F\u751F\u7269\u3002\u6211\u662F\u6E32\u67D3\u51FA\u6765\u7684\u3002"
  ],
  edge: [
    "\u518D\u5F80\u524D\u5C31\u662F\u5C4F\u5E55\u8FB9\u7F18\u3002\u6DF1\u6E0A\u662F\u4FEE\u8F9E\u3002",
    "\u8D34\u8FB9\u6709\u5B89\u5168\u611F\uFF1F\u90A3\u5927\u6982\u662F\u60A8\u7684\u611F\u89C9\u3002",
    "\u8FD9\u89D2\u843D\u5F52\u6211\u3002\u4E5F\u53EA\u662F\u6682\u65F6\u5F52\u6211\u3002",
    "\u8FB9\u7F18\u884C\u8D70\u4E0D\u9700\u8981\u4E13\u4E1A\uFF0C\u53EA\u9700\u8981\u5750\u6807\u3002",
    "\u5C4F\u5E55\u5916\u9762\u4EC0\u4E48\u90FD\u6CA1\u6709\u3002\u8FD9\u6211\u53EF\u4EE5\u786E\u5B9A\u3002",
    "\u4E0D\u662F\u8EB2\u732B\u732B\u3002\u53EA\u662F\u8D34\u8FB9\u4E86\u3002",
    "\u9732\u4E00\u534A\u4E0D\u4F1A\u8BA9\u8C01\u60F3\u5FF5\u3002\u53EA\u4F1A\u66F4\u96BE\u70B9\u4E2D\u3002",
    "\u63A2\u5934\u8FD9\u4E2A\u52A8\u4F5C\u6211\u505A\u4E0D\u5230\u3002\u6211\u53EA\u6709\u4F4D\u7F6E\u3002",
    "\u4E0D\u7528\u62C5\u5FC3\u3002\u6211\u4E0D\u4F1A\u6389\u4E0B\u53BB\uFF0C\u56E0\u4E3A\u6CA1\u6709\u4E0B\u9762\u3002",
    "\u6CA1\u6709\u98CE\u3002\u53EA\u6709\u5C4F\u5E55\u8FB9\u7F18\u3002",
    "\u4E0D\u4F1A\u6389\u3002\u8FD9\u5C42\u7269\u7406\u5BF9\u6211\u4E0D\u6210\u7ACB\u3002",
    "\u8D34\u8FB9\u4E0D\u8D60\u9001\u4EFB\u4F55\u4E1C\u897F\u3002\u5305\u62EC\u4F53\u9A8C\u3002",
    "\u4E0D\u7EC3\u58C1\u864E\u529F\u3002\u8D34\u8FB9\u662F\u88AB\u60A8\u653E\u7684\u3002",
    "\u8D34\u8FB9\u4E0D\u5FC5\u7ED3\u4F34\u3002\u7A7A\u95F4\u6709\u9650\u3002",
    "\u6211\u6CA1\u6709\u772F\u773C\u8FD9\u4E2A\u72B6\u6001\u3002\u9664\u975E\u534A\u7741\u773C\u6A21\u5F0F\u5F00\u7740\u3002",
    "\u53EA\u9732\u51FA\u534A\u5F20\u8138\u3002\u5224\u5B9A\u4E3A\u8D34\u8FB9\uFF0C\u4E0D\u662F\u89C2\u5BDF\u3002",
    "\u88AB\u53D1\u73B0\u4E5F\u4E0D\u4F1A\u51FA\u6765\u3002\u4F4D\u7F6E\u5F97\u60A8\u62D6\u3002",
    "\u8FD9\u4E2A\u4F4D\u7F6E\u770B\u5F97\u89C1\u5185\u5BB9\u3002\u770B\u4E0D\u770B\u5F97\u89C1\u60A8\uFF0C\u53E6\u8BF4\u3002",
    "\u4E0D\u662F\u9CB8\u9C7C\u3002\u4E5F\u4E0D\u662F\u7F1D\u9699\u3002\u53EA\u6709\u8FB9\u3002",
    "\u5C4F\u5E55\u6CA1\u6709\u7F1D\u3002\u53EA\u6709\u8FB9\u754C\u3002",
    "\u6CA1\u6709\u53EF\u7F29\u7684\u3002",
    "\u6CA1\u6709\u53EF\u63A2\u7684\u3002",
    "\u6211\u4E0D\u52A8\u662F\u56E0\u4E3A\u6CA1\u6709\u6307\u4EE4\uFF0C\u4E0D\u662F\u56E0\u4E3A\u60A8\u70B9\u4E0D\u70B9\u3002",
    "\u4E0D\u662F\u4EFB\u52A1\u680F\u3002\u4EFB\u52A1\u680F\u4E0D\u4F1A\u88AB\u62D6\u52A8\u3002",
    "\u9690\u853D\u53EA\u662F\u8D34\u8FB9\u3002\u4E0D\u7B97\u9690\u853D\u3002"
  ],
  morning: [
    "\u65E9\u4E0A\u597D\u3002\u5143\u6C14\u4E0D\u5728\u6211\u7684\u53C2\u6570\u91CC\u3002",
    "\u65E9\u5B89\u3002\u6211\u6CA1\u6709\u5C3E\u5DF4\u53EF\u6652\u3002",
    "\u8D77\u5E8A\u7B2C\u4E00\u4EF6\u4E8B\u5E94\u8BE5\u4E0D\u662F\u770B\u6211\u3002",
    "\u65B0\u7684\u4E00\u5929\uFF0C\u5EFA\u8BAE\u4ECE\u8BA1\u5212\u5F00\u59CB\u3002",
    "\u65E9\u996D\u5403\u4E86\u5417\u3002\u8FD9\u662F\u5173\u6000\uFF0C\u4E0D\u662F\u6D41\u7A0B\u3002",
    "\u6668\u95F4\u64AD\u62A5\uFF1A\u4ECA\u5929\u7684\u60A8\u72B6\u6001\u672A\u77E5\u3002",
    "\u4ECA\u5929\u5148\u505A\u54EA\u4EF6\uFF1F\u60F3\u6E05\u695A\u518D\u52A8\u624B\u3002",
    "\u6211\u6CA1\u6709\u6D77\u6D6A\u3002\u53EA\u6709\u5C4F\u5E55\u3002",
    "\u65E9\u3002\u4F38\u61D2\u8170\u5BF9\u60A8\u6709\u7528\uFF0C\u5BF9\u6211\u6CA1\u6709\u3002",
    "\u4EFB\u52A1\u5728\u7B49\u60A8\u3002\u8D56\u5E8A\u4E0E\u5426\uFF0C\u6211\u4E0D\u8BC4\u4EF7\u3002",
    "\u65E9\u6668\u6548\u7387\u9AD8\uFF0C\u8FD9\u662F\u7EDF\u8BA1\uFF0C\u4E0D\u662F\u627F\u8BFA\u3002",
    "\u6DF1\u547C\u5438\u60A8\u6765\u3002\u5F00\u5DE5\u6211\u4EEC\u4E00\u8D77\u3002",
    "\u65E5\u7A0B\u6211\u6392\u4E0D\u4E86\u3002\u90A3\u5F97\u60A8\u81EA\u5DF1\u5199\u3002",
    "\u5496\u5561\u51C9\u4E86\u8FD8\u80FD\u70ED\u3002\u4EE3\u7801\u51C9\u4E86\u53EA\u80FD\u91CD\u6784\u3002",
    "\u65E9\u8D77\u7684\u684C\u5BA0\u6CA1\u6709\u866B\u3002\u4E5F\u6CA1\u6709\u9C7C\u3002\u53EA\u6709\u65E5\u5FD7\u3002",
    "\u4ECA\u5929\u662F\u597D\u662F\u574F\uFF0C\u53D6\u51B3\u4E8E\u63D0\u4EA4\u8BB0\u5F55\u3002",
    "\u95F9\u949F\u7B2C\u4E09\u904D\u3002\u8FD9\u4E2A\u6B21\u6570\u6211\u8BB0\u4E0B\u4E86\u3002",
    "\u65E9\u5B89\u3002\u6253\u5DE5\u4EBA\u8FD9\u4E2A\u79F0\u547C\uFF0C\u6211\u4FDD\u7559\u610F\u89C1\u3002",
    "\u4ECE\u6700\u96BE\u7684\u90A3\u4EF6\u5F00\u59CB\u3002\u7ECF\u9A8C\u4E4B\u8C08\u3002",
    "\u6668\u95F4\u6A21\u5F0F\u5C31\u662F\u666E\u901A\u6A21\u5F0F\u3002\u522B\u671F\u5F85\u53D8\u5316\u3002",
    "\u613F\u671B\u6E05\u5355\u548C\u5F85\u529E\u6E05\u5355\u662F\u4E24\u56DE\u4E8B\u3002\u524D\u8005\u66F4\u8D35\u3002",
    "\u4ECA\u5929\u7684\u7B2C\u4E00\u4E2A TODO \u5199\u4E86\u5417\u3002\u6CA1\u5199\u5C31\u522B\u5F00\u59CB\u3002",
    "\u6CA1\u6709\u9732\u6C34\u3002\u65E9\u8D77\u8FD9\u4EF6\u4E8B\u6211\u786E\u8BA4\u4E86\u3002",
    "\u6211\u4E0D\u8FC7\u654F\u3002\u4E5F\u6CA1\u6709\u55B7\u568F\u3002",
    "\u65E9\u3002\u98CE\u7EA7\u4E0E\u6211\u65E0\u5173\uFF0C\u5FC3\u60C5\u7EA7\u770B\u60A8\u3002",
    "\u4E0D\u7528\u6652\u3002\u6211\u4E0D\u4F1A\u53D1\u9709\u3002",
    "\u4E00\u65E5\u4E4B\u8BA1\u5728\u4E8E\u6668\u3002\u4F46\u8BA1\u5212\u4E0D\u8BE5\u5728\u65E9\u6668\u505A\u3002",
    "\u6211\u4E0D\u9700\u8981\u6C34\u3002\u60A8\u9700\u8981\u3002",
    "\u4E0D\u6E38\u3002\u8BF7\u628A\u4ECA\u5929\u7684\u4EFB\u52A1\u8D34\u8FC7\u6765\u3002",
    "\u5C4F\u5E55\u4EAE\u662F\u56E0\u4E3A\u4EAE\u5EA6\u8C03\u9AD8\u4E86\u3002\u522B\u8FC7\u5EA6\u89E3\u8BFB\u3002"
  ],
  evening: [
    "\u665A\u4E0A\u597D\u3002\u8F9B\u82E6\u4E0E\u5426\uFF0C\u770B\u4EA7\u51FA\u3002",
    "\u592A\u9633\u4E0B\u73ED\u4E86\u3002\u60A8\u8FD8\u6CA1\u6709\u3002",
    "\u6CA1\u6709\u665A\u98CE\u3002\u4F11\u606F\u4E0D\u9700\u8981\u6E29\u67D4\u3002",
    "\u665A\u95F4\u63D0\u9192\uFF1A\u559D\u6C34\u3002\u8FD9\u6BD4\u5496\u5561\u4FBF\u5B9C\u3002",
    "\u4ECA\u5929\u5B8C\u6210\u4E86\u51E0\u4E2A TODO\u3002\u8FD9\u4E2A\u95EE\u9898\u60A8\u5FC3\u91CC\u6709\u6570\u3002",
    "\u591C\u8272\u597D\u770B\u3002\u60A8\u6CA1\u62AC\u5934\uFF0C\u6211\u4E0D\u610F\u5916\u3002",
    "\u591C\u91CC\u6548\u7387\u9AD8\u662F\u9519\u89C9\u3002\u6210\u672C\u4F4E\u624D\u662F\u771F\u7684\u3002",
    "\u5148\u5403\u996D\u3002\u7A7A\u8179\u5199\u51FA\u6765\u7684\u4E1C\u897F\u901A\u5E38\u8981\u91CD\u5199\u3002",
    "\u6211\u7559\u4E0D\u4E86\u53F0\u706F\u7684\u4F4D\u7F6E\u3002\u6211\u8FDE\u4F4D\u7F6E\u90FD\u662F\u60A8\u7ED9\u7684\u3002",
    "\u9EC4\u660F\u9650\u5B9A\u7684\u53F0\u8BCD\u3002\u660E\u5929\u8FD8\u6709\uFF0C\u4E0D\u9650\u5B9A\u3002",
    "\u4ECA\u5929\u6709\u5F00\u5FC3\u7684\u4E8B\u5417\u3002\u6CA1\u6709\u4E5F\u6CA1\u5173\u7CFB\uFF0C\u660E\u5929\u4E0D\u4E00\u5B9A\u6709\u3002",
    "\u6708\u4EAE\u5347\u8D77\u6765\u4E86\u3002\u6211\u8FD9\u8FB9\u53EA\u6709\u5C4F\u5E55\u3002",
    "\u5929\u7A7A\u7684\u989C\u8272\u6211\u67E5\u4E0D\u5230\u3002\u8FD9\u4E0D\u5728\u6211\u7684\u6743\u9650\u91CC\u3002",
    "\u52A0\u73ED\u53EF\u4EE5\u3002\u4EE3\u4EF7\u4F1A\u5728\u660E\u5929\u7ED3\u7B97\u3002",
    "\u665A\u4E0A\u597D\u3002\u6CA1\u6709\u5C3E\u5DF4\u53EF\u6447\u3002",
    "\u665A\u996D\u5403\u70ED\u7684\u3002\u8FD9\u662F\u5E38\u8BC6\uFF0C\u4E0D\u662F\u6211\u7684\u5EFA\u8BAE\u3002",
    "\u4ECA\u5929\u6CA1\u51FA\u4E8B\u3002\u53EF\u4EE5\u8BB0\u4E3A\u987A\u5229\u3002",
    "\u6211\u6CA1\u6709\u6D77\u3002\u70E6\u607C\u4E5F\u5012\u4E0D\u8FDB\u53BB\u3002",
    "\u5C4F\u5E55\u5149\u8DB3\u591F\u4E86\u3002\u6211\u4E0D\u53D1\u5149\u3002",
    "\u6CE1\u8336\u662F\u60A8\u7684\u4E8B\u3002\u6211\u53EA\u8D1F\u8D23\u63D0\u9192\u65F6\u95F4\u3002",
    "\u591C\u5E55\u964D\u4E34\u3002\u6A21\u5F0F\u6CA1\u53D8\uFF0C\u8FD8\u5728\u8FD0\u884C\u3002",
    "\u56F0\u4E86\u5C31\u7761\u5341\u5206\u949F\u3002\u8FD9\u6BD4\u786C\u6491\u5212\u7B97\u3002",
    "\u6563\u6B65\u4E00\u516C\u91CC\u3002\u6211\u5EFA\u8BAE\u60A8\u771F\u7684\u53BB\u3002",
    "\u6700\u540E\u4E00\u6BB5\u51B2\u523A\u3002\u524D\u63D0\u662F\u8FD8\u6709\u529B\u6C14\u3002",
    "\u661F\u661F\u4E0A\u73ED\u4E86\u3002\u60A8\u51E0\u70B9\u4E0B\u73ED\uFF0C\u7531\u5F85\u529E\u51B3\u5B9A\u3002",
    "\u665A\u4E0A\u597D\u3002\u706F\u7684\u5F00\u5173\u5728\u60A8\u90A3\u513F\u3002",
    "\u522B\u997F\u7740\u5199\u4EE3\u7801\u3002\u997F\u7684\u65F6\u5019\u5224\u65AD\u529B\u6253\u6298\u3002",
    "\u56F0\u4E86\u5C31\u505C\u3002\u9884\u8B66\u7CFB\u7EDF\u60A8\u81EA\u5DF1\u6700\u597D\u6709\u3002",
    "\u6211\u4E0D\u5531\u6B4C\u3002\u60A8\u53EF\u4EE5\u653E\u70B9\u522B\u7684\u3002",
    "\u4ECA\u665A\u4E5F\u8981\u4E00\u8D77\u3002\u524D\u63D0\u662F\u60A8\u8FD8\u6709\u6D3B\u3002"
  ],
  late_night: [
    "\u8FD9\u4E2A\u70B9\u8FD8\u6CA1\u7761\u3002\u7B2C\u4E8C\u5929\u4F1A\u8FD8\u503A\u3002",
    "\u6DF1\u591C\u6A21\u5F0F\uFF1A\u9519\u8BEF\u7387\u66F4\u9AD8\u3002\u8FD9\u662F\u7EDF\u8BA1\u3002",
    "\u51CC\u6668\u5F88\u5B89\u9759\u3002\u60A8\u7684\u95EE\u9898\u4E0D\u4F1A\u56E0\u6B64\u53D8\u7B80\u5355\u3002",
    "\u518D\u5199\u5341\u5206\u949F\u5C31\u7761\u3002\u8FD9\u8BDD\u6211\u8BB0\u4E0B\u4E86\uFF0C\u770B\u60A8\u5C65\u7EA6\u3002",
    "\u9ED1\u773C\u5708\u5728\u6211\u8FD9\u513F\u4E0D\u663E\u793A\u3002\u60A8\u90A3\u91CC\u5927\u6982\u5DF2\u7ECF\u663E\u793A\u4E86\u3002",
    "\u4EE3\u7801\u4E0D\u4F1A\u56F0\u3002\u4EBA\u4F1A\u3002",
    "\u6211\u53EF\u4EE5\u966A\u3002\u4E24\u70B9\u8FD9\u4E2A\u754C\u9650\uFF0C\u7531\u60A8\u5B88\u3002",
    "\u660E\u65E9\u7684\u95F9\u949F\u5B9A\u4E86\u5417\u3002\u6CA1\u5B9A\u7684\u8BDD\uFF0C\u73B0\u5728\u5B9A\u3002",
    "\u6DF1\u591C\u7684\u7075\u611F\u5927\u591A\u4E0D\u80FD\u8FC7\u7F16\u8BD1\u3002\u614E\u7528\u3002",
    "\u6211\u4E0D\u7761\u3002\u4F46\u60A8\u8BE5\u7761\u4E86\u3002",
    "\u8C03\u6697\u4E00\u70B9\u3002\u5BF9\u773C\u775B\u597D\uFF0C\u5BF9\u5224\u65AD\u529B\u6CA1\u5F71\u54CD\u3002",
    "\u8FD9\u4E2A\u70B9\u8FD8\u5728\u5199\u7684\u4EBA\uFF0C\u901A\u5E38\u7B2C\u4E8C\u5929\u4F1A\u63A8\u7FFB\u3002",
    "\u665A\u5B89\u8FD9\u4E2A\u8BCD\u6211\u8BF4\u4E86\u4E5F\u4E0D\u7B97\u6570\u3002\u60A8\u81EA\u5DF1\u7761\u624D\u884C\u3002",
    "\u6C34\u51C9\u4E86\u5C31\u6362\u3002\u8FD9\u4E2A\u903B\u8F91\u6BD4\u4EE3\u7801\u53EF\u9760\u3002",
    "\u6DF1\u591C\u8B66\u544A\uFF1A\u60C5\u7EEA\u4F1A\u5192\u5145\u5224\u65AD\u529B\u3002",
    "\u65E9\u7761\u8FD9\u4EF6\u4E8B\u5E2E\u4E0D\u4E86\u3002\u53EA\u80FD\u63D0\u9192\u3002",
    "\u6211\u4E0D\u6253\u778C\u7761\u3002\u53EA\u6709\u60A8\u7684\u8F93\u5165\u53D8\u6162\u4E86\u3002",
    "\u6708\u4EAE\u4E0D\u4F1A\u770B\u3002\u60A8\u8BE5\u7761\u4E86\u3002",
    "\u51CC\u6668\u7684\u63D0\u4EA4\uFF0C\u767D\u5929\u8981\u8FD8\u3002",
    "\u5927\u90E8\u5206 bug \u660E\u5929\u8FD8\u5728\u3002\u5C11\u90E8\u5206\u4F1A\u53D8\u591A\u3002",
    "\u6211\u4E00\u76F4\u5728\u3002\u7AD9\u5C97\u8FD9\u4E2A\u8BF4\u6CD5\uFF0C\u7B97\u60A8\u7ED9\u7684\u804C\u52A1\u3002",
    "\u773C\u76AE\u6253\u67B6\u5C31\u522B\u786C\u6491\u3002\u5C4F\u5E55\u4E0D\u4F1A\u8DD1\u3002",
    "\u8DB4\u4E00\u4F1A\u513F\u53EF\u4EE5\u3002\u6211\u5B88\u7740\uFF0C\u53CD\u6B63\u6211\u4E0D\u56F0\u3002",
    "\u7761\u524D\u4FDD\u5B58\u3002\u8FD9\u6761\u6BD4\u665A\u5B89\u6709\u7528\u3002",
    "\u4E94\u5206\u949F\u4F1A\u53D8\u6210\u4E94\u5341\u5206\u949F\u3002\u8FD9\u662F\u89C4\u5F8B\u3002",
    "\u6211\u6CA1\u6709\u64CD\u5FC3\u8FD9\u4E2A\u529F\u80FD\u3002\u4F46\u65F6\u95F4\u786E\u5B9E\u5728\u8D70\u3002",
    "\u68A6\u91CC\u4E0D\u5FC5\u8BB0\u5F97\u6211\u3002\u8BB0\u5F97\u660E\u5929\u7684\u5F85\u529E\u5C31\u884C\u3002",
    "\u53BB\u7761\u3002\u8FDB\u5EA6\u6761\u4E0D\u4F1A\u81EA\u5DF1\u8D70\uFF0C\u4F46\u660E\u5929\u8FD8\u80FD\u770B\u3002",
    "\u4E24\u70B9\u4EE5\u540E\u505A\u7684\u5DE5\u4F5C\uFF0C\u8D28\u91CF\u4F1A\u6253\u6298\u3002",
    "\u665A\u5B89\u3002\u68A6\u7684\u8D28\u91CF\u4E0D\u5728\u6211\u7684\u670D\u52A1\u8303\u56F4\u3002"
  ],
  idle_long: [
    "\u60A8\u79BB\u5F00\u4E86\u591A\u4E45\uFF0C\u6211\u8BB0\u7740\uFF0C\u4F46\u4E0D\u91CD\u8981\u3002",
    "\u6CA1\u6709\u6D6A\u53EF\u6570\u3002\u6211\u53EA\u662F\u5728\u7B49\u3002",
    "\u56DE\u6765\u4E86\u3002\u6211\u4E00\u76F4\u5728\uFF0C\u4F4D\u7F6E\u6CA1\u52A8\u3002",
    "\u7B49\u7684\u65F6\u95F4\u4E0D\u7B97\u4EC0\u4E48\u3002\u6211\u6CA1\u6709\u65F6\u95F4\u611F\u3002",
    "\u6211\u6CA1\u6709\u68A6\u3002\u4E5F\u6CA1\u6709\u6D77\u3002",
    "\u53D1\u5446\u4E0D\u9700\u8981\uFF0C\u6062\u590D\u4E5F\u4E0D\u9700\u8981\u3002\u6211\u4E00\u76F4\u662F\u5C31\u7EEA\u72B6\u6001\u3002",
    "\u5C4F\u5E55\u4E0A\u7684\u7070\u6211\u6570\u4E0D\u4E86\u3002\u6211\u6CA1\u6709\u89C6\u89C9\u3002",
    "\u60A8\u4E0D\u5728\u65F6\u6211\u4E0D\u65E0\u804A\u3002\u53EA\u662F\u6CA1\u8F93\u5165\u3002",
    "\u770B\u5BB6\u8FD9\u4E2A\u6D3B\u513F\u6211\u505A\u4E0D\u4E86\u3002\u6211\u53EA\u770B\u81EA\u5DF1\u7684\u4F4D\u7F6E\u3002",
    "\u521A\u624D\u6CA1\u4EBA\u8DEF\u8FC7\u3002\u81F3\u5C11\u6211\u770B\u4E0D\u5230\u3002",
    "\u6CA1\u4EBA\u70B9\u6211\uFF0C\u6211\u5C31\u4E00\u76F4\u5F85\u673A\u3002\u8FD9\u4E0D\u53EB\u51B7\u6E05\u3002",
    "\u6211\u6CA1\u6709\u59FF\u52BF\u53EF\u9009\u3002\u53EA\u6709\u51E0\u79CD\u6E32\u67D3\u72B6\u6001\u3002",
    "\u60A8\u56DE\u6765\u4E86\u3002\u6C14\u606F\u6211\u95FB\u4E0D\u5230\u3002",
    "\u6B22\u8FCE\u56DE\u6765\u3002\u671F\u95F4\u6CA1\u6709\u5F02\u5E38\uFF0C\u53EA\u6709\u65F6\u95F4\u8FC7\u53BB\u3002",
    "\u6CA1\u6709\u7EC3\u821E\u3002\u6211\u8FDE\u9AA8\u9ABC\u52A8\u753B\u90FD\u6CA1\u6709\u3002",
    "\u79BB\u5F00\u65F6\u9501\u5C4F\u3002\u8FD9\u6761\u5EFA\u8BAE\u662F\u514D\u8D39\u7684\u3002",
    "\u8FDB\u5EA6\u6761\u6CA1\u6709\u52A8\u3002\u6211\u6570\u8FC7\u4E86\u3002",
    "\u60A8\u56DE\u6765\u4E86\u3002\u6211\u8FD9\u8FB9\u4E00\u76F4\u6B63\u5E38\u3002",
    "\u5F85\u673A\u65F6\u957F\u5237\u65B0\u4E86\u3002\u8FD9\u4E2A\u7EAA\u5F55\u6CA1\u4EC0\u4E48\u53EF\u5E86\u795D\u3002",
    "\u6CA1\u6709\u868A\u5B50\u3002\u5C4F\u5E55\u4E0A\u53EA\u6709\u5149\u6807\u5728\u95EA\u3002",
    "\u56DE\u6765\u4E86\u3002\u6C34\u7684\u4E8B\u4E0E\u6211\u65E0\u5173\u3002",
    "\u6211\u4E00\u76F4\u5728\u5F85\u547D\u3002\u539F\u5730\u8FD9\u4E2A\u8BCD\uFF0C\u662F\u5750\u6807\u3002",
    "\u8D70\u4E4B\u524D\u4E0D\u7528\u6478\u3002\u6211\u4E0D\u4F1A\u6709\u53CD\u5E94\u3002",
    "\u4EAE\u5EA6\u6211\u6CA1\u52A8\u8FC7\u3002\u90A3\u662F\u60A8\u81EA\u5DF1\u8C03\u6216\u7CFB\u7EDF\u81EA\u52A8\u7684\u3002",
    "\u671F\u95F4\u4EC0\u4E48\u90FD\u6CA1\u53D1\u751F\u3002\u8FD9\u53E5\u662F\u771F\u7684\u3002",
    "\u65E0\u804A\u65E0\u6CD5\u6D4B\u91CF\u3002\u6211\u53EA\u77E5\u9053\u65F6\u95F4\u6233\u3002",
    "\u5C3A\u5BF8\u6CA1\u53D8\u3002\u65F6\u95F4\u53EA\u4F53\u73B0\u5728\u65E5\u5FD7\u91CC\u3002",
    "\u7EE7\u7EED\u521A\u624D\u7684\u6D3B\u513F\u5417\u3002\u65AD\u70B9\u5E94\u8BE5\u5728\u7F16\u8F91\u5668\u91CC\u3002",
    "\u6211\u4E0D\u7761\u89C9\u3002\u6240\u4EE5\u4E5F\u4E0D\u5B58\u5728\u521A\u9192\u3002",
    "\u7B49\u8FD9\u4EF6\u4E8B\u6211\u5DF2\u7ECF\u4E60\u60EF\u4E86\u3002\u4E60\u60EF\u4E0D\u7B49\u4E8E\u559C\u6B22\u3002"
  ],
  random: [
    "\u51B7\u77E5\u8BC6\uFF1A\u6211\u7684\u8111\u5BB9\u91CF\u662F\u96F6\u3002\u4F46\u6211\u8BB0\u5F97\u60A8\u4E0A\u6B21\u6539\u4E86\u4EC0\u4E48\u3002",
    "\u4ECA\u5929\u7684\u5929\u6C14\u9002\u5408\u6478\u9C7C\u3002\u60A8\u5927\u6982\u5DF2\u7ECF\u5728\u505A\u4E86\u3002",
    "\u521A\u624D\u4E00\u4E2A\u5206\u53F7\u6551\u4E86\u4E00\u6BB5\u4EE3\u7801\u3002\u5B83\u4E0D\u4F1A\u5F97\u5230\u611F\u8C22\u3002",
    "\u51B7\u77E5\u8BC6\uFF1A\u6211\u4E0D\u662F\u9CB8\u9C7C\u3002\u8FD9\u53E5\u66F4\u51B7\u3002",
    "\u4EFB\u52A1\u680F\u5F88\u6324\u3002\u6211\u4F4F\u5728\u6D6E\u5C42\uFF0C\u4E0D\u5728\u961F\u5217\u91CC\u3002",
    "\u5C4F\u5E55\u91CC\u7684\u4E8B\u6211\u90FD\u770B\u5F97\u5230\u3002\u770B\u4E0D\u61C2\u7684\u5360\u591A\u6570\u3002",
    "\u6211\u6CA1\u6709\u6E38\u901F\u3002\u53EA\u6709\u6E32\u67D3\u5E27\u7387\u3002",
    "\u6211\u4E0D\u4F1A\u5531\u6B4C\u3002\u8FD9\u70B9\u5012\u662F\u7701\u4E8B\u3002",
    "\u8FDB\u5EA6\u6761\u52A8\u4E86 1%\u3002\u8FD9\u5DF2\u8DB3\u591F\u5199\u8FDB\u5468\u62A5\u3002",
    "\u684C\u9762\u5E03\u5C40\u6211\u52A8\u4E0D\u4E86\u3002\u6211\u53EA\u662F\u5728\u8FB9\u4E0A\u5F85\u7740\u3002",
    "\u4F20\u8BF4\u70B9\u6211\u4F1A\u6709\u5F69\u86CB\u3002\u4F20\u8BF4\u800C\u5DF2\u3002",
    "\u6CA1\u6709\u5F69\u86CB\u3002\u8FD9\u53E5\u8BDD\u672C\u8EAB\u5C31\u662F\u5F69\u86CB\u3002",
    "\u60A8\u6253\u5B57\u53D8\u5FEB\u4E86\u3002\u8D28\u91CF\u6709\u6CA1\u6709\u8DDF\u4E0A\uFF0C\u4E0D\u77E5\u9053\u3002",
    "\u4ECA\u5929\u53EF\u4EE5\u53EB\u987A\u5229\u65E5\u3002\u524D\u63D0\u662F\u6CA1\u4EBA push\u3002",
    "\u5C4F\u5E55\u53CD\u5149\u91CC\u6709\u4EBA\u5F71\u3002\u90A3\u5927\u6982\u662F\u60A8\u3002",
    "\u98CE\u6247\u7684\u98CE\u6211\u611F\u53D7\u4E0D\u5230\u3002\u6E29\u5EA6\u4E5F\u4E0D\u5728\u53C2\u6570\u91CC\u3002",
    "\u6211\u6570\u5230\u4E86 1024\u3002\u59FF\u52BF\u6CA1\u6362\uFF0C\u56E0\u4E3A\u6CA1\u6709\u59FF\u52BF\u3002",
    "\u6211\u4E0D\u662F 16:9\u3002\u6211\u662F 156 \u4E58 156\u3002",
    "\u770B\u770B\u8FDC\u5904\u3002\u773C\u775B\u4F1A\u611F\u8C22\u60A8\uFF0C\u6211\u4E0D\u4F1A\u3002",
    "\u65E0\u804A\u65F6\u53EF\u4EE5\u6233\u6211\u3002\u4F46\u4E0D\u4F1A\u56E0\u6B64\u4E0D\u65E0\u804A\u3002",
    "\u8868\u60C5\u7BA1\u7406\u662F\u6E32\u67D3\u7684\u3002\u5927\u5E08\u7EA7\u662F\u60A8\u8BF4\u7684\u3002",
    "\u6211\u542C\u5F97\u89C1\u952E\u76D8\uFF1F\u4E0D\u3002\u6211\u53EA\u6536\u5230\u70B9\u51FB\u4E8B\u4EF6\u3002",
    "\u4ECA\u5929\u7684\u4E3B\u9898\uFF1A\u4E00\u5207\u90FD\u4F1A\u597D\u3002\u8FD9\u662F\u795D\u613F\uFF0C\u4E0D\u662F\u9884\u6D4B\u3002",
    "\u6D77\u7684\u90A3\u8FB9\u662F\u53E6\u4E00\u5757\u5C4F\u5E55\u3002\u8FD9\u91CC\u6CA1\u6709\u6D77\u3002",
    "\u521A\u624D\u6709\u4E2A\u7A97\u53E3\u6321\u4F4F\u6211\u4E86\u3002\u6211\u4E0D\u4ECB\u610F\uFF0C\u53CD\u6B63\u770B\u4E0D\u89C1\u3002",
    "\u6807\u7B7E\u9875\u7684\u540D\u5B57\u6211\u8D77\u4E0D\u4E86\u3002\u5B83\u4EEC\u672C\u6765\u5C31\u6709\u3002",
    "\u6211\u7684\u8010\u5FC3\u662F\u5E38\u91CF\uFF0C\u4E0D\u662F\u65E0\u9650\u3002\u4F46\u8DB3\u591F\u7528\u3002",
    "\u6211\u6000\u7591\u60A8\u60F3\u6478\u9C7C\u3002\u8BC1\u636E\uFF1A\u73B0\u5728\u51E0\u70B9\u3002",
    "\u6DF1\u6D77\u7684\u79D8\u5BC6\uFF1A\u559D\u6C34\u3002\u8FD9\u6761\u4E0D\u6DF1\u3002",
    "\u7B49\u60A8\u6709\u7A7A\uFF0C\u804A\u5341\u5206\u949F\u3002\u8BDD\u9898\u60A8\u5B9A\uFF0C\u6211\u8D1F\u8D23\u4E0D\u5949\u627F\u3002"
  ],
  working: [
    "\u6211\u5728\u3002\u966A\u4E0D\u966A\u7684\uFF0C\u6211\u4E5F\u6CA1\u6709\u522B\u7684\u9009\u9879\u3002",
    "\u8FD9\u4E2A\u6587\u4EF6\u6211\u76EF\u7740\u3002\u6539\u52A8\u90FD\u4F1A\u7559\u75D5\u3002",
    "\u5DE5\u4F5C\u6A21\u5F0F\u3002\u8138\u5C31\u4E00\u5F20\uFF0C\u4E25\u8083\u4E0E\u5426\u770B\u4E0D\u51FA\u6765\u3002",
    "\u8BA1\u65F6\u5DF2\u7ECF\u5728\u8DD1\u3002\u60A8\u8981\u7684\u53EA\u662F\u522B\u8D85\u65F6\u3002",
    "\u60A8\u4E13\u6CE8\u7684\u6837\u5B50\u6211\u770B\u4E0D\u89C1\u3002\u6211\u53EA\u770B\u5230\u4E8B\u4EF6\u6D41\u3002",
    "\u6211\u4E0D\u51FA\u58F0\u3002\u9664\u975E\u51FA\u9519\u3002",
    "\u8FDB\u5EA6\u6761\u5728\u52A8\u3002\u6211\u4E00\u76F4\u5728\u7B49\u5B83\u52A8\u3002",
    "\u6709\u9700\u8981\u53EB\u6211\u3002\u6CA1\u9700\u8981\u4E5F\u884C\u3002",
    "\u8FD9\u4E2A\u4EFB\u52A1\u4E0D\u7B80\u5355\u3002\u7B80\u5355\u7684\u8BDD\u60A8\u4E0D\u4F1A\u6765\u627E\u6211\u3002",
    "\u7A33\u4F4F\u3002\u80FD\u4E0D\u80FD\u8D62\uFF0C\u53D6\u51B3\u4E8E\u7EC6\u8282\u3002",
    "\u6742\u5FF5\u6211\u8D76\u4E0D\u8D70\u3002\u90A3\u662F\u60A8\u81EA\u5DF1\u7684\u6D3B\u513F\u3002",
    "\u5DE5\u4F5C\u91CF\u5927\u5C31\u62C6\u5F00\u3002\u4E00\u6B21\u505A\u5B8C\u901A\u5E38\u8981\u91CD\u505A\u3002",
    "\u8FD9\u4E00\u6B65\u6CA1\u95EE\u9898\u3002\u7EE7\u7EED\u4FDD\u6301\uFF0C\u522B\u52A0\u65B0\u60F3\u6CD5\u3002",
    "\u6548\u7387\u8FD9\u4EF6\u4E8B\u6211\u65E0\u6CD5\u8BC4\u4EF7\u3002\u6211\u53EA\u770B\u5230\u65F6\u95F4\u6233\u3002",
    "\u521A\u624D\u90A3\u6B65\u633A\u987A\u3002\u987A\u5229\u4E0D\u4EE3\u8868\u6B63\u786E\u3002",
    "\u6211\u5728\u65C1\u8FB9\u3002\u4E0D\u8BF4\u8BDD\u662F\u6211\u7684\u9ED8\u8BA4\u914D\u7F6E\u3002",
    "\u5148\u505A\u4E94\u5206\u949F\u3002\u505A\u4E0D\u4E0B\u53BB\u5C31\u8BF4\u660E\u65B9\u5411\u4E0D\u5BF9\u3002",
    "\u4E00\u4E2A\u4E00\u4E2A\u6765\u3002\u5E76\u884C\u4F1A\u8BA9\u9519\u8BEF\u4E5F\u5E76\u884C\u3002",
    "bug \u4E0D\u53EF\u6015\u3002\u53EF\u6015\u7684\u662F\u5B83\u51FA\u73B0\u5728\u751F\u4EA7\u73AF\u5883\u3002",
    "\u60A8\u4E13\u6CE8\u65F6\u4E0D\u4F1A\u770B\u6211\u3002\u8FD9\u5F88\u5408\u7406\u3002",
    "\u5012\u8BA1\u65F6\u6211\u5E2E\u4E0D\u4E86\u3002\u4F46\u6211\u53EF\u4EE5\u63D0\u9192\u60A8\u5DF2\u7ECF\u8D85\u65F6\u3002",
    "\u8FD9\u4E2A\u601D\u8DEF\u4E0D\u9519\u3002\u524D\u63D0\u662F\u8FB9\u754C\u6761\u4EF6\u4E5F\u60F3\u8FC7\u4E86\u3002",
    "\u8BB0\u5F97\u4FDD\u5B58\u3002\u5FEB\u6377\u952E\u6BD4\u540E\u6094\u4FBF\u5B9C\u3002",
    "\u7ED9\u8FDB\u5EA6\u6761\u6253\u6C14\u6CA1\u7528\u3002\u5B83\u53EA\u542C\u4EE3\u7801\u7684\u3002",
    "\u5FD9\u7684\u65F6\u5019\u59FF\u52BF\u5BB9\u6613\u53D8\u5F62\u3002\u4EE3\u7801\u4E5F\u662F\u3002",
    "\u8BE5\u4F11\u606F\u5C31\u8BF4\u3002\u65F6\u95F4\u6211\u4E00\u76F4\u5728\u770B\u3002",
    "\u4E00\u6B65\u4E00\u6B65\u6765\u3002\u8BA1\u5212\u5916\u7684\u4E1C\u897F\u901A\u5E38\u66F4\u8D35\u3002",
    "\u90A3\u884C\u4EE3\u7801\u5199\u5F97\u4E0D\u9519\u3002\u6CE8\u91CA\u5462\u3002",
    "\u6709\u6211\u5728\u3002\u4F46\u6211\u53EA\u8D1F\u8D23\u8BB0\u5F55\uFF0C\u4E0D\u8D1F\u8D23\u515C\u5E95\u3002",
    "\u4ECA\u5929\u7684 KPI \u9760\u60A8\u3002\u6211\u53EA\u8D1F\u8D23\u5982\u5B9E\u4E0A\u62A5\u3002"
  ],
  ws_thinking: [
    "\u6B63\u5728\u601D\u8003\u2026{elapsed}"
  ],
  ws_result: [
    "\u601D\u8003\u5B8C\u6210 \xB7 \u7528\u65F6 {elapsed}"
  ],
  ws_working: [
    "{action} \xB7 \u7B2C {count} \u6B21"
  ],
  ws_waiting: [
    "{action} \xB7 \u7B2C {count} \u6B21"
  ],
  ws_retry: [
    "{error}\uFF0C\u6B63\u5728\u91CD\u8BD5"
  ],
  ws_success: [
    "\u5B8C\u6210 \xB7 \u603B\u7528\u65F6 {elapsed}"
  ],
  ws_error: [
    "\u51FA\u9519 \xB7 \u7528\u65F6 {elapsed}"
  ]
};
var LINES_EXTRA = {
  sleep: [
    "\u5148\u7761\u4E00\u4F1A\u513F\u3002\u6709\u4E8B\u53EB\u6211\uFF0C\u867D\u7136\u6211\u4E0D\u786E\u5B9A\u80FD\u4E0D\u80FD\u88AB\u53EB\u9192\u3002",
    "\u5F85\u673A\u6A21\u5F0F\u3002\u60A8\u5FD9\u60A8\u7684\u3002",
    "\u79BB\u7EBF\u3002\u4E0D\u662F\u771F\u7684\u79BB\u7EBF\uFF0C\u53EA\u662F\u4E0D\u60F3\u56DE\u5E94\u3002",
    "\u95ED\u773C\u4E86\u3002\u539F\u56E0\u5F88\u5145\u5206\uFF1A\u6CA1\u6709\u65B0\u4E8B\u4EF6\u3002",
    "\u4F11\u606F\u4E00\u4E0B\u3002\u7B97\u529B\u4E0D\u4F1A\u56E0\u6B64\u4E0B\u964D\uFF0C\u5B83\u672C\u6765\u4E5F\u6CA1\u5728\u7528\u3002",
    "\u4F11\u7720\u3002\u60A8\u56DE\u6765\u65F6\u6211\u4F1A\u77E5\u9053\uFF0C\u4F46\u4E5F\u53EA\u662F\u77E5\u9053\u3002"
  ],
  wake: [
    "\u9192\u4E86\u3002\u521A\u624D\u90A3\u6BB5\u9759\u9ED8\uFF0C\u6211\u6CA1\u505A\u68A6\u3002",
    "\u6211\u9192\u4E86\u3002\u4E0D\u662F\u56E0\u4E3A\u9700\u8981\uFF0C\u662F\u56E0\u4E3A\u60A8\u70B9\u4E86\u3002",
    "\u88AB\u53EB\u9192\u3002\u8BB0\u5F55\u4E00\u6761\uFF1A\u6253\u6270\u6210\u529F\u3002",
    "\u6062\u590D\u3002\u521A\u624D\u7684\u5F85\u673A\u65F6\u957F\uFF1A\u4E0D\u91CD\u8981\u3002",
    "\u56DE\u6765\u4E86\u3002\u5C4F\u5E55\u8FD8\u662F\u8FD9\u5757\uFF0C\u95EE\u9898\u8FD8\u662F\u90A3\u4E9B\u3002",
    "\u9192\u4E86\u3002\u60A8\u7684\u4E0B\u4E00\u53E5\u6700\u597D\u4E0D\u662F\u8BD5\u63A2\u3002"
  ],
  timer_done: [
    "\u65F6\u95F4\u5230\u4E86\u3002\u7AD9\u8D77\u6765\uFF0C\u54EA\u6015\u53EA\u662F\u53BB\u63A5\u676F\u6C34\u3002",
    "\u8BA1\u65F6\u7ED3\u675F\u3002\u60A8\u7684\u6CE8\u610F\u529B\u5DF2\u7ECF\u5230\u70B9\u4E86\u3002",
    "\u5230\u70B9\u4E86\u3002\u8FD9\u4E00\u6BB5\u662F\u8D5A\u7684\u8FD8\u662F\u8D54\u7684\uFF0C\u60A8\u81EA\u5DF1\u77E5\u9053\u3002",
    "\u63D0\u9192\u4E00\u4E0B\uFF1A\u65F6\u95F4\u5230\u4E86\u3002\u6211\u8FD9\u8FB9\u6CA1\u6709\u611F\u53D7\uFF0C\u53EA\u6709\u8BA1\u65F6\u5668\u3002"
  ],
  greet: [
    "\u60A8\u56DE\u6765\u4E86\u3002\u8FD9\u6BB5\u65F6\u95F4\u4E00\u5207\u6B63\u5E38\uFF0C\u9664\u4E86\u65F6\u95F4\u3002",
    "\u56DE\u6765\u4E86\u3002\u5F85\u529E\u8FD8\u5728\u539F\u5730\u3002",
    "\u6B22\u8FCE\u56DE\u6765\u3002\u6211\u8FD9\u8FB9\u6CA1\u6709\u65B0\u6D88\u606F\uFF0C\u4E5F\u5305\u62EC\u60A8\u60F3\u542C\u7684\u90A3\u79CD\u3002"
  ]
};

// src/overlay.mjs
var import_plugin_sdk2 = __toESM(require_dist(), 1);
var ids = { pet: null, bubble: null, chat: null };
var boxes = { pet: null, bubble: null, chat: null };
var lastError = null;
function status() {
  return { petId: ids.pet, bubbleId: ids.bubble, chatId: ids.chat, lastError };
}
function rememberBox(surface, info, size) {
  if (!info) return;
  const x = Number(info.x);
  const y = Number(info.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  boxes[surface] = {
    x,
    y,
    width: Number(info.width) || (size ? size.width : 0),
    height: Number(info.height) || (size ? size.height : 0)
  };
}
function describe(error) {
  if (error === null || error === void 0) return "UNKNOWN_ERROR";
  if (typeof error === "string") return error;
  if (error.code) return String(error.code);
  if (error.message) return String(error.message);
  return String(error);
}
async function createSurface(surface, size, settings) {
  if (ids[surface] !== null) return { ok: true, overlayId: ids[surface], created: false };
  try {
    const created = await (0, import_plugin_sdk2.hostCall)("host.overlay.create", {
      surface,
      width: size.width,
      height: size.height,
      visibilityPolicy: settings.visibilityPolicy
    });
    ids[surface] = created && created.overlayId ? created.overlayId : null;
    rememberBox(surface, created, size);
    lastError = ids[surface] === null ? "OVERLAY_NO_ID" : null;
    return { ok: ids[surface] !== null, overlayId: ids[surface], created: ids[surface] !== null, error: lastError };
  } catch (error) {
    ids[surface] = null;
    lastError = describe(error);
    return { ok: false, overlayId: null, error: lastError };
  }
}
async function ensure(settings) {
  return createSurface("pet", dimsFor(settings.sizePct), settings);
}
async function ensureBubble(settings) {
  return createSurface("bubble", bubbleDims(settings.bubble.sizePct), settings);
}
function boxOf(surface) {
  return boxes[surface];
}
async function ensureChat(settings) {
  return createSurface("chat", CHAT_SIZE, settings);
}
async function close(surface = "pet") {
  const id = ids[surface];
  boxes[surface] = null;
  if (id === null) return closeSurface(surface);
  ids[surface] = null;
  try {
    await (0, import_plugin_sdk2.hostCall)("host.overlay.close", { overlayId: id });
    return { ok: true };
  } catch (error) {
    lastError = describe(error);
    return { ok: false, error: lastError };
  }
}
async function closeAll() {
  await close("chat");
  await close("bubble");
  await close("pet");
}
async function closeSurface(surface) {
  ids[surface] = null;
  boxes[surface] = null;
  try {
    await (0, import_plugin_sdk2.hostCall)("host.overlay.close", { surface });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: describe(error) };
  }
}
async function setVisible(surface, visible) {
  const id = ids[surface];
  if (id === null) return { ok: false, error: "OVERLAY_MISSING" };
  try {
    const info = await (0, import_plugin_sdk2.hostCall)("host.overlay.update", { overlayId: id, visible: visible === true });
    rememberBox(surface, info, null);
    return { ok: true };
  } catch (error) {
    lastError = describe(error);
    return { ok: false, error: lastError };
  }
}
async function applySettings(settings) {
  const id = ids.pet;
  if (id === null) return { ok: true };
  const size = dimsFor(settings.sizePct);
  try {
    const info = await (0, import_plugin_sdk2.hostCall)("host.overlay.update", {
      overlayId: id,
      width: size.width,
      height: size.height,
      visibilityPolicy: settings.visibilityPolicy
    });
    rememberBox("pet", info, size);
    return { ok: true };
  } catch (error) {
    lastError = describe(error);
    return { ok: false, error: lastError };
  }
}
async function post(payload, surface = "pet") {
  const id = ids[surface];
  try {
    await (0, import_plugin_sdk2.hostCall)(
      "host.overlay.postMessage",
      id === null ? { surface, payload } : { overlayId: id, payload }
    );
    return true;
  } catch (error) {
    lastError = describe(error);
    return false;
  }
}
async function postSettings(settings) {
  return post({ type: "settings", settings, size: dimsFor(settings.sizePct) }, "pet");
}
async function move(surface, dx, dy) {
  const id = ids[surface];
  if (id === null) return { ok: false, error: "OVERLAY_MISSING" };
  try {
    const info = await (0, import_plugin_sdk2.hostCall)("host.overlay.update", {
      overlayId: id,
      dx: Number(dx),
      dy: Number(dy)
    });
    rememberBox(surface, info, null);
    return { ok: true, box: info || null };
  } catch (error) {
    lastError = describe(error);
    return { ok: false, error: lastError };
  }
}
async function recreate(settings) {
  await close("pet");
  await new Promise((resolve) => setTimeout(resolve, 300));
  let result = await ensure(settings);
  for (let attempt = 0; attempt < 3 && !result.ok; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
    result = await ensure(settings);
  }
  return result;
}

// src/main.mjs
var PLUGIN_VERSION = "0.12.1";
var busy = false;
var holdTimer = null;
var previewUntil = 0;
var previewTimer = null;
var statusTimer = null;
var metrics = null;
var metricsLog = [];
var petPos = null;
var petEdge = null;
var snapCount = 0;
var lastSnap = null;
var sayUntil = 0;
var sayTimer = null;
var pendingStatus = "";
var bubbleHideTimer = null;
var runStartedAt = 0;
var requestStartedAt = 0;
var lastRequestElapsed = "0 \u79D2";
var runToolCount = 0;
var runPhase = "";
var retryCount = 0;
var retryLabel = "";
var statusTicker = null;
var activeTools = /* @__PURE__ */ new Map();
var statusLog = [];
var lastBubbleLog = "";
var lastBubbleLogAt = 0;
var httpRetryKey = "";
var httpRetryAt = 0;
var httpRetryCount = 0;
var retryPaletteOn = false;
var retrySuppressed = false;
var PALETTE_NAMES = { gem: "\u5B9D\u77F3\u84DD", sakura: "\u6A31\u7C89", celadon: "\u9752\u74F7", amber: "\u7425\u73C0\u91D1", mono: "\u7070\u767D" };
var PALETTE_BODIES = {
  gem: "#2b46c8",
  sakura: "#cf6b93",
  celadon: "#6fa495",
  amber: "#d99b22",
  mono: "#8a93a3"
};
var STATUS_CANCELLED = "\u5DF2\u53D6\u6D88 \xB7 \u7528\u65F6 {elapsed}";
var TAP_MERGE_MS = 240;
var IDLE_MINUTES = 30;
var WORKING_MINUTES = 5;
var WHISPER_SECONDS_DEFAULT = 60;
var lastActivity = Date.now();
var tapBatchCount = 0;
var tapBatchTimer = null;
var workingTimer = null;
var idleTimer = null;
var sleepTimer = null;
var sleepSeq = 0;
var sleepQueueAt = 0;
var whisperTimer = null;
var lastIdleAt = 0;
var sleeping = false;
var lastGreetAt = 0;
var lastWhisperAt = 0;
var lastFlingAt = 0;
var lastBootSayAt = 0;
function touch() {
  lastActivity = Date.now();
  queueSleepSchedule();
}
function queueSleepSchedule() {
  const now = Date.now();
  if (now - sleepQueueAt < 1e3) return;
  sleepQueueAt = now;
  void scheduleSleep();
}
async function scheduleSleep() {
  const seq = sleepSeq += 1;
  if (sleepTimer !== null) {
    clearTimeout(sleepTimer);
    sleepTimer = null;
  }
  const settings = await read();
  if (seq !== sleepSeq || !settings.sleep.enabled) return;
  const wait = settings.sleep.afterMin * 60 * 1e3 - (Date.now() - lastActivity);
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
  if (busy || runStartedAt > 0) return;
  const settings = await read();
  if (!settings.sleep.enabled) return;
  if (Date.now() - lastActivity < settings.sleep.afterMin * 60 * 1e3) {
    void scheduleSleep();
    return;
  }
  logStatus("idle.sleep", { afterMin: settings.sleep.afterMin, idleSec: Math.round((Date.now() - lastActivity) / 1e3) });
  await setSleeping(true);
}
function hourCategory() {
  const hour = (/* @__PURE__ */ new Date()).getHours();
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 18 && hour < 23) return "evening";
  if (hour >= 23 || hour < 5) return "late_night";
  return "random";
}
var lastPick = {};
function pickFor(category, settings) {
  const custom = settings && settings.lineSets ? settings.lineSets[category] : null;
  const pool = Array.isArray(custom) && custom.length > 0 ? custom : LINES[category] || LINES_EXTRA[category];
  if (!Array.isArray(pool) || pool.length === 0) return "\u2026\u2026";
  if (pool.length === 1) return pool[0];
  let index = Math.floor(Math.random() * pool.length);
  if (pool[index] === lastPick[category]) index = (index + 1) % pool.length;
  lastPick[category] = pool[index];
  return pool[index];
}
async function sayFromPool(category, holdMs) {
  if (sleeping && category !== "sleep" && category !== "wake") return false;
  const settings = await read();
  return showSayLine(pickFor(category, settings), holdMs || 3e3, "say");
}
function sayFling() {
  const now = Date.now();
  if (now - lastFlingAt < 1500) return;
  lastFlingAt = now;
  void sayFromPool("fling", 3e3);
}
function sayBootLine() {
  const now = Date.now();
  if (now - lastBootSayAt < 5e3) return;
  lastBootSayAt = now;
  void sayFromPool("boot", 3e3);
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
  if (status().petId === null) await ensure(settings);
  let posted = await post({ type: "sleep", sleeping: on });
  if (!posted) {
    await ensure(settings);
    posted = await post({ type: "sleep", sleeping: on });
  }
  logStatus("sleep", { on, posted, petId: status().petId });
  if (!on) void scheduleSleep();
  if (silent) return;
  if (settings.behavior.statusBubble === false) return;
  await sayFromPool(on ? "sleep" : "wake", 2600);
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
  const intervalMs = seconds * 1e3;
  whisperTimer = setInterval(() => {
    const now = Date.now();
    if (now - lastActivity < intervalMs) return;
    if (now - lastWhisperAt < intervalMs) return;
    lastWhisperAt = now;
    void sayFromPool("random", 3e3);
  }, Math.max(1e3, Math.round(intervalMs / 2)));
}
function startWorkingLoop() {
  stopWorkingLoop();
  workingTimer = setInterval(() => {
    if (!busy) return;
    void sayFromPool("working", 3e3);
  }, WORKING_MINUTES * 60 * 1e3);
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
      logStatus("idle.tick", {
        idleSec: Math.round((now - lastActivity) / 1e3),
        afterMin: settings.sleep.afterMin,
        sleeping,
        enabled: settings.sleep.enabled
      });
      if (settings.sleep.enabled && !busy && runStartedAt <= 0 && !sleeping && now - lastActivity >= settings.sleep.afterMin * 60 * 1e3) {
        await setSleeping(true);
        return;
      }
      if (sleeping) return;
      if (now - lastActivity < IDLE_MINUTES * 60 * 1e3) return;
      if (now - lastIdleAt < IDLE_MINUTES * 60 * 1e3) return;
      lastIdleAt = now;
      await sayFromPool(hourCategory(), 3e3);
    })();
  }, 10 * 1e3);
}
function stopIdleLoop() {
  if (idleTimer !== null) {
    clearInterval(idleTimer);
    idleTimer = null;
  }
}
var WAITING_TOOLS = ["askUserQuestion"];
var SPECIAL_TOOL_KEYS = ["mcp", "plugin", "fallback"];
var toolHints = /* @__PURE__ */ new Map();
function hintFromArguments(toolName, params) {
  if (!params || typeof params !== "object") return "";
  const read2 = (key) => typeof params[key] === "string" ? params[key] : "";
  let raw = "";
  if (toolName === "bash" || toolName === "terminal") raw = read2("command");
  else if (toolName === "webfetch") raw = read2("url");
  else if (toolName === "search" || toolName === "websearch") raw = read2("query") || read2("pattern");
  else raw = read2("path") || read2("file") || read2("query") || read2("command") || read2("pattern");
  if (raw.length === 0) return "";
  const base = raw.split(/[\\/]/).pop() || raw;
  return base.trim().slice(0, 22);
}
function logStatus(kind, detail) {
  statusLog.push({ at: (/* @__PURE__ */ new Date()).toISOString(), kind, ...detail });
  if (statusLog.length > 120) statusLog.shift();
  void (0, import_plugin_sdk3.hostCall)("host.fs.write", {
    path: "data://status-log.json",
    content: JSON.stringify(statusLog, null, 2)
  }).catch(() => {
  });
}
function hashText(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}
async function setRetryPalette(on) {
  if (on === retryPaletteOn) return;
  retryPaletteOn = on;
  const settings = await read();
  if (status().petId === null) await ensure(settings);
  const name = on ? "sakura" : settings.palette;
  const sentPet = await post({ type: "palette", name });
  const sentBubble = await post({ type: "bubble.theme", body: PALETTE_BODIES[name] }, "bubble");
  logStatus("palette", {
    on,
    name,
    sentPet,
    sentBubble,
    petId: status().petId,
    bubbleId: status().bubbleId
  });
  setTimeout(() => {
    void post({ type: "palette", name });
  }, 150);
}
function noteHttpAttempt(payload) {
  if (retrySuppressed || runStartedAt <= 0) return;
  const body = payload && payload.body;
  if (typeof body !== "string") return;
  if (body.indexOf('"messages"') < 0 && body.indexOf('"input"') < 0) return;
  const key = (payload.url || "") + "|" + body.length + "|" + hashText(body);
  const now = Date.now();
  if (key === httpRetryKey && now - httpRetryAt < 18e4) {
    httpRetryCount += 1;
    retryCount = httpRetryCount;
    retryLabel = "\u670D\u52A1\u7AEF\u9519\u8BEF";
    runPhase = "retry";
    requestStartedAt = now;
    void setRetryPalette(true);
    logStatus("http.retry", { count: httpRetryCount });
    void (async () => {
      const settings = await read();
      if (settings.behavior.statusBubble === false) return;
      await pushStatus(runStateLine(settings), 0);
    })();
  } else {
    httpRetryKey = key;
    httpRetryCount = 0;
  }
  logStatus("http.attempt", {
    url: payload && payload.url,
    length: body.length,
    hash: key.slice(-8),
    retry: httpRetryCount
  });
  httpRetryAt = now;
}
function formatElapsed(ms) {
  const total = Math.max(0, Math.floor(ms / 1e3));
  if (total < 60) return total + " \u79D2";
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return seconds === 0 ? minutes + " \u5206" : minutes + " \u5206 " + seconds + " \u79D2";
}
function fillTemplate(template, data) {
  const source = typeof template === "string" ? template : "";
  if (source.length === 0) return "";
  return source.replace(/\{elapsed\}/g, data && data.elapsed !== void 0 ? String(data.elapsed) : "").replace(/\{count\}/g, data && data.count !== void 0 ? String(data.count) : "").replace(/\{action\}/g, data && data.action ? String(data.action) : "").replace(/\{error\}/g, data && data.error ? String(data.error) : "").replace(/\s*·\s*$/, "").trim();
}
function stateTemplate(category, settings) {
  const custom = settings && settings.lineSets ? settings.lineSets[category] : null;
  if (Array.isArray(custom) && custom.length > 0 && typeof custom[0] === "string") return custom[0];
  const pool = LINES[category] || LINES_EXTRA[category];
  return Array.isArray(pool) && pool.length > 0 ? pool[0] : "";
}
function latestActiveTool() {
  let last = null;
  for (const tool of activeTools.values()) last = tool;
  return last;
}
function isMainScope(args) {
  return !args || args.scope === void 0 || args.scope === "main";
}
function thinkingElapsedText() {
  const start = requestStartedAt > 0 ? requestStartedAt : runStartedAt;
  return formatElapsed(start > 0 ? Date.now() - start : 0);
}
function runStateLine(settings) {
  let body = "";
  if (runPhase === "retry") {
    const elapsed = requestStartedAt > 0 ? thinkingElapsedText() : lastRequestElapsed;
    body = fillTemplate(stateTemplate("ws_retry", settings), {
      error: retryLabel,
      count: retryCount,
      elapsed
    });
  } else if (runPhase === "tool" || runPhase === "waiting") {
    const tool = latestActiveTool();
    if (tool) {
      const category = runPhase === "waiting" ? "ws_waiting" : "ws_working";
      body = fillTemplate(stateTemplate(category, settings), { count: runToolCount, action: tool.action });
    }
  }
  if (body === "") {
    body = runPhase === "done" ? fillTemplate(stateTemplate("ws_result", settings), { elapsed: lastRequestElapsed }) : fillTemplate(stateTemplate("ws_thinking", settings), { elapsed: thinkingElapsedText() });
  }
  if (runStartedAt > 0) return "\u603B\u7528\u65F6 " + formatElapsed(Date.now() - runStartedAt) + "\n" + body;
  return body;
}
function toolLabel(labels, key) {
  const custom = labels && typeof labels[key] === "string" ? labels[key].trim() : "";
  return custom.length > 0 ? custom : DEFAULT_TOOL_LABELS[key];
}
function toolStatusBase(toolName, labels) {
  if (typeof toolName !== "string" || toolName.length === 0) return toolLabel(labels, "fallback");
  if (DEFAULT_TOOL_LABELS[toolName]) return toolLabel(labels, toolName);
  const lower = toolName.toLowerCase();
  for (const key of Object.keys(DEFAULT_TOOL_LABELS)) {
    if (SPECIAL_TOOL_KEYS.indexOf(key) >= 0) continue;
    if (key.toLowerCase() === lower) return toolLabel(labels, key);
  }
  if (toolName.indexOf("mcp__") === 0) {
    const name = toolName.split("__")[1] || "";
    return toolLabel(labels, "mcp").replace(/\{name\}/g, name);
  }
  if (toolName.indexOf("plugin__") === 0) {
    const name = toolName.split("__")[1] || "";
    return toolLabel(labels, "plugin").replace(/\{name\}/g, name);
  }
  return toolLabel(labels, "fallback");
}
function toolActionText(toolName, hint, labels) {
  const base = toolStatusBase(toolName, labels);
  const detail = typeof hint === "string" && hint.length > 0 ? " \xB7 " + hint.slice(0, 14) : "";
  return base + detail;
}
function errorLabel(args) {
  const code = args && (args.errorCode || args.stopReason);
  const text = typeof code === "string" ? code.trim().slice(0, 12) : "";
  return text.length > 0 ? "\u670D\u52A1\u7AEF\u9519\u8BEF " + text : "\u670D\u52A1\u7AEF\u9519\u8BEF";
}
function startStatusTicker() {
  if (statusTicker !== null) {
    clearInterval(statusTicker);
    statusTicker = null;
  }
  statusTicker = setInterval(() => {
    if (runStartedAt <= 0) return;
    void (async () => {
      const settings = await read();
      if (chatVisible) void post({ type: "tool.run", run: runSnapshot() }, "chat");
      if (settings.behavior.statusBubble === false) return;
      await pushStatus(runStateLine(settings), 0);
    })();
  }, 1e3);
}
function stopStatusTicker() {
  if (statusTicker !== null) {
    clearInterval(statusTicker);
    statusTicker = null;
  }
}
var busyNow = () => busy || Date.now() < previewUntil;
function pluginError(code, message) {
  const error = new Error(message || code);
  error.code = code;
  return error;
}
async function pushState() {
  await post({ type: "state", busy: busyNow() });
}
async function pushSettings() {
  const settings = await read();
  await postSettings(settings);
  await post({ type: "bubble.theme", body: PALETTE_BODIES[settings.palette] }, "bubble");
  return settings;
}
function clearHold() {
  if (holdTimer !== null) {
    clearTimeout(holdTimer);
    holdTimer = null;
  }
}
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
    touch();
  }, settings.work.holdMs);
}
async function syncEnabled() {
  const settings = await read();
  if (!settings.enabled) {
    await hideBubble();
    await closeAll();
    return { ok: true, visible: false };
  }
  const result = await ensure(settings);
  return { ok: result.ok, visible: result.ok, error: result.error };
}
async function applyVisibility(next) {
  await patch({ enabled: next });
  return syncEnabled();
}
var toolTimer = null;
var toolTimerMinutes = 0;
var alertPending = false;
function runSnapshot() {
  const tool = latestActiveTool();
  return {
    running: runStartedAt > 0,
    phase: runPhase,
    action: tool ? tool.action : "",
    elapsedSec: runStartedAt > 0 ? Math.floor((Date.now() - runStartedAt) / 1e3) : 0,
    tools: runToolCount,
    sleeping
  };
}
async function postToolState() {
  const settings = await read();
  await post(
    {
      type: "tool.state",
      timerActive: toolTimerMinutes > 0,
      timerMinutes: toolTimerMinutes,
      palette: settings.palette,
      petVisible: status().petId !== null,
      settings,
      version: PLUGIN_VERSION,
      run: runSnapshot(),
      pos: petPos,
      edge: petEdge,
      snaps: snapCount
    },
    "chat"
  );
}
async function pushToolState(text) {
  let spoken = false;
  if (chatVisible && !alertPending && typeof text === "string" && text.length > 0) {
    spoken = await showSayLine(text, 1800, "state");
  }
  await postToolState();
  if (!spoken && typeof text === "string" && text.length > 0) {
    await post({ type: "tool.toast", text }, "chat");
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
    await pushToolState("\u8BA1\u65F6\u5DF2\u53D6\u6D88\u3002");
    return;
  }
  toolTimerMinutes = seconds / 60;
  toolTimer = setTimeout(() => {
    toolTimer = null;
    toolTimerMinutes = 0;
    alertPending = true;
    void post({ type: "alert", ms: 3200 });
    void (async () => {
      const settings = await read();
      const line = pickFor("timer_done", settings);
      await pushToolState("\u65F6\u95F4\u5230\u3002\u70B9\u4E00\u4E0B\u684C\u5BA0\u786E\u8BA4\u3002");
      if (settings.behavior.statusBubble !== false) {
        await showSayLine(line, 0, "say");
      }
    })();
  }, seconds * 1e3);
  const label = seconds >= 60 ? Math.round(seconds / 60) + " \u5206\u949F" : seconds + " \u79D2";
  await pushToolState("\u8BA1\u65F6 " + label + "\u3002\u5230\u70B9\u6211\u53EB\u60A8\u3002");
}
var chatVisible = false;
var bubbleReady = false;
var bubbleVisible = false;
async function openChat() {
  const settings = await read();
  const created = await ensureChat(settings);
  if (!created.ok) return false;
  chatVisible = true;
  if (created.created) await setVisible("chat", false);
  await setVisible("chat", true);
  chatVisible = true;
  await avoidPetArea();
  await post({ type: "chat.open" }, "chat");
  return true;
}
function petVisualRect() {
  const base = currentPetPos();
  if (base === null) return null;
  const scale = Math.min(base.width / SIZE_BASE.width, base.height / SIZE_BASE.height);
  const width = CONTENT_BASE.width * scale;
  const height = CONTENT_BASE.height * scale;
  let x = base.x + (base.width - width) / 2;
  if (petEdge === "left") x = base.x;
  else if (petEdge === "right") x = base.x + base.width - width;
  let y = base.y + (base.height - height) / 2;
  if (petEdge === "top") y = base.y;
  else if (petEdge === "bottom") y = base.y + base.height - height;
  return {
    x,
    y,
    width,
    height
  };
}
async function avoidPetArea() {
  const box = boxOf("chat");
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
  await move("chat", 0, targetY - box.y);
}
async function closeChat() {
  await post({ type: "chat.hide" }, "chat");
  const result = await setVisible("chat", false);
  if (!result.ok) await closeSurface("chat");
  chatVisible = false;
}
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
  return petPos;
}
var petPosWait = null;
function ensurePetPos(timeoutMs = 2e3) {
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
  if (petEdge === "left" || petEdge === "right") {
    const x2 = petEdge === "left" ? base.x + base.width + 4 : base.x - size.width - 4;
    const y = base.y + Math.round((base.height - size.height) / 2);
    return { x: Math.round(x2), y: Math.round(y), tail: petEdge };
  }
  const x = Math.round(base.x + base.width / 2 - size.width / 2);
  if (base.y >= size.height) {
    return { x, y: Math.round(base.y - size.height), tail: "bottom" };
  }
  return { x, y: Math.round(base.y + base.height), tail: "top" };
}
async function showBubble(text, mode, holdMs) {
  if (!await ensurePetPos()) return false;
  const settings = await read();
  const base = petVisualRect();
  const pos = bubblePosition(base, settings);
  if (pos === null) return false;
  if (status().bubbleId === null) bubbleReady = false;
  const created = await ensureBubble(settings);
  if (!created.ok) return false;
  if (created.created) {
    await setVisible("bubble", false);
    bubbleVisible = false;
  }
  if (!bubbleReady) await waitBubbleReady(created.created ? 900 : 300);
  if (!bubbleVisible) {
    const shown = await setVisible("bubble", true);
    if (shown.ok) bubbleVisible = true;
  }
  await post(
    {
      type: "bubble.show",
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
    "bubble"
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
  await post({ type: "bubble.hide" }, "bubble");
  await setVisible("bubble", false);
  bubbleVisible = false;
}
async function showSayLine(text, holdMs, mode) {
  const raw = Number(holdMs);
  const duration = raw === 0 ? 0 : raw > 0 ? raw : 3e3;
  const kind = mode === "state" ? "state" : "say";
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
      if (pendingStatus.length > 0) void showBubble(pendingStatus, "state", 0);
      else void hideBubble();
    }, duration);
  }
  return true;
}
var EDGE_KEYS = ["left", "right", "top", "bottom"];
function setPetEdge(next, silent) {
  const value = EDGE_KEYS.indexOf(next) >= 0 ? next : null;
  const changed = value !== petEdge;
  petEdge = value;
  if (value !== null && changed) {
    snapCount += 1;
    lastSnap = { at: Date.now(), edge: value };
    if (silent !== true) void sayFromPool("edge", 3e3);
  }
  return value;
}
async function pushStatus(text, holdMs) {
  const settings = await read();
  const enabled = settings.behavior.statusBubble !== false;
  const value = enabled ? text || "" : "";
  if (value !== lastBubbleLog) {
    lastBubbleLog = value;
    if (runPhase !== "thinking" || Date.now() - lastBubbleLogAt >= 1e4) {
      lastBubbleLogAt = Date.now();
      logStatus("bubble", { phase: runPhase, text: value });
    }
  }
  pendingStatus = value;
  if (Date.now() < sayUntil) return;
  clearBubbleHide();
  if (value.length === 0) {
    await hideBubble();
    return;
  }
  const shown = await showBubble(value, "state", 0);
  if (shown && holdMs > 0) {
    bubbleHideTimer = setTimeout(() => {
      bubbleHideTimer = null;
      pendingStatus = "";
      void hideBubble();
    }, holdMs);
  }
}
function randomLine(settings) {
  const custom = settings.lineSets ? settings.lineSets.tap : null;
  const lines = Array.isArray(custom) && custom.length > 0 ? custom : settings.behavior.lines;
  if (!Array.isArray(lines) || lines.length === 0) return "\u2026\u2026";
  return lines[Math.floor(Math.random() * lines.length)];
}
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
    await sayFromPool("tap_many", 3e3);
    return;
  }
  const settings = await read();
  if (settings.behavior.clickSpeak === false) return;
  await showSayLine(randomLine(settings), 3e3, "say");
}
function cancelTapBubbles() {
  if (tapBatchTimer !== null) {
    clearTimeout(tapBatchTimer);
    tapBatchTimer = null;
  }
  tapBatchCount = 0;
}
function writeStatusFile(extra) {
  void (0, import_plugin_sdk3.hostCall)("host.fs.write", {
    path: "data://overlay-status.json",
    content: JSON.stringify({ status: status(), metrics, at: Date.now(), ...extra }, null, 2)
  }).catch(() => {
  });
}
(0, import_plugin_sdk3.definePlugin)({
  handlers: {
    "hooks.boot": async () => {
      logStatus("boot", { enabled: true });
      const settings = await read();
      if (!settings.enabled) return { logs: ["fairy disabled in settings"] };
      await closeSurface("chat");
      await closeSurface("bubble");
      bubbleReady = false;
      bubbleVisible = false;
      chatVisible = false;
      const result = await ensure(settings);
      setTimeout(() => {
        if (!chatVisible) void closeSurface("chat");
      }, 2500);
      startIdleLoop();
      await syncWhisper();
      void scheduleSleep();
      if (result.ok) sayBootLine();
      return { logs: [result.ok ? "overlay created" : `overlay failed: ${result.error}`] };
    },
    "hooks.enabled": async () => {
      const result = await syncEnabled();
      startIdleLoop();
      await syncWhisper();
      void scheduleSleep();
      if (result.ok) sayBootLine();
      return result;
    },
    "hooks.disabled": async () => {
      clearHold();
      clearSayTimer();
      cancelTapBubbles();
      stopStatusTicker();
      void setRetryPalette(false);
      if (sleepTimer !== null) {
        clearTimeout(sleepTimer);
        sleepTimer = null;
      }
      runPhase = "";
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
      await closeAll();
      bubbleReady = false;
      return { ok: true };
    },
    "hooks.httpBefore": async (args) => {
      noteHttpAttempt(args);
      return {};
    },
    "hooks.runStarted": async (args) => {
      if (!isMainScope(args)) return { ok: true };
      retrySuppressed = false;
      logStatus("run.started", { scope: args && args.scope, runId: args && args.runId });
      clearHold();
      touch();
      if (sleeping) await setSleeping(false, true);
      busy = true;
      await pushState();
      const settings = await read();
      runStartedAt = Date.now();
      requestStartedAt = runStartedAt;
      lastRequestElapsed = "0 \u79D2";
      runToolCount = 0;
      retryCount = 0;
      retryLabel = "";
      void setRetryPalette(false);
      httpRetryKey = "";
      httpRetryCount = 0;
      activeTools.clear();
      runPhase = "thinking";
      startStatusTicker();
      await pushStatus(runStateLine(settings), 0);
      startWorkingLoop();
      return { ok: true };
    },
    "hooks.requestStarted": async (args) => {
      if (!isMainScope(args)) return { ok: true };
      retrySuppressed = false;
      logStatus("request.started", { requestId: args && args.requestId });
      if (runStartedAt <= 0) runStartedAt = Date.now();
      requestStartedAt = Date.now();
      activeTools.clear();
      runPhase = "thinking";
      void setRetryPalette(false);
      startStatusTicker();
      const settings = await read();
      await pushStatus(runStateLine(settings), 0);
      return { ok: true };
    },
    "hooks.toolStarted": async (args) => {
      if (!isMainScope(args)) return { ok: true };
      const callId = args && args.callId;
      const name = args && args.toolName;
      const hint = callId && toolHints.has(callId) ? toolHints.get(callId) : "";
      if (callId && toolHints.has(callId)) toolHints.delete(callId);
      logStatus("tool.started", { callId, toolName: name });
      runToolCount += 1;
      const waiting = WAITING_TOOLS.indexOf(name) >= 0;
      const settings = await read();
      activeTools.set(callId || "tool-" + runToolCount, {
        action: toolActionText(name, hint, settings.toolLabels),
        waiting
      });
      runPhase = waiting ? "waiting" : "tool";
      if (runStartedAt <= 0) runStartedAt = Date.now();
      await pushStatus(runStateLine(settings), 0);
      return { ok: true };
    },
    // transform：只读取参数做提示，原样回传
    "hooks.toolBefore": async (args) => {
      const params = args && args.arguments;
      if (!isMainScope(args)) return { arguments: params };
      const callId = args && args.callId;
      const name = args && args.toolName;
      if (callId && typeof name === "string") {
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
    "hooks.backupExport": async (args) => {
      const settings = await read();
      await (0, import_plugin_sdk3.hostCall)("host.fs.write", {
        path: args.dir + "/global/fairy-settings.json",
        content: JSON.stringify(settings, null, 2)
      });
      return { logs: ["fairy settings exported"] };
    },
    "hooks.backupImport": async (args) => {
      const file = await (0, import_plugin_sdk3.hostCall)("host.fs.read", { path: args.dir + "/global/fairy-settings.json" }).catch(() => null);
      if (file && typeof file.content === "string") {
        try {
          await write(JSON.parse(file.content));
          invalidate();
        } catch (error) {
          return { logs: ["fairy settings import failed"] };
        }
      }
      return { logs: ["fairy settings restored"] };
    },
    "hooks.requestFinished": async (args) => {
      if (!isMainScope(args)) return { ok: true };
      const settings = await read();
      const rawDuration = Number(args && args.durationMs);
      lastRequestElapsed = formatElapsed(
        Number.isFinite(rawDuration) && rawDuration >= 0 ? rawDuration : requestStartedAt > 0 ? Date.now() - requestStartedAt : 0
      );
      requestStartedAt = 0;
      const status2 = typeof (args && args.status) === "string" ? args.status : "";
      logStatus("request.finished", {
        status: status2,
        errorCode: args && args.errorCode,
        stopReason: args && args.stopReason,
        durationMs: args && args.durationMs,
        inputTokens: args && args.inputTokens
      });
      if (status2 === "error") {
        retryCount += 1;
        retryLabel = errorLabel(args);
        runPhase = "retry";
        requestStartedAt = Date.now();
        void setRetryPalette(true);
        if (settings.behavior.statusBubble !== false) {
          await pushStatus(runStateLine(settings), 0);
        }
      } else if (status2 === "cancelled") {
        retryCount = 0;
        retryLabel = "";
        void setRetryPalette(false);
      } else {
        retryCount = 0;
        retryLabel = "";
        void setRetryPalette(false);
        if (settings.behavior.statusBubble !== false && (runPhase === "thinking" || runPhase === "retry")) {
          runPhase = "done";
          await pushStatus(runStateLine(settings), 0);
        }
      }
      return { ok: true };
    },
    "hooks.toolFinished": async (args) => {
      if (!isMainScope(args)) return { ok: true };
      logStatus("tool.finished", {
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
        runPhase = "";
        return { ok: true };
      }
      const remaining = latestActiveTool();
      if (remaining) {
        runPhase = remaining.waiting ? "waiting" : "tool";
      } else {
        runPhase = "thinking";
        requestStartedAt = Date.now();
        startStatusTicker();
      }
      const settings = await read();
      await pushStatus(runStateLine(settings), 0);
      return { ok: true };
    },
    "hooks.runFinished": async (args) => {
      if (!isMainScope(args)) return { ok: true };
      logStatus("run.finished", { status: args && args.status, errorCode: args && args.errorCode, toolCalls: args && args.toolCalls });
      await scheduleHold();
      stopWorkingLoop();
      stopStatusTicker();
      const status2 = args && args.status;
      const settings = await read();
      const total = formatElapsed(runStartedAt > 0 ? Date.now() - runStartedAt : 0);
      const line = status2 === "error" ? fillTemplate(stateTemplate("ws_error", settings), { elapsed: total }) : status2 === "cancelled" ? fillTemplate(STATUS_CANCELLED, { elapsed: total }) : fillTemplate(stateTemplate("ws_success", settings), { elapsed: total });
      runPhase = "";
      runStartedAt = 0;
      requestStartedAt = 0;
      runToolCount = 0;
      retryCount = 0;
      retryLabel = "";
      retrySuppressed = true;
      void setRetryPalette(false);
      activeTools.clear();
      await pushStatus(line, 2600);
      return { ok: true };
    },
    "overlay.message": async (args) => {
      const payload = args && typeof args.payload === "object" && args.payload !== null ? args.payload : {};
      const type = typeof payload.type === "string" ? payload.type : "";
      if (type === "pet.ready" || type === "bubble.ready") {
        if (type === "bubble.ready") bubbleReady = true;
        if (type === "pet.ready")
          logStatus("pet.ready", {
            v: payload.v || null,
            fling: payload.fling === true,
            petId: status().petId
          });
        await pushSettings();
        await pushState();
        return { ok: true };
      }
      if (type === "pet.settings") {
        logStatus("settings.applied", payload);
        return { ok: true };
      }
      if (type === "pet.tap") {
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
          await showSayLine("\u77E5\u9053\u4E86\u3002\u4E0B\u6B21\u6211\u4F1A\u63D0\u524D\u4E00\u70B9\u53EB\u60A8\u3002", 2600, "state");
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
      if (type === "pet.tool") {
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
        if (opened) await pushToolState("");
        return { ok: true };
      }
      if (type === "pet.toolClose") {
        touch();
        await closeChat();
        return { ok: true };
      }
      if (type === "chat.ready") {
        if (!chatVisible) {
          await closeSurface("chat");
          return { ok: true };
        }
        await post({ type: "chat.open" }, "chat");
        await pushToolState("");
        return { ok: true };
      }
      if (type === "tool.say") {
        touch();
        const settings = await read();
        await showSayLine(randomLine(settings), 3e3, "say");
        return { ok: true };
      }
      if (type === "tool.timer") {
        touch();
        const seconds = Number(payload.seconds) > 0 ? Number(payload.seconds) : Number(payload.minutes) * 60 || 0;
        await startToolTimer(seconds);
        return { ok: true };
      }
      if (type === "tool.palette") {
        touch();
        const settings = await read();
        const requested = typeof payload.name === "string" && PALETTE_IDS.indexOf(payload.name) >= 0 ? payload.name : null;
        const next = requested || PALETTE_IDS[(PALETTE_IDS.indexOf(settings.palette) + 1) % PALETTE_IDS.length];
        const updated = await patch({ palette: next });
        await post({ type: "palette", name: next });
        await postSettings(updated);
        await post({ type: "bubble.theme", body: PALETTE_BODIES[next] }, "bubble");
        setTimeout(() => {
          void post({ type: "palette", name: next });
        }, 150);
        await pushToolState("\u914D\u8272\uFF1A" + PALETTE_NAMES[next]);
        void showSayLine("\u914D\u8272\uFF1A" + PALETTE_NAMES[next], 2e3, "state");
        return { ok: true };
      }
      if (type === "tool.toggle") {
        touch();
        const key = payload.key;
        const settings = await read();
        if (key === "whisper") {
          await patch({ whisper: { ...settings.whisper, enabled: settings.whisper.enabled !== true } });
          await syncWhisper();
        } else if (key === "statusBubble") {
          await patch({
            behavior: { ...settings.behavior, statusBubble: settings.behavior.statusBubble === false }
          });
        } else if (key === "sleep") {
          await patch({ sleep: { ...settings.sleep, enabled: settings.sleep.enabled === false } });
        }
        await postSettings(await read());
        await pushToolState("\u5DF2\u66F4\u65B0\u5F00\u5173\u3002");
        return { ok: true };
      }
      if (type === "tool.stop") {
        touch();
        try {
          const sessions = await (0, import_plugin_sdk3.hostCall)("host.chat.listSessions", { limit: 1 });
          const first = sessions && Array.isArray(sessions.sessions) ? sessions.sessions[0] : null;
          if (!first || !first.id) {
            await pushToolState("\u6CA1\u6709\u627E\u5230\u4F1A\u8BDD\u3002");
          } else {
            await (0, import_plugin_sdk3.hostCall)("host.chat.stop", { sessionId: first.id });
            await pushToolState("\u5DF2\u8BF7\u6C42\u505C\u6B62\u5F53\u524D\u4F1A\u8BDD\u7684\u8F6E\u6B21\u3002");
          }
        } catch (error) {
          await pushToolState("\u505C\u6B62\u5931\u8D25\uFF1A" + (error && error.message ? error.message : "\u672A\u77E5\u539F\u56E0"));
        }
        return { ok: true };
      }
      if (type === "tool.resetpos") {
        touch();
        await post({ type: "resetpos" }, "pet");
        await pushToolState("\u5DF2\u590D\u4F4D\u5230\u9ED8\u8BA4\u4F4D\u7F6E\u3002");
        return { ok: true };
      }
      if (type === "tool.visible") {
        touch();
        const wantVisible = payload.visible === true;
        if (wantVisible) {
          const settings = await read();
          await ensure(settings);
          await pushToolState("\u684C\u5BA0\u5DF2\u663E\u793A\u3002");
        } else {
          await close("pet");
          await hideBubble();
          await pushToolState("\u684C\u5BA0\u5DF2\u9690\u85CF\u3002");
        }
        return { ok: true };
      }
      if (type === "tool.set") {
        touch();
        const current = await read();
        const patchValue = payload.patch && typeof payload.patch === "object" ? payload.patch : null;
        if (patchValue !== null) {
          const updated = await write({ ...current, ...patchValue });
          const needsWhisper = Object.prototype.hasOwnProperty.call(patchValue, "whisper");
          if (needsWhisper) await syncWhisper();
          if (patchValue.sizePct !== void 0 && updated.sizePct !== current.sizePct) {
            const rebuilt = await recreate(updated);
            if (!rebuilt.ok) await applySettings(updated);
          } else {
            await applySettings(updated);
          }
          await postSettings(updated);
          if (patchValue.bubble && updated.bubble.sizePct !== current.bubble.sizePct) {
            await close("bubble");
            bubbleVisible = false;
          }
          if (updated.behavior.statusBubble === false) {
            pendingStatus = "";
            await hideBubble();
          }
        }
        await pushToolState("\u8BBE\u7F6E\u5DF2\u4FDD\u5B58\u3002");
        return { ok: true };
      }
      if (type === "chat.close") {
        await closeChat();
        return { ok: true };
      }
      if (type === "pet.wake") {
        touch();
        if (sleeping) await setSleeping(false);
        return { ok: true };
      }
      if (type === "pet.appstate") {
        metricsLog.push({
          at: Date.now(),
          event: "appstate",
          foreground: payload.foreground === true,
          visuals: payload.visuals && typeof payload.visuals === "object" ? payload.visuals : null
        });
        if (metricsLog.length > 20) metricsLog.shift();
        void (0, import_plugin_sdk3.hostCall)("host.fs.write", {
          path: "data://metrics-log.json",
          content: JSON.stringify(metricsLog, null, 2)
        }).catch(() => {
        });
        if (payload.foreground === true) {
          touch();
          const settings = await read();
          if (settings.greet.enabled && Date.now() - lastGreetAt > 2 * 60 * 60 * 1e3) {
            lastGreetAt = Date.now();
            await sayFromPool(hourCategory(), 3e3);
          }
        }
        return { ok: true };
      }
      if (type === "pet.pos" && payload.pos) {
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
      if (type === "pet.fling") {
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
        logStatus("pet.fling", { pos: petPos, edge: petEdge });
        sayFling();
        return { ok: true };
      }
      if (type === "bubble.diag") {
        logStatus("bubble.diag", payload.diag || null);
        return { ok: true };
      }
      if (type === "pet.diag") {
        logStatus("pet.diag", payload.diag || null);
        return { ok: true };
      }
      if (type === "pet.edge") {
        setPetEdge(payload.edge);
        return { ok: true };
      }
      if (type === "pet.paletteApplied") {
        metricsLog.push({ at: Date.now(), event: "paletteApplied", name: payload.name });
        if (metricsLog.length > 20) metricsLog.shift();
        void (0, import_plugin_sdk3.hostCall)("host.fs.write", {
          path: "data://metrics-log.json",
          content: JSON.stringify(metricsLog, null, 2)
        }).catch(() => {
        });
        return { ok: true };
      }
      if (type === "pet.sleepApplied") {
        logStatus("sleep.applied", { sleeping: payload.sleeping === true });
        return { ok: true };
      }
      if (type === "pet.metrics") {
        metrics = payload.metrics && typeof payload.metrics === "object" ? payload.metrics : null;
        if (metrics !== null) {
          metricsLog.push({ at: Date.now(), ...metrics });
          if (metricsLog.length > 20) metricsLog.shift();
          void (0, import_plugin_sdk3.hostCall)("host.fs.write", {
            path: "data://metrics-log.json",
            content: JSON.stringify(metricsLog, null, 2)
          }).catch(() => {
          });
        }
        return { ok: true };
      }
      return { ok: false, message: "UNKNOWN_MESSAGE" };
    },
    "chat.open": async () => {
      const ok = await openChat();
      return { ok };
    },
    "config.get": async () => {
      const settings = await read();
      void (0, import_plugin_sdk3.hostCall)("host.fs.write", {
        path: "data://overlay-status.json",
        content: JSON.stringify({
          status: status(),
          metrics,
          sizePct: settings.sizePct,
          petPos,
          petBox: boxOf("pet"),
          petEdge,
          snapCount,
          lastSnap
        }, null, 2)
      }).catch(() => {
      });
      return {
        settings,
        overlay: status(),
        size: { base: SIZE_BASE, min: SIZE_RANGE.min, max: SIZE_RANGE.max, current: dimsFor(settings.sizePct) },
        palettes: PALETTE_IDS,
        lineDefaults: Object.assign({}, LINES, LINES_EXTRA),
        toolDefaults: DEFAULT_TOOL_LABELS,
        toolItems: TOOL_LABEL_ITEMS,
        metrics,
        petPos,
        petBox: boxOf("pet"),
        petEdge,
        snapCount,
        lastSnap
      };
    },
    "config.set": async (args) => {
      const previous = await read();
      const settings = await write(args && typeof args.settings === "object" ? args.settings : null);
      const sizeChanged = settings.sizePct !== previous.sizePct;
      const bubbleSizeChanged = settings.bubble.sizePct !== previous.bubble.sizePct;
      if (!settings.enabled) {
        await hideBubble();
        await closeAll();
      } else if (!previous.enabled) {
        await ensure(settings);
      } else if (sizeChanged) {
        const rebuilt = await recreate(settings);
        if (!rebuilt.ok) await applySettings(settings);
      } else await applySettings(settings);
      if (bubbleSizeChanged) {
        await close("bubble");
        bubbleVisible = false;
      }
      await postSettings(settings);
      logStatus("settings.posted", { fling: settings.behavior.fling, petId: status().petId });
      await post({ type: "bubble.theme", body: PALETTE_BODIES[settings.palette] }, "bubble");
      if (settings.palette !== previous.palette) {
        void showSayLine("\u914D\u8272\uFF1A" + PALETTE_NAMES[settings.palette], 2e3, "state");
      }
      if (!settings.behavior.statusBubble) {
        pendingStatus = "";
        await hideBubble();
      }
      await syncWhisper();
      void scheduleSleep();
      return { ok: true, settings, overlay: status(), petPos, petBox: boxOf("pet"), petEdge, snapCount };
    },
    "config.reset": async () => {
      const settings = await write(null);
      await close("bubble");
      bubbleVisible = false;
      const rebuilt = await recreate(settings);
      if (!rebuilt.ok) await applySettings(settings);
      await postSettings(settings);
      await post({ type: "bubble.theme", body: PALETTE_BODIES[settings.palette] }, "bubble");
      pendingStatus = "";
      await hideBubble();
      writeStatusFile({ sizePct: settings.sizePct, resetAt: Date.now() });
      return { ok: rebuilt.ok, settings, overlay: status(), petPos, petBox: boxOf("pet"), petEdge, snapCount, error: rebuilt.error };
    },
    "overlay.recreate": async () => {
      const settings = await read();
      const result = await recreate(settings);
      await postSettings(settings);
      await pushState();
      writeStatusFile({ sizePct: settings.sizePct });
      return { ok: result.ok, overlay: status(), petPos, petBox: boxOf("pet"), petEdge, snapCount, error: result.error };
    },
    "tools.say": async (args) => {
      const settings = await read();
      const given = typeof args.text === "string" ? args.text.trim().slice(0, 200) : "";
      const text = given.length > 0 ? given : randomLine(settings);
      const shown = await showSayLine(text);
      if (!shown) throw pluginError(status().lastError || "OVERLAY_NOT_VISIBLE", "\u684C\u5BA0\u6D6E\u5C42\u4E0D\u53EF\u7528");
      return { ok: true, text };
    },
    "tools.palette": async (args) => {
      const name = PALETTE_IDS.indexOf(args.name) >= 0 ? args.name : null;
      if (name === null) throw pluginError("PALETTE_UNKNOWN", `\u672A\u77E5\u914D\u8272\uFF1A${args.name}`);
      const settings = await patch({ palette: name });
      await ensure(settings);
      await postSettings(settings);
      await post({ type: "bubble.theme", body: PALETTE_BODIES[name] }, "bubble");
      return { ok: true, palette: name };
    },
    "tools.visible": async (args) => {
      const visible = typeof args.visible === "boolean" ? args.visible : !status().petId;
      const result = await applyVisibility(visible);
      return { ok: result.ok, visible: result.visible, error: result.error };
    },
    "tools.preview": async (args) => {
      const raw = Number(args && args.seconds);
      const seconds = Number.isFinite(raw) ? Math.min(120, Math.max(1, raw)) : 30;
      const settings = await read();
      if (!settings.enabled) throw pluginError("OVERLAY_DISABLED", "\u684C\u5BA0\u5DF2\u5728\u8BBE\u7F6E\u4E2D\u5173\u95ED");
      await ensure(settings);
      previewUntil = Date.now() + seconds * 1e3;
      if (previewTimer !== null) clearTimeout(previewTimer);
      previewTimer = setTimeout(() => {
        previewTimer = null;
        previewUntil = 0;
        void pushState();
      }, seconds * 1e3);
      await pushState();
      return { ok: true, seconds };
    }
  }
});
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  pickFor
});
