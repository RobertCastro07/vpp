#!/usr/bin/env node
/* ================================================
   Visual Point Panamá — qr-sucursales.js

   Crea el código QR de cada sucursal, en
   herramientas/qr-sucursales/<slug>.svg (vector, para imprenta)
   y <slug>.png (2048 px).

   El QR apunta al enlace corto https://visualpointopticas.com/s/<slug>,
   que vercel.json redirige a /sucursal/<slug> (con utm_source=qr).
   Así, si algún día cambia la página, los QR impresos siguen sirviendo:
   solo se cambia la redirección. NO cambiar el slug después de imprimir.

   Uso (necesita la librería "qrcode" y Playwright para el PNG):
     npm install --no-save qrcode
     node herramientas/qr-sucursales.js
================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const QRCode = require('qrcode');

const RAIZ = path.join(__dirname, '..');
const SALIDA = path.join(__dirname, 'qr-sucursales');
const BASE = 'https://visualpointopticas.com/s/';
const TINTA = '#111111';
const DORADO = '#F5C800';
const QUIET = 4; // margen blanco obligatorio, en módulos

function cargarSucursales() {
  const codigo = fs.readFileSync(path.join(RAIZ, 'js/sucursales.js'), 'utf8');
  const ctx = { document: { addEventListener() {}, getElementById() { return null; } }, window: {} };
  vm.createContext(ctx);
  vm.runInContext(codigo + '\n;globalThis.__S = SUCURSALES;', ctx);
  return ctx.__S;
}

function svgQR(texto) {
  // Corrección de errores H (30 %): deja espacio para el logo del centro
  const qr = QRCode.create(texto, { errorCorrectionLevel: 'H' });
  const n = qr.modules.size;
  const dato = (x, y) => qr.modules.get(y, x);
  const total = n + QUIET * 2;

  // Logo central: ~22 % del ancho del código (cuadrado, en módulos impares)
  let logo = Math.round(n * 0.22);
  if (logo % 2 === 0) logo += 1;
  const l0 = (n - logo) / 2;
  const enLogo = (x, y) => x >= l0 - 1 && x < l0 + logo + 1 && y >= l0 - 1 && y < l0 + logo + 1;
  const enOjo = (x, y) => (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);

  const mods = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!dato(x, y) || enOjo(x, y) || enLogo(x, y)) continue;
      mods.push(`<rect x="${x + QUIET}" y="${y + QUIET}" width="1" height="1" rx="0.28"/>`);
    }
  }
  const ojo = (x, y) => `
    <rect x="${x + QUIET + 0.5}" y="${y + QUIET + 0.5}" width="6" height="6" rx="1.7" fill="none" stroke="${TINTA}" stroke-width="1"/>
    <rect x="${x + QUIET + 2}" y="${y + QUIET + 2}" width="3" height="3" rx="0.9" fill="${TINTA}"/>`;

  // Insignia: cuadrado negro redondeado con los lentes dorados (mismo dibujo del favicon)
  const s = logo, ox = l0 + QUIET, oy = l0 + QUIET, k = s / 100;
  const insignia = `
    <g transform="translate(${ox} ${oy}) scale(${k})">
      <rect width="100" height="100" rx="24" fill="${TINTA}"/>
      <g fill="none" stroke="${DORADO}" stroke-linecap="round">
        <circle cx="33" cy="52" r="16" stroke-width="7"/>
        <circle cx="67" cy="52" r="16" stroke-width="7"/>
        <path d="M49 48 Q50 42 51 48" stroke-width="6"/>
        <path d="M17 50 L11 46" stroke-width="6"/>
        <path d="M83 50 L89 46" stroke-width="6"/>
      </g>
    </g>`;

  return {
    version: qr.version,
    modulos: n,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="1024" height="1024" shape-rendering="geometricPrecision">
  <title>${texto}</title>
  <rect width="${total}" height="${total}" fill="#ffffff"/>
  <g fill="${TINTA}">${mods.join('')}</g>${ojo(0, 0)}${ojo(n - 7, 0)}${ojo(0, n - 7)}${insignia}
</svg>
`,
  };
}

async function main() {
  fs.mkdirSync(SALIDA, { recursive: true });
  const sucursales = cargarSucursales();
  const hechos = [];
  for (const s of sucursales) {
    const url = BASE + s.slug;
    const { svg, version, modulos } = svgQR(url);
    fs.writeFileSync(path.join(SALIDA, `${s.slug}.svg`), svg);
    hechos.push({ s, svg });
    console.log(`✓ ${s.slug}.svg  ${url}  (versión ${version}, ${modulos}×${modulos})`);
  }

  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) {
    console.log('Playwright no está instalado: se crearon solo los SVG.');
    return;
  }
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 2 });
  for (const { s, svg } of hechos) {
    await pagina.setContent(`<html><body style="margin:0">${svg.replace('<svg ', '<svg style="display:block" ')}</body></html>`);
    await pagina.screenshot({ path: path.join(SALIDA, `${s.slug}.png`), clip: { x: 0, y: 0, width: 1024, height: 1024 } });
    console.log(`✓ ${s.slug}.png  (2048 px)`);
  }
  await navegador.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
