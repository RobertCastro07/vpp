#!/usr/bin/env node
/* ================================================
   Visual Point Panamá — rotulo-envio.js

   Rótulo de envío para los paquetes a clientes: 6 por hoja carta,
   para imprimir y llenar a mano. Deja en herramientas/rotulo-envio/:

     rotulo-envio-6-carta.pdf   1 hoja carta con 6 rótulos de 4 × 3⅓ in
                                (10,2 × 8,5 cm), con marcas de corte
     vista-previa.png           un rótulo de cerca
     vista-previa-hoja.png      la hoja completa

   La distribución es la de las hojas de etiquetas de 6 por hoja
   (4 × 3⅓ in, tipo Avery 5164/8164): sirve en papel normal (se
   recorta por las marcas) o en hoja de etiquetas adhesivas.

   Remitente: la empresa con el WhatsApp central (sin sucursal, a pedido
   del usuario). El PDF es vectorial y lleva las fuentes incrustadas.

   Uso (desde la raíz del repo):
     node herramientas/rotulo-envio.js
   Necesita Playwright (Chromium).
================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { MARCAS } = require('./iconos');

const RAIZ = path.join(__dirname, '..');
const SALIDA = path.join(__dirname, 'rotulo-envio');
const WHATSAPP = '+507 6096-4657'; // central
const WEB = 'visualpointopticas.com';
const INSTAGRAM = '@visualpointpanama';
const FRASE = 'Tu visión merece lo mejor.'; // la del inicio del sitio

// Hoja de 6 (pulgadas): 2 columnas × 3 filas
const HOJA = { ancho: 8.5, alto: 11 };
const ET = { ancho: 4, alto: 10 / 3, izq: 0.15625, arriba: 0.5, pasoX: 4.1875, pasoY: 10 / 3 };

const b64 = (f) => fs.readFileSync(path.join(RAIZ, f)).toString('base64');

// Logo claro (arco dorado + letras blancas) para el lomo negro, recortado al dibujo
function logo() {
  const svg = fs.readFileSync(path.join(RAIZ, 'images/logo/logo-lb-trp.svg'), 'utf8');
  return svg
    .replace(/<\?xml[^>]*>\s*/, '')
    .replace(/<svg[^>]*>/, '<svg class="e__logo" xmlns="http://www.w3.org/2000/svg" viewBox="5 76 1188 410" role="img" aria-label="Visual Point Óptica Panamá">');
}

// Pictogramas de manejo (estilo ISO 780): frágil y este lado arriba
const ICO = {
  fragil: '<path d="M7 2h10l-.6 6.2A4.4 4.4 0 0 1 12 12.4a4.4 4.4 0 0 1-4.4-4.2Z"/><path d="m11.2 2.4 1.6 2.5-2 1.6 1.4 2.2"/><path d="M12 12.4V20"/><path d="M8 21.5h8"/>',
  arriba: '<path d="M7.5 19V5"/><path d="m4 8.5 3.5-3.5L11 8.5"/><path d="M16.5 19V5"/><path d="m13 8.5 3.5-3.5L20 8.5"/><path d="M3 21.5h18"/>',
};
const ico = (n, c = '') => `<svg class="e__ico ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
const marca = (n) => `<svg class="e__wa" viewBox="0 0 24 24" aria-hidden="true"><path d="${MARCAS[n]}"/></svg>`;

const campo = (etiqueta, clase = '') =>
  `<div class="e__campo ${clase}"><span class="e__lab">${etiqueta}</span><span class="e__linea"></span></div>`;

const ROTULO = `
<div class="e__in">
  <aside class="e__lomo">
    <svg class="e__arcos" viewBox="0 0 30 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M-14 99 Q 15 52 44 99"/><path d="M-20 101 Q 15 40 50 101"/>
    </svg>
    ${logo()}
    <div class="e__de">
      <p class="e__k">De · Remitente</p>
      <p class="e__emp">Ópticas Visual Point Panamá</p>
      <p class="e__tel">${marca('whatsapp')}<span>${WHATSAPP}</span></p>
      <p class="e__ig">${marca('instagram')}<span>${INSTAGRAM}</span></p>
      <p class="e__web">${WEB}</p>
    </div>
    <div class="e__fragil">
      <p class="e__pics">${ico('fragil', 'e__ico--oro')}${ico('arriba')}</p>
      <p class="e__frag">Frágil</p>
      <p class="e__frag2">Contiene lentes</p>
    </div>
  </aside>

  <section class="e__cuerpo">
    <header class="e__cab">
      <p class="e__para">Para<span>Destinatario</span></p>
      <p class="e__num">N.º<span class="e__linea"></span></p>
    </header>
    ${campo('Nombre', 'e__campo--nombre')}
    <div class="e__fila">
      ${campo('Teléfono / WhatsApp')}
      ${campo('Ciudad / Provincia')}
    </div>
    <div class="e__campo e__campo--dir"><span class="e__lab">Dirección</span><span class="e__linea"></span><span class="e__linea"></span><span class="e__linea"></span></div>
    ${campo('Referencia')}
    <p class="e__frase"><span></span>${FRASE}</p>
  </section>
</div>`;

function marcas() {
  // Bordes de corte: x de cada columna, y de cada fila (pulgadas)
  const xs = [];
  for (let c = 0; c < 2; c++) xs.push(ET.izq + c * ET.pasoX, ET.izq + c * ET.pasoX + ET.ancho);
  const ys = [];
  for (let f = 0; f <= 3; f++) ys.push(ET.arriba + f * ET.pasoY);
  const L = [];
  const fin = ys[3];
  xs.forEach((x) => {
    L.push([x, 0.18, x, ET.arriba - 0.08]);
    L.push([x, fin + 0.08, x, HOJA.alto - 0.18]);
  });
  ys.forEach((y) => {
    L.push([0.02, y, ET.izq - 0.04, y]);
    L.push([xs[3] + 0.04, y, HOJA.ancho - 0.02, y]);
    L.push([xs[1] + 0.04, y, xs[2] - 0.04, y]); // canal entre columnas
  });
  const lineas = L.map(([x1, y1, x2, y2]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`).join('');
  return `<svg class="marcas" viewBox="0 0 ${HOJA.ancho} ${HOJA.alto}" aria-hidden="true">${lineas}</svg>`;
}

function html() {
  const rotulos = [];
  for (let f = 0; f < 3; f++) {
    for (let c = 0; c < 2; c++) {
      rotulos.push(`<article class="e" style="left:${ET.izq + c * ET.pasoX}in;top:${ET.arriba + f * ET.pasoY}in">${ROTULO}</article>`);
    }
  }
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Rótulo de envío · Visual Point Panamá</title>
<style>
@font-face{font-family:'Montserrat';src:url(data:font/woff2;base64,${b64('fonts/montserrat-latin-variable.woff2')}) format('woff2');font-weight:100 900}
@font-face{font-family:'Open Sans';src:url(data:font/woff2;base64,${b64('fonts/opensans-latin-variable.woff2')}) format('woff2');font-weight:300 800}
@page{size:letter;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#fff}
body{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-font-smoothing:antialiased}

.hoja{position:relative;width:${HOJA.ancho}in;height:${HOJA.alto}in;overflow:hidden;background:#fff}
.marcas{position:absolute;inset:0;width:100%;height:100%}
.marcas line{stroke:#9a9a9a;stroke-width:.006}
.pie{position:absolute;bottom:.2in;font:600 6.5pt/1 'Open Sans',sans-serif;letter-spacing:.02em;color:#9a9a9a}
.pie--i{left:.5in}
.pie--d{right:.5in;text-align:right}
.pie b{font-weight:700;color:#6b6b6b}

/* ---------- Un rótulo: 4 × 3⅓ in ---------- */
.e{--oro:#F5C800;--tinta:#111;--gris:#7a7a7a;--linea:#b9b9b9;
  position:absolute;width:${ET.ancho}in;height:${ET.alto}in;padding:1.7mm;color:#1a1a1a;font-family:'Open Sans',sans-serif}
.e__in{display:flex;height:100%;border:.3mm solid var(--tinta);border-radius:3mm;overflow:hidden;background:#fff}

/* Lomo negro con el logo, el remitente y el aviso de frágil */
.e__lomo{position:relative;flex:none;width:29mm;display:flex;flex-direction:column;align-items:center;text-align:center;
  justify-content:space-between;padding:4.8mm 2.6mm 4mm;color:#fff;border-right:.9mm solid var(--oro);
  background:radial-gradient(34mm 26mm at 50% -4mm,rgba(245,200,0,.17),rgba(245,200,0,0) 72%),linear-gradient(180deg,#1b1a17 0%,#111 45%,#0c0c0b 100%)}
.e__lomo>*{position:relative}
.e__lomo>.e__arcos{position:absolute;left:0;bottom:0;width:100%;height:100%}
.e__arcos path{fill:none;stroke:var(--oro);stroke-linecap:round;stroke-width:.32}
.e__arcos path:first-child{opacity:.38}
.e__arcos path:last-child{opacity:.16}
.e__logo{display:block;width:22mm;height:auto}
.e__de{padding-top:2.6mm;width:100%;display:flex;flex-direction:column;align-items:center}
.e__de::before{content:"";position:absolute;top:0;left:50%;width:6mm;height:.35mm;margin-left:-3mm;background:var(--oro)}
.e__k{font:700 1.45mm/1 'Montserrat',sans-serif;letter-spacing:.2em;text-transform:uppercase;color:var(--oro);padding-left:.2em}
.e__emp{margin-top:1.3mm;font:700 2.2mm/1.22 'Montserrat',sans-serif;color:#fff}
.e__tel{display:flex;align-items:center;gap:.9mm;margin-top:1.5mm;font:700 2.15mm/1 'Montserrat',sans-serif;color:#fff;white-space:nowrap}
.e__wa{width:2.6mm;height:2.6mm;fill:var(--oro);flex:none}
.e__ig{display:flex;align-items:center;gap:.8mm;margin-top:1.3mm;font:600 1.75mm/1 'Open Sans',sans-serif;color:rgba(255,255,255,.85);white-space:nowrap}
.e__ig .e__wa{width:2.2mm;height:2.2mm}
.e__web{margin-top:1.1mm;font:600 1.65mm/1 'Open Sans',sans-serif;color:rgba(255,255,255,.72);white-space:nowrap}

.e__fragil{display:flex;flex-direction:column;align-items:center}
.e__pics{display:flex;gap:1.6mm}
.e__ico{width:5.2mm;height:5.2mm;fill:none;stroke:#fff;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.e__ico--oro{stroke:var(--oro)}
.e__frag{margin-top:1.4mm;font:800 3.3mm/1 'Montserrat',sans-serif;letter-spacing:.24em;text-transform:uppercase;color:#fff;padding-left:.24em}
.e__frag2{margin-top:.9mm;font:600 1.6mm/1 'Open Sans',sans-serif;letter-spacing:.06em;color:var(--oro)}

/* Cuerpo: datos del cliente, con líneas para escribir a mano */
.e__cuerpo{flex:1;min-width:0;display:flex;flex-direction:column;padding:3.6mm 4.4mm 3mm 4.6mm}
.e__cab{display:flex;align-items:flex-start;justify-content:space-between;gap:3mm}
.e__para{position:relative;display:flex;align-items:baseline;gap:1.8mm;font:800 5.6mm/1 'Montserrat',sans-serif;letter-spacing:.02em;text-transform:uppercase;color:var(--tinta);padding-bottom:1.7mm}
.e__para::after{content:"";position:absolute;left:0;bottom:0;width:9mm;height:.8mm;border-radius:.4mm;background:var(--oro)}
.e__para span{font:700 1.65mm/1 'Montserrat',sans-serif;letter-spacing:.2em;color:var(--gris)}
.e__num{display:flex;align-items:flex-end;gap:1mm;width:19mm;margin-top:.6mm;font:700 1.8mm/1 'Montserrat',sans-serif;letter-spacing:.08em;color:var(--gris)}
.e__num .e__linea{flex:1;height:4.4mm}

.e__campo{display:flex;flex-direction:column;min-width:0;margin-top:2.9mm}
.e__lab{font:700 1.55mm/1 'Montserrat',sans-serif;letter-spacing:.16em;text-transform:uppercase;color:var(--gris)}
.e__linea{display:block;height:6.5mm;border-bottom:.25mm solid var(--linea)}
.e__campo--nombre{margin-top:3.4mm}
.e__campo--nombre .e__linea{height:8.2mm;border-bottom:.35mm solid var(--tinta)}
.e__fila{display:grid;grid-template-columns:1fr 1fr;gap:3.2mm}
.e__campo--dir .e__linea{height:6.4mm}

.e__frase{margin-top:auto;padding-top:2mm;display:flex;align-items:center;gap:1.6mm;justify-content:flex-end;font:600 1.75mm/1 'Montserrat',sans-serif;letter-spacing:.06em;color:#8a8a8a}
.e__frase span{width:1.3mm;height:1.3mm;border-radius:50%;background:var(--oro)}
</style>
</head>
<body>
<main class="hoja">
  ${marcas()}
  ${rotulos.join('\n  ')}
  <p class="pie pie--i"><b>Visual Point Panamá</b> · Rótulo de envío · 6 por hoja carta · 10,2 × 8,5 cm</p>
  <p class="pie pie--d">Imprime a tamaño real (100 %) · Recorta por las marcas</p>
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

    // Nada se sale de su caja, y el lomo no queda apretado
    const malos = await pagina.evaluate(() => {
      const fuera = [];
      document.querySelectorAll('.e__in, .e__lomo, .e__cuerpo').forEach((el) => {
        if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) fuera.push(el.className);
      });
      const lomo = document.querySelector('.e__lomo').getBoundingClientRect();
      ['.e__web', '.e__tel', '.e__ig', '.e__frag'].forEach((s) => {
        const r = document.querySelector(s).getBoundingClientRect();
        if (r.left < lomo.left + 2 || r.right > lomo.right - 2) fuera.push(s + ' (ancho)');
      });
      const de = document.querySelector('.e__de').getBoundingClientRect();
      const fr = document.querySelector('.e__fragil').getBoundingClientRect();
      if (de.bottom + 8 > fr.top) fuera.push('lomo apretado');
      // la nota del pie no cruza las marcas de corte del centro (x = 4,156 y 4,344 in)
      if (document.querySelector('.pie--i').getBoundingClientRect().right > 4.1 * 96) fuera.push('pie izquierdo');
      if (document.querySelector('.pie--d').getBoundingClientRect().left < 4.4 * 96) fuera.push('pie derecho');
      return fuera;
    });
    if (malos.length) throw new Error('Se sale o queda apretado: ' + malos.join(', '));

    await pagina.pdf({ path: path.join(SALIDA, 'rotulo-envio-6-carta.pdf'), preferCSSPageSize: true, printBackground: true });
    console.log('✓ rotulo-envio-6-carta.pdf');

    const zoom = await navegador.newPage({ viewport: { width: 816, height: 1056 }, deviceScaleFactor: 2 });
    await zoom.goto('file://' + fuente);
    await zoom.evaluate(() => document.fonts.ready);
    await zoom.screenshot({ path: path.join(SALIDA, 'vista-previa-hoja.png') });
    await zoom.close();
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
