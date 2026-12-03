#!/usr/bin/env python3
"""Pone metadatos y un marcador por página al PDF que exporta pdf-programa-empresarial.js.

Uso: python3 pdf-metadatos.py entrada.pdf salida.pdf '{"titulo": ..., "paginas": [...]}'
Conserva las etiquetas de accesibilidad (estructura) que genera Chromium.
"""
import json
import logging
import sys

from pypdf import PdfReader, PdfWriter

# El PDF de Chromium declara un /Size algo menor que su número de objetos: pypdf lo avisa, pero no es un error.
logging.getLogger('pypdf').setLevel(logging.ERROR)

entrada, salida, datos = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])

lector = PdfReader(entrada)
escritor = PdfWriter(clone_from=lector)
escritor.add_metadata({
    '/Title': datos['titulo'],
    '/Author': datos['autor'],
    '/Subject': datos['tema'],
    '/Keywords': datos['claves'],
    '/Creator': datos['creador'],
    '/Producer': lector.metadata.get('/Producer', ''),
})
for i, nombre in enumerate(datos['paginas']):
    escritor.add_outline_item('%02d · %s' % (i + 1, nombre), i)
escritor.write(salida)
