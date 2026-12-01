(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/ |,/g, ' ');
  document.documentElement.classList.add('js');

  /* заглушки для отсутствующих картинок */
  $$('.ph img').forEach(img => {
    const miss = () => img.classList.add('is-missing');
    img.addEventListener('error', miss);
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('loading') !== 'lazy') miss();
  });

  /* шапка, меню */
  const header = $('#header'), burger = $('#burger'), nav = $('#nav');
  const setMenu = open => {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { header.classList.toggle('is-scrolled', scrollY > 10); ticking = false; });
  }, { passive: true });

  /* нижняя кнопка записи на мобиле: после hero и не над формой записи */
  const mbar = $('#mbar');
  const vis = { hero: true, booking: false, footer: false };
  const updBar = () => mbar.classList.toggle('is-visible', !vis.hero && !vis.booking && !vis.footer);
  const io = new IntersectionObserver(es => es.forEach(e => {
    const k = e.target.dataset.watch;
    if (k) { vis[k] = e.isIntersecting; updBar(); }
    if (e.target.dataset.anim !== undefined) e.target.classList.toggle('is-paused', !e.isIntersecting);
  }));
  const hero = $('.hero'), booking = $('#booking'), footer = $('.footer'), map = $('.map');
  hero.dataset.watch = 'hero'; hero.dataset.anim = '';
  booking.dataset.watch = 'booking';
  footer.dataset.watch = 'footer';
  map.dataset.anim = '';
  [hero, booking, footer, map].forEach(el => io.observe(el));

  /* появление при скролле */
  const rio = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el, i) => {
    const sib = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
    el.style.transitionDelay = Math.min(sib.indexOf(el), 4) * 80 + 'ms';
    rio.observe(el);
  });

  /* табы прайса */
  const tabs = $$('.tab');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => { x.classList.toggle('is-active', x === t); x.setAttribute('aria-selected', x === t); });
    $$('.price__group').forEach(p => p.classList.toggle('is-active', p.dataset.panel === t.dataset.tab));
  }));

  /* таймер акции */
  const end = new Date(2026, 11, 31, 23, 59, 59);
  const cd = { d: $('[data-t=d]'), h: $('[data-t=h]'), m: $('[data-t=m]') };
  const pad = n => String(n).padStart(2, '0');
  const tickCd = () => {
    let s = Math.max(0, (end - Date.now()) / 1000);
    cd.d.textContent = pad(Math.floor(s / 86400));
    cd.h.textContent = pad(Math.floor(s % 86400 / 3600));
    cd.m.textContent = pad(Math.floor(s % 3600 / 60));
  };
  tickCd(); setInterval(tickCd, 30000);

  /* ---------- калькулятор ---------- */
  const SVC = {
    implant: { price: 98000, label: 'Количество имплантатов', max: 16, desc: 'Имплантат, абатмент и циркониевая коронка', book: 'implant' },
    veneer:  { price: 45000, label: 'Количество виниров', max: 20, desc: 'Прессованная керамика и цифровой дизайн улыбки', book: 'aesthetic' },
    crown:   { price: 38000, label: 'Количество коронок', max: 16, desc: 'Диоксид циркония, фрезеровка в своей лаборатории', book: 'aesthetic' },
    canal:   { price: 18000, label: 'Количество зубов', max: 8, desc: 'Лечение под микроскопом, одноканальный зуб', book: 'therapy' },
    aligner: { price: 220000, label: 'Полный курс', max: 1, desc: 'Все каппы, 3D-план и контрольные визиты', book: 'ortho' }
  };
  const form = $('#calcForm'), qtyOut = $('#qtyOut'), qtyLabel = $('#qtyLabel'), qtyField = $('#qtyField');
  const qMinus = $('#qtyMinus'), qPlus = $('#qtyPlus'), sumOut = $('#sumOut'), monthOut = $('#monthOut'), desc = $('#calcDesc');
  const termSeg = $('#termSeg');
  let qty = 1;
  const anim = {};
  function countTo(el, to) {
    const st = anim[el.id] || (anim[el.id] = { v: +el.textContent.replace(/\D/g, '') || 0, raf: 0 });
    cancelAnimationFrame(st.raf);
    if (reduce || st.v === to) { st.v = to; el.textContent = fmt(to); return; }
    const from = st.v, t0 = performance.now(), dur = 650;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      st.v = from + (to - from) * e;
      el.textContent = fmt(st.v);
      if (k < 1) st.raf = requestAnimationFrame(step); else st.v = to;
    };
    st.raf = requestAnimationFrame(step);
  }
  const bump = el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };
  function calc() {
    const key = form.svc.value, s = SVC[key];
    qty = Math.min(Math.max(1, qty), s.max);
    const single = s.max === 1;
    qtyField.classList.toggle('is-off', single);
    qtyLabel.textContent = s.label;
    qtyOut.textContent = single ? '1' : qty;
    qMinus.disabled = qty <= 1; qPlus.disabled = qty >= s.max;
    let sum = s.price * qty, note = s.desc;
    if (qty >= 4) { sum = Math.round(sum * 0.93 / 100) * 100; note = 'Скидка 7% на комплекс от 4 единиц'; }
    const term = +form.term.value;
    termSeg.style.setProperty('--seg', ['6', '12', '24'].indexOf(form.term.value));
    countTo(sumOut, sum);
    countTo(monthOut, Math.ceil(sum / term));
    desc.textContent = note;
    bump(sumOut.parentElement);
  }
  form.addEventListener('change', calc);
  qMinus.addEventListener('click', () => { qty--; calc(); });
  qPlus.addEventListener('click', () => { qty++; calc(); });
  calc();

  /* ---------- запись по шагам ---------- */
  const steps = $$('.wiz__step'), stepLis = $$('#wizSteps li'), bar = $('#wizBar');
  const next = $('#wizNext'), back = $('#wizBack'), navBox = $('#wizNav');
  const st = { step: 1, service: null, doctor: null, day: null, time: null };
  const labels = {};
  const DOCS = { sobolev: 'Андрей Соболев', aliev: 'Тимур Алиев', mirskaya: 'Елена Мирская', levina: 'Ольга Левина', any: 'Любой подходящий врач' };

  function canNext() {
    return (st.step === 1 && st.service) || (st.step === 2 && st.doctor) || (st.step === 3 && st.day && st.time);
  }
  function go(n) {
    const prev = st.step;
    st.step = n;
    steps.forEach(s => {
      const i = +s.dataset.step;
      s.classList.toggle('is-active', i === n);
      s.classList.toggle('is-left', i < n);
      s.setAttribute('aria-hidden', i !== n);
      if ('inert' in s) s.inert = i !== n;
    });
    stepLis.forEach((li, i) => {
      li.classList.toggle('is-current', i + 1 === n);
      li.classList.toggle('is-done', i + 1 < n);
    });
    bar.style.transform = `scaleX(${Math.min(n, 4) / 4})`;
    back.disabled = n === 1;
    navBox.classList.toggle('is-hidden', n >= 4);
    next.disabled = !canNext();
    if (n === 2) filterDocs();
    if (n === 4) renderSummary();
    if (prev !== n && n > 1 && innerWidth < 1000) {
      const top = $('#wizard').getBoundingClientRect().top;
      if (top < 0) $('#wizard').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  }
  function pick(group, btn) {
    $$('.opt, .day, .slot', group).forEach(b => b.classList.toggle('is-selected', b === btn));
  }

  /* шаг 1 */
  $('#optService').addEventListener('click', e => {
    const b = e.target.closest('.opt'); if (!b) return;
    st.service = b.dataset.value; labels.service = b.dataset.label;
    pick(e.currentTarget, b);
    next.disabled = false;
    setTimeout(() => st.step === 1 && go(2), reduce ? 0 : 280);
  });
  /* шаг 2 */
  function filterDocs() {
    $$('#optDoctor .opt').forEach(b => {
      const f = b.dataset.for;
      b.classList.toggle('is-dim', !!(f && st.service && !f.split(' ').includes(st.service)));
    });
  }
  function setDoctor(id) {
    const b = $(`#optDoctor [data-value="${id}"]`);
    st.doctor = id; labels.doctor = DOCS[id];
    pick($('#optDoctor'), b);
  }
  $('#optDoctor').addEventListener('click', e => {
    const b = e.target.closest('.opt'); if (!b) return;
    setDoctor(b.dataset.value);
    next.disabled = false;
    setTimeout(() => st.step === 2 && go(3), reduce ? 0 : 280);
  });
  /* шаг 3: дни и слоты */
  const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const dayBox = $('#optDay'), slotBox = $('#optTime');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  for (let i = 1; i <= 12; i++) {
    const d = new Date(today); d.setDate(d.getDate() + i);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'day';
    b.dataset.i = i;
    b.dataset.label = `${d.getDate()} ${MON[d.getMonth()]}, ${WD[d.getDay()]}`;
    b.dataset.sun = d.getDay() === 0 ? '1' : '';
    b.innerHTML = `<small>${WD[d.getDay()]}</small><b>${d.getDate()}</b>`;
    b.setAttribute('aria-label', b.dataset.label);
    dayBox.appendChild(b);
  }
  const TIMES = ['09:00', '10:00', '11:30', '12:30', '14:00', '15:00', '16:30', '17:30', '18:30', '19:30', '20:00', '20:30'];
  function renderSlots(dayBtn) {
    const seed = +dayBtn.dataset.i;
    const html = TIMES.map((t, k) => {
      const busy = ((seed * 7 + k * 5) % 11) < 4 || (dayBtn.dataset.sun && k > 8);
      return `<button type="button" class="slot" data-label="${t}"${busy ? ' disabled aria-label="' + t + ' занято"' : ''}>${t}</button>`;
    }).join('');
    const swap = () => { slotBox.innerHTML = html; requestAnimationFrame(() => slotBox.classList.remove('is-swap')); };
    if (reduce || !slotBox.children.length) { slotBox.innerHTML = html; return; }
    slotBox.classList.add('is-swap');
    setTimeout(swap, 180);
  }
  dayBox.addEventListener('click', e => {
    const b = e.target.closest('.day'); if (!b) return;
    st.day = b.dataset.i; labels.day = b.dataset.label;
    st.time = null; next.disabled = true;
    pick(dayBox, b);
    renderSlots(b);
  });
  slotBox.addEventListener('click', e => {
    const b = e.target.closest('.slot'); if (!b || b.disabled) return;
    st.time = b.dataset.label; labels.time = st.time;
    pick(slotBox, b);
    next.disabled = false;
  });
  dayBox.firstElementChild.click();

  next.addEventListener('click', () => canNext() && go(st.step + 1));
  back.addEventListener('click', () => st.step > 1 && go(st.step - 1));

  /* шаг 4 */
  function renderSummary() {
    $('#summary').innerHTML =
      `<div><span>Услуга</span><b>${labels.service}</b></div>` +
      `<div><span>Врач</span><b>${labels.doctor}</b></div>` +
      `<div><span>Когда</span><b>${labels.day}, ${labels.time}</b></div>` +
      `<button type="button" class="wiz__back" id="sumEdit" style="justify-self:start;padding:4px 0">← Изменить</button>`;
    $('#sumEdit').addEventListener('click', () => go(3));
  }

  /* маска телефона */
  function mask(inp) {
    inp.addEventListener('input', () => {
      let d = inp.value.replace(/\D/g, '');
      if (!d) { inp.value = ''; return; }
      if (d[0] === '8') d = '7' + d.slice(1);
      if (d[0] !== '7') d = '7' + d;
      d = d.slice(0, 11);
      let o = '+7';
      if (d.length > 1) o += ' (' + d.slice(1, 4);
      if (d.length >= 4) o += ')';
      if (d.length > 4) o += ' ' + d.slice(4, 7);
      if (d.length > 7) o += '-' + d.slice(7, 9);
      if (d.length > 9) o += '-' + d.slice(9, 11);
      inp.value = o;
      inp.classList.remove('is-error');
    });
  }
  $$('input[type=tel]').forEach(mask);
  const phoneOk = v => v.replace(/\D/g, '').length === 11;

  const bookForm = $('#bookForm'), err = $('#bookErr');
  bookForm.addEventListener('input', e => { e.target.classList.remove('is-error'); err.textContent = ''; });
  bookForm.addEventListener('submit', e => {
    e.preventDefault();
    const n = bookForm.name, p = bookForm.phone;
    const bad = [];
    n.classList.toggle('is-error', n.value.trim().length < 2); if (n.value.trim().length < 2) bad.push('имя');
    p.classList.toggle('is-error', !phoneOk(p.value)); if (!phoneOk(p.value)) bad.push('телефон');
    if (!bookForm.agree.checked) bad.push('согласие');
    if (bad.length) { err.textContent = 'Проверьте: ' + bad.join(', ') + '.'; return; }
    err.textContent = '';
    $('#doneText').textContent = `${n.value.trim()}, ждем вас ${labels.day} в ${labels.time}. Администратор перезвонит в течение 15 минут и подтвердит визит.`;
    go(5);
  });
  $('#wizRestart').addEventListener('click', () => {
    bookForm.reset();
    st.service = st.doctor = null;
    $$('#optService .opt, #optDoctor .opt').forEach(b => b.classList.remove('is-selected'));
    go(1);
  });

  /* переходы к записи с предвыбором */
  function preset(service, doctor) {
    if (service) {
      const b = $(`#optService [data-value="${service}"]`);
      st.service = service; labels.service = b.dataset.label; pick($('#optService'), b);
    }
    if (doctor) setDoctor(doctor);
    go(doctor ? 3 : service ? 2 : 1);
  }
  $$('[data-doctor]').forEach(b => b.addEventListener('click', () => {
    const svc = { sobolev: 'aesthetic', aliev: 'implant', mirskaya: 'therapy', levina: 'ortho' }[b.dataset.doctor];
    preset(svc, b.dataset.doctor);
    booking.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));
  $$('[data-service]').forEach(a => a.addEventListener('click', () => preset(a.dataset.service)));
  $('#calcCta').addEventListener('click', () => preset(SVC[form.svc.value].book));

  go(1);

  /* обратный звонок */
  const cb = $('#callbackForm'), cbMsg = $('#callbackMsg');
  cb.addEventListener('submit', e => {
    e.preventDefault();
    const p = cb.phone;
    if (!phoneOk(p.value)) { p.classList.add('is-error'); cbMsg.textContent = 'Введите номер полностью, 11 цифр.'; return; }
    cbMsg.textContent = 'Спасибо! Перезвоним в течение 15 минут.';
    cb.reset();
  });
})();
