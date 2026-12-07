#!/usr/bin/env node
/* ================================================
   Ópticas Visual Point Panamá — generar-sucursales.js

   Genera la página de perfil de cada sucursal (la que abre
   el QR) a partir de los datos de js/sucursales.js:

     sucursal/<slug>.html   página (sin menú ni pie)
     sucursal/<slug>.vcf    contacto para "Guardar en el teléfono"
     sitemap.xml            bloque de las 9 páginas
     sucursales.html        directorio: tarjetas (cada una lleva a su
                            perfil), filtros y contenedor del mapa
     s/<slug>.html          respaldo de la redirección del QR
     api/_lugares.json      slug → placeId para api/resenas.js
     ig.html                página de links para la bio de Instagram
                            (/ig, corto a propósito; /links redirige ahí
                            desde vercel.json): sus sucursales y links de reseña
                            salen de aquí; los demás links, de TILES en
                            paginaLinks(); íconos propios: VP de iconos.js

   Uso:   node herramientas/generar-sucursales.js
   Sin dependencias: solo Node.
   Perfil: css/sucursal.css + js/sucursal.js
   Directorio: css/directorio.css + js/directorio.js
   Links: css/links.css + js/links.js
================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RAIZ = path.join(__dirname, '..');
const DOMINIO = 'https://visualpointopticas.com';
const WA_CENTRAL = '50760402663';
const EMAIL = 'visualpointpanama@gmail.com';
const INSTAGRAM = 'https://www.instagram.com/visualpointpanama';
const FACEBOOK = 'https://www.facebook.com/VisualPointGroup';
const PROMO = 'Lleva tus cristales y te regalamos los aros. Así de simple.'; // texto oficial: no cambiar
const PAGOS = ['Visa', 'Mastercard', 'AmEx', 'Diners', 'Discover', 'UnionPay', 'JCB', 'PayPal'];
// Foto de marca para las sucursales sin fotos propias. La portada usa una versión liviana
// (1200 px, ~24 KB: va oscurecida, y es lo primero que carga el celular); el JSON-LD, la original.
const PORTADA = 'images/hero/sucursal-portada.webp';
const PORTADA_LD = 'images/hero/index-hero.webp';
const OG_GENERICA = 'images/og/og-image.webp?v=2';

/* ---------- Íconos (Lucide, ISC · Simple Icons, CC0) ---------- */
const { UI, MARCAS, VP } = require('./iconos');

// Cada página lleva un sprite con solo los íconos que usa (<symbol> + <use>)
let usados = new Set();
/* Nombre de marca: siempre "Ópticas Visual Point Panamá" (pedido del usuario, 2026-12-05) */
const MARCA = 'Ópticas Visual Point Panamá';

function ico(nombre, extra) {
  if (!MARCAS[nombre] && !UI[nombre]) throw new Error('Ícono desconocido: ' + nombre);
  usados.add(nombre);
  return `<svg class="sp-ico${extra ? ' ' + extra : ''}" aria-hidden="true"><use href="#i-${nombre}"/></svg>`;
}
function sprite() {
  const simbolos = [...usados].sort().map((n) => MARCAS[n]
    ? `<symbol id="i-${n}" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="${MARCAS[n]}"/></symbol>`
    : `<symbol id="i-${n}" viewBox="0 0 24 24">${UI[n]}</symbol>`); // trazo y relleno: .sp-ico en sucursal.css
  return `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n    ${simbolos.join('\n    ')}\n  </svg>`;
}

/* ---------- Datos ---------- */
function cargarSucursales() {
  const codigo = fs.readFileSync(path.join(RAIZ, 'js/sucursales.js'), 'utf8');
  const ctx = { document: { addEventListener() {}, getElementById() { return null; } }, window: {} };
  vm.createContext(ctx);
  vm.runInContext(codigo + '\n;globalThis.__S = SUCURSALES;', ctx);
  return ctx.__S;
}

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const CLAVES = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);

function normHora(h, slug) {
  if (!/^\d{1,2}:\d{2}$/.test(h)) throw new Error(`${slug}: hora no válida "${h}" (usar 24 h, ej. 09:30)`);
  const [a, b] = h.split(':');
  return a.padStart(2, '0') + ':' + b;
}

// { 'lun-sab': '10:00-19:00', dom: null } → [[abre, cierra] | null] × 7 (lunes … domingo)
function semana(s) {
  if (!s.horas) return null;
  const sem = new Array(7).fill(undefined);
  for (const [k, v] of Object.entries(s.horas)) {
    const [a, b] = k.split('-');
    const i = CLAVES.indexOf(a), j = b ? CLAVES.indexOf(b) : i;
    if (i < 0 || j < 0 || j < i) throw new Error(`${s.slug}: día no válido "${k}"`);
    for (let d = i; d <= j; d++) sem[d] = v ? v.split('-').map((h) => normHora(h, s.slug)) : null;
  }
  const falta = sem.findIndex((d) => d === undefined);
  if (falta !== -1) throw new Error(`${s.slug}: falta el horario del ${DIAS[falta]} (usar null si cierra)`);
  return sem;
}

// Horario especial de días puntuales: [{ dia: '2026-12-08', horas: '11:00-19:00', motivo }]
// → { '2026-12-08': ['11:00', '19:00'] | null } (null = cerrado ese día), o null si no tiene
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
function fechasEsp(s) {
  if (!s.fechas || !s.fechas.length) return null;
  const out = {};
  for (const f of s.fechas) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.dia) || isNaN(Date.parse(f.dia + 'T12:00:00Z'))) throw new Error(`${s.slug}: fecha especial no válida "${f.dia}" (usar AAAA-MM-DD)`);
    if (f.horas !== null && !/^\d{1,2}:\d{2}-\d{1,2}:\d{2}$/.test(f.horas || '')) throw new Error(`${s.slug}: horario especial no válido para ${f.dia} (usar "11:00-19:00" o null si cierra)`);
    out[f.dia] = f.horas ? f.horas.split('-').map((h) => normHora(h, s.slug)) : null;
  }
  return out;
}
// Doctora o doctor en jefe de la sucursal (campo `doctor` de js/sucursales.js)
function infoDoctor(s) {
  const d = s.doctor;
  if (!d) return null;
  if (!d.nombre || !d.foto) throw new Error(`${s.slug}: a "doctor" le falta nombre o foto`);
  for (const suf of ['-480.webp', '-720.webp', '-cara.webp']) {
    if (!fs.existsSync(path.join(RAIZ, d.foto + suf))) throw new Error(`${s.slug}: falta la foto ${d.foto}${suf}`);
  }
  const dra = /^dra\.?\s/i.test(d.nombre);
  const dr = !dra && /^dr\.?\s/i.test(d.nombre);
  return {
    nombre: d.nombre,
    cargo: d.cargo || 'Optometrista',
    foto: d.foto,
    titulo: dra ? 'Doctora en jefe' : dr ? 'Doctor en jefe' : 'Optometrista en jefe',
    trato: dra ? 'la doctora' : dr ? 'el doctor' : d.nombre,
    persona: d.nombre.replace(/^dra?\.?\s+/i, ''), // sin "Dra."/"Dr." (para el JSON-LD)
    prefijo: dra ? 'Dra.' : dr ? 'Dr.' : '',
    articulo: dra ? 'la ' : dr ? 'el ' : '', // "con la Dra. …"
  };
}

// "martes 8 de diciembre"
function fechaLarga(iso) {
  const d = new Date(iso + 'T12:00:00Z');
  return `${DIAS[(d.getUTCDay() + 6) % 7]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
}

// Días seguidos con el mismo horario → grupos para mostrar
function grupos(sem) {
  const out = [];
  sem.forEach((v, d) => {
    const ult = out[out.length - 1];
    if (ult && JSON.stringify(ult.v) === JSON.stringify(v)) ult.dias.push(d);
    else out.push({ dias: [d], v });
  });
  return out;
}

function hora12(hhmm) {
  let [h, m] = hhmm.split(':').map(Number);
  const suf = h < 12 ? 'a.m.' : 'p.m.';
  h = h % 12 || 12;
  return (m ? `${h}:${String(m).padStart(2, '0')}` : `${h}`) + ` ${suf}`; // 9 a.m. · 9:30 a.m.
}

function etiquetaGrupo(g, feriados) {
  const a = g.dias[0], b = g.dias[g.dias.length - 1];
  let t = a === b ? mayus(DIAS[a]) : `${mayus(DIAS[a])} a ${DIAS[b]}`;
  if (feriados === 'dom' && g.dias.includes(6)) t += ' y feriados';
  return t;
}

/* ---------- Página ---------- */
function pagina(s, todas) {
  usados = new Set(['star', 'google', 'arrow-up-right']); // también los usa js/sucursal.js
  const url = `${DOMINIO}/sucursal/${s.slug}`;
  const [base, sub] = s.nombre.split(' — ');
  const titulo = base.includes(', ') ? base.split(', ')[0] : base; // "David, Chiriquí" → "David"
  const nombreCorto = sub ? `${base} (${sub})` : base;           // para mensajes
  const nombreSeo = sub ? `${base}, ${sub}` : base;
  const palabra = titulo.replace(/\b(Mall|Súpercentro)\b/g, '').trim().toUpperCase();
  const sem = semana(s);
  const fotos = Array.isArray(s.fotos) ? s.fotos : [];
  const portada = s.portada || (fotos.length ? fotos[0].src : PORTADA); // s.portada: versión liviana de la foto
  const doc = infoDoctor(s);
  const imagenLd = fotos.length ? fotos[0].src : PORTADA_LD;
  const ogImg = fotos.length ? fotos[0].src : OG_GENERICA;
  const esCoord = /^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(s.destino);
  const numero = '+' + s.whatsapp;
  const numeroVisible = `+507 ${s.whatsapp.slice(3, 7)}-${s.whatsapp.slice(7)}`;
  if (!/^507\d{8}$/.test(s.whatsapp)) throw new Error(`${s.slug}: WhatsApp no válido`);

  const wa = (texto) => `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(texto)}`;
  const waMain = wa(`Hola, les escribo a la sucursal de ${nombreCorto}. Quisiera hacer una consulta.`);
  const waPromo = wa(`Hola, quiero información sobre la promoción de aros gratis en la sucursal de ${nombreCorto}.`);
  const waHorario = wa(`Hola, ¿cuál es el horario de la sucursal de ${nombreCorto}?`);
  const waFiestas = wa(`Hola, ¿qué horario tendrán en estas fiestas en la sucursal de ${nombreCorto}?`);
  const rapidos = [
    ['Agendar examen visual', `Hola, quisiera agendar un examen visual en la sucursal de ${nombreCorto}. ¿Qué disponibilidad tienen?`],
    ['Cotizar mis lentes', `Hola, quisiera cotizar unos lentes en la sucursal de ${nombreCorto}.`],
    ['Lentes de contacto', `Hola, quisiera información sobre lentes de contacto en la sucursal de ${nombreCorto}.`],
    sem ? ['¿Hasta qué hora atienden hoy?', `Hola, ¿hasta qué hora atienden hoy en la sucursal de ${nombreCorto}?`]
        : ['¿Cuál es el horario?', `Hola, ¿cuál es el horario de la sucursal de ${nombreCorto}?`],
  ];

  const mapaEmbed = `https://maps.google.com/maps?q=${encodeURIComponent(s.destino)}&z=${esCoord ? 17 : 16}&hl=es&output=embed`;
  const placeId = idLugar(s);
  const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.destino)}` +
    (placeId ? `&destination_place_id=${placeId}` : '');
  const waze = esCoord
    ? `https://waze.com/ul?ll=${s.destino}&navigate=yes`
    : `https://waze.com/ul?q=${encodeURIComponent(s.destino)}&navigate=yes`;
  const fichaGoogle = placeId ? `https://www.google.com/maps/place/?q=place_id:${placeId}` : '';
  // Ficha de la sucursal en Google Maps: la del placeId o el link de "Compartir" de Google
  // (maps.app.goo.gl, g.co/kgs, share.google). Sin ficha, los botones abren la ruta hacia `destino`.
  const fichaMaps = fichaGoogle || (FICHA.test(s.maps) ? s.maps : '');
  // Reseña: enlace del Perfil de Negocio → formulario armado con el placeId → ficha o búsqueda en Maps
  const resena = s.resena
    || (placeId ? `https://search.google.com/local/writereview?placeid=${placeId}` : '')
    || fichaMaps
    || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Visual Point ' + nombreSeo + ' Panamá')}`;
  const resenaDirecta = !!(s.resena || placeId);

  // Albrook: enlace a la otra sucursal del mismo mall
  const gemela = sub ? todas.find((o) => o !== s && o.nombre.split(' — ')[0] === base) : null;

  /* ----- SEO ----- */
  const title = `${nombreSeo}: horario y ubicación | ${MARCA}`;
  let desc = `${MARCA} en ${nombreSeo}, ${s.zona}: ${s.descripcion.replace(/\.$/, '')}. Horario, cómo llegar y WhatsApp.`;
  if (desc.length > 160) desc = `${MARCA} en ${nombreSeo}: ${s.descripcion.replace(/\.$/, '')}. Horario y WhatsApp.`;
  if (desc.length > 160) desc = `${MARCA} en ${nombreSeo} (${s.zona}). Horario, cómo llegar, WhatsApp directo y reseñas en Google.`;

  const [localidad, ...resto] = s.zona.split(', ');
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Optician',
        '@id': `${url}#sucursal`,
        name: `${MARCA} — ${nombreSeo}`,
        url,
        image: `${DOMINIO}/${imagenLd}`,
        description: s.descripcion,
        telephone: numero,
        email: EMAIL,
        address: {
          '@type': 'PostalAddress',
          ...(s.lugar !== localidad ? { streetAddress: s.lugar } : {}),
          addressLocality: localidad,
          addressRegion: resto.length ? resto.join(', ') : 'Panamá',
          addressCountry: 'PA',
        },
        ...(esCoord ? { geo: { '@type': 'GeoCoordinates', latitude: +s.destino.split(',')[0], longitude: +s.destino.split(',')[1] } } : {}),
        hasMap: fichaMaps || gmaps,
        ...(sem ? {
          openingHoursSpecification: grupos(sem).filter((g) => g.v).map((g) => ({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: g.dias.map((d) => DAYS[d]),
            opens: g.v[0],
            closes: g.v[1],
          })).concat((s.fechas || []).map((f) => ({
            '@type': 'OpeningHoursSpecification',
            validFrom: f.dia,
            validThrough: f.dia,
            opens: f.horas ? normHora(f.horas.split('-')[0], s.slug) : '00:00',
            closes: f.horas ? normHora(f.horas.split('-')[1], s.slug) : '00:00',
          }))),
        } : {}),
        ...(doc ? {
          employee: {
            '@type': 'Person',
            name: doc.persona,
            ...(doc.prefijo ? { honorificPrefix: doc.prefijo } : {}),
            jobTitle: `${doc.cargo} (${doc.titulo.toLowerCase()})`,
            image: `${DOMINIO}/${doc.foto}-720.webp`,
          },
        } : {}),
        paymentAccepted: PAGOS.join(', '),
        parentOrganization: {
          '@type': 'Organization',
          '@id': `${DOMINIO}/#organization`,
          name: MARCA,
          url: DOMINIO,
          sameAs: [INSTAGRAM, FACEBOOK],
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${DOMINIO}/` },
          { '@type': 'ListItem', position: 2, name: 'Sucursales', item: `${DOMINIO}/sucursales` },
          { '@type': 'ListItem', position: 3, name: nombreSeo, item: url },
        ],
      },
    ],
  };
  const ldTexto = JSON.stringify(ld, null, 2).replace(/<\//g, '<\\/').replace(/\n/g, '\n  ');

  const datosCliente = {
    titulo: `${MARCA} — ${nombreSeo}`,
    url,
    pendiente: !sem,
    semana: sem,
    fechas: fechasEsp(s),
    motivos: s.fechas && s.fechas.length ? Object.fromEntries(s.fechas.map((f) => [f.dia, f.motivo || ''])) : null,
    resenas: placeId ? `/api/resenas?s=${s.slug}` : null, // calificación real de Google (api/resenas.js)
    escribir: resena,
  };

  /* ----- Bloques ----- */
  const chips = ['<span class="sp-chip">Sucursal</span>'];
  if (s.badge) chips.push(`<span class="sp-chip sp-chip--gold">${esc(s.badge)}</span>`);

  const statusHead = sem
    ? '<p class="sp-status is-loading" data-sp-estado="sp-status">&nbsp;</p>'
    : `<p class="sp-status is-pending" data-sp-estado="sp-status"><span class="sp-dot" aria-hidden="true"></span><span><strong>Horario por confirmar</strong> · pregúntanos</span></p>`;

  // Doctora/doctor en jefe: retrato en arco con el sello giratorio. En celular va después de la promoción;
  // en pantallas grandes, en una tercera columna fija (ver .sp-layout--doc en css/sucursal.css).
  const sello = doc ? (() => {
    const texto = `${doc.titulo} · ${MARCA.replace('Ópticas ', '')} · `.toUpperCase();
    return `<svg class="sp-doc__sello" viewBox="0 0 120 120" aria-hidden="true">
          <defs><path id="sp-doc-circ" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0"/></defs>
          <circle cx="60" cy="60" r="57" fill="#0d0c0b" stroke="#C9A800" stroke-width="1.2"/>
          <circle cx="60" cy="60" r="31" fill="none" stroke="rgba(245,200,0,.35)" stroke-width="1"/>
          <g class="sp-doc__giro"><text font-size="10.2" font-weight="700" letter-spacing="1.4" fill="#F5C800"><textPath href="#sp-doc-circ" textLength="272" lengthAdjust="spacing">${esc(texto)}</textPath></text></g>
          <g fill="none" stroke="#F5C800" stroke-width="3.2" stroke-linecap="round" transform="translate(60 61)"><circle cx="-11" cy="0" r="8.5"/><circle cx="11" cy="0" r="8.5"/><path d="M-2.5-1.5q2.5-3 5 0M-19.5-2l-4-3.5M19.5-2l4-3.5"/></g>
        </svg>`;
  })() : '';
  const waDoc = doc ? wa(`Hola, quisiera agendar un examen visual con ${doc.articulo}${doc.nombre} en la sucursal de ${nombreCorto}.`) : '';
  const docHtml = doc ? `

    <aside class="sp-doc" id="doctora" aria-labelledby="t-doc">
      <div class="sp-doc__marco">
        <div class="sp-doc__ventana">
          <img class="sp-doc__img" src="../${doc.foto}-720.webp" srcset="../${doc.foto}-480.webp 480w, ../${doc.foto}-720.webp 720w" sizes="(min-width: 1280px) 300px, (min-width: 600px) 220px, 92vw" width="720" height="960" alt="${esc(doc.nombre)}, ${esc(doc.cargo.toLowerCase())}, ${esc(doc.titulo.toLowerCase())} de la sucursal de ${esc(nombreCorto)}" loading="lazy" decoding="async">
        </div>
      </div>
      ${sello}
      <div class="sp-doc__placa">
        <p class="sp-doc__kicker">${esc(doc.titulo)}</p>
        <h2 class="sp-doc__name" id="t-doc">${esc(doc.nombre)}</h2>
        <p class="sp-doc__cargo">${esc(doc.cargo)} · ${esc(nombreCorto)}</p>
      </div>
      <a class="sp-doc__btn" href="${waDoc}" target="_blank" rel="noopener">${ico('whatsapp')}<span>Agenda tu examen<span class="sp-doc__btn-mas"> con ${esc(doc.trato)}</span></span></a>
    </aside>` : '';
  const aviso = s.aviso ? `
      <div class="sp-aviso">
        ${ico('sparkles')}
        <p><strong>${esc(s.aviso.titulo)}</strong>${esc(s.aviso.texto)}</p>
      </div>` : '';

  let horario;
  if (sem) {
    const filas = grupos(sem).map((g) => `
          <li data-dias="${g.dias.join(',')}">
            <span class="sp-hours__day">${etiquetaGrupo(g, s.feriados)}</span>
            <span class="sp-hours__time${g.v ? '' : ' sp-hours__closed'}">${g.v ? `${hora12(g.v[0])} – ${hora12(g.v[1])}` : 'Cerrado'}</span>
          </li>`).join('');
    // Horario especial de días puntuales (js/sucursal.js oculta los que ya pasaron)
    const especiales = (s.fechas || []).map((f) => `
        <p class="sp-note sp-note--fecha" data-sp-fecha="${f.dia}">${ico('sparkle')}<span><strong>Horario especial${f.motivo ? ` · ${esc(f.motivo)}` : ''}:</strong> ${fechaLarga(f.dia)}, ${f.horas ? f.horas.split('-').map((h) => hora12(normHora(h, s.slug))).join(' – ') : 'cerrado.'}</span></p>`).join('');
    horario = `
        <p class="sp-hours-now is-loading" data-sp-estado="sp-hours-now">&nbsp;</p>
        <ul class="sp-hours">${filas}
        </ul>${especiales}
        <p class="sp-note sp-note--fest" id="sp-festivas" hidden>${ico('sparkle')}<span><strong>Fechas festivas:</strong> el horario puede cambiar. <a href="${waFiestas}" target="_blank" rel="noopener">Confírmalo por WhatsApp</a> antes de tu visita.</span></p>`;
  } else {
    horario = `
        <p class="sp-sec__lead">Estamos confirmando el horario de esta sucursal. Escríbenos y te lo decimos al instante.</p>
        <div class="sp-btns">
          <a class="sp-btn sp-btn--wa sp-btn--block" href="${waHorario}" target="_blank" rel="noopener">${ico('whatsapp')} Preguntar el horario</a>
        </div>`;
  }

  const galeria = fotos.length ? `
      <section class="sp-sec" id="fotos" aria-labelledby="t-fotos">
        <div class="sp-sec__head"><span class="sp-sec__icon">${ico('store')}</span><h2 id="t-fotos">Así es la sucursal</h2></div>
        <div class="sp-gal">
          <div class="sp-gal__track" tabindex="0" aria-label="Fotos de la sucursal (desliza para ver más)">${fotos.map((f, i) => `
            <figure><img src="../${f.src}" alt="${esc(f.alt)}" width="960" height="720" loading="lazy" decoding="async"></figure>`).join('')}
          </div>
          <span class="sp-gal__count sp-glass" aria-hidden="true">1 / ${fotos.length}</span>
        </div>
      </section>` : '';

  const servicios = [
    ['scan-eye', 'Exámenes visuales', 'Conoce tu graduación'],
    ['glasses', 'Aros oftálmicos', 'Para todos los estilos'],
    ['sun', 'Lentes de sol', 'Protección con estilo'],
    ['eye', 'Lentes de contacto', 'Asesoría personalizada'],
    ['sparkles', 'Cristales con tecnología', 'Transitions, antirreflejo, Blue Cut y progresivos'],
    ['wrench', 'Ajustes y reparaciones', 'Para que tus lentes queden perfectos'],
  ];
  const especial = Array.isArray(s.especial) && s.especial.length ? `
        <div class="sp-especial">
          <h3>${ico('sparkle')} Lo especial de esta sucursal</h3>
          <ul>${s.especial.map((e) => `<li>${ico('check')}${esc(e)}</li>`).join('')}</ul>
        </div>` : '';

  const otras = enOrden(todas).filter((o) => o !== s).map((o) => {
    const [ob, os] = o.nombre.split(' — ');
    const ot = ob.includes(', ') ? ob.split(', ')[0] : ob;
    return `
            <li><a href="${o.slug}">${ico('map-pin')}<span><strong>${esc(ot)}</strong><small>${esc(os || o.zona)}</small></span></a></li>`;
  }).join('');

  const gemelaHtml = gemela ? `
        <a class="sp-twin" href="${gemela.slug}">
          ${ico('info')}
          <span>Tenemos 2 sucursales en Albrook Mall. ¿Buscas la del <strong>${esc(gemela.nombre.split(' — ')[1])}</strong>?</span>
          ${ico('chevron-right')}
        </a>` : '';

  const pasos = `
        <ol class="sp-steps">
          <li class="sp-step">
            <span class="sp-step__n" aria-hidden="true">1</span>
            <p><span class="sp-step__label">Llega a</span><strong>${esc(s.lugar)}</strong>${s.lugar.includes(localidad) ? '' : `, ${esc(localidad)}`}</p>
          </li>
          <li class="sp-step">
            <span class="sp-step__n" aria-hidden="true">2</span>
            <p><span class="sp-step__label">Al llegar</span>${esc(s.descripcion)}</p>
          </li>
        </ol>`;

  const cuerpo = `
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="robots" content="index, follow">
  <meta name="author" content="${MARCA}">
  <link rel="canonical" href="${url}">
  <meta name="theme-color" content="#0d0c0b">
  <meta name="format-detection" content="telephone=no">

  <link rel="icon" type="image/svg+xml" href="../images/icons/favicon.svg">
  <link rel="alternate icon" href="../images/icons/favicon.ico">
  <link rel="apple-touch-icon" href="../images/icons/apple-touch-icon.png">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${MARCA}">
  <meta property="og:title" content="${esc(nombreSeo)} | ${MARCA}">
  <meta property="og:description" content="${esc(s.descripcion)} Horario, cómo llegar y WhatsApp directo.">
  <meta property="og:image" content="${DOMINIO}/${ogImg}">
  <meta property="og:url" content="${url}">
  <meta property="og:locale" content="es_PA">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(nombreSeo)} | ${MARCA}">
  <meta name="twitter:description" content="${esc(s.descripcion)} Horario, cómo llegar y WhatsApp directo.">
  <meta name="twitter:image" content="${DOMINIO}/${ogImg}">

  <link rel="preload" as="image" href="../${portada}" fetchpriority="high">
  <link rel="preload" as="font" type="font/woff2" href="../fonts/montserrat-latin-variable.woff2" crossorigin>
  <link rel="preload" as="font" type="font/woff2" href="../fonts/opensans-latin-variable.woff2" crossorigin>
  <link rel="stylesheet" href="../css/sucursal.css">

  <script type="application/ld+json">
  ${ldTexto}
  </script>
</head>
<body class="sp">
<!-- Generado por herramientas/generar-sucursales.js a partir de js/sucursales.js. No editar a mano. -->
  %%SPRITE%%

  <div class="sp-layout${doc ? ' sp-layout--doc' : ''}">

    <header class="sp-head">
      <div class="sp-cover">
        <img class="sp-cover__img" src="../${portada}" alt="" width="1600" height="900" fetchpriority="high" decoding="async">
        <span class="sp-cover__word" aria-hidden="true" style="--len:${palabra.length}">${esc(palabra)}</span>
        <div class="sp-top">
          <a class="sp-top__logo sp-glass" href="../" aria-label="${MARCA} — ir a la página principal">
            <img src="../images/logo/logo-lb-trp.svg" alt="" width="84" height="39">
          </a>
          <button class="sp-top__share sp-glass" type="button" data-sp-compartir aria-label="Compartir esta sucursal">${ico('share-2')}</button>
        </div>
      </div>

      <div class="sp-profile">
        <div class="sp-avatar" aria-hidden="true"><div class="sp-avatar__inner"><img src="../images/logo/logo-lb-trp.svg" alt="" width="86" height="40"></div></div>
        <div class="sp-chips">${chips.join('')}</div>
        <h1 class="sp-h1">
          <span class="sp-h1__brand">${MARCA}</span>
          <span class="sp-h1__name">${esc(titulo)}</span>${sub ? `
          <span class="sp-h1__sub">${esc(sub)}</span>` : ''}
        </h1>
        <p class="sp-zona">${ico('map-pin')}${esc(s.zona)}</p>${placeId ? `
        <a class="sp-rating is-loading" href="#opiniones" data-sp-rating aria-label="Calificación en Google">&nbsp;</a>` : ''}
        ${statusHead}

        <ul class="sp-actions" aria-label="Acciones rápidas">
          <li><a class="sp-act sp-act--wa" href="${waMain}" target="_blank" rel="noopener"><span class="sp-act__ico">${ico('whatsapp')}</span>WhatsApp</a></li>
          <li><a class="sp-act sp-act--gold" href="#llegar"><span class="sp-act__ico">${ico('navigation')}</span>Cómo llegar</a></li>
          <li><a class="sp-act sp-act--save" href="${s.slug}.vcf" aria-label="Guardar contacto en el teléfono"><span class="sp-act__ico">${ico('user-plus')}</span>Guardar</a></li>
        </ul>
        <a class="sp-rate" href="${resenaDirecta ? resena : '#resena'}"${resenaDirecta ? ' target="_blank" rel="noopener"' : ''}>
          <span class="sp-rate__ico">${ico('star')}</span>
          <span class="sp-rate__txt">
            <strong>Déjanos tu reseña</strong>
            <small><span class="sp-rate__stars" aria-hidden="true">${ico('star').repeat(5)}</span>Califícanos en Google</small>
          </span>
          <span class="sp-rate__go">${ico('arrow-right')}</span>
        </a>
      </div>

      <div class="sp-promo">
        <svg class="sp-promo__glasses" viewBox="0 0 100 60" aria-hidden="true"><g fill="none" stroke="#111" stroke-width="5" stroke-linecap="round"><circle cx="28" cy="34" r="18"/><circle cx="72" cy="34" r="18"/><path d="M46 31q4-6 8 0M10 30 3 24M90 30l7-6"/></g></svg>
        <span class="sp-promo__kicker">${ico('gift')} Promoción vigente</span>
        <p class="sp-promo__text">${PROMO}</p>
        <a class="sp-promo__btn" href="${waPromo}" target="_blank" rel="noopener">${ico('whatsapp')} Quiero mis aros gratis</a>
      </div>${aviso}
    </header>${docHtml}

    <main class="sp-main" id="contenido">

      <section class="sp-sec" id="llegar" aria-labelledby="t-llegar">
        <div class="sp-sec__head"><span class="sp-sec__icon">${ico('route')}</span><h2 id="t-llegar">Cómo llegar</h2></div>
        <div class="sp-map">
          <div class="sp-map__ph" aria-hidden="true">${ico('map-pin')}Cargando mapa…</div>
          <a class="sp-map__ver" href="${fichaMaps || gmaps}" target="_blank" rel="noopener" data-sp-mapa="${esc(mapaEmbed)}" data-sp-mapa-titulo="Mapa de ${MARCA} — ${esc(nombreSeo)}">
            <span class="sp-map__calles" aria-hidden="true"></span>
            <span class="sp-map__pin" aria-hidden="true">${ico('map-pin')}</span>
            <span class="sp-map__cta">${ico('map')}Ver el mapa aquí</span>
            <span class="sp-map__lugar">${esc(nombreSeo)}</span>
          </a>
        </div>${pasos}
        <div class="sp-btns">
          <a class="sp-btn sp-btn--light" href="${fichaMaps || gmaps}" target="_blank" rel="noopener">${ico('map-pin')} Google Maps</a>
          <a class="sp-btn" href="${waze}" target="_blank" rel="noopener">${ico('waze')} Waze</a>
        </div>${gemelaHtml}
      </section>

      <section class="sp-sec" id="horario" aria-labelledby="t-horario">
        <div class="sp-sec__head"><span class="sp-sec__icon">${ico('clock')}</span><h2 id="t-horario">Horario</h2></div>${horario}
      </section>

      <section class="sp-sec" id="whatsapp" aria-labelledby="t-whatsapp">
        <div class="sp-sec__head"><span class="sp-sec__icon">${ico('message-circle')}</span><h2 id="t-whatsapp">Escríbenos</h2></div>
        <div class="sp-wa-num">
          <span class="sp-wa-num__ico">${ico('whatsapp')}</span>
          <span class="sp-wa-num__txt">
            <span class="sp-wa-num__label">${s.whatsappCentral ? 'WhatsApp central de atención' : 'WhatsApp de la sucursal'}</span>
            <span class="sp-wa-num__n">${numeroVisible}</span>
          </span>
          <button class="sp-copy" type="button" data-sp-copiar="${numeroVisible}" aria-label="Copiar el número">${ico('copy')}</button>
        </div>
        <p class="sp-quick-title">Escríbenos sobre…</p>
        <ul class="sp-quick">${rapidos.map(([t, m]) => `
          <li><a href="${wa(m)}" target="_blank" rel="noopener">${ico('whatsapp')}${esc(t)}</a></li>`).join('')}
        </ul>
        <div class="sp-btns sp-btns--stack">
          <a class="sp-btn sp-btn--wa" href="${waMain}" target="_blank" rel="noopener">${ico('whatsapp')} Abrir chat de WhatsApp</a>
          <a class="sp-btn" href="${s.slug}.vcf">${ico('user-plus')} Guardar contacto</a>
        </div>
      </section>

${placeId ? `
      <section class="sp-sec sp-opiniones" id="opiniones" aria-labelledby="t-opiniones" hidden>
        <div class="sp-sec__head"><span class="sp-sec__icon">${ico('google')}</span><h2 id="t-opiniones">Reseñas en Google</h2></div>
        <div class="sp-gr" data-sp-opiniones></div>
        <a class="sp-link" href="${fichaGoogle}" target="_blank" rel="noopener" data-sp-ver-todas>Ver todas en Google ${ico('arrow-up-right')}</a>
      </section>
` : ''}
      <section class="sp-sec sp-review" id="resena" aria-labelledby="t-resena">
        <span class="sp-review__deco" aria-hidden="true">${ico('star')}</span>
        <span class="sp-review__kicker">${ico('sparkles')} Tu opinión cuenta</span>
        <h2 id="t-resena">¿Cómo te atendimos?</h2>
        <p class="sp-review__lead">Cuéntalo en Google: tu reseña de <strong>${esc(nombreSeo)}</strong> ayuda a más personas a encontrarnos y a nosotros a seguir mejorando.</p>
        <div class="sp-stars" role="group" aria-label="Calificar en Google">${[1, 2, 3, 4, 5].map((n) => `
          <a href="${resena}" target="_blank" rel="noopener" aria-label="${n} ${n === 1 ? 'estrella' : 'estrellas'}: escribir reseña en Google">${ico('star')}</a>`).join('')}
        </div>
        <p class="sp-stars__hint">Toca una estrella para empezar</p>
        <a class="sp-review__cta" href="${resena}" target="_blank" rel="noopener" aria-label="Escribir mi reseña en Google"><span class="sp-review__g">${ico('google')}</span>Escribir mi reseña${ico('arrow-right')}</a>
        <ol class="sp-review__pasos">${(resenaDirecta
          ? ['Elige tus estrellas', 'Cuéntanos cómo te fue', 'Publícala']
          : ['Abre la sucursal en Google Maps', 'Toca «Escribir una reseña»', 'Elige tus estrellas y publícala']
        ).map((t, i) => `
          <li><span>${i + 1}</span>${t}</li>`).join('')}
        </ol>
      </section>
${galeria}
      <section class="sp-sec" id="servicios" aria-labelledby="t-servicios">
        <div class="sp-sec__head"><span class="sp-sec__icon">${ico('glasses')}</span><h2 id="t-servicios">Qué encuentras aquí</h2></div>
        <ul class="sp-serv">${servicios.map(([i, t, d]) => `
          <li>${ico(i)}<span>${t}<small>${d}</small></span></li>`).join('')}
        </ul>${especial}
        <a class="sp-link" href="../servicios">Ver todos los servicios ${ico('arrow-right')}</a>
      </section>

      <section class="sp-sec" id="pagos" aria-labelledby="t-pagos">
        <div class="sp-sec__head"><span class="sp-sec__icon">${ico('credit-card')}</span><h2 id="t-pagos">Formas de pago</h2></div>
        <ul class="sp-pay">${PAGOS.map((p) => `<li>${p}</li>`).join('')}</ul>
      </section>

      <section class="sp-sec" id="redes" aria-labelledby="t-redes">
        <div class="sp-sec__head"><span class="sp-sec__icon">${ico('sparkles')}</span><h2 id="t-redes">Síguenos</h2></div>
        <div class="sp-social">
          <a href="${INSTAGRAM}" target="_blank" rel="noopener">${ico('instagram')}<span><strong>Instagram</strong><span>@visualpointpanama</span></span>${ico('arrow-up-right')}</a>
          <a href="${FACEBOOK}" target="_blank" rel="noopener">${ico('facebook')}<span><strong>Facebook</strong><span>VisualPointGroup</span></span>${ico('arrow-up-right')}</a>
        </div>
      </section>

      <section class="sp-sec" id="otras" aria-labelledby="t-otras">
        <div class="sp-sec__head"><span class="sp-sec__icon">${ico('map')}</span><h2 id="t-otras">Otras sucursales</h2></div>
        <nav class="sp-others" aria-label="Otras sucursales de ${MARCA}">
          <ul>${otras}
          </ul>
        </nav>
        <a class="sp-link" href="../sucursales">Ver las ${todas.length} en el mapa ${ico('arrow-right')}</a>
      </section>

    </main>

    <footer class="sp-end">
      <a href="../" aria-label="${MARCA} — página principal"><img src="../images/logo/logo-lb-trp.svg" alt="" width="120" height="56" loading="lazy"></a>
      <p>${MARCA} · <a href="../">visualpointopticas.com</a></p>
    </footer>

  </div>

  <nav class="sp-bar" aria-label="Contacto rápido" aria-hidden="true">
    <a class="sp-btn sp-btn--wa" href="${waMain}" target="_blank" rel="noopener" tabindex="-1">${ico('whatsapp')} WhatsApp</a>
    <a class="sp-btn sp-btn--gold" href="#llegar" tabindex="-1">${ico('navigation')} Cómo llegar</a>
  </nav>
  <div class="sp-toast" role="status" aria-live="polite"></div>

  <script id="sp-datos" type="application/json">${JSON.stringify(datosCliente).replace(/<\//g, '<\\/')}</script>
  <script src="../js/sucursal.js" defer></script>
  <script src="../js/navidad.js" defer></script>
  <script type="speculationrules">{"prerender":[{"where":{"and":[{"href_matches":"/sucursal/*"},{"not":{"href_matches":"/sucursal/*.vcf"}}]},"eagerness":"moderate"}]}</script>
</body>
</html>
`;
  return '<!DOCTYPE html>' + cuerpo.replace('%%SPRITE%%', sprite());
}

/* ---------- vCard (Guardar contacto) ---------- */
function vcard(s) {
  const [base, sub] = s.nombre.split(' — ');
  const nombre = `${MARCA} — ${sub ? base + ' ' + sub : base}`;
  const e = (t) => String(t).replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
  const sem = semana(s);
  const horario = sem
    ? grupos(sem).map((g) => `${etiquetaGrupo(g, s.feriados)}: ${g.v ? hora12(g.v[0]) + ' – ' + hora12(g.v[1]) : 'cerrado'}`).join(' · ')
    : 'por confirmar';
  const [localidad, ...resto] = s.zona.split(', ');
  const foto = fs.readFileSync(path.join(RAIZ, 'images/icons/icon-192.png')).toString('base64');
  const lineas = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:;${e(nombre)};;;`,
    `FN:${e(nombre)}`,
    `ORG:${e(MARCA)}`,
    `item1.TEL;type=CELL;type=pref:+${s.whatsapp}`,
    'item1.X-ABLabel:WhatsApp',
    `EMAIL;type=INTERNET:${EMAIL}`,
    `ADR;type=WORK:;${e(s.descripcion)};${e(s.lugar)};${e(localidad)};${e(resto.join(', ') || 'Panamá')};;${e('Panamá')}`,
    `URL:${DOMINIO}/sucursal/${s.slug}`,
    `NOTE:${e(('Atención por WhatsApp. Horario: ' + horario + '.').replace(/\.\.$/, '.'))}`,
    `PHOTO;ENCODING=b;TYPE=PNG:${foto}`,
    'END:VCARD',
  ];
  // Plegado a 75 caracteres (vCard 3.0) y fin de línea CRLF
  return lineas.map((l) => {
    const partes = [];
    while (l.length > 75) { partes.push(l.slice(0, 75)); l = ' ' + l.slice(75); }
    partes.push(l);
    return partes.join('\r\n');
  }).join('\r\n') + '\r\n';
}

/* ---------- Sitemap ---------- */
function actualizarSitemap(sucursales) {
  const archivo = path.join(RAIZ, 'sitemap.xml');
  let xml = fs.readFileSync(archivo, 'utf8');
  const hoy = new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10);
  const bloque = '  <!-- perfiles de sucursales: los escribe herramientas/generar-sucursales.js -->\n' +
    sucursales.map((s) => `  <url>
    <loc>${DOMINIO}/sucursal/${s.slug}</loc>
    <lastmod>${hoy}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`).join('\n') + '\n  <!-- /perfiles de sucursales -->\n';
  const re = /  <!-- perfiles de sucursales[\s\S]*?<!-- \/perfiles de sucursales -->\n/;
  xml = re.test(xml) ? xml.replace(re, bloque) : xml.replace('</urlset>', bloque + '</urlset>');
  fs.writeFileSync(archivo, xml);
}

/* ---------- Directorio de sucursales.html ---------- */
// Orden en que se listan las sucursales (directorio y su mapa, /ig y "Otras sucursales" de
// los perfiles): la nueva (con fotos) primero y, justo después, Albrook Pasillo del Dinosaurio
// (pedido de los socios, 2026-12-07: más visibilidad que Pasillo Central); luego Panamá Oeste
// y Chiriquí. Una sucursal que no esté en la lista va al final.
const ORDEN_DIRECTORIO = ['costa-del-este', 'albrook-dinosaurio', 'el-dorado', 'altaplaza', 'albrook-central', 'los-pueblos', 'los-andes', 'westland', 'david'];
const enOrden = (sucursales) => {
  const pos = (s) => { const i = ORDEN_DIRECTORIO.indexOf(s.slug); return i < 0 ? 99 : i; };
  return [...sucursales].sort((a, b) => pos(a) - pos(b));
};
const REGIONES = [
  { id: 'panama', nombre: 'Ciudad de Panamá' },
  { id: 'oeste', nombre: 'Panamá Oeste' },
  { id: 'chiriqui', nombre: 'Chiriquí' },
];
const region = (s) => (/Chiriquí/.test(s.zona) ? 'chiriqui' : /Panamá Oeste/.test(s.zona) ? 'oeste' : 'panama');

function directorio(sucursales) {
  const usadosDir = new Set();
  const ic = (nombre) => {
    if (!UI[nombre] && !MARCAS[nombre]) throw new Error('Ícono desconocido: ' + nombre);
    usadosDir.add(nombre);
    return `<svg class="sx-ico" aria-hidden="true"><use href="#sx-i-${nombre}"/></svg>`;
  };
  const lista = enOrden(sucursales);
  for (const s of lista) {
    if (!Array.isArray(s.coords) || s.coords.length !== 2 || !s.coords.every(Number.isFinite)) throw new Error(`${s.slug}: falta coords [lat, lng]`);
  }

  const tarjetas = lista.map((s, i) => {
    const [base, sub] = s.nombre.split(' — ');
    const titulo = base.includes(', ') ? base.split(', ')[0] : base;
    const nombreCorto = sub ? `${base} (${sub})` : base;
    const sem = semana(s);
    const foto = Array.isArray(s.fotos) && s.fotos[0];
    const num = String(i + 1).padStart(2, '0');
    const wa = `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(`Hola, les escribo a la sucursal de ${nombreCorto}. Quisiera hacer una consulta.`)}`;
    // Toda la tarjeta lleva al perfil (el enlace del nombre se estira sobre ella);
    // el botón de WhatsApp queda encima y abre el chat directo.
    return `
      <li class="sx-item${foto ? ' sx-item--foto' : ''}" data-slug="${s.slug}" data-region="${region(s)}" data-num="${num}"
          data-lat="${s.coords[0]}" data-lng="${s.coords[1]}" data-semana="${sem ? esc(JSON.stringify(sem)) : ''}"${fechasEsp(s) ? ` data-fechas="${esc(JSON.stringify(fechasEsp(s)))}"` : ''}
          data-nombre="${esc(sub ? `${base} — ${sub}` : base)}" data-donde="${esc(s.descripcion)}">
        <article class="sx-card">${foto ? `
          <div class="sx-card__foto"><img src="${foto.src}" alt="" width="960" height="720" loading="lazy" decoding="async"></div>` : ''}
          <div class="sx-card__body">
            <div class="sx-card__head">
              <span class="sx-card__pin" aria-hidden="true"><span>${num}</span></span>
              <div class="sx-card__ttl">${s.badge ? `
                <span class="sx-card__badges"><span class="sx-card__badge">${esc(s.badge)}</span></span>` : ''}
                <span class="sx-card__zona">${esc(s.zona)}</span>
                <h3 class="sx-card__name"><a class="sx-card__link" href="sucursal/${s.slug}">${esc(titulo)}${sub ? `<span class="sx-card__sub">${esc(sub)}</span>` : ''}</a></h3>
              </div>
              <span class="sx-card__dist" data-sx-dist hidden></span>
            </div>
            <p class="sx-card__where">${ic('map-pin')}<span>${esc(s.descripcion)}</span></p>${infoDoctor(s) ? `
            <p class="sx-card__doc"><img src="${infoDoctor(s).foto}-cara.webp" alt="" width="40" height="40" loading="lazy" decoding="async"><span><small>${esc(infoDoctor(s).titulo)}</small>${esc(infoDoctor(s).nombre)}</span></p>` : ''}
            <span class="sx-card__estado is-cargando" data-sx-estado>&nbsp;</span>
            <div class="sx-card__acc">
              <a class="sx-card__wa" href="${wa}" target="_blank" rel="noopener noreferrer" aria-label="Escribir por WhatsApp a ${esc(nombreCorto)}">${ic('whatsapp')}WhatsApp</a>
              <span class="sx-card__ver" aria-hidden="true">Ver sucursal ${ic('arrow-right')}</span>
            </div>
          </div>
        </article>
      </li>`;
  }).join('');

  const chips = [{ id: '', nombre: 'Todas', n: lista.length }]
    .concat(REGIONES.map((r) => ({ ...r, n: lista.filter((s) => region(s) === r.id).length })).filter((r) => r.n))
    .map((r, i) => `<button type="button" class="sx-chip" aria-pressed="${i === 0}" data-sx-region="${r.id}" data-sx-zona="${r.nombre}">${r.nombre} <span>${r.n}</span></button>`)
    .join('\n            ');

  const cuerpo = `
      <div class="section-header">
        <p class="sx-eyebrow">Directorio</p>
        <h2 id="lista-titulo" class="section-title">Elige tu sucursal</h2>
        <p>Toca una sucursal para ver cómo llegar, su horario y sus servicios, o escríbele directo por WhatsApp.</p>
      </div>

      <div class="sx-tools" data-sx-tools hidden>
        <div class="sx-tools__acc">
          <button type="button" class="sx-cerca" aria-pressed="false" data-sx-cerca hidden>${ic('locate-fixed')}<span data-sx-cerca-txt>Más cercana a mí</span></button>
          <button type="button" class="sx-chip sx-chip--abiertas" aria-pressed="false" data-sx-abiertas hidden><span class="sx-dot" aria-hidden="true"></span>Abiertas ahora</button>
        </div>
        <div class="sx-zonas">
          <span class="sx-tools__label" id="sx-zona-lbl">Filtrar por zona</span>
          <div class="sx-chips" role="group" aria-labelledby="sx-zona-lbl">
            ${chips}
          </div>
        </div>
      </div>
      <p class="sx-aviso" data-sx-aviso role="status" aria-live="polite"></p>
      <p class="sx-cuenta" data-sx-cuenta aria-live="polite" hidden></p>

      <div class="sx-layout" data-vista="lista">
        <ol class="sx-list" data-sx-lista>${tarjetas}
        </ol>
        <div class="sx-mapcol" data-sx-mapcol hidden>
          <div class="sx-map" id="sx-mapa" role="region" aria-label="Mapa de las sucursales de ${MARCA}"><p class="sx-map__msg">Cargando mapa…</p></div>
          <button type="button" class="sx-map__salto" data-sx-salto hidden></button>
        </div>
      </div>
      <p class="sx-vacio" data-sx-vacio hidden>No hay sucursales abiertas ahora con ese filtro.
        <a href="https://wa.me/${WA_CENTRAL}?text=${encodeURIComponent('Hola, ¿qué sucursal está abierta ahora?')}" target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp</a> y te respondemos.</p>

      <button type="button" class="sx-flot" data-sx-flot hidden>${ic('map')}${ic('list')}<span data-sx-flot-txt>Ver mapa</span></button>`;

  const simbolos = [...usadosDir].sort().map((n) => MARCAS[n]
    ? `<symbol id="sx-i-${n}" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="${MARCAS[n]}"/></symbol>`
    : `<symbol id="sx-i-${n}" viewBox="0 0 24 24">${UI[n]}</symbol>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n        ${simbolos.join('\n        ')}\n      </svg>${cuerpo}`;
}

function actualizarDirectorio(sucursales) {
  const archivo = path.join(RAIZ, 'sucursales.html');
  const html = fs.readFileSync(archivo, 'utf8');
  const re = /(<!-- directorio de sucursales[^\n]*-->)[\s\S]*?(<!-- \/directorio de sucursales -->)/;
  if (!re.test(html)) throw new Error('sucursales.html: faltan las marcas <!-- directorio de sucursales … --> … <!-- /directorio de sucursales -->');
  fs.writeFileSync(archivo, html.replace(re, (_, a, b) => `${a}\n      ${directorio(sucursales).trim()}\n      ${b}`));
}

// Ficha de la sucursal en Google Maps: el link de "Compartir" de Google, sin parámetros
// (quitar el "?g_st=…" que agrega WhatsApp). Los "maps.google.com/?q=…" son solo búsquedas.
const FICHA = /^https:\/\/(maps\.app\.goo\.gl|g\.co\/kgs|share\.google)\/[A-Za-z0-9_-]+$/;
const BUSQUEDA = /^https:\/\/maps\.google\.com\/\?q=[^\s"'<>]+$/;

// ID de lugar de Google: el campo placeId o, si no, el que trae el link de reseña
// (los links "…/local/writereview?placeid=ChIJ…" lo llevan adentro; los g.page/r/… no).
function idLugar(s) {
  if (s.resena && !/^https:\/\/([a-z0-9-]+\.)*(google\.com|g\.page|goo\.gl)\//i.test(s.resena)) {
    throw new Error(`${s.slug}: el link de reseña tiene que ser de Google (https://g.page/… o https://search.google.com/…)`);
  }
  const id = s.placeId || ((s.resena || '').match(/[?&]placeid=([A-Za-z0-9_-]+)/i) || [])[1] || '';
  if (id && !/^[A-Za-z0-9_-]{10,}$/.test(id)) throw new Error(`${s.slug}: placeId no válido`);
  return id;
}

// Respaldo del QR: s/<slug>.html. En Vercel nunca se usa (manda la redirección de
// vercel.json); sirve si el dominio estuviera en un hosting sin esa redirección
// (p. ej. GitHub Pages), para que un QR impreso nunca dé "página no encontrada".
function respaldoQR(s) {
  const destino = `../sucursal/${s.slug}?utm_source=qr&utm_medium=impreso&utm_campaign=sucursal`;
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(s.nombre.replace(' — ', ', '))} | ${MARCA}</title>
  <meta name="robots" content="noindex">
  <link rel="canonical" href="${DOMINIO}/sucursal/${s.slug}">
  <meta http-equiv="refresh" content="0; url=${esc(destino)}">
  <script>location.replace(${JSON.stringify(destino)});</script>
  <style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0d0c0b;font-family:system-ui,sans-serif}a{color:#F5C800}</style>
</head>
<body>
  <a href="${esc(destino)}">Abrir ${MARCA} — ${esc(s.nombre.replace(' — ', ', '))}</a>
</body>
</html>
`;
}

// Dirección de la página de links (va escrita en la bio de Instagram: que sea corta)
const RUTA_LINKS = 'ig';

/* ---------- Página de links (ig.html, estilo "link en la bio") ----------
   Para poner en la bio de Instagram: visualpointopticas.com/ig (corto a propósito:
   va escrito en el perfil; no lleva QR). /links redirige aquí desde vercel.json.
   Las sucursales, sus WhatsApp y los links de reseña salen de js/sucursales.js;
   los demás links están aquí abajo (TILES). Íconos propios: VP en herramientas/iconos.js.
   Estilos: css/links.css · lógica: js/links.js */
function paginaLinks(sucursales) {
  const usadosLk = new Set();
  const ic = (nombre) => {
    if (!UI[nombre] && !MARCAS[nombre]) throw new Error('Ícono desconocido: ' + nombre);
    usadosLk.add(nombre);
    return `<svg class="lk-ico" aria-hidden="true"><use href="#lk-i-${nombre}"/></svg>`;
  };
  // Ícono propio, en línea para poder animarlo
  const vp = (nombre, extra) => {
    if (!VP[nombre]) throw new Error('Ícono propio desconocido: ' + nombre);
    return `<svg class="lk-vp${extra ? ' ' + extra : ''}" viewBox="0 0 48 48" aria-hidden="true">${VP[nombre]}</svg>`;
  };
  const waCentral = (texto) => `https://wa.me/${WA_CENTRAL}?text=${encodeURIComponent(texto)}`;
  const waMain = waCentral('Hola, me interesa información sobre sus servicios');
  const numeroCentral = `+507 ${WA_CENTRAL.slice(3, 7)}-${WA_CENTRAL.slice(7)}`;
  const url = `${DOMINIO}/${RUTA_LINKS}`;
  const lista = enOrden(sucursales);

  // Mosaico de links: [ícono propio, título, detalle, href, externo]
  const TILES = [
    ['agenda', 'Agenda tu examen visual', 'Reserva por WhatsApp',
      waCentral('Hola, quisiera agendar un examen visual. ¿Qué disponibilidad tienen?'), true],
    ['sucursal', 'Encuentra tu sucursal', `${sucursales.length} en Panamá · horarios`, 'sucursales', false],
    ['cristal', 'Tecnología en cristales', 'Transitions, Blue Cut y más', 'servicios', false],
    ['empresa', 'Programa Empresarial', 'Sin costo para la empresa', 'corporativo', false],
  ];
  const tiles = TILES.map(([i, t, d, href, ext], n) => `
        <li style="--i:${n}"><a class="lk-tile lk-tile--${i}" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}>
          <span class="lk-tile__ico">${vp(i)}</span>
          <span class="lk-tile__go">${ic(ext ? 'arrow-up-right' : 'arrow-right')}</span>
          <span class="lk-tile__txt"><strong>${t}</strong><small>${esc(d)}</small></span>
        </a></li>`).join('');

  // Nombre corto para los botones de reseña; las dos de Albrook llevan su pasillo debajo para no confundirlas
  const corto = (s) => {
    const [base, sub] = s.nombre.split(' — ');
    return [base.split(', ')[0].replace(/^Súpercentro /, '').replace(/ Mall$/, ''), sub || ''];
  };

  // Sucursales agrupadas por zona (mismo número que el directorio y su mapa)
  const grupos = REGIONES.map((r) => {
    const deZona = lista.filter((s) => region(s) === r.id);
    if (!deZona.length) return '';
    const filas = deZona.map((s) => {
      const i = lista.indexOf(s);
      const [base, sub] = s.nombre.split(' — ');
      const titulo = base.includes(', ') ? base.split(', ')[0] : base;
      const nombreCorto = sub ? `${base} (${sub})` : base;
      const sem = semana(s);
      const wa = `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(`Hola, les escribo a la sucursal de ${nombreCorto}. Quisiera hacer una consulta.`)}`;
      return `
            <li data-lk-semana="${sem ? esc(JSON.stringify(sem)) : ''}"${fechasEsp(s) ? ` data-lk-fechas="${esc(JSON.stringify(fechasEsp(s)))}"` : ''}>
              <a class="lk-suc__link" href="sucursal/${s.slug}">
                <span class="lk-suc__pin" aria-hidden="true"><span>${String(i + 1).padStart(2, '0')}</span></span>
                <span class="lk-suc__txt">
                  <strong>${esc(titulo)}${sub ? ` <span>${esc(sub)}</span>` : ''}</strong>
                  <small>${esc(s.zona)}</small>
                  <span class="lk-suc__estado" data-lk-estado hidden></span>
                </span>
                ${ic('chevron-right')}
              </a>
              <a class="lk-suc__wa" href="${wa}" target="_blank" rel="noopener" aria-label="WhatsApp de la sucursal de ${esc(nombreCorto)}">${ic('whatsapp')}</a>
            </li>`;
    }).join('');
    return `
        <div class="lk-suc__grupo">
          <p class="lk-suc__zona">${esc(r.nombre)}<span>${deZona.length}</span></p>
          <ul>${filas}
          </ul>
        </div>`;
  }).join('');

  // Reseña: el link de Google de la sucursal o, si aún no lo tiene, la tarjeta de reseña de su perfil
  const resenas = lista.map((s) => {
    const placeId = idLugar(s);
    const href = s.resena || (placeId ? `https://search.google.com/local/writereview?placeid=${placeId}` : `sucursal/${s.slug}#resena`);
    const ext = /^https:/.test(href);
    const [nom, sub] = corto(s);
    return `
          <li><a href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${ic('star')}<span>${esc(nom)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></a></li>`;
  }).join('');

  const arco = (cls) => `<svg class="${cls}" viewBox="0 0 44 12" aria-hidden="true"><path d="M2 10.5C12.5 1.5 31.5 1.5 42 10.5"/></svg>`;
  const desc = `WhatsApp, nuestras ${sucursales.length} sucursales, la promoción vigente, reseñas en Google y redes de ${MARCA}, todo en un solo lugar.`;

  const cuerpo = `
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>${MARCA} | Todos nuestros links</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="robots" content="noindex, follow">
  <meta name="author" content="${MARCA}">
  <link rel="canonical" href="${url}">
  <meta name="theme-color" content="#0d0c0b">
  <meta name="format-detection" content="telephone=no">

  <link rel="icon" type="image/svg+xml" href="images/icons/favicon.svg">
  <link rel="alternate icon" href="images/icons/favicon.ico">
  <link rel="apple-touch-icon" href="images/icons/apple-touch-icon.png">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${MARCA}">
  <meta property="og:title" content="${MARCA} | Todos nuestros links">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="${DOMINIO}/${OG_GENERICA}">
  <meta property="og:url" content="${url}">
  <meta property="og:locale" content="es_PA">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${MARCA} | Todos nuestros links">
  <meta name="twitter:description" content="${esc(desc)}">
  <meta name="twitter:image" content="${DOMINIO}/${OG_GENERICA}">

  <link rel="preload" as="image" href="${PORTADA}" fetchpriority="high">
  <link rel="preload" as="font" type="font/woff2" href="fonts/montserrat-latin-variable.woff2" crossorigin>
  <link rel="preload" as="font" type="font/woff2" href="fonts/opensans-latin-variable.woff2" crossorigin>
  <link rel="stylesheet" href="css/links.css">
  <script>document.documentElement.classList.add('lk-js')</script>
</head>
<body class="lk">
<!-- Generado por herramientas/generar-sucursales.js (paginaLinks). No editar a mano. -->
  %%SPRITE%%
  <div class="lk-bg" aria-hidden="true"></div>

  <header class="lk-head">
    <div class="lk-cover">
      <img class="lk-cover__img" src="${PORTADA}" alt="" width="1200" height="670" fetchpriority="high" decoding="async">
      <button class="lk-share" type="button" data-lk-compartir aria-label="Compartir esta página">${ic('share-2')}</button>
    </div>
    <div class="lk-perfil">
      <svg class="lk-arco" viewBox="0 0 320 70" aria-hidden="true"><path d="M8 64C70 18 250 18 312 64" fill="none" stroke="url(#lk-arco-g)" stroke-width="3" stroke-linecap="round"/><defs><linearGradient id="lk-arco-g" x1="0" x2="1"><stop offset="0" stop-color="#F5C800" stop-opacity="0"/><stop offset=".5" stop-color="#FFD700"/><stop offset="1" stop-color="#F5C800" stop-opacity="0"/></linearGradient></defs></svg>
      <div class="lk-avatar" aria-hidden="true"><div class="lk-avatar__inner"><img src="images/logo/logo-lb-trp.svg" alt="" width="90" height="42"></div></div>
      <h1 class="lk-h1"><span class="lk-h1__pre">Ópticas</span> <span class="lk-h1__main">Visual Point Panamá</span></h1>
      <p class="lk-bio">Exámenes visuales, aros para todos los estilos y cristales con tecnología.</p>
      <p class="lk-live is-loading" data-lk-live>&nbsp;</p>
      <ul class="lk-social" aria-label="Redes y contacto">
        <li><a href="${INSTAGRAM}" target="_blank" rel="noopener" aria-label="Instagram: @visualpointpanama">${ic('instagram')}</a></li>
        <li><a href="${FACEBOOK}" target="_blank" rel="noopener" aria-label="Facebook: VisualPointGroup">${ic('facebook')}</a></li>
        <li><a href="${waMain}" target="_blank" rel="noopener" aria-label="WhatsApp: ${numeroCentral}">${ic('whatsapp')}</a></li>
        <li><a href="mailto:${EMAIL}" aria-label="Correo: ${EMAIL}">${vp('correo')}</a></li>
      </ul>
    </div>
  </header>

  <main class="lk-wrap">

    <section class="lk-promo" aria-labelledby="lk-t-promo">
      <svg class="lk-promo__glasses" viewBox="0 0 100 60" aria-hidden="true"><g fill="none" stroke="#111" stroke-width="4" stroke-linecap="round"><circle cx="28" cy="34" r="18"/><circle cx="72" cy="34" r="18"/><path d="M46 31q4-6 8 0M10 30 3 24M90 30l7-6"/></g></svg>
      <span class="lk-promo__kicker">${vp('destello')} Promoción vigente</span>
      <p class="lk-promo__text" id="lk-t-promo">${PROMO}</p>
      <a class="lk-promo__btn" href="${waCentral('Hola, quiero información sobre la promoción de aros gratis')}" target="_blank" rel="noopener">${ic('whatsapp')} Quiero mis aros gratis</a>
    </section>

    <nav class="lk-nav" aria-label="Links principales">
      <a class="lk-wa" href="${waMain}" target="_blank" rel="noopener" data-lk-wa-principal>
        <span class="lk-wa__ico">${ic('whatsapp')}</span>
        <span class="lk-wa__txt"><strong>Escríbenos por WhatsApp</strong><small>Atención general · <span>${numeroCentral}</span></small></span>
        <span class="lk-wa__go">${ic('arrow-up-right')}</span>
      </a>
      <ul class="lk-bento">${tiles}
      </ul>
      <a class="lk-fila" href="./">
        <span class="lk-fila__ico">${vp('web')}</span>
        <span class="lk-fila__txt"><strong>Visita nuestra web</strong><small>visualpointopticas.com</small></span>
        <span class="lk-fila__go">${ic('arrow-right')}</span>
      </a>
    </nav>

    <section class="lk-sec" aria-labelledby="lk-t-suc">
      <div class="lk-sec__head">
        <h2 class="lk-titulo" id="lk-t-suc">${arco('lk-titulo__arco')}Nuestras sucursales</h2>
        <a class="lk-sec__more" href="sucursales">Ver mapa ${ic('arrow-right')}</a>
      </div>
      <div class="lk-suc">${grupos}
      </div>
    </section>

    <section class="lk-sec lk-resena" aria-labelledby="lk-t-resena">
      <span class="lk-resena__deco" aria-hidden="true">${ic('star')}</span>
      <span class="lk-resena__kicker">${ic('google')} Tu opinión cuenta</span>
      <h2 id="lk-t-resena">¿Cómo te atendimos?</h2>
      <p class="lk-resena__lead">Elige tu sucursal y déjanos tu reseña en Google: nos ayuda a seguir mejorando.</p>
      <span class="lk-resena__stars" aria-hidden="true">${ic('star').repeat(5)}</span>
      <ul class="lk-rev" aria-label="Reseña en Google por sucursal">${resenas}
      </ul>
    </section>

    <footer class="lk-end">
      <a href="./" aria-label="${MARCA} — página principal"><img src="images/logo/logo-lb-trp.svg" alt="" width="110" height="52" loading="lazy"></a>
      <p>© ${new Date().getFullYear()} ${MARCA}</p>
    </footer>

  </main>

  <a class="lk-float" href="${waMain}" target="_blank" rel="noopener" aria-label="Escribir por WhatsApp">${ic('whatsapp')}</a>
  <div class="lk-toast" role="status" aria-live="polite"></div>

  <script src="js/links.js" defer></script>
  <script src="js/navidad.js" defer></script>
  <script type="speculationrules">{"prerender":[{"where":{"and":[{"href_matches":"/sucursal/*"},{"not":{"href_matches":"/sucursal/*.vcf"}}]},"eagerness":"moderate"}]}</script>
</body>
</html>
`;
  const simbolos = [...usadosLk].sort().map((n) => MARCAS[n]
    ? `<symbol id="lk-i-${n}" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="${MARCAS[n]}"/></symbol>`
    : `<symbol id="lk-i-${n}" viewBox="0 0 24 24">${UI[n]}</symbol>`);
  return '<!DOCTYPE html>' + cuerpo.replace('%%SPRITE%%', `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n    ${simbolos.join('\n    ')}\n  </svg>`);
}

/* ---------- Main ---------- */
const sucursales = cargarSucursales();
const slugs = new Set();
for (const s of sucursales) {
  if (!s.slug || !/^[a-z0-9-]+$/.test(s.slug)) throw new Error(`Sucursal ${s.id}: slug no válido`);
  if (slugs.has(s.slug)) throw new Error(`Slug repetido: ${s.slug}`);
  slugs.add(s.slug);
  if (s.maps && !FICHA.test(s.maps) && !BUSQUEDA.test(s.maps)) {
    throw new Error(`${s.slug}: el link de maps tiene que ser el de "Compartir" de Google (https://maps.app.goo.gl/…, https://g.co/kgs/… o https://share.google/…), sin "?g_st=…"`);
  }
}
// Que un link de Google no quede en dos sucursales (p. ej. las dos de Albrook)
for (const campo of ['resena', 'maps']) {
  const vistos = new Map();
  for (const s of sucursales) {
    const v = s[campo];
    if (!v || (campo === 'maps' && !FICHA.test(v))) continue;
    if (vistos.has(v)) throw new Error(`El mismo link de ${campo} está en ${vistos.get(v)} y en ${s.slug}`);
    vistos.set(v, s.slug);
  }
}
const dir = path.join(RAIZ, 'sucursal');
fs.mkdirSync(dir, { recursive: true });
fs.mkdirSync(path.join(RAIZ, 's'), { recursive: true });
for (const s of sucursales) {
  fs.writeFileSync(path.join(dir, `${s.slug}.html`), pagina(s, sucursales));
  fs.writeFileSync(path.join(dir, `${s.slug}.vcf`), vcard(s));
  fs.writeFileSync(path.join(RAIZ, 's', `${s.slug}.html`), respaldoQR(s));
  const id = idLugar(s);
  console.log(`✓ sucursal/${s.slug}  ${s.horas ? '' : '(horario por confirmar) '}${s.resena ? '(link de reseña) ' : ''}${id ? '' : '(sin placeId: no muestra la calificación de Google)'}`);
}
console.log(`✓ s/<slug>.html (${sucursales.length} respaldos del QR)`);
fs.writeFileSync(path.join(RAIZ, `${RUTA_LINKS}.html`), paginaLinks(sucursales));
console.log(`✓ ${RUTA_LINKS}.html (página de links para la bio de Instagram: ${DOMINIO.replace(/^https:\/\//, '')}/${RUTA_LINKS})`);
// Mapa slug → placeId para la función api/resenas.js (solo sucursales con placeId)
const lugares = {};
for (const s of sucursales) if (idLugar(s)) lugares[s.slug] = idLugar(s);
fs.writeFileSync(path.join(RAIZ, 'api/_lugares.json'), JSON.stringify(lugares, null, 2) + '\n');
console.log(`✓ api/_lugares.json (${Object.keys(lugares).length} con placeId)`);
actualizarSitemap(sucursales);
console.log(`✓ sitemap.xml (${sucursales.length} perfiles)`);
actualizarDirectorio(sucursales);
console.log(`✓ sucursales.html (directorio con ${sucursales.length} sucursales)`);
