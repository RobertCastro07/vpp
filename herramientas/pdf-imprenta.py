#!/usr/bin/env python3
"""Une los PDF de una página que exporta habladores-sucursales.js en un solo PDF para la imprenta.

Uso: python3 pdf-imprenta.py salida.pdf '{"titulo": ..., "autor": ..., "tema": ..., "claves": ...,
                                          "sangrado_pt": 9, "pagina_pt": [306, 450], "paginas": [{"archivo": ..., "nombre": ...}]}'
A cada página le pone BleedBox (el pliego completo, con sangrado) y TrimBox (la línea de corte),
y al PDF sus metadatos y un marcador por página con el nombre de la sucursal.
"""
import json
import logging
import sys

from pypdf import PdfReader, PdfWriter
from pypdf.generic import RectangleObject

# Chromium declara un /Size algo menor que su número de objetos: pypdf lo avisa, pero no es un error.
logging.getLogger('pypdf').setLevel(logging.ERROR)

salida, datos = sys.argv[1], json.loads(sys.argv[2])
sangrado = datos['sangrado_pt']  # en puntos (9 pt = 1/8 in)

escritor = PdfWriter()
productor = ''
for i, hoja in enumerate(datos['paginas']):
    lector = PdfReader(hoja['archivo'])
    if len(lector.pages) != 1:
        sys.exit('%s: se esperaba 1 página y tiene %d' % (hoja['nombre'], len(lector.pages)))
    productor = lector.metadata.get('/Producer', '') if lector.metadata else ''
    pagina = escritor.add_page(lector.pages[0])
    x0, y0, x1, y1 = (float(v) for v in pagina.mediabox)
    ancho, alto = datos['pagina_pt']
    if abs((x1 - x0) - ancho) > 0.01 or abs((y1 - y0) - alto) > 0.01:
        sys.exit('%s: la página mide %.2f×%.2f pt y debía medir %s×%s' % (hoja['nombre'], x1 - x0, y1 - y0, ancho, alto))
    pagina.bleedbox = RectangleObject([x0, y0, x1, y1])
    pagina.trimbox = RectangleObject([x0 + sangrado, y0 + sangrado, x1 - sangrado, y1 - sangrado])
    escritor.add_outline_item('%02d · %s' % (i + 1, hoja['nombre']), i)

escritor.add_metadata({
    '/Title': datos['titulo'],
    '/Author': datos['autor'],
    '/Subject': datos['tema'],
    '/Keywords': datos['claves'],
    '/Creator': 'herramientas/habladores-sucursales.js',
    '/Producer': productor,
})
escritor.page_mode = '/UseOutlines'
escritor.write(salida)
