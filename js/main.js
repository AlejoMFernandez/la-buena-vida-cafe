import { initKit } from '../kit/kit.js';
import { popup, toast } from '../kit/core/ui.js';
import { mapaLugares, textoLugares, PREFIJO_SERVICIO } from '../kit/core/eventos.js';
import { linkWhatsApp } from '../kit/core/pedidos.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const R = document.documentElement, quieto = matchMedia('(prefers-reduced-motion: reduce)');
const chico = matchMedia('(max-width:899px),(max-aspect-ratio:1/1)');
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/* ---------- la casa: fotos, intro y día / noche ---------- */
const hero = $('.hero');
{
  const cargar = () => $$('.dib').filter(d => getComputedStyle(d).display !== 'none').flatMap(d => $$('image[data-src]', d)).map(im => new Promise(ok => { im.onload = im.onerror = ok; im.setAttribute('href', im.dataset.src); im.removeAttribute('data-src'); }));
  cargar(); chico.addEventListener('change', cargar); addEventListener('resize', cargar);
  if (R.classList.contains('con-intro')) setTimeout(() => R.classList.remove('fijo'), 1700), setTimeout(() => R.classList.remove('con-intro'), 2700);
  let t = null, elegido = false, visible = true;
  const poner = (n) => { hero.classList.toggle('noche', n); $$('[data-modo]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.modo === 'noche') === n))); };
  const reloj = () => { clearInterval(t); if (!elegido && visible && !quieto.matches) t = setInterval(() => poner(!hero.classList.contains('noche')), 5500); };
  $$('[data-modo]').forEach(b => b.addEventListener('click', () => { elegido = true; reloj(); poner(b.dataset.modo === 'noche'); }));
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; reloj(); }).observe(hero);
  quieto.addEventListener('change', reloj);
  if (new URLSearchParams(location.search).get('momento') === 'noche') { elegido = true; poner(true); }
}

/* ---------- entradas, sello y cinta fija ---------- */
const ver = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); ver.unobserve(e.target); } }), { threshold: .15, rootMargin: '0px 0px -6% 0px' });
$$('.rv,.brazos').forEach(e => ver.observe(e));
{
  const nar = [$('.sera'), $('.brazos')], sello = $('.sello'), fija = $('.fija'); let p = false;
  const mover = () => { p = false; const y = scrollY; sello.classList.toggle('chico', y > 200); const yo = sello.offsetTop + 40; sello.classList.toggle('claro', nar.some(n => { const r = n.getBoundingClientRect(); return r.top < yo && r.bottom > yo; })); if (!quieto.matches) sello.style.setProperty('--giro', (y * .12).toFixed(1) + 'deg'); };
  addEventListener('scroll', () => { if (!p) { p = true; requestAnimationFrame(mover); } }, { passive: true }); mover();
  const tapa = new Map(); const mirar = () => { const v = [...tapa.values()].some(Boolean); fija.classList.toggle('es', !v); R.classList.toggle('tapado', v); };
  const io = new IntersectionObserver((es) => { es.forEach(e => tapa.set(e.target, e.isIntersecting)); mirar(); }, { threshold: .02 });
  ['.hero', '.sera', '.pie-in'].forEach(s => io.observe($(s)));
}

/* ---------- arrastre con mouse desde cualquier parte ---------- */
function arrastrable(el) {
  let x0 = null, s0 = 0, movio = false, v = 0, ux = 0;
  el.addEventListener('pointerdown', (e) => { movio = false; if (e.pointerType !== 'mouse' || e.button) return; x0 = ux = e.clientX; s0 = el.scrollLeft; v = 0; });
  addEventListener('pointermove', (e) => { if (x0 === null) return; const d = e.clientX - x0; if (Math.abs(d) > 5 && !movio) { movio = true; el.classList.add('arr'); } if (movio) { el.scrollLeft = s0 - d; v = e.clientX - ux; ux = e.clientX; } });
  addEventListener('pointerup', () => { if (x0 === null) return; x0 = null; if (!movio) return; let k = v; const sigue = () => { k *= .93; el.scrollLeft -= k; Math.abs(k) > .6 && x0 === null ? requestAnimationFrame(sigue) : el.classList.remove('arr'); }; sigue(); });
  el.addEventListener('dragstart', (e) => e.preventDefault());
  el.addEventListener('click', (e) => { if (movio) { e.preventDefault(); e.stopPropagation(); movio = false; } }, true);
}
$$('[data-arrastra]').forEach(arrastrable);

/* ---------- menú ---------- */
{
  const m = $('.menu'), s = $('.sello');
  const abrir = (a) => { m.hidden = !a; s.setAttribute('aria-expanded', String(a)); R.classList.toggle('kit-lock', a); (a ? $('.menu-x', m) : s).focus({ preventScroll: true }); };
  s.addEventListener('click', () => abrir(true));
  m.addEventListener('click', (e) => { if (e.target.closest('a,.menu-x')) abrir(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.hidden) abrir(false); });
}

/* ---------- visor ---------- */
const visor = (() => {
  const v = $('.visor'), im = $('.visor>img'); let L = [], i = 0, x0 = null, antes = null;
  const poner = (k) => { i = (k + L.length) % L.length; im.style.opacity = 0; im.onload = () => { im.style.opacity = 1; }; im.src = L[i].src; im.alt = L[i].alt; };
  const cerrar = () => { v.hidden = true; R.classList.remove('kit-lock'); antes?.focus({ preventScroll: true }); };
  v.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) poner(i + Number(b.dataset.v)); else if (e.target !== im) cerrar(); });
  v.addEventListener('pointerdown', (e) => { x0 = e.clientX; }); v.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 50 && e.target === im) poner(i + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  im.addEventListener('dragstart', (e) => e.preventDefault());
  addEventListener('keydown', (e) => { if (v.hidden) return; if (e.key === 'Escape') cerrar(); if (e.key === 'ArrowRight') poner(i + 1); if (e.key === 'ArrowLeft') poner(i - 1); });
  return (lista, k) => { L = lista; antes = document.activeElement; v.hidden = false; R.classList.add('kit-lock'); $$('.v-f', v).forEach(b => { b.hidden = L.length < 2; }); poner(k); $('.menu-x', v).focus({ preventScroll: true }); };
})();

/* ---------- la familia: pared en la compu, mazo en el celu ---------- */
{
  const pared = $('.pared'), P = $$('.pol', pared); const orden = P.slice(); let act = null;
  const fotos = P.map(b => ({ src: b.dataset.visor, alt: $('img', b).alt }));
  const apilar = () => orden.forEach((b, k) => { b.style.zIndex = chico.matches ? orden.length - k : ''; b.tabIndex = chico.matches && k ? -1 : 0; if (!chico.matches) b.style.transform = ''; });
  apilar(); chico.addEventListener('change', apilar);
  const pasar = (b, s) => { b.style.transform = `translate(${s * 130}vw,40px) rotate(${s * 24}deg)`; orden.push(orden.shift()); setTimeout(() => { b.style.transition = 'none'; b.style.transform = ''; apilar(); void b.offsetWidth; b.style.transition = ''; }, 380); };
  pared.addEventListener('dragstart', (e) => e.preventDefault());
  pared.addEventListener('pointerdown', (e) => { if (!chico.matches || e.button) return; const b = e.target.closest('.pol'); if (!b || b !== orden[0]) return; act = { b, x: e.clientX, d: 0 }; b.classList.add('lleva'); });
  addEventListener('pointermove', (e) => { if (!act) return; act.d = e.clientX - act.x; act.b.style.transform = `translateX(${act.d}px) rotate(${act.d * .06}deg)`; });
  const soltar = () => { if (!act) return; const { b, d } = act; act = null; b.classList.remove('lleva'); if (Math.abs(d) > 60) { b.dataset.no = 1; pasar(b, Math.sign(d)); } else { b.style.transform = ''; if (Math.abs(d) > 6) b.dataset.no = 1; } };
  addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
  P.forEach((b, k) => b.addEventListener('click', () => { if (b.dataset.no) { delete b.dataset.no; return; } visor(fotos, k); }));
}

/* ---------- kit ---------- */
const kit = await initKit({ config: 'cliente.json', imagenes: { lqip: 'img/lqip.json' }, badgeTexto: 'Probá el panel del dueño' });
const wa = (texto) => linkWhatsApp(kit.config.whatsapp, texto).url;
const plata = (n) => kit.money(n);

/* abierto o cerrado, con los feriados del local */
{
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: kit.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).reduce((o, p) => (o[p.type] = p.value, o), {});
  const base = Date.UTC(+partes.year, partes.month - 1, +partes.day), min = +partes.hour * 60 + +partes.minute, cerr = kit.config.reservas.cerrados || [];
  const abre = (k) => { const d = new Date(base + k * 864e5); return d.getUTCDay() !== 0 && !cerr.includes(d.toISOString().slice(0, 10)); };
  let tx; if (abre(0) && min >= 510 && min < 1140) tx = 'Abierto ahora, hasta las 19:00 hs';
  else { let k = abre(0) && min < 510 ? 0 : 1; while (!abre(k)) k++; const d = new Date(base + k * 864e5).getUTCDay(); tx = `Ahora cerrado. Abrimos ${k === 0 ? 'hoy' : k === 1 ? 'mañana' : 'el ' + DIAS[d].toLowerCase()} a las 8:30 hs`; }
  $$('[data-estado],[data-estado2]').forEach(e => { e.textContent = tx; });
}

/* ---------- WOW: el brindis ---------- */
{
  const S = $('.sera'), tramo = $('.tramo'), atras = $('.fila.atras'), frente = $('.fila.frente'), nA = $('.n-atras'), nF = $('.n-frente'), btn = $('[data-senar]');
  const TIPO = [2, 3, 0, 4, 1, 3, 2, 0, 4, 2, 1, 3, 0, 4, 1, 1, 4, 2, 3, 0, 2, 3, 0, 4, 1, 2, 1, 3, 4, 0], ANCHO = [180, 172, 237, 130, 222], ALTO = [285, 396, 367, 378, 352];
  let ev = null, mapa = {}, sel = [], mios = [], medio = 15;
  const img = (n, v) => `img/brazo${TIPO[(n - 1) % 30] + 1}-${v}.webp`;
  function armar() {
    const cupo = Math.min(30, ev.cupo); medio = Math.ceil(cupo / 2);
    const lugar = (n, k) => { const t = TIPO[(n - 1) % 30]; return `<button type="button" class="lug" data-n="${n}" style="--w:${Math.round(ANCHO[t] * k)};--km:${n > medio ? 1.05 : .86};--en:${(n - 1) % medio}"><span class="vent"><span class="bz${n % 4 === 1 ? ' vuelta' : ''}"><img src="${img(n, 'n')}" width="${ANCHO[t] * 2}" height="${ALTO[t] * 2}" alt="" loading="lazy" draggable="false"></span></span></button>`; };
    const num = (n) => `<button type="button" class="num" tabindex="-1" data-n="${n}"><span>${n}</span></button>`;
    const r = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
    atras.innerHTML = r(medio + 1, cupo).map(n => lugar(n, .5)).join(''); frente.innerHTML = r(1, medio).map(n => lugar(n, .72)).join('');
    nA.innerHTML = r(medio + 1, cupo).map(num).join(''); nF.innerHTML = r(1, medio).map(num).join('');
  }
  function pintar() {
    sel = sel.filter(n => !mapa[n]);
    $$('.lug,.num', S).forEach(b => {
      const n = +b.dataset.n, tom = !!mapa[n], mio = sel.includes(n) || mios.includes(n);
      b.disabled = tom; b.classList.toggle('tomado', tom); b.classList.toggle('mio', mio);
      if (b.classList.contains('lug')) { b.classList.toggle('arriba', tom || mio); b.setAttribute('aria-pressed', String(sel.includes(n))); b.setAttribute('aria-label', `Lugar ${n}${tom ? ', ocupado' : sel.includes(n) ? ', elegido' : ', libre'}`); const im = $('img', b), s = img(n, tom && !mio ? 'n' : 'v'); if (im.getAttribute('src') !== s) im.src = s; }
    });
    const libres = Math.min(30, ev.cupo) - Object.keys(mapa).length, h = sel.length, tit = $('[data-tit]'), llena = libres <= 0;
    $('[data-quedan]').textContent = llena ? 'Mesa llena.' : libres === 1 ? 'Queda 1.' : `Quedan ${libres}.`;
    tit.textContent = llena ? '¡Mesa llena!' : h ? (h > 1 ? textoLugares(sel) : `¡Cin cin! Lugar ${sel[0]}`) : 'Elegí tu lugar'; tit.classList.toggle('larga', h > 3);
    $('[data-baj]').textContent = llena ? 'Dejanos tu nombre para la próxima.' : h ? (ev.sena != null ? `Se guarda con seña: ${plata(ev.sena)} por persona.` : 'Se guarda con una seña por persona.') : 'Tocá un número y levantá la copa.';
    btn.disabled = !h && !llena; btn.textContent = llena ? 'Avisame' : h > 1 ? `Señar ${h} lugares` : 'Señar';
  }
  function brindar(n) {
    const c = (n - 1) % medio; $$('.lug', S).forEach(b => b.style.setProperty('--dd', Math.abs((b.dataset.n - 1) % medio - c)));
    S.classList.remove('ola'); void S.offsetWidth; S.classList.add('ola'); clearTimeout(brindar.t); brindar.t = setTimeout(() => S.classList.remove('ola'), 1600);
  }
  const datos = async () => {
    ev = kit.eventos.proximos().find(e => e.lugares) || kit.eventos.lista().filter(e => e.lugares).pop(); if (!ev) { S.hidden = true; return; } S.hidden = false;
    if (!frente.children.length || S.dataset.asientos !== String(ev.cupo)) { S.dataset.asientos = ev.cupo; armar(); }
    mapa = mapaLugares(ev, await kit.store.getReservas());
    const [a, m, d] = ev.fecha.split('-').map(Number);
    $('[data-fecha]').textContent = ev.aConfirmar ? 'Fecha a confirmar,' : `${DIAS[new Date(a, m - 1, d).getDay()]} ${d} de ${MESES[m - 1]},`; $('[data-hora]').textContent = ev.hora; $('[data-cupo]', S).textContent = Math.min(30, ev.cupo);
    pintar();
  };
  S.addEventListener('click', (e) => {
    const b = e.target.closest('[data-n]'); if (!b || b.disabled) return; const n = +b.dataset.n;
    if (sel.includes(n)) sel = sel.filter(x => x !== n);
    else if (sel.length >= 6) return toast('Hasta 6 lugares por reserva. Si son más, escribinos.', 'warn', 3400);
    else sel = [...sel, n].sort((x, y) => x - y);
    pintar(); if (sel.includes(n)) brindar(n);
  });
  
  $$('[data-corre]').forEach(b => b.addEventListener('click', () => tramo.scrollBy({ left: b.dataset.corre * 272, behavior: quieto.matches ? 'auto' : 'smooth' })));
  btn.addEventListener('click', () => { if (!sel.length) { window.open(wa('Hola La Buena Vida! ¿Me avisan de la próxima Una Sera? Mi nombre es '), '_blank', 'noopener'); return; } formulario(); });
  const cuando = () => ev.aConfirmar ? `fecha a confirmar, ${ev.hora} hs` : `${$('[data-fecha]').textContent.replace(',', '').toLowerCase()}, ${ev.hora} hs`;

  function formulario() {
    const ls = sel.slice(), f = document.createElement('form'); f.className = 'fm'; f.noValidate = true;
    f.innerHTML = `<p class="sub">Una Sera, ${esc(cuando())}</p><div class="${ls.length > 1 ? 'par' : 'fm'}">${ls.map((n, i) => `<label>Lugar ${n}<input name="n${n}" autocomplete="${i ? 'off' : 'name'}" placeholder="${i ? 'Quién se sienta' : 'Tu nombre'}" maxlength="40"></label>`).join('')}</div>
      <label>Tu WhatsApp<input name="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="11 5555 5555"></label><label>¿Algo que no coman?<input name="nota" placeholder="Opcional" maxlength="140"></label>
      <p class="tot"><span>Hoy pagás la seña</span><span>${ev.sena != null ? plata(ev.sena * ls.length) : 'monto a confirmar'}</span></p><p class="err" role="alert"></p>
      <button class="btn-v" type="submit">Señar con Mercado Pago</button><button class="lk" type="button" data-wa>Coordinar la seña por WhatsApp</button>`;
    const pop = popup({ titulo: textoLugares(ls), contenido: f, clase: 'kit-pop--sm' });
    const leer = () => { const nombres = ls.map(n => f['n' + n].value.trim()), tel = f.tel.value.trim(); const falta = !nombres[0] ? 'Falta tu nombre.' : tel.replace(/\D/g, '').length < 8 ? 'Falta tu WhatsApp, con característica.' : ''; $('.err', f).textContent = falta; if (falta) { (nombres[0] ? f.tel : f['n' + ls[0]]).focus(); return null; } return { nombres, tel, nota: f.nota.value.trim() }; };
    const guardar = async (d, senado) => {
      try {
        const r = await kit.store.createReserva({ fecha: ev.fecha, hora: ev.hora, servicio: PREFIJO_SERVICIO + ev.id, personas: ls.length, lugares: ls, nombres: d.nombres, nombre: d.nombres[0], telefono: d.tel, comentario: d.nota, pago: senado ? 'mercadopago' : 'whatsapp', senado });
        document.dispatchEvent(new CustomEvent('kit:reserva', { detail: r })); mios.push(...ls); sel = []; await datos(); listo(d, senado);
      } catch (err) { console.warn(err); await datos(); pop.close(); toast(err.code === 'lugar_tomado' || err.code === 'sin_lugar' ? 'Te ganaron ese lugar. Elegí otro.' : 'No pudimos guardarlo. Probá de nuevo.', 'warn', 3600); }
    };
    f.addEventListener('submit', (e) => { e.preventDefault(); const d = leer(); if (!d) return;
      const c = document.createElement('div'); c.className = 'fin'; c.innerHTML = `<div class="demo"><span class="tag">DEMO</span><p>Acá se abre Mercado Pago con la cuenta de La Buena Vida y se cobra la seña. En esta muestra no se paga nada.</p></div><button type="button" class="btn-v">Simular la seña pagada</button>`;
      pop.setTitle('Mercado Pago'); pop.body.replaceChildren(c); $('.btn-v', c).addEventListener('click', (x) => { x.currentTarget.disabled = true; guardar(d, true); }); });
    $('[data-wa]', f).addEventListener('click', () => { const d = leer(); if (d) guardar(d, false); });
    function listo(d, senado) {
      const tx = `Hola La Buena Vida! Reservé en Una Sera.\n${textoLugares(ls)}: ${d.nombres.filter(Boolean).join(', ')}\nFecha: ${cuando()}\nSeña: ${senado ? 'pagada por Mercado Pago' : 'la coordinamos por acá'}${d.nota ? `\nNo comemos: ${d.nota}` : ''}`;
      const c = document.createElement('div'); c.className = 'fin'; c.innerHTML = `<div class="cin" data-kit-ph="no">${ls.map((n, i) => `<img src="${img(n, 'v')}" alt="" style="--i:${i}">`).join('')}</div><h3>${ls.length > 1 ? '¡Cin cin! Son suyos.' : '¡Cin cin! Es tuyo.'}</h3><p>${esc(textoLugares(ls))}, ${esc(cuando())}. ${senado ? 'La seña quedó registrada.' : 'Mandanos el mensaje y coordinamos la seña.'}</p><a class="btn-v" href="${esc(wa(tx))}" target="_blank" rel="noopener">${senado ? 'Avisar por WhatsApp' : 'Mandar el WhatsApp'}</a>`;
      pop.setTitle('Te esperamos'); pop.body.replaceChildren(c); brindar(ls[0]);
    }
  }
  await datos(); document.addEventListener('kit:eventos', datos);
  if (chico.matches) tramo.scrollLeft = 300; chico.addEventListener('change', () => { tramo.scrollLeft = chico.matches ? 300 : 0; });
  new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); S.classList.add('vista'); setTimeout(() => S.classList.add('quieta'), 1300); }, { threshold: .25 }).observe(S);
}

/* ---------- la carta ---------- */
let CAJAS = [];
{
  const TAM = [['pocillo', 'Pocillo', '90 ml'], ['piccolo', 'Piccolo', '160 ml'], ['tazon', 'Tazón', '250 ml']], TABS = [...TAM, ['speciale', 'Speciale', 'de la casa']]; let tam = 1, P = [];
  const orden = ['Espresso', 'Doble', 'Negro', 'Americano', 'Macchiatto', 'Cortado', 'Café con leche', 'Lágrima', 'Flat White', 'Latte'];
  const tabla = $('.tabla'), tazas = $('.tazas'), lista = document.createElement('div'); lista.className = 'lista'; tabla.after(lista);
  const de = (c) => P.filter(p => p.categoria === c && p.disponible !== false), precio = (p) => p?.precio != null ? plata(p.precio) : p ? 'Consultar' : '';
  const verLista = (anima) => { lista.classList.toggle('cambia', !!anima); lista.innerHTML = de(TABS[tam][0]).map((p, i) => `<div style="--i:${i}"><b>${esc(p.nombre)}</b><span>${precio(p)}</span></div>`).join(''); };
  tazas.innerHTML = TABS.map(([, n, ml], i) => `<button type="button" role="tab" aria-selected="${i === tam}">${n}<small>${ml}</small></button>`).join('');
  $$('button', tazas).forEach((b, i) => b.addEventListener('click', () => { tam = i; $$('button', tazas).forEach((x, k) => x.setAttribute('aria-selected', String(k === i))); verLista(true); }));
  const foto = (p, a) => `<span class="foto"><img src="${esc(kit.asset(p.foto))}" alt="${esc(a || p.nombre)}" width="760" height="1013" loading="lazy" decoding="async" draggable="false"></span>`;
  const pintar = async () => {
    P = await kit.store.getProductos();
    const cafes = [...new Set(TAM.flatMap(([c]) => de(c).map(p => p.nombre)))].sort((a, b) => (orden.indexOf(a) + 1 || 99) - (orden.indexOf(b) + 1 || 99));
    tabla.innerHTML = `<div class="fl cz"><b></b>${TAM.map(([, n, ml]) => `<span><svg viewBox="0 0 34 28" aria-hidden="true"><use href="#i-taza"/></svg>${n}<br>${ml}</span>`).join('')}</div>` + cafes.map(n => `<div class="fl"><b>${esc(n)}</b>${TAM.map(([c]) => `<span>${precio(de(c).find(p => p.nombre === n)).replace('$', '').trim()}</span>`).join('')}</div>`).join('');
    verLista();
    $('[data-spec]').innerHTML = de('speciale').map(p => `${esc(p.nombre)} <b>${precio(p)}</b>`).join(' · ');
    const pl = de('cocina').filter(p => p.foto);
    $('.platos').innerHTML = pl.map((p, i) => `<button type="button" class="pl" data-i="${i}">${foto(p)}<span class="tx"><b>${esc(p.nombre)}</b><i>${precio(p)}</i></span></button>`).join('');
    $('.platos').onclick = (e) => { const b = e.target.closest('.pl'); if (b) visor(pl.map(p => ({ src: kit.asset(p.foto), alt: p.nombre })), +b.dataset.i); };
    CAJAS = de('boxes'); $('.cajas').innerHTML = CAJAS.map(p => `<button type="button" class="caja" data-box="${esc(p.id)}">${foto(p, `Box de ${p.nombre}`)}<span class="tx"><b>${esc(p.nombre)}</b><span>${precio(p)}</span></span><p>${esc(p.descripcion)}</p></button>`).join('');
  };
  await pintar(); kit.store.onChange(pintar);
  $$('[data-pasa]').forEach(b => b.addEventListener('click', () => { const c = $('.platos'); c.scrollBy({ left: b.dataset.pasa * c.clientWidth * .6, behavior: quieto.matches ? 'auto' : 'smooth' }); }));
}

/* ---------- boxes y cumples: popup que sale por WhatsApp ---------- */
{
  const dia = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA');
  const lindo = (s) => { const [a, m, d] = s.split('-').map(Number); return `${DIAS[new Date(a, m - 1, d).getDay()].toLowerCase()} ${d} de ${MESES[m - 1]}`; };
  const abrir = (titulo, campos, boton, texto) => {
    const f = document.createElement('form'); f.className = 'fm'; f.noValidate = true; f.innerHTML = `${campos}<p class="err" role="alert"></p><button class="btn-v" type="submit">${boton}</button>`;
    const pop = popup({ titulo, contenido: f, clase: 'kit-pop--sm' });
    f.addEventListener('submit', (e) => { e.preventDefault(); const mal = $$('[required]', f).find(x => !x.value.trim() || !x.checkValidity()); $('.err', f).textContent = mal ? `Revisá: ${mal.closest('label').firstChild.textContent.toLowerCase()}.` : ''; if (mal) return mal.focus();
      const d = Object.fromEntries(new FormData(f)); if (d.fecha && new Date(d.fecha + 'T12:00').getDay() === 0) { $('.err', f).textContent = 'Los domingos está cerrado. Elegí otro día.'; return f.fecha.focus(); }
      window.open(wa(texto(d)), '_blank', 'noopener'); pop.close(); toast('Te abrimos WhatsApp con el mensaje listo.'); });
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-box]');
    if (b) abrir('Encargar una box', `<label>Box<select name="box">${CAJAS.map(p => `<option ${p.id === b.dataset.box ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}<option>Otra fecha</option></select></label><label>La frase<textarea name="frase" rows="2" maxlength="90" placeholder="Ti amo"></textarea></label><div class="par"><label>Día de retiro<input type="date" name="fecha" min="${dia(3)}" required></label><label>Tu nombre<input name="nombre" autocomplete="name" required></label></div>`, 'Pedirla por WhatsApp',
      (d) => `Hola La Buena Vida! Quiero encargar una box.\nBox: ${d.box}\n${d.frase ? `Frase: ${d.frase}\n` : ''}Retiro: ${lindo(d.fecha)}\nNombre: ${d.nombre}`);
    if (e.target.closest('[data-cumple]')) abrir('Tu cumple', `<div class="par"><label>¿Cuántos son?<input type="number" name="cuantos" min="2" max="60" inputmode="numeric" required></label><label>¿Qué día?<input type="date" name="fecha" min="${dia(2)}" required></label></div><label>¿Quién cumple?<input name="quien" required></label><label>¿Algo más?<textarea name="nota" rows="2" maxlength="200" placeholder="Torta, horario, lo que quieran"></textarea></label>`, 'Consultar por WhatsApp',
      (d) => `Hola La Buena Vida! Quiero festejar un cumple ahí.\nCumple: ${d.quien}\nSomos: ${d.cuantos}\nDía: ${lindo(d.fecha)}${d.nota ? `\n${d.nota}` : ''}`);
  });
}
R.classList.add('listo');
