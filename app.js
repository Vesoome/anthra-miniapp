(function () {
  'use strict';

  var LS_SNOW = 'anthra.snow';
  var LS_TERMS = 'anthra.terms';
  var SUPPORT_URL = 'https://t.me/anthravpnbot';

  function lsGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function lsSet(key, val) {
    try { window.localStorage.setItem(key, val); } catch (e) {}
  }
  function lsRemove(key) {
    try { window.localStorage.removeItem(key); } catch (e) {}
  }

  /* ---------- Сплэш ---------- */
  var splash = document.getElementById('splash');
  if (splash) {
    var hideSplash = function () {
      if (splash.classList.contains('is-hidden')) return;
      splash.classList.add('is-hidden');
      window.setTimeout(function () {
        if (splash && splash.parentNode) splash.parentNode.removeChild(splash);
      }, 500);
    };
    if (document.readyState === 'complete') {
      window.setTimeout(hideSplash, 650);
    } else {
      window.addEventListener('load', function () { window.setTimeout(hideSplash, 650); });
    }
    window.setTimeout(hideSplash, 2600);
  }

  /* ---------- Снег ---------- */
  var prefersReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var snowPref = lsGet(LS_SNOW);
  var snowOn = snowPref === null ? !prefersReduce : snowPref === '1';

  var snowCanvas = null;
  var snowCtx = null;
  var snowFlakes = [];
  var snowRaf = 0;
  var snowRunning = false;
  var snowDpr = 1;
  var snowLastTs = 0;

  function snowResize() {
    if (!snowCanvas) return;
    snowDpr = Math.min(window.devicePixelRatio || 1, 2);
    snowCanvas.width = Math.floor(window.innerWidth * snowDpr);
    snowCanvas.height = Math.floor(window.innerHeight * snowDpr);
    snowCanvas.style.width = window.innerWidth + 'px';
    snowCanvas.style.height = window.innerHeight + 'px';
  }

  function snowMakeFlakes() {
    var w = window.innerWidth, h = window.innerHeight;
    var count = Math.max(36, Math.min(96, Math.round((w * h) / 16000)));
    snowFlakes = [];
    for (var i = 0; i < count; i++) {
      snowFlakes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.8 + Math.random() * 2.0,
        vy: 14 + Math.random() * 30,
        drift: (Math.random() - 0.5) * 16,
        phase: Math.random() * Math.PI * 2,
        sway: 0.6 + Math.random() * 1.4,
        alpha: 0.18 + Math.random() * 0.5,
        violet: Math.random() < 0.16
      });
    }
  }

  function snowTick(ts) {
    if (!snowRunning || !snowCtx) return;
    var w = window.innerWidth, h = window.innerHeight;
    var prev = snowLastTs || ts;
    var dt = Math.min(0.05, (ts - prev) / 1000);
    snowLastTs = ts;

    snowCtx.setTransform(snowDpr, 0, 0, snowDpr, 0, 0);
    snowCtx.clearRect(0, 0, w, h);
    for (var i = 0; i < snowFlakes.length; i++) {
      var f = snowFlakes[i];
      f.y += f.vy * dt;
      f.x += (f.drift + Math.sin((ts / 1000) * f.sway + f.phase) * 8) * dt;
      if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
      if (f.x < -8) f.x = w + 8;
      else if (f.x > w + 8) f.x = -8;

      snowCtx.beginPath();
      snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      snowCtx.fillStyle = f.violet
        ? 'rgba(196,181,253,' + f.alpha.toFixed(3) + ')'
        : 'rgba(245,245,250,' + f.alpha.toFixed(3) + ')';
      snowCtx.fill();
    }
    snowRaf = window.requestAnimationFrame(snowTick);
  }

  function snowStart() {
    if (snowRunning) return;
    if (!snowCanvas) {
      snowCanvas = document.createElement('canvas');
      snowCanvas.className = 'snow';
      snowCanvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(snowCanvas);
      snowCtx = snowCanvas.getContext('2d');
      snowResize();
      snowMakeFlakes();
      window.addEventListener('resize', function () {
        snowResize();
        snowMakeFlakes();
      });
    }
    snowCanvas.style.display = 'block';
    snowRunning = true;
    snowLastTs = 0;
    snowRaf = window.requestAnimationFrame(snowTick);
  }

  function snowStop() {
    snowRunning = false;
    if (snowRaf) window.cancelAnimationFrame(snowRaf);
    snowRaf = 0;
    if (snowCtx && snowCanvas) {
      snowCtx.setTransform(1, 0, 0, 1, 0, 0);
      snowCtx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
    }
    if (snowCanvas) snowCanvas.style.display = 'none';
  }

  if (snowOn) snowStart();

  document.addEventListener('visibilitychange', function () {
    if (!snowOn) return;
    if (document.hidden) snowStop();
    else snowStart();
  });

  /* ---------- Шторка настроек ---------- */
  function buildSettings() {
    if (document.getElementById('settings-sheet')) return;
    var sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.id = 'settings-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'settings-title');

    var inner = document.createElement('div');
    inner.className = 'sheet__inner';

    var head = document.createElement('div');
    head.className = 'sheet__head';
    head.innerHTML =
      '<h2 class="sheet__title" id="settings-title">Настройки</h2>' +
      '<button class="sheet__close" type="button" data-close-sheet aria-label="Закрыть">×</button>';

    var row = document.createElement('label');
    row.className = 'setting-row';
    row.innerHTML =
      '<span class="setting-row__text">' +
        '<span class="setting-row__name">Снег</span>' +
        '<span class="setting-row__sub">Анимация на фоне</span>' +
      '</span>' +
      '<span class="switch"><input type="checkbox" id="snow-toggle" aria-label="Снег"></span>';

    var reset = document.createElement('button');
    reset.className = 'setting-link';
    reset.type = 'button';
    reset.id = 'reset-terms';
    reset.textContent = 'Сбросить согласия (демо)';

    inner.appendChild(head);
    inner.appendChild(row);
    inner.appendChild(reset);
    sheet.appendChild(inner);
    document.body.appendChild(sheet);

    var toggle = inner.querySelector('#snow-toggle');
    toggle.checked = snowOn;
    toggle.addEventListener('change', function () {
      snowOn = toggle.checked;
      lsSet(LS_SNOW, snowOn ? '1' : '0');
      if (snowOn) snowStart();
      else snowStop();
    });

    inner.querySelector('[data-close-sheet]').addEventListener('click', function () {
      sheet.classList.remove('is-open');
    });
    sheet.addEventListener('click', function (e) {
      if (e.target === sheet) sheet.classList.remove('is-open');
    });
    reset.addEventListener('click', function () {
      lsRemove(LS_TERMS);
      window.location.reload();
    });

    sheet.dataset.built = '1';
  }

  document.addEventListener('click', function (e) {
    var openBtn = e.target && e.target.closest ? e.target.closest('[data-settings]') : null;
    if (!openBtn) return;
    buildSettings();
    var sheet = document.getElementById('settings-sheet');
    if (sheet) sheet.classList.add('is-open');
  });

  /* ---------- Гейт соглашений ---------- */
  function buildGate() {
    if (document.getElementById('terms-gate')) return;
    var gate = document.createElement('div');
    gate.className = 'gate';
    gate.id = 'terms-gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-labelledby', 'gate-title');
    gate.innerHTML =
      '<div class="gate__card">' +
        '<img class="gate__logo" src="logo-mark.png" alt="">' +
        '<p class="gate__eyebrow">Доступ</p>' +
        '<h2 class="gate__title" id="gate-title">Сначала примите соглашения</h2>' +
        '<p class="gate__text">Чтобы открыть приложение, примите пользовательское соглашение и политику конфиденциальности в боте.</p>' +
        '<a class="btn btn--primary" href="' + SUPPORT_URL + '" target="_blank" rel="noopener" data-support>Открыть бота</a>' +
        '<button class="btn btn--ghost" type="button" id="gate-accept">Я принял — продолжить</button>' +
        '<p class="gate__hint">Демо-режим: реальная проверка появится после подключения бэкенда.</p>' +
      '</div>';
    document.body.appendChild(gate);
    gate.querySelector('#gate-accept').addEventListener('click', function () {
      lsSet(LS_TERMS, 'accepted');
      gate.remove();
    });
  }

  if (lsGet(LS_TERMS) !== 'accepted') buildGate();

  /* ---------- Ссылки на поддержку ---------- */
  document.addEventListener('click', function (e) {
    var link = e.target && e.target.closest ? e.target.closest('[data-support]') : null;
    if (!link) return;
    e.preventDefault();
    var tg = window.Telegram && window.Telegram.WebApp;
    if (tg && typeof tg.openTelegramLink === 'function') {
      tg.openTelegramLink(SUPPORT_URL);
    } else {
      window.open(SUPPORT_URL, '_blank', 'noopener');
    }
  });

  /* ---------- Выбор тарифа и способа оплаты (витрина) ---------- */
  function bindSelect(selector) {
    var items = Array.prototype.slice.call(document.querySelectorAll(selector));
    if (!items.length) return;
    items.forEach(function (item) {
      item.addEventListener('click', function () {
        items.forEach(function (x) {
          x.classList.remove('is-selected');
          if (x.hasAttribute('aria-pressed')) x.setAttribute('aria-pressed', 'false');
        });
        item.classList.add('is-selected');
        if (item.hasAttribute('aria-pressed')) item.setAttribute('aria-pressed', 'true');
      });
    });
  }
  bindSelect('[data-pay]');
})();
