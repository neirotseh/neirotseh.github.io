(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/[\s,]/g, ' ');
  const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100;
    return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };

  /* ---------- меню ---------- */
  const burger = $('#burger'), nav = $('#nav');
  const setMenu = open => {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open);
    document.body.classList.toggle('menu-open', open);
  };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- появление ---------- */
  const rev = $$('.reveal');
  if (reduce || !('IntersectionObserver' in window)) rev.forEach(el => el.classList.add('is-in'));
  else {
    const io = new IntersectionObserver(en => en.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    rev.forEach(el => io.observe(el));
  }

  /* ---------- count-up ---------- */
  const states = new WeakMap();
  function countTo(el, to, dur = 650) {
    const st = states.get(el) || { v: to, raf: 0 };
    states.set(el, st);
    cancelAnimationFrame(st.raf);
    if (reduce || st.v === to) { st.v = to; el.textContent = fmt(to); return; }
    const from = st.v, t0 = performance.now();
    const tick = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      st.v = from + (to - from) * e;
      el.textContent = fmt(st.v);
      if (k < 1) st.raf = requestAnimationFrame(tick); else st.v = to;
    };
    st.raf = requestAnimationFrame(tick);
  }

  /* ---------- до / после ---------- */
  const CASES = [
    { img: '01-car1', tag: 'Бизнес-седан · 6 лет · 112 000 км', t: 'Паутинка и разводы после автомоек',
      x: 'Трехэтапная полировка сняла до 6 мкм лака — толщина осталась в норме. Затем три слоя керамики на кузов и один на диски.',
      w: 'Полировка + керамика', d: '3 дня', c: '86 400 ₽', alt: 'Черный седан' },
    { img: '02-car2', tag: 'Кроссовер · 4 года · стоянка у дома', t: 'Окисление, известь и смола',
      x: 'Химическая деконтаминация, глина и двухэтапная полировка. Керамика с сильным гидрофобом: вода собирается в капли и скатывается сама.',
      w: 'Мойка + полировка + керамика', d: '2 дня', c: '64 900 ₽', alt: 'Капот синего кроссовера' },
    { img: '03-interior', tag: 'Внедорожник · светлая кожа · 2 детских кресла', t: 'Пятна и залоснившаяся кожа',
      x: 'Мягкая чистка кожи пеной и щетками, экстракторная химчистка ковров, восстановление матовости и защитный состав на 6 месяцев.',
      w: 'Химчистка + защита кожи', d: '1 день', c: '27 500 ₽', alt: 'Салон с бежевой кожей' }
  ];
  const ba = $('#ba'), baR = $('#baRange'), bImg = $('#baBefore'), aImg = $('#baAfter');
  let baW = 0;
  const setW = () => { baW = ba.clientWidth; ba.style.setProperty('--w', baW + 'px'); };
  setW();
  if ('ResizeObserver' in window) new ResizeObserver(setW).observe(ba);
  else addEventListener('resize', setW, { passive: true });

  let raf = 0, pending = 50;
  const setP = v => {
    pending = v;
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; ba.style.setProperty('--p', pending); baR.value = pending; });
  };
  baR.addEventListener('input', () => setP(+baR.value));

  // перетаскивание мышью и пальцем по всей картинке (pointer-события + захват)
  let drag = false, left = 0, startX = 0, startY = 0, decided = false;
  const fromX = x => setP(Math.max(0, Math.min(100, (x - left) / baW * 100)));
  ba.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    left = ba.getBoundingClientRect().left; baW = ba.clientWidth;
    drag = true; decided = e.pointerType === 'mouse'; startX = e.clientX; startY = e.clientY;
    if (decided) { fromX(e.clientX); e.preventDefault(); }
    try { ba.setPointerCapture(e.pointerId); } catch (_) {}
  });
  ba.addEventListener('pointermove', e => {
    if (!drag) return;
    if (!decided) {
      const dx = Math.abs(e.clientX - startX), dy = Math.abs(e.clientY - startY);
      if (dx < 4 && dy < 4) return;
      decided = true;
    }
    fromX(e.clientX);
  }, { passive: true });
  const end = e => {
    if (drag && !decided && e.type === 'pointerup') fromX(e.clientX); // тап — перенос шторки
    drag = false;
  };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => ba.addEventListener(t, end));
  // не даем браузеру тянуть картинку
  ba.addEventListener('dragstart', e => e.preventDefault());

  function showCase(i, first) {
    const c = CASES[i], info = $('#caseInfo');
    const apply = () => {
      bImg.src = `img/${c.img}-before.jpg`; aImg.src = `img/${c.img}-after.jpg`;
      bImg.alt = c.alt + ' до работ'; aImg.alt = c.alt + ' после работ';
      $('#caseTag').textContent = c.tag; $('#caseTitle').textContent = c.t; $('#caseTxt').textContent = c.x;
      $('#caseWork').textContent = c.w; $('#caseTerm').textContent = c.d; $('#caseCost').textContent = c.c;
      setP(50);
      ba.classList.remove('is-switching'); info.classList.remove('is-switching');
    };
    if (first || reduce) return apply();
    ba.classList.add('is-switching'); info.classList.add('is-switching');
    setTimeout(apply, 260);
  }
  $$('#results .tabs button').forEach(b => b.addEventListener('click', () => {
    if (b.getAttribute('aria-selected') === 'true') return;
    $$('#results .tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
    showCase(+b.dataset.case);
  }));
  // предзагрузка остальных пар, когда блок рядом
  // блик: пауза, когда блок вне экрана
  if ('IntersectionObserver' in window) {
    let preloaded = false;
    new IntersectionObserver(en => {
      const vis = en[0].isIntersecting;
      ba.classList.toggle('is-paused', !vis);
      if (vis && !preloaded) {
        preloaded = true;
        CASES.slice(1).forEach(c => ['before', 'after'].forEach(s => { const im = new Image(); im.src = `img/${c.img}-${s}.jpg`; }));
      }
    }, { rootMargin: '200px 0px' }).observe(ba);
  }

  /* ---------- пакеты: класс авто ---------- */
  const pkgBtns = $$('#pkgClass button');
  pkgBtns.forEach(b => b.addEventListener('click', () => {
    pkgBtns.forEach(x => x.setAttribute('aria-checked', x === b));
    const k = +b.dataset.k;
    $$('.js-pkg').forEach(el => countTo(el, +el.dataset.p.split(',')[k]));
  }));
  $$('.js-pkg').forEach(el => states.set(el, { v: +el.dataset.p.split(',')[0], raf: 0 }));

  /* ---------- калькулятор ---------- */
  const K = [1, 1.2, 1.35, 1.55];
  const CLS = ['малый класс', 'бизнес-седан', 'кроссовер', 'внедорожник'];
  const SVC = [
    { id: 'wash', t: 'Мойка и подготовка', opts: [['3 фазы + глина', 4500, .25, 0], ['+ арки и мотор', 7500, .4, 0]] },
    { id: 'pol', t: 'Полировка', opts: [['Легкая', 16000, 1, 0], ['Восстановительная', 32000, 2, 0]] },
    { id: 'cer', t: 'Керамика', opts: [['1 слой · 1 год', 22000, 1, 1], ['3 слоя · 3 года', 48000, 2, 3]] },
    { id: 'ppf', t: 'Пленка PPF', opts: [['Фары и пороги', 24000, 1, 5], ['Зона риска', 89000, 2, 5], ['Весь кузов', 265000, 5, 5]] },
    { id: 'dry', t: 'Химчистка салона', opts: [['Сиденья', 9000, .5, 0], ['Полная', 19000, 1, 0]] }
  ];
  const DEF = { wash: 0, pol: 1, cer: 0 };
  const rows = $('#calcRows');
  rows.innerHTML = SVC.map(s => `
    <fieldset class="row calc__grp">
      <div class="row__h"><b>${s.t}</b><span id="pr-${s.id}">—</span></div>
      <div class="opt">
        <label><input type="radio" name="${s.id}" value="-1"${DEF[s.id] === undefined ? ' checked' : ''}><span>Не нужно</span></label>
        ${s.opts.map((o, i) => `<label><input type="radio" name="${s.id}" value="${i}"${DEF[s.id] === i ? ' checked' : ''}><span>${o[0]}</span></label>`).join('')}
      </div>
    </fieldset>`).join('');

  const form = $('#calcForm');
  const round = n => Math.round(n / 500) * 500;
  let lastCalc = '';
  function calc() {
    const k = +form.querySelector('[name=cls]:checked').value;
    const items = [];
    let days = 0, warr = 0;
    SVC.forEach(s => {
      const v = +form.querySelector(`[name=${s.id}]:checked`).value;
      const pr = $('#pr-' + s.id);
      if (v < 0) { pr.textContent = '—'; return; }
      const o = s.opts[v], price = round(o[1] * K[k]);
      pr.textContent = fmt(price) + ' ₽';
      items.push([s.t + ': ' + o[0].toLowerCase(), price]);
      days += o[2]; warr = Math.max(warr, o[3]);
    });
    let total = items.reduce((a, r) => a + r[1], 0);
    const disc = items.length >= 3;
    if (disc) total = round(total * .9);
    const d = items.length ? Math.max(1, Math.ceil(days * .85)) : 0;
    countTo($('#sum'), total);
    countTo($('#days'), d, 400);
    $('#daysW').textContent = plural(d, 'день', 'дня', 'дней');
    $('#disc').hidden = !disc;
    $('#warr').textContent = warr ? warr + ' ' + plural(warr, 'год', 'года', 'лет') : '—';
    $('#breakdown').innerHTML = items.length
      ? items.map(r => `<li><span>${r[0]}</span><span>${fmt(r[1])} ₽</span></li>`).join('')
      : '<li class="is-empty">Выберите хотя бы одну услугу</li>';
    $('#calcCta').disabled = !items.length;
    lastCalc = items.length ? `${CLS[k]}: ${items.map(r => r[0]).join(', ')} — ≈ ${fmt(total)} ₽, ${d} ${plural(d, 'день', 'дня', 'дней')}` : '';
  }
  form.addEventListener('change', calc);
  calc();

  const svcSel = $('#svcSelect'), formCalc = $('#formCalc');
  $('#calcCta').addEventListener('click', () => {
    if (!lastCalc) return;
    svcSel.value = 'calc';
    formCalc.hidden = false; formCalc.textContent = 'Расчет: ' + lastCalc;
    $('#booking').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });
  svcSel.addEventListener('change', () => { if (svcSel.value !== 'calc') formCalc.hidden = true; else if (lastCalc) { formCalc.hidden = false; formCalc.textContent = 'Расчет: ' + lastCalc; } });
  $$('.js-pick').forEach(a => a.addEventListener('click', () => {
    svcSel.value = `Пакет «${a.dataset.pkg}»`; formCalc.hidden = true;
  }));

  /* ---------- форма записи ---------- */
  const bf = $('#bookForm');
  bf.addEventListener('submit', e => {
    e.preventDefault();
    const name = bf.elements.name, phone = bf.elements.phone;
    const okName = name.value.trim().length > 1, okPhone = phone.value.replace(/\D/g, '').length >= 10;
    name.classList.toggle('is-bad', !okName); phone.classList.toggle('is-bad', !okPhone);
    $('#formErr').hidden = okName && okPhone;
    if (!okName || !okPhone) return;
    $('#okTxt').textContent = `${name.value.trim()}, перезвоним в течение 15 минут и подберем удобное время осмотра.`;
    bf.hidden = true; $('#formOk').hidden = false;
  });
  // простая маска телефона
  bf.elements.phone.addEventListener('input', e => {
    let d = e.target.value.replace(/\D/g, '');
    if (!d) { e.target.value = ''; return; }
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    const p = [d.slice(1, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)];
    e.target.value = '+7' + (p[0] ? ` (${p[0]}` : '') + (p[0].length === 3 ? ')' : '') + (p[1] ? ' ' + p[1] : '') + (p[2] ? '-' + p[2] : '') + (p[3] ? '-' + p[3] : '');
  });
})();
