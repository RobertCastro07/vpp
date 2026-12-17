/* Exporta el flyer de beneficios a JPG para WhatsApp.
   Uso: node herramientas/flyer-beneficios/exportar.js
   Salida (en esta carpeta), 1080×1350 (4:5) a 1,5x → 1620×2025:
     flyer-beneficios.jpg           versión normal
     flyer-beneficios-navidad.jpg   la misma con decoración navideña (?navidad=1) */
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const AQUI = __dirname;
const FUENTE = pathToFileURL(path.join(AQUI, 'flyer.html')).href;
const FORMATOS = [
  { nombre: 'flyer-beneficios.jpg', query: '' },
  { nombre: 'flyer-beneficios-navidad.jpg', query: '?navidad=1' },
];

(async () => {
  const navegador = await chromium.launch();
  for (const f of FORMATOS) {
    const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1.5 });
    const errores = [];
    pagina.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
    pagina.on('pageerror', (e) => errores.push(e.message));
    pagina.on('requestfailed', (r) => errores.push('No cargó: ' + r.url()));
    await pagina.goto(FUENTE + f.query, { waitUntil: 'load' });
    await pagina.waitForSelector('html[data-listo]');
    const problemas = await pagina.evaluate(() => {
      const L = document.querySelector('.lienzo').getBoundingClientRect();
      const pie = document.querySelector('.pie').getBoundingClientRect();
      const fuera = (el, tope) => { const r = el.getBoundingClientRect(); return r.bottom > tope || r.right > L.right || r.left < L.left; };
      const p = [
        // ningún bloque debajo del pie ni fuera del lienzo
        ...[...document.querySelectorAll('.titulo, .consulta, .cond, .elige, .gafas')].filter((el) => fuera(el, pie.top)).map((el) => 'fuera: ' + el.className),
        ...[...document.querySelectorAll('.pie__cta, .pie__web')].filter((el) => fuera(el, L.bottom - 36)).map((el) => 'fuera: ' + el.className),
        // el texto de cada cristal cabe dentro del cristal (12 px de aire arriba y abajo, 24 a los lados)
        ...[...document.querySelectorAll('.cristal')].filter((el) => {
          const c = el.getBoundingClientRect();
          return [...el.children].some((h) => { const r = h.getBoundingClientRect(); return r.top < c.top + 12 || r.bottom > c.bottom - 12 || r.left < c.left + 24 || r.right > c.right - 24; });
        }).map((el) => 'cristal apretado: ' + el.className),
      ];
      // la "o" del puente no toca el texto de los cristales
      const o = document.querySelector('.gafas__o').getBoundingClientRect();
      const choca = (a, b, m) => a.left < b.right + m && a.right > b.left - m && a.top < b.bottom + m && a.bottom > b.top - m;
      const textos = [...document.querySelectorAll('.top__logo, .titulo, .consulta, .cond, .elige, .cristal > *, .pie > *')];
      textos.forEach((t) => {
        // rango real del texto (no el bloque), medido sobre sus letras
        const rg = document.createRange(); rg.selectNodeContents(t);
        const rs = t.tagName === 'IMG' ? [t.getBoundingClientRect()] : [...rg.getClientRects()];
        if (rs.some((r) => choca(o, r, 14))) p.push('la o toca: ' + t.className);
        // ninguna pieza de la decoración navideña sobre el texto
        document.querySelectorAll('.deco .pieza:not(.guirnalda):not(.lazo), .deco .hilo').forEach((d) => {
          const b = d.getBoundingClientRect();
          if (rs.some((r) => choca(b, r, 10))) p.push('adorno sobre texto: ' + d.className + ' / ' + t.className);
        });
      });
      // la guirnalda no baja hasta el logo
      const lg = document.querySelector('.top__logo').getBoundingClientRect();
      document.querySelectorAll('.deco .guirnalda ellipse, .deco .guirnalda circle').forEach((b) => {
        const r = b.getBoundingClientRect();
        if (r.right > lg.left - 20 && r.left < lg.right + 20 && r.bottom > lg.top + 4) p.push('guirnalda sobre el logo');
      });
      return p;
    });
    const caja = await pagina.evaluate(() => [...document.querySelectorAll('.top__logo, .titulo, .consulta, .cond, .elige, .gafas, .pie')].map((el) => { const r = el.getBoundingClientRect(); return [r.top, r.height].map(Math.round).join(','); }).join('|'));
    if (f.query) { if (caja !== globalThis.cajaNormal) problemas.push('la maqueta no es igual a la normal'); } else globalThis.cajaNormal = caja;
    if (errores.length || problemas.length) {
      console.error(f.nombre, { errores, problemas });
      process.exitCode = 1;
    }
    await pagina.screenshot({ path: path.join(AQUI, f.nombre), type: 'jpeg', quality: 90 });
    console.log('✓', f.nombre);
    await pagina.close();
  }
  await navegador.close();
})();
