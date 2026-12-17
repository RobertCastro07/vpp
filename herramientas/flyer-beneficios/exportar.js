/* Exporta el flyer de beneficios a JPG para WhatsApp.
   Uso: node herramientas/flyer-beneficios/exportar.js
   Salida (en esta carpeta):
     flyer-beneficios-chat.jpg    1080×1350 (a 2x: 2160×2700) para mandar por chat
     flyer-beneficios-estado.jpg  1080×1920 (a 2x: 2160×3840) para estados de WhatsApp */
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
    const pagina = await navegador.newPage({ viewport: { width: f.w, height: f.h }, deviceScaleFactor: 2 });
    const errores = [];
    pagina.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
    pagina.on('requestfailed', (r) => errores.push('No cargó: ' + r.url()));
    await pagina.goto(FUENTE + f.query, { waitUntil: 'load' });
    await pagina.waitForSelector('html[data-listo]');
    // Nada se puede salir del lienzo (salvo el aro, que se recorta a propósito dentro del panel)
    const desborde = await pagina.evaluate(() => {
      const L = document.querySelector('.lienzo').getBoundingClientRect();
      return [...document.querySelectorAll('.cab, .cartilla, .pie, .linea__txt, .linea__grande')]
        .filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > L.bottom - 20 || r.right > L.right; })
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
