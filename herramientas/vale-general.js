#!/usr/bin/env node
/* ================================================
   Visual Point Panamá — vale-general.js

   Arma las piezas de redes "¿Aceptan Vale General? Sí." (publicación
   orgánica) y las deja en herramientas/vale-general/:

     vale-general-post.jpg       1080×1350 (feed de Instagram/Facebook, 4:5)
     vale-general-historia.jpg   1080×1920 (historias y estados de WhatsApp, 9:16)

   Diseño (rehecho el 2026-12-11 a pedido del usuario: "no tanto amarillo",
   "que no se vea tan saturado", "nos encanta el buen diseño", y el aro de la
   marca propia B&A; elegido y afinado con tres jueces: estrategia orgánica,
   dirección de arte, claridad/cumplimiento): papel marfil, la pregunta
   "¿Aceptan Vale General?", un "Sí." gigante en negro con el punto dorado,
   la tarjeta real metida en una ranura del papel sobre la línea base del
   "Sí." (se lee "Sí. [tarjeta]") y un aro B&A debajo. El dorado es
   solo un acento (el punto y el filete del crédito).

   Archivos de la carpeta herramientas/vale-general/:
     tarjeta-vale-general.png   imagen oficial de la tarjeta, tal cual la
                                publica valegeneral.com (no se retoca ni se
                                le pasa a una IA). Sus datos son de muestra
                                (número, "Juan A. Pérez González", fechas,
                                RUC): la ranura la corta 6 px debajo del chip,
                                así que nunca se ven.
     aro-ba.jpg                 foto de producto de un aro de acetato negro
                                (generada con IA, ElevenLabs Nano Banana 3,
                                sin marcas) con el logo real de B&A Eyewear
                                estampado en dorado en la varilla. Fondo
                                blanco: se mezcla con multiply sobre el marfil.

   No va la promoción de los aros en esta pieza (junto al vale haría pensar
   que se combinan, y eso no está confirmado) ni "compártelo" en el arte
   (Meta lo castiga en la imagen; va en el texto de la publicación).

   Uso (desde la raíz del repo):
     node herramientas/vale-general.js
   Necesita Playwright (Chromium). Se niega a escribir si algo se sale del área
   segura, si dos bloques se tocan o si asoman los datos de muestra de la tarjeta.
================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const RAIZ = path.join(__dirname, '..');
const DIR = path.join(__dirname, 'vale-general');
const MARCA = 'Ópticas Visual Point Panamá';

const TARJETA = { archivo: 'tarjeta-vale-general.png', proporcion: 708 / 468 };
// Zonas de la tarjeta (fracción del alto): el chip termina en 0,496 y la fila
// del número (el primer dato de muestra) empieza en 0,56.
const CHIP = { abajo: 0.496 };
const DATOS = { arriba: 0.555 };
const BAJO_CHIP = 6; // la ranura corta la tarjeta 6 px debajo del chip

// El aro dentro de aro-ba.jpg (1344×756): contorno del aro y fin de su sombra.
const ARO = { archivo: 'aro-ba.jpg', ancho: 1344, x0: 105, x1: 1237, y0: 156, y1: 631, sombra: 652 };

const TINTA = '#141210';
const MARFIL = '#f3eee5';
const ORO = '#C29C52'; // dorado champaña, el mismo del logo B&A estampado en la varilla

/* Medidas de cada formato (px). seguro: área donde todo debe caber (la cuadrícula
   del perfil recorta el post a 3:4, ~34 px por lado; en historias la barra del
   perfil tapa ~250 px arriba y la de respuesta ~280 abajo, y el sticker de enlace
   va entre 1630 y 1740). base: línea base del texto. aro: de dónde a dónde va el
   aro (sin su sombra) y su borde de arriba. */
const FORMATOS = [
  {
    id: 'post', ancho: 1080, alto: 1350, margen: 80,
    seguro: { x0: 56, x1: 1024, y0: 30, y1: 1320 },
    logo: { y: 64, w: 240 },
    preg: { t: 64, base: 236 },
    si: { t: 430, base: 640 },
    aro: { x0: 140, x1: 1000, y: 704 },
    credito: { t: 22, y: 1096 },
    texto: { t: 36, y: 1138 },
    tarjeta: { max: 400, min: 320 },
  },
  {
    id: 'historia', ancho: 1080, alto: 1920, margen: 80,
    seguro: { x0: 56, x1: 1024, y0: 250, y1: 1610 },
    logo: { y: 262, w: 250 },
    preg: { t: 70, base: 462 },
    si: { t: 440, base: 872 },
    aro: { x0: 100, x1: 1000, y: 944 },
    credito: { t: 23, y: 1354 },
    texto: { t: 38, y: 1404 },
    tarjeta: { max: 430, min: 320 },
  },
];

const b64 = (f) => fs.readFileSync(f).toString('base64');
function archivo(nombre) {
  const f = path.join(DIR, nombre);
  if (!fs.existsSync(f)) throw new Error(`Falta ${path.relative(RAIZ, f)}`);
  return f;
}
const dataUri = (f) => `data:image/${path.extname(f).slice(1).replace('jpg', 'jpeg')};base64,${b64(f)}`;

const logoVP = fs.readFileSync(path.join(RAIZ, 'images/logo/logo-negro.svg'), 'utf8')
  .replace(/<\?xml[^>]*>\s*/, '')
  .replace(/<svg[^>]*>/, `<svg class="vp" xmlns="http://www.w3.org/2000/svg" viewBox="5 76 1188 410" role="img" aria-label="${MARCA}">`);

// Grano de papel (ruido SVG muy suave, multiplicado sobre el marfil)
const GRANO = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.3 0 0 0 0 0.25 0 0 0 0 0.18 0 0 0 1 0'/%3E%3C/filter%3E%3Crect width='240' height='240' filter='url(%23n)'/%3E%3C/svg%3E\")";

function css(f) {
  const s = (f.aro.x1 - f.aro.x0) / (ARO.x1 - ARO.x0);
  return `
@font-face{font-family:'Montserrat';src:url(data:font/woff2;base64,${b64(path.join(RAIZ, 'fonts/montserrat-latin-variable.woff2'))}) format('woff2');font-weight:100 900}
@font-face{font-family:'Open Sans';src:url(data:font/woff2;base64,${b64(path.join(RAIZ, 'fonts/opensans-latin-variable.woff2'))}) format('woff2');font-weight:300 800}
*{box-sizing:border-box;margin:0;padding:0}
body{-webkit-font-smoothing:antialiased;background:#222}
.p{position:relative;overflow:hidden;width:${f.ancho}px;height:${f.alto}px;background:${MARFIL};color:${TINTA};font-family:'Open Sans',sans-serif}
.p::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:.07;mix-blend-mode:multiply;background-image:${GRANO}}
.vp{position:absolute;left:${f.margen}px;top:${f.logo.y}px;width:${f.logo.w}px;height:auto;display:block}
.preg{position:absolute;left:${f.margen}px;top:0;font:700 ${f.preg.t}px/1 'Montserrat',sans-serif;letter-spacing:-.025em;white-space:nowrap}
.si{position:absolute;left:0;top:0;overflow:visible}
.si text{font-family:'Montserrat',sans-serif;font-weight:800;font-size:${f.si.t}px;letter-spacing:-.07em;fill:${TINTA}}
.si tspan{fill:${ORO}}
.aro{position:absolute;left:${(f.aro.x0 - ARO.x0 * s).toFixed(1)}px;top:${(f.aro.y - ARO.y0 * s).toFixed(1)}px;width:${(ARO.ancho * s).toFixed(1)}px;display:block;mix-blend-mode:multiply}
.credito{position:absolute;left:${f.margen}px;top:${f.credito.y}px;display:flex;align-items:center;gap:16px;font:600 ${f.credito.t}px/1.2 'Montserrat',sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#6b6459;white-space:nowrap}
.credito::before{content:"";width:36px;height:2px;background:${ORO}}
.texto{position:absolute;left:${f.margen}px;top:${f.texto.y}px;font:400 ${f.texto.t}px/1.32 'Open Sans',sans-serif;color:#2d2a26;white-space:nowrap}
.texto b{font-weight:700;color:${TINTA}}
.bolsillo{position:absolute;left:0;top:0;width:${f.ancho}px;overflow:hidden}
.tarjeta{position:absolute;display:block;height:auto;filter:drop-shadow(0 10px 16px rgba(40,30,10,.26)) drop-shadow(0 2px 3px rgba(40,30,10,.18))}
.ranura{position:absolute;height:6px;border-radius:3px;background:#1a1a1a;box-shadow:0 -2px 3px rgba(0,0,0,.35),0 1px 0 rgba(255,255,255,.6)}
`;
}

function pieza(f, img) {
  return `<div class="p">
  ${logoVP}
  <div class="preg">¿Aceptan Vale General?</div>
  <svg class="si" width="${f.ancho}" height="${f.alto}" viewBox="0 0 ${f.ancho} ${f.alto}" aria-label="Sí."><text x="0" y="${f.si.base}">Sí<tspan>.</tspan></text></svg>
  <img class="aro" src="${img.aro}" alt="Aro negro con el logo de B&amp;A Eyewear">
  <div class="credito">B&amp;A Eyewear · nuestra marca propia</div>
  <p class="texto"><span class="l"><b>Úsalo en tus lentes</b></span><br><span class="l">en las 9 sucursales de</span><br><span class="l"><b>${MARCA}.</b></span></p>
  <div class="bolsillo"><img class="tarjeta" src="${img.tarjeta}" alt="Tarjeta Vale General"></div>
  <div class="ranura"></div>
</div>`;
}

(async () => {
  const img = { tarjeta: dataUri(archivo(TARJETA.archivo)), aro: dataUri(archivo(ARO.archivo)) };
  const browser = await chromium.launch();
  try {
    for (const f of FORMATOS) {
      const page = await browser.newPage({ viewport: { width: f.ancho, height: f.alto }, deviceScaleFactor: 1 });
      await page.setContent(`<!doctype html><html lang="es"><head><meta charset="utf-8"><style>${css(f)}</style></head><body>${pieza(f, img)}</body></html>`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth));

      // Acomoda lo que depende de las letras reales y mide todo
      const r = await page.evaluate(({ f, TARJETA, CHIP, DATOS, BAJO_CHIP, ARO }) => {
        const caja = (el) => { const b = el.getBoundingClientRect(); return { x0: b.left, x1: b.right, y0: b.top, y1: b.bottom }; };
        const ctx = document.createElement('canvas').getContext('2d');
        const tinta = (texto, fuente) => { ctx.font = fuente; return ctx.measureText(texto); };

        // Pregunta: su línea base en f.preg.base
        const preg = document.querySelector('.preg');
        const mp = tinta(preg.textContent, `700 ${f.preg.t}px Montserrat`);
        // con line-height 1, la línea base queda a asc - (asc + desc - t) / 2 del borde de arriba
        const lb = mp.fontBoundingBoxAscent - (mp.fontBoundingBoxAscent + mp.fontBoundingBoxDescent - f.preg.t) / 2;
        preg.style.top = `${f.preg.base - lb}px`;
        const pb = preg.getBoundingClientRect();
        const pregTinta = { x0: pb.left, x1: pb.right, y0: f.preg.base - mp.actualBoundingBoxAscent, y1: f.preg.base + mp.actualBoundingBoxDescent };

        // "Sí.": la S sobresale 10 px del margen (ajuste óptico)
        const t = document.querySelector('.si text');
        const ms = tinta('S', `800 ${f.si.t}px Montserrat`);
        t.setAttribute('x', (f.margen - 10 + ms.actualBoundingBoxLeft).toFixed(1));
        const si = t.getBBox();
        const msi = tinta('Sí.', `800 ${f.si.t}px Montserrat`);
        const siTinta = { x0: f.margen - 10, x1: si.x + si.width, y0: f.si.base - msi.actualBoundingBoxAscent, y1: f.si.base + msi.actualBoundingBoxDescent };

        siTinta.x1 = f.margen - 10 + msi.actualBoundingBoxLeft + msi.actualBoundingBoxRight - ms.actualBoundingBoxLeft;

        // Texto: líneas
        const lineas = [...document.querySelectorAll('.texto .l')].map(caja);

        // Tarjeta en una ranura sobre la línea base del "Sí.", a su derecha ("Sí. [tarjeta]");
        // la ranura termina en x = 1000
        const finRanura = 1000;
        const W = Math.min(f.tarjeta.max, finRanura - 14 - (siTinta.x1 + 56));
        const H = W / TARJETA.proporcion;
        const corte = f.si.base;
        const top = corte - (CHIP.abajo * H + BAJO_CHIP);
        const left = finRanura - 14 - W;
        const tj = document.querySelector('.tarjeta');
        Object.assign(tj.style, { left: `${left}px`, top: `${top}px`, width: `${W}px` });
        document.querySelector('.bolsillo').style.height = `${corte}px`;
        Object.assign(document.querySelector('.ranura').style, { left: `${left - 14}px`, top: `${corte - 3}px`, width: `${W + 28}px` });

        const s = (f.aro.x1 - f.aro.x0) / (ARO.x1 - ARO.x0);
        return {
          ranuraY: corte,
          logo: caja(document.querySelector('.vp')),
          preg: pregTinta,
          si: siTinta,
          aro: { x0: f.aro.x0, x1: f.aro.x1, y0: f.aro.y, y1: f.aro.y + (ARO.y1 - ARO.y0) * s, sombra: f.aro.y + (ARO.sombra - ARO.y0) * s },
          credito: caja(document.querySelector('.credito')),
          lineas,
          tarjeta: { x0: left, x1: left + W, y0: top, y1: corte, W, H },
          ranura: caja(document.querySelector('.ranura')),
          datosBajoCorte: top + DATOS.arriba * H - corte,
          chipSobreCorte: corte - (top + CHIP.abajo * H),
        };
      }, { f, TARJETA, CHIP, DATOS, BAJO_CHIP, ARO });

      // Revisiones: si algo falla, no se escribe nada
      const errores = [];
      const g = f.seguro;
      const dentro = (n, b) => {
        if (b.x0 < g.x0 - 0.5 || b.x1 > g.x1 + 0.5 || b.y0 < g.y0 - 0.5 || b.y1 > g.y1 + 0.5) {
          errores.push(`${n} se sale del área segura (${b.x0.toFixed(0)},${b.y0.toFixed(0)})-(${b.x1.toFixed(0)},${b.y1.toFixed(0)})`);
        }
      };
      dentro('el logo', r.logo);
      dentro('la pregunta', r.preg);
      dentro('el "Sí."', r.si);
      dentro('el aro', r.aro);
      dentro('el crédito', r.credito);
      r.lineas.forEach((l, i) => dentro(`la línea ${i + 1} del texto`, l));
      dentro('la tarjeta', r.tarjeta);
      dentro('la ranura', r.ranura);
      const aire = (n, a, b, min) => { const d = b - a; if (d < min) errores.push(`${n}: ${d.toFixed(1)} px (mínimo ${min})`); return +d.toFixed(1); };
      const aires = {
        logoPregunta: aire('logo → pregunta', r.logo.y1, r.preg.y0, 36),
        preguntaSi: aire('pregunta → "Sí."', r.preg.y1, r.si.y0, 24),
        siAro: aire('"Sí." → aro', r.si.y1, r.aro.y0, 40),
        aroCredito: aire('sombra del aro → crédito', r.aro.sombra, r.credito.y0, 14),
        creditoTexto: aire('crédito → texto', r.credito.y1, r.lineas[0].y0, 14),
        siTarjeta: aire('"Sí." → tarjeta', r.si.x1, r.tarjeta.x0 - 14, 40),
        pregTarjeta: aire('pregunta → tarjeta', r.preg.y1, r.tarjeta.y0, 60),
      };
      if (r.tarjeta.W < f.tarjeta.min) errores.push(`la tarjeta quedó muy chica (${r.tarjeta.W.toFixed(0)} px)`);
      if (r.datosBajoCorte < 6) errores.push(`asoman los datos de muestra de la tarjeta (${r.datosBajoCorte.toFixed(1)} px)`);
      if (r.chipSobreCorte < 4) errores.push(`el chip queda cortado (${r.chipSobreCorte.toFixed(1)} px)`);
      if (r.lineas.length !== 3) errores.push(`el texto debería tener 3 líneas y tiene ${r.lineas.length}`);
      if (process.env.VALE_DEBUG) console.log(f.id, JSON.stringify({ aires, tarjeta: r.tarjeta, datos: r.datosBajoCorte, chip: r.chipSobreCorte }));
      if (errores.length) throw new Error(`${f.id}: ${errores.join('; ')}`);

      const salida = path.join(DIR, `vale-general-${f.id}.jpg`);
      await page.locator('.p').screenshot({ path: salida, type: 'jpeg', quality: 92 });
      console.log(`✓ ${path.relative(RAIZ, salida)} (${Math.round(fs.statSync(salida).size / 1024)} KB) — tarjeta de ${r.tarjeta.W.toFixed(0)} px, datos ${r.datosBajoCorte.toFixed(1)} px bajo el corte`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e.message || e); process.exit(1); });
