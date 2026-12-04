(function () {
  'use strict';

  var PALETTES = [
    { id: 'gem', name: '宝石蓝', colors: ['#2b46c8', '#3481cd'] },
    { id: 'sakura', name: '樱粉', colors: ['#cf6b93', '#e081a6'] },
    { id: 'celadon', name: '青瓷', colors: ['#6fa495', '#7fb3a4'] },
    { id: 'amber', name: '琥珀金', colors: ['#d99b22', '#e6ac3c'] },
    { id: 'mono', name: '灰白', colors: ['#8a93a3', '#9aa4b5'] },
    { id: 'crimson', name: '绯红', colors: ['#c22f3b', '#d94a56'] }
  ];

  var EDGE_LABELS = { left: '左边', right: '右边', top: '顶部', bottom: '底部' };

  var el = function (id) {
    return document.getElementById(id);
  };

  var dragbar = el('dragbar');
  var status = el('status');
  var clock = el('clock');
  var timerPicker = el('timer-picker');
  var timerRun = el('timer-run');
  var ringProgress = el('ring-progress');
  var ringTime = el('ring-time');
  var ringLabel = el('ring-label');
  var pauseBtn = el('timer-pause');
  var wheelHour = el('wheel-hour');
  var wheelMinute = el('wheel-minute');
  var wheelSecond = el('wheel-second');
  var paletteList = el('palette-list');
  var petBtn = el('toggle-pet');
  var overlayApi = window.aicode && window.aicode.overlay ? window.aicode.overlay : null;

  var settings = null;
  var run = { running: false, phase: '', action: '', elapsedSec: 0, tools: 0, sleeping: false };
  var version = (function () {
    try {
      var ctx = window.aicode && typeof window.aicode.context === 'function' ? window.aicode.context() : null;
      return ctx && typeof ctx.version === 'string' ? ctx.version : '';
    } catch (error) {
      return '';
    }
  })();
  var petPos = null;
  var petEdge = null;
  var snapCount = 0;
  var petVisible = true;
  var currentPalette = 'gem';
  var timerSeconds = 600;
  var timerEnd = 0;
  var timerRunning = false;
  var timerPaused = false;
  var timerPausedMs = 0;
  var timerTotalMs = 0;
  var wheelSelection = { hour: 0, minute: 10, second: 0 };
  var wheelRestoring = false;
  var wheelTouched = false;
  var tickTimer = null;

  function post(payload) {
    if (overlayApi === null) return;
    try {
      overlayApi.postMessage(payload);
    } catch (error) {}
  }

  function syncDragRegion() {
    if (overlayApi === null || typeof overlayApi.setDragRegion !== 'function' || dragbar === null) return;
    var box = dragbar.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return;
    try {
      overlayApi.setDragRegion({ left: box.left, top: box.top, width: box.width, height: box.height });
    } catch (error) {}
  }

  function setView(name) {
    ['main', 'timer', 'appearance', 'behavior', 'more'].forEach(function (view) {
      var node = el('view-' + view);
      if (node !== null) node.classList.toggle('hidden', view !== name);
    });
    if (name === 'timer') {
      requestAnimationFrame(function () {
        requestAnimationFrame(restoreWheels);
      });
    }
    syncDragRegion();
  }

  var statusTimer = null;

  function setStatus(text) {
    if (typeof text !== 'string' || text.length === 0) return;
    status.textContent = text;
    status.classList.add('on');
    if (statusTimer !== null) clearTimeout(statusTimer);
    statusTimer = setTimeout(function () {
      statusTimer = null;
      status.classList.remove('on');
    }, 3000);
  }

  function formatClock(ms) {
    var total = Math.max(0, Math.round(ms / 1000));
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    var mm = (m < 10 ? '0' : '') + m;
    var ss = (s < 10 ? '0' : '') + s;
    return h > 0 ? (h < 10 ? '0' : '') + h + ':' + mm + ':' + ss : mm + ':' + ss;
  }

  function formatElapsed(sec) {
    var total = Math.max(0, Math.round(Number(sec) || 0));
    if (total < 60) return total + ' 秒';
    var m = Math.floor(total / 60);
    var s = total % 60;
    return s === 0 ? m + ' 分' : m + ' 分 ' + s + ' 秒';
  }

  function setTimerMode(mode) {
    if (timerPicker !== null) timerPicker.classList.toggle('hidden', mode !== 'picker');
    if (timerRun !== null) timerRun.classList.toggle('hidden', mode !== 'run');
    if (mode === 'picker') {
      requestAnimationFrame(function () {
        requestAnimationFrame(restoreWheels);
      });
    }
  }

  function renderPauseButton() {
    if (pauseBtn !== null) pauseBtn.textContent = timerPaused ? '继续' : '暂停';
  }

  function timerLeft() {
    if (!timerRunning) return timerSeconds * 1000;
    if (timerPaused) return timerPausedMs;
    return Math.max(0, timerEnd - Date.now());
  }

  function renderRing(left) {
    if (ringTime !== null) ringTime.textContent = formatClock(left);
    if (ringLabel !== null) ringLabel.textContent = timerPaused ? '已暂停' : '倒计时';
    if (timerRun !== null) timerRun.classList.toggle('paused', timerPaused);
    if (ringProgress !== null) {
      var total = timerTotalMs > 0 ? timerTotalMs : left;
      var fraction = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
      var circumference = 2 * Math.PI * 52;
      ringProgress.style.strokeDashoffset = String(circumference * (1 - fraction));
    }
  }

  function tick() {
    var left = timerLeft();
    clock.textContent = formatClock(left);
    if (timerRunning) renderRing(left);
  }

  function startTick() {
    if (tickTimer !== null) return;
    tickTimer = setInterval(tick, 500);
  }

  function phaseText() {
    if (run.sleeping) return '睡眠中';
    if (!run.running) return '空闲';
    if (run.phase === 'waiting') return run.action || '等待您的选择';
    if (run.phase === 'tool') return run.action || '正在调用工具';
    if (run.phase === 'retry') return '服务端错误，正在重试';
    if (run.phase === 'done') return '思考完成';
    return '正在思考';
  }

  function renderRun() {
    var state = el('run-state');
    state.textContent = phaseText();
    state.classList.toggle('is-error', run.running && run.phase === 'retry');
    el('run-meta').textContent = run.running
      ? '总用时 ' + formatElapsed(run.elapsedSec) + ' · 工具 ' + run.tools + ' 次'
      : '长按打开，点一下或拖动我';
    el('btn-stop').hidden = !run.running;
  }

  function isOn(key) {
    if (settings === null) return false;
    var behavior = settings.behavior || {};
    if (key === 'clickSpeak') return behavior.clickSpeak !== false;
    if (key === 'statusBubble') return behavior.statusBubble !== false;
    if (key === 'timerBubble') return behavior.timerBubble === true;
    if (key === 'edgeHide') return behavior.edgeHide !== false;
    if (key === 'fling') return behavior.fling !== false;
    if (key === 'lockPos') return behavior.lockPos === true;
    if (key === 'whisper') return settings.whisper ? settings.whisper.enabled === true : false;
    if (key === 'sleep') return settings.sleep ? settings.sleep.enabled !== false : false;
    return false;
  }

  function togglePatch(key) {
    if (settings === null) return null;
    var behavior = settings.behavior || {};
    var on = isOn(key);
    if (
      key === 'clickSpeak' ||
      key === 'statusBubble' ||
      key === 'timerBubble' ||
      key === 'edgeHide' ||
      key === 'fling' ||
      key === 'lockPos'
    ) {
      var next = {};
      next[key] = !on;
      return { behavior: Object.assign({}, behavior, next) };
    }
    if (key === 'whisper') {
      return { whisper: Object.assign({}, settings.whisper, { enabled: !on }) };
    }
    if (key === 'sleep') {
      return { sleep: Object.assign({}, settings.sleep, { enabled: !on }) };
    }
    return null;
  }

  function patchSettings(part) {
    if (part !== null) post({ type: 'tool.set', patch: part });
  }

  function renderSwitches() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-key]'), function (btn) {
      btn.setAttribute('aria-pressed', isOn(btn.getAttribute('data-key')) ? 'true' : 'false');
    });
  }

  function renderPalette() {
    if (paletteList === null) return;
    paletteList.textContent = '';
    PALETTES.forEach(function (preset) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', preset.id === currentPalette ? 'true' : 'false');
      btn.title = preset.name;
      btn.style.background = 'linear-gradient(135deg,' + preset.colors[0] + ',' + preset.colors[1] + ')';
      btn.addEventListener('click', function () {
        post({ type: 'tool.palette', name: preset.id });
      });
      paletteList.appendChild(btn);
    });
  }

  function renderAppearance() {
    if (settings === null) return;
    var bubble = settings.bubble || { sizePct: 70, fontPx: 11.5 };
    var art = settings.art || { opacity: 1 };
    el('set-size').value = String(Number(settings.sizePct) || 35);
    el('set-size-val').textContent = (Number(settings.sizePct) || 35) + '%';
    el('set-bubble-size').value = String(Number(bubble.sizePct) || 70);
    el('set-bubble-size-val').textContent = (Number(bubble.sizePct) || 70) + '%';
    el('set-bubble-font').value = String(Number(bubble.fontPx) || 11.5);
    el('set-bubble-font-val').textContent = String(Number(bubble.fontPx) || 11.5);
    var opacity = Math.round((Number(art.opacity) || 1) * 100);
    el('set-art-opacity').value = String(opacity);
    el('set-art-opacity-val').textContent = opacity + '%';
    renderPalette();
  }

  function renderPetButton() {
    if (petBtn !== null) petBtn.textContent = petVisible ? '隐藏桌宠' : '显示桌宠';
  }

  function renderFooter() {
    el('version').textContent = version ? 'v' + version : '';
    el('about-info').textContent = 'Fairy 桌宠 · ' + (version ? 'v' + version : '—');
  }

  function renderPos() {
    var node = el('pos-info');
    if (node === null) return;
    if (petPos === null || typeof petPos !== 'object') {
      node.textContent = '位置：未获取';
      return;
    }
    var edgeText = petEdge && EDGE_LABELS[petEdge] ? ' · 贴' + EDGE_LABELS[petEdge] : '';
    var snapText = snapCount > 0 ? ' · 吸附 ' + snapCount + ' 次' : '';
    node.textContent = '位置：' + Math.round(Number(petPos.x) || 0) + ', ' + Math.round(Number(petPos.y) || 0) + edgeText + snapText;
  }

  function renderAll() {
    renderRun();
    renderSwitches();
    renderAppearance();
    renderPetButton();
    renderFooter();
    renderPos();
  }

  function applyState(message) {
    if (message.settings !== undefined && message.settings !== null) settings = message.settings;
    if (message.run !== undefined && message.run !== null) run = message.run;
    if (typeof message.version === 'string') version = message.version;
    if (typeof message.palette === 'string' && message.palette.length > 0) currentPalette = message.palette;
    if (typeof message.petVisible === 'boolean') petVisible = message.petVisible;
    if (message.pos !== undefined) petPos = message.pos;
    if (message.edge !== undefined) petEdge = message.edge;
    if (typeof message.snaps === 'number') snapCount = message.snaps;
    if (message.timerActive === true) {
      var minutes = Number(message.timerMinutes) > 0 ? Number(message.timerMinutes) : timerSeconds / 60;
      var leftMs = minutes * 60 * 1000;
      timerRunning = true;
      timerTotalMs = Math.max(timerTotalMs, leftMs);
      if (message.timerPaused === true) {
        timerPaused = true;
        timerPausedMs = leftMs;
        timerEnd = 0;
      } else if (!timerPaused && timerEnd === 0) {
        timerEnd = Date.now() + leftMs;
      }
      setTimerMode('run');
      renderPauseButton();
      tick();
    } else if (message.timerActive === false) {
      timerEnd = 0;
      timerRunning = false;
      timerPaused = false;
      timerPausedMs = 0;
      timerTotalMs = 0;
      setTimerMode('picker');
      tick();
    }
    renderAll();
  }

  function handleMessage(message) {
    if (message === null || typeof message !== 'object') return;
    switch (message.type) {
      case 'tool.state':
        applyState(message);
        break;
      case 'tool.run':
        if (message.run) {
          run = message.run;
          renderRun();
        }
        break;
      case 'tool.toast':
        if (typeof message.text === 'string') setStatus(message.text);
        break;
      case 'chat.open':
        document.body.classList.remove('is-pending');
        setView('main');
        break;
      case 'chat.hide':
        document.body.classList.add('is-pending');
        break;
      case 'resize':
        syncDragRegion();
        break;
      default:
        break;
    }
  }

  if (overlayApi !== null && typeof overlayApi.onMessage === 'function') {
    overlayApi.onMessage(handleMessage);
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-go]'), function (btn) {
    btn.addEventListener('click', function () {
      setView(btn.getAttribute('data-go'));
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-back]'), function (btn) {
    btn.addEventListener('click', function () {
      setView(btn.getAttribute('data-back'));
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-act]'), function (btn) {
    btn.addEventListener('click', function () {
      var act = btn.getAttribute('data-act');
      if (act === 'say') post({ type: 'tool.say' });
      else if (act === 'palette') post({ type: 'tool.palette' });
      else if (act === 'resetpos') post({ type: 'tool.resetpos' });
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-key]'), function (btn) {
    btn.addEventListener('click', function () {
      patchSettings(togglePatch(btn.getAttribute('data-key')));
    });
  });

  el('btn-stop').addEventListener('click', function () {
    post({ type: 'tool.stop' });
  });
  el('btn-hide').addEventListener('click', function () {
    post({ type: 'tool.visible', visible: false });
  });
  el('open-settings').addEventListener('click', function () {
    setStatus('设置 → 插件 → Fairy 桌宠 → 设置页');
  });

  function wheelRow() {
    var probe = wheelHour === null ? null : wheelHour.querySelector('.wheel-item');
    var height = probe === null ? 0 : probe.getBoundingClientRect().height;
    return height > 0 ? height : 34;
  }

  function wheelKey(wheel) {
    if (wheel === wheelHour) return 'hour';
    if (wheel === wheelMinute) return 'minute';
    return 'second';
  }

  function applyWheel(wheel, index) {
    if (wheel === null) return;
    var max = Number(wheel.getAttribute('data-max'));
    var value = Math.max(0, Math.min(max, Number(index) || 0));
    wheel.scrollTop = value * wheelRow();
    markWheel(wheel);
  }

  function restoreWheels() {
    wheelRestoring = true;
    applyWheel(wheelHour, wheelSelection.hour);
    applyWheel(wheelMinute, wheelSelection.minute);
    applyWheel(wheelSecond, wheelSelection.second);
    setTimeout(function () {
      wheelRestoring = false;
      syncTimerFromWheels();
    }, 160);
  }

  function wheelValue(wheel) {
    if (wheel === null) return 0;
    var max = Number(wheel.getAttribute('data-max'));
    var index = Math.round(wheel.scrollTop / wheelRow());
    if (!isFinite(index)) index = 0;
    return Math.max(0, Math.min(max, index));
  }

  function syncTimerFromWheels() {
    timerSeconds = wheelSelection.hour * 3600 + wheelSelection.minute * 60 + wheelSelection.second;
    if (timerEnd === 0) tick();
  }

  function markWheel(wheel) {
    if (wheel === null) return;
    var index = wheelValue(wheel);
    wheel._index = index;
    var items = wheel.querySelectorAll('.wheel-item');
    Array.prototype.forEach.call(items, function (node, i) {
      node.classList.toggle('is-sel', i === index);
    });
  }

  function buildWheel(wheel) {
    if (wheel === null) return;
    var max = Number(wheel.getAttribute('data-max'));
    var top = document.createElement('div');
    top.className = 'wheel-spacer';
    wheel.appendChild(top);
    for (var i = 0; i <= max; i += 1) {
      var item = document.createElement('div');
      item.className = 'wheel-item';
      item.textContent = (i < 10 ? '0' : '') + i;
      wheel.appendChild(item);
    }
    var bottom = document.createElement('div');
    bottom.className = 'wheel-spacer';
    wheel.appendChild(bottom);
    var pending = false;
    wheel.addEventListener('pointerdown', function () {
      wheelTouched = true;
    });
    wheel.addEventListener(
      'touchstart',
      function () {
        wheelTouched = true;
      },
      { passive: true }
    );
    wheel.addEventListener(
      'scroll',
      function () {
        if (pending) return;
        pending = true;
        requestAnimationFrame(function () {
          pending = false;
          markWheel(wheel);
          if (wheelTouched && !wheelRestoring) wheelSelection[wheelKey(wheel)] = wheelValue(wheel);
          syncTimerFromWheels();
        });
      },
      { passive: true }
    );
    markWheel(wheel);
  }

  function setWheel(wheel, value) {
    if (wheel === null) return;
    var max = Number(wheel.getAttribute('data-max'));
    var index = Math.max(0, Math.min(max, Number(value) || 0));
    wheelSelection[wheelKey(wheel)] = index;
    wheel.scrollTop = index * wheelRow();
    markWheel(wheel);
  }

  buildWheel(wheelHour);
  buildWheel(wheelMinute);
  buildWheel(wheelSecond);
  wheelRestoring = true;
  setWheel(wheelHour, 0);
  setWheel(wheelMinute, 10);
  setWheel(wheelSecond, 0);
  timerSeconds = 600;
  tick();
  setTimeout(function () {
    wheelRestoring = false;
    restoreWheels();
  }, 200);

  el('timer-start').addEventListener('click', function () {
    syncTimerFromWheels();
    if (timerSeconds <= 0) {
      setStatus('先把时间拨到 0 以上');
      return;
    }
    timerTotalMs = timerSeconds * 1000;
    timerRunning = true;
    timerPaused = false;
    timerPausedMs = 0;
    timerEnd = Date.now() + timerTotalMs;
    setTimerMode('run');
    renderPauseButton();
    tick();
    post({ type: 'tool.timer', seconds: timerSeconds });
  });
  el('timer-reset').addEventListener('click', function () {
    setWheel(wheelHour, 0);
    setWheel(wheelMinute, 0);
    setWheel(wheelSecond, 0);
    timerSeconds = 0;
    tick();
  });
  el('timer-pause').addEventListener('click', function () {
    if (!timerRunning) return;
    if (timerPaused) {
      timerEnd = Date.now() + timerPausedMs;
      timerPaused = false;
      post({ type: 'tool.timerControl', action: 'resume' });
    } else {
      timerPausedMs = Math.max(0, timerEnd - Date.now());
      timerPaused = true;
      timerEnd = 0;
      post({ type: 'tool.timerControl', action: 'pause' });
    }
    renderPauseButton();
    tick();
  });
  el('timer-close').addEventListener('click', function () {
    timerRunning = false;
    timerPaused = false;
    timerPausedMs = 0;
    timerTotalMs = 0;
    timerEnd = 0;
    setTimerMode('picker');
    tick();
    post({ type: 'tool.timerControl', action: 'cancel' });
  });

  petBtn.addEventListener('click', function () {
    post({ type: 'tool.visible', visible: !petVisible });
  });

  function bindSlider(id, labelId, format, apply) {
    var input = el(id);
    var label = el(labelId);
    input.addEventListener('input', function () {
      label.textContent = format(Number(input.value));
    });
    input.addEventListener('change', function () {
      patchSettings(apply(Number(input.value)));
    });
  }

  bindSlider(
    'set-size',
    'set-size-val',
    function (value) {
      return value + '%';
    },
    function (value) {
      return { sizePct: value };
    }
  );
  bindSlider(
    'set-bubble-size',
    'set-bubble-size-val',
    function (value) {
      return value + '%';
    },
    function (value) {
      return { bubble: Object.assign({}, settings ? settings.bubble : {}, { sizePct: value }) };
    }
  );
  bindSlider(
    'set-bubble-font',
    'set-bubble-font-val',
    function (value) {
      return String(value);
    },
    function (value) {
      return { bubble: Object.assign({}, settings ? settings.bubble : {}, { fontPx: value }) };
    }
  );
  bindSlider(
    'set-art-opacity',
    'set-art-opacity-val',
    function (value) {
      return value + '%';
    },
    function (value) {
      return { art: Object.assign({}, settings ? settings.art : {}, { opacity: value / 100 }) };
    }
  );

  el('close').addEventListener('click', function () {
    post({ type: 'chat.close' });
  });

  // 右下角拖动改大小
  var handle = el('resize');
  var dragState = null;
  var lastResize = 0;
  handle.addEventListener('pointerdown', function (event) {
    event.preventDefault();
    dragState = {
      x: event.clientX,
      y: event.clientY,
      w: document.documentElement.clientWidth || 0,
      h: document.documentElement.clientHeight || 0
    };
    try {
      handle.setPointerCapture(event.pointerId);
    } catch (error) {}
  });
  handle.addEventListener('pointermove', function (event) {
    if (dragState === null || overlayApi === null || typeof overlayApi.resize !== 'function') return;
    var now = Date.now();
    if (now - lastResize < 60) return;
    lastResize = now;
    var width = Math.max(260, Math.min(420, dragState.w + (event.clientX - dragState.x)));
    var height = Math.max(240, Math.min(520, dragState.h + (event.clientY - dragState.y)));
    try {
      overlayApi.resize(Math.round(width), Math.round(height));
    } catch (error) {}
  });
  handle.addEventListener('pointerup', function () {
    dragState = null;
  });
  handle.addEventListener('pointercancel', function () {
    dragState = null;
  });

  renderAll();
  tick();
  syncDragRegion();
  startTick();
  setView('main');
  window.addEventListener('resize', function () {
    syncDragRegion();
    requestAnimationFrame(function () {
      [wheelHour, wheelMinute, wheelSecond].forEach(function (wheel) {
        if (wheel === null) return;
        var index = typeof wheel._index === 'number' ? wheel._index : 0;
        wheel.scrollTop = index * wheelRow();
        markWheel(wheel);
      });
      syncTimerFromWheels();
    });
  });

  post({ type: 'chat.ready' });
})();
