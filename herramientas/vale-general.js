#!/usr/bin/env node
/* ================================================
   Visual Point Panamá — vale-general.js

   Arma las piezas de redes "Aceptamos Vale General" y las deja en
   herramientas/vale-general/:

     vale-general-post.jpg       1080×1350 (feed de Instagram/Facebook, 4:5)
     vale-general-historia.jpg   1080×1920 (historias y estados de WhatsApp, 9:16)

   La foto de fondo (fondo.jpg: lentes dorados sobre una tarjeta negra
   SIN marcas) se generó con IA y no lleva texto. Los textos, el logo y la
   promoción se ponen aquí encima, con el logo real del sitio y las mismas
   fuentes (Montserrat + Open Sans), para que las tildes, la promo y los
   logos salgan exactos.

   "Vale General" va escrito en letra simple: es el nombre del medio de
   pago, no su logo. Si Vale General entrega su logo oficial de comercio
   afiliado, ponerlo en herramientas/vale-general/logo-vale-general.svg (o
   .png) y el sello lo usa solo en vez del texto.

   Uso (desde la raíz del repo):
     node herramientas/vale-general.js
   Necesita Playwright (Chromium).
================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { UI } = require('./iconos');

const RAIZ = path.join(__dirname, '..');
const DIR = path.join(__dirname, 'vale-general');
const PROMO = 'Lleva tus cristales y te regalamos los aros. Así de simple.'; // texto oficial: no cambiar

// Encuadre de la foto en cada formato: ancho de la foto en px y desplazamiento
// (la foto es 9:16; en el post se recorta arriba y abajo).
const FORMATOS = [
  { id: 'historia', ancho: 1080, alto: 1920, foto: { w: 1080, x: 0, y: 0 } },
  { id: 'post', ancho: 1080, alto: 1350, foto: { w: 1080, x: 0, y: -285 } },
];

const b64 = (f) => fs.readFileSync(f).toString('base64');

function fondo() {
  const f = process.env.VALE_FONDO || path.join(DIR, 'fondo.jpg');
  if (!fs.existsSync(f)) throw new Error(`Falta la foto de fondo: ${path.relative(RAIZ, f)}`);
  const tipo = f.endsWith('.webp') ? 'webp' : f.endsWith('.png') ? 'png' : 'jpeg';
  return `data:image/${tipo};base64,${b64(f)}`;
}

// Logo claro (arco dorado + letras blancas), recortado a lo que ocupa el dibujo
function logo() {
  const svg = fs.readFileSync(path.join(RAIZ, 'images/logo/logo-lb-trp.svg'), 'utf8');
  return svg
    .replace(/<\?xml[^>]*>\s*/, '')
    .replace(/<svg[^>]*>/, '<svg class="p__logo" xmlns="http://www.w3.org/2000/svg" viewBox="5 76 1188 410" role="img" aria-label="Ópticas Visual Point Panamá">');
}

// Logo oficial de Vale General, solo si alguien lo dejó en la carpeta
function logoVale() {
  for (const n of ['logo-vale-general.svg', 'logo-vale-general.png']) {
    const f = path.join(DIR, n);
    if (!fs.existsSync(f)) continue;
    const tipo = n.endsWith('.svg') ? 'svg+xml' : 'png';
    return `<img class="p__vale-logo" src="data:image/${tipo};base64,${b64(f)}" alt="Vale General">`;
  }
  return null;
}

const ico = (n, clase = '') =>
  `<svg class="p-ico ${clase}" viewBox="0 0 24 24" aria-hidden="true">${UI[n]}</svg>`;

const CSS = `
@font-face{font-family:'Montserrat';src:url(data:font/woff2;base64,${b64(path.join(RAIZ, 'fonts/montserrat-latin-variable.woff2'))}) format('woff2');font-weight:100 900}
@font-face{font-family:'Open Sans';src:url(data:font/woff2;base64,${b64(path.join(RAIZ, 'fonts/opensans-latin-variable.woff2'))}) format('woff2');font-weight:300 800}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#0b0a09}
body{-webkit-font-smoothing:antialiased}

.p{--oro:#F5C800;--oro-claro:#FFD700;--tinta:#0b0a09;--marfil:#f4f0e8;--suave:rgba(244,240,232,.72);
  position:relative;overflow:hidden;background:var(--tinta);color:var(--marfil);font-family:'Open Sans',sans-serif}
.p__foto{position:absolute;display:block;height:auto;max-width:none}
.p__velo{position:absolute;inset:0}
.p__arcos{position:absolute;left:0;top:0;width:100%;height:auto;overflow:visible}
.p__arcos path{fill:none;stroke:var(--oro);stroke-linecap:round}
.p__capa{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;text-align:center}
.p__capa>*{flex-shrink:0}
.p__sp{flex:1 1 0}

.p__logo{display:block;height:auto}
.p__eti{display:flex;align-items:center;gap:.7em;font:700 var(--eti)/1 'Montserrat',sans-serif;letter-spacing:.38em;text-transform:uppercase;color:var(--oro);padding-left:.38em}
.p__eti::before,.p__eti::after{content:"";width:2.6em;height:2px;background:linear-gradient(90deg,rgba(245,200,0,0),var(--oro))}
.p__eti::after{transform:scaleX(-1)}
.p__titulo{font:800 var(--t1)/1.06 'Montserrat',sans-serif;letter-spacing:-.022em;color:#fff;text-wrap:balance;
  text-shadow:0 2px 24px rgba(0,0,0,.55)}
.p__titulo em{font-style:normal;color:var(--oro)}
.p__titulo2{display:block;margin-top:.16em;color:var(--oro)}

/* sello "Aceptamos Vale General" */
.p__sello{display:flex;align-items:center;gap:var(--sg);padding:var(--sp);border-radius:999px;
  background:rgba(11,10,9,.72);border:2px solid rgba(245,200,0,.7);
  box-shadow:0 0 0 6px rgba(245,200,0,.08),0 18px 50px rgba(0,0,0,.55);backdrop-filter:blur(6px);text-align:left}
.p__check{display:grid;place-items:center;flex:none;width:var(--sc);height:var(--sc);border-radius:50%;
  background:linear-gradient(140deg,#FFE066,#F5C800 55%,#C9A800);color:#111;box-shadow:inset 0 -3px 6px rgba(0,0,0,.18)}
.p__check .p-ico{width:56%;height:56%;stroke-width:3.2}
.p__sello small{display:block;font:700 var(--s1)/1 'Montserrat',sans-serif;letter-spacing:.3em;text-transform:uppercase;color:var(--oro)}
.p__sello strong{display:block;margin-top:.18em;font:800 var(--s2)/1.02 'Montserrat',sans-serif;letter-spacing:-.015em;color:#fff;white-space:nowrap}
.p__sello span{display:block;margin-top:.35em;font:600 var(--s3)/1.15 'Open Sans',sans-serif;color:var(--suave);white-space:nowrap}
.p__vale-logo{display:block;height:var(--s2);width:auto;margin-top:.3em}

/* banda de la promoción oficial */
.p__promo{position:relative;overflow:hidden;background:linear-gradient(100deg,#F5C800 0%,#FFD43A 55%,#F5C800 100%);color:#111}
.p__promo::before{content:"";position:absolute;left:0;right:0;top:0;height:4px;background:linear-gradient(90deg,#C9A800,#FFE680,#C9A800)}
.p__promo-eti{position:relative;display:inline-flex;align-items:center;gap:.55em;padding:.55em 1.25em;border-radius:99px;background:#111;color:var(--oro);
  font:800 var(--p1)/1 'Montserrat',sans-serif;letter-spacing:.16em;text-transform:uppercase}
.p__promo-eti .p-ico{width:1.25em;height:1.25em}
.p__promo p{position:relative;margin-top:.5em;font:800 var(--p2)/1.18 'Montserrat',sans-serif;letter-spacing:-.008em;text-wrap:balance}
.p__promo p span{font-weight:600}
.p__web{font:600 var(--w)/1 'Open Sans',sans-serif;letter-spacing:.04em;color:var(--suave)}
.p__web b{font-weight:700;color:var(--marfil)}

.p-ico{display:block;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}

/* ---------- Historia 1080×1920 ---------- */
.p--historia{width:1080px;height:1920px;
  --eti:25px;--t1:84px;--sg:26px;--sp:22px 50px 22px 22px;--sc:96px;--s1:20px;--s2:52px;--s3:26px;--p1:19px;--p2:40px;--w:24px}
.p--historia .p__velo{background:
  linear-gradient(180deg,rgba(11,10,9,.94) 0%,rgba(11,10,9,.82) 16%,rgba(11,10,9,.35) 30%,rgba(11,10,9,0) 40%,
    rgba(11,10,9,0) 60%,rgba(11,10,9,.55) 70%,rgba(11,10,9,.9) 80%,#0b0a09 90%)}
.p--historia .p__capa{padding:170px 70px 0}
.p--historia .p__logo{width:330px}
.p--historia .p__eti{margin-top:54px}
.p--historia .p__titulo{margin-top:30px}
.p--historia .p__promo{align-self:stretch;margin:0 -10px;padding:34px 46px 38px;border-radius:28px}
.p--historia .p__web{margin:40px 0 150px}

/* ---------- Post 1080×1350 ---------- */
.p--post{width:1080px;height:1350px;
  --eti:20px;--t1:66px;--sg:20px;--sp:16px 40px 16px 16px;--sc:76px;--s1:16px;--s2:42px;--s3:21px;--p1:16px;--p2:33px;--w:19px}
.p--post .p__velo{background:
  linear-gradient(180deg,rgba(11,10,9,.95) 0%,rgba(11,10,9,.84) 18%,rgba(11,10,9,.3) 33%,rgba(11,10,9,0) 42%,
    rgba(11,10,9,0) 58%,rgba(11,10,9,.5) 68%,rgba(11,10,9,.88) 76%,#0b0a09 84%)}
.p--post .p__arcos{top:-55px}
.p--post .p__capa{padding:58px 60px 0}
.p--post .p__logo{width:250px}
.p--post .p__eti{margin-top:34px}
.p--post .p__titulo{margin-top:20px}
.p--post .p__promo{align-self:stretch;margin:34px -60px 0;padding:26px 60px 30px}
`;

function pieza(f, foto, vale) {
  const [promoA, promoB] = PROMO.split(/(?<=\.)\s/); // "…los aros." + "Así de simple." (mismo texto, dos pesos)
  const valeTexto = vale || '<strong>Vale General</strong>';
  return `
<section class="p p--${f.id}" data-formato="${f.id}">
  <img class="p__foto" src="${foto}" alt="" style="width:${f.foto.w}px;left:${f.foto.x}px;top:${f.foto.y}px">
  <div class="p__velo"></div>
  <svg class="p__arcos" viewBox="0 0 100 60" aria-hidden="true">
    <path d="M-8 22 Q50 -9 108 22" stroke-width=".16" opacity=".35"/>
    <path d="M-8 26 Q50 -2 108 26" stroke-width=".1" opacity=".2"/>
  </svg>
  <div class="p__capa">
    ${logo()}
    <p class="p__eti">Medio de pago</p>
    <h1 class="p__titulo">¿Tienes saldo en tu <em>Vale&nbsp;General</em>?<span class="p__titulo2">Úsalo en tus lentes.</span></h1>
    <div class="p__sp"></div>
    <div class="p__sello">
      <div class="p__check">${ico('check')}</div>
      <div><small>Aceptamos</small>${valeTexto}<span>en nuestras 9 sucursales</span></div>
    </div>
    ${f.id === 'historia' ? '<div style="height:44px"></div>' : ''}
    <div class="p__promo">
      <span class="p__promo-eti">${ico('gift')}Promoción</span>
      <p>${promoA} <span>${promoB}</span></p>
    </div>
    ${f.id === 'historia' ? '<p class="p__web"><b>visualpointopticas.com</b> · @visualpointpanama</p>' : ''}
  </div>
</section>`;
}

(async () => {
  if (!UI.check || !UI.gift) throw new Error('Faltan íconos check/gift en herramientas/iconos.js');
  const foto = fondo();
  const vale = logoVale();
  const browser = await chromium.launch();
  try {
    for (const f of FORMATOS) {
      const page = await browser.newPage({ viewport: { width: f.ancho, height: f.alto }, deviceScaleFactor: 1 });
      await page.setContent(`<!doctype html><html lang="es"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${pieza(f, foto, vale)}</body></html>`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth));
      // Nada se puede salir del ancho, y el título no puede tocar el sello
      const choque = await page.evaluate(() => {
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        const W = document.querySelector('.p').getBoundingClientRect().width;
        const fuera = [...document.querySelectorAll('.p__capa *')].filter((e) => {
          const b = e.getBoundingClientRect();
          return b.width && (b.left < -0.5 || b.right > W + 0.5);
        }).map((e) => e.className.baseVal ?? e.className);
        return { fuera, solape: r('.p__titulo').bottom > r('.p__sello').top };
      });
      if (choque.fuera.length || choque.solape) throw new Error(`${f.id}: diseño roto ${JSON.stringify(choque)}`);
      const salida = path.join(DIR, `vale-general-${f.id}.jpg`);
      await page.locator('.p').screenshot({ path: salida, type: 'jpeg', quality: 92 });
      console.log(`✓ ${path.relative(RAIZ, salida)} (${f.ancho}×${f.alto}, ${Math.round(fs.statSync(salida).size / 1024)} KB)`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e.message || e); process.exit(1); });
