#!/usr/bin/env node
/* ================================================
   Visual Point Panamá — vale-general.js

   Arma las piezas de redes "Tu Vale General también es para tus lentes"
   (publicación orgánica) y las deja en herramientas/vale-general/:

     vale-general-post.jpg       1080×1350 (feed de Instagram/Facebook, 4:5)
     vale-general-historia.jpg   1080×1920 (historias y estados de WhatsApp, 9:16)

   Diseño (elegido y afinado con tres jueces: estrategia orgánica, dirección
   de arte, claridad/cumplimiento): fondo dorado de marca, titular grande,
   la tarjeta real de Vale General entrando en una banda negra inclinada y
   unos lentes dorados encima de la banda.

   Archivos de la carpeta herramientas/vale-general/:
     tarjeta-vale-general.png   imagen oficial de la tarjeta, tal cual la
                                publica valegeneral.com (no se retoca ni se
                                le pasa a una IA). Sus datos son de muestra
                                (número, "Juan A. Pérez González", fechas):
                                la banda negra se corta justo debajo del chip
                                y en paralelo a las filas, así que no se ven.
     logo-vale-general.png      logo oficial (blanco), de valegeneral.com.
     lentes.png                 lentes dorados con fondo transparente,
                                generados con IA (ElevenLabs, Nano Banana 3).

   No va la promoción de los aros en esta pieza (junto al vale haría pensar
   que se combinan, y eso no está confirmado) ni "compártelo" en el arte
   (Meta lo castiga en la imagen; va en el texto de la publicación).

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
const TARJETA = { archivo: 'tarjeta-vale-general.png', proporcion: 708 / 468 };
// La banda corta la tarjeta a este alto (fracción desde arriba): el chip
// termina en 0,50 y la fila del número empieza en 0,55.
const CORTE = 0.525;

/* Medidas de cada formato (px). card: tarjeta (izquierda, arriba, ancho, giro).
   lentes: posición y ancho. sello: posición, diámetro y tamaño de "¡SÍ!" y de
   "ACEPTAMOS". pie: distancia al borde de abajo y tamaños. La banda se calcula
   sola a partir de la tarjeta. */
const FORMATOS = [
  {
    id: 'post', ancho: 1080, alto: 1350,
    // La cuadrícula del perfil recorta la pieza a 3:4 (~34 px por lado):
    // nada importante a menos de 56 px de los lados, y el sello hasta x = 1000.
    seguro: { x: 56, y: 0, derecha: 1000 },
    logo: { x: 80, y: 50, w: 330 },
    eti: { x: 80, y: 214, t: 34 },
    h1: { x: 80, y: 284, t: 104 },
    card: { L: 76, T: 794, W: 608, rot: -6 },
    lentes: { x: 380, y: 910, w: 620 },
    sello: { x: 710, y: 636, d: 290, si: 78, acepto: 32 },
    pie: { abajo: 42, t2: 31, logo: 58, ok: 58 },
  },
  {
    id: 'historia', ancho: 1080, alto: 1920,
    // Historias: la barra del perfil tapa ~250 px arriba y la de respuesta ~280 abajo.
    seguro: { x: 56, y: 240, derecha: 1000 },
    logo: { x: 80, y: 250, w: 350 },
    eti: { x: 80, y: 424, t: 36 },
    h1: { x: 80, y: 500, t: 112 },
    card: { L: 76, T: 1056, W: 608, rot: -6 },
    lentes: { x: 380, y: 1180, w: 620 },
    sello: { x: 710, y: 898, d: 290, si: 78, acepto: 32 },
    pie: { abajo: 320, t2: 32, logo: 62, ok: 62 },
  },
];

const b64 = (f) => fs.readFileSync(f).toString('base64');
const uri = (f) => {
  if (!fs.existsSync(f)) throw new Error(`Falta ${path.relative(RAIZ, f)}`);
  return `data:image/${path.extname(f) === '.png' ? 'png' : 'jpeg'};base64,${b64(f)}`;
};

// Logo negro de Visual Point, recortado a lo que ocupa el dibujo
const logoVP = () => fs.readFileSync(path.join(RAIZ, 'images/logo/logo-negro.svg'), 'utf8')
  .replace(/<\?xml[^>]*>\s*/, '')
  .replace(/<svg[^>]*>/, '<svg class="p__vp" xmlns="http://www.w3.org/2000/svg" viewBox="5 76 1188 410" role="img" aria-label="Ópticas Visual Point Panamá">');

// Recta del corte de la banda: pasa por el punto CORTE de la tarjeta y va
// paralela a sus filas (mismo giro). Devuelve su altura en x = 0 y x = ancho.
function banda(f) {
  const { L, T, W, rot } = f.card;
  const H = W / TARJETA.proporcion;
  const r = rot * Math.PI / 180;
  const d = (CORTE - 0.5) * H;
  const px = L + W / 2 - d * Math.sin(r);
  const py = T + H / 2 + d * Math.cos(r);
  const y = (x) => py + (x - px) * Math.tan(r);
  return { y0: y(0), y1: y(f.ancho) };
}

// Esquinas en pantalla de un rectángulo de la tarjeta (fracciones 0-1)
function zonaTarjeta(f, x0, y0, x1, y1) {
  const { L, T, W, rot } = f.card;
  const H = W / TARJETA.proporcion;
  const r = rot * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  const cx = L + W / 2, cy = T + H / 2;
  const pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([u, v]) => {
    const dx = (u - 0.5) * W, dy = (v - 0.5) * H;
    return [cx + dx * c - dy * s, cy + dx * s + dy * c];
  });
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

function css(f, b) {
  const { logo, eti, h1, card, lentes, sello, pie } = f;
  return `
@font-face{font-family:'Montserrat';src:url(data:font/woff2;base64,${b64(path.join(RAIZ, 'fonts/montserrat-latin-variable.woff2'))}) format('woff2');font-weight:100 900}
@font-face{font-family:'Open Sans';src:url(data:font/woff2;base64,${b64(path.join(RAIZ, 'fonts/opensans-latin-variable.woff2'))}) format('woff2');font-weight:300 800}
*{box-sizing:border-box;margin:0;padding:0}
body{-webkit-font-smoothing:antialiased;background:#111}
.p{position:relative;overflow:hidden;width:${f.ancho}px;height:${f.alto}px;color:#111;font-family:'Open Sans',sans-serif;
  background:radial-gradient(620px 420px at 40% ${Math.round(((card.T + 160) / f.alto) * 100)}%,#FFE14D,rgba(255,225,77,0) 72%),
    radial-gradient(120% 90% at 50% 40%,#F5C800 55%,#EDBF00 100%)}
.p__vp{position:absolute;left:${logo.x}px;top:${logo.y}px;width:${logo.w}px;height:auto}
.p__eti{position:absolute;left:${eti.x}px;top:${eti.y}px;display:inline-flex;align-items:center;padding:.43em .8em .4em;border-radius:99px;
  background:#111;color:#F5C800;font:800 ${eti.t}px/1 'Montserrat',sans-serif;letter-spacing:.12em}
.p__h1{position:absolute;left:${h1.x}px;right:44px;top:${h1.y}px;font:800 ${h1.t}px/.95 'Montserrat',sans-serif;letter-spacing:-.035em}
.p__h1 mark{display:inline-block;margin:.13em 0 0 -.17em;padding:.04em .21em .12em .17em;background:#111;color:#F5C800;border-radius:14px;
  transform:rotate(-1.5deg);transform-origin:left center}
.p__card{position:absolute;left:${card.L}px;top:${card.T}px;width:${card.W}px;height:auto;transform:rotate(${card.rot}deg);
  filter:drop-shadow(0 5px 6px rgba(70,45,0,.32)) drop-shadow(0 26px 34px rgba(80,55,0,.34))}
.p__bolsillo{position:absolute;inset:0;filter:drop-shadow(0 -10px 14px rgba(40,25,0,.38))}
.p__banda{position:absolute;inset:0;background:linear-gradient(180deg,#1a1917,#0b0a09 40%);
  clip-path:polygon(0 ${b.y0}px,${f.ancho}px ${b.y1}px,${f.ancho}px ${f.alto}px,0 ${f.alto}px)}
.p__filo{position:absolute;inset:0;background:#F5C800;clip-path:polygon(0 ${b.y0}px,${f.ancho}px ${b.y1}px,${f.ancho}px ${b.y1 + 6}px,0 ${b.y0 + 6}px)}
.p__lentes{position:absolute;left:${lentes.x}px;top:${lentes.y}px;width:${lentes.w}px;height:auto;transform:rotate(${card.rot}deg);
  filter:drop-shadow(0 3px 4px rgba(0,0,0,.45)) drop-shadow(0 16px 22px rgba(0,0,0,.35))}
.p__sello{position:absolute;left:${sello.x}px;top:${sello.y}px;width:${sello.d}px;height:${sello.d}px;border-radius:50%;background:#111;color:#fff;
  display:grid;place-items:center;text-align:center;transform:rotate(-10deg);box-shadow:0 6px 8px rgba(0,0,0,.25),0 22px 40px rgba(60,40,0,.35)}
.p__sello::before{content:"";position:absolute;inset:7px;border-radius:50%;border:3px dashed rgba(245,200,0,.85)}
.p__sello b{display:block;font:900 ${sello.si}px/.9 'Montserrat',sans-serif;color:#F5C800;letter-spacing:-.02em}
.p__sello span{display:block;margin-top:8px;font:800 ${sello.acepto}px/1 'Montserrat',sans-serif;letter-spacing:0}
.p__pie{position:absolute;left:0;right:0;bottom:${pie.abajo}px;display:flex;flex-direction:column;align-items:center;text-align:center;color:#fff}
.p__l1{display:flex;align-items:center;gap:18px}
.p__ok{display:grid;place-items:center;flex:none;width:${pie.ok}px;height:${pie.ok}px;border-radius:50%;background:#F5C800;color:#111}
.p__ok svg{width:58%;height:58%;fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}
.p__l1 img{height:${pie.logo}px;width:auto}
.p__l2{display:block;margin-top:14px;font:600 ${pie.t2}px/1.15 'Open Sans',sans-serif;color:rgba(255,255,255,.92);white-space:nowrap}
.p__l2 b{font-weight:800;color:#fff}
/* brillo dorado bajo los lentes, para que no floten sobre el negro */
.p__brillo{position:absolute;left:${lentes.x + lentes.w * 0.05}px;top:${lentes.y + lentes.w * 0.3}px;width:${lentes.w * 0.95}px;height:${lentes.w * 0.18}px;border-radius:50%;
  background:radial-gradient(closest-side,rgba(245,200,0,.24),rgba(245,200,0,0));filter:blur(6px);transform:rotate(${card.rot}deg)}
`;
}

function pieza(f, img) {
  return `
<section class="p" data-formato="${f.id}">
  ${logoVP()}
  <span class="p__eti">¿SABÍAS QUE…?</span>
  <h1 class="p__h1">Tu Vale General también es <mark>para tus lentes.</mark></h1>
  <img class="p__card" src="${img.tarjeta}" alt="Tarjeta Vale General">
  <div class="p__bolsillo"><div class="p__banda"></div></div>
  <div class="p__filo"></div>
  <div class="p__brillo"></div>
  <img class="p__lentes" src="${img.lentes}" alt="">
  <div class="p__sello"><div><b>¡SÍ!</b><span>ACEPTAMOS</span></div></div>
  <div class="p__pie">
    <div class="p__l1"><span class="p__ok"><svg viewBox="0 0 24 24" aria-hidden="true">${UI.check}</svg></span><img src="${img.logoVale}" alt="Vale General"></div>
    <span class="p__l2">en las 9 sucursales de <b>Ópticas Visual Point Panamá</b></span>
  </div>
</section>`;
}

(async () => {
  if (!UI.check) throw new Error('Falta el ícono check en herramientas/iconos.js');
  const img = {
    tarjeta: uri(path.join(DIR, TARJETA.archivo)),
    logoVale: uri(path.join(DIR, 'logo-vale-general.png')),
    lentes: uri(path.join(DIR, 'lentes.png')),
  };
  const browser = await chromium.launch();
  try {
    for (const f of FORMATOS) {
      const b = banda(f);
      const page = await browser.newPage({ viewport: { width: f.ancho, height: f.alto }, deviceScaleFactor: 1 });
      await page.setContent(`<!doctype html><html lang="es"><head><meta charset="utf-8"><style>${css(f, b)}</style></head><body>${pieza(f, img)}</body></html>`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth));

      // Revisiones: si algo falla, no se escribe la pieza.
      const r = await page.evaluate(() => {
        const q = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom }; };
        // "ACEPTAMOS" en coordenadas del sello sin girar (offset* no cuenta el giro)
        const sp = document.querySelector('.p__sello span'); // su offsetParent es el sello
        const y = sp.offsetTop, h = sp.offsetHeight;
        sp.style.display = 'inline-block'; const w = sp.offsetWidth; sp.style.display = '';
        const acepto = { y, h, w };
        return { vp: q('.p__vp'), eti: q('.p__eti'), h1: q('.p__h1 mark'), l1: q('.p__l1'), l2: q('.p__l2'), lentes: q('.p__lentes'), sello: q('.p__sello'), acepto };
      });
      const errores = [];
      for (const k of ['vp', 'eti', 'h1', 'l1', 'l2']) {
        const e = r[k];
        if (e.left < f.seguro.x || e.right > f.ancho - f.seguro.x) errores.push(`${k} se sale del área segura a los lados`);
        if (e.top < f.seguro.y || e.bottom > f.alto - f.seguro.y) errores.push(`${k} se sale del área segura arriba/abajo`);
      }
      // El sello es un círculo: centro y radio sin contar el giro
      const R = f.sello.d / 2, cx = f.sello.x + R, cy = f.sello.y + R;
      const visible = zonaTarjeta(f, 0, 0, 1, CORTE);           // parte de la tarjeta que se ve
      const visa = zonaTarjeta(f, 0.76, 0.06, 0.98, 0.3);       // logo VISA de la tarjeta
      const alRect = (z) => Math.hypot(Math.max(z.left - cx, 0, cx - z.right), Math.max(z.top - cy, 0, cy - z.bottom));
      const bandaEn = (x) => b.y0 + (b.y1 - b.y0) * (x / f.ancho);
      const aire = {
        derecha: f.seguro.derecha - (cx + R),
        titular: (cy - R) - r.h1.bottom,
        tarjeta: (cx - R) - visible.right,
        visa: alRect(visa) - R,
        banda: bandaEn(cx) - (cy + R),
        pie: r.l1.top - r.lentes.bottom,
      };
      for (const [k, v] of Object.entries(aire)) if (v < ({ pie: -30, derecha: 0 }[k] ?? 24)) errores.push(`poco aire entre el sello/lentes y ${k} (${Math.round(v)} px)`);
      // "ACEPTAMOS" tiene que quedar dentro del anillo punteado (borde interior a R - 10), con ≥ 14 px de aire
      const a = r.acepto, mx = a.w / 2, y0 = a.y - R, y1 = a.y + a.h - R; // texto centrado
      const lejos = Math.max(Math.hypot(mx, y0), Math.hypot(mx, y1));
      if (R - 10 - lejos < 14) errores.push(`"ACEPTAMOS" queda pegado al anillo del sello (${Math.round(R - 10 - lejos)} px de aire)`);
      if (r.l1.top < Math.max(b.y0, b.y1) + 20) errores.push('el pie no queda dentro de la banda');
      if (process.env.VALE_DEBUG) console.log(f.id, JSON.stringify({ aire, anillo: Math.round(R - 10 - lejos), l2: [Math.round(r.l2.left), Math.round(r.l2.right)] }));
      if (errores.length) throw new Error(`${f.id}: ${errores.join('; ')}`);

      const salida = path.join(DIR, `vale-general-${f.id}.jpg`);
      await page.locator('.p').screenshot({ path: salida, type: 'jpeg', quality: 92 });
      console.log(`✓ ${path.relative(RAIZ, salida)} (${f.ancho}×${f.alto}, ${Math.round(fs.statSync(salida).size / 1024)} KB)`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e.message || e); process.exit(1); });
