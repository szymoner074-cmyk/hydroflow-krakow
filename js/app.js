/* =====================================================================
   HydroFlow Kraków — wspólny skrypt (strona demonstracyjna)
   Moduły: ograniczony ruch · menu · „Zadzwoń” · odsłanianie sekcji ·
           rura z impulsem · schemat obszaru dojazdu · formularz zgłoszenia
   ===================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  /* ---------- Tekst komunikatu po kliknięciu „Zadzwoń” ---------- */
  var CALL_TITLE = 'To numer testowy';
  var CALL_TEXT = '000 000 101 to numer demonstracyjny — połączenie nie zostanie uruchomione.';

  /* ---------- Tryb ograniczonego ruchu ---------- */
  var MOTION_KEY = 'hydroflow-reduce-motion';
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function readPref() { try { return localStorage.getItem(MOTION_KEY); } catch (e) { return null; } }
  function writePref(v) { try { localStorage.setItem(MOTION_KEY, v); } catch (e) { /* plik lokalny — brak zapisu */ } }
  function isReduced() {
    var p = readPref();
    return p === null ? mq.matches : p === '1';
  }
  function applyMotion() {
    var reduced = isReduced();
    root.classList.toggle('reduce-motion', reduced);
    document.querySelectorAll('[data-motion-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(reduced));
    });
    return reduced;
  }
  applyMotion();
  if (mq.addEventListener) mq.addEventListener('change', applyMotion);
  document.querySelectorAll('[data-motion-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      writePref(isReduced() ? '0' : '1');
      applyMotion();
      revealAll();
    });
  });

  /* ---------- Rok w stopce ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Menu mobilne ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('menu');
  if (toggle && nav) {
    var setMenu = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    };
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    // wybór pozycji zamyka menu (także gdy link prowadzi do bieżącej strony)
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    // klik poza menu zamyka je
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenu(false);
        toggle.focus();
      }
    });
    // fokus klawiatury wychodzi poza menu → zamknij je
    document.addEventListener('focusin', function (e) {
      if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
    });
    // powrót przyciskiem „wstecz” (pamięć podręczna przeglądarki) — menu zawsze zamknięte
    window.addEventListener('pageshow', function () { setMenu(false); });
  }

  /* ---------- Komunikat (toast) i przyciski „Zadzwoń” ---------- */
  var toast = document.querySelector('[data-toast]');
  var toastTimer;
  function showToast(title, text) {
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    toast.textContent = '';
    var t = document.createElement('strong');
    t.textContent = title;
    var s = document.createElement('span');
    s.textContent = text;
    toast.appendChild(t);
    toast.appendChild(s);
    toast.classList.remove('is-shown');
    void toast.offsetWidth; // restart animacji
    toast.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-shown'); }, 3800);
  }
  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-call]');
    if (!trigger) return;
    e.preventDefault(); // nigdy nie uruchamiamy połączenia
    showToast(CALL_TITLE, CALL_TEXT);
  });

  /* ---------- Odsłanianie sekcji przy przewijaniu ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  function revealAll() { reveals.forEach(function (el) { el.classList.add('is-visible'); }); }
  if (isReduced() || !('IntersectionObserver' in window)) {
    revealAll();
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Rura od nagłówka do przycisku „Zgłoś awarię” ---------- */
  var pipeBox = document.querySelector('[data-pipe]');
  if (pipeBox) {
    var svg = pipeBox.querySelector('.pipe-svg');
    var from = pipeBox.querySelector('[data-pipe-from]');
    var to = pipeBox.querySelector('[data-pipe-to]');
    var paths = svg.querySelectorAll('[data-pipe-path]');
    var starts = svg.querySelectorAll('[data-pipe-start]');
    var joint = svg.querySelector('[data-pipe-end]');

    var drawPipe = function () {
      var box = pipeBox.getBoundingClientRect();
      var a = from.getBoundingClientRect();
      var b = to.getBoundingClientRect();
      var gutter = parseFloat(getComputedStyle(pipeBox).getPropertyValue('--gutter')) || 56;

      var sx = a.right - box.left + 6;          // początek: koniec napisu „w Krakowie”
      var sy = a.bottom - box.top + 12;         // tuż pod nagłówkiem
      var x0 = gutter / 2;                      // pion rury w lewym marginesie
      var y1 = b.top - box.top + b.height / 2;  // wysokość środka przycisku
      var x1 = b.left - box.left - 3;           // wejście do przycisku
      var r = Math.max(6, Math.min(26, (y1 - sy) / 2, (sx - x0) / 2));

      var d = 'M' + sx + ' ' + sy +
        ' H' + (x0 + r) +
        ' Q' + x0 + ' ' + sy + ' ' + x0 + ' ' + (sy + r) +
        ' V' + (y1 - r) +
        ' Q' + x0 + ' ' + y1 + ' ' + (x0 + r) + ' ' + y1 +
        ' H' + x1;

      svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
      paths.forEach(function (p) { p.setAttribute('d', d); });
      starts.forEach(function (c) { c.setAttribute('cx', sx); c.setAttribute('cy', sy); });
      if (joint) { joint.setAttribute('x', x1 - 10); joint.setAttribute('y', y1 - 11); }
    };

    drawPipe();
    pipeBox.classList.add('pipe-ready'); // impuls i poświata przycisku startują razem
    if ('ResizeObserver' in window) new ResizeObserver(drawPipe).observe(pipeBox);
    window.addEventListener('resize', drawPipe);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawPipe);
  }

  /* ---------- Schemat obszaru dojazdu ---------- */
  var map = document.querySelector('[data-map]');
  if (map) {
    var NS = 'http://www.w3.org/2000/svg';
    var mapSvg = map.querySelector('svg');
    var layer = mapSvg.querySelector('[data-points]');
    var label = mapSvg.querySelector('[data-label]');
    var labelText = label.querySelector('text');
    var labelRect = label.querySelector('rect');
    var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-district]'));
    var infoName = document.querySelector('[data-info-name]');
    var infoType = document.querySelector('[data-info-type]');
    var points = {};

    buttons.forEach(function (btn) {
      var id = btn.getAttribute('data-district');
      var near = btn.getAttribute('data-type') === 'okolice';
      if (near) btn.classList.add('is-near');
      var g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'm-point' + (near ? ' is-near' : ''));
      g.setAttribute('transform', 'translate(' + btn.getAttribute('data-x') + ' ' + btn.getAttribute('data-y') + ')');
      g.innerHTML =
        '<circle class="m-hit" r="20"></circle>' +
        '<circle class="m-halo" r="14"></circle>' +
        '<circle class="m-halo h2" r="14"></circle>' +
        '<circle class="m-dot" r="7"></circle>';
      var title = document.createElementNS(NS, 'title');
      title.textContent = btn.textContent.trim();
      g.appendChild(title);
      g.addEventListener('click', function () { select(id, false); });
      layer.appendChild(g);
      points[id] = { g: g, btn: btn, near: near };
      btn.addEventListener('click', function () { select(id, true); });
    });

    var select = function (id, fromList) {
      var p = points[id];
      if (!p) return;
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === p.btn)); });
      Object.keys(points).forEach(function (k) { points[k].g.classList.toggle('is-active', k === id); });
      layer.appendChild(p.g); // aktywny punkt na wierzch

      var name = p.btn.textContent.trim();
      var x = parseFloat(p.btn.getAttribute('data-x'));
      var y = parseFloat(p.btn.getAttribute('data-y'));
      labelText.textContent = name;
      var w = Math.max(60, labelText.getComputedTextLength() + 30);
      var lx = Math.min(Math.max(x, w / 2 + 6), 800 - w / 2 - 6);
      var ly = y - 34 < 30 ? y + 46 : y - 30;
      labelRect.setAttribute('x', lx - w / 2);
      labelRect.setAttribute('y', ly - 30);
      labelRect.setAttribute('width', w);
      labelText.setAttribute('x', lx);
      labelText.setAttribute('y', ly - 1);
      label.style.opacity = '1';

      if (infoName) infoName.textContent = name;
      if (infoType) infoType.textContent = p.near ? 'Miejscowość w okolicach Krakowa' : 'Dzielnica Krakowa';

      // na wąskim ekranie lista jest pod schematem — pokaż schemat po wyborze
      if (fromList && window.innerWidth <= 900) {
        var r = map.getBoundingClientRect();
        if (r.bottom < 120 || r.top > window.innerHeight) {
          map.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' });
        }
      }
    };

    var initial = buttons.filter(function (b) { return b.hasAttribute('data-initial'); })[0] || buttons[0];
    if (initial) select(initial.getAttribute('data-district'), false);
  }

  /* ---------- Formularz zgłoszenia z walidacją i podglądem ---------- */
  var form = document.querySelector('[data-report-form]');
  if (form) {
    var preview = document.querySelector('[data-preview]');
    var status = form.querySelector('[data-form-status]');
    var opis = form.elements.opis;
    var counter = form.querySelector('[data-counter]');

    // Wstępny wybór usługi z adresu, np. kontakt.html?usluga=kamera
    var params = new URLSearchParams(window.location.search);
    var pre = params.get('usluga');
    if (pre && form.elements.usluga.querySelector('option[value="' + pre.replace(/[^a-z-]/g, '') + '"]')) {
      form.elements.usluga.value = pre;
    }

    var rules = {
      adres: function (v) {
        v = v.trim();
        if (!v) return 'Podaj adres awarii.';
        if (v.length < 5 || !/[a-ząćęłńóśźż]/i.test(v)) return 'Adres jest za krótki — wpisz ulicę, numer i miejscowość lub dzielnicę.';
        return '';
      },
      telefon: function (v) {
        var digits = v.replace(/[\s\-()]/g, '');
        if (!digits) return 'Podaj numer telefonu do kontaktu.';
        if (!/^(\+?48)?\d{9}$/.test(digits)) return 'Numer powinien mieć 9 cyfr, np. 000 000 101.';
        return '';
      },
      usluga: function (v) { return v ? '' : 'Wybierz rodzaj usługi.'; },
      opis: function (v) {
        var n = v.trim().length;
        if (!n) return 'Opisz krótko, co się stało.';
        if (n < 20) return 'Opis jest za krótki (' + n + '/20 znaków). Dodaj kilka szczegółów.';
        return '';
      }
    };

    var touched = {};
    var check = function (name) {
      var field = form.elements[name];
      var msg = rules[name](field.value);
      var err = document.getElementById('err-' + name);
      field.setAttribute('aria-invalid', msg ? 'true' : 'false');
      field.classList.toggle('is-valid', !msg);
      if (err) {
        err.textContent = msg;
        err.classList.toggle('is-shown', !!msg);
      }
      return !msg;
    };

    Object.keys(rules).forEach(function (name) {
      var field = form.elements[name];
      field.addEventListener('blur', function () { if (field.value) touched[name] = true; if (touched[name]) check(name); });
      field.addEventListener('input', function () { if (touched[name]) check(name); });
      field.addEventListener('change', function () { touched[name] = true; check(name); });
    });

    var updateCounter = function () { if (counter) counter.textContent = opis.value.trim().length + ' znaków (min. 20)'; };
    opis.addEventListener('input', updateCounter);
    updateCounter();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstInvalid = null;
      Object.keys(rules).forEach(function (name) {
        touched[name] = true;
        if (!check(name) && !firstInvalid) firstInvalid = form.elements[name];
      });
      if (firstInvalid) {
        status.textContent = 'Popraw zaznaczone pola, aby zobaczyć podgląd zgłoszenia.';
        firstInvalid.focus();
        if (preview) preview.hidden = true;
        return;
      }
      status.textContent = '';
      renderPreview();
    });

    form.addEventListener('reset', function () {
      setTimeout(function () {
        Object.keys(rules).forEach(function (name) {
          var f = form.elements[name];
          f.removeAttribute('aria-invalid');
          f.classList.remove('is-valid');
          var err = document.getElementById('err-' + name);
          if (err) { err.textContent = ''; err.classList.remove('is-shown'); }
        });
        touched = {};
        status.textContent = '';
        updateCounter();
        if (preview) preview.hidden = true;
      }, 0);
    });

    var renderPreview = function () {
      var sel = form.elements.usluga;
      var pilnosc = form.querySelector('input[name="pilnosc"]:checked');
      var data = [
        ['Adres', form.elements.adres.value.trim()],
        ['Telefon', form.elements.telefon.value.trim()],
        ['Usługa', sel.options[sel.selectedIndex].text],
        ['Tryb', pilnosc ? pilnosc.value : '—'],
        ['Opis awarii', opis.value.trim()],
        ['Utworzono', new Date().toLocaleString('pl-PL', { dateStyle: 'long', timeStyle: 'short' })]
      ];
      var dl = preview.querySelector('dl');
      dl.textContent = '';
      data.forEach(function (row) {
        var dt = document.createElement('dt');
        dt.textContent = row[0];
        var dd = document.createElement('dd');
        dd.textContent = row[1];
        dl.appendChild(dt);
        dl.appendChild(dd);
      });
      preview.querySelector('[data-preview-id]').textContent =
        'DEMO-' + Math.random().toString(36).slice(2, 7).toUpperCase();
      preview.hidden = false;
      var heading = preview.querySelector('h2');
      heading.focus({ preventScroll: true });
      preview.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' });
    };

    var editBtn = document.querySelector('[data-preview-edit]');
    if (editBtn) editBtn.addEventListener('click', function () {
      form.elements.adres.focus();
      form.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' });
    });
    var newBtn = document.querySelector('[data-preview-new]');
    if (newBtn) newBtn.addEventListener('click', function () {
      form.reset();
      form.elements.adres.focus();
      form.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' });
    });
  }
})();
