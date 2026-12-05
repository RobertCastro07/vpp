#!/usr/bin/env node
/* ================================================
   Visual Point Panamá — rotulo-envio.js

   Rótulo de envío para los paquetes a clientes: 8 por hoja carta,
   para imprimir en papel normal, llenar a mano y recortar.
   Deja en herramientas/rotulo-envio/:

     rotulo-envio-8-carta.pdf   1 hoja carta con 8 rótulos (2 × 4) de
                                10,2 × 6,5 cm al corte, con líneas de recorte
     vista-previa.png           un rótulo de cerca
     vista-previa-hoja.png      la hoja completa

   Remitente: la empresa, con Instagram y web (sin sucursal ni WhatsApp,
   a pedido del usuario). El PDF es vectorial y lleva las fuentes incrustadas.

   Uso (desde la raíz del repo):
     node herramientas/rotulo-envio.js
   Necesita Playwright (Chromium).
================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { UI, MARCAS } = require('./iconos');

const RAIZ = path.join(__dirname, '..');
const SALIDA = path.join(__dirname, 'rotulo-envio');
const INSTAGRAM = '@visualpointpanama';
const WEB = 'visualpointopticas.com';
const FRASE = 'Tu visión merece lo mejor.'; // la del inicio del sitio

// Hoja carta (pulgadas): 2 columnas × 4 filas pegadas, separadas solo por las líneas de recorte.
// Márgenes de 1/4 in a los lados (lo imprime cualquier impresora) y arriba un poco más para la nota.
const HOJA = { ancho: 8.5, alto: 11 };
const G = { cols: 2, filas: 4, izq: 0.25, arriba: 0.42, ancho: 4, alto: 2.575 };

const b64 = (f) => fs.readFileSync(path.join(RAIZ, f)).toString('base64');

// Logo claro (arco dorado + letras blancas) para el lomo negro, recortado al dibujo
function logo() {
  const svg = fs.readFileSync(path.join(RAIZ, 'images/logo/logo-lb-trp.svg'), 'utf8');
  return svg
    .replace(/<\?xml[^>]*>\s*/, '')
    .replace(/<svg[^>]*>/, '<svg class="e__logo" xmlns="http://www.w3.org/2000/svg" viewBox="5 76 1188 410" role="img" aria-label="Visual Point Óptica Panamá">');
}

// Íconos de trazo (24×24). Lucide (ISC) + pictogramas de manejo estilo ISO 780.
const ICO = {
  usuario: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  telefono: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  casa: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  pin: UI['map-pin'],
  referencia: UI['navigation'],
  tijera: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
  fragil: '<path d="M7 2h10l-.6 6.2A4.4 4.4 0 0 1 12 12.4a4.4 4.4 0 0 1-4.4-4.2Z"/><path d="m11.2 2.4 1.6 2.5-2 1.6 1.4 2.2"/><path d="M12 12.4V20"/><path d="M8 21.5h8"/>',
  arriba: '<path d="M7.5 19V5"/><path d="m4 8.5 3.5-3.5L11 8.5"/><path d="M16.5 19V5"/><path d="m13 8.5 3.5-3.5L20 8.5"/><path d="M3 21.5h18"/>',
};
const ico = (n, c) => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
const instagram = `<svg class="e__ig-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${MARCAS.instagram}"/></svg>`;

const lab = (icono, texto, clase = '') => `<span class="e__lab ${clase}">${ico(icono, 'e__lab-ico')}${texto}</span>`;
const linea = '<span class="e__linea"></span>';

const ROTULO = `
<div class="e__in">
  <aside class="e__lomo">
    <svg class="e__arcos" viewBox="0 0 30 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M-14 99 Q 15 52 44 99"/><path d="M-20 101 Q 15 40 50 101"/>
    </svg>
    ${logo()}
    <div class="e__de">
      <p class="e__k">De · Remitente</p>
      <p class="e__emp">Ópticas Visual<br>Point Panamá</p>
      <p class="e__ig">${instagram}<span>${INSTAGRAM}</span></p>
      <p class="e__web">${WEB}</p>
    </div>
    <div class="e__fragil">
      <p class="e__pics">${ico('fragil', 'e__pic e__pic--oro')}${ico('arriba', 'e__pic')}</p>
      <p class="e__frag">Frágil</p>
      <p class="e__frag2">Contiene lentes</p>
    </div>
  </aside>

  <section class="e__cuerpo">
    <header class="e__cab">
      <p class="e__para">Para<span>Destinatario</span></p>
      <p class="e__num">N.º${linea}</p>
    </header>
    <div class="e__datos">
      <div class="e__f e__f--nombre">${lab('usuario', 'Nombre')}${linea}</div>
      <div class="e__f e__f--doble">${lab('telefono', 'Teléfono')}${linea}${lab('pin', 'Ciudad', 'e__lab--2')}${linea}</div>
      <div class="e__f">${lab('casa', 'Dirección')}${linea}</div>
      <div class="e__f e__f--sigue">${linea}</div>
      <div class="e__f">${lab('referencia', 'Referencia')}${linea}</div>
    </div>
    <p class="e__frase"><svg class="e__punto" viewBox="0 0 2 2" aria-hidden="true"><circle cx="1" cy="1" r="1"/></svg>${FRASE}</p>
  </section>
</div>`;

// Líneas de recorte punteadas de borde a borde de la hoja, y tijeras
function recorte() {
  const xs = [];
  for (let c = 0; c <= G.cols; c++) xs.push(G.izq + c * G.ancho);
  const ys = [];
  for (let f = 0; f <= G.filas; f++) ys.push(G.arriba + f * G.alto);
  const v = xs.map((x) => `<line x1="${x}" y1="0" x2="${x}" y2="${HOJA.alto}"/>`);
  const h = ys.map((y) => `<line x1="0" y1="${y}" x2="${HOJA.ancho}" y2="${y}"/>`);
  return { xs, ys, svg: `<svg class="corte" viewBox="0 0 ${HOJA.ancho} ${HOJA.alto}" aria-hidden="true">${v.join('')}${h.join('')}</svg>` };
}

function html() {
  const { xs, ys, svg } = recorte();
  const rotulos = [];
  for (let f = 0; f < G.filas; f++) {
    for (let c = 0; c < G.cols; c++) {
      rotulos.push(`<article class="e" style="left:${xs[c]}in;top:${ys[f]}in">${ROTULO}</article>`);
    }
  }
  const tijera = (x, y, giro) =>
    `<span class="tijera" style="left:${x}in;top:${y}in;transform:translate(-50%,-50%) rotate(${giro}deg)">${ico('tijera', 'tijera__ico')}</span>`;

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Rótulos de envío · Visual Point Panamá</title>
<style>
@font-face{font-family:'Montserrat';src:url(data:font/woff2;base64,${b64('fonts/montserrat-latin-variable.woff2')}) format('woff2');font-weight:100 900}
@font-face{font-family:'Open Sans';src:url(data:font/woff2;base64,${b64('fonts/opensans-latin-variable.woff2')}) format('woff2');font-weight:300 800}
@page{size:letter;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#fff}
body{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-font-smoothing:antialiased}

/* ---------- Hoja ---------- */
.hoja{position:relative;width:${HOJA.ancho}in;height:${HOJA.alto}in;overflow:hidden;background:#fff}
.corte{position:absolute;inset:0;width:100%;height:100%}
.corte line{stroke:#9b9b9b;stroke-width:.009;stroke-dasharray:.055 .04}
.tijera{position:absolute;display:grid;place-items:center;width:5.6mm;height:5.6mm;background:#fff;border-radius:50%}
.tijera__ico{width:4mm;height:4mm;fill:none;stroke:#6f6f6f;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.nota{position:absolute;top:.2in;font:600 6.5pt/1 'Open Sans',sans-serif;letter-spacing:.02em;color:#8f8f8f}
.nota b{font-weight:700;color:#5f5f5f}
.nota--i{left:.42in}
.nota--d{right:.42in;text-align:right}

/* ---------- Rótulo: 4 × 2,575 in al corte; la tarjeta queda a 2,4 mm de las líneas ---------- */
.e{--oro:#F5C800;--oro-osc:#C9A800;--tinta:#111;--gris:#777;--linea:#b5b5b5;--col:17.4mm;
  position:absolute;width:${G.ancho}in;height:${G.alto}in;padding:2.4mm;color:#1a1a1a;font-family:'Open Sans',sans-serif}
.e__in{display:flex;height:100%;border:.3mm solid var(--tinta);border-radius:2.8mm;overflow:hidden;background:#fff}

/* Lomo: logo, remitente y aviso de frágil */
.e__lomo{position:relative;flex:none;width:22mm;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;
  padding:3.8mm 2mm 3.2mm;color:#fff;border-right:.8mm solid var(--oro);
  background:radial-gradient(30mm 22mm at 50% -4mm,rgba(245,200,0,.17),rgba(245,200,0,0) 72%),linear-gradient(180deg,#1b1a17 0%,#111 45%,#0c0c0b 100%)}
.e__lomo>*{position:relative}
.e__lomo>.e__arcos{position:absolute;left:0;bottom:0;width:100%;height:100%}
.e__arcos path{fill:none;stroke:var(--oro);stroke-linecap:round;stroke-width:.32}
.e__arcos path:first-child{opacity:.38}
.e__arcos path:last-child{opacity:.16}
.e__logo{display:block;width:17.2mm;height:auto}
.e__de{padding-top:2.1mm;width:100%;display:flex;flex-direction:column;align-items:center}
.e__de::before{content:"";position:absolute;top:0;left:50%;width:5mm;height:.3mm;margin-left:-2.5mm;background:var(--oro)}
.e__k{font:700 1.3mm/1 'Montserrat',sans-serif;letter-spacing:.2em;text-transform:uppercase;color:var(--oro);padding-left:.2em}
.e__emp{margin-top:1.1mm;font:700 2mm/1.2 'Montserrat',sans-serif;color:#fff}
.e__ig{display:flex;align-items:center;gap:.6mm;margin-top:1.3mm;font:600 1.5mm/1 'Open Sans',sans-serif;color:rgba(255,255,255,.88);white-space:nowrap}
.e__ig-ico{width:1.9mm;height:1.9mm;flex:none;fill:var(--oro)}
.e__web{margin-top:.9mm;font:600 1.45mm/1 'Open Sans',sans-serif;color:rgba(255,255,255,.66);white-space:nowrap}
.e__fragil{display:flex;flex-direction:column;align-items:center}
.e__pics{display:flex;gap:1.3mm}
.e__pic{width:4.3mm;height:4.3mm;fill:none;stroke:#fff;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.e__pic--oro{stroke:var(--oro)}
.e__frag{margin-top:1.2mm;font:800 2.75mm/1 'Montserrat',sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#fff;padding-left:.22em}
.e__frag2{margin-top:.8mm;font:600 1.4mm/1 'Open Sans',sans-serif;letter-spacing:.05em;color:var(--oro)}

/* Cuerpo: datos del cliente, etiquetas alineadas en una columna y líneas para escribir */
.e__cuerpo{flex:1;min-width:0;display:flex;flex-direction:column;padding:3mm 3.6mm 2.4mm 3.8mm}
.e__cab{display:flex;align-items:flex-start;justify-content:space-between;gap:3mm}
.e__para{position:relative;display:flex;align-items:baseline;gap:1.6mm;padding-bottom:1.4mm;font:800 4.7mm/1 'Montserrat',sans-serif;letter-spacing:.02em;text-transform:uppercase;color:var(--tinta)}
.e__para::after{content:"";position:absolute;left:0;bottom:0;width:7.5mm;height:.7mm;border-radius:.35mm;background:var(--oro)}
.e__para span{font:700 1.45mm/1 'Montserrat',sans-serif;letter-spacing:.2em;color:var(--gris)}
.e__num{display:flex;align-items:flex-end;gap:1mm;width:17mm;margin-top:.4mm;font:700 1.6mm/1 'Montserrat',sans-serif;letter-spacing:.08em;color:var(--gris)}
.e__num .e__linea{height:3.8mm}

.e__datos{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-evenly;margin-top:.6mm}
.e__f{display:flex;align-items:flex-end;min-width:0}
.e__lab{flex:none;width:var(--col);display:flex;align-items:flex-end;gap:.9mm;padding-bottom:.55mm;
  font:700 1.45mm/1 'Montserrat',sans-serif;letter-spacing:.11em;text-transform:uppercase;color:var(--gris);white-space:nowrap}
.e__lab-ico{width:2.5mm;height:2.5mm;flex:none;margin-bottom:-.2mm;fill:none;stroke:var(--oro-osc);stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}
.e__lab--2{width:auto;margin-left:2.4mm;padding-right:1.2mm}
.e__linea{display:block;flex:1;min-width:0;height:6.2mm;border-bottom:.25mm solid var(--linea)}
.e__f--nombre .e__linea{height:7.6mm;border-bottom:.35mm solid var(--tinta)}
.e__f--nombre .e__lab{color:var(--tinta)}
.e__f--doble .e__linea:nth-child(2){flex:1.15}
.e__f--sigue{padding-left:var(--col)}

.e__frase{margin-top:.8mm;display:flex;align-items:center;justify-content:flex-end;gap:1.3mm;font:600 1.5mm/1 'Montserrat',sans-serif;letter-spacing:.06em;color:#8a8a8a}
.e__punto{flex:none;width:1.1mm;height:1.1mm;fill:var(--oro)}
</style>
</head>
<body>
<main class="hoja">
  ${svg}
  ${rotulos.join('\n  ')}
  ${tijera(xs[1], 0.24, 90)}
  ${tijera(0.16, ys[1], 0)}
  <p class="nota nota--i"><b>Visual Point Panamá</b> · Rótulos de envío · 8 por hoja carta</p>
  <p class="nota nota--d">Imprime a tamaño real (100 %) · Recorta por las líneas punteadas</p>
</main>
</body>
</html>
`;
}

async function main() {
  fs.mkdirSync(SALIDA, { recursive: true });
  const fuente = path.join(SALIDA, '.rotulo.html');
  fs.writeFileSync(fuente, html());

  const navegador = await chromium.launch();
  const errores = [];
  try {
    const pagina = await navegador.newPage({ viewport: { width: 816, height: 1056 } });
    pagina.on('pageerror', (e) => errores.push(e.message));
    pagina.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
    await pagina.goto('file://' + fuente);
    await pagina.evaluate(() => document.fonts.ready);

    // Nada se sale de su caja, el lomo no queda apretado y la nota no cruza las líneas de recorte
    const malos = await pagina.evaluate((corteCentro) => {
      const fuera = [];
      document.querySelectorAll('.e__in, .e__lomo, .e__cuerpo, .e__datos').forEach((el) => {
        if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) fuera.push(el.className);
      });
      const lomo = document.querySelector('.e__lomo').getBoundingClientRect();
      ['.e__ig', '.e__web', '.e__frag', '.e__emp'].forEach((s) => {
        const r = document.querySelector(s).getBoundingClientRect();
        if (r.left < lomo.left + 2 || r.right > lomo.right - 2) fuera.push(s + ' (ancho)');
      });
      const de = document.querySelector('.e__de').getBoundingClientRect();
      const fr = document.querySelector('.e__fragil').getBoundingClientRect();
      if (de.bottom + 6 > fr.top) fuera.push('lomo apretado');
      // cada etiqueta cabe en su columna
      document.querySelector('.e').querySelectorAll('.e__lab').forEach((l) => {
        if (l.scrollWidth > l.clientWidth + 1) fuera.push('etiqueta ' + l.textContent);
      });
      // la línea del teléfono y la de la ciudad tienen espacio para escribir (≥ 15 mm)
      const mm = 96 / 25.4;
      document.querySelector('.e__f--doble').querySelectorAll('.e__linea').forEach((l, i) => {
        if (l.getBoundingClientRect().width < 15 * mm) fuera.push('línea corta ' + i);
      });
      const x = corteCentro * 96;
      if (document.querySelector('.nota--i').getBoundingClientRect().right > x - 20) fuera.push('nota izquierda');
      if (document.querySelector('.nota--d').getBoundingClientRect().left < x + 20) fuera.push('nota derecha');
      return fuera;
    }, G.izq + G.ancho);
    if (malos.length) throw new Error('Se sale o queda apretado: ' + malos.join(', '));

    await pagina.pdf({ path: path.join(SALIDA, 'rotulo-envio-8-carta.pdf'), preferCSSPageSize: true, printBackground: true });
    console.log('✓ rotulo-envio-8-carta.pdf');

    const hoja = await navegador.newPage({ viewport: { width: 816, height: 1056 }, deviceScaleFactor: 2 });
    await hoja.goto('file://' + fuente);
    await hoja.evaluate(() => document.fonts.ready);
    await hoja.screenshot({ path: path.join(SALIDA, 'vista-previa-hoja.png') });
    await hoja.close();
    const cerca = await navegador.newPage({ viewport: { width: 816, height: 1056 }, deviceScaleFactor: 4 });
    await cerca.goto('file://' + fuente);
    await cerca.evaluate(() => document.fonts.ready);
    await cerca.locator('.e').first().screenshot({ path: path.join(SALIDA, 'vista-previa.png') });
    console.log('✓ vista-previa.png, vista-previa-hoja.png');
  } finally {
    await navegador.close();
    fs.unlinkSync(fuente);
  }
  if (errores.length) throw new Error('Errores en la página:\n' + errores.join('\n'));
}

main().catch((e) => { console.error(e); process.exit(1); });
