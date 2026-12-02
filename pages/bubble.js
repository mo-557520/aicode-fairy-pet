(function () {
  'use strict';

  // 宽度基准 156；高度按台词行数测量，窗口尺寸由页面自己下发
  var BASE_WIDTH = 156;
  var TAIL_GAP = 8;
  var DEFAULT_FONT = 11.5;
  var DEFAULT_SIZE_PCT = 70;

  var wrap = document.getElementById('wrap');
  var root = document.getElementById('bubble');
  var say = root.querySelector('.say');
  var sayText = root.querySelector('.say-text');
  var overlayApi = window.aicode && window.aicode.overlay ? window.aicode.overlay : null;

  var hideTimer = null;
  var disposed = false;
  var wrapHeight = 94;

  function post(payload) {
    if (overlayApi === null) return;
    try {
      overlayApi.postMessage(payload);
    } catch (error) {}
  }

  function syncScale() {
    if (wrap === null) return;
    var width = document.documentElement.clientWidth || window.innerWidth || 0;
    var height = document.documentElement.clientHeight || window.innerHeight || 0;
    if (!(width > 0)) return;
    var scale = width / BASE_WIDTH;
    var offsetY = Math.max(0, (height - wrapHeight * scale) / 2);
    wrap.style.transform = 'translate(0px, ' + offsetY + 'px) scale(' + scale + ')';
  }

  function show(message) {
    if (say === null) return;
    var wasVisible = say.classList.contains('on');
    sayText.textContent = String(message.text === undefined || message.text === null ? '' : message.text);
    var fontPx = Number(message.fontPx);
    say.style.setProperty('--say-font', (fontPx > 0 ? fontPx : DEFAULT_FONT) + 'px');
    var tail = message.tail;
    say.classList.toggle('state', message.mode === 'state');
    say.classList.toggle('tail-top', tail === 'top');
    // 已经显示时只更新内容，不重播淡入：状态气泡每秒刷新，否则会每秒闪一下
    if (!wasVisible) say.classList.remove('on');

    // 在基准像素下测量：内容宽度固定，不受窗口缩放影响
    wrapHeight = (say.offsetHeight || 0) + TAIL_GAP;
    wrap.style.height = wrapHeight + 'px';

    var sizePct = Number(message.sizePct);
    if (!(sizePct > 0)) sizePct = DEFAULT_SIZE_PCT;
    var winW = Math.round((BASE_WIDTH * sizePct) / 100);
    var winH = Math.round(wrapHeight * (winW / BASE_WIDTH));

    var x = message.pos ? Number(message.pos.x) || 0 : 0;
    var y = message.pos ? Number(message.pos.y) || 0 : 0;
    var anchor = message.anchor;
    if (anchor && typeof anchor === 'object') {
      var anchorY = Number(anchor.y) || 0;
      var anchorH = Number(anchor.height) || 0;
      if (tail === 'top') y = anchorY + anchorH;
      else if (tail === 'bottom') y = anchorY - winH;
      else y = anchorY + (anchorH - winH) / 2;
    }

    // 先按目标尺寸摆好缩放与位置（不依赖 resize 回包后的视口宽度），再淡入
    var showScale = winW / BASE_WIDTH;
    var showOffsetY = Math.max(0, (winH - wrapHeight * showScale) / 2);
    wrap.style.transform = 'translate(0px, ' + showOffsetY + 'px) scale(' + showScale + ')';

    // resize 只改尺寸（宿主对已显示窗口的坐标参数不可靠），位置用 self() + moveBy 补
    var resized =
      overlayApi !== null && typeof overlayApi.resize === 'function'
        ? overlayApi.resize(winW, winH)
        : Promise.resolve();
    Promise.resolve(resized)
      .catch(function () {})
      .then(function () {
        return new Promise(function (resolve) {
          setTimeout(resolve, 80);
        });
      })
      .then(function () {
        return settleWindow(Math.round(x), Math.round(y));
      })
      .then(function () {
        if (!wasVisible) say.classList.add('on');
      });

    if (hideTimer !== null) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
    var holdMs = Number(message.holdMs) || 0;
    if (holdMs > 0) {
      hideTimer = setTimeout(function () {
        hideTimer = null;
        hide();
      }, holdMs);
    }
  }

  function settleWindow(targetX, targetY) {
    if (
      overlayApi === null ||
      typeof overlayApi.self !== 'function' ||
      typeof overlayApi.moveBy !== 'function'
    ) {
      return Promise.resolve();
    }
    return Promise.resolve(overlayApi.self())
      .then(function (cur) {
        if (!cur) return;
        var curX = Math.round(Number(cur.x) || 0);
        var curY = Math.round(Number(cur.y) || 0);
        var dx = targetX - curX;
        var dy = targetY - curY;
        if (dx === 0 && dy === 0) return;
        post({
          type: 'bubble.diag',
          diag: { wantX: targetX, wantY: targetY, curX: curX, curY: curY, dx: dx, dy: dy }
        });
        overlayApi.moveBy(dx, dy);
      })
      .catch(function () {});
  }

  function hide() {
    if (say === null) return;
    say.classList.remove('on');
    say.classList.remove('state');
    say.classList.remove('tail-top');
    if (hideTimer !== null) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
  }

  function applyTheme(body) {
    if (typeof body !== 'string' || body.length === 0) return;
    root.style.setProperty('--fairy-body', body);
  }

  function handleMessage(message) {
    if (message === null || typeof message !== 'object') return;
    switch (message.type) {
      case 'bubble.show':
        show(message);
        break;
      case 'bubble.hide':
        hide();
        break;
      case 'bubble.theme':
        applyTheme(message.body);
        break;
      case 'resize':
        syncScale();
        break;
      case 'appState':
        if (message.foreground !== true) hide();
        break;
      default:
        break;
    }
  }

  if (overlayApi !== null && typeof overlayApi.onMessage === 'function') {
    overlayApi.onMessage(handleMessage);
  }

  syncScale();
  window.addEventListener('resize', syncScale);
  window.addEventListener('beforeunload', function () {
    disposed = true;
    if (hideTimer !== null) clearTimeout(hideTimer);
  });

  post({ type: 'bubble.ready' });
})();
