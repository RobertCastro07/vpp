#!/usr/bin/env node
/* ================================================
   Visual Point Panamá — vale-general.js

   Arma las piezas de redes "Tu Vale General no es solo para el súper."
   (publicación orgánica: las 9 sucursales aceptan Vale General) y las deja
   en herramientas/vale-general/:

     vale-general-post.jpg       1080×1350 (feed de Instagram/Facebook, 4:5)
     vale-general-historia.jpg   1080×1920 (historias y estados de WhatsApp, 9:16)

   Diseño (ronda 4, 2026-12-11; el usuario pidió "diseños más elaborados y
   llamativos" y no parar hasta que todos los jueces dieran 8.5 o más: estrategia
   viral 8.7, dirección de arte 8.6, la mirada del cliente 8.6, claridad y
   cumplimiento 8.8): foto cenital sobre piedra negra. Una libreta con la
   lista del súper tachada (arroz, café, porotos, plátanos, leche) se ve
   borrosa, como sin lentes; a través de un aro se ve nítido "lentes nuevos"
   con un círculo de marcador amarillo. Al lado, el marcador destapado (negro con
   detalles amarillos) y una billetera con la tarjeta real de Vale General,
   completa, apoyada encima.

   Ronda 5 (pedido del usuario: "los detalles del marcador con el color amarillo
   de la marca, como para que se sienta que es de Visual Point", el logo con el
   arco en amarillo y sin la marca en el aro): círculo, subrayado y detalles del
   marcador (punta, anillo y extremo; el cuerpo, negro mate) en el amarillo del
   arco del logo (#F4E01F, el del logo oficial) y el logo con su arco amarillo.
   El aro va sin marca. Los jueces pidieron el cuerpo negro: todo amarillo se
   llevaba la mirada y en la sombra se veía verde oliva.

   Después (pedido del usuario: "quiero que se vea la tarjeta completa"), la
   tarjeta ya no asoma del bolsillo: va entera, apoyada sobre la billetera. Y
   como la primera imagen oficial traía datos de muestra (número, "Juan A.
   Pérez González") y al usuario no le gustó, se cambió por la otra imagen
   oficial de valegeneral.com, la que no trae datos.

   La foto la arma herramientas/vale-general-foto.py (Python + OpenCV) a partir
   de estos archivos de herramientas/vale-general/:
     escena-post.jpg / escena-historia.jpg  escenas generadas con IA (ElevenLabs,
                                Nano Banana 3), con una tarjeta verde de croma
                                en la billetera y sin marcas.
     tarjeta-vale-general.jpg   imagen oficial de la tarjeta sin datos, tal
                                cual la publica valegeneral.com
                                (wp-content/uploads/2018/05/tarjeta-1.jpg,
                                1148×764, sobre fondo blanco). No se retoca,
                                no se agranda ni se le pasa a una IA: solo se
                                le quita el fondo blanco. Se ve entera.

   Sobre la foto, este script pone el titular, la línea de apoyo y el logo de
   Visual Point. No va la promoción de los aros (junto al vale haría pensar que
   se combinan, y no está confirmado) ni "compártelo" en el arte (va en el
   texto de la publicación).

   Uso (desde la raíz del repo):
     node herramientas/vale-general.js
   Necesita Playwright (Chromium) y python3 con opencv y numpy
   (pip install opencv-python-headless numpy; otro intérprete: PYTHON=...).
   Se niega a escribir si la tarjeta quedaría agrandada o no tapa el verde de
   la escena, si un texto se sale del área segura (cuadrícula
   del perfil en la publicación; barra de arriba y respuesta/enlace en la
   historia) o si el texto pisa la libreta o la billetera.
================================================ */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const RAIZ = path.join(__dirname, '..');
const DIR = path.join(__dirname, 'vale-general');
const PYTHON = process.env.PYTHON || 'python3';
const AMARILLO = '#F4E01F'; // el del arco del logo: marcador, círculo y subrayado

const FORMATOS = {
  post: {
    salida: 'vale-general-post.jpg', W: 1080, H: 1350, dy: 0, firmaAbajo: 30,
    libretaArriba: 380, carteraAbajo: 1160,
    // en la cuadrícula del perfil (3:4) se recortan los costados
    seguro: { x0: 56, x1: 1024, y0: 0, y1: 1350 },
  },
  historia: {
    salida: 'vale-general-historia.jpg', W: 1080, H: 1920, dy: 230, firmaAbajo: 312,
    libretaArriba: 668, carteraAbajo: 1450,
    // arriba van la barra y el nombre; debajo de 1610, el sticker y la respuesta
    seguro: { x0: 0, x1: 1080, y0: 250, y1: 1610 },
  },
};

const b64 = (p) => fs.readFileSync(p).toString('base64');

function html(f, foto) {
  const logo = b64(path.join(RAIZ, 'images/logo/logo-lb-trp.svg'));
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
@font-face{font-family:Mont;src:url(data:font/woff2;base64,${b64(path.join(RAIZ, 'fonts/montserrat-latin-variable.woff2'))}) format('woff2');font-weight:100 900}
@font-face{font-family:Open;src:url(data:font/woff2;base64,${b64(path.join(RAIZ, 'fonts/opensans-latin-variable.woff2'))}) format('woff2');font-weight:300 800}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${f.W}px;height:${f.H}px;overflow:hidden;background:#000}
.p{position:relative;width:${f.W}px;height:${f.H}px;overflow:hidden}
.abs{position:absolute}
.foto{left:0;top:0;width:${f.W}px;height:${f.H}px;display:block}
.velo{inset:0 0 auto 0;height:${420 + f.dy}px;background:linear-gradient(180deg,rgba(8,7,6,.35),rgba(8,7,6,0))}
.titular{left:64px;top:${66 + f.dy}px;font:800 78px/0.98 Mont;color:#fff;letter-spacing:-2.2px}
.sub{left:66px;top:${262 + f.dy}px;font:500 34px/1.3 Open;color:rgba(244,240,232,.9);letter-spacing:-.3px;text-shadow:0 2px 14px rgba(0,0,0,.35)}
.sub b{font-weight:800;color:#fff}
.firma{right:60px;bottom:${f.firmaAbajo}px;width:250px}
.firma img{width:100%;display:block}
</style></head><body><div class="p">
  <img class="abs foto" src="data:image/png;base64,${b64(foto)}" alt="">
  <div class="abs velo"></div>
  <h1 class="abs titular" id="tit">Tu Vale General<br><span id="neg">no es solo</span> para el súper.</h1>
  <svg class="abs" width="${f.W}" height="${f.H}" style="left:0;top:0;overflow:visible" aria-hidden="true">
    <defs><filter id="grano" x="-5%" y="-60%" width="110%" height="220%">
      <!-- vetas a lo largo del trazo, como tinta de marcador seca -->
      <feTurbulence type="fractalNoise" baseFrequency="0.05 0.9" numOctaves="2" seed="3" result="t"/>
      <feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.45 1.2" result="ta"/>
      <feComposite in="SourceGraphic" in2="ta" operator="in"/>
    </filter></defs>
    <path id="trazo" d="" fill="${AMARILLO}" filter="url(#grano)"/>
  </svg>
  <p class="abs sub"><b>Úsalo en tus lentes</b> en las 9 sucursales de<br>Ópticas Visual Point Panamá.</p>
  <div class="abs firma"><img src="data:image/svg+xml;base64,${logo}" alt="Ópticas Visual Point Panamá"></div>
</div>
<script>
  // subrayado de marcador bajo "no es solo", medido sobre las letras reales:
  // trazo de 15 px que se afina en las puntas
  const r = document.getElementById('neg').getBoundingClientRect();
  const y = r.bottom + 2, x0 = r.left - 4, x1 = r.right + 10, W = 15;
  const P = (t) => {
    const a = [x0, y + 3], b = [x0 + (x1 - x0) * .3, y - 2], c = [x0 + (x1 - x0) * .7, y + 4], d = [x1, y - 2];
    const u = 1 - t; return [0, 1].map(i => u*u*u*a[i] + 3*u*u*t*b[i] + 3*u*t*t*c[i] + t*t*t*d[i]);
  };
  const arriba = [], abajo = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, p = P(t), q = P(Math.min(1, t + .01)), o = P(Math.max(0, t - .01));
    let dx = q[0] - o[0], dy = q[1] - o[1]; const l = Math.hypot(dx, dy); dx /= l; dy /= l;
    const w = W / 2 * Math.min(1, t / .06 + .35, (1 - t) / .1 + .25) * (1 - .12 * t);
    arriba.push([p[0] - dy * w, p[1] + dx * w]); abajo.push([p[0] + dy * w, p[1] - dx * w]);
  }
  const pts = arriba.concat(abajo.reverse());
  document.getElementById('trazo').setAttribute('d', 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ') + ' Z');
</script></body></html>`;
}

async function main() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vale-general-'));
  const browser = await chromium.launch();
  try {
    for (const [nombre, f] of Object.entries(FORMATOS)) {
      // 1. la foto (tarjeta real, retoques, círculo amarillo, truco del lente)
      const foto = path.join(tmp, nombre + '.png');
      const out = execFileSync(PYTHON, [path.join(__dirname, 'vale-general-foto.py'), nombre, foto], { encoding: 'utf8' });
      const tarjeta = JSON.parse(out.trim().split('\n').pop());
      if (tarjeta.escala > 1) throw new Error(nombre + ': la tarjeta quedaría agrandada');
      if (tarjeta.sin_tapar > 0.03) throw new Error(nombre + ': la tarjeta no tapa el verde de la escena');

      // 2. el texto encima
      const page = await browser.newPage({ viewport: { width: f.W, height: f.H }, deviceScaleFactor: 1 });
      await page.setContent(html(f, foto), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(150);
      const r = await page.evaluate(() => {
        const c = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { x0: b.left, y0: b.top, x1: b.right, y1: b.bottom }; };
        return { titular: c('#tit'), trazo: c('#trazo'), sub: c('.sub'), firma: c('.firma img') };
      });
      const S = f.seguro;
      for (const [k, b] of Object.entries(r)) {
        if (b.x0 < S.x0 || b.x1 > S.x1 || b.y0 < S.y0 || b.y1 > S.y1) {
          throw new Error(`${nombre}: ${k} se sale del área segura (${Math.round(b.x0)},${Math.round(b.y0)})-(${Math.round(b.x1)},${Math.round(b.y1)})`);
        }
      }
      if (r.sub.y1 + 20 > f.libretaArriba) throw new Error(nombre + ': la línea de apoyo pisa la libreta');
      if (r.firma.y0 < f.carteraAbajo + 20) throw new Error(nombre + ': el logo pisa la billetera');
      if (r.titular.y1 + 24 > r.sub.y0) throw new Error(nombre + ': el titular y la línea de apoyo quedan sin aire');

      const salida = path.join(DIR, f.salida);
      await page.locator('.p').screenshot({ path: salida, type: 'jpeg', quality: 92 });
      await page.close();
      console.log(`${f.salida}  tarjeta completa: escala ${tarjeta.escala}, giro ${tarjeta.giro}°, verde sin tapar ${(tarjeta.sin_tapar * 100).toFixed(2)} %`);
    }
  } finally {
    await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

main().catch((e) => { console.error(e.message || e); process.exit(1); });
