/* El Mirador: una tarde como DBA del Hotel Pakari, armando una vista para cada área. Cada pedido se abre con la llave que deja el anterior y, de cada jugada,
   el navegador solo abre la respuesta de lo que la persona ejecutó (ver cifra.js). Las respuestas son las que dio SQL Server. */
(() => {
  'use strict';
  if (!window.DATOS || !window.Cifra || !window.STICKERS || !window.crypto || !crypto.subtle) {
    document.getElementById('app').innerHTML = '<p class="cargando">No se pudo cargar el juego. Revise su conexión, use un navegador actualizado y recargue la página.</p>';
    return;
  }
  const D = window.DATOS, C = window.Cifra, S = window.STICKERS, app = document.getElementById('app');
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const KEY = 'el-mirador-v1';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norma = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const espera = ms => new Promise(r => setTimeout(r, QUIETO ? 0 : ms));
  const IC = {
    check: '<path d="M4.5 12.5l5 5L19.5 7"/>', cruz: '<path d="M6 6l12 12M18 6L6 18"/>', flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    estrella: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z"/>', reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
    toque: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8.5"/>', lee: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12.5h5"/>',
    corre: '<path d="M7 4l13 8-13 8z"/>', atras: '<path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/>', imprimir: '<path d="M7 9V3.5h10V9M7 17.5H4V10h16v7.5h-3M7 14h10v6.5H7z"/>',
    borra: '<path d="M9 5h11v14H9l-6-7zM12.5 9.5l5 5M17.5 9.5l-5 5"/>', nota: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.5h.01"/>', base: '<ellipse cx="12" cy="5.5" rx="7.5" ry="3"/><path d="M4.5 5.5v13c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-13M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>',
  };
  const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true" fill="${c.includes('fill') ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;
  const COLORES = ['#EAAA00', '#002C71', '#910048', '#002C38', '#CBD5E8', '#FDF3D1'];
  const PALABRAS = /\b(CREATE|ALTER|DROP|TRUNCATE|DELETE|UPDATE|INSERT|INTO|SELECT|FROM|WHERE|SET|VALUES|USE|DATABASE|TABLE|COLUMN|CONSTRAINT|ADD|CHECK|DEFAULT|BETWEEN|AND|NOT|NULL|FOREIGN|PRIMARY|KEY|REFERENCES|WITH|NOCHECK|IDENTITY|BEGIN|TRAN|COMMIT|ROLLBACK|COUNT|SUM|VIEW|SYNONYM|GRANT|ON|JOIN|AS|GROUP|ORDER|BY|OPTION|SCHEMABINDING|EXEC|EXECUTE|FOR|TO|USER|REVERT)\b/g;
  const sql = t => esc(t).replace(PALABRAS, '<b>$1</b>');
  const suma = a => a.reduce((x, y) => x + y, 0);

  let E = null, M = [], NOCHE = null, busy = false, sel = null, R = null, turno = 0, ultimaSalida = 0, avisar = false, descargando = false;
  window.__jg = { ocupado: () => busy, estado: () => E, paso: () => M[E.i], listo: () => !!R };                    // para el robot de pruebas
  const sello = e => { const s = D.sal + '|' + JSON.stringify(e, (k, x) => (k === 'f' ? undefined : x)); let a = 0x2f6b9c1d, b = 0x51ed27a3;
    for (let k = 0; k < s.length; k++) { const c = s.charCodeAt(k); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (b >>> 0).toString(36) + (a >>> 0).toString(36); };
  const guardar = () => { E.f = sello(E); try { localStorage.setItem(KEY, JSON.stringify(E)); } catch { /* sin almacenamiento: sigue en memoria */ } };
  const pts = () => suma(E.it.map(x => (x && x.p === 1 ? 1 : 0)));
  const previa = i => (i ? E.tok[i - 1] : '');
  const P = () => M[E.i], X = () => E.it[E.i] || (E.it[E.i] = { n: 0, p: null, d: 0, s: '', w: [] });
  const abrirPaso = async i => C.abrir(await C.llave(D.sal, E.v, 'paso', i, previa(i)), NOCHE.p[i]);
  const respuesta = async (i, oid) => C.abrir(await C.llave(D.sal, E.v, i, oid, previa(i)), M[i].r[oid]);
  function traer(v) {
    return new Promise((bien, mal) => { const s = document.createElement('script'); s.src = `d/${v}.js?v=${D.ver}`; s.onload = () => bien(window.NOCHE); s.onerror = () => mal(new Error('datos')); document.head.appendChild(s); });
  }
  async function cargar() { NOCHE = await traer(E.v); M = []; for (let i = 0; i <= E.i; i++) M[i] = await abrirPaso(i); }

  // ---------- piezas
  function top() {
    const p = P(), hechos = p.tk - 1 + (X().d && ultimaParte() ? 1 : 0), pct = Math.round(hechos / D.pedidos * 100);
    return `<header class="top no-imp"><div class="l1"><span class="marca">El Mirador</span><span class="stat" aria-label="Hora">${ic('reloj')}<b>${esc(p.hora)}</b></span>
      <span class="stat" aria-label="Puntos">${ic('estrella')}<b id="pts">${pts()}</b></span></div>
      <div class="ruta" role="progressbar" aria-label="Pedidos cerrados" aria-valuenow="${hechos}" aria-valuemin="0" aria-valuemax="${D.pedidos}"><i style="width:${pct}%"></i>
      ${Array.from({ length: D.pedidos + 1 }, (_, k) => `<u class="${k <= hechos ? 'on' : ''}" style="left:${k / D.pedidos * 100}%"></u>`).join('')}<span class="bici${X().d && ultimaParte() ? ' rueda' : ''}" style="left:${pct}%">${window.LLAVE}</span></div></header>`;
  }
  const ultimaParte = () => { const p = P(); return !p.parte || p.parte[0] === p.parte[1]; };
  const avatar = (a, q) => `<span class="av" aria-hidden="true">${esc(q[0])}</span>`;
  function dicho(t) { const k = t.indexOf(':'); return `<b>${esc(t.slice(0, k + 1))}</b>${esc(t.slice(k + 1))}`; }
  function tabla(t, cls = '') {
    const mal = new Set((t.mal || []).map(([i, j]) => i + ',' + j));
    return `<div class="tabla ${cls}${t.bien ? ' bien' : ''}"><h3>${esc(t.n)}</h3><table class="evid"><thead><tr>${t.cols.map(c => { const [a, b] = c.split('|'); return `<th>${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</th>`; }).join('')}</tr></thead>
      <tbody>${t.f.length ? t.f.map((f, i) => `<tr>${f.map((x, j) => `<td class="${mal.has(i + ',' + j) ? 'm' : ''}${x === 'NULL' ? ' nulo' : ''}">${esc(x)}</td>`).join('')}</tr>`).join('') : `<tr><td class="nulo" colspan="${t.cols.length}">sin filas</td></tr>`}</tbody></table></div>`;
  }
  function tablaToca(t, rids) {                                                  // las filas son botones
    const x = X(), g = `grid-template-columns:${t.cols.map((c, j) => Math.max(c.split('|')[0].length, ...t.f.map(f => f[j].length)) + 2 + 'fr').join(' ')}`;
    return `<div class="tabla toca"><h3>${esc(t.n)}</h3><div class="fr cab" style="${g}">${t.cols.map(c => { const [a, b] = c.split('|'); return `<span>${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</span>`; }).join('')}</div>
      ${t.f.map((f, i) => `<button class="fr${marca(rids[i])}" style="${g}" data-op="${rids[i]}"${x.d || x.w.includes(rids[i]) || R ? ' disabled' : ''}>${f.map(c => `<span>${esc(c)}</span>`).join('')}</button>`).join('')}</div>`;
  }
  const marca = oid => { const x = X(); return x.d && x.s === oid ? ' bien' : x.w.includes(oid) ? ' mal' : ''; };
  const consola = (con, t = 'Mensajes') => con.length ? `<div class="consola"><p class="ct">${esc(t)}</p>${con.map(([s, o, k]) => `<div class="cl"><pre class="cs">${sql(s)}</pre><pre class="co ${k ? 'si' : 'no'}">${ic(k ? 'check' : 'cruz')}<span>${esc(o)}</span></pre></div>`).join('')}</div>` : '';
  function toast(t) {
    let el = $('#toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.className = 'toast no-imp'; el.textContent = t; void el.offsetWidth; el.classList.add('ver'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('ver'), 4500);
  }
  function fiesta(n) {
    if (QUIETO) return;
    const c = document.createElement('div'); c.className = 'fiesta no-imp';
    c.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${COLORES[i % COLORES.length]};animation-delay:${(Math.random() * .5).toFixed(2)}s"></i>`).join('');
    document.body.appendChild(c); setTimeout(() => c.remove(), 2900);
  }

  // ---------- inicio
  function inicio() {
    app.innerHTML = `<section class="pant"><div class="heroe">${S.bien}</div><h1 class="banda">El Mirador</h1>
      <p class="ayuda">El Hotel Pakari estrena su sistema mañana a primera hora. Usted es el DBA: cada área le pide su propia ventana a los datos, una vista. Atienda los 10 pedidos. Lo que crea va directo a producción y verá lo que recibe cada área.</p>
      <div class="tarj como"><p>${ic('lee')}<span>Lea el pedido y mire las tablas del hotel.</span></p><p>${ic('toque')}<span>Arme la vista o elija el comando y ejecútelo.</span></p>
      <p>${ic('estrella')}<span>Solo cuenta el primer intento. Si algo sale mal, se revierte y prueba otra vez.</span></p></div>
      <form id="f" autocomplete="off"><p class="lbl" id="nomlb">Escriba su nombre y apellido</p><div id="nom" class="campo" role="textbox" aria-labelledby="nomlb" aria-multiline="false" tabindex="0" spellcheck="false" autocapitalize="words" autocorrect="off" enterkeyhint="go" inputmode="text"></div><p class="aviso" id="aviso"></p>
      <button class="btn oro" id="empezar" style="margin-top:14px">Empezar el turno ${ic('flecha')}</button></form></section>`;
  }
  async function empezar() {
    const nom = $('#nom').textContent.replace(/\s+/g, ' ').trim().slice(0, TOPE), nn = norma(nom);
    if (nn.split(' ').length < 2 || nn.length < 5) { $('#aviso').textContent = 'Escriba su nombre y su apellido.'; return; }
    const v = parseInt((await C.huella(D.sal, 'nombre', nn)).slice(0, 8), 16) % D.n;                               // la variante sale del nombre
    E = { nom, nn, v, t0: Date.now(), t1: 0, i: 0, it: [], tok: [], sal: 0, inc: 0 };
    await cargar(); guardar(); sel = null; R = null; pintar(); window.scrollTo(0, 0);
  }

  // ---------- el pedido
  function pedido() {
    const p = P(), partes = p.parte ? `, parte ${p.parte[0]}` : '';
    return `<div class="etq"><span>Pedido ${p.tk} de ${D.pedidos}${partes}</span><span class="cont">${esc(p.area)}</span></div>
      <div class="chat">${avatar(p.area, p.quien)}<div class="globo"><b>${esc(p.quien)} · ${esc(p.area)}</b><p>${esc(p.pide)}</p>${p.puntos ? `<ol>${p.puntos.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}</div></div>
      ${p.script ? `<pre class="cod">${sql(p.script)}</pre>` : ''}
      ${p.estado ? `<div class="estado">${ic('base')}<p>${esc(p.estado.t)} <b>${esc(p.estado.b)}</b>. ${esc(p.estado.d)}</p></div>` : ''}
      ${(p.vista || []).map((t, k) => p.mec === 'fila' && k === p.toca ? '' : tabla(t)).join('')}
      ${p.nota ? `<p class="nota">${ic('nota')}<span>${esc(p.nota)}</span></p>` : ''}${p.msj ? consola(p.msj) : ''}`;
  }
  function jugada() {
    const p = P(), x = X(), fijo = !!(x.d || R);
    const dis = fijo ? ' disabled' : '';
    if (p.mec === 'fila') return tablaToca(p.vista[p.toca], p.filas);
    if (p.mec === 'linea') return `<div class="lineas">${p.lineas.map(([o, t], k) => `<button class="ln${marca(o)}" data-op="${o}"${x.d || x.w.includes(o) || R ? ' disabled' : ''}><i>${k + 1}</i><pre>${sql(t)}</pre></button>`).join('')}</div>`;
    if (p.mec === 'elegir') return `<div class="guiones">${p.guiones.map(([o, ss, rot]) => `<button class="gu${sel === o ? ' sel' : ''}${marca(o)}" data-sel="${o}"${dis || (x.w.includes(o) ? ' disabled' : '')}>${rot ? `<small>${esc(rot)}</small>` : ''}${ss.map(t => `<pre>${sql(t)}</pre>`).join('')}</button>`).join('')}</div>`;
    if (p.mec === 'orden') {
      const s = sel || [];
      return `<div class="guiones">${p.cartas.map(([o, t]) => { const k = s.indexOf(o); return `<button class="gu ca${k >= 0 ? ' sel' : ''}" data-carta="${o}"${dis || (k < 0 && s.length >= p.max ? ' disabled' : '')}><i class="num">${k >= 0 ? k + 1 : ''}</i><pre>${sql(t)}</pre></button>`; }).join('')}</div>`;
    }
    const s = sel || {};                                                         // armar
    const linea = t => esc(t).split(/(\{\w+\})/).map(q => { const m = /^\{(\w+)\}$/.exec(q); if (!m) return sql(q.replace(/&#39;/g, "'")); const h = p.huecos.find(z => z.id === m[1]), o = h.ops.find(z => z[0] === s[h.id]); const pv = o && (o.length > 2 ? o[2] : o[1]); return pv ? `<span class="hu on">${esc(pv)}</span>` : `<span class="hu">${o ? 'nada' : esc(h.ph)}</span>`; }).join('');
    return `<pre class="cod arma">${p.codigo.map(linea).join('\n')}</pre>
      ${p.huecos.map(h => `<div class="hueco"><p>${esc(h.lb)}</p><div class="fichas${h.ops.some(o => o[1].length > 14) ? ' una' : ''}">${h.ops.map(([o, t]) => `<button class="fi${s[h.id] === o ? ' sel' : ''}" data-h="${h.id}" data-f="${o}"${dis}>${esc(t)}</button>`).join('')}</div></div>`).join('')}`;
  }
  const completo = () => { const p = P(); return p.mec === 'elegir' ? !!sel : p.mec === 'orden' ? !!(sel && sel.length) : p.mec === 'armar' ? !!sel && p.huecos.every(h => sel[h.id]) : false; };
  const oidActual = () => { const p = P(); return p.mec === 'elegir' ? sel : p.mec === 'orden' ? sel.join('-') : p.huecos.map(h => sel[h.id]).join('-'); };
  function dock() {
    const p = P(), x = X();
    if (x.d) return `<div class="dock no-imp"><button class="btn oro" id="sig">${E.i + 1 >= D.tot ? 'Cerrar el turno y ver mi bitácora' : ultimaParte() ? 'Siguiente pedido' : 'Continuar el pedido'} ${ic('flecha')}</button></div>`;
    if (R) return `<div class="dock no-imp"><button class="btn" id="otra">${ic('atras')}${p.mec === 'fila' || p.mec === 'linea' ? 'Intentar otra vez' : 'Revertir e intentar otra vez'}</button></div>`;
    if (p.mec === 'fila' || p.mec === 'linea') return '';
    const borra = p.mec === 'orden' && sel && sel.length ? `<button class="btn sec chico" id="borra">${ic('borra')}Borrar orden</button>` : '';
    return `<div class="dock no-imp">${borra}<button class="btn" id="corre"${completo() ? '' : ' disabled'}>${ic('corre', 'fill')}Ejecutar en producción</button></div>`;
  }
  function reaccion() {
    if (!R) return '';
    const p = P(), x = X(), ok = !!R.k;
    const gana = ok ? `<span class="gana">${x.p ? 'Suma 1 punto.' : 'No suma: falló en el primer intento.'}</span>` : '';
    return `${consola(R.con, R.ct)}${R.qa.length ? `<div class="qa"><p class="ct">Comprobación</p>${R.qa.map(([t, k]) => `<p class="${k ? 'si' : 'no'}">${ic(k ? 'check' : 'cruz')}<span>${esc(t)}</span></p>`).join('')}</div>` : ''}${R.tab ? tabla(R.tab, 'despues') : ''}
      <div class="fb ${ok ? 'bien' : 'mal'}" role="status"><span class="stk">${S[R.st]}</span><div><p class="dice">${dicho(R.dice)}</p><p>${esc(R.pq)}</p>${gana}</div></div>`;
  }
  function pintarPedido() {
    const p = P();
    app.innerHTML = top() + `<section class="pant" data-id="${esc(p.id)}">${pedido()}<h2 class="preg">${ic('toque')}<span>${esc(p.accion)}</span></h2><div id="jug">${jugada()}</div><div id="rea">${reaccion()}</div>${dock()}</section>`;
  }
  async function animar() {                                                      // los mensajes salen uno por uno; nunca bloquea los botones
    const yo = ++turno, cosas = $$('#rea .cl, #rea .qa, #rea .despues, #rea .fb'), f = $('#rea .fb'), fin = !!(R && R.k);
    const c0 = $('#rea .consola') || cosas[0]; if (c0) c0.scrollIntoView({ block: 'start' });
    if (!QUIETO) {
      cosas.forEach(c => c.classList.add('oculta'));
      for (const c of cosas) { await espera(c.classList.contains('cl') ? 420 : 320); if (yo !== turno) return; c.classList.remove('oculta'); c.classList.add('entra'); }
    }
    if (yo !== turno) return;
    if (f) f.scrollIntoView({ block: 'nearest' });
    if (fin) fiesta(ultimaParte() ? 46 : 18);
  }
  async function responder(oid) {
    const p = P(), x = X(); if (x.d || R) return;
    const ent = await respuesta(E.i, oid);
    x.n++; if (x.n === 1) x.p = ent.k ? 1 : 0;
    if (ent.k) { x.d = 1; x.s = oid; E.tok[E.i] = ent.tok; } else { if (!x.w.includes(oid)) x.w.push(oid); if (p.mec !== 'fila' && p.mec !== 'linea') E.inc++; }
    R = ent; guardar(); pintarPedido();
    if (!ent.k && navigator.vibrate) navigator.vibrate(40);
    animar();
  }
  async function siguiente() {
    turno++; R = null; sel = null;
    if (E.i + 1 >= D.tot) { E.t1 = Date.now(); guardar(); fiesta(130); return pintar(); }
    M[E.i + 1] = await abrirPaso(E.i + 1); E.i++; guardar(); pintar(); window.scrollTo(0, 0);
  }

  // ---------- bitácora
  async function codigo() {
    const sec = (await C.abrir(await C.llave(D.sal, 'sec', E.v, E.tok.join(';')), NOCHE.sec)).sec;
    const mask = E.it.reduce((a, x, i) => a + (x && x.p === 1 ? 2 ** i : 0), 0);
    const cod = (await C.huella(sec, E.nn, E.v, mask)).slice(0, 8).toUpperCase();
    return `V${E.v + 1}-${pts()}-${mask.toString(36).toUpperCase()}-${cod}`;
  }
  async function informe() {
    const n = pts(), min = Math.max(1, Math.round((E.t1 - E.t0) / 60000)), nota = (n / D.tot * 10).toFixed(1).replace('.', ',');
    let linea = ''; try { linea = await codigo(); } catch { linea = 'No se pudo generar el código'; }
    const fecha = new Date(E.t1).toLocaleString('es-EC', { dateStyle: 'short', timeStyle: 'short' });
    const filas = M.map((p, i) => { const x = E.it[i]; return `<li class="${x.p ? 'si' : 'no'}">${ic(x.p ? 'check' : 'cruz')}<span>${p.tk}. ${esc(p.lab)}${x.p ? '' : `<small>Intentos: ${x.n}</small>`}</span></li>`; }).join('');
    const rep = M.filter((p, i) => !E.it[i].p).map(p => `<li>${esc(p.rep)}</li>`).join('');
    const frase = n / D.tot >= .9 ? 'Turno impecable.' : n / D.tot >= .7 ? 'Buen turno.' : 'Producción sobrevivió, pero hay cosas por repasar.';
    app.innerHTML = `<section class="pant rep" id="informe"><p class="ceja">Bitácora del Mirador</p><h1 id="quien">${esc(E.nom)}</h1>
      <dl class="datos"><dt>Fecha</dt><dd>${esc(fecha)}</dd><dt>Duración</dt><dd>${min} min</dd><dt>Variante</dt><dd>${E.v + 1} de ${D.n}</dd><dt>Ejecuciones fallidas</dt><dd id="inc">${E.inc}</dd><dt>Salidas de la página</dt><dd id="salidas">${E.sal}</dd></dl>
      <div class="total"><span class="num" id="total" data-pts="${n}">${n}</span><p>de ${D.tot} al primer intento<br>${nota} sobre 10. ${frase}</p></div>
      <div class="verif">Código de verificación<code id="linea">${esc(linea)}</code></div>
      <h3>Lo que hizo en este turno</h3><ul class="hizo">${filas}</ul>
      <h3>Qué practicar otra vez</h3>${rep ? `<ul>${rep}</ul>` : '<p>Nada: todo salió bien al primer intento.</p>'}
      <div class="botones no-imp"><button class="btn" id="imprimir">${ic('imprimir')}Guardar como PDF</button><button class="btn sec" id="nuevo">Empezar de nuevo</button></div></section>`;
  }

  // ---------- revisión de una bitácora: ...#revisar
  function revisar() {
    app.innerHTML = `<section class="pant"><h1 class="banda">Revisión</h1><p class="ayuda">Compruebe que una bitácora no fue alterada.</p>
      <form id="f" autocomplete="off"><label for="cl">Clave de revisión</label><input id="cl" type="password" required><p class="lbl" id="nolb" style="margin-top:12px">Nombre, como aparece en la bitácora</p><div id="no" class="campo" role="textbox" aria-labelledby="nolb" aria-multiline="false" tabindex="0" spellcheck="false" autocapitalize="words" autocorrect="off" inputmode="text"></div>
      <label for="li" style="margin-top:12px">Código de verificación</label><input id="li" type="text" required><button class="btn" id="ver" style="margin-top:14px">Revisar</button></form><div id="res"></div></section>`;
  }
  async function verificar() {
    const r = $('#res'), nn = norma($('#no').textContent), m = $('#li').value.trim().toUpperCase().match(/^V(\d+)-(\d+)-([0-9A-Z]+)-([0-9A-F]{8})$/);
    const dice = (c, t) => { r.className = 'res ' + c; r.textContent = t; };
    if (!m) return dice('mal', 'El código no tiene el formato de la bitácora.');
    let K; try { K = await C.abrir(await C.llaveClave($('#cl').value.trim(), D.sal), D.rev); } catch { return dice('mal', 'Clave de revisión incorrecta.'); }
    const v = +m[1] - 1, p = +m[2], mask = parseInt(m[3], 36), bits = K.lab.map((_, i) => Math.floor(mask / 2 ** i) % 2);
    const cod = (await C.huella(K.sec, nn, v, mask)).slice(0, 8).toUpperCase();
    if (cod !== m[4] || suma(bits) !== p || mask >= 2 ** K.lab.length) return dice('mal', 'No coincide: la bitácora fue alterada, o el nombre o el código están mal copiados.');
    const f = K.lab.filter((_, i) => !bits[i]);
    r.className = 'res bien'; r.innerHTML = `${ic('check')} Auténtica. Variante ${v + 1}, ${p} de ${K.lab.length} puntos.<br>${f.length ? 'Falló al primer intento: ' + f.map(esc).join('; ') + '.' : 'Sin errores en el primer intento.'}`;
  }

  // ---------- salidas de la página: se cuentan y aparecen en la bitácora (no bloquean ni reinician)
  function salida() { if (!E || E.t1 || descargando) return; const a = Date.now(); if (a - ultimaSalida < 1500) return; ultimaSalida = a; E.sal++; avisar = true; guardar(); }
  function regreso() { if (avisar && E && !E.t1) { avisar = false; toast(`Salió de esta página. Queda anotado en la bitácora (${E.sal}).`); } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) salida(); else regreso(); });
  window.addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus()) salida(); }, 250));
  window.addEventListener('focus', regreso);
  window.addEventListener('beforeunload', () => { descargando = true; });
  window.addEventListener('pagehide', () => { descargando = true; });

  // ---------- eventos
  const repinta = () => { $('#jug').innerHTML = jugada(); const d = $('.dock'), n = dock(); if (d) d.outerHTML = n; else if (n) $('.pant').insertAdjacentHTML('beforeend', n); };
  app.addEventListener('click', async ev => {
    const b = ev.target.closest && ev.target.closest('button'); if (!b || busy || b.disabled || b.id === 'empezar' || b.id === 'ver') return;
    if (b.dataset.h) { sel = { ...(sel || {}), [b.dataset.h]: b.dataset.f }; return repinta(); }
    if (b.dataset.carta) { const s = sel || [], o = b.dataset.carta; sel = s.includes(o) ? s.filter(z => z !== o) : [...s, o]; return repinta(); }
    if (b.dataset.sel) { sel = b.dataset.sel; return repinta(); }
    if (b.id === 'borra') { sel = null; return repinta(); }
    if (b.id === 'imprimir') return window.print();
    if (b.id === 'nuevo') { if (confirm('Se borrará esta bitácora de este dispositivo. ¿Ya la guardó?')) { try { localStorage.removeItem(KEY); } catch { /* nada */ } E = null; M = []; R = null; sel = null; pintar(); } return; }
    busy = true;
    try {
      if (b.dataset.op) await responder(b.dataset.op);
      else if (b.id === 'corre' && completo()) await responder(oidActual());
      else if (b.id === 'otra') { turno++; R = null; sel = null; pintarPedido(); $('.preg').scrollIntoView({ block: 'center' }); }
      else if (b.id === 'sig') await siguiente();
    } catch (e) { console.error(e); toast('Algo no cargó bien. Recargue la página: su avance está guardado.'); } finally { busy = false; }
  });
  app.addEventListener('submit', async ev => {
    ev.preventDefault(); if (busy) return; busy = true;
    try { if ($('#nom')) await empezar(); else if ($('#li')) await verificar(); } catch (e) { console.error(e); toast('No se pudo abrir el turno. Revise su conexión y pruebe otra vez.'); } finally { busy = false; }
  });
  // cuadros de texto editables (el nombre): una sola línea, texto plano, hasta 60 caracteres; Enter envía.
  // Mientras se escribe nunca se reescribe el contenido: hacerlo dejaba el cursor al inicio en algunos navegadores y teclados.
  const TOPE = 60;
  const campo = n => { const e = n && n.nodeType === 3 ? n.parentElement : n; return e && e.closest ? e.closest('.campo') : null; };
  const elegido = c => { const s = getSelection(); return s.rangeCount && c.contains(s.getRangeAt(0).commonAncestorContainer) ? s.toString().length : 0; };
  const alFinal = c => { const r = document.createRange(); r.selectNodeContents(c); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
  const enviar = c => { const f = c.closest('form'); if (f) f.requestSubmit(); };
  new MutationObserver(() => $$('.campo:not([contenteditable])').forEach(c => { try { c.contentEditable = 'plaintext-only'; } catch { /* sin modo de texto plano */ } if (!c.isContentEditable) c.contentEditable = 'true'; }))
    .observe(app, { childList: true, subtree: true });
  app.addEventListener('beforeinput', ev => {
    const c = campo(ev.target); if (!c) return;
    if (/^insert(Paragraph|LineBreak)$/.test(ev.inputType)) { ev.preventDefault(); enviar(c); return; }
    if (ev.inputType !== 'insertText' || !ev.data) return;
    const cabe = TOPE - (c.textContent.length - elegido(c));
    if (ev.data.length <= cabe) return;
    ev.preventDefault();
    const parte = ev.data.replace(/\s+/g, ' ').slice(0, Math.max(0, cabe));
    if (parte) queueMicrotask(() => document.execCommand('insertText', false, parte));
  });
  app.addEventListener('keydown', ev => { const c = campo(ev.target); if (c && ev.key === 'Enter') { ev.preventDefault(); enviar(c); } });
  app.addEventListener('paste', ev => {
    const c = campo(ev.target); if (!c) return; ev.preventDefault();
    const parte = (ev.clipboardData.getData('text/plain') || '').replace(/\s+/g, ' ').slice(0, Math.max(0, TOPE - c.textContent.length + elegido(c)));
    if (parte) document.execCommand('insertText', false, parte);
  });
  app.addEventListener('drop', ev => { if (campo(ev.target)) ev.preventDefault(); });
  app.addEventListener('click', ev => { const l = ev.target.closest && ev.target.closest('.lbl'); if (l) { const c = l.nextElementSibling; if (c && c.classList.contains('campo')) { c.focus(); alFinal(c); } } });
  window.addEventListener('hashchange', () => { if (!busy) pintar(); });

  function pintar() {
    if (location.hash === '#revisar') return revisar();
    if (!E) return inicio();
    if (E.t1) return informe();
    pintarPedido();
  }
  (async () => {
    try {
      try { E = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { E = null; }
      if (E && (!Array.isArray(E.it) || !Array.isArray(E.tok) || typeof E.v !== 'number')) E = null;
      if (E && E.f !== sello(E)) { E = null; try { localStorage.removeItem(KEY); } catch { /* nada */ } setTimeout(() => toast('El avance guardado en este dispositivo fue modificado: se descartó y hay que empezar de nuevo.'), 300); }
      if (E && location.hash !== '#revisar') {
        await cargar();
        const x = E.it[E.i]; if (!E.t1 && x && x.d) R = await respuesta(E.i, x.s);
      }
      pintar();
      if (E && !E.t1 && location.hash !== '#revisar' && (E.i || E.it.length)) toast('Retomamos donde quedó.');
    } catch (e) { console.error(e); app.innerHTML = '<p class="cargando">No se pudo abrir el juego. Recargue la página.</p>'; }
  })();
})();
