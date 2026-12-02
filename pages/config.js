(function () {
  'use strict';

  var api = window.aicode;
  var el = function (id) {
    return document.getElementById(id);
  };

  var currentSettings = null;

  var PALETTES = [
    { id: 'gem', name: '宝石蓝', colors: ['#2b46c8', '#3481cd'] },
    { id: 'sakura', name: '樱粉', colors: ['#cf6b93', '#e081a6'] },
    { id: 'celadon', name: '青瓷', colors: ['#6fa495', '#7fb3a4'] },
    { id: 'amber', name: '琥珀金', colors: ['#d99b22', '#e6ac3c'] },
    { id: 'mono', name: '灰白', colors: ['#8a93a3', '#9aa4b5'] }
  ];

  // 台词按用途分组展示，组内顺序即页面顺序
  var LINE_GROUPS = [
    {
      title: '问候类',
      items: [
        ['boot', '开机问候'],
        ['morning', '早上'],
        ['evening', '晚上'],
        ['late_night', '深夜']
      ]
    },
    {
      title: '行为类',
      items: [
        ['tap', '单击'],
        ['tap_many', '连点'],
        ['fling', '被甩动'],
        ['edge', '贴边']
      ]
    },
    {
      title: '状态类',
      items: [
        ['ws_thinking', '思考中'],
        ['ws_working', '工具调用'],
        ['ws_waiting', '等待确认'],
        ['ws_retry', '模型重试'],
        ['ws_result', '思考完成'],
        ['ws_success', '完成'],
        ['ws_error', '出错']
      ]
    },
    {
      title: '睡眠类',
      items: [
        ['sleep', '入睡'],
        ['wake', '被叫醒']
      ]
    },
    {
      title: '闲聊类',
      items: [
        ['idle_long', '久置'],
        ['random', '碎碎念'],
        ['working', '工作陪聊']
      ]
    }
  ];

  var LINE_CATEGORIES = [];
  LINE_GROUPS.forEach(function (group) {
    group.items.forEach(function (pair) {
      LINE_CATEGORIES.push(pair);
    });
  });

  var lineDefaults = {};
  var toolDefaults = {};
  var toolItems = [];

  var LINE_LABELS = {};
  LINE_CATEGORIES.forEach(function (pair) {
    LINE_LABELS[pair[0]] = pair[1];
  });

  function lineValues(details) {
    var out = [];
    Array.prototype.forEach.call(details.querySelectorAll('.line-item input'), function (input) {
      var value = input.value.trim();
      if (value.length > 0) out.push(value);
    });
    return out;
  }

  function updateLineTitle(details) {
    var key = details.getAttribute('data-category');
    var list = details.querySelector('.line-list');
    var title = details.querySelector('.line-title');
    if (list === null || title === null) return;
    var lines = lineValues(details);
    var def = lineDefaults[key] || [];
    var same =
      lines.length === def.length &&
      lines.every(function (line, index) {
        return line === def[index];
      });
    title.textContent = (LINE_LABELS[key] || key) + '（' + lines.length + ' 句' + (same ? '' : '，已自定义') + '）';
    Array.prototype.forEach.call(details.querySelectorAll('.line-item'), function (item, index) {
      var no = item.querySelector('.line-no');
      if (no !== null) no.textContent = String(index + 1);
    });
  }

  function buildLineRow(details, value) {
    var row = document.createElement('div');
    row.className = 'line-item';
    var no = document.createElement('span');
    no.className = 'line-no';
    var input = document.createElement('input');
    input.type = 'text';
    input.value = value;
    input.maxLength = 200;
    input.spellcheck = false;
    input.addEventListener('input', function () {
      updateLineTitle(details);
      scheduleSave();
    });
    var del = document.createElement('button');
    del.type = 'button';
    del.className = 'line-del';
    del.setAttribute('aria-label', '删除这一句');
    del.textContent = '×';
    del.addEventListener('click', function () {
      row.remove();
      updateLineTitle(details);
      scheduleSave();
    });
    row.appendChild(no);
    row.appendChild(input);
    row.appendChild(del);
    return row;
  }

  function fillLineList(details, lines) {
    var list = details.querySelector('.line-list');
    if (list === null) return;
    list.textContent = '';
    lines.forEach(function (line) {
      list.appendChild(buildLineRow(details, line));
    });
  }

  function buildLineSets(defaults, custom, customTools) {
    if (defaults) lineDefaults = defaults;
    var host = el('line-sets');
    if (host === null) return;
    var opened = {};
    Array.prototype.forEach.call(host.querySelectorAll('details[open]'), function (details) {
      opened[details.getAttribute('data-category')] = true;
    });
    host.textContent = '';
    LINE_GROUPS.forEach(function (group) {
      var heading = document.createElement('div');
      heading.className = 'line-group-title';
      heading.textContent = group.title;
      host.appendChild(heading);

      group.items.forEach(function (pair) {
        var key = pair[0];
        var customList = custom && Array.isArray(custom[key]) && custom[key].length > 0 ? custom[key] : null;
        var list = customList || lineDefaults[key] || [];
        var details = document.createElement('details');
        details.setAttribute('data-category', key);

        var summary = document.createElement('summary');
        var title = document.createElement('span');
        title.className = 'line-title';
        var resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'line-reset';
        resetBtn.textContent = '恢复默认';
        summary.appendChild(title);
        summary.appendChild(resetBtn);

        var listNode = document.createElement('div');
        listNode.className = 'line-list';
        var addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'action line-add';
        addBtn.textContent = '添加一句';

        resetBtn.addEventListener('click', function (event) {
          event.preventDefault();
          event.stopPropagation();
          fillLineList(details, lineDefaults[key] || []);
          updateLineTitle(details);
          scheduleSave();
          flash('已恢复「' + (LINE_LABELS[key] || key) + '」');
        });

        addBtn.addEventListener('click', function () {
          if (listNode.querySelectorAll('.line-item').length >= 50) {
            flash('每类最多 50 句');
            return;
          }
          var row = buildLineRow(details, '');
          listNode.appendChild(row);
          updateLineTitle(details);
          var input = row.querySelector('input');
          if (input !== null) input.focus();
        });

        details.appendChild(summary);
        details.appendChild(listNode);
        details.appendChild(addBtn);
        fillLineList(details, list);
        updateLineTitle(details);
        if (opened[key]) details.setAttribute('open', '');
        host.appendChild(details);
      });
    });
    buildToolLabels(customTools);
    applyLinesFilter();
  }

  function updateToolTitle(details) {
    var title = details.querySelector('.line-title');
    if (title === null) return;
    var total = 0;
    var changed = 0;
    Array.prototype.forEach.call(details.querySelectorAll('input[data-tool-key]'), function (input) {
      total += 1;
      var key = input.getAttribute('data-tool-key');
      var value = input.value.trim();
      if (value.length > 0 && value !== (toolDefaults[key] || '')) changed += 1;
    });
    title.textContent = changed > 0 ? '工具动作（' + changed + ' / ' + total + ' 项已自定义）' : '工具动作（默认）';
  }

  function resetToolLabels() {
    var details = el('tool-label-group');
    if (details === null) return;
    Array.prototype.forEach.call(details.querySelectorAll('input[data-tool-key]'), function (input) {
      var key = input.getAttribute('data-tool-key');
      input.value = toolDefaults[key] || '';
    });
    updateToolTitle(details);
  }

  function buildToolLabels(customTools) {
    var host = el('line-sets');
    if (host === null || toolItems.length === 0) return;
    var custom = customTools || {};

    var heading = document.createElement('div');
    heading.className = 'line-group-title';
    heading.textContent = '工具动作';
    host.appendChild(heading);

    var details = document.createElement('details');
    details.id = 'tool-label-group';
    details.setAttribute('data-category', 'tool-labels');

    var summary = document.createElement('summary');
    var title = document.createElement('span');
    title.className = 'line-title';
    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'line-reset';
    resetBtn.textContent = '全部恢复默认';
    summary.appendChild(title);
    summary.appendChild(resetBtn);

    var desc = document.createElement('div');
    desc.className = 'hint';
    desc.textContent = '工具调用时 {action} 的取值；改动即时保存，MCP 与插件用 {name} 占位。';

    var list = document.createElement('div');
    list.className = 'line-list';
    toolItems.forEach(function (pair) {
      var key = pair[0];
      var row = document.createElement('div');
      row.className = 'line-item';
      var label = document.createElement('span');
      label.className = 'line-no tool-no';
      label.textContent = pair[1];
      var input = document.createElement('input');
      input.type = 'text';
      input.value = custom[key] || toolDefaults[key] || '';
      input.maxLength = 60;
      input.spellcheck = false;
      input.setAttribute('data-tool-key', key);
      input.addEventListener('input', function () {
        updateToolTitle(details);
        scheduleSave();
      });
      row.appendChild(label);
      row.appendChild(input);
      list.appendChild(row);
    });

    resetBtn.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      resetToolLabels();
      scheduleSave();
      flash('工具动作已恢复默认');
    });

    details.appendChild(summary);
    details.appendChild(desc);
    details.appendChild(list);
    updateToolTitle(details);
    host.appendChild(details);
  }

  function resetAllLineSets() {
    Array.prototype.forEach.call(document.querySelectorAll('#line-sets details'), function (details) {
      if (details.getAttribute('data-category') === 'tool-labels') return;
      var key = details.getAttribute('data-category');
      fillLineList(details, lineDefaults[key] || []);
      updateLineTitle(details);
    });
    resetToolLabels();
    save();
    flash('台词与工具动作已恢复默认');
  }

  // 保存回包时判断台词区是否被服务端规范化过：只在真的变了（截断、丢弃）才重建，
  // 否则重建 textarea 会丢焦点并收起输入法
  function sameLineSets(left, right) {
    var a = left || {};
    var b = right || {};
    var ka = Object.keys(a);
    var kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (var i = 0; i < ka.length; i += 1) {
      var la = a[ka[i]];
      var lb = b[ka[i]];
      if (!Array.isArray(la) || !Array.isArray(lb) || la.length !== lb.length) return false;
      for (var j = 0; j < la.length; j += 1) {
        if (la[j] !== lb[j]) return false;
      }
    }
    return true;
  }

  function sameToolLabels(left, right) {
    var a = left || {};
    var b = right || {};
    var ka = Object.keys(a);
    var kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (var i = 0; i < ka.length; i += 1) {
      if (a[ka[i]] !== b[ka[i]]) return false;
    }
    return true;
  }

  function collectToolLabels() {
    var out = {};
    Array.prototype.forEach.call(document.querySelectorAll('#tool-label-group input[data-tool-key]'), function (input) {
      var key = input.getAttribute('data-tool-key');
      var value = input.value.trim();
      if (value.length === 0 || value === (toolDefaults[key] || '')) return;
      out[key] = value;
    });
    return out;
  }

  function collectLineSets() {
    var out = {};
    Array.prototype.forEach.call(document.querySelectorAll('#line-sets details'), function (details) {
      var key = details.getAttribute('data-category');
      if (key === 'tool-labels') return;
      if (details.querySelector('.line-list') === null) return;
      var lines = lineValues(details);
      var def = lineDefaults[key] || [];
      var same =
        lines.length === def.length &&
        lines.every(function (line, index) {
          return line === def[index];
        });
      if (lines.length > 0 && !same) out[key] = lines;
    });
    return out;
  }

  var currentPalette = 'gem';
  var lastSizePct = null;
  var savedTimer = null;
  var saveTimer = null;

  var SIZE_BASE = { width: 204, height: 196 };

  // 入睡闲置时长档位（分钟），滑块 value 是索引 0-8
  var SLEEP_STEPS = [0.5, 1, 1.5, 2, 3, 5, 10, 20, 30];

  var RANGE_LABELS = {
    'size-pct': function (value) {
      var pct = Number(value);
      return (
        pct +
        '%\n' +
        Math.round((SIZE_BASE.width * pct) / 100) +
        ' × ' +
        Math.round((SIZE_BASE.height * pct) / 100)
      );
    },
    'bubble-size': function (value) {
      return value + '%';
    },
    'bubble-font': function (value) {
      return value + 'px';
    },
    'bob-px': function (value) {
      return value + 'px';
    },
    'bob-sec': function (value) {
      return value + 's';
    },
    tilt: function (value) {
      return value + '°';
    },
    'blink-sec': function (value) {
      return value + 's';
    },
    'blink-jitter': function (value) {
      return value + '%';
    },
    'blink-double': function (value) {
      return value + '%';
    },
    'hold-ms': function (value) {
      return value + 'ms';
    },
    'sleep-min': function (value) {
      var minutes = SLEEP_STEPS[Number(value)];
      if (!(minutes > 0)) return '';
      if (minutes < 1) return Math.round(minutes * 60) + ' 秒';
      if (minutes === 1) return '1 分钟';
      if (minutes === 1.5) return '1 分 30 秒';
      return minutes + ' 分钟';
    },
    'whisper-sec': function (value) {
      var sec = Number(value);
      return sec < 60 ? sec + ' 秒' : '1 分钟';
    }
  };

  function flash(text) {
    var node = el('saved');
    node.textContent = text;
    node.classList.add('on');
    if (savedTimer !== null) clearTimeout(savedTimer);
    savedTimer = setTimeout(function () {
      savedTimer = null;
      node.classList.remove('on');
      node.textContent = '';
    }, 1600);
  }

  function syncRangeLabel(id) {
    var label = el(id + '-value');
    var format = RANGE_LABELS[id];
    if (label === null || format === undefined) return;
    label.textContent = format(el(id).value);
  }

  function renderPalettes() {
    var host = el('palettes');
    host.textContent = '';
    PALETTES.forEach(function (preset) {
      var button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('data-palette', preset.id);
      button.setAttribute('aria-pressed', preset.id === currentPalette ? 'true' : 'false');

      var dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.background = 'linear-gradient(135deg, ' + preset.colors[0] + ', ' + preset.colors[1] + ')';
      button.appendChild(dot);
      button.appendChild(document.createTextNode(preset.name));

      button.addEventListener('click', function () {
        currentPalette = preset.id;
        Array.prototype.forEach.call(host.querySelectorAll('button'), function (node) {
          node.setAttribute('aria-pressed', node.getAttribute('data-palette') === currentPalette ? 'true' : 'false');
        });
        scheduleSave();
      });

      host.appendChild(button);
    });
  }

  function readForm() {
    return {
      enabled: el('en-enabled').checked,
      visibilityPolicy: el('vis-policy').value,
      sizePct: Number(el('size-pct').value),
      palette: currentPalette,
      bubble: {
        sizePct: Number(el('bubble-size').value),
        fontPx: Number(el('bubble-font').value)
      },
      motion: {
        bobPx: Number(el('bob-px').value),
        bobSec: Number(el('bob-sec').value),
        tilt: Number(el('tilt').value)
      },
      blink: {
        sec: Number(el('blink-sec').value),
        jitterPct: Number(el('blink-jitter').value),
        doubleChance: Number(el('blink-double').value) / 100
      },
      behavior: {
        clickSpeak: el('click-speak').checked,
        statusBubble: el('status-bubble').checked,
        edgeHide: el('edge-hide').checked,
        fling: el('fling-enabled').checked,
        lockPos: currentSettings && currentSettings.behavior ? currentSettings.behavior.lockPos === true : false
      },
      lineSets: collectLineSets(),
      toolLabels: collectToolLabels(),
      work: {
        halfEye: el('half-eye').checked,
        scan: el('scan').checked,
        holdMs: Number(el('hold-ms').value)
      },
      whisper: {
        enabled: el('whisper-enabled').checked,
        intervalSec: Number(el('whisper-sec').value)
      },
      sleep: {
        enabled: el('sleep-enabled').checked,
        afterMin: SLEEP_STEPS[Number(el('sleep-min').value)] || 10
      },
      greet: { enabled: el('greet-enabled').checked },
      art: {
        opacity: currentSettings && currentSettings.art ? currentSettings.art.opacity : 1
      },
      performance: {
        grain: el('perf-grain').checked,
        glow: el('perf-glow').checked,
        glitch: el('perf-glitch').checked
      }
    };
  }

  function fill(settings, opts) {
    currentSettings = settings;
    currentPalette = settings.palette;
    lastSizePct = settings.sizePct;
    el('diag-target').textContent =
      Math.round((SIZE_BASE.width * settings.sizePct) / 100) +
      '×' +
      Math.round((SIZE_BASE.height * settings.sizePct) / 100) +
      '（' + settings.sizePct + '%）';
    el('en-enabled').checked = settings.enabled === true;
    el('vis-policy').value = settings.visibilityPolicy;
    el('size-pct').value = String(settings.sizePct);

    el('bob-px').value = String(settings.motion.bobPx);
    el('bob-sec').value = String(settings.motion.bobSec);
    el('tilt').value = String(settings.motion.tilt);

    el('bubble-size').value = String(settings.bubble.sizePct);
    el('bubble-font').value = String(settings.bubble.fontPx);

    el('blink-sec').value = String(settings.blink.sec);
    el('blink-jitter').value = String(settings.blink.jitterPct);
    el('blink-double').value = String(Math.round(settings.blink.doubleChance * 100));

    el('click-speak').checked = settings.behavior.clickSpeak === true;
    el('status-bubble').checked = settings.behavior.statusBubble !== false;
    el('edge-hide').checked = settings.behavior.edgeHide !== false;
    el('fling-enabled').checked = settings.behavior.fling !== false;
    var custom = {};
    var sets = settings.lineSets || {};
    Object.keys(sets).forEach(function (key) {
      custom[key] = sets[key];
    });
    // 老版本的自定义台词（behavior.lines）迁移到 tap 分组显示
    if (!custom.tap) {
      var legacy = settings.behavior ? settings.behavior.lines : null;
      var defTap = lineDefaults.tap || [];
      var sameAsDefault =
        Array.isArray(legacy) &&
        legacy.length === defTap.length &&
        legacy.every(function (line, index) {
          return line === defTap[index];
        });
      if (Array.isArray(legacy) && legacy.length > 0 && !sameAsDefault) custom.tap = legacy;
    }
    if (!(opts && opts.keepLines === true)) buildLineSets(null, custom, settings.toolLabels || {});

    el('half-eye').checked = settings.work.halfEye === true;
    el('scan').checked = settings.work.scan === true;
    el('hold-ms').value = String(settings.work.holdMs);

    el('whisper-enabled').checked = settings.whisper ? settings.whisper.enabled === true : false;
    var whisperChoices = [1, 5, 10, 30, 60];
    var whisperSec = Number(settings.whisper ? settings.whisper.intervalSec : 60);
    var nearest = whisperChoices[0];
    var bestDist = Infinity;
    whisperChoices.forEach(function (choice) {
      var dist = Math.abs(choice - whisperSec);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = choice;
      }
    });
    el('whisper-sec').value = String(nearest);

    el('sleep-enabled').checked = settings.sleep ? settings.sleep.enabled !== false : true;
    var sleepMinutes = settings.sleep ? settings.sleep.afterMin : 10;
    var sleepIndex = 0;
    var sleepBest = Infinity;
    SLEEP_STEPS.forEach(function (step, index) {
      var diff = Math.abs(step - sleepMinutes);
      if (diff < sleepBest) {
        sleepBest = diff;
        sleepIndex = index;
      }
    });
    el('sleep-min').value = String(sleepIndex);
    el('greet-enabled').checked = settings.greet ? settings.greet.enabled !== false : true;
    el('perf-grain').checked = settings.performance.grain === true;
    el('perf-glow').checked = settings.performance.glow === true;
    el('perf-glitch').checked = settings.performance.glitch === true;

    Object.keys(RANGE_LABELS).forEach(syncRangeLabel);
    renderPalettes();
  }

  var EDGE_LABELS = { left: '左', right: '右', top: '上', bottom: '下' };

  function renderPos(petPos, petBox, petEdge, snapCount) {
    var node = el('diag-pos');
    if (node === null) return;
    var base = '未获取';
    if (petPos) base = petPos.x + ', ' + petPos.y + '（' + petPos.width + '×' + petPos.height + '）';
    else if (petBox) base = petBox.x + ', ' + petBox.y + '（来自窗口）';
    var edge = petEdge ? ' · 贴' + (EDGE_LABELS[petEdge] || petEdge) + '边' : '';
    var snaps = snapCount ? ' · 吸附 ' + snapCount + ' 次' : '';
    node.textContent = base + edge + snaps;
  }

  function renderDiag(overlayInfo, metrics) {
    if (overlayInfo === undefined || overlayInfo === null) return;
    el('diag-overlay').textContent = overlayInfo.petId
      ? '本体 ' + overlayInfo.petId + (overlayInfo.bubbleId ? ' / 气泡 ' + overlayInfo.bubbleId : '')
      : '未创建';
    el('diag-error').textContent = overlayInfo.lastError ? String(overlayInfo.lastError) : '无';
    var view = metrics && metrics.viewport;
    el('diag-metrics').textContent = view
      ? view.width + '×' + view.height +
        (metrics.host ? ' / 窗口 ' + metrics.host.width + '×' + metrics.host.height : '') +
        ' / 缩放 ' + metrics.scale
      : '—';
  }

  async function save() {
    if (api === undefined || typeof api.invoke !== 'function') {
      flash('页面桥不可用');
      return;
    }
    try {
      var beforeSize = lastSizePct;
      var beforeLines = collectLineSets();
      var beforeTools = collectToolLabels();
      var result = await api.invoke('config.set', { settings: readForm() });
      if (result && result.settings) {
        var keepLines =
          sameLineSets(beforeLines, result.settings.lineSets) &&
          sameToolLabels(beforeTools, result.settings.toolLabels);
        fill(result.settings, { keepLines: keepLines });
      }
      renderDiag(result ? result.overlay : null, result ? result.metrics : null);
      renderPos(result ? result.petPos : null, result ? result.petBox : null, result ? result.petEdge : null, result ? result.snapCount : 0);
      flash(beforeSize !== null && lastSizePct !== beforeSize ? '尺寸已改，若窗口没变请点重建' : '已保存');
    } catch (error) {
      flash('保存失败');
    }
  }

  function scheduleSave() {
    if (saveTimer !== null) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveTimer = null;
      save();
    }, 250);
  }

  Object.keys(RANGE_LABELS).forEach(function (id) {
    var input = el(id);
    input.addEventListener('input', function () {
      syncRangeLabel(id);
      scheduleSave();
    });
  });

  ['en-enabled', 'vis-policy', 'click-speak', 'status-bubble', 'edge-hide', 'fling-enabled', 'whisper-enabled', 'whisper-sec', 'sleep-enabled', 'greet-enabled', 'half-eye', 'scan', 'perf-grain', 'perf-glow', 'perf-glitch'].forEach(function (id) {
    el(id).addEventListener('change', scheduleSave);
  });


  var GROUP_DEFAULTS = {
    display: { enabled: true, visibilityPolicy: 'always', sizePct: 35 },
    appearance: { palette: 'gem', bobPx: 6, bobSec: 3.6, tilt: 0 },
    bubble: { sizePct: 70, fontPx: 11.5 },
    behavior: {
      blinkSec: 5.2,
      blinkJitter: 40,
      blinkDouble: 22,
      clickSpeak: true,
      statusBubble: true,
      greet: true,
      fling: true,
      edgeHide: true
    },
    sleep: { whisper: false, intervalSec: 60, sleep: true, afterMin: 10 },
    work: { halfEye: true, scan: true, holdMs: 2600 }
  };

  function resetGroup(key) {
    if (key === 'lines') {
      resetAllLineSets();
      return;
    }
    var defaults = GROUP_DEFAULTS[key];
    if (defaults === undefined) return;
    if (key === 'display') {
      el('en-enabled').checked = defaults.enabled;
      el('vis-policy').value = defaults.visibilityPolicy;
      el('size-pct').value = String(defaults.sizePct);
    } else if (key === 'appearance') {
      currentPalette = defaults.palette;
      renderPalettes();
      el('bob-px').value = String(defaults.bobPx);
      el('bob-sec').value = String(defaults.bobSec);
      el('tilt').value = String(defaults.tilt);
    } else if (key === 'bubble') {
      el('bubble-size').value = String(defaults.sizePct);
      el('bubble-font').value = String(defaults.fontPx);
    } else if (key === 'behavior') {
      el('blink-sec').value = String(defaults.blinkSec);
      el('blink-jitter').value = String(defaults.blinkJitter);
      el('blink-double').value = String(defaults.blinkDouble);
      el('click-speak').checked = defaults.clickSpeak;
      el('status-bubble').checked = defaults.statusBubble;
      el('greet-enabled').checked = defaults.greet;
      el('fling-enabled').checked = defaults.fling;
      el('edge-hide').checked = defaults.edgeHide;
    } else if (key === 'sleep') {
      el('whisper-enabled').checked = defaults.whisper;
      el('whisper-sec').value = String(defaults.intervalSec);
      el('sleep-enabled').checked = defaults.sleep;
      var sleepIndex = SLEEP_STEPS.indexOf(defaults.afterMin);
      el('sleep-min').value = String(sleepIndex >= 0 ? sleepIndex : 0);
    } else if (key === 'work') {
      el('half-eye').checked = defaults.halfEye;
      el('scan').checked = defaults.scan;
      el('hold-ms').value = String(defaults.holdMs);
    }
    Object.keys(RANGE_LABELS).forEach(syncRangeLabel);
    save();
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-reset]'), function (button) {
    button.addEventListener('click', function () {
      resetGroup(button.getAttribute('data-reset'));
    });
  });

  var resetArmed = false;
  var resetTimer = null;

  function disarmReset() {
    resetArmed = false;
    if (resetTimer !== null) {
      clearTimeout(resetTimer);
      resetTimer = null;
    }
    var button = el('btn-reset');
    button.classList.remove('danger-armed');
    button.textContent = '重置全部数据';
  }

  el('btn-reset').addEventListener('click', async function () {
    var button = el('btn-reset');
    if (!resetArmed) {
      resetArmed = true;
      button.classList.add('danger-armed');
      button.textContent = '再点一次确认：重置全部数据';
      resetTimer = setTimeout(disarmReset, 4000);
      return;
    }
    disarmReset();
    // 重置前先丢掉待保存的旧表单值，否则会把重置后的尺寸又写回去
    if (saveTimer !== null) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try {
      var result = await api.invoke('config.reset', {});
      if (result && result.settings) fill(result.settings);
      renderDiag(result ? result.overlay : null, result ? result.metrics : null);
      renderPos(result ? result.petPos : null, result ? result.petBox : null, result ? result.petEdge : null, result ? result.snapCount : 0);
      flash(result && result.ok ? '已重置全部数据' : '已重置，窗口待重建');
    } catch (error) {
      flash('重置失败');
    }
  });

  el('btn-refresh').addEventListener('click', async function () {
    if (saveTimer !== null) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try {
      var data = await api.invoke('config.get', {});
      if (data && data.settings) fill(data.settings);
      renderDiag(data ? data.overlay : null, data ? data.metrics : null);
      renderPos(data ? data.petPos : null, data ? data.petBox : null, data ? data.petEdge : null, data ? data.snapCount : 0);
      flash('已刷新');
    } catch (error) {
      flash('刷新失败');
    }
  });

  var linesSearchOpen = null;

  function matchesLineRow(row, query) {
    if (row.textContent.toLowerCase().indexOf(query) >= 0) return true;
    var input = row.querySelector('input');
    return input !== null && input.value.toLowerCase().indexOf(query) >= 0;
  }

  function applyLinesFilter() {
    var input = el('lines-search');
    var host = el('line-sets');
    if (input === null || host === null) return;
    var query = input.value.trim().toLowerCase();
    var empty = el('lines-empty');
    if (query.length === 0) {
      Array.prototype.forEach.call(host.querySelectorAll('details[data-category]'), function (details) {
        details.hidden = false;
        Array.prototype.forEach.call(details.querySelectorAll('.line-item'), function (row) {
          row.hidden = false;
        });
      });
      Array.prototype.forEach.call(host.querySelectorAll('.line-group-title'), function (heading) {
        heading.hidden = false;
      });
      if (linesSearchOpen !== null) {
        Array.prototype.forEach.call(host.querySelectorAll('details[data-category]'), function (details) {
          details.open = linesSearchOpen[details.getAttribute('data-category')] === true;
        });
        linesSearchOpen = null;
      }
      if (empty !== null) empty.hidden = true;
      return;
    }
    if (linesSearchOpen === null) {
      linesSearchOpen = {};
      Array.prototype.forEach.call(host.querySelectorAll('details[data-category][open]'), function (details) {
        linesSearchOpen[details.getAttribute('data-category')] = true;
      });
    }
    var anyVisible = false;
    var heading = null;
    var headingVisible = false;
    Array.prototype.forEach.call(host.childNodes, function (node) {
      if (node.nodeType !== 1) return;
      if (node.classList.contains('line-group-title')) {
        if (heading !== null) heading.hidden = !headingVisible;
        heading = node;
        headingVisible = false;
        return;
      }
      if (node.tagName !== 'DETAILS') return;
      var title = node.querySelector('.line-title');
      var titleHit = title !== null && title.textContent.toLowerCase().indexOf(query) >= 0;
      var rowHit = false;
      Array.prototype.forEach.call(node.querySelectorAll('.line-item'), function (row) {
        var hit = titleHit || matchesLineRow(row, query);
        row.hidden = !hit;
        if (hit) rowHit = true;
      });
      var visible = titleHit || rowHit;
      node.hidden = !visible;
      node.open = visible;
      if (visible) {
        headingVisible = true;
        anyVisible = true;
      }
    });
    if (heading !== null) heading.hidden = !headingVisible;
    if (empty !== null) empty.hidden = anyVisible;
  }

  function searchEntries() {
    var entries = [];
    Array.prototype.forEach.call(document.querySelectorAll('details.group'), function (group) {
      var titleNode = group.querySelector('.group-title');
      var title = titleNode ? titleNode.textContent : '';
      Array.prototype.forEach.call(group.querySelectorAll('.row'), function (row) {
        if (row.closest('#line-sets') !== null) return;
        var labelNode = row.querySelector('.label');
        if (labelNode === null) return;
        var text = labelNode.textContent.replace(/\s+/g, ' ').trim();
        if (text.length === 0) return;
        entries.push({ group: group, target: row, title: title, label: text });
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('#line-sets details[data-category]'), function (details) {
      var labelNode = details.querySelector('.line-title');
      entries.push({
        group: details.closest('details.group'),
        target: details,
        title: '台词库',
        label: labelNode ? labelNode.textContent : '台词'
      });
    });
    return entries;
  }

  function focusEntry(entry) {
    if (entry.group !== null) entry.group.open = true;
    if (entry.target.tagName === 'DETAILS') entry.target.open = true;
    entry.target.scrollIntoView({ block: 'center' });
    entry.target.classList.remove('is-target');
    void entry.target.offsetWidth;
    entry.target.classList.add('is-target');
    setTimeout(function () {
      entry.target.classList.remove('is-target');
    }, 1700);
  }

  function renderSearch() {
    var input = el('settings-search');
    var host = el('search-results');
    if (input === null || host === null) return;
    var query = input.value.trim().toLowerCase();
    host.textContent = '';
    var hint = document.createElement('div');
    hint.className = 'search-empty';
    if (query.length === 0) {
      hint.textContent = '输入关键词定位到对应分类里的设置项。';
      host.appendChild(hint);
      return;
    }
    var matched = searchEntries()
      .filter(function (entry) {
        return entry.label.toLowerCase().indexOf(query) >= 0 || entry.title.toLowerCase().indexOf(query) >= 0;
      })
      .slice(0, 12);
    if (matched.length === 0) {
      hint.textContent = '没有找到相关设置。';
      host.appendChild(hint);
      return;
    }
    matched.forEach(function (entry) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'search-item';
      var tag = document.createElement('span');
      tag.className = 'search-group';
      tag.textContent = entry.title;
      button.appendChild(tag);
      button.appendChild(document.createTextNode(entry.label));
      button.addEventListener('click', function () {
        focusEntry(entry);
      });
      host.appendChild(button);
    });
  }

  el('settings-search').addEventListener('input', renderSearch);

  var linesSearchInput = el('lines-search');
  if (linesSearchInput !== null) linesSearchInput.addEventListener('input', applyLinesFilter);

  el('btn-recreate').addEventListener('click', async function () {
    try {
      var result = await api.invoke('overlay.recreate', {});
      renderDiag(result ? result.overlay : null, result ? result.metrics : null);
      renderPos(result ? result.petPos : null, result ? result.petBox : null, result ? result.petEdge : null, result ? result.snapCount : 0);
      flash(
        result && result.ok
          ? '已重建'
          : '重建失败' + (result && result.error ? '：' + result.error : '')
      );
    } catch (error) {
      flash('重建失败');
    }
  });

  (async function boot() {
    if (api === undefined || typeof api.invoke !== 'function') {
      el('saved').textContent = '页面桥不可用';
      return;
    }
    try {
      var data = await api.invoke('config.get', {});
      toolDefaults = data.toolDefaults || {};
      toolItems = Array.isArray(data.toolItems) ? data.toolItems : [];
      buildLineSets(
        data.lineDefaults,
        (data.settings && data.settings.lineSets) || {},
        (data.settings && data.settings.toolLabels) || {}
      );
      fill(data.settings);
      renderDiag(data.overlay, data.metrics);
      renderPos(data.petPos, data.petBox, data.petEdge, data.snapCount);
    } catch (error) {
      el('saved').textContent = '无法读取设置';
    }
  })();
})();
