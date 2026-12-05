#!/usr/bin/env node
/* ================================================
   Visual Point Panamá — rotulo-envio.js

   Arma el rótulo de envío de paquetes en herramientas/rotulo-envio/:

     rotulo-envio.html       editable: se elige la sucursal que envía,
                             se escriben los datos del cliente y se imprime
                             (4×6 in o carta con 2 rótulos). Es un solo
                             archivo: funciona descargado, sin internet.
     rotulo-envio-4x6.pdf    en blanco, para llenar a mano (impresora de
                             etiquetas 4×6 in / 10,2×15,2 cm)
     rotulo-envio-carta.pdf  en blanco, 2 rótulos por hoja carta para recortar
     vista-previa.png        cómo se ve el rótulo

   Los datos de remitente (sucursal, referencia, WhatsApp) salen de
   js/sucursales.js: si cambia una sucursal, volver a correr esto.

   Uso (desde la raíz del repo):
     node herramientas/rotulo-envio.js
   Necesita Playwright (Chromium).
================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { chromium } = require('playwright');

const RAIZ = path.join(__dirname, '..');
const SALIDA = path.join(__dirname, 'rotulo-envio');
const CENTRAL = '50760964657'; // WhatsApp central

function cargarSucursales() {
  const codigo = fs.readFileSync(path.join(RAIZ, 'js/sucursales.js'), 'utf8');
  const ctx = { document: { addEventListener() {}, getElementById() { return null; } }, window: {} };
  vm.createContext(ctx);
  vm.runInContext(codigo + '\n;globalThis.__S = SUCURSALES;', ctx);
  return ctx.__S;
}

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const b64 = (f) => fs.readFileSync(path.join(RAIZ, f)).toString('base64');
const wa = (n) => `+507 ${n.slice(3, 7)}-${n.slice(7)}`;

// Logo para fondo claro: arco dorado + letras negras, recortado al dibujo
function logo() {
  const svg = fs.readFileSync(path.join(RAIZ, 'images/logo/logo-lb-trp.svg'), 'utf8');
  return svg
    .replace(/<\?xml[^>]*>\s*/, '')
    .replace(/fill="#fff"/g, 'fill="#1a1a1a"')
    .replace(/<svg[^>]*>/, '<svg class="r__logo" xmlns="http://www.w3.org/2000/svg" viewBox="5 76 1188 410" role="img" aria-label="Visual Point Óptica Panamá">');
}

// Pictogramas de manejo (estilo ISO 780): frágil, este lado arriba, no mojar
const ICO = {
  fragil: '<path d="M7 2h10l-.6 6.2A4.4 4.4 0 0 1 12 12.4a4.4 4.4 0 0 1-4.4-4.2Z"/><path d="m11.2 2.4 1.6 2.5-2 1.6 1.4 2.2"/><path d="M12 12.4V20"/><path d="M8 21.5h8"/>',
  arriba: '<path d="M7.5 19V5"/><path d="m4 8.5 3.5-3.5L11 8.5"/><path d="M16.5 19V5"/><path d="m13 8.5 3.5-3.5L20 8.5"/><path d="M3 21.5h18"/>',
  seco: '<path d="M12 4a9 9 0 0 1 9 8.5H3A9 9 0 0 1 12 4Z"/><path d="M12 12.5v6.2a2 2 0 0 1-4 0"/><path d="M12 2v2"/><path d="M4 2.5 3 5"/><path d="M20 2.5 21 5"/>',
};
const ico = (n, c = '') => `<svg class="r__ico ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;

function html(sucursales) {
  const datos = sucursales.map((s) => ({
    nombre: s.nombre,
    dir: s.descripcion,
    zona: s.zona || '',
    wa: wa(s.whatsapp || CENTRAL),
  }));
  const opciones = datos.map((s, i) => `<option value="${i}">${esc(s.nombre)}</option>`).join('');
  const linea = (clase, etiqueta, extra = '') =>
    `<span class="r__in ${clase}" contenteditable="true" role="textbox" aria-label="${esc(etiqueta)}" ${extra}></span>`;
  const campo = (etiqueta, clase = '', extra = '') =>
    `<div class="r__campo"><span class="r__lab">${etiqueta}</span>${linea(clase, etiqueta, extra)}</div>`;
  const chk = (t) => `<label class="r__chk"><input type="checkbox"><span class="r__box" aria-hidden="true"></span>${t}</label>`;

  const rotulo = `
<article class="r">
  <header class="r__cab">
    ${logo()}
    <div class="r__de">
      <p class="r__h">De · Remitente</p>
      <p class="r__emp">Ópticas Visual Point Panamá</p>
      <p class="r__suc"><span class="r__k">Sucursal</span>${linea('r__in--suc', 'Sucursal', 'data-suc')}</p>
      <p class="r__dir" data-dir></p>
      <p class="r__wa">WhatsApp <b data-wa>${wa(CENTRAL)}</b> · visualpointopticas.com</p>
    </div>
  </header>

  <section class="r__para">
    <p class="r__banda"><span>Para</span> Destinatario</p>
    <div class="r__cuerpo">
      ${campo('Nombre', 'r__in--nombre')}
      ${campo('Teléfono / WhatsApp')}
      <div class="r__campo"><span class="r__lab">Dirección</span>${linea('r__in--multi', 'Dirección', 'data-multi')}</div>
      <div class="r__fila">
        ${campo('Ciudad / Corregimiento')}
        ${campo('Provincia')}
      </div>
      ${campo('Referencia')}
    </div>
  </section>

  <section class="r__det">
    <div class="r__fila r__fila--3">
      ${campo('Fecha')}
      <div class="r__campo"><span class="r__lab">Bulto</span><span class="r__bulto">${linea('r__in--corto', 'Bulto número')}<i>de</i>${linea('r__in--corto', 'Total de bultos')}</span></div>
      ${campo('N.º de pedido / guía')}
    </div>
    <div class="r__contenido"><span class="r__lab">Contenido</span>${chk('Lentes')}${chk('Aros')}${chk('Lentes de contacto')}${chk('Otro')}</div>
  </section>

  <footer class="r__aviso">
    ${ico('fragil', 'r__ico--oro')}
    <p><b>Frágil</b><span>Contiene lentes · Manéjese con cuidado</span></p>
    <span class="r__pic">${ico('arriba')}</span>
    <span class="r__pic">${ico('seco')}</span>
  </footer>
</article>`;

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, nofollow">
<title>Rótulo de envío · Visual Point Panamá</title>
<style id="pagina">@page{size:4in 6in;margin:0}</style>
<style>
@font-face{font-family:'Montserrat';src:url(data:font/woff2;base64,${b64('fonts/montserrat-latin-variable.woff2')}) format('woff2');font-weight:100 900}
@font-face{font-family:'Open Sans';src:url(data:font/woff2;base64,${b64('fonts/opensans-latin-variable.woff2')}) format('woff2');font-weight:300 800}
*{box-sizing:border-box;margin:0;padding:0}
:root{--oro:#F5C800;--oro-osc:#C9A800;--tinta:#111;--texto:#1a1a1a;--gris:#6b7280;--linea:#a3a3a3}
html{-webkit-text-size-adjust:100%}
body{font-family:'Open Sans',Arial,sans-serif;color:var(--texto);background:#ebe8e1;-webkit-print-color-adjust:exact;print-color-adjust:exact}

/* ---------- Barra de herramientas (solo pantalla) ---------- */
.barra{position:sticky;top:0;z-index:5;background:var(--tinta);color:#fff;border-bottom:3px solid var(--oro);padding:12px 16px}
.barra__in{max-width:860px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px 16px}
.barra h1{flex:1 1 100%;font:800 17px/1.2 'Montserrat',sans-serif;letter-spacing:.01em}
.barra h1 span{color:var(--oro)}
.ctl{display:flex;flex-direction:column;gap:5px;font:700 11px/1 'Montserrat',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.7)}
.ctl select{min-height:44px;min-width:230px;max-width:100%;padding:0 12px;border-radius:8px;border:1px solid rgba(255,255,255,.25);background:#1d1d1d;color:#fff;font:600 15px 'Open Sans',sans-serif}
.seg{display:flex;border:1px solid rgba(255,255,255,.25);border-radius:8px;overflow:hidden}
.seg label{position:relative}
.seg input{position:absolute;opacity:0;inset:0;cursor:pointer}
.seg span{display:flex;align-items:center;min-height:44px;padding:0 14px;font:600 14px 'Open Sans',sans-serif;letter-spacing:0;text-transform:none;color:#fff;cursor:pointer}
.seg input:checked+span{background:var(--oro);color:#111}
.seg input:focus-visible+span{outline:2px solid #fff;outline-offset:-4px}
.btns{display:flex;gap:10px;margin-left:auto}
.btn{min-height:44px;padding:0 18px;border-radius:8px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;font:700 14px 'Montserrat',sans-serif;cursor:pointer}
.btn--oro{background:var(--oro);border-color:var(--oro);color:#111}
.btn:hover{border-color:var(--oro)}
.btn--oro:hover{background:var(--oro-osc)}
.btn:focus-visible,.ctl select:focus-visible{outline:2px solid #fff;outline-offset:2px}
.ayuda{max-width:860px;margin:14px auto 0;padding:0 16px;font-size:14px;line-height:1.5;color:#4b4b4b}

.hojas{display:flex;flex-wrap:wrap;justify-content:center;gap:24px;padding:20px 12px 48px}
.r{box-shadow:0 4px 20px rgba(0,0,0,.12)}
.nota{display:none}

/* ---------- El rótulo: 4×6 in ---------- */
.r{position:relative;width:101.6mm;height:152.4mm;flex:none;display:flex;flex-direction:column;gap:3mm;padding:4.6mm 5mm 4.6mm;background:#fff;overflow:hidden}
.r__in{display:block;outline:none;word-break:break-word;border-bottom:.3mm solid var(--linea);font:600 3.5mm/1.3 'Open Sans',sans-serif;color:#111;min-height:6.2mm;padding:1.5mm .5mm .4mm}
.r__in:focus{background-color:rgba(245,200,0,.14);border-bottom-color:var(--oro-osc)}
.r__lab{font:700 1.85mm/1 'Montserrat',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--gris)}

.r__cab{display:flex;align-items:flex-start;gap:3.6mm;padding-bottom:2.6mm;border-bottom:.7mm solid var(--oro)}
.r__logo{display:block;width:27mm;height:auto;flex:none;margin-top:.4mm}
.r__de{flex:1;min-width:0;font-size:2.3mm;line-height:1.35;color:#3a3a3a}
.r__h{font:700 1.85mm/1 'Montserrat',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--gris);margin-bottom:1mm}
.r__emp{font:800 2.95mm/1.15 'Montserrat',sans-serif;color:#111}
.r__suc{display:flex;align-items:flex-end;gap:1.2mm;margin-top:.5mm}
.r__k{font-weight:600;padding-bottom:.6mm}
.r__in--suc{flex:1;min-width:0;min-height:4.8mm;padding:.8mm .3mm .3mm;font:700 2.5mm/1.25 'Montserrat',sans-serif}
.r__suc.lleno .r__in--suc{border-bottom-color:transparent;padding-left:0}
.r__dir{margin-top:.3mm;font-size:2.15mm;line-height:1.3}
.r__dir:empty{display:none}
.r__wa{margin-top:.5mm}
.r__wa b{color:#111;font-weight:700}

.r__para{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;border:.6mm solid var(--tinta);border-radius:2mm;overflow:hidden}
.r__banda{display:flex;align-items:baseline;gap:2mm;background:var(--tinta);color:#fff;padding:1.7mm 3mm 1.5mm;font:700 2.4mm/1 'Montserrat',sans-serif;letter-spacing:.16em;text-transform:uppercase}
.r__banda span{font-size:4mm;font-weight:800;letter-spacing:.06em;color:var(--oro)}
.r__cuerpo{flex:1;min-height:0;display:flex;flex-direction:column;gap:1.5mm;padding:2mm 3mm 2.6mm;overflow:hidden}
.r__campo{display:flex;flex-direction:column;min-width:0}
.r__in--nombre{min-height:9mm;padding-top:2.2mm;font:800 5mm/1.2 'Montserrat',sans-serif}
.r__in--multi{min-height:19.5mm;border-bottom:0;padding:0 .5mm;line-height:6.5mm;font-size:3.5mm;
  background:linear-gradient(var(--linea),var(--linea)) 0 6.2mm/100% .3mm no-repeat,linear-gradient(var(--linea),var(--linea)) 0 12.7mm/100% .3mm no-repeat,linear-gradient(var(--linea),var(--linea)) 0 19.2mm/100% .3mm no-repeat}
.r__fila{display:grid;grid-template-columns:1fr 1fr;gap:3mm}
.r__fila--3{grid-template-columns:1fr .82fr 1.25fr;gap:2.6mm}

.r__det{display:flex;flex-direction:column;gap:2.4mm;padding:0 .5mm}
.r__bulto{display:flex;align-items:flex-end;gap:1.4mm}
.r__bulto i{font:600 2.6mm/1 'Open Sans',sans-serif;font-style:normal;color:var(--gris);padding-bottom:1mm}
.r__in--corto{flex:1;min-width:0;text-align:center}
.r__contenido{display:flex;flex-wrap:wrap;align-items:center;gap:1.6mm 2.8mm}
.r__contenido .r__lab{margin-right:.4mm}
.r__chk{position:relative;display:inline-flex;align-items:center;gap:1.2mm;font:600 2.6mm/1 'Open Sans',sans-serif;color:#222;cursor:pointer}
.r__chk input{position:absolute;opacity:0;width:1px;height:1px}
.r__box{width:3.3mm;height:3.3mm;border:.35mm solid #333;border-radius:.6mm;display:grid;place-items:center}
.r__chk input:checked+.r__box{background:var(--tinta);border-color:var(--tinta)}
.r__chk input:checked+.r__box::after{content:"";width:1.7mm;height:.9mm;border:solid var(--oro);border-width:0 0 .45mm .45mm;transform:translateY(-.25mm) rotate(-45deg)}
.r__chk input:focus-visible+.r__box{outline:.5mm solid var(--oro-osc);outline-offset:.4mm}

.r__aviso{display:flex;align-items:center;gap:2.6mm;background:var(--tinta);color:#fff;border-radius:2mm;padding:2.2mm 2.8mm}
.r__ico{width:7mm;height:7mm;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.r__ico--oro{color:var(--oro);width:8mm;height:8mm}
.r__aviso p{flex:1;display:flex;flex-direction:column;gap:.8mm;min-width:0}
.r__aviso b{font:800 4.6mm/1 'Montserrat',sans-serif;letter-spacing:.14em;text-transform:uppercase}
.r__aviso p span{font:600 2.2mm/1.2 'Open Sans',sans-serif;color:rgba(255,255,255,.82)}
.r__pic{display:grid;place-items:center;width:9mm;height:9mm;border:.3mm solid rgba(255,255,255,.55);border-radius:1.2mm}
.r__pic .r__ico{width:6.4mm;height:6.4mm}

/* ---------- Hoja carta: 2 rótulos, para recortar ---------- */
body[data-hoja="carta"] .hojas{gap:0}
body[data-hoja="carta"] .r{outline:.3mm dashed #8a8a8a;outline-offset:0}

/* ---------- Celular: el rótulo se achica para caber ---------- */
@media screen and (max-width:430px){
  .hojas{zoom:.86}
  .btns{margin-left:0;width:100%}
  .btn{flex:1}
  .ctl,.ctl select{width:100%}
}

@media print{
  html,body{background:#fff}
  .barra,.ayuda{display:none}
  .hojas{display:flex;flex-wrap:nowrap;justify-content:center;gap:0;padding:0;zoom:1}
  .r{box-shadow:none}
  .r__in,.r__in--multi{background-color:transparent}
  body[data-hoja="carta"] .hojas{padding-top:12mm}
  body[data-hoja="carta"] .nota{display:block;text-align:center;margin-top:4mm;font:600 9pt 'Open Sans',sans-serif;color:#6b7280}
}
</style>
</head>
<body data-hoja="4x6">
<div class="barra">
  <div class="barra__in">
    <h1>Rótulo de envío <span>·</span> Visual Point Panamá</h1>
    <label class="ctl">Sucursal que envía
      <select id="suc"><option value="">Sin sucursal (escribir a mano)</option>${opciones}</select>
    </label>
    <div class="ctl" role="radiogroup" aria-label="Tamaño de impresión">Tamaño
      <div class="seg">
        <label><input type="radio" name="hoja" value="4x6" checked><span>4×6 in (etiqueta)</span></label>
        <label><input type="radio" name="hoja" value="carta"><span>Carta · 2 por hoja</span></label>
      </div>
    </div>
    <div class="btns">
      <button class="btn" type="button" id="limpiar">Limpiar</button>
      <button class="btn btn--oro" type="button" id="imprimir">Imprimir</button>
    </div>
  </div>
</div>
<p class="ayuda">Toca cada línea para escribir los datos del cliente. Lo que dejes vacío sale como línea para llenar a mano. Al imprimir, usa escala 100 % (tamaño real).</p>

<main class="hojas" aria-label="Rótulos"></main>
<p class="nota">✂ Recorta por la línea punteada · cada rótulo mide 10,2 × 15,2 cm (4 × 6 in)</p>

<template id="tpl">${rotulo}</template>

<script>
(function () {
  'use strict';
  var SUC = ${JSON.stringify(datos)};
  var CENTRAL = ${JSON.stringify(wa(CENTRAL))};
  var hojas = document.querySelector('.hojas');
  var tpl = document.getElementById('tpl');
  var sel = document.getElementById('suc');
  var pagina = document.getElementById('pagina');
  var radios = document.querySelectorAll('input[name="hoja"]');
  var q = new URLSearchParams(location.search);
  var guardado = {};
  try { guardado = JSON.parse(localStorage.getItem('vp-rotulo') || '{}'); } catch (e) {}
  var hoja = q.get('hoja') || guardado.hoja || '4x6';
  if (hoja !== 'carta') hoja = '4x6';
  if (!q.has('hoja') && guardado.suc != null && SUC[guardado.suc]) sel.value = String(guardado.suc);

  function guardar() {
    try { localStorage.setItem('vp-rotulo', JSON.stringify({ hoja: hoja, suc: sel.value })); } catch (e) {}
  }
  function nuevo() { return tpl.content.firstElementChild.cloneNode(true); }

  function remitente() {
    var s = SUC[sel.value];
    hojas.querySelectorAll('.r').forEach(function (r) {
      var suc = r.querySelector('[data-suc]');
      suc.textContent = s ? s.nombre : '';
      suc.parentNode.classList.toggle('lleno', !!s);
      r.querySelector('[data-dir]').textContent = s ? s.dir + (s.zona && (s.nombre + s.dir).indexOf(s.zona.split(',')[0]) < 0 ? ' ' + s.zona + '.' : '') : '';
      r.querySelector('[data-wa]').textContent = s ? s.wa : CENTRAL;
    });
  }

  function aplicarHoja() {
    document.body.dataset.hoja = hoja;
    pagina.textContent = hoja === 'carta' ? '@page{size:letter;margin:0}' : '@page{size:4in 6in;margin:0}';
    radios.forEach(function (r) { r.checked = r.value === hoja; });
    var n = hoja === 'carta' ? 2 : 1;
    while (hojas.children.length < n) hojas.appendChild(nuevo());
    while (hojas.children.length > n) hojas.lastElementChild.remove();
    remitente();
  }

  radios.forEach(function (r) {
    r.addEventListener('change', function () { hoja = r.value; aplicarHoja(); guardar(); });
  });
  sel.addEventListener('change', function () { remitente(); guardar(); });
  document.getElementById('imprimir').addEventListener('click', function () { window.print(); });
  document.getElementById('limpiar').addEventListener('click', function () {
    if (!confirm('¿Borrar los datos del cliente?')) return;
    hojas.innerHTML = '';
    aplicarHoja();
  });

  // Una sola línea: Enter pasa al siguiente campo. Pegar: solo texto.
  hojas.addEventListener('keydown', function (e) {
    var t = e.target;
    if (e.key !== 'Enter' || !t.isContentEditable || t.hasAttribute('data-multi')) return;
    e.preventDefault();
    var campos = Array.prototype.slice.call(hojas.querySelectorAll('[contenteditable]'));
    var sig = campos[campos.indexOf(t) + 1];
    if (sig && sig.closest('.r') === t.closest('.r')) sig.focus(); else t.blur();
  });
  hojas.addEventListener('paste', function (e) {
    var t = e.target.closest && e.target.closest('[contenteditable]');
    if (!t) return;
    e.preventDefault();
    var txt = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
    if (!t.hasAttribute('data-multi')) txt = txt.replace(/\\s*\\n\\s*/g, ' ');
    document.execCommand('insertText', false, txt);
  });
  // Un campo que queda vacío vuelve a estar vacío de verdad (sin <br>), para que salga la línea
  hojas.addEventListener('focusout', function (e) {
    var t = e.target;
    if (t.isContentEditable && !t.textContent.trim()) t.innerHTML = '';
  });

  aplicarHoja();
})();
</script>
</body>
</html>
`;
}

async function main() {
  fs.mkdirSync(SALIDA, { recursive: true });
  const archivo = path.join(SALIDA, 'rotulo-envio.html');
  fs.writeFileSync(archivo, html(cargarSucursales()));
  const url = 'file://' + archivo;

  const navegador = await chromium.launch();
  const errores = [];
  const pagina = await navegador.newPage({ viewport: { width: 900, height: 1000 }, deviceScaleFactor: 2 });
  pagina.on('pageerror', (e) => errores.push(e.message));
  pagina.on('console', (m) => m.type() === 'error' && errores.push(m.text()));

  // Nada se sale de su caja (ni del rótulo ni del recuadro del destinatario)
  async function revisar() {
    const malos = await pagina.evaluate(() => {
      const fuera = [];
      document.querySelectorAll('.r, .r__cuerpo').forEach((el) => {
        if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) fuera.push(el.className);
      });
      return fuera;
    });
    if (malos.length) throw new Error('Contenido desbordado en: ' + malos.join(', '));
  }

  for (const [hoja, nombre] of [['4x6', 'rotulo-envio-4x6.pdf'], ['carta', 'rotulo-envio-carta.pdf']]) {
    await pagina.goto(`${url}?hoja=${hoja}`);
    await pagina.evaluate(() => document.fonts.ready);
    await revisar();
    await pagina.emulateMedia({ media: 'print' });
    await pagina.pdf({ path: path.join(SALIDA, nombre), preferCSSPageSize: true, printBackground: true });
    await pagina.emulateMedia({ media: 'screen' });
    console.log('✓', nombre);
  }

  // Vista previa del rótulo, con un remitente de ejemplo para que se vea el bloque completo
  await pagina.goto(`${url}?hoja=4x6`);
  await pagina.evaluate(() => document.fonts.ready);
  const total = (await pagina.locator('#suc option').count()) - 1;
  for (let i = 0; i < total; i++) { await pagina.selectOption('#suc', String(i)); await revisar(); }
  await pagina.selectOption('#suc', '1');
  await pagina.locator('.r').screenshot({ path: path.join(SALIDA, 'vista-previa.png') });
  console.log('✓ vista-previa.png');

  await navegador.close();
  if (errores.length) throw new Error('Errores en la página:\n' + errores.join('\n'));
  console.log('✓ rotulo-envio.html');
}

main().catch((e) => { console.error(e); process.exit(1); });
