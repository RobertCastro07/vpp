/* ================================================
   Visual Point Panamá — /api/resenas?s=<slug>
   Función de Vercel: trae la calificación y las reseñas REALES
   de Google (Places API New) de una sucursal, para su página de
   perfil (sucursal/<slug>). La clave nunca llega al navegador.

   Necesita:
     · Variable de entorno GOOGLE_PLACES_KEY en Vercel
       (clave de Google Cloud con "Places API (New)" activada).
     · El placeId de la sucursal en js/sucursales.js; el generador
       (herramientas/generar-sucursales.js) lo copia a _lugares.json.

   Solo acepta sucursales conocidas (no sirve de proxy para otros
   lugares). Respuesta en caché del CDN 12 h para gastar pocas
   consultas: ~2 por sucursal al día.
================================================ */
'use strict';

const LUGARES = require('./_lugares.json');

const MIN_ESTRELLAS = 4;    // reseñas que se muestran como tarjetas (la calificación general es la real de Google, sin filtro)
const MAX_RESENAS = 5;      // Google devuelve como máximo 5
const CAMPOS = 'rating,userRatingCount,reviews,googleMapsUri';

module.exports = async function handler(req, res) {
  const slug = String((req.query && req.query.s) || '');
  const placeId = Object.prototype.hasOwnProperty.call(LUGARES, slug) ? LUGARES[slug] : '';
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'noindex');

  if (!placeId) {
    res.setHeader('Cache-Control', 'public, s-maxage=3600');
    return res.status(404).json({ error: 'sucursal-sin-placeId' });
  }
  const clave = process.env.GOOGLE_PLACES_KEY;
  if (!clave) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ error: 'falta-GOOGLE_PLACES_KEY' });
  }

  try {
    const r = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=es&regionCode=PA`,
      { headers: { 'X-Goog-Api-Key': clave, 'X-Goog-FieldMask': CAMPOS } }
    );
    if (!r.ok) {
      res.setHeader('Cache-Control', 'public, s-maxage=300');
      return res.status(502).json({ error: 'google', estado: r.status });
    }
    const lugar = await r.json();

    const resenas = (lugar.reviews || [])
      .map((rv) => {
        const t = rv.originalText || rv.text || {};
        const autor = rv.authorAttribution || {};
        return {
          estrellas: rv.rating || 0,
          texto: String(t.text || '').trim(),
          cuando: rv.relativePublishTimeDescription || '',
          autor: autor.displayName || 'Usuario de Google',
          autorUrl: autor.uri || '',
          foto: autor.photoUri || '',
          url: rv.googleMapsUri || '',
        };
      })
      .filter((rv) => rv.estrellas >= MIN_ESTRELLAS && rv.texto)
      .slice(0, MAX_RESENAS);

    res.setHeader('Cache-Control', 'public, s-maxage=43200, stale-while-revalidate=86400');
    return res.status(200).json({
      calificacion: typeof lugar.rating === 'number' ? lugar.rating : null,
      total: lugar.userRatingCount || 0,
      url: lugar.googleMapsUri || '',
      resenas,
    });
  } catch (e) {
    res.setHeader('Cache-Control', 'public, s-maxage=300');
    return res.status(502).json({ error: 'red' });
  }
};
