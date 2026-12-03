// Exporta programa-empresarial.html a programa-empresarial.pdf (16 páginas de 1920×1080, vectorial).
//
// Uso (desde la raíz del repo):  node herramientas/pdf-programa-empresarial.js
// Requiere: Playwright con Chromium, y python3 con pypdf para los metadatos y marcadores.
//
// Pasos:
//  1. Sirve el repo por HTTP local (el paso 2 necesita leer las fotos desde un canvas).
//  2. Llama a window.prepararPDF() de la presentación: pasa las fotos WebP a JPEG
//     (si no, Chromium las guarda sin comprimir y el PDF pesa decenas de MB).
//  3. Imprime a PDF con etiquetas de accesibilidad.
//  4. pdf-metadatos.py agrega título, autor, tema, palabras clave y un marcador por página.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'programa-empresarial.pdf');
const TMP = path.join(os.tmpdir(), 'programa-empresarial-sin-metadatos.pdf');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errores = [];
    page.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
    page.on('pageerror', e => errores.push(String(e)));
    await page.goto(`http://127.0.0.1:${server.address().port}/programa-empresarial.html`, { waitUntil: 'networkidle' });
    const fotos = await page.evaluate(() => window.prepararPDF());
    const info = await page.evaluate(() => {
      const meta = n => (document.querySelector(`meta[name="${n}"]`) || {}).content || '';
      return {
        titulo: document.title,
        autor: meta('author'),
        tema: meta('subject') || meta('description'),
        claves: meta('keywords'),
        creador: meta('creator'),
        paginas: [...document.querySelectorAll('section.s')].map(s => s.getAttribute('aria-label'))
      };
    });
    await page.emulateMedia({ media: 'print' });
    await page.pdf({ path: TMP, preferCSSPageSize: true, printBackground: true, tagged: true });
    if (errores.length) console.warn('Errores en la página:', errores);
    try {
      execFileSync('python3', [path.join(__dirname, 'pdf-metadatos.py'), TMP, OUT, JSON.stringify(info)], { stdio: 'inherit' });
    } catch (e) {
      fs.copyFileSync(TMP, OUT);
      console.warn('Aviso: no se pudieron poner metadatos ni marcadores (¿falta pypdf?). El PDF quedó igual de válido.');
    }
    console.log(`Listo: ${path.relative(ROOT, OUT)} · ${info.paginas.length} páginas · ${fotos} fotos en JPEG · ${(fs.statSync(OUT).size / 1048576).toFixed(1)} MB`);
  } finally {
    await browser.close();
    server.close();
  }
});
