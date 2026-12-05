#!/usr/bin/env node
/* ================================================
   Visual Point Panamá — habladores-sucursales.js

   Diseña el hablador de mostrador de cada sucursal, con su QR,
   y lo deja listo para la imprenta en herramientas/habladores/:

     habladores-4x6.pdf          9 páginas · 4×6 in (10,2×15,2 cm)
     habladores-media-carta.pdf  9 páginas · 5,5×8,5 in (14×21,6 cm)
     vista-previa/<slug>.jpg     4×6 in a 300 ppp, al corte (para ver
                                 en el celular o imprimir tipo foto)

   Los PDF llevan 1/8 in (3,2 mm) de sangrado por lado, son vectoriales
   (QR y textos nítidos), traen las fuentes incrustadas y marcan el
   corte (TrimBox) y el sangrado (BleedBox) para la imprenta.

   El QR es el mismo de herramientas/qr-sucursales/<slug>.svg (ya
   verificado con lector). Si se agrega una sucursal, correr antes
   qr-sucursales.js.

   Uso (desde la raíz del repo):
     node herramientas/habladores-sucursales.js
   Necesita Playwright (Chromium) y python3 con pypdf.
================================================ */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { UI, MARCAS } = require('./iconos');

const RAIZ = path.join(__dirname, '..');
const SALIDA = path.join(__dirname, 'habladores');
const QR_DIR = path.join(__dirname, 'qr-sucursales');
const CORTO = 'visualpointopticas.com/s/';
const PROMO = 'Lleva tus cristales y te regalamos los aros. Así de simple.'; // texto oficial: no cambiar
const SANGRADO = 0.125; // pulgadas por lado (1/8 in = 3,175 mm: el estándar, y da medidas exactas en puntos)
const MM = 25.4; // mm por pulgada

// El diseño se hace a 4×6 in; los otros tamaños son el mismo diseño ampliado
// (el espacio de más, si la proporción cambia, se reparte entre los bloques).
// Medidas al corte, en pulgadas (Chromium redondea el tamaño de página a puntos
// enteros: en pulgadas exactas, corte + sangrado no se mueve ni una décima).
const BASE = 4; // ancho al corte del diseño
const TAMANOS = [
  { id: '4x6', titulo: '4×6 in (10,2×15,2 cm)', ancho: 4, alto: 6, vista: true },
  { id: 'media-carta', titulo: 'media carta, 5,5×8,5 in (14×21,6 cm)', ancho: 5.5, alto: 8.5 },
];

/* ---------- Datos y recursos ---------- */
function cargarSucursales() {
  const codigo = fs.readFileSync(path.join(RAIZ, 'js/sucursales.js'), 'utf8');
  const ctx = { document: { addEventListener() {}, getElementById() { return null; } }, window: {} };
  vm.createContext(ctx);
  vm.runInContext(codigo + '\n;globalThis.__S = SUCURSALES;', ctx);
  return ctx.__S;
}

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const b64 = (f) => fs.readFileSync(path.join(RAIZ, f)).toString('base64');

function ico(nombre, clase = '') {
  const cuerpo = MARCAS[nombre]
    ? `<path fill="currentColor" stroke="none" d="${MARCAS[nombre]}"/>`
    : UI[nombre];
  if (!cuerpo) throw new Error('Ícono desconocido: ' + nombre);
  return `<svg class="h-ico ${clase}" viewBox="0 0 24 24" aria-hidden="true">${cuerpo}</svg>`;
}

// Logo claro (arco dorado + letras blancas), recortado a lo que ocupa el dibujo
function logo() {
  const svg = fs.readFileSync(path.join(RAIZ, 'images/logo/logo-lb-trp.svg'), 'utf8');
  return svg
    .replace(/<\?xml[^>]*>\s*/, '')
    .replace(/<svg[^>]*>/, '<svg class="h__logo" xmlns="http://www.w3.org/2000/svg" viewBox="5 76 1188 410" role="img" aria-label="Ópticas Visual Point Panamá">');
}

function qr(slug) {
  const f = path.join(QR_DIR, `${slug}.svg`);
  if (!fs.existsSync(f)) throw new Error(`Falta ${path.relative(RAIZ, f)}: corre node herramientas/qr-sucursales.js`);
  const svg = fs.readFileSync(f, 'utf8');
  // Seguro contra un QR viejo: tiene que apuntar al enlace corto de ESTA sucursal
  if (!svg.includes(`<title>https://${CORTO}${slug}</title>`)) throw new Error(`${slug}.svg no apunta a https://${CORTO}${slug}`);
  return svg.replace(/<svg ([^>]*?) width="\d+" height="\d+"/, '<svg class="h__qrsvg" $1');
}

/* ---------- Diseño ---------- */
const CSS = `
@font-face{font-family:'Montserrat';src:url(data:font/woff2;base64,${b64('fonts/montserrat-latin-variable.woff2')}) format('woff2');font-weight:100 900}
@font-face{font-family:'Open Sans';src:url(data:font/woff2;base64,${b64('fonts/opensans-latin-variable.woff2')}) format('woff2');font-weight:300 800}
@page{margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#0d0c0b}
body{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-font-smoothing:antialiased}

/* la hoja mide exactamente lo que la página: si fuera más ancha, Chromium la achicaría al imprimir */
.h{--oro:#F5C800;--oro-claro:#FFD700;--tinta:#0d0c0b;--marfil:#f4f0e8;--suave:rgba(244,240,232,.66);
  position:relative;overflow:hidden;width:calc(var(--tw) + 2 * var(--b));height:calc(var(--th) + 2 * var(--b));
  background:var(--tinta);color:var(--marfil);font-family:'Open Sans',sans-serif;break-after:page}
.h__fondo{position:absolute;inset:0;background:
  radial-gradient(52mm 46mm at 50% 51%,rgba(245,200,0,.16),rgba(245,200,0,0) 72%),
  radial-gradient(90mm 34mm at 50% 0,rgba(245,200,0,.11),rgba(245,200,0,0) 75%),
  linear-gradient(180deg,#171512 0%,#0d0c0b 55%,#0b0a09 100%)}
/* arcos finos que repiten el arco del logo */
.h__arcos{position:absolute;left:0;top:0;width:100%;height:auto;overflow:visible}
.h__arcos path{fill:none;stroke:var(--oro);stroke-linecap:round}

.h__corte{position:absolute;left:var(--b);top:var(--b);width:var(--tw);height:var(--th);
  display:flex;flex-direction:column;align-items:center;padding:5.2mm 6mm 0;text-align:center}
.h__corte>*{flex-shrink:0}
.h__sp{flex:1 1 0;min-height:2.2mm}

.h__logo{display:block;width:29mm;height:auto}
.h__suc{display:flex;align-items:center;gap:2.2mm;margin-top:3mm;font:700 2.2mm/1 'Montserrat',sans-serif;letter-spacing:.42em;text-transform:uppercase;color:var(--oro);padding-left:.42em}
.h__suc::before,.h__suc::after{content:"";width:7mm;height:.28mm;background:linear-gradient(90deg,rgba(245,200,0,0),var(--oro))}
.h__suc::after{transform:scaleX(-1)}
.h__nombre{margin-top:1.5mm;max-width:100%;white-space:nowrap;font:800 8.2mm/1.08 'Montserrat',sans-serif;letter-spacing:-.015em;color:#fff}
.h__sub{margin-top:.6mm;font:700 3.4mm/1.15 'Montserrat',sans-serif;color:var(--oro)}

.h__pill{display:inline-flex;align-items:center;gap:1.6mm;padding:1.25mm 3.4mm 1.25mm 2.8mm;border-radius:99mm;
  border:.3mm solid rgba(245,200,0,.6);background:rgba(245,200,0,.09);font:700 2.85mm/1 'Montserrat',sans-serif;color:#fff}
.h__pill .h-ico{width:3.4mm;height:3.4mm;color:var(--oro)}

.h__qr{position:relative;width:44mm;height:44mm;margin-top:3.6mm}
.h__qrcard{position:absolute;inset:0;background:#fff;border-radius:3mm;padding:.6mm;overflow:hidden}
.h__qrsvg{display:block;width:100%;height:100%}
.h__esq{position:absolute;width:7mm;height:7mm;border:0 solid var(--oro)}
.h__esq--1{left:-2.6mm;top:-2.6mm;border-width:.85mm 0 0 .85mm;border-top-left-radius:3.4mm}
.h__esq--2{right:-2.6mm;top:-2.6mm;border-width:.85mm .85mm 0 0;border-top-right-radius:3.4mm}
.h__esq--3{left:-2.6mm;bottom:-2.6mm;border-width:0 0 .85mm .85mm;border-bottom-left-radius:3.4mm}
.h__esq--4{right:-2.6mm;bottom:-2.6mm;border-width:0 .85mm .85mm 0;border-bottom-right-radius:3.4mm}
.h__url{margin-top:3.9mm;font:400 2.45mm/1.2 'Open Sans',sans-serif;color:var(--suave)}
.h__url b{font-weight:700;color:var(--marfil)}

.h__usos{list-style:none;display:grid;grid-template-columns:repeat(4,1fr);width:100%;gap:1mm}
.h__usos li{display:flex;flex-direction:column;align-items:center;gap:1.2mm;font:600 2.4mm/1.1 'Montserrat',sans-serif;color:var(--marfil);white-space:nowrap}
.h__usos span{display:grid;place-items:center;width:7.8mm;height:7.8mm;border-radius:50%;border:.3mm solid rgba(245,200,0,.55);background:rgba(245,200,0,.08)}
.h__usos .h-ico{width:3.8mm;height:3.8mm;color:var(--oro)}

.h__resena{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:2.6mm;width:100%;padding:2mm 3.2mm 2mm 2.2mm;
  border-radius:3mm;border:.3mm solid rgba(245,200,0,.4);background:rgba(255,255,255,.05);text-align:left}
.h__g{display:grid;place-items:center;width:7mm;height:7mm;border-radius:50%;background:var(--marfil);color:var(--tinta)}
.h__g .h-ico{width:3.8mm;height:3.8mm}
.h__resena strong{display:block;font:700 3.05mm/1.15 'Montserrat',sans-serif;color:#fff}
.h__resena small{display:block;margin-top:.5mm;font:400 2.35mm/1.2 'Open Sans',sans-serif;color:var(--suave)}
.h__estrellas{display:flex;gap:.55mm;color:var(--oro)}
.h__estrellas .h-ico{width:3.2mm;height:3.2mm;fill:currentColor;stroke:none}

/* banda de la promoción: llega hasta el borde del sangrado */
.h__promo{position:relative;overflow:hidden;align-self:stretch;margin:0 calc(-6mm - var(--b)) calc(-1 * var(--b));
  padding:2.8mm calc(6mm + var(--b)) calc(4.2mm + var(--b));
  background:linear-gradient(100deg,#F5C800 0%,#FFD43A 55%,#F5C800 100%);color:#111}
.h__promo::before{content:"";position:absolute;left:0;right:0;top:0;height:.5mm;background:linear-gradient(90deg,#C9A800,#FFE680,#C9A800)}
.h__marca{position:absolute;right:-5mm;bottom:-7mm;width:34mm;height:34mm;color:rgba(0,0,0,.055)}
.h__marca .h-ico{width:100%;height:100%}
.h__eti{position:relative;display:inline-flex;align-items:center;gap:1.2mm;padding:1.05mm 2.6mm;border-radius:99mm;background:#111;color:var(--oro);
  font:800 2.05mm/1 'Montserrat',sans-serif;letter-spacing:.16em;text-transform:uppercase}
.h__eti .h-ico{width:2.6mm;height:2.6mm}
.h__promo p{position:relative;margin-top:1.6mm;font:800 3.85mm/1.2 'Montserrat',sans-serif;letter-spacing:-.005em;text-wrap:balance}
.h__promo p span{font-weight:600}

.h-ico{display:block;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
`;

function hablador(s, t) {
  const [base, sub] = s.nombre.split(' — ');
  const k = t.ancho / BASE;
  const vars = `--tw:${BASE * MM}mm;--th:${(t.alto * MM / k).toFixed(4)}mm;--b:${(SANGRADO * MM / k).toFixed(4)}mm`;
  const [promoA, promoB] = PROMO.split(/(?<=\.)\s/); // "…los aros." + "Así de simple." (mismo texto, dos pesos)
  return `
<section class="h" style="${vars}" data-slug="${s.slug}">
  <div class="h__fondo"></div>
  <svg class="h__arcos" viewBox="0 0 100 60" aria-hidden="true">
    <path d="M-8 30 Q50 -6 108 30" stroke-width=".22" opacity=".35"/>
    <path d="M-8 35 Q50 3 108 35" stroke-width=".14" opacity=".2"/>
  </svg>
  <div class="h__corte">
    ${logo()}
    <p class="h__suc">Sucursal</p>
    <h1 class="h__nombre">${esc(base)}</h1>${sub ? `
    <p class="h__sub">${esc(sub)}</p>` : ''}
    <div class="h__sp"></div>
    <p class="h__pill">${ico('scan-qr-code')}Escanea con tu cámara</p>
    <div class="h__qr">
      <i class="h__esq h__esq--1"></i><i class="h__esq h__esq--2"></i><i class="h__esq h__esq--3"></i><i class="h__esq h__esq--4"></i>
      <div class="h__qrcard">${qr(s.slug)}</div>
    </div>
    <p class="h__url">o entra a <b>${CORTO}${s.slug}</b></p>
    <div class="h__sp"></div>
    <ul class="h__usos">
      <li><span>${ico('star')}</span>Reseñas</li>
      <li><span>${ico('whatsapp')}</span>WhatsApp</li>
      <li><span>${ico('navigation')}</span>Cómo llegar</li>
      <li><span>${ico('clock')}</span>Horario</li>
    </ul>
    <div class="h__sp"></div>
    <div class="h__resena">
      <span class="h__g">${ico('google')}</span>
      <div><strong>¿Cómo te atendimos?</strong><small>Déjanos tu reseña en Google</small></div>
      <span class="h__estrellas">${ico('star').repeat(5)}</span>
    </div>
    <div class="h__sp"></div>
    <div class="h__promo">
      <span class="h__marca">${ico('glasses')}</span>
      <span class="h__eti">${ico('gift')}Promoción vigente</span>
      <p>${esc(promoA)} <span>${esc(promoB)}</span></p>
    </div>
  </div>
</section>`;
}

function documento(secciones) {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><title>Habladores de mostrador · Ópticas Visual Point Panamá</title>
<style>${CSS}</style></head>
<body>${secciones}
<script>
  // El nombre va en una sola línea: si no cabe, se achica (hasta 5,4 mm)
  window.ajustar = function () {
    const MM = 96 / 25.4;
    document.querySelectorAll('.h__nombre').forEach(function (h) {
      const ancho = h.parentElement.clientWidth - 12 * MM; // ancho útil del corte
      let fs = 8.6;
      h.style.fontSize = fs + 'mm';
      while (h.scrollWidth > ancho && fs > 5.4) { fs -= 0.1; h.style.fontSize = fs.toFixed(2) + 'mm'; }
    });
    // Revisión: nada fuera del área segura (4 mm dentro del corte), salvo la banda que va al sangrado
    const fallas = [];
    document.querySelectorAll('.h').forEach(function (h) {
      const c = h.querySelector('.h__corte').getBoundingClientRect();
      const m = 4 * MM;
      h.querySelectorAll('.h__corte > :not(.h__promo):not(.h__sp)').forEach(function (el) {
        const r = el.getBoundingClientRect();
        if (r.left < c.left + m - .5 || r.right > c.right - m + .5 || r.top < c.top + m - .5) fallas.push(h.dataset.slug + ': ' + el.className + ' fuera del área segura');
      });
      h.querySelectorAll('.h__sp').forEach(function (sp) { if (sp.getBoundingClientRect().height < 2.2 * MM - .5) fallas.push(h.dataset.slug + ': no cabe todo (espacios aplastados)'); });
      const p = h.querySelector('.h__promo p').getBoundingClientRect();
      if (p.bottom > c.bottom - m + .5) fallas.push(h.dataset.slug + ': la promoción toca el borde de corte');
      if (h.querySelector('.h__nombre').scrollWidth > h.querySelector('.h__nombre').clientWidth + 1) fallas.push(h.dataset.slug + ': el nombre no cabe');
    });
    return fallas;
  };
</script>
</body></html>`;
}

/* ---------- Main ---------- */
async function main() {
  const sucursales = cargarSucursales();
  fs.mkdirSync(path.join(SALIDA, 'vista-previa'), { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'habladores-'));
  const navegador = await chromium.launch();
  try {
    for (const t of TAMANOS) {
      const k = t.ancho / BASE;
      const anchoPag = t.ancho + 2 * SANGRADO;
      const altoPag = t.alto + 2 * SANGRADO;
      if (!Number.isInteger(anchoPag * 72) || !Number.isInteger(altoPag * 72)) throw new Error(`${t.id}: la página no mide puntos enteros`);
      const pagina = await navegador.newPage();
      const errores = [];
      pagina.on('pageerror', (e) => errores.push(String(e)));
      const hojas = [];
      for (const s of sucursales) {
        await pagina.setContent(documento(hablador(s, t)), { waitUntil: 'load' });
        await pagina.evaluate(() => document.fonts.ready);
        await pagina.emulateMedia({ media: 'print' });
        const fallas = await pagina.evaluate(() => window.ajustar());
        if (fallas.length) throw new Error(`Hablador ${t.id}:\n  ` + fallas.join('\n  '));
        const archivo = path.join(tmp, `${t.id}-${s.slug}.pdf`);
        // Una página por sucursal: el PDF mide el corte + sangrado; el diseño (hecho a 4×6) se escala
        await pagina.pdf({ path: archivo, width: `${anchoPag}in`, height: `${altoPag}in`, scale: k, printBackground: true, pageRanges: '1' });
        hojas.push({ archivo, nombre: s.nombre });
      }
      if (errores.length) throw new Error('Errores en la página: ' + errores.join(' | '));
      await pagina.close();

      const salida = path.join(SALIDA, `habladores-${t.id}.pdf`);
      execFileSync('python3', [path.join(__dirname, 'pdf-imprenta.py'), salida, JSON.stringify({
        titulo: `Habladores de mostrador · ${t.titulo} · Ópticas Visual Point Panamá`,
        autor: 'Ópticas Visual Point Panamá',
        tema: `Hablador de mostrador con el QR de cada sucursal. Corte ${t.titulo}, sangrado 1/8 in (3,2 mm).`,
        claves: 'Ópticas Visual Point Panamá, hablador, QR, sucursales, reseñas Google',
        sangrado_pt: SANGRADO * 72,
        pagina_pt: [anchoPag * 72, altoPag * 72],
        paginas: hojas,
      })], { stdio: 'inherit' });
      console.log(`✓ ${path.relative(RAIZ, salida)}  (${hojas.length} páginas, ${t.titulo} + sangrado, ${(fs.statSync(salida).size / 1024).toFixed(0)} KB)`);

      if (t.vista) {
        // Vista previa al corte, a 300 ppp (4×6 in → 1200×1800 px); 1 in = 96 px CSS
        const vista = await navegador.newPage({
          viewport: { width: (t.ancho + 2 * SANGRADO) * 96, height: (t.alto + 2 * SANGRADO) * 96 },
          deviceScaleFactor: 300 / 96,
        });
        for (const s of sucursales) {
          await vista.setContent(documento(hablador(s, t)), { waitUntil: 'load' });
          await vista.evaluate(() => document.fonts.ready);
          await vista.evaluate(() => window.ajustar());
          const destino = path.join(SALIDA, 'vista-previa', `${s.slug}.jpg`);
          await vista.screenshot({ path: destino, type: 'jpeg', quality: 90, clip: { x: SANGRADO * 96, y: SANGRADO * 96, width: t.ancho * 96, height: t.alto * 96 } });
          console.log(`✓ ${path.relative(RAIZ, destino)}`);
        }
        await vista.close();
      }
    }
  } finally {
    await navegador.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

if (require.main === module) main().catch((e) => { console.error(e.message || e); process.exit(1); });
module.exports = { cargarSucursales, hablador, documento, TAMANOS, SANGRADO };
