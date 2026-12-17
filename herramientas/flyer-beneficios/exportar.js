/* Exporta el flyer de beneficios a JPG para WhatsApp.
   Uso: node herramientas/flyer-beneficios/exportar.js
   Salida (en esta carpeta):
     flyer-beneficios-chat.jpg    1080×1350 (a 1,5x: 1620×2025) para mandar por chat
     flyer-beneficios-estado.jpg  1080×1920 (a 1,5x: 1620×2880) para estados de WhatsApp */
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const AQUI = __dirname;
const FUENTE = pathToFileURL(path.join(AQUI, 'flyer.html')).href;
const FORMATOS = [
  { nombre: 'flyer-beneficios-chat.jpg', query: '', w: 1080, h: 1350 },
  { nombre: 'flyer-beneficios-estado.jpg', query: '?formato=estado', w: 1080, h: 1920 },
];

(async () => {
  const navegador = await chromium.launch();
  for (const f of FORMATOS) {
    const pagina = await navegador.newPage({ viewport: { width: f.w, height: f.h }, deviceScaleFactor: 1.5 });
    const errores = [];
    pagina.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
    pagina.on('requestfailed', (r) => errores.push('No cargó: ' + r.url()));
    await pagina.goto(FUENTE + f.query, { waitUntil: 'load' });
    await pagina.waitForSelector('html[data-listo]');
    // Ningún beneficio puede quedar debajo del pie ni salirse por la derecha
    const desborde = await pagina.evaluate(() => {
      const L = document.querySelector('.lienzo').getBoundingClientRect();
      const pie = document.querySelector('.pie').getBoundingClientRect();
      const fuera = (el, tope) => { const r = el.getBoundingClientRect(); return r.bottom > tope || r.right > L.right || r.left < L.left; };
      return [...[...document.querySelectorAll('.titulo, .consulta, .cond, .gafas')].filter((el) => fuera(el, pie.top)),
              ...[...document.querySelectorAll('.pie__cta, .pie__web')].filter((el) => fuera(el, L.bottom - 40)),
              // el texto de cada cristal tiene que caber dentro del cristal (con 12 px de aire arriba y abajo, 24 a los lados)
              ...[...document.querySelectorAll('.cristal')].filter((el) => {
                const c = el.getBoundingClientRect();
                return [...el.children].some((h) => { const r = h.getBoundingClientRect(); return r.top < c.top + 12 || r.bottom > c.bottom - 12 || r.left < c.left + 24 || r.right > c.right - 24; });
              })]
        .map((el) => el.className);
    });
    if (errores.length || desborde.length) {
      console.error(f.nombre, { errores, desborde });
      process.exitCode = 1;
    }
    await pagina.screenshot({ path: path.join(AQUI, f.nombre), type: 'jpeg', quality: 90 });
    console.log('✓', f.nombre);
    await pagina.close();
  }
  await navegador.close();
})();
