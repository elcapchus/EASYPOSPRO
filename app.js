(() => {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const S = (n) => 'S/ ' + n.toFixed(2);

  /* WhatsApp: acepta 9 dígitos (Perú) o formato internacional */
  let ph = String((window.EasyPosSiteConfig || {}).whatsappNumber || '').replace(/\D/g, '');
  if (/^9\d{8}$/.test(ph)) ph = '51' + ph;
  const wa = 'https://wa.me/' + ph + '?text=' + encodeURIComponent('Hola, quiero información de EasyPos Pro para mi botica. Vi la demo y quisiera conversar sobre el sistema de S/ 450.');
  $$('.js-wa').forEach((a) => { a.href = wa; a.target = '_blank'; a.rel = 'noopener'; });

  /* Menú móvil */
  const nav = $('nav'), burger = $('.burger');
  burger.onclick = () => burger.setAttribute('aria-expanded', nav.classList.toggle('open'));
  nav.onclick = (e) => { if (e.target.closest('a')) { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); } };
  $('#y').textContent = new Date().getFullYear();

  /* Demo: las fechas de vencimiento son relativas a hoy, así nunca quedan desactualizadas */
  const mo = (n) => { const d = new Date(); d.setMonth(d.getMonth() + n); return d; };
  const seedP = () => [
    ['DEMO-001', 'Paracetamol 500 mg', 'Lab. Demo', 'Paracetamol', 'Tabletas · blister x 10', .5, 128, 'PCT-2408', 14],
    ['DEMO-002', 'Amoxicilina 500 mg', 'Lab. Muestra', 'Amoxicilina', 'Cápsulas · caja x 100', 1.2, 46, 'AMX-1104', 8],
    ['DEMO-003', 'Loratadina 10 mg', 'Lab. Demo', 'Loratadina', 'Tabletas · blister x 10', .8, 19, 'LOR-0921', 2],
    ['DEMO-004', 'Ibuprofeno 400 mg', 'Lab. Muestra', 'Ibuprofeno', 'Tabletas · caja x 100', .6, 72, 'IBU-0317', 20],
    ['DEMO-005', 'Omeprazol 20 mg', 'Lab. Demo', 'Omeprazol', 'Cápsulas · caja x 100', .9, 8, 'OMP-0512', -1],
    ['DEMO-006', 'Sales de rehidratación', 'Lab. Muestra', 'Electrolitos', 'Polvo · sobre x 20 g', 2.5, 35, 'SRH-1218', 11]
  ].map(([c, n, l, k, f, p, s, lot, e]) => ({ c, n, l, k, f, p, s, lot, e: mo(e) }));
  const seedM = () => [
    ['10:24', 'Ibuprofeno 400 mg', 'AJUSTE', 'IBU-0317', 'AJU-0021', 3, 0, 72, 'María P.'],
    ['10:06', 'Loratadina 10 mg', 'VENTA', 'LOR-0921', 'T001-00129', 0, 1, 19, 'Carlos R.'],
    ['09:38', 'Amoxicilina 500 mg', 'VENTA', 'AMX-1104', 'T001-00128', 0, 2, 46, 'María P.'],
    ['09:12', 'Paracetamol 500 mg', 'INGRESO', 'PCT-2408', 'F001-00842', 100, 0, 128, 'María P.']
  ].map(([t, n, k, lot, doc, i, o, b, u]) => ({ t, n, k, lot, doc, i, o, b, u }));

  let P, M, cart, tab, q, m, recv, done, seq, tt;
  const reset = () => { P = seedP(); M = seedM(); cart = []; tab = 'caja'; q = ''; m = 'Efectivo'; recv = 0; done = null; seq = 130; $('#q').value = ''; };
  const prod = (c) => P.find((p) => p.c === c);
  const days = (p) => (p.e - Date.now()) / 864e5;
  const exp = (p) => days(p) < 0 ? 'bad' : days(p) < 90 ? 'warn' : '';
  const mmyy = (d) => d.toLocaleDateString('es-PE', { month: '2-digit', year: 'numeric' });
  const total = () => cart.reduce((a, l) => a + l.q * prod(l.c).p, 0);
  const hit = (s) => { const t = q.trim().toLocaleLowerCase('es-PE').split(/\s+/).filter(Boolean), h = s.toLocaleLowerCase('es-PE'); return t.every((x) => h.includes(x)); };
  const hitP = (p) => hit([p.c, p.n, p.l, p.k, p.f, p.lot].join(' '));
  const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2600); };

  const tags = (p) => {
    const e = exp(p), a = (e === 'bad' ? '<span class="tag bad">Lote vencido</span>' : e ? `<span class="tag warn">Vence ${mmyy(p.e)}</span>` : '') + (p.s <= 10 ? '<span class="tag warn">Stock bajo</span>' : '');
    return a ? `<span class="tg">${a}</span>` : '';
  };
  const prodRow = (p) => { const off = exp(p) === 'bad';
    return `<div class="prod${off ? ' off' : ''}"><span><b>${p.n}</b><small>${p.l} · ${p.f}</small>${tags(p)}</span><span class="price">${S(p.p)}<small>${p.s} disp.</small></span><button class="add" type="button" data-add="${p.c}" aria-label="Agregar ${p.n}" ${off || !p.s ? 'disabled' : ''}>+</button></div>`; };

  const cartHTML = () => {
    if (done) {
      const c = done.recv - done.t, f = done.fresh; done.fresh = false;
      return `<div><div class="ticket${f ? ' print' : ''}"><b>EASYPOS PRO · BOTICA DEMO</b><div class="row"><span>${done.no}</span><span>${done.now}</span></div>${done.lines.map((l) => `<div class="row"><span>${l.q} x ${l.n}</span><span>${S(l.s)}</span></div>`).join('')}<div class="row line"><span>TOTAL</span><b>${S(done.t)}</b></div><div class="row"><span>${done.m}</span><span>${S(done.recv)}</span></div>${c > .004 ? `<div class="row"><span>Vuelto</span><span>${S(c)}</span></div>` : ''}<div class="row line"><span>Venta registrada</span></div></div><button class="cobrar" type="button" data-new>Nueva venta</button><button class="sec" type="button" data-kar>Ver en el Kardex</button></div>`;
    }
    const t = total(), ok = cart.length && (!recv || recv >= t);
    const meth = `<div class="chips" role="group" aria-label="Medio de pago">${[['Efectivo', 'F5'], ['Yape / Plin', 'F6'], ['Tarjeta', 'F7']].map(([x, k]) => `<button class="chip" type="button" data-m="${x}" aria-pressed="${m === x}">${x} <kbd>${k}</kbd></button>`).join('')}</div>`;
    const lines = cart.length ? cart.map((l) => { const p = prod(l.c);
      return `<div class="cl"><span>${p.n}</span><span class="step"><button type="button" data-q="${l.c}" data-d="-1" aria-label="Quitar una unidad de ${p.n}">−</button><b>${l.q}</b><button type="button" data-q="${l.c}" data-d="1" aria-label="Agregar una unidad de ${p.n}">+</button></span><span class="num">${S(l.q * p.p)}</span></div>`; }).join('')
      : '<p class="empty">Agrega un producto con “+”. También puedes escribir un código y presionar Enter.</p>';
    const cash = cart.length && m === 'Efectivo' ? `<div class="chips" role="group" aria-label="Monto recibido en efectivo"><button class="chip" type="button" data-r="0" aria-pressed="${!recv}">Monto exacto</button>${[10, 20, 50, 100].filter((v) => v >= t).map((v) => `<button class="chip" type="button" data-r="${v}" aria-pressed="${recv === v}">${S(v).replace('.00', '')}</button>`).join('')}</div>${recv ? `<p class="chg">Vuelto: ${S(recv - t)}</p>` : ''}` : '';
    return `<div><div class="ticket"><b>VENTA EN CURSO</b>${lines}<div class="row line"><span>TOTAL</span><b class="total">${S(t)}</b></div></div>${meth}${cash}<button class="cobrar" type="button" data-pay ${ok ? '' : 'disabled'}>Cobrar ${S(t)}</button></div>`;
  };

  const inv = () => {
    const n = (f) => P.filter(f).length;
    const rows = P.filter(hitP).map((p) => { const e = exp(p);
      return `<tr><td><b>${p.n}</b><small>${p.c} · ${p.l} · ${p.k}</small></td><td>${p.lot}</td><td>${mmyy(p.e)} ${e === 'bad' ? '<span class="tag bad">Vencido</span>' : e ? '<span class="tag warn">Por vencer</span>' : ''}</td><td class="num">${p.s} ${p.s <= 10 ? '<span class="tag warn">Bajo</span>' : ''}</td></tr>`; }).join('');
    return `<div class="stats"><div class="stat"><b>${P.reduce((a, p) => a + p.s, 0)}</b><span>unidades en stock</span></div><div class="stat"><b>${n((p) => exp(p) === 'warn')}</b><span>lotes por vencer (90 días)</span></div><div class="stat"><b>${n((p) => exp(p) === 'bad')}</b><span>lotes vencidos</span></div></div><div class="scroll"><table><thead><tr><th>Producto</th><th>Lote</th><th>Vence</th><th class="num">Disponible</th></tr></thead><tbody>${rows || '<tr><td colspan="4">Sin resultados. Prueba otro nombre, componente o laboratorio.</td></tr>'}</tbody></table></div>`;
  };

  const kar = () => {
    const rows = M.filter((x) => hit([x.n, x.k, x.lot, x.doc, x.u].join(' '))).map((x) =>
      `<tr><td>${x.t}</td><td><b>${x.n}</b><small><span class="tag ${x.k === 'VENTA' ? 'info' : x.k === 'AJUSTE' ? 'warn' : ''}">${x.k}</span> ${x.doc} · Lote ${x.lot} · ${x.u}</small></td><td class="num">${x.i ? '+' + x.i : '—'}</td><td class="num">${x.o ? '−' + x.o : '—'}</td><td class="num"><b>${x.b}</b></td></tr>`).join('');
    return `<div class="scroll"><table><thead><tr><th>Hora</th><th>Producto y documento</th><th class="num">Entrada</th><th class="num">Salida</th><th class="num">Saldo</th></tr></thead><tbody>${rows || '<tr><td colspan="5">No hay movimientos que coincidan con la búsqueda.</td></tr>'}</tbody></table></div>`;
  };

  const render = () => {
    $$('.tabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab));
    if (recv && recv < total()) recv = 0;
    $('#pane').innerHTML = tab === 'inventario' ? inv() : tab === 'kardex' ? kar()
      : `<div class="caja"><div class="list">${P.filter(hitP).map(prodRow).join('') || '<p class="empty">No hay productos con esa búsqueda.</p>'}</div>${cartHTML()}</div>`;
  };

  const add = (c) => {
    const p = prod(c); if (!p) return;
    if (days(p) < 0) return toast('Lote vencido: no se puede agregar a la venta.');
    const l = cart.find((x) => x.c === c);
    if (l && l.q >= p.s) return toast('No hay más unidades disponibles en esta demo.');
    if (l) l.q++; else cart.push({ c, q: 1 });
    done = null; render(); toast(`${p.n} agregado · Total ${S(total())}`);
  };
  const qty = (c, d) => {
    const l = cart.find((x) => x.c === c); if (!l) return;
    l.q += d;
    if (l.q <= 0) cart = cart.filter((x) => x !== l);
    else if (l.q > prod(c).s) { l.q = prod(c).s; toast('Llegaste al stock disponible.'); }
    render();
  };
  const pay = () => {
    const t = total(); if (!cart.length || (recv && recv < t)) return;
    const now = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false }), no = 'T001-' + String(seq++).padStart(5, '0');
    const lines = cart.map((l) => { const p = prod(l.c); p.s -= l.q;
      M.unshift({ t: now, n: p.n, k: 'VENTA', lot: p.lot, doc: no, i: 0, o: l.q, b: p.s, u: 'María P.' });
      return { n: p.n, q: l.q, s: l.q * p.p }; });
    done = { no, now, lines, t, m, fresh: true, recv: m === 'Efectivo' ? recv || t : t }; cart = []; recv = 0; render();
    toast('Venta registrada. El stock y el Kardex se actualizaron.');
  };

  $('#demo').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.tab) { tab = d.tab; render(); }
    else if (d.add) add(d.add);
    else if (d.m) { m = d.m; recv = 0; render(); }
    else if (d.q) qty(d.q, +d.d);
    else if (d.r !== undefined) { recv = +d.r; render(); }
    else if ('pay' in d) pay();
    else if ('new' in d) { done = null; render(); $('#q').focus(); }
    else if ('kar' in d) { tab = 'kardex'; render(); }
    else if ('reset' in d) { reset(); render(); toast('Demo reiniciada.'); }
  });
  $('#q').addEventListener('input', (e) => { q = e.target.value; render(); });
  $('#q').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || tab !== 'caja') return;
    if (!q.trim()) return pay();
    const p = P.filter(hitP).find((x) => days(x) >= 0 && x.s > 0);
    if (!p) return toast('No hay productos disponibles para esa búsqueda.');
    q = ''; e.target.value = ''; add(p.c);
  });
  $('#demo').addEventListener('keydown', (e) => { const k = { F5: 'Efectivo', F6: 'Yape / Plin', F7: 'Tarjeta' }[e.key]; if (k && tab === 'caja') { e.preventDefault(); m = k; recv = 0; render(); } });

  /* Sistema 3D: las capas se separan y la activa sigue el scroll */
  const sys = $('#sistema'), cube = $('#cube'), li = $$('#sysList li'), ly = $$('.layer');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0, act = -1;
  const spin = () => {
    raf = 0;
    document.documentElement.style.setProperty('--sp', (scrollY / (document.documentElement.scrollHeight - innerHeight || 1)).toFixed(4));
    const r = sys.getBoundingClientRect(), p = calm ? .55 : Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    cube.style.setProperty('--p', Math.min(1, p * 1.7).toFixed(3));
    const a = Math.min(3, Math.floor(p * 4));
    if (a !== act) { act = a; li.forEach((x, k) => x.classList.toggle('on', k === a)); ly.forEach((x, k) => x.classList.toggle('on', k === 3 - a)); }
  };
  const tick = () => { if (!raf) raf = requestAnimationFrame(spin); };
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); spin();

  /* Inmersión: aparición al hacer scroll, inclinación 3D de tarjetas y objetos flotantes */
  document.documentElement.classList.add('js');
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: .15, rootMargin: '0px 0px -6% 0px' }) : null;
  $$('.sec-head,.card,.steps li,.tk-price,.qf,.faq details,.dg-copy').forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('--dl', (i % 3) * 90 + 'ms'); io ? io.observe(el) : el.classList.add('in'); });
  if (matchMedia('(pointer: fine)').matches && !calm) {
    $$('.fx3').forEach((c) => {
      c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--ry', ((x - .5) * 12).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 10).toFixed(2) + 'deg');
        c.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--my', (y * 100).toFixed(1) + '%'); });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    });
    const fx = $('.fx');
    addEventListener('pointermove', (e) => { fx.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3)); fx.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3)); }, { passive: true });
  }

  /* Consulta por WhatsApp con los datos de la botica */
  const qf = $('#qf'), go = $('#qgo'), base = decodeURIComponent(wa.split('text=')[1]);
  const pick = (k) => { const b = qf.querySelector(`[data-k="${k}"] [aria-pressed="true"]`); return b ? b.textContent : ''; };
  const upd = () => { const n = $('#qn').value.trim();
    go.href = 'https://wa.me/' + ph + '?text=' + encodeURIComponent(`${base}${n ? ' Mi botica: ' + n + '.' : ''} Sedes: ${pick('sedes')}. Impresión: ${pick('print')}.`); };
  qf.addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; b.parentNode.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', x === b)); upd(); });
  qf.addEventListener('input', upd); upd();

  reset(); render();
})();
