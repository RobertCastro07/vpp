# Visual Point Panamá — Sitio Web Oficial
## Documento de planificación para Claude Code

---

## 🏢 ¿Qué es este proyecto?

Rediseño completo del sitio web de **Ópticas Visual Point Panamá**, una cadena de ópticas con **9 sucursales** en Panamá. La página anterior estaba desactualizada y no reflejaba la calidad ni los servicios reales de la empresa.

**Objetivo:** Crear una página web moderna, profesional y optimizada para SEO que muestre todos los servicios, tecnologías, promociones y sucursales de Visual Point, y que posicione bien en Google y en las respuestas de IAs.

**Repositorio GitHub:** `vpp`
**Dominio final:** visualpointopticas.com (comprado en GoDaddy)
**Hosting:** Vercel (deploy conectado al repo `vpp`)
**Estado actual:** Publicado en GitHub Pages; migrando hosting a Vercel con dominio propio.

---

## 📱 PRIORIDAD DE DISEÑO: MOBILE FIRST

**El celular es lo más importante.** La mayoría de visitantes llegan desde el teléfono.

- Diseñar primero para pantallas de 375px (iPhone SE)
- Luego adaptar para tablet (768px)
- Luego para escritorio (1280px+)
- Usar CSS responsive con media queries en cada componente
- Menú hamburguesa en móvil, menú horizontal en escritorio
- Botones grandes y fáciles de tocar en móvil (mínimo 44px de alto)
- Imágenes optimizadas para no pesar mucho en celular

---

## 🎨 DISEÑO VISUAL

### Nombre de marca (pedido del usuario, 2026-12-05)
El nombre oficial es **"Ópticas Visual Point Panamá"** (con tilde en Ópticas y Panamá). Usarlo completo en títulos, `og:`/`twitter:`, JSON-LD (`name`, `parentOrganization`), `aria-label` de logos y enlaces, `alt` de imágenes, contactos `.vcf`, metadatos de PDF y encabezados de chat. En el generador de sucursales está en la constante `MARCA` de `herramientas/generar-sucursales.js`. Los lemas cortos ("Siempre hay un Visual Point cerca de ti") y el texto del logo dibujado se quedan como están. No tocar las piezas internas (`presentacion-vpp.html`, `programa-empresarial.html`, `inauguracion/`).

### Identidad de marca
El logo de Visual Point tiene:
- Texto "Visual Point" en negro elegante
- Texto "Óptica · Panamá" en negro
- Arco decorativo amarillo dorado en la parte superior
- Fondo transparente
- Estilo: elegante, serio, profesional

### Paleta de colores — EXTRAÍDA DEL LOGO OFICIAL

```css
:root {
  --color-primary: #1a1a1a;      /* Negro elegante del texto del logo */
  --color-gold: #F5C800;         /* Amarillo dorado del arco del logo */
  --color-gold-dark: #C9A800;    /* Dorado oscuro para hover y detalles */
  --color-gold-light: #FFD700;   /* Dorado claro para acentos */
  --color-bg: #ffffff;           /* Blanco puro */
  --color-bg-soft: #f8f8f8;      /* Gris muy claro para secciones alternas */
  --color-bg-dark: #111111;      /* Negro profundo para navbar y footer */
  --color-text: #2d2d2d;         /* Gris oscuro */
  --color-text-light: #6b7280;   /* Gris medio para descripciones */
  --color-text-white: #ffffff;   /* Blanco para textos sobre fondos oscuros */
  --color-border: #e5e7eb;
  --color-success: #10b981;
}
```

### Cómo se aplican los colores
- **Navbar:** Fondo negro `#111111`, logo visible, links en blanco, línea inferior dorada
- **Botones principales:** Fondo dorado `#F5C800`, texto negro
- **Botones secundarios:** Fondo negro, texto blanco, borde dorado al hacer hover
- **Títulos de sección:** Negro con línea decorativa dorada debajo
- **Cards:** Fondo blanco, borde superior dorado, sombra suave
- **Barra de promoción:** Fondo dorado, texto negro
- **Secciones alternas:** Blanco y gris suave `#f8f8f8`
- **Footer:** Fondo negro `#111111`, texto blanco, detalles dorados

### Tipografía
```css
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&family=Open+Sans:wght@400;500;600&display=swap');

--font-heading: 'Montserrat', sans-serif;
--font-body: 'Open Sans', sans-serif;
```

### Estilo general
- **Minimalista premium** — elegante, sin saturar
- Animaciones suaves al hacer scroll (AOS.js)
- Mucho espacio en blanco
- Sombras suaves: `box-shadow: 0 4px 20px rgba(0,0,0,0.08)`
- Bordes redondeados: `border-radius: 8px`
- Líneas y acentos dorados como elemento decorativo consistente

---

## 🏠 HERO — SECCIÓN DE INICIO (MUY IMPORTANTE)

El hero es lo primero que ve el visitante. Tiene que impactar en los primeros 3 segundos.

**Estado (2026-09-07):** todas las fotos del sitio (heroes, categorías de productos, feria de salud visual, cotización corporativa) ya NO son de Unsplash — se generaron con Higgsfield (nano_banana_pro, look editorial premium consistente con negro/dorado) y se auto-hospedan en `images/` como `.webp` optimizado (todas por debajo de 80KB). La única excepción real es `images/sucursales/panama-skyline.webp` (horizonte de Ciudad de Panamá), que se mantuvo como foto real self-hosted porque es un lugar real reconocible. Si se necesita una foto nueva más adelante, seguir el mismo patrón (generar con Higgsfield, exportar a WebP, optimizar antes de subir) en vez de volver a Unsplash, para mantener la coherencia de marca lograda. La sección de abajo queda como referencia histórica de qué transmitir en la imagen, no como instrucción de dónde sacarla.

### Imagen de fondo
Usar una imagen de Unsplash (gratuita, sin derechos) de alta calidad que transmita:
- Elegancia y modernidad
- Salud visual / cuidado personal
- Personas con lentes o óptica moderna

**URL recomendada (Unsplash — gratuita y rápida):**
```html
<!-- Imagen optimizada directamente desde Unsplash CDN — no pesa, carga rápido -->
<img src="https://images.unsplash.com/photo-1577803645773-f96470509666?w=1400&q=80&auto=format&fit=crop"
     alt="Óptica Visual Point Panamá — Cuida tu visión"
     loading="lazy">

<!-- Alternativa: persona con lentes moderna -->
<img src="https://images.unsplash.com/photo-1574258495973-f010dfbb5371?w=1400&q=80&auto=format&fit=crop"
     alt="Lentes modernos Visual Point Panamá"
     loading="lazy">
```

### Técnica para velocidad sin sacrificar impacto visual
```css
.hero {
  /* Overlay negro semitransparente sobre la imagen para que el texto se lea bien */
  background: linear-gradient(
    135deg,
    rgba(0, 0, 0, 0.75) 0%,
    rgba(17, 17, 17, 0.60) 50%,
    rgba(245, 200, 0, 0.15) 100%
  );
  min-height: 100vh;           /* Pantalla completa en escritorio */
  min-height: 85vh;            /* Un poco menos en móvil */
}

/* Imagen como background-image en CSS para mejor control */
.hero-bg {
  background-image: url('https://images.unsplash.com/photo-1577803645773-f96470509666?w=1400&q=80&auto=format');
  background-size: cover;
  background-position: center;
  background-attachment: fixed; /* Efecto parallax suave en escritorio */
}
```

### Contenido del hero
```
[LOGO pequeño o solo nombre si ya está en navbar]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Tu visión merece lo mejor.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Tecnología de punta en cristales, aros para todos los estilos
y exámenes visuales profesionales. 9 sucursales en Panamá.

[Botón dorado: "Encuentra tu sucursal →"]   [Botón outline: "Ver servicios"]

▼ Scroll indicator animado
```

### Efecto visual especial para el título
- El título aparece con una animación de entrada suave (fade + slide up)
- Una línea dorada `#F5C800` decorativa debajo del título principal
- Texto en blanco puro con sombra suave para legibilidad sobre cualquier imagen
- En móvil: texto más pequeño, botones apilados verticalmente, sin parallax

---

## 🎁 PROMOCIÓN VIGENTE

### Texto oficial de la promoción:
> **"Lleva tus cristales y te regalamos los aros. Así de simple."**

### Dónde aparece:
1. **Barra superior** (sobre el navbar, fondo dorado, en todas las páginas):
   ```
   🎁  Lleva tus cristales y te regalamos los aros. Así de simple.  [Quiero mis aros →]
   ```

2. **Sección destacada en index.html** (después de servicios):
   - Fondo negro con detalles dorados
   - Texto grande y llamativo
   - Botón dorado: **"Quiero mis aros gratis →"** → lleva a contacto/WhatsApp

### Lo que NO hacer con la promoción:
- No poner texto adicional ni condiciones inventadas
- No cambiar el mensaje — es el texto oficial aprobado
- Mantenerla visible y destacada, no enterrarla al final

---

## 📄 PÁGINAS Y ESTRUCTURA

### 1. `index.html` — Inicio
- **Barra de promoción dorada** (arriba de todo)
- **Navbar:** Logo + menú
- **Hero:** Pantalla completa, imagen impactante, texto animado, 2 botones
- **Servicios destacados:** 3 tarjetas — Exámenes Visuales, Tecnología en Cristales, Productos
- **Sección promoción:** "Lleva tus cristales y te regalamos los aros. Así de simple." con botón dorado
- **Por qué elegirnos:** 9 sucursales, tecnología, atención personalizada (números animados)
- **Categorías de productos:** Aros Oftálmicos, Aros de Sol, Lentes de Contacto, Accesorios
- **Tecnologías en cristales:** Grid visual con las principales tecnologías
- **Newsletter:** Sección de suscripción — "Recibe sorpresas, lanzamientos y mucho más"
- **CTA final:** Fondo negro, botón dorado "Encuéntranos", botón WhatsApp
- **Footer completo**

### 2. `servicios.html` — Servicios y Tecnologías
- **Hero de página** (más pequeño que el inicio, con imagen relacionada)
- **Exámenes visuales:** Descripción y equipos
- **Tecnologías en cristales:**
  - Antirreflejo
  - Fotocromáticos
  - Transitions (marca — sección propia destacada)
  - Progresivos / Multifocal
  - Blue Cut (filtro luz azul)
  - Cristales de alta definición
  - Sección expandible para agregar más
- **Montaje y reparación**

### 3. `productos.html` — Catálogo
- **Hero con banner de promoción**
- Filtros por categoría
- Aros Oftálmicos / Aros de Sol / Lentes de Contacto / Accesorios
- Cards con foto, nombre, botón "Consultar"
- Placeholders hasta tener fotos reales

**⚠️ Estado: construida pero despublicada temporalmente (2026-08-13).** El archivo existe y funciona (filtros probados), pero se quitó a propósito del navbar, del menú móvil y del footer de todas las páginas, y la tarjeta "Aros y Lentes para Ti" del home ahora enlaza a WhatsApp en vez de a esta página. Es intencional: el usuario aún no tiene suficiente material real de producto para publicarla. No reagregar los enlaces hasta que el usuario lo pida explícitamente.

### 4. `nosotros.html` — Sobre Nosotros
- Historia de Visual Point Panamá
- Misión, visión y valores
- Números animados: 9 sucursales, años, clientes
- Equipo (estructura lista, fotos pendientes)

### 5. `sucursales.html` — Nuestras 9 Sucursales
**Estado (2026-12-05):** rediseñada como **directorio**: cada tarjeta es un enlace a `sucursal/<slug>` (el perfil de la sección 8), así que al elegir una sucursal se entra a su perfil.

- **Hero** (botones "La más cercana a mí", que baja al directorio y pide la ubicación, y "Ver todas") → **Directorio** → CTA → pie. El JSON-LD (`@graph` con las 9) no cambió.
- **Las tarjetas no se editan a mano:** van entre `<!-- directorio de sucursales … -->` y `<!-- /directorio de sucursales -->`, y las escribe `node herramientas/generar-sucursales.js` desde `js/sucursales.js` (el mismo comando que los perfiles). El orden sale de `ORDEN_DIRECTORIO` (Costa del Este primero y **Albrook Pasillo del Dinosaurio segundo, por pedido de los socios** —se le da más visibilidad que al Pasillo Central—; el mismo orden se usa en `/ig`, en "Otras sucursales" de los perfiles, en la lista del mapa de `index.html`, en `js/main.js` y en el selector de `contacto.html`) y las zonas de los chips de `REGIONES`/`region()` en el generador. Cada sucursal necesita `coords: [lat, lng]` (pin del mapa; el de Westland es aproximado). `js/sucursales.js` ya no se carga en el navegador: es solo la fuente de datos.
- **Tarjeta (2026-12-05, más intuitiva):** `article.sx-card` con pin dorado numerado (el mismo número y forma que el pin del mapa), etiquetas (badge y "La más cercana"), zona, nombre (Albrook con su pasillo en dorado), referencia, estado en vivo ("Abierto ahora · cierra a las…", hora de Panamá, misma lógica que el perfil) y dos botones: **WhatsApp** (directo al número de la sucursal, con "Hola, les escribo a la sucursal de …"; queda encima con `z-index`) y **"Ver sucursal →"** (dorado, solo visual). Toda la tarjeta lleva al perfil: el enlace es el del nombre (`a.sx-card__link`), estirado sobre la tarjeta con `::after`. Si la sucursal tiene `fotos`, la tarjeta muestra la primera (la galería completa está en su perfil). Ya no lleva la palabra gigante de fondo ni el ícono de lentes.
- **Herramientas (solo con JS):** primero las dos ayudas, "Más cercana a mí" (geolocalización del navegador, distancia en línea recta; ordena las tarjetas, marca "La más cercana" y pone "≈ x km de ti") y "Abiertas ahora" (se oculta en días de horario especial); debajo, "Filtrar por zona" con chips que se acomodan en filas (Todas / Ciudad de Panamá / Panamá Oeste / Chiriquí; antes se deslizaban de lado y la última quedaba cortada). Una línea de conteo dice qué se está viendo ("Mostrando las 9 sucursales", "1 sucursal en Chiriquí", "6 sucursales abiertas ahora", "…, de la más cercana a la más lejana"). Sin JS se ven las 9 tarjetas como enlaces normales.
- **Velocidad (2026-12-05):** sin pantalla de carga (aquí se quitó porque es una página de consulta rápida; el resto del sitio tiene la de las gafas, ver "Pantalla de carga" en Componentes globales). `css/directorio.css` carga sin bloquear la primera pintura (preload + `onload`, con `<noscript>` de respaldo): solo estiliza lo que está debajo del hero. En celular (≤600 px) el hero usa `images/sucursales/panama-skyline-movil.webp` (recorte 1000×1200 con el mismo encuadre que `object-position: 88% 58%`, 51 KB en vez de 90 KB); si se cambia la foto o ese encuadre, rehacer el recorte. Reglas de especulación (`<script type="speculationrules">`, prerender "moderate") dejan listo el perfil al apuntar o tocar una tarjeta (Chrome/Edge/Android; los demás navegadores las ignoran).
- **Mapa:** Leaflet 1.9.4 **auto-hospedado** en `vendor/leaflet/` (sin CDN), teselas de OpenStreetMap oscurecidas con un filtro CSS, pines dorados numerados con ventana que enlaza al perfil; al pasar sobre una tarjeta se resalta su pin. David queda a 300 km: el mapa encuadra la ciudad y el botón "Ver David, Chiriquí →" salta allá. En escritorio (≥1024 px) va fijo a la derecha de la lista y se carga al acercarse; en celular y tablet se cambia con el botón flotante "Ver mapa / Ver lista" (`js/directorio.js` lo pasa a `<body>` porque `<main>` queda con `transform` por su animación de entrada y ahí `position: fixed` no funciona). Para que el mapa se quede fijo (`position: sticky`), `css/directorio.css` cambia en esta página el `overflow-x: hidden` de `html`/`body` por `overflow-x: clip`; no volver a `hidden` ahí.
- **Archivos:** `css/directorio.css` y `js/directorio.js` (prefijo `sx-`). Columnas de la lista: 1 en celular, 2 desde 700 px, 3 sin mapa desde 1024; junto al mapa, 1 hasta 1279 y 2 desde 1280. Probar otra hora: `?hora=2026-12-24T18:30`.
- **Pruebas que deben seguir pasando:** sin desborde horizontal en 320/375/768/1024/1280/1440; filtros y su conteo, "Abiertas ahora", "Más cercana a mí" (permiso dado y negado), mapa con 9 pines, botón flotante en celular, clic en cualquier parte de la tarjeta → perfil y botón WhatsApp → chat de esa sucursal (`js/navidad.js` no debe cambiarle el mensaje); sin errores de consola. Con `?navidad-fecha=2026-12-20`, el aviso "Fechas festivas" de `js/navidad.js` aparece arriba de la lista.

### 6. `contacto.html` — Contacto
- Formulario completo
- Datos de contacto
- Mapa embebido
- Redes sociales

### 7. `corporativo.html` — Programa Empresarial de Salud Visual (B2B)
**Estado (2026-12-02):** rediseñada por completo. Página independiente (sin menú ni enlaces al resto del sitio, a propósito), pensada para RR. HH. de empresas, con trato de **usted**.

- **Fuente de verdad:** el PDF oficial "Visual Point — Programa Empresarial". Todo el contenido sale de ahí; no inventar cifras, clientes, testimonios ni beneficios. Los datos de "El reto" citan su fuente en la página (Scientific Reports 2023; OMS 2026).
- **Sin costo para la empresa** (confirmado por el usuario el 2026-12-03; no viene en el PDF oficial): aparece en el hero (píldora dorada sobre las demás), en Agendar ("El programa no tiene costo para la empresa."), en las meta descripciones, en el JSON-LD y en las páginas 1 y 15 del PDF. No escribir "gratis" a secas: lo que no tiene costo es el programa para la empresa; cada colaborador paga sus lentes con los beneficios (20 %, quincenas).
- **Descarga del PDF:** botón "Descargar el programa en PDF" al final de El programa y tarjeta "Descargar el programa" en Agendar (visible en todos los tamaños), ambos con `download="Visual-Point-Programa-Empresarial.pdf"`. Muestran "16 páginas · 1,8 MB": si el PDF cambia de páginas o de peso, actualizar los dos textos.
- **Contacto:** WhatsApp propio del programa **+507 6030-7492** (Dra. Adriana Acosta, Optómetra), también en el botón flotante de esta página. El número de llamadas del PDF (+507 6069-0894) se omitió por la política de "sin llamadas".
- **Diseño:** fondos tinta `#0f0e0d`, marfil `#f4f0e8` y dorado de marca. **Tipografía (2026-12-03): la misma del sitio**, Montserrat (títulos, cifras y etiquetas) + Open Sans (texto), auto-hospedadas en `fonts/` y declaradas en `css/styles.css`. Sin itálicas ni monoespaciadas: el usuario pidió quitar Bodoni Moda + IBM Plex Mono porque costaban leer ("tiene que ser fácil de entender"); no volver a usarlas. El énfasis va en dorado (`.cx-gold`, fondos oscuros) o con subrayado marcador (`.cx-mark`, fondos claros). Archivos propios: `css/corporativo.css` y `js/corporativo.js` (todo con prefijo `cx-`). Fotos en `images/corporativo/cx-*.webp` (<80KB).
- **PDF del programa (`programa-empresarial.pdf`, 16 páginas 1920×1080):** versión rehecha del PDF oficial con la misma tipografía de la página (mismo contenido y orden, más "Sin costo para la empresa" en la portada y bajo el QR de la página 15; conserva el número de llamadas +507 6069-0894 porque así viene en el PDF oficial, como texto sin enlace `tel:`). Su fuente es `programa-empresarial.html` (noindex, bloqueada en `robots.txt`, fuera del sitemap). Para regenerarlo después de editar el HTML: `node herramientas/pdf-programa-empresarial.js` (Playwright + `python3` con `pypdf`). El script pasa las fotos a JPEG antes de imprimir (si no, el PDF pesa decenas de MB), deja el PDF vectorial con texto seleccionable, enlaces (WhatsApp, correo, redes, web), etiquetas de accesibilidad, metadatos y un marcador por página. El QR de la página 15 abre el WhatsApp del programa (verificado). El mapa de la página 9 son las provincias del PDF oficial.
- **Secciones:** hero con dial de foróptero → El reto (cifras con contador) → El programa (línea de tiempo + "El programa incluye") → Beneficios (bento) → Pausa 20·20·20 (con pausa guiada de 20 s) → Clientes (marquesina con botón Pausar; en celular, lista quieta) → Quiénes somos / Experiencia → +500 aros (lupa interactiva) → Variedad de aros (seguridad primero, por el público empresarial) → Asesor de rostro (6 formas que se transforman, con botón Pausar/Reanudar) → Acompañamiento (chat con mensajes reales de pacientes; el campo de mensaje abre el WhatsApp del programa) → 9 sucursales → Agendar (formulario que arma el mensaje de WhatsApp) → Cierre. Hay botones "Agendar una jornada" en el hero, Beneficios, Pausa, Clientes y Acompañamiento.
- **Pruebas que deben seguir pasando:** sin desborde horizontal en 375/768/1280/1440; sin errores de consola; el alto de las secciones no cambia mientras corren los contadores (si cambia, el salto por ancla queda corrido); `prefers-reduced-motion` muestra todo quieto y con los valores finales.

### 8. `sucursal/<slug>.html` — Perfil de cada sucursal (la página del QR)
**Estado (2026-12-05):** creadas las 9. Página tipo perfil (portada, avatar con anillo dorado, estado "Abierto ahora", acciones rápidas), **sin menú ni pie a propósito** (pedido del usuario): se llega por un QR impreso. Oscura negro/dorado, pensada para el celular; en escritorio, perfil fijo a la izquierda y secciones a la derecha.

- **Secciones:** portada + perfil (WhatsApp · Cómo llegar · Reseña · Guardar contacto, y Compartir arriba) → promoción (texto oficial) → aviso opcional (Westland: "¡Nos mudamos!") → Cómo llegar (vista previa del mapa que carga el de Google solo al tocarla + "Llega a / Al llegar" + Google Maps y Waze; en Albrook, enlace a la otra sucursal de Albrook) → Horario (hoy resaltado; aviso de fechas festivas del 15 dic al 1 ene; el 24, 25, 31 dic y 1 ene dice "Horario especial por fiestas") → Escríbenos (número, copiar, mensajes rápidos a WhatsApp, guardar contacto `.vcf`) → Reseña en Google (tarjeta destacada: borde dorado, "¿Cómo te atendimos?", 5 estrellas grandes, botón "Escribir mi reseña" y 3 pasos) → Fotos (si la sucursal tiene `fotos`) → Servicios (+ "Lo especial" si tiene `especial`) → Pagos → Redes → Otras sucursales. Barra fija abajo (WhatsApp + Cómo llegar) que aparece al bajar: hace de botón flotante de WhatsApp en estas páginas.
- **Botón de reseña (2026-12-05):** debajo de las 3 acciones rápidas (WhatsApp · Cómo llegar · Guardar), un botón ancho "Déjanos tu reseña · Califícanos en Google" (`.sp-rate`: borde dorado que gira, brillo, estrellas). Abre el link de reseña si la sucursal tiene `resena`/`placeId`; si no, baja a la tarjeta de reseña.
- **Velocidad (pedido del usuario: "que sean muy rápidas"):** la página pesa ~140 KB en total (Lighthouse celular: 99-100). **No volver a poner el iframe de Google Maps fijo:** pesa varias veces más que toda la página y se bajaba en cada visita. Ahora hay una vista previa liviana (`.sp-map__ver`, sin JS es un enlace a Google Maps) y `js/sucursal.js` crea el iframe solo al tocarla. La portada usa una versión liviana: `images/hero/sucursal-portada.webp` (1200 px, 24 KB) para las sucursales sin fotos, o el campo `portada` (Costa del Este: `costa-del-este-portada.webp`); el JSON-LD sigue usando la foto original. Las dos fuentes se precargan (sin precarga la primera pintura pasaba de 0,8 a 1,4 s). Reglas de especulación (prerender "moderate", sin los `.vcf`) dejan lista otra sucursal al apuntar o tocar su enlace.
- **No se editan a mano.** La fuente es `js/sucursales.js` (campos del perfil documentados arriba del archivo: `slug`, `zona`, `lugar`, `destino`, `horas`, `fechas`, `feriados`, `resena`, `aviso`, `especial`, `whatsappCentral`, `fotos`, `portada`, `doctor`). Después de cambiar algo: `node herramientas/generar-sucursales.js` (regenera las 9 páginas, los 9 `.vcf` y el bloque de perfiles de `sitemap.xml`). Estilos en `css/sucursal.css` y lógica en `js/sucursal.js` (prefijo `sp-`). Probar otra hora: `?hora=2026-12-24T18:30`.
- **QR:** apuntan al enlace corto `https://visualpointopticas.com/s/<slug>`, que `vercel.json` redirige (307) a `/sucursal/<slug>?utm_source=qr&utm_medium=impreso&utm_campaign=sucursal`. Si la página cambia, los QR impresos siguen sirviendo: solo se cambia la redirección. **No cambiar un `slug` después de imprimir sus QR, no quitar la regla `/s/:slug` de `vercel.json` y no borrar `s/<slug>.html`.** Respaldo: el generador crea `s/<slug>.html` (noindex, redirige con meta refresh + JS al perfil con los mismos `utm`); en Vercel nunca se usa porque manda la redirección, pero si el dominio estuviera en un hosting sin `vercel.json` (GitHub Pages) el QR igual llega al perfil (probado 9/9). Actualizar el resto del sitio no afecta los QR. Archivos en `herramientas/qr-sucursales/<slug>.svg` (vector) y `.png` (2048 px), negro sobre blanco con corrección H y los lentes dorados al centro (verificados con un lector: 27/27). Regenerar: `npm install --no-save qrcode && node herramientas/qr-sucursales.js`.
- **Doctora/doctor en jefe (`doctor`, 2026-12-07; pedido del usuario: "sorpréndeme"):** `doctor: { nombre: 'Dra. …' o 'Dr. …', cargo, foto }` en `js/sucursales.js`. En el perfil sale una tarjeta `aside.sp-doc`: retrato en arco (la forma del arco del logo) con marco dorado, halo, un destello que lo cruza al aparecer, sello giratorio "DOCTORA EN JEFE · VISUAL POINT PANAMÁ" con los lentes al centro, el nombre sobre la foto y el botón "Agenda tu examen con la doctora" (WhatsApp de la sucursal con "…agendar un examen visual con la Dra. … en la sucursal de …"). **Orden:** en celular va justo después de la promoción (antes de Cómo llegar); de 600 a 1279 px, foto a la izquierda y nombre al lado (en escritorio, arriba de las secciones); **desde 1280 px, tercera columna fija** a la derecha (`.sp-layout--doc`). Si "Dra."/"Dr." no van al inicio del nombre, dice "Optometrista en jefe". También aparece en la tarjeta de la sucursal en `sucursales.html` (foto en círculo dorado + nombre) y en el JSON-LD del perfil (`employee`). **Fotos:** en `images/equipo/<slug>-<nombre>-480.webp`, `-720.webp` (3:4) y `-cara.webp` (160×160); el generador se niega si falta alguna. Al fondo blanco de estudio se le dio un tono marfil cálido con el arco dorado detrás de la cabeza (multiplicando un degradado, así la persona no cambia); hacer lo mismo con las fotos nuevas para que se vean iguales. Hoy solo David: **Dra. Silvia Suira G.**, Optometrista (nombre tal como está bordado en la bata; confirmar con el usuario si se escribe distinto).
- **Horario especial por fecha (`fechas`, 2026-12-07):** `fechas: [{ dia: 'AAAA-MM-DD', horas: 'HH:MM-HH:MM' o null (cerrado), motivo }]` en `js/sucursales.js` manda sobre el horario semanal ese día en el estado en vivo del perfil, del directorio y de `/ig` ("Abierto ahora · cierra a las 7 p.m." y, debajo, en dorado, "✦ Horario especial · Día de la Madre", con el `motivo`), sale en el JSON-LD (`validFrom`/`validThrough`) y como nota bajo la tabla de horario del perfil, que se oculta sola cuando la fecha pasa. Hoy: Westland, martes 8 dic 2026 (Día de la Madre), 11:00-19:00, de su ficha de Google.
- **Links de Google por sucursal (2026-12-07: 8 de 9; falta Albrook Pasillo del Dinosaurio):** el usuario **no maneja** los Perfiles de Negocio de Google, pero pasó para cada sucursal el link de reseña (`g.page/r/…/review`, en `resena`) y el de su ficha en Google Maps (link de "Compartir": `maps.app.goo.gl`, `g.co/kgs` o `share.google`, en `maps`). Ya están El Dorado, Altaplaza, Albrook Pasillo Central, Los Pueblos, Westland, Los Andes, David y Costa del Este (su link de reseña pasó de `…UECE` a `…UEAE`: es el mismo negocio). El par que llegó como "Albrook" es de la del **Pasillo Central** (confirmado por el usuario). **Albrook Pasillo del Dinosaurio no tiene links todavía:** no copiarle los del Pasillo Central (son otra ficha de Google; el generador lo rechaza); sin ellos, su botón de reseña baja a la tarjeta y esta abre la búsqueda en Google Maps. Los 8 links de reseña apuntan a 8 negocios distintos de Google (se decodificó el ID de cada uno); desde este entorno no se pueden abrir, así que el usuario confirma en su celular que cada uno abre la sucursal correcta. Con `maps`, el botón "Google Maps" del perfil, la vista previa del mapa sin JS y el `hasMap` del JSON-LD (también en `sucursales.html`) abren la ficha; Waze y el mapa incrustado siguen usando `destino`. El generador se niega a seguir si un link de `maps` no es de "Compartir" de Google (o trae `?g_st=…`, que agrega WhatsApp) o si el mismo link de `resena`/`maps` está en dos sucursales. El link de reseña va en `resena` en `js/sucursales.js` (solo se aceptan links de Google: `g.page`, `search.google.com`, `google.com`, `goo.gl`) y se regenera: el botón Reseña del perfil lo abre directo. Si el link trae `placeid=` (los `search.google.com/local/writereview?placeid=…`), el generador usa ese ID como `placeId` sin copiarlo aparte; los `g.page/r/…` no lo traen (abrir el link una vez y copiar la dirección final, que sí lo trae, o buscarlo en "Place ID Finder"). Leer la calificación pública de Google no requiere manejar el perfil: basta el `placeId` + la clave de abajo.
- **Reseñas de Google (PENDIENTE de datos, el código ya está):** cada perfil muestra la calificación real de Google (chip con estrellas bajo el nombre) y un bloque "Reseñas en Google" con la nota, el total y hasta 5 reseñas deslizables, **solo cuando la sucursal tiene `placeId`**. Sin `placeId` (hoy las 9) no se muestra nada de eso, ni datos de ejemplo: nunca inventar calificaciones ni reseñas. Para activarlo:
  1. Crear/reclamar el Perfil de Negocio de Google de la sucursal.
  2. Buscar su Place ID (Google "Place ID Finder", o el perfil) y ponerlo en `placeId` en `js/sucursales.js`; correr `node herramientas/generar-sucursales.js` (lo copia a `api/_lugares.json`). Con `placeId`, el botón Reseña abre directo el formulario de reseña (`search.google.com/local/writereview?placeid=…`) y "Cómo llegar" apunta al lugar exacto. Si se tiene el enlace corto de "Pedir reseñas" (`https://g.page/r/…/review`), va en `resena` y tiene prioridad.
  3. Una sola vez: en Google Cloud activar **Places API (New)**, crear una clave (restringida a esa API) y guardarla en Vercel como variable de entorno **`GOOGLE_PLACES_KEY`** (Production). Redeploy.
  - `api/resenas.js` (función de Vercel, `/api/resenas?s=<slug>`) consulta Google con la clave en el servidor, solo para sucursales conocidas, y se guarda 12 h en la CDN (~2 consultas por sucursal al día). La nota y el total son los de Google sin filtro; como tarjetas solo se muestran reseñas de 4-5 estrellas con texto (máx. 5, lo que da Google). Si la función falla o falta la clave, el perfil simplemente no muestra el bloque.
  - Todas las estrellas del botón de reseña llevan a Google: **no** filtrar a quienes darían pocas estrellas (Google lo prohíbe, "review gating").
- **Habladores de mostrador (con el QR):** `herramientas/habladores/habladores-4x6.pdf` (4×6 in) y `habladores-media-carta.pdf` (5,5×8,5 in), 9 páginas cada uno (una por sucursal), vectoriales, con 1/8 in (3,2 mm) de sangrado y TrimBox/BleedBox para la imprenta; vistas previas al corte en `herramientas/habladores/vista-previa/<slug>.jpg` (300 ppp). Diseño negro/dorado: logo, nombre de la sucursal, "Escanea con tu cámara" + QR (el mismo de `qr-sucursales/`, verificado 18/18 leyendo los PDF), enlace corto escrito, íconos (Reseñas, WhatsApp, Cómo llegar, Horario), invitación neutral a reseñar ("¿Cómo te atendimos? Déjanos tu reseña en Google") y la promoción oficial en la banda dorada. Regenerar (después de `qr-sucursales.js` si cambió una sucursal): `node herramientas/habladores-sucursales.js` (Playwright + `python3` con `pypdf`; el script se niega a generar si algo se sale del área segura o si un QR no apunta a su sucursal). Los íconos de los perfiles y de los habladores salen de `herramientas/iconos.js` (Lucide + Simple Icons).
- **SEO:** indexables, con canonical, JSON-LD `Optician` (horario, `parentOrganization`, `geo` solo en Costa del Este) + `BreadcrumbList`, y en el sitemap. Las tarjetas de `sucursales.html` son enlaces a su perfil (sección 5) y su JSON-LD lleva el `url` de cada perfil.

### 9. `ig.html` — Página de links (estilo Linktree, para la bio de Instagram)
**Estado (2026-12-07):** creada a pedido del usuario ("una página estilo Linktree, pero de nosotros") y rediseñada el mismo día ("puede ser mejor el diseño y los iconos que no sean tan genericos"). Dirección: **`visualpointopticas.com/ig`** (es la que va en la bio de Instagram). **Corta a propósito** (pedido del usuario: va escrita en el perfil, así que no lleva QR); se cambia en la constante `RUTA_LINKS` del generador. `/links` (la primera dirección) redirige a `/ig` desde `vercel.json`: no quitar esa regla por si alguien ya la copió. Oscura negro/dorado como los perfiles de sucursal, una sola columna pensada para el celular (máx. 540 px en escritorio), **sin menú ni pie del sitio a propósito** (como un Linktree).

- **Contenido (todo real, nada inventado), de arriba abajo:**
  - **Portada:** foto `images/hero/sucursal-portada.webp` (la misma liviana de los perfiles) + avatar con el logo y anillo dorado montado sobre la foto, "Ópticas / Visual Point Panamá", bio corta, "X de 9 sucursales abiertas ahora" (en vivo, hora de Panamá; en días de horario especial dice "Horario especial por fiestas") e íconos de Instagram, Facebook, WhatsApp y correo. Botón Compartir arriba a la derecha.
  - **Promoción:** texto oficial, botón al WhatsApp central con el mensaje de la promo del inicio.
  - **WhatsApp central** destacado (tarjeta con borde dorado que gira; "Atención general · +507 6040-2663").
  - **Mosaico 2×2 con íconos propios:** Agenda tu examen visual (WhatsApp), Encuentra tu sucursal (`/sucursales`), Tecnología en cristales (`/servicios`), Programa Empresarial (`/corporativo`, "sin costo para la empresa"). Debajo, la fila "Visita nuestra web".
  - **Nuestras sucursales:** las 9 agrupadas por zona (Ciudad de Panamá / Panamá Oeste / Chiriquí, de `REGIONES`/`region()`), en el orden de `ORDEN_DIRECTORIO` y con el mismo número del directorio en un pin dorado. Cada fila lleva a su perfil `sucursal/<slug>`, tiene su botón de WhatsApp directo y su estado en vivo ("Abierto · hasta las 7 p.m."). Enlace "Ver mapa" a `/sucursales`.
  - **"¿Cómo te atendimos?":** un botón por sucursal a su link de reseña de Google (`resena`); las dos de Albrook llevan su pasillo debajo ("Pasillo Central" / "Pasillo del Dinosaurio"). Si una sucursal no tiene link todavía (hoy Albrook Dinosaurio), su botón lleva a la tarjeta de reseña de su perfil.
  - **Pie** con el logo.
- **Íconos propios (no genéricos):** el mosaico, la fila de la web, el correo y el destello de la promo usan los íconos de `VP` en `herramientas/iconos.js` (dibujados para la marca, 48×48, trazo marfil con detalles dorados: calendario con ojo, pin con lentes, cristal con tinte y rayos, edificio con lentes, ventana con el arco del logo, sobre). Van incrustados (no en el sprite) para poder animarlos: se mueven al pasar el mouse y, en el celular, una vez cuando el mosaico aparece en pantalla (`js/links.js` le pone `is-visto`). Las marcas (Instagram, Facebook, WhatsApp, Google) siguen siendo las oficiales de Simple Icons.
- **No se edita a mano:** la escribe `node herramientas/generar-sucursales.js` (función `paginaLinks()`; los 4 del mosaico están en la lista `TILES` de esa función). Las sucursales, sus WhatsApp y links de reseña salen de `js/sucursales.js`, así que al cargar un dato nuevo (p. ej. el link de reseña de Albrook Dinosaurio) se actualiza sola al regenerar. Estilos en `css/links.css` y lógica en `js/links.js` (prefijo `lk-`). Probar otra hora: `?hora=2026-12-24T18:30`.
- **WhatsApp flotante:** aparece cuando el WhatsApp central destacado ya no se ve (con JS empieza oculto desde la primera pintura gracias a la clase `lk-js` en `<html>`; sin JS se ve siempre).
- **Velocidad:** ~135 KB en total, Lighthouse celular 100 (accesibilidad y buenas prácticas 100; LCP: la foto de portada, precargada con `fetchpriority="high"`). El título, la bio y la promo entran solo con movimiento, **sin fundido desde transparente**: si se les vuelve a poner `opacity: 0` en la animación de entrada, Lighthouse no encuentra el LCP (marca 0).
- **SEO:** `noindex, follow` y fuera del sitemap a propósito (repite links de otras páginas; no debe competir con el inicio en Google). Canonical a `/ig` (el botón Compartir copia esa dirección).
- **Pruebas que deben seguir pasando:** sin desborde en 320/375/768/1024/1280/1440; 9 filas con perfil y WhatsApp de su sucursal, agrupadas en 3 zonas; 9 botones de reseña distintos y las dos de Albrook distinguibles; los 4 del mosaico con su ícono propio y destino correcto; flotante oculto arriba y visible al bajar; compartir copia el link; sin JS se ven los links y el flotante; sin errores de consola; todo lo que se toca mide al menos 44 px.

---

## 📍 DATOS COMPLETOS DE LAS 9 SUCURSALES

```javascript
const sucursales = [
  {
    nombre: "Súpercentro El Dorado",
    descripcion: "Piso 1, frente a las escaleras mecánicas del cine. Sector nuevo",
    horario: {
      lunesASabado: "10:00 a.m - 7:00 p.m",
      domingos: "11:00 a.m - 6:00 p.m"
    },
    whatsapp: "50768031895"
  },
  {
    nombre: "Altaplaza Mall",
    descripcion: "Planta baja, entre Swarovski y Félix.",
    horario: {
      lunesASabado: "11:00 a.m - 8:00 p.m",
      domingosFeriados: "11:00 a.m - 7:00 p.m"
    },
    whatsapp: "50761078544"
  },
  {
    nombre: "Albrook Mall — Pasillo Central",
    descripcion: "Pasillo central, segundo piso, frente a Zara.",
    horario: {
      lunesASabado: "10:00 a.m - 7:00 p.m",
      domingosFeriados: "11:00 a.m - 6:00 p.m"
    },
    whatsapp: "50760911977"  // Albrook #1
  },
  {
    nombre: "Los Pueblos",
    descripcion: "Estamos entre el Súper 99 y Credichips.",
    horario: {
      lunesASabado: "9:00 a.m - 6:00 p.m",
      domingos: "Cerrado"
    },
    whatsapp: "50761119098"
  },
  {
    nombre: "Westland Mall",  // antes "Costa Verde" (La Chorrera); se mudó el 29 ago 2026
    descripcion: "Entrada 1, pasillo amarillo, al lado de la panadería Mambo, frente a Caja de Ahorros.",
    // Local PB-G12, Vista Alegre, Arraiján, Panamá Oeste (Aviso de Operación de VPP Costa Verde, S.A.)
    horario: {                // de su ficha de Google (usuario, 2026-12-07)
      lunesAViernes: "11:00 a.m - 7:30 p.m",
      sabado: "10:00 a.m - 7:30 p.m",
      domingo: "11:00 a.m - 7:30 p.m",
      especial: "Martes 8 dic 2026 (Día de la Madre): 11:00 a.m - 7:00 p.m"  // campo `fechas`
    },
    whatsapp: "50761495296"   // el mismo de Costa Verde (confirmado por el usuario, 2026-12-07)
  },
  {
    nombre: "Los Andes",
    descripcion: "Frente a la salida de la estación del metro",
    horario: {
      lunesASabado: "9:30 a.m - 6:00 p.m",
      domingos: "Cerrado"
    },
    whatsapp: "50761346538"
  },
  {
    nombre: "David, Chiriquí",
    descripcion: "Calle José Linton Navarro, al lado del Hotel Ciudad de David, frente a plaza Oteima.",
    horario: {
      lunesAViernes: "9:00 a.m - 6:00 p.m",
      sabado: "9:00 a.m - 3:00 p.m",
      domingo: "Cerrado"
    },
    whatsapp: "50760735877"
  },
  {
    nombre: "Albrook Mall — Pasillo del Dinosaurio",
    descripcion: "Estamos por el pasillo Dinosaurio.",
    horario: {
      lunesASabado: "10:00 a.m - 7:00 p.m",
      domingosFeriados: "11:00 a.m - 6:00 p.m"
    },
    whatsapp: "50764254433"  // Albrook #2
  },
  {
    nombre: "Costa del Este",
    // Local a pie de calle (edificio con letrero propio), abierto desde oct 2026. Correo: vppcostadeleste@gmail.com
    descripcion: "Green Plaza, Av. Centenario, frente a Leonardo Pizza.",
    horario: {                // confirmado por el usuario el 2026-12-05
      lunesAViernes: "9:00 a.m - 7:00 p.m",
      sabado: "9:00 a.m - 5:00 p.m",
      domingo: "Cerrado"      // el usuario no mencionó el domingo: se puso cerrado (confirmar)
    },
    whatsapp: "50760964657"  // su WhatsApp propio desde el 2026-12-07: es el número que antes era el central
    // Ubicación (de la invitación de inauguración, 20 oct 2026): 9.015088, -79.476425
    // Google Maps: https://maps.app.goo.gl/pAk8LXnZUUqg3zVq5 (invitación); ficha de Google que pasó el usuario el 2026-12-07: https://share.google/4UaJ4JlNClGcEzZOh
  }
];
```

**⚠️ Nota:** Albrook Mall tiene DOS sucursales distintas. Mostrarlas separadas y claramente diferenciadas.

**⚠️ Nota:** Costa Verde ya no existe como sucursal: se mudó a **Westland Mall** (Arraiján) el 29 de agosto de 2026, con el mismo equipo y la misma sociedad (VPP Costa Verde, S.A.). En el sitio aparece como "Westland Mall" con el badge "Antes en Costa Verde". No volver a poner "Costa Verde" ni "La Chorrera" como ubicación.

**Estado (2026-12-02, fotos y direcciones):** las direcciones salen de la lista oficial de sucursales que pasó el usuario (Costa del Este: "Green Plaza, Av. Centenario, frente a Leonardo Pizza"; Albrook #1: "Segundo piso, frente a Zara"). Esa misma lista pone a Westland "Entre Do It y Banco General", pero es un error de la pieza (es la referencia vieja de Costa Verde). **Confirmado por el usuario:** la referencia correcta de Westland es la de los posts del traslado, "Entrada 1, pasillo amarillo, al lado de la panadería Mambo, frente a Caja de Ahorros". No usar "Do It / Banco General" para Westland.

**Fotos reales de sucursales:** una sucursal con `fotos: [{src, alt}]` en `js/sucursales.js` muestra en el directorio de `sucursales.html` su primera foto (si va primera en `ORDEN_DIRECTORIO`, la tarjeta ocupa la fila completa con la foto a la izquierda desde 600 px) y en su perfil la galería completa. Hoy solo Costa del Este tiene fotos (`images/sucursales/costa-del-este-1..5.webp`, recortadas a 4:3, 960×720, <80KB, sacadas de la sesión profesional en la carpeta "Fotos CDE" del Drive). Para otra sucursal: mismo recorte y peso, y agregar `fotos`.

**Estado (2026-12-02):** Costa Verde → Westland Mall actualizado en todo el sitio (el pin es aproximado: 8.9295, -79.6975, en `js/main.js` para el mapa del inicio y en `coords` de `js/sucursales.js` para el de sucursales; verificar). Westland quedó sin horario en el JSON-LD hasta confirmarlo. **Actualizado el 2026-12-07:** ya tiene horario (de su ficha de Google) en el perfil, el directorio, `/ig` y el JSON-LD.

**Estado (2026-12-02, antes):** el sitio pasó de 8 a 9 sucursales. Costa del Este ya aparece en `js/sucursales.js` (tarjeta con badge "¡Nueva!"), el mapa Leaflet de `js/main.js`, la lista del mapa en `index.html`, el selector del formulario de `contacto.html`, el JSON-LD de `sucursales.html` (con `geo` y `hasMap`, sin teléfono ni horario hasta confirmarlos), la presentación `presentacion-vpp.html` + su PDF, y la imagen `images/og/og-image.webp`. Faltan los datos marcados como PENDIENTE arriba; al recibirlos, actualizar `js/sucursales.js` (incluido el campo `horas` del perfil y, cuando exista su perfil de Google, `placeId`; regenerar con `node herramientas/generar-sucursales.js`), el JSON-LD de `sucursales.html` (agregar `telephone` y `openingHoursSpecification`), la tabla de WhatsApp de abajo y, si cambia la descripción, `index.html`, `js/main.js` y la diapositiva 06 de la presentación (regenerar el PDF con capturas a 1920×1080 ocultando `.rail,.fs-btn,.hint,.counter-fixed,.logo-chip`).

---

## 🎄 TEMA NAVIDEÑO AUTOMÁTICO

`js/navidad.js` (incluido con `defer` en todas las páginas públicas, también en los 9 perfiles `sucursal/<slug>` y en `/ig`, que lo traen desde el generador) activa una edición navideña **solo del 1 de diciembre al 6 de enero (Día de Reyes), hora de Panamá**, y se repite cada año sin tocar el código. Fuera de esas fechas no hace nada y ni siquiera carga `css/navidad.css`. Se optimizó en 3 rondas con jueces independientes (diseño de marca, ingeniería/accesibilidad, marketing en Panamá).

- **Paleta:** solo negro, dorado y blanco cálido (sin rojo/verde). No toca el texto de la promoción.
- **Decoración:** guirnalda de luces bajo el menú (solo arriba; al bajar, el borde del menú se vuelve una línea de micro-luces), destellos dorados de 4 puntas solo en secciones oscuras y lejos del texto (nada de "nieve": parecía polvo/moscas volantes, mala señal para una óptica), instalación colgante de esferas de vidrio dorado + estrella + cortina de micro-luces en cada hero, brillo en la barra de promoción, destello en los títulos de sección, guirnalda en el CTA final.
- **Más detalle (2026-12-07, pedido del usuario: "más diseño y más detalles, manteniendo la rapidez"):** la guirnalda lleva colgantes (destellos y perlas doradas) entre cada tramo; la instalación del hero suma unas gafas doradas colgantes (la pieza de la óptica) y una gota de cristal; lazo de regalo con cinta en diagonal en la esquina de la tarjeta de la promoción (dorado en el inicio, negro satinado en perfiles y `/ig`; el texto de la promo no se toca); lazo dorado sobre el botón flotante de WhatsApp; guirnalda en el borde superior del pie. En los perfiles y en `/ig`: guirnalda, destellos e instalación colgante en la portada, estrella dorada sobre el avatar y una **tarjeta de temporada** (cinta y lazo, cuenta regresiva "Faltan N días para Navidad" / "…para el AÑO" y el saludo del día) que abre WhatsApp con el mensaje de regalo (en un perfil, al número de esa sucursal). Todo es SVG/CSS dentro de `js/navidad.js` y `css/navidad.css` (sin imágenes nuevas) y va en posición absoluta, así que no mueve el diseño: Lighthouse celular sigue en 100 en `/ig` y en los perfiles con la decoración puesta.
- **Anti-choques:** las piezas colgantes que tocarían texto (medido sobre las letras reales, nodo por nodo) se ocultan solas; probado en 6 páginas × 13 tamaños (320–1920 px) con 0 choques; el 2026-12-07, en 11 páginas (incluidos `/ig` y perfiles) × 10 tamaños, 0 choques, sin desborde ni errores. En celulares de menos de 360 px la cinta de la promo se achica.
- **Textos según la fecha** (`saludoDelDia()`): 1–7 dic "Regálale a mamá unos lentes de sol" (Día de las Madres en Panamá es el 8), 8 dic "¡Feliz Día de las Madres!", 9–23 "Estrena lentes estas fiestas", 24 "¡Feliz Nochebuena!", 25 "¡Feliz Navidad!", 26–30 "Recibe el AÑO con lentes nuevos", 31 "¡Feliz Año Nuevo!", 1–5 ene "¡Feliz AÑO!", 6 ene "¡Feliz Día de Reyes!". Corporativo tiene su propio saludo, de usted ("Cierre el año / Empiece el AÑO cuidando la visión de su equipo", al WhatsApp del programa) y su propio mensaje en el pie; en celular su hero lleva solo la guirnalda (las esferas taparían el dial). El saludo solo es enlace (WhatsApp) cuando invita a algo.
- **WhatsApp:** solo los enlaces genéricos (sin mensaje o "…sobre sus servicios", fuera del CTA de citas) llevan "Hola, ¡felices fiestas! Quisiera hacer una consulta.". Promo, sucursales, citas y Corporativo conservan sus mensajes.
- **Extras:** idea de regalo (lentes de sol) en la tarjeta "Aros y Lentes para Ti"; aviso "Fechas festivas" en Sucursales del 15 dic al 1 ene; mensaje en el pie ("Gracias por confiarnos tu visión en AÑO…"); corazón del pie en dorado.
- **Accesibilidad y rendimiento:** botón "Pausar animaciones navideñas" (pie + copia al inicio que aparece con el teclado, `aria-pressed`, recordado en localStorage), `prefers-reduced-motion` lo deja todo quieto, animaciones pausadas fuera de pantalla, decoración solo después de cargar el CSS.
- **Probar fuera de temporada:** `?navidad=1` (se recuerda en la pestaña), `?navidad=0` apagar, `?navidad=auto` volver a automático, `?navidad-fecha=2026-12-24` ver los textos de otro día.
- **Cambiar fechas:** constantes `INICIO` / `FIN` en `js/navidad.js`. Apagarlo para siempre: `ACTIVO = false`.

---

## 💳 VALE GENERAL (2026-12-11)

Las 9 sucursales aceptan **Vale General** (confirmado por el usuario). Es la tarjeta Visa prepagada de Vale General, S.A. (subsidiaria de Banco General) con la que muchas empresas dan el vale de alimentación a sus trabajadores; desde la Ley 165 de 2020 también sirve para servicios médicos, y la ley nombra a las ópticas entre los comercios habilitados. Lo que no se puede hacer: cobrar recargo o "descuento" por pagar con el vale.

- **Piezas de redes (publicación orgánica):** `herramientas/vale-general/vale-general-post.jpg` (1080×1350) y `vale-general-historia.jpg` (1080×1920). **Diseño actual (ronda 4, 2026-12-11):** el usuario rechazó la versión amarilla y después la marfil con el "Sí." gigante ("quiero diseños más elaborados y llamativos… hasta que no consigas una nota mínima de 8.5 no pares de optimizar"). Se iteró con cuatro jueces (estrategia viral, dirección de arte, la mirada del cliente, claridad/cumplimiento) hasta que **todos** dieron 8.5 o más: publicación 8.7 / 8.6 / 8.6 / 8.8; historia 8.6 / 8.5 / 8.5 / 8.8 (al publicar la historia, el sticker de enlace a visualpointopticas.com/ig va en la franja libre de abajo, hacia y ≈ 1680-1800, no encima del logo). **Ronda 5 (2026-12-11, pedido del usuario):** "los detalles del marcador con el color amarillo de la marca, como para que se sienta que es de Visual Point", el logo con el arco en amarillo y, si no era relevante, sin la marca en el aro ("mejor no nos compliquemos"): círculo, subrayado y **detalles** del marcador pasaron del dorado champaña al amarillo del arco del logo oficial (**`#F4E01F`**, el mismo de `images/logo/logo-lb-trp.svg` y del PNG oficial), el logo va como es (letras blancas, arco y punto de la i en amarillo; ya no se fuerza a blanco) y se quitó B&A. **Ronda 6:** con el marcador entero en amarillo los jueces bajaron la dirección de arte a 8.3 (era la mancha más grande, se llevaba la mirada y en la sombra se veía verde oliva); ahora el cuerpo es **negro mate** y en amarillo van solo la punta, un anillo junto a la punta y la banda del extremo (que es lo que el usuario pidió al pie de la letra: "los detalles del marcador"). Notas de la ronda 6: publicación 8.8 / 8.7 / 8.7 / 9.0 e historia 8.7 / 8.6 / 8.6 / 8.9 (estrategia, dirección de arte, cliente, claridad). Después se pulió lo que los jueces dejaron como "sería bueno": un filo de luz en el borde de arriba del cuerpo negro (`FILO_MARCADOR`) para que no se pierda sobre la piedra, el borde de abajo neutro (sin el filo café del dorado viejo) y los tramos del círculo que caían en la sombra del aro también en amarillo. Notas de la ronda 7: publicación 8.8 / 8.7 / 8.7 / 9.0; historia 8.7 / 8.6 / 8.6 / 9.0. **Rondas 8 y 9 (2026-12-11, pedido del usuario: "quiero que se vea la tarjeta completa" y, después, "esa tarjeta casi no me gusta, mira si hay una mejor"):** la tarjeta va entera sobre la billetera; con la imagen oficial que trae datos de muestra dos jueces bajaron a 8.1-8.2 (se leía "4946 1234…" y "Juan A. Pérez González"), así que se cambió por la imagen oficial sin datos (ver "Tarjeta real"). **Notas finales (ronda 9, las de esta versión):** publicación 8.9 / 8.7 / 8.7 / 9.0; historia 8.8 / 8.6 / 8.7 / 9.0 (estrategia, dirección de arte, cliente, claridad). Ninguno pidió más cambios. Foto cenital sobre piedra negra: titular "**Tu Vale General / no es solo para el súper.**" (subrayado de marcador amarillo bajo "no es solo"), línea de apoyo "**Úsalo en tus lentes** en las 9 sucursales de Ópticas Visual Point Panamá.", una libreta con la lista del súper tachada (arroz, café, porotos, plátanos, leche) que se ve **borrosa, como sin lentes**, y un aro negro sin marca encima: a través de los cristales se ve nítido "leche" y, en el derecho, "**lentes nuevos**" con un círculo de marcador amarillo. Al lado, el marcador destapado (negro con detalles amarillos) y una billetera con la tarjeta real encima, completa. Logo de Visual Point abajo a la derecha. Paleta: negro, marfil y el amarillo del logo solo en esos detalles (punta, anillo y extremo del marcador, círculo, subrayado, arco); no volver al fondo amarillo ni pintar el marcador entero.
- **Cómo se arma:** `node herramientas/vale-general.js` (Playwright + `python3` con `opencv-python-headless` y `numpy`; otro intérprete con `PYTHON=…`). La foto la arma `herramientas/vale-general-foto.py` desde `escena-post.jpg` / `escena-historia.jpg` (escenas generadas con ElevenLabs, Nano Banana 3, con una tarjeta **verde de croma** en la billetera): rellena el verde con cuero y apoya encima la tarjeta real completa, quita la tapa del marcador, lo pasa a negro mate con los detalles en el amarillo del logo (tramos en `DETALLES`, en fracción del largo desde la punta), levanta las sombras del cuero, pasa el círculo de marcador al mismo amarillo (separa la tinta del papel por su color: la letra azul y los renglones no se tocan, los restos débiles de tinta dorada vuelven a papel y las islas chicas se descartan; en la sombra el amarillo se va a ámbar, no a oliva; el tramo de arriba, que cae en la sombra del aro y casi no tiene color, se sigue columna por columna a ±9 px de la guía `arco` y se repasa en amarillo) y hace el truco del lente (desenfoque sigma 3,2 fuera de los cristales: las palabras "casi se leen", a pedido de los jueces). Las medidas (cristales, tapa, libreta, círculo, guía del arco) están en `FORMATOS` de ese script, en px de cada escena: si se cambia una escena, hay que volver a medirlas. El generador se niega a escribir si la tarjeta quedaría agrandada o no taparía el verde (más del 3 % sin tapar), si un texto se sale del área segura (en la publicación, x 56–1024 por la cuadrícula 3:4 del perfil; en la historia, libres los 250 px de arriba y todo lo que está debajo de y = 1610) o si el texto pisa la libreta o la billetera (y la foto, si no encuentra el círculo de marcador completo, si no puede seguir su tramo de arriba o si el marcador no mide lo esperado). Los jueces pidieron no bajar la línea de apoyo de 34 px ni del 90 % de opacidad.
- **Tarjeta real:** `tarjeta-vale-general.jpg` es la imagen oficial de la tarjeta **sin datos** tal cual la publica valegeneral.com (`wp-content/uploads/2018/05/tarjeta-1.jpg`, 1148×764, sobre fondo blanco: el script solo le quita ese fondo; el blanco del logo y de VISA no se toca): estrella, "Vale General", chip, "Valid only in Panama", VISA vertical y las ondas. Antes se usó la otra imagen oficial (`tarjeta-vale-2.png`, 708×468), pero trae datos de muestra (4946 1234 5678 9012, "Juan A. Pérez González", fechas, RUC): con la tarjeta completa se leían, los jueces la bajaron y al usuario no le gustó ("esa tarjeta casi no me gusta, mira si hay una mejor"). No volver a esa. **No se retoca, no se agranda ni se le pasa a una IA** (ElevenLabs además la bloquea por derechos). **Se ve completa** (pedido del usuario, 2026-12-11: "quiero que se vea la tarjeta completa"; antes solo asomaba su franja de arriba desde el bolsillo): descansa sobre la billetera, a escala ≈0,32 (la necesaria para tapar el verde de croma con 9 px de margen; nunca más de 1), con el giro del verde (≈ -1,1° a -1,3°) y dos sombras hacia abajo a la derecha (la luz viene de arriba a la izquierda). Su contenido no se toca: solo recibe la luz de la escena (`LUZ_TARJETA`: factor de 0,89 arriba a la izquierda a 0,77 abajo a la derecha, igual en los tres canales; sin eso parecía iluminada por su cuenta y pegada encima), un filo de luz de 1 px en los bordes que miran a la luz (más fuerte en el izquierdo, `FILO_IZQUIERDA`, donde el azul marino casi se confunde con el cuero) y una oclusión corta en los de abajo y la derecha (que tenga grosor); los retoques del cuero la excluyen. Con la tarjeta completa, la confirmación con Vale General conviene que sea **por escrito** y que mencione que se muestra la tarjeta entera. Antes de publicar, conviene confirmar con el ejecutivo de Vale General que un comercio afiliado puede usar la imagen de la tarjeta en redes (la Ley 50 de 2003 pide exhibir el logo, pero el permiso para publicidad es aparte).
- **El aro:** lo generó la IA, sin marcas. En la ronda 4 llevaba el logo de B&A Eyewear (la marca propia de la óptica; logo en el Drive del usuario, `B&A.jpeg`) estampado en el cristal izquierdo, pero en la ronda 5 el usuario dijo que si no era relevante no se pusiera, y se quitó (además ensuciaba el cristal justo donde tiene que leerse el truco). Si alguna pieza futura lleva B&A, el usuario aclaró que tienen más de 500 diseños y sirve cualquiera con la marca. Las fotos de un aro negro que hay en el Drive ("fotos-en-crudo", IMG_1039–1042) **no son de B&A**: no usarlas como si lo fueran. No dibujar con IA tarjetas ni logos de Banco General/Vale General.
- **Lo que NO va en esta pieza:** la promo de los aros (junto al vale sugiere que se combinan, y no está confirmado) ni "compártelo/etiqueta" en el arte (Meta baja el alcance de esas imágenes; el pedido de compartir va en el texto). Tampoco más información: el usuario pidió "no pongas información innecesaria".
- **Texto sugerido para la publicación** (en párrafos cortos): "¿Tu Vale General es solo para el súper? No 👀 / También lo puedes usar en tus lentes, en cualquiera de nuestras 9 sucursales de Ópticas Visual Point Panamá. / 📍 ¿En qué zona estás? Cuéntanos en los comentarios y te decimos cuál te queda más cerca. / ¿Conoces a alguien con Vale General que no sabía esto? Pásale el dato 😉 / WhatsApp de cada sucursal: visualpointopticas.com/ig (link en la bio) / Vale General es una marca de Vale General, S.A. / #ValeGeneral #ÓpticaPanamá #VisualPointPanamá". Texto alternativo: "Lista del súper tachada: arroz, café, porotos, plátanos, leche. A través de unos lentes se lee 'lentes nuevos' encerrado en amarillo. Al lado, una tarjeta Vale General sobre una billetera. Texto: Tu Vale General no es solo para el súper. Úsalo en tus lentes en las 9 sucursales de Ópticas Visual Point Panamá." El aro es un modelo ilustrativo: no decir que ese modelo existe ni de qué material es.
- **No inventar:** no decir qué cubre exactamente (examen, cristales, aros, lentes de contacto) ni que la promo de los aros aplica pagando con el vale, hasta que el usuario lo confirme.

---

## 🔘 COMPONENTES GLOBALES

### Barra de promoción (encima del navbar, en todas las páginas)
```html
<div class="promo-bar">
  🎁 Lleva tus cristales y te regalamos los aros. Así de simple.
  <a href="contacto.html" class="promo-link">Quiero mis aros →</a>
</div>
```
- Fondo dorado `#F5C800`, texto negro, altura pequeña (~40px)

### Pantalla de carga (las gafas) — acortada el 2026-12-05
El usuario la quiere conservar ("es un detalle chévere"), pero corta: sale **solo la primera vez que se entra al sitio en la pestaña** (un `<script>` en el `<head>` de index, servicios, nosotros, contacto, productos, corporativo y 404 guarda `vp-intro` en `sessionStorage`; en las páginas siguientes pone `vp-sin-intro` en `<html>` y el CSS la oculta desde la primera pintura). Las gafas se dibujan en ~0,7 s y `js/main.js` la quita cuando la página está lista (mínimo 0,8 s, máximo 1,6 s; antes esperaba la carga completa + 1,5 s en cada página). Con "reducir movimiento" no sale. `sucursales.html` y los perfiles `sucursal/<slug>` no la llevan. `js/corporativo.js` espera la clase `loader-hidden` para la entrada del hero.

### Botón WhatsApp flotante (en todas las páginas)
```html
<a href="https://wa.me/50760402663?text=Hola,%20me%20interesa%20información%20sobre%20sus%20servicios"
   target="_blank" class="whatsapp-float">
  <i class="fab fa-whatsapp"></i>
</a>
```

### Footer
- Logo + descripción breve
- Links de navegación
- Lista de servicios
- Contacto completo
- Newsletter: campo email + botón "Suscribirme"
- Métodos de pago: Visa, MasterCard, AmEx, Diners, Discover, China Union Pay, JCB, PayPal
- Redes: Instagram + Facebook
- Copyright: © 2026 Visual Point Panamá

---

## 📁 ESTRUCTURA DE CARPETAS

```
vpp/
│
├── index.html
├── servicios.html
├── productos.html
├── nosotros.html
├── sucursales.html
├── contacto.html
├── CLAUDE.md
│
├── css/
│   ├── styles.css
│   ├── components.css
│   └── animations.css
│
├── js/
│   ├── main.js
│   ├── sucursales.js
│   └── menu.js
│
└── images/
    ├── logo/
    ├── hero/
    ├── servicios/
    ├── productos/
    ├── sucursales/
    └── icons/
```

---

## 🔧 TECNOLOGÍAS

| Tecnología | Para qué |
|---|---|
| HTML5 semántico | Estructura SEO |
| CSS3 con variables | Estilos y responsive |
| JavaScript ES6+ | Interactividad |
| AOS.js (CDN) | Animaciones al scroll |
| Google Fonts (CDN) | Montserrat + Open Sans |
| Font Awesome 6 (CDN) | Íconos |
| Unsplash CDN | Imágenes hero optimizadas y gratuitas |
| Google Maps Embed | Mapa de sucursales |

---

## 🔍 SEO

**Estado (2026-09-07):** `robots.txt` y `sitemap.xml` en la raíz. Todas las páginas públicas tienen `<link rel="canonical">` apuntando a `https://visualpointopticas.com/...`. `productos.html` (despublicada), `presentacion-vpp.html` (deck de ventas interno) y `programa-empresarial.html` (fuente del PDF del Programa Empresarial) están en `noindex` y excluidas del sitemap y de `robots.txt`. `sucursales.html` tiene un `@graph` de JSON-LD con las 9 sucursales individuales (horarios estructurados) además del `Optician` general — clave para búsquedas locales tipo "óptica cerca de mí" en Panamá. Meta descriptions ajustadas a ~150-156 caracteres.

**Estado (2026-12-03, PDF del Programa Empresarial):** `programa-empresarial.pdf` sí se puede rastrear: `robots.txt` bloquea solo `/programa-empresarial$` y `/programa-empresarial.html` (la fuente HTML), y `vercel.json` le pone al PDF el encabezado `Link: <https://visualpointopticas.com/corporativo>; rel="canonical"` (y un nombre de archivo limpio), para que Google le dé el crédito a `/corporativo` y no muestre el PDF como página aparte.

**Caché del navegador (`vercel.json`, 2026-12-05):** `/fonts/*` un año e `immutable` (si cambia una fuente, ponerle otro nombre de archivo), `/images/*` 7 días + `stale-while-revalidate` (si se reemplaza una imagen con el mismo nombre, usar un nombre nuevo o `?v=`, como `og-image.webp?v=2`), `/vendor/*` 30 días. HTML, CSS y JS se quedan con lo de Vercel (se revalidan en cada visita) para que los cambios se vean al instante.

**Pendiente fuera del código (decisivo para el posicionamiento local):** crear/reclamar un Perfil de Negocio de Google (Google Business Profile) por cada una de las 9 sucursales, con dirección exacta, categoría, fotos y reseñas — esto pesa más que el schema on-page para aparecer en el "local pack" de Google en Panamá.

```html
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="description" content="DESCRIPCIÓN ÚNICA — máximo 160 caracteres">
<meta name="keywords" content="óptica panamá, lentes, aros oftálmicos, examen visual, visual point panamá">
<meta name="robots" content="index, follow">
<meta property="og:type" content="website">
<meta property="og:title" content="TÍTULO | Ópticas Visual Point Panamá">
<meta property="og:description" content="DESCRIPCIÓN">
<meta property="og:image" content="images/hero/og-image.jpg">
<meta property="og:url" content="https://visualpointopticas.com">

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": "Ópticas Visual Point Panamá",
  "description": "Cadena de ópticas en Panamá con 9 sucursales. Exámenes visuales, tecnología en cristales, aros oftálmicos y de sol, lentes de contacto.",
  "url": "https://visualpointopticas.com",
  "telephone": "+50760402663",
  "email": "visualpointpanama@gmail.com",
  "numberOfLocations": 9,
  "address": { "@type": "PostalAddress", "addressCountry": "PA" },
  "sameAs": [
    "https://www.instagram.com/visualpointpanama",
    "https://www.facebook.com/VisualPointGroup"
  ]
}
</script>
<title>TÍTULO | Ópticas Visual Point Panamá</title>
```

---

## 📞 CONTACTO

```
Email:                        visualpointpanama@gmail.com
WhatsApp central:             +507 6040-2663 (usado en CTAs genéricos, formularios y el botón flotante; desde el 2026-12-07. El anterior, +507 6096-4657, ahora es de Costa del Este)
Instagram:                    @visualpointpanama
Facebook:                     VisualPointGroup
```

**Sin llamadas telefónicas:** a pedido del usuario (2026-09-08), se retiraron todos los números de llamada (`tel:`) del sitio. El único canal de contacto directo por teléfono es WhatsApp, con un número específico por sucursal:

| Sucursal | WhatsApp |
|---|---|
| Súpercentro El Dorado | +507 6803-1895 |
| Altaplaza Mall | +507 6107-8544 |
| Albrook Mall — Pasillo Central (Albrook #1) | +507 6091-1977 |
| Albrook Mall — Pasillo del Dinosaurio (Albrook #2) | +507 6425-4433 |
| Los Pueblos | +507 6111-9098 |
| Westland Mall (antes Costa Verde) | +507 6149-5296 (el mismo de Costa Verde, confirmado 2026-12-07) |
| Los Andes | +507 6134-6538 |
| David, Chiriquí | +507 6073-5877 |
| Costa del Este | +507 6096-4657 (antes era el central; pedido del usuario, 2026-12-07) |
| Central (contacto general, index, footer, flotante) | +507 6040-2663 (desde el 2026-12-07) |
| Programa Empresarial (`corporativo.html`, incluido su flotante) | +507 6030-7492 |

---

## 🚫 LO QUE NO HACER

- No cambiar el texto de la promoción
- No usar frameworks pesados
- No olvidar el WhatsApp flotante en ninguna página
- No descuidar móvil
- No confundir las dos sucursales de Albrook
- No volver a poner "Costa Verde": esa sucursal ahora es Westland Mall
- No usar colores fuera de la paleta negro/dorado

---

## ✅ CHECKLIST FINAL

- [ ] Barra de promoción en todas las páginas
- [ ] Hero impactante con imagen Unsplash optimizada
- [ ] Mobile first en todo
- [ ] Navbar hamburguesa en móvil
- [ ] WhatsApp flotante en todas las páginas
- [ ] 9 sucursales con datos correctos
- [ ] Albrook diferenciado en 2 locales
- [ ] Costa Verde reemplazada por Westland Mall en todo el sitio
- [ ] SEO completo en todas las páginas
- [ ] Schema markup en index.html
- [ ] Logo nítido
- [ ] Negro y dorado consistentes
- [ ] Mapa de sucursales funciona
- [ ] Formulario funciona
- [ ] Newsletter funciona
- [ ] Métodos de pago en footer
- [ ] Imágenes optimizadas
- [ ] Subido a GitHub: vpp
- [ ] Probado en Chrome, Safari, Firefox
- [ ] Probado en Android e iPhone

---

## 📝 NOTAS FINALES

- **Logo:** `Logo-Visual-Point-Y-300x104.png` — fondo transparente
- **Colores:** Negro `#1a1a1a` + Dorado `#F5C800` — toda la página gira aquí
- **Promoción:** "Lleva tus cristales y te regalamos los aros. Así de simple." — no modificar
- **Hero:** Usar imágenes de Unsplash CDN — gratuitas, rápidas, sin derechos
- **Transitions:** Marca específica de cristales — darle sección propia
- Fotos reales de sucursales llegarán después — dejar estructura lista
- Más tecnologías en cristales por confirmar — sección expandible
- Deploy al dominio: coordinar con quien maneja el dominio en la empresa

---

*Proyecto Visual Point Panamá | Repositorio: vpp | Desarrollador: Robert Castro | 2025*
