#!/usr/bin/env python3
"""Divide una imagen en 3 filas x 3 columnas y guarda 1.jpg ... 9.jpg.

Uso:
    pip install pillow
    python herramientas/dividir_imagen.py mi_foto.jpg            # -> assets/piezas/
    python herramientas/dividir_imagen.py mi_foto.jpg otra/ruta  # carpeta de salida

Orden de las piezas (lectura): 1 2 3 / 4 5 6 / 7 8 9
"""
import sys
from pathlib import Path
from PIL import Image

FILAS = COLUMNAS = 3


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    origen = Path(sys.argv[1])
    destino = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("assets/piezas")
    destino.mkdir(parents=True, exist_ok=True)

    img = Image.open(origen).convert("RGB")
    w, h = img.size
    pw, ph = w // COLUMNAS, h // FILAS
    if (w % COLUMNAS) or (h % FILAS):
        # recorta los píxeles sobrantes para que todas las piezas midan lo mismo
        img = img.crop((0, 0, pw * COLUMNAS, ph * FILAS))

    n = 1
    for f in range(FILAS):
        for c in range(COLUMNAS):
            pieza = img.crop((c * pw, f * ph, (c + 1) * pw, (f + 1) * ph))
            pieza.save(destino / f"{n}.jpg", quality=92)
            n += 1
    print(f"Listo: 9 piezas de {pw}x{ph} px en {destino}/")


if __name__ == "__main__":
    main()
