/* ================================================
   Visual Point Panamá — sucursales.js
   Datos reales de las 9 sucursales
   ⚠️ Albrook tiene DOS locales distintos
   ⚠️ Costa Verde ya no existe: se mudó a Westland Mall (Arraiján) el 29 ago 2026

   Estos datos generan la página de perfil de cada sucursal
   (sucursal/<slug>.html, la que abre el QR) y las tarjetas del
   directorio de sucursales.html. Después de editar algo aquí,
   regenerar con:  node herramientas/generar-sucursales.js
   (este archivo ya no se carga en el navegador: es la fuente de datos)

   Campos del perfil:
     slug     → dirección de la página: /sucursal/<slug> (y el QR: /s/<slug>).
                NO cambiarlo después de imprimir los QR.
     zona     → ciudad o distrito que se muestra bajo el nombre.
     lugar    → a dónde llegar ("Llega a …"); descripcion = cómo encontrarnos ahí.
     destino  → lo que se busca en Waze y en el mapa del perfil (texto o "lat,lng").
     maps     → ficha de la sucursal en Google Maps: el link de "Compartir" de Google
                (https://maps.app.goo.gl/…, https://g.co/kgs/… o https://share.google/…,
                sin el "?g_st=…" que agrega WhatsApp). Con él, el botón "Google Maps"
                del perfil abre la ficha exacta; sin él, la ruta hacia `destino`.
     coords   → [lat, lng] del pin en el mapa de sucursales.html y para
                "Más cercana a mí" (ordena por distancia en línea recta).
     horas    → horario estructurado (24 h). Claves: lun, mar, mie, jue, vie, sab,
                dom o rangos como 'lun-sab'; null = cerrado. horas: null = por confirmar.
     feriados → 'dom' si los feriados usan el horario del domingo.
     fechas   → opcional: horario especial de un día puntual, p. ej.
                [{ dia: '2026-12-08', horas: '11:00-19:00', motivo: 'Día de la Madre' }]
                (horas: null = cerrado ese día). Manda sobre `horas` ese día en el
                estado en vivo (perfil, directorio y /ig), sale como aviso en el horario
                del perfil hasta que pasa la fecha y va al JSON-LD (validFrom/validThrough).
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
     aviso, especial → opcionales (ver Westland y Costa del Este).
     whatsappCentral → opcional: true si la sucursal usa el WhatsApp central (hoy ninguna).
     fotos    → [{src, alt}] fotos reales (galería del perfil y foto de su tarjeta).
     doctor   → opcional: { nombre: 'Dra. …' o 'Dr. …', cargo, foto } la doctora o el doctor
                en jefe de la sucursal. `foto` es la base del nombre: hacen falta
                <foto>-480.webp y <foto>-720.webp (3:4, 480×640 y 720×960) y
                <foto>-cara.webp (160×160, la cara). Sale en el perfil (tarjeta con
                la foto; tercera columna en pantallas grandes), en su tarjeta del
                directorio y en el JSON-LD (employee).
     portada  → opcional: versión liviana de la primera foto para la portada del
                perfil (<45 KB). Sin portada se usa fotos[0] o la foto de marca.
================================================ */

const SUCURSALES = [
  {
    id: 1,
    nombre: 'Súpercentro El Dorado',
    descripcion: 'Piso 1, frente a las escaleras mecánicas del cine. Sector nuevo.',
    horario: 'Lun–Sáb: 10:00 a.m – 7:00 p.m | Dom: 11:00 a.m – 6:00 p.m',
    whatsapp: '50768031895',
    maps: 'https://g.co/kgs/P4YQmc', // ficha de Google de la sucursal (link del usuario, 2026-12-07)
    slug: 'el-dorado',
    coords: [9.0095, -79.5345],
    zona: 'Ciudad de Panamá',
    lugar: 'Súpercentro El Dorado',
    destino: 'Supercentro El Dorado, Panamá',
    horas: { 'lun-sab': '10:00-19:00', dom: '11:00-18:00' },
    resena: 'https://g.page/r/CVAkI5jfKHz7EAE/review', // link oficial de Google para dejar reseña (2026-12-07)
    placeId: '', // PENDIENTE: ID de lugar de Google (ver CLAUDE.md, "Reseñas de Google")
  },
  {
    id: 2,
    nombre: 'Altaplaza Mall',
    descripcion: 'Planta baja, entre Swarovski y Félix.',
    horario: 'Lun–Sáb: 11:00 a.m – 8:00 p.m | Dom y Feriados: 11:00 a.m – 7:00 p.m',
    whatsapp: '50761078544',
    maps: 'https://maps.app.goo.gl/yJgf3S2Rnaz5tb9N6', // ficha de Google de la sucursal (link del usuario, 2026-12-07)
    slug: 'altaplaza',
    coords: [9.0288, -79.5343],
    zona: 'Ciudad de Panamá',
    lugar: 'Altaplaza Mall',
    destino: 'Altaplaza Mall, Panamá',
    horas: { 'lun-sab': '11:00-20:00', dom: '11:00-19:00' },
    feriados: 'dom', // los feriados usan el horario del domingo
    resena: 'https://g.page/r/CXEYKoD795U4EAE/review', // link oficial de Google para dejar reseña (2026-12-07)
    placeId: '',
  },
  {
    id: 3,
    nombre: 'Albrook Mall — Pasillo Central',
    descripcion: 'Pasillo central, segundo piso, frente a Zara.',
    horario: 'Lun–Sáb: 10:00 a.m – 7:00 p.m | Dom y Feriados: 11:00 a.m – 6:00 p.m',
    whatsapp: '50760911977',
    maps: 'https://maps.app.goo.gl/mzfLa2EKUSWeunXJ6', // ficha de Google de la sucursal (link del usuario, 2026-12-07: es la del Pasillo Central)
    badge: 'Albrook #1',
    slug: 'albrook-central',
    coords: [8.9746, -79.5523],
    zona: 'Ciudad de Panamá',
    lugar: 'Albrook Mall',
    destino: 'Albrook Mall, Panamá',
    horas: { 'lun-sab': '10:00-19:00', dom: '11:00-18:00' },
    feriados: 'dom',
    resena: 'https://g.page/r/CSMGcz6ihrJfEAE/review', // link oficial de Google para dejar reseña (2026-12-07: es la del Pasillo Central)
    placeId: '',
  },
  {
    id: 4,
    nombre: 'Los Pueblos',
    descripcion: 'Entre el Súper 99 y Credichips.',
    horario: 'Lun–Sáb: 9:00 a.m – 6:00 p.m | Dom: Cerrado',
    whatsapp: '50761119098',
    maps: 'https://g.co/kgs/aR1qi6', // ficha de Google de la sucursal (link del usuario, 2026-12-07)
    slug: 'los-pueblos',
    coords: [9.0465, -79.4493],
    zona: 'Ciudad de Panamá',
    lugar: 'Los Pueblos',
    destino: 'Centro Comercial Los Pueblos, Panamá',
    horas: { 'lun-sab': '09:00-18:00', dom: null },
    resena: 'https://g.page/r/Ca-hNK7dZmH8EAE/review', // link oficial de Google para dejar reseña (2026-12-07)
    placeId: '',
  },
  {
    id: 5,
    // Antes "Costa Verde" (La Chorrera). Se mudó a Westland Mall el 29 ago 2026 (mismo equipo).
    // WhatsApp: el mismo de Costa Verde (confirmado por el usuario, 2026-12-07).
    nombre: 'Westland Mall',
    descripcion: 'Entrada 1, pasillo amarillo, al lado de la panadería Mambo, frente a Caja de Ahorros.',
    horario: 'Lun–Vie: 11:00 a.m – 7:30 p.m | Sáb: 10:00 a.m – 7:30 p.m | Dom: 11:00 a.m – 7:30 p.m',
    whatsapp: '50761495296',
    maps: 'https://maps.app.goo.gl/ngB5vRpSEVhRf1GDA', // ficha de Google de la sucursal (link del usuario, 2026-12-07)
    badge: 'Antes en Costa Verde',
    slug: 'westland',
    coords: [8.9295, -79.6975], // pin aproximado: verificar
    zona: 'Arraiján, Panamá Oeste',
    lugar: 'Westland Mall',
    destino: 'Westland Mall, Arraiján, Panamá',
    horas: { 'lun-vie': '11:00-19:30', sab: '10:00-19:30', dom: '11:00-19:30' }, // de su ficha de Google (usuario, 2026-12-07)
    fechas: [{ dia: '2026-12-08', horas: '11:00-19:00', motivo: 'Día de la Madre' }], // horario especial de su ficha de Google
    resena: 'https://g.page/r/CQK73MRK1qHwEAE/review', // link oficial de Google para dejar reseña (2026-12-07)
    placeId: '',
    aviso: { titulo: '¡Nos mudamos!', texto: 'El equipo que te atendía en Costa Verde ahora te espera en Westland Mall.' },
  },
  {
    id: 6,
    nombre: 'Los Andes',
    descripcion: 'Frente a la salida de la estación del metro.',
    horario: 'Lun–Sáb: 9:30 a.m – 6:00 p.m | Dom: Cerrado',
    whatsapp: '50761346538',
    maps: 'https://maps.app.goo.gl/LmX4joXtVM628hpY9', // ficha de Google de la sucursal (link del usuario, 2026-12-07)
    slug: 'los-andes',
    coords: [9.0494, -79.5086],
    zona: 'San Miguelito, Panamá',
    lugar: 'Estación Los Andes del Metro',
    destino: 'Estación Los Andes, Metro de Panamá',
    horas: { 'lun-sab': '09:30-18:00', dom: null },
    resena: 'https://g.page/r/CXrml1-Rx4dOEAE/review', // link oficial de Google para dejar reseña (2026-12-07)
    placeId: '',
  },
  {
    id: 7,
    nombre: 'David, Chiriquí',
    descripcion: 'Calle José Linton Navarro, al lado del Hotel Ciudad de David, frente a plaza Oteima.',
    horario: 'Lun–Vie: 9:00 a.m – 6:00 p.m | Sáb: 9:00 a.m – 3:00 p.m | Dom: Cerrado',
    whatsapp: '50760735877',
    maps: 'https://maps.app.goo.gl/a6z4Ydu9M4bCUwRY6', // ficha de Google de la sucursal (link del usuario, 2026-12-07)
    slug: 'david',
    coords: [8.4292, -82.4254],
    zona: 'David, Chiriquí',
    lugar: 'Hotel Ciudad de David',
    destino: 'Hotel Ciudad de David, David, Chiriquí',
    horas: { 'lun-vie': '09:00-18:00', sab: '09:00-15:00', dom: null },
    resena: 'https://g.page/r/CYOsWsIr6OcZEAE/review', // link oficial de Google para dejar reseña (2026-12-07)
    placeId: '',
    // Doctora en jefe de la sucursal (foto que pasó el usuario el 2026-12-07; el nombre, tal como está bordado en la bata).
    doctor: { nombre: 'Dra. Silvia Suira G.', cargo: 'Optometrista', foto: 'images/equipo/david-dra-silvia-suira' },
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
    coords: [8.9742, -79.5519],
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
    // WhatsApp propio: +507 6096-4657, el que antes era el central (usuario, 2026-12-07; el central pasó a ser +507 6040-2663).
    // Horario confirmado por el usuario el 2026-12-05 (no mencionó el domingo: se puso cerrado).
    id: 9,
    nombre: 'Costa del Este',
    descripcion: 'Green Plaza, Av. Centenario, frente a Leonardo Pizza.',
    horario: 'Lun–Vie: 9:00 a.m – 7:00 p.m | Sáb: 9:00 a.m – 5:00 p.m | Dom: Cerrado',
    whatsapp: '50760964657',
    maps: 'https://share.google/4UaJ4JlNClGcEzZOh', // ficha de Google de la sucursal (link del usuario, 2026-12-07)
    badge: '¡Nueva!',
    slug: 'costa-del-este',
    coords: [9.015088, -79.476425],
    zona: 'Ciudad de Panamá',
    lugar: 'Costa del Este',
    destino: '9.015088,-79.476425', // de la invitación de inauguración
    horas: { 'lun-vie': '09:00-19:00', sab: '09:00-17:00', dom: null },
    resena: 'https://g.page/r/CZrh6Xh38FgUEAE/review', // link oficial de Google para dejar reseña (2026-12-07)
    placeId: '',
    especial: ['Kids Zone para los más pequeños', 'Probador virtual de aros', 'Simulador de tratamientos en cristales'],
    // Portada del perfil: la primera foto recomprimida (más liviana, es lo primero que carga).
    portada: 'images/sucursales/costa-del-este-portada.webp',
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
