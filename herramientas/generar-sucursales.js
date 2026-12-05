#!/usr/bin/env node
/* ================================================
   Visual Point Panamá — generar-sucursales.js

   Genera la página de perfil de cada sucursal (la que abre
   el QR) a partir de los datos de js/sucursales.js:

     sucursal/<slug>.html   página (sin menú ni pie)
     sucursal/<slug>.vcf    contacto para "Guardar en el teléfono"
     sitemap.xml            bloque de las 9 páginas

   Uso:   node herramientas/generar-sucursales.js
   Sin dependencias: solo Node.
   Estilos: css/sucursal.css · Interacción: js/sucursal.js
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
const UI = {
  "map-pin": "<path d=\"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0\"/><circle cx=\"12\" cy=\"10\" r=\"3\"/>",
  "navigation": "<path d=\"M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z\"/>",
  "clock": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 6v6l4 2\"/>",
  "share-2": "<circle cx=\"18\" cy=\"5\" r=\"3\"/><circle cx=\"6\" cy=\"12\" r=\"3\"/><circle cx=\"18\" cy=\"19\" r=\"3\"/><line x1=\"8.59\" x2=\"15.42\" y1=\"13.51\" y2=\"17.49\"/><line x1=\"15.41\" x2=\"8.59\" y1=\"6.51\" y2=\"10.49\"/>",
  "star": "<path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z\"/>",
  "copy": "<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"/><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"/>",
  "user-plus": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><line x1=\"19\" x2=\"19\" y1=\"8\" y2=\"14\"/><line x1=\"22\" x2=\"16\" y1=\"11\" y2=\"11\"/>",
  "message-circle": "<path d=\"M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719\"/>",
  "chevron-right": "<path d=\"m9 18 6-6-6-6\"/>",
  "chevron-left": "<path d=\"m15 18-6-6 6-6\"/>",
  "glasses": "<circle cx=\"6\" cy=\"15\" r=\"4\"/><circle cx=\"18\" cy=\"15\" r=\"4\"/><path d=\"M14 15a2 2 0 0 0-2-2 2 2 0 0 0-2 2\"/><path d=\"M2.5 13 5 7c.7-1.3 1.4-2 3-2\"/><path d=\"M21.5 13 19 7c-.7-1.3-1.5-2-3-2\"/>",
  "scan-eye": "<path d=\"M3 7V5a2 2 0 0 1 2-2h2\"/><path d=\"M17 3h2a2 2 0 0 1 2 2v2\"/><path d=\"M21 17v2a2 2 0 0 1-2 2h-2\"/><path d=\"M7 21H5a2 2 0 0 1-2-2v-2\"/><circle cx=\"12\" cy=\"12\" r=\"1\"/><path d=\"M18.944 12.33a1 1 0 0 0 0-.66 7.5 7.5 0 0 0-13.888 0 1 1 0 0 0 0 .66 7.5 7.5 0 0 0 13.888 0\"/>",
  "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2\"/><path d=\"M12 20v2\"/><path d=\"m4.93 4.93 1.41 1.41\"/><path d=\"m17.66 17.66 1.41 1.41\"/><path d=\"M2 12h2\"/><path d=\"M20 12h2\"/><path d=\"m6.34 17.66-1.41 1.41\"/><path d=\"m19.07 4.93-1.41 1.41\"/>",
  "credit-card": "<rect width=\"20\" height=\"14\" x=\"2\" y=\"5\" rx=\"2\"/><line x1=\"2\" x2=\"22\" y1=\"10\" y2=\"10\"/><path d=\"M6 14h2\"/>",
  "wrench": "<path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z\"/>",
  "sparkles": "<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\"/><path d=\"M20 2v4\"/><path d=\"M22 4h-4\"/><circle cx=\"4\" cy=\"20\" r=\"2\"/>",
  "arrow-up-right": "<path d=\"M7 7h10v10\"/><path d=\"M7 17 17 7\"/>",
  "check": "<path d=\"M20 6 9 17l-5-5\"/>",
  "gift": "<path d=\"M12 7v14\"/><path d=\"M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8\"/><path d=\"M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5\"/><rect x=\"3\" y=\"7\" width=\"18\" height=\"4\" rx=\"1\"/>",
  "store": "<path d=\"M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5\"/><path d=\"M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244\"/><path d=\"M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05\"/>",
  "layers": "<path d=\"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z\"/><path d=\"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12\"/><path d=\"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17\"/>",
  "calendar-check": "<path d=\"M8 2v3\"/><path d=\"M16 2v3\"/><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M3 9h18\"/><path d=\"m9 15 2 2 4-4\"/>",
  "eye": "<path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>",
  "route": "<path d=\"M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15\"/><circle cx=\"18\" cy=\"19\" r=\"3\"/><circle cx=\"6\" cy=\"5\" r=\"3\"/>",
  "train-front": "<path d=\"M8 3.1V7a4 4 0 0 0 8 0V3.1\"/><path d=\"m9 15-1-1\"/><path d=\"m15 15 1-1\"/><path d=\"M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z\"/><path d=\"m8 19-2 3\"/><path d=\"m16 19 2 3\"/>",
  "building-2": "<path d=\"M10 12h4\"/><path d=\"M10 8h4\"/><path d=\"M14 21v-3a2 2 0 0 0-4 0v3\"/><path d=\"M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2\"/><path d=\"M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16\"/>",
  "map": "<path d=\"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z\"/><path d=\"M15 5.764v15\"/><path d=\"M9 3.236v15\"/>",
  "circle-dot": "<circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"12\" cy=\"12\" r=\"10\"/>",
  "sparkle": "<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\"/>",
  "arrow-right": "<path d=\"M5 12h14\"/><path d=\"m12 5 7 7-7 7\"/>",
  "info": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 16v-4\"/><path d=\"M12 8h.01\"/>",
};
const MARCAS = {
  whatsapp: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z",
  instagram: "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077",
  facebook: "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z",
  google: "M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z",
  waze: "M13.218 0C9.915 0 6.835 1.49 4.723 4.148c-1.515 1.913-2.31 4.272-2.31 6.706v1.739c0 .894-.62 1.738-1.862 1.813-.298.025-.547.224-.547.522-.05.82.82 2.31 2.012 3.502.82.844 1.788 1.515 2.832 2.036a3 3 0 0 0 2.955 3.528 2.966 2.966 0 0 0 2.931-2.385h2.509c.323 1.689 2.086 2.856 3.974 2.21 1.64-.546 2.36-2.409 1.763-3.924a12.84 12.84 0 0 0 1.838-1.465 10.73 10.73 0 0 0 3.18-7.65c0-2.882-1.118-5.589-3.155-7.625A10.899 10.899 0 0 0 13.218 0zm0 1.217c2.558 0 4.967.994 6.78 2.807a9.525 9.525 0 0 1 2.807 6.78A9.526 9.526 0 0 1 20 17.585a9.647 9.647 0 0 1-6.78 2.807h-2.46a3.008 3.008 0 0 0-2.93-2.41 3.03 3.03 0 0 0-2.534 1.367v.024a8.945 8.945 0 0 1-2.41-1.788c-.844-.844-1.316-1.614-1.515-2.11a2.858 2.858 0 0 0 1.441-.846 2.959 2.959 0 0 0 .795-2.036v-1.789c0-2.11.696-4.197 2.012-5.861 1.863-2.385 4.62-3.726 7.6-3.726zm-2.41 5.986a1.192 1.192 0 0 0-1.191 1.192 1.192 1.192 0 0 0 1.192 1.193A1.192 1.192 0 0 0 12 8.395a1.192 1.192 0 0 0-1.192-1.192zm7.204 0a1.192 1.192 0 0 0-1.192 1.192 1.192 1.192 0 0 0 1.192 1.193 1.192 1.192 0 0 0 1.192-1.193 1.192 1.192 0 0 0-1.192-1.192zm-7.377 4.769a.596.596 0 0 0-.546.845 4.813 4.813 0 0 0 4.346 2.757 4.77 4.77 0 0 0 4.347-2.757.596.596 0 0 0-.547-.845h-.025a.561.561 0 0 0-.521.348 3.59 3.59 0 0 1-3.254 2.061 3.591 3.591 0 0 1-3.254-2.061.64.64 0 0 0-.546-.348z",
};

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
  usados = new Set();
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
  const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.destino)}`;
  const waze = esCoord
    ? `https://waze.com/ul?ll=${s.destino}&navigate=yes`
    : `https://waze.com/ul?q=${encodeURIComponent(s.destino)}&navigate=yes`;
  const resena = s.resena || (/goo\.gl|google\.[a-z.]+\/maps\/place/.test(s.maps)
    ? s.maps
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Visual Point ' + nombreSeo + ' Panamá')}`);
  const resenaDirecta = !!s.resena;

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
        hasMap: /goo\.gl|maps/.test(s.maps) ? s.maps : gmaps,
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
        <p class="sp-zona">${ico('map-pin')}${esc(s.zona)}</p>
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
for (const s of sucursales) {
  fs.writeFileSync(path.join(dir, `${s.slug}.html`), pagina(s, sucursales));
  fs.writeFileSync(path.join(dir, `${s.slug}.vcf`), vcard(s));
  console.log(`✓ sucursal/${s.slug}  ${s.horas ? '' : '(horario por confirmar)'}${s.resena ? '' : ' (sin enlace de reseña)'}`);
}
actualizarSitemap(sucursales);
console.log(`✓ sitemap.xml (${sucursales.length} perfiles)`);
