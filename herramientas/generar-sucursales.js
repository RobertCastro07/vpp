#!/usr/bin/env node
/* ================================================
   Visual Point Panamá — generar-sucursales.js

   Genera la página de perfil de cada sucursal (la que abre
   el QR) a partir de los datos de js/sucursales.js:

     sucursal/<slug>.html   página (sin menú ni pie)
     sucursal/<slug>.vcf    contacto para "Guardar en el teléfono"
     sitemap.xml            bloque de las 9 páginas
     sucursales.html        directorio: tarjetas (cada una lleva a su
                            perfil), filtros y contenedor del mapa
     s/<slug>.html          respaldo de la redirección del QR
     api/_lugares.json      slug → placeId para api/resenas.js

   Uso:   node herramientas/generar-sucursales.js
   Sin dependencias: solo Node.
   Perfil: css/sucursal.css + js/sucursal.js
   Directorio: css/directorio.css + js/directorio.js
================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RAIZ = path.join(__dirname, '..');
const DOMINIO = 'https://visualpointopticas.com';
const WA_CENTRAL = '50760964657';
const EMAIL = 'visualpointpanama@gmail.com';
const INSTAGRAM = 'https://www.instagram.com/visualpointpanama';
const FACEBOOK = 'https://www.facebook.com/VisualPointGroup';
const PROMO = 'Lleva tus cristales y te regalamos los aros. Así de simple.'; // texto oficial: no cambiar
const PAGOS = ['Visa', 'Mastercard', 'AmEx', 'Diners', 'Discover', 'UnionPay', 'JCB', 'PayPal'];
const PORTADA = 'images/hero/index-hero.webp'; // foto de marca para las sucursales sin fotos propias
const OG_GENERICA = 'images/og/og-image.webp?v=2';

/* ---------- Íconos (Lucide, ISC · Simple Icons, CC0) ---------- */
const { UI, MARCAS } = require('./iconos');

// Cada página lleva un sprite con solo los íconos que usa (<symbol> + <use>)
let usados = new Set();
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
  const portada = fotos.length ? fotos[0].src : PORTADA;
  const ogImg = fotos.length ? fotos[0].src : OG_GENERICA;
  const esCoord = /^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(s.destino);
  const numero = '+' + s.whatsapp;
  const numeroVisible = `+507 ${s.whatsapp.slice(3, 7)}-${s.whatsapp.slice(7)}`;
  if (!/^507\d{8}$/.test(s.whatsapp)) throw new Error(`${s.slug}: WhatsApp no válido`);

  const wa = (texto) => `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(texto)}`;
  const waMain = wa(`Hola, Visual Point ${nombreCorto}. Quisiera hacer una consulta.`);
  const waPromo = wa(`Hola, quiero información sobre la promoción de aros gratis en Visual Point ${nombreCorto}.`);
  const waHorario = wa(`Hola, ¿cuál es el horario de Visual Point ${nombreCorto}?`);
  const waFiestas = wa(`Hola, ¿qué horario tendrán en estas fiestas en Visual Point ${nombreCorto}?`);
  const rapidos = [
    ['Agendar examen visual', `Hola, quisiera agendar un examen visual en Visual Point ${nombreCorto}. ¿Qué disponibilidad tienen?`],
    ['Cotizar mis lentes', `Hola, quisiera cotizar unos lentes en Visual Point ${nombreCorto}.`],
    ['Lentes de contacto', `Hola, quisiera información sobre lentes de contacto en Visual Point ${nombreCorto}.`],
    sem ? ['¿Hasta qué hora atienden hoy?', `Hola, ¿hasta qué hora atienden hoy en Visual Point ${nombreCorto}?`]
        : ['¿Cuál es el horario?', `Hola, ¿cuál es el horario de Visual Point ${nombreCorto}?`],
  ];

  const mapaEmbed = `https://maps.google.com/maps?q=${encodeURIComponent(s.destino)}&z=${esCoord ? 17 : 16}&hl=es&output=embed`;
  const placeId = idLugar(s);
  const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.destino)}` +
    (placeId ? `&destination_place_id=${placeId}` : '');
  const waze = esCoord
    ? `https://waze.com/ul?ll=${s.destino}&navigate=yes`
    : `https://waze.com/ul?q=${encodeURIComponent(s.destino)}&navigate=yes`;
  // Reseña: enlace del Perfil de Negocio → formulario armado con el placeId → ficha o búsqueda en Maps
  const resena = s.resena
    || (placeId ? `https://search.google.com/local/writereview?placeid=${placeId}` : '')
    || (/goo\.gl|google\.[a-z.]+\/maps\/place/.test(s.maps)
      ? s.maps
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Visual Point ' + nombreSeo + ' Panamá')}`);
  const resenaDirecta = !!(s.resena || placeId);
  const fichaGoogle = placeId ? `https://www.google.com/maps/place/?q=place_id:${placeId}` : '';

  // Albrook: enlace a la otra sucursal del mismo mall
  const gemela = sub ? todas.find((o) => o !== s && o.nombre.split(' — ')[0] === base) : null;

  /* ----- SEO ----- */
  const title = `Óptica Visual Point ${nombreSeo} | Horario y ubicación`;
  let desc = `Visual Point ${nombreSeo}, ${s.zona}: ${s.descripcion.replace(/\.$/, '')}. Horario, cómo llegar, WhatsApp directo y reseñas.`;
  if (desc.length > 160) desc = `Visual Point ${nombreSeo}: ${s.descripcion.replace(/\.$/, '')}. Horario, cómo llegar y WhatsApp.`;
  if (desc.length > 160) desc = `Óptica Visual Point ${nombreSeo} (${s.zona}). Horario, cómo llegar, WhatsApp directo y reseñas en Google.`;

  const [localidad, ...resto] = s.zona.split(', ');
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Optician',
        '@id': `${url}#sucursal`,
        name: `Visual Point — ${nombreSeo}`,
        url,
        image: `${DOMINIO}/${portada}`,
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
        hasMap: fichaGoogle || (/goo\.gl|maps/.test(s.maps) ? s.maps : gmaps),
        ...(sem ? {
          openingHoursSpecification: grupos(sem).filter((g) => g.v).map((g) => ({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: g.dias.map((d) => DAYS[d]),
            opens: g.v[0],
            closes: g.v[1],
          })),
        } : {}),
        paymentAccepted: PAGOS.join(', '),
        parentOrganization: {
          '@type': 'Organization',
          '@id': `${DOMINIO}/#organization`,
          name: 'Ópticas Visual Point Panamá',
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
    titulo: `Visual Point ${nombreSeo}`,
    url,
    pendiente: !sem,
    semana: sem,
    resenas: placeId ? `/api/resenas?s=${s.slug}` : null, // calificación real de Google (api/resenas.js)
    escribir: resena,
  };

  /* ----- Bloques ----- */
  const chips = ['<span class="sp-chip">Óptica</span>'];
  if (s.badge) chips.push(`<span class="sp-chip sp-chip--gold">${esc(s.badge)}</span>`);

  const statusHead = sem
    ? '<p class="sp-status is-loading" data-sp-estado="sp-status">&nbsp;</p>'
    : `<p class="sp-status is-pending" data-sp-estado="sp-status"><span class="sp-dot" aria-hidden="true"></span><span><strong>Horario por confirmar</strong> · pregúntanos</span></p>`;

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
    horario = `
        <p class="sp-hours-now is-loading" data-sp-estado="sp-hours-now">&nbsp;</p>
        <ul class="sp-hours">${filas}
        </ul>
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

  const otras = todas.filter((o) => o !== s).map((o) => {
    const [ob, os] = o.nombre.split(' — ');
    const ot = ob.includes(', ') ? ob.split(', ')[0] : ob;
    return `
            <li><a href="${o.slug}">${ico('map-pin')}<span><strong>${esc(ot)}</strong><small>${esc(os || o.zona)}</small></span></a></li>`;
  }).join('');

  const gemelaHtml = gemela ? `
        <a class="sp-twin" href="${gemela.slug}">
          ${ico('info')}
          <span>Hay 2 Visual Point en Albrook Mall. ¿Buscas la del <strong>${esc(gemela.nombre.split(' — ')[1])}</strong>?</span>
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
  <meta name="author" content="Ópticas Visual Point Panamá">
  <link rel="canonical" href="${url}">
  <meta name="theme-color" content="#0d0c0b">
  <meta name="format-detection" content="telephone=no">

  <link rel="icon" type="image/svg+xml" href="../images/icons/favicon.svg">
  <link rel="alternate icon" href="../images/icons/favicon.ico">
  <link rel="apple-touch-icon" href="../images/icons/apple-touch-icon.png">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Ópticas Visual Point Panamá">
  <meta property="og:title" content="Visual Point ${esc(nombreSeo)}">
  <meta property="og:description" content="${esc(s.descripcion)} Horario, cómo llegar y WhatsApp directo.">
  <meta property="og:image" content="${DOMINIO}/${ogImg}">
  <meta property="og:url" content="${url}">
  <meta property="og:locale" content="es_PA">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="Visual Point ${esc(nombreSeo)}">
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

  <div class="sp-layout">

    <header class="sp-head">
      <div class="sp-cover">
        <img class="sp-cover__img" src="../${portada}" alt="" width="1600" height="900" fetchpriority="high" decoding="async">
        <span class="sp-cover__word" aria-hidden="true" style="--len:${palabra.length}">${esc(palabra)}</span>
        <div class="sp-top">
          <a class="sp-top__logo sp-glass" href="../" aria-label="Visual Point Panamá — ir a la página principal">
            <img src="../images/logo/logo-lb-trp.svg" alt="" width="84" height="39">
          </a>
          <button class="sp-top__share sp-glass" type="button" data-sp-compartir aria-label="Compartir esta sucursal">${ico('share-2')}</button>
        </div>
      </div>

      <div class="sp-profile">
        <div class="sp-avatar" aria-hidden="true"><div class="sp-avatar__inner"><img src="../images/logo/logo-lb-trp.svg" alt="" width="86" height="40"></div></div>
        <div class="sp-chips">${chips.join('')}</div>
        <h1 class="sp-h1">
          <span class="sp-h1__brand">Visual Point</span>
          <span class="sp-h1__name">${esc(titulo)}</span>${sub ? `
          <span class="sp-h1__sub">${esc(sub)}</span>` : ''}
        </h1>
        <p class="sp-zona">${ico('map-pin')}${esc(s.zona)}</p>${placeId ? `
        <a class="sp-rating is-loading" href="#opiniones" data-sp-rating aria-label="Calificación en Google">&nbsp;</a>` : ''}
        ${statusHead}

        <ul class="sp-actions" aria-label="Acciones rápidas">
          <li><a class="sp-act sp-act--wa" href="${waMain}" target="_blank" rel="noopener"><span class="sp-act__ico">${ico('whatsapp')}</span>WhatsApp</a></li>
          <li><a class="sp-act sp-act--gold" href="#llegar"><span class="sp-act__ico">${ico('navigation')}</span>Cómo llegar</a></li>
          <li><a class="sp-act sp-act--star" href="#resena"><span class="sp-act__ico">${ico('star')}</span>Reseña</a></li>
          <li><a class="sp-act sp-act--save" href="${s.slug}.vcf" aria-label="Guardar contacto en el teléfono"><span class="sp-act__ico">${ico('user-plus')}</span>Guardar</a></li>
        </ul>
      </div>

      <div class="sp-promo">
        <svg class="sp-promo__glasses" viewBox="0 0 100 60" aria-hidden="true"><g fill="none" stroke="#111" stroke-width="5" stroke-linecap="round"><circle cx="28" cy="34" r="18"/><circle cx="72" cy="34" r="18"/><path d="M46 31q4-6 8 0M10 30 3 24M90 30l7-6"/></g></svg>
        <span class="sp-promo__kicker">${ico('gift')} Promoción vigente</span>
        <p class="sp-promo__text">${PROMO}</p>
        <a class="sp-promo__btn" href="${waPromo}" target="_blank" rel="noopener">${ico('whatsapp')} Quiero mis aros gratis</a>
      </div>${aviso}
    </header>

    <main class="sp-main" id="contenido">

      <section class="sp-sec" id="llegar" aria-labelledby="t-llegar">
        <div class="sp-sec__head"><span class="sp-sec__icon">${ico('route')}</span><h2 id="t-llegar">Cómo llegar</h2></div>
        <div class="sp-map">
          <div class="sp-map__ph" aria-hidden="true">${ico('map-pin')}Cargando mapa…</div>
          <iframe src="${mapaEmbed}" title="Mapa de Visual Point ${esc(nombreSeo)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
        </div>${pasos}
        <div class="sp-btns">
          <a class="sp-btn sp-btn--light" href="${gmaps}" target="_blank" rel="noopener">${ico('map-pin')} Google Maps</a>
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
            <span class="sp-wa-num__label">${s.whatsappCentral ? 'WhatsApp de atención Visual Point' : 'WhatsApp de la sucursal'}</span>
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
        <div class="sp-sec__head"><span class="sp-sec__icon">${ico('star')}</span><h2 id="t-resena">¿Cómo te atendimos?</h2></div>
        <p class="sp-sec__lead">Tu reseña en Google ayuda a más personas a encontrarnos y a nosotros a seguir mejorando.</p>
        <div class="sp-stars" role="group" aria-label="Calificar en Google">${[1, 2, 3, 4, 5].map((n) => `
          <a href="${resena}" target="_blank" rel="noopener" aria-label="${n} ${n === 1 ? 'estrella' : 'estrellas'}: escribir reseña en Google">${ico('star')}</a>`).join('')}
        </div>
        <a class="sp-btn sp-btn--light" href="${resena}" target="_blank" rel="noopener">${ico('google')} Escribir reseña en Google</a>
        <p class="sp-review__foot">${resenaDirecta ? 'Se abre Google para que elijas tus estrellas y escribas tu opinión.' : 'Se abre Google Maps: busca Visual Point ' + esc(nombreSeo) + ' y toca «Escribir una reseña».'}</p>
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
        <nav class="sp-others" aria-label="Otras sucursales de Visual Point">
          <ul>${otras}
          </ul>
        </nav>
        <a class="sp-link" href="../sucursales">Ver las ${todas.length} en el mapa ${ico('arrow-right')}</a>
      </section>

    </main>

    <footer class="sp-end">
      <a href="../" aria-label="Visual Point Panamá — página principal"><img src="../images/logo/logo-lb-trp.svg" alt="" width="120" height="56" loading="lazy"></a>
      <p>Ópticas Visual Point Panamá · <a href="../">visualpointopticas.com</a></p>
    </footer>

  </div>

  <nav class="sp-bar" aria-label="Contacto rápido" aria-hidden="true">
    <a class="sp-btn sp-btn--wa" href="${waMain}" target="_blank" rel="noopener" tabindex="-1">${ico('whatsapp')} WhatsApp</a>
    <a class="sp-btn sp-btn--gold" href="#llegar" tabindex="-1">${ico('navigation')} Cómo llegar</a>
  </nav>
  <div class="sp-toast" role="status" aria-live="polite"></div>

  <script id="sp-datos" type="application/json">${JSON.stringify(datosCliente).replace(/<\//g, '<\\/')}</script>
  <script src="../js/sucursal.js" defer></script>
</body>
</html>
`;
  return '<!DOCTYPE html>' + cuerpo.replace('%%SPRITE%%', sprite());
}

/* ---------- vCard (Guardar contacto) ---------- */
function vcard(s) {
  const [base, sub] = s.nombre.split(' — ');
  const nombre = `Visual Point ${sub ? base + ' ' + sub : base}`;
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
    `ORG:${e('Ópticas Visual Point Panamá')}`,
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
// Orden en el directorio: la nueva (con fotos) primero, las dos de Albrook juntas,
// luego Panamá Oeste y Chiriquí. Una sucursal que no esté en la lista va al final.
const ORDEN_DIRECTORIO = ['costa-del-este', 'el-dorado', 'altaplaza', 'albrook-central', 'albrook-dinosaurio', 'los-pueblos', 'los-andes', 'westland', 'david'];
const REGIONES = [
  { id: 'panama', nombre: 'Ciudad de Panamá' },
  { id: 'oeste', nombre: 'Panamá Oeste' },
  { id: 'chiriqui', nombre: 'Chiriquí' },
];
const region = (s) => (/Chiriquí/.test(s.zona) ? 'chiriqui' : /Panamá Oeste/.test(s.zona) ? 'oeste' : 'panama');
const LENTES = '<g fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="33" cy="52" r="16" stroke-width="7"/><circle cx="67" cy="52" r="16" stroke-width="7"/><path d="M49 48 Q50 42 51 48" stroke-width="6"/><path d="M17 50 L11 46" stroke-width="6"/><path d="M83 50 L89 46" stroke-width="6"/></g>';

function directorio(sucursales) {
  const usadosDir = new Set();
  const ic = (nombre) => {
    if (!UI[nombre] && !MARCAS[nombre]) throw new Error('Ícono desconocido: ' + nombre);
    usadosDir.add(nombre);
    return `<svg class="sx-ico" aria-hidden="true"><use href="#sx-i-${nombre}"/></svg>`;
  };
  const pos = (s) => { const i = ORDEN_DIRECTORIO.indexOf(s.slug); return i < 0 ? 99 : i; };
  const lista = [...sucursales].sort((a, b) => pos(a) - pos(b));
  for (const s of lista) {
    if (!Array.isArray(s.coords) || s.coords.length !== 2 || !s.coords.every(Number.isFinite)) throw new Error(`${s.slug}: falta coords [lat, lng]`);
  }

  const tarjetas = lista.map((s, i) => {
    const [base, sub] = s.nombre.split(' — ');
    const titulo = base.includes(', ') ? base.split(', ')[0] : base;
    const palabra = titulo.replace(/\b(Mall|Súpercentro)\b/g, '').trim().toUpperCase();
    const sem = semana(s);
    const foto = Array.isArray(s.fotos) && s.fotos[0];
    const num = String(i + 1).padStart(2, '0');
    return `
      <li class="sx-item${foto ? ' sx-item--foto' : ''}" data-slug="${s.slug}" data-region="${region(s)}" data-num="${num}"
          data-lat="${s.coords[0]}" data-lng="${s.coords[1]}" data-semana="${sem ? esc(JSON.stringify(sem)) : ''}"
          data-nombre="${esc(sub ? `${base} — ${sub}` : base)}" data-donde="${esc(s.descripcion)}">
        <a class="sx-card" href="sucursal/${s.slug}">${foto ? `
          <span class="sx-card__foto"><img src="${foto.src}" alt="" width="960" height="720" loading="lazy" decoding="async"></span>` : ''}
          <span class="sx-card__body">
            <span class="sx-card__word" aria-hidden="true">${esc(palabra)}</span>
            <span class="sx-card__top">
              <span class="sx-card__mark" aria-hidden="true"><svg viewBox="0 0 100 100"><use href="#sx-i-lentes"/></svg></span>${s.badge ? `
              <span class="sx-card__badge">${esc(s.badge)}</span>` : ''}
              <span class="sx-card__num" aria-hidden="true">${num}</span>
            </span>
            <span class="sx-card__zona">${esc(s.zona)}</span>
            <h3 class="sx-card__name">${esc(titulo)}${sub ? `<span class="sx-card__sub">${esc(sub)}</span>` : ''}</h3>
            <span class="sx-card__where">${ic('map-pin')}<span>${esc(s.descripcion)}</span></span>
            <span class="sx-card__estado is-cargando" data-sx-estado>&nbsp;</span>
            <span class="sx-card__foot">
              <span class="sx-card__dist" data-sx-dist hidden></span>
              <span class="sx-card__cta">Ver sucursal ${ic('arrow-right')}</span>
            </span>
          </span>
        </a>
      </li>`;
  }).join('');

  const chips = [{ id: '', nombre: 'Todas', n: lista.length }]
    .concat(REGIONES.map((r) => ({ ...r, n: lista.filter((s) => region(s) === r.id).length })).filter((r) => r.n))
    .map((r, i) => `<button type="button" class="sx-chip" aria-pressed="${i === 0}" data-sx-region="${r.id}">${r.nombre} <span>${r.n}</span></button>`)
    .join('\n          ');

  const cuerpo = `
      <div class="section-header">
        <p class="sx-eyebrow">Directorio</p>
        <h2 id="lista-titulo" class="section-title">Elige tu sucursal</h2>
        <p>Toca cualquiera para ver su perfil: cómo llegar, horario de hoy, WhatsApp directo y reseñas.</p>
      </div>

      <div class="sx-tools" data-sx-tools hidden>
        <div class="sx-chips" role="group" aria-label="Filtrar por zona">
          ${chips}
        </div>
        <div class="sx-tools__acc">
          <button type="button" class="sx-chip sx-chip--abiertas" aria-pressed="false" data-sx-abiertas hidden><span class="sx-dot" aria-hidden="true"></span>Abiertas ahora</button>
          <button type="button" class="sx-cerca" aria-pressed="false" data-sx-cerca hidden>${ic('locate-fixed')}<span data-sx-cerca-txt>Más cercana a mí</span></button>
        </div>
      </div>
      <p class="sx-aviso" data-sx-aviso role="status" aria-live="polite"></p>

      <div class="sx-layout" data-vista="lista">
        <ol class="sx-list" data-sx-lista>${tarjetas}
        </ol>
        <div class="sx-mapcol" data-sx-mapcol hidden>
          <div class="sx-map" id="sx-mapa" role="region" aria-label="Mapa de las sucursales de Visual Point"><p class="sx-map__msg">Cargando mapa…</p></div>
          <button type="button" class="sx-map__salto" data-sx-salto hidden></button>
        </div>
      </div>
      <p class="sx-vacio" data-sx-vacio hidden>No hay sucursales abiertas ahora con ese filtro.
        <a href="https://wa.me/${WA_CENTRAL}?text=${encodeURIComponent('Hola, ¿qué sucursal de Visual Point está abierta ahora?')}" target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp</a> y te respondemos.</p>

      <button type="button" class="sx-flot" data-sx-flot hidden>${ic('map')}${ic('list')}<span data-sx-flot-txt>Ver mapa</span></button>`;

  const simbolos = [...usadosDir].sort().map((n) => MARCAS[n]
    ? `<symbol id="sx-i-${n}" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="${MARCAS[n]}"/></symbol>`
    : `<symbol id="sx-i-${n}" viewBox="0 0 24 24">${UI[n]}</symbol>`);
  simbolos.push(`<symbol id="sx-i-lentes" viewBox="0 0 100 100">${LENTES}</symbol>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n        ${simbolos.join('\n        ')}\n      </svg>${cuerpo}`;
}

function actualizarDirectorio(sucursales) {
  const archivo = path.join(RAIZ, 'sucursales.html');
  const html = fs.readFileSync(archivo, 'utf8');
  const re = /(<!-- directorio de sucursales[^\n]*-->)[\s\S]*?(<!-- \/directorio de sucursales -->)/;
  if (!re.test(html)) throw new Error('sucursales.html: faltan las marcas <!-- directorio de sucursales … --> … <!-- /directorio de sucursales -->');
  fs.writeFileSync(archivo, html.replace(re, (_, a, b) => `${a}\n      ${directorio(sucursales).trim()}\n      ${b}`));
}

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
  <title>Visual Point ${esc(s.nombre.replace(' — ', ', '))}</title>
  <meta name="robots" content="noindex">
  <link rel="canonical" href="${DOMINIO}/sucursal/${s.slug}">
  <meta http-equiv="refresh" content="0; url=${esc(destino)}">
  <script>location.replace(${JSON.stringify(destino)});</script>
  <style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0d0c0b;font-family:system-ui,sans-serif}a{color:#F5C800}</style>
</head>
<body>
  <a href="${esc(destino)}">Abrir Visual Point ${esc(s.nombre.replace(' — ', ', '))}</a>
</body>
</html>
`;
}

/* ---------- Main ---------- */
const sucursales = cargarSucursales();
const slugs = new Set();
for (const s of sucursales) {
  if (!s.slug || !/^[a-z0-9-]+$/.test(s.slug)) throw new Error(`Sucursal ${s.id}: slug no válido`);
  if (slugs.has(s.slug)) throw new Error(`Slug repetido: ${s.slug}`);
  slugs.add(s.slug);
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
// Mapa slug → placeId para la función api/resenas.js (solo sucursales con placeId)
const lugares = {};
for (const s of sucursales) if (idLugar(s)) lugares[s.slug] = idLugar(s);
fs.writeFileSync(path.join(RAIZ, 'api/_lugares.json'), JSON.stringify(lugares, null, 2) + '\n');
console.log(`✓ api/_lugares.json (${Object.keys(lugares).length} con placeId)`);
actualizarSitemap(sucursales);
console.log(`✓ sitemap.xml (${sucursales.length} perfiles)`);
actualizarDirectorio(sucursales);
console.log(`✓ sucursales.html (directorio con ${sucursales.length} sucursales)`);
