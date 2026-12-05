/* ================================================
   Visual Point Panamá — sucursales.js
   Datos reales de las 9 sucursales
   ⚠️ Albrook tiene DOS locales distintos
   ⚠️ Costa Verde ya no existe: se mudó a Westland Mall (Arraiján) el 29 ago 2026

   Estos mismos datos generan la página de perfil de cada sucursal
   (sucursal/<slug>.html, la que abre el QR). Después de editar algo
   aquí, regenerar con:  node herramientas/generar-sucursales.js

   Campos del perfil:
     slug     → dirección de la página: /sucursal/<slug> (y el QR: /s/<slug>).
                NO cambiarlo después de imprimir los QR.
     zona     → ciudad o distrito que se muestra bajo el nombre.
     lugar    → a dónde llegar ("Llega a …"); descripcion = cómo encontrarnos ahí.
     destino  → lo que se busca en Google Maps / Waze / el mapa (texto o "lat,lng").
     horas    → horario estructurado (24 h). Claves: lun, mar, mie, jue, vie, sab,
                dom o rangos como 'lun-sab'; null = cerrado. horas: null = por confirmar.
     feriados → 'dom' si los feriados usan el horario del domingo.
     placeId  → ID de lugar de Google de la sucursal (empieza con "ChIJ…").
                Con él: el botón de reseña abre directo el formulario de Google,
                los mapas apuntan a la ficha exacta y la página muestra la
                calificación y las reseñas reales (si GOOGLE_PLACES_KEY está en Vercel).
     resena   → enlace directo para dejar la reseña en Google (el que da el Perfil
                de Negocio: https://g.page/r/…/review o
                https://search.google.com/local/writereview?placeid=…). Si está, el
                botón Reseña lo abre. Si trae "placeid=", ese ID se usa también como
                placeId (no hace falta copiarlo aparte). Sin resena ni placeId, el
                botón abre la búsqueda de la sucursal en Google Maps.
     aviso, especial, whatsappCentral → opcionales (ver Westland y Costa del Este).
================================================ */

const SUCURSALES = [
  {
    id: 1,
    nombre: 'Súpercentro El Dorado',
    descripcion: 'Piso 1, frente a las escaleras mecánicas del cine. Sector nuevo.',
    horario: 'Lun–Sáb: 10:00 a.m – 7:00 p.m | Dom: 11:00 a.m – 6:00 p.m',
    whatsapp: '50768031895',
    maps: 'https://maps.google.com/?q=Supercentro+El+Dorado+Panama',
    slug: 'el-dorado',
    zona: 'Ciudad de Panamá',
    lugar: 'Súpercentro El Dorado',
    destino: 'Supercentro El Dorado, Panamá',
    horas: { 'lun-sab': '10:00-19:00', dom: '11:00-18:00' },
    resena: '', // PENDIENTE: enlace "Pedir reseñas" del Perfil de Negocio de Google
    placeId: '', // PENDIENTE: ID de lugar de Google (ver CLAUDE.md, "Reseñas de Google")
  },
  {
    id: 2,
    nombre: 'Altaplaza Mall',
    descripcion: 'Planta baja, entre Swarovski y Félix.',
    horario: 'Lun–Sáb: 11:00 a.m – 8:00 p.m | Dom y Feriados: 11:00 a.m – 7:00 p.m',
    whatsapp: '50761078544',
    maps: 'https://maps.google.com/?q=Altaplaza+Mall+Panama',
    slug: 'altaplaza',
    zona: 'Ciudad de Panamá',
    lugar: 'Altaplaza Mall',
    destino: 'Altaplaza Mall, Panamá',
    horas: { 'lun-sab': '11:00-20:00', dom: '11:00-19:00' },
    feriados: 'dom', // los feriados usan el horario del domingo
    resena: '',
    placeId: '',
  },
  {
    id: 3,
    nombre: 'Albrook Mall — Pasillo Central',
    descripcion: 'Pasillo central, segundo piso, frente a Zara.',
    horario: 'Lun–Sáb: 10:00 a.m – 7:00 p.m | Dom y Feriados: 11:00 a.m – 6:00 p.m',
    whatsapp: '50760911977',
    maps: 'https://maps.google.com/?q=Albrook+Mall+Panama',
    badge: 'Albrook #1',
    slug: 'albrook-central',
    zona: 'Ciudad de Panamá',
    lugar: 'Albrook Mall',
    destino: 'Albrook Mall, Panamá',
    horas: { 'lun-sab': '10:00-19:00', dom: '11:00-18:00' },
    feriados: 'dom',
    resena: '',
    placeId: '',
  },
  {
    id: 4,
    nombre: 'Los Pueblos',
    descripcion: 'Entre el Súper 99 y Credichips.',
    horario: 'Lun–Sáb: 9:00 a.m – 6:00 p.m | Dom: Cerrado',
    whatsapp: '50761119098',
    maps: 'https://maps.google.com/?q=Los+Pueblos+Panama',
    slug: 'los-pueblos',
    zona: 'Ciudad de Panamá',
    lugar: 'Los Pueblos',
    destino: 'Centro Comercial Los Pueblos, Panamá',
    horas: { 'lun-sab': '09:00-18:00', dom: null },
    resena: '',
    placeId: '',
  },
  {
    id: 5,
    // Antes "Costa Verde" (La Chorrera). Se mudó a Westland Mall el 29 ago 2026 (mismo equipo).
    // PENDIENTE: confirmar horario en Westland y que el WhatsApp siga siendo el mismo de Costa Verde.
    nombre: 'Westland Mall',
    descripcion: 'Entrada 1, pasillo amarillo, al lado de la panadería Mambo, frente a Caja de Ahorros.',
    horario: 'Escríbenos por WhatsApp para confirmar el horario.',
    whatsapp: '50761495296',
    maps: 'https://maps.google.com/?q=Westland+Mall+Arraijan+Panama',
    badge: 'Antes en Costa Verde',
    slug: 'westland',
    zona: 'Arraiján, Panamá Oeste',
    lugar: 'Westland Mall',
    destino: 'Westland Mall, Arraiján, Panamá',
    horas: null, // PENDIENTE: confirmar horario en Westland
    resena: '',
    placeId: '',
    aviso: { titulo: '¡Nos mudamos!', texto: 'El equipo que te atendía en Costa Verde ahora te espera en Westland Mall.' },
  },
  {
    id: 6,
    nombre: 'Los Andes',
    descripcion: 'Frente a la salida de la estación del metro.',
    horario: 'Lun–Sáb: 9:30 a.m – 6:00 p.m | Dom: Cerrado',
    whatsapp: '50761346538',
    maps: 'https://maps.google.com/?q=Los+Andes+Panama',
    slug: 'los-andes',
    zona: 'San Miguelito, Panamá',
    lugar: 'Estación Los Andes del Metro',
    destino: 'Estación Los Andes, Metro de Panamá',
    horas: { 'lun-sab': '09:30-18:00', dom: null },
    resena: '',
    placeId: '',
  },
  {
    id: 7,
    nombre: 'David, Chiriquí',
    descripcion: 'Calle José Linton Navarro, al lado del Hotel Ciudad de David, frente a plaza Oteima.',
    horario: 'Lun–Vie: 9:00 a.m – 6:00 p.m | Sáb: 9:00 a.m – 3:00 p.m | Dom: Cerrado',
    whatsapp: '50760735877',
    maps: 'https://maps.google.com/?q=David+Chiriqui+Panama',
    slug: 'david',
    zona: 'David, Chiriquí',
    lugar: 'Hotel Ciudad de David',
    destino: 'Hotel Ciudad de David, David, Chiriquí',
    horas: { 'lun-vie': '09:00-18:00', sab: '09:00-15:00', dom: null },
    resena: '',
    placeId: '',
  },
  {
    id: 8,
    nombre: 'Albrook Mall — Pasillo del Dinosaurio',
    descripcion: 'Por el pasillo Dinosaurio.',
    horario: 'Lun–Sáb: 10:00 a.m – 7:00 p.m | Dom y Feriados: 11:00 a.m – 6:00 p.m',
    whatsapp: '50764254433',
    maps: 'https://maps.google.com/?q=Albrook+Mall+Panama',
    badge: 'Albrook #2',
    slug: 'albrook-dinosaurio',
    zona: 'Ciudad de Panamá',
    lugar: 'Albrook Mall',
    destino: 'Albrook Mall, Panamá',
    horas: { 'lun-sab': '10:00-19:00', dom: '11:00-18:00' },
    feriados: 'dom',
    resena: '',
    placeId: '',
  },
  {
    // Local a pie de calle (edificio con letrero propio), abierto desde oct 2026.
    // PENDIENTE: horario y WhatsApp propio de la sucursal (mientras tanto, WhatsApp central).
    id: 9,
    nombre: 'Costa del Este',
    descripcion: 'Green Plaza, Av. Centenario, frente a Leonardo Pizza.',
    horario: 'Escríbenos por WhatsApp para confirmar el horario.',
    whatsapp: '50760964657',
    maps: 'https://maps.app.goo.gl/pAk8LXnZUUqg3zVq5',
    badge: '¡Nueva!',
    slug: 'costa-del-este',
    zona: 'Ciudad de Panamá',
    lugar: 'Costa del Este',
    destino: '9.015088,-79.476425', // de la invitación de inauguración
    horas: null, // PENDIENTE: horario de la sucursal
    resena: '',
    placeId: '',
    whatsappCentral: true, // usa el WhatsApp central mientras no tenga uno propio
    especial: ['Kids Zone para los más pequeños', 'Probador virtual de aros', 'Simulador de tratamientos en cristales'],
    // Con fotos, la tarjeta se muestra destacada (ancho completo + galería).
    fotos: [
      { src: 'images/sucursales/costa-del-este-1.webp', alt: 'Sala de exhibición de Visual Point Costa del Este con aros Kate Spade, Longchamp, Ferragamo y Nine West' },
      { src: 'images/sucursales/costa-del-este-2.webp', alt: 'Kids Zone de Visual Point Costa del Este: aros para niños y área de juegos' },
      { src: 'images/sucursales/costa-del-este-3.webp', alt: 'Examen visual con autorrefractómetro en Visual Point Costa del Este' },
      { src: 'images/sucursales/costa-del-este-4.webp', alt: 'Prueba virtual de aros en pantalla táctil en Visual Point Costa del Este' },
      { src: 'images/sucursales/costa-del-este-5.webp', alt: 'Simulador de tratamientos en cristales en la pantalla de Visual Point Costa del Este' },
    ],
  },
];

const CHEVRON_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

function renderBranchGallery(s) {
  const imgs = s.fotos.map(function (f, k) {
    return `<img src="${f.src}" alt="${f.alt}" width="960" height="720" loading="lazy" decoding="async"${k ? ' aria-hidden="true"' : ''}>`;
  }).join('');
  const dots = s.fotos.map(function (_, k) {
    return `<span class="${k === 0 ? 'is-active' : ''}"></span>`;
  }).join('');
  return `
    <div class="branch-card__gallery" role="region" aria-roledescription="carrusel" aria-label="Fotos de la sucursal ${s.nombre}">
      <div class="branch-card__track" tabindex="0">${imgs}</div>
      <button type="button" class="branch-card__nav branch-card__nav--prev" aria-label="Foto anterior" disabled>${CHEVRON_SVG}</button>
      <button type="button" class="branch-card__nav branch-card__nav--next" aria-label="Foto siguiente">${CHEVRON_SVG}</button>
      <div class="branch-card__dots" aria-hidden="true">${dots}</div>
    </div>`;
}

function initBranchGalleries(root) {
  root.querySelectorAll('.branch-card__gallery').forEach(function (gal) {
    const track = gal.querySelector('.branch-card__track');
    const imgs = Array.prototype.slice.call(track.querySelectorAll('img'));
    const dots = gal.querySelectorAll('.branch-card__dots span');
    const prev = gal.querySelector('.branch-card__nav--prev');
    const next = gal.querySelector('.branch-card__nav--next');

    function current() {
      return Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    }
    function sync() {
      const i = current();
      dots.forEach(function (d, k) { d.classList.toggle('is-active', k === i); });
      imgs.forEach(function (img, k) {
        if (k === i) img.removeAttribute('aria-hidden'); else img.setAttribute('aria-hidden', 'true');
      });
      prev.disabled = i <= 0;
      next.disabled = i >= imgs.length - 1;
    }
    function go(delta) {
      track.scrollTo({ left: (current() + delta) * track.clientWidth, behavior: 'smooth' });
    }

    prev.addEventListener('click', function () { go(-1); });
    next.addEventListener('click', function () { go(1); });
    let raf = 0;
    track.addEventListener('scroll', function () {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(sync);
    }, { passive: true });
    window.addEventListener('resize', sync);
  });
}

function renderBranchCards() {
  const container = document.getElementById('sucursales-grid');
  if (!container) return;

  container.innerHTML = SUCURSALES.map(function (s, i) {
    const badgeHtml = s.badge
      ? `<span class="branch-card__badge">${s.badge}</span>`
      : '';
    const num = String(i + 1).padStart(2, '0');
    const featured = Array.isArray(s.fotos) && s.fotos.length > 0;

    const content = `
        <span class="branch-card__num" aria-hidden="true">${num}</span>
        <div class="branch-card__pin" aria-hidden="true">
          <i class="fas fa-location-dot"></i>
        </div>
        ${badgeHtml}
        <h3 class="branch-card__name">${s.nombre}</h3>
        <div class="branch-card__info">
          <i class="fas fa-map-pin"></i>
          <span>${s.descripcion}</span>
        </div>
        <div class="branch-card__info">
          <i class="fas fa-clock"></i>
          <span>${s.horario}</span>
        </div>
        <div class="branch-card__actions">
          <a href="https://wa.me/${s.whatsapp}?text=Hola,%20me%20interesa%20información%20sobre%20la%20sucursal%20de%20${encodeURIComponent(s.nombre)}"
             target="_blank" rel="noopener noreferrer"
             class="btn btn--whatsapp">
            <i class="fab fa-whatsapp"></i> WhatsApp
          </a>
          <a href="${s.maps}" target="_blank" rel="noopener noreferrer"
             class="btn btn--outline-gold">
            <i class="fas fa-map"></i> Cómo llegar
          </a>
        </div>
        <a href="sucursal/${s.slug}" class="branch-card__more">
          Ver perfil de la sucursal <i class="fas fa-arrow-right" aria-hidden="true"></i>
        </a>`;

    if (featured) {
      return `
      <article class="branch-card branch-card--featured" data-aos="fade-up">
        ${renderBranchGallery(s)}
        <div class="branch-card__body">${content}</div>
      </article>`;
    }
    return `
      <article class="branch-card" data-aos="fade-up" data-aos-delay="${(i % 4) * 75}">${content}
      </article>`;
  }).join('');

  initBranchGalleries(container);
  if (typeof AOS !== 'undefined') AOS.refresh();
}

document.addEventListener('DOMContentLoaded', renderBranchCards);
