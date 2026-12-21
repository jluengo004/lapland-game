# Puzzle con preguntas y vídeo final

Web estática (HTML + CSS + JS, sin dependencias) pensada para publicarse en **GitHub Pages**.

**Cómo funciona**

1. Aparece un tablero 3×3 con las 9 piezas bloqueadas.
2. Cada pregunta de test (4 respuestas; la pregunta y/o las respuestas pueden llevar imagen o vídeo) desbloquea **una pieza** si aciertas. Si fallas, puedes probar otra respuesta.
3. Las piezas aparecen **desordenadas**. Con las 9 desbloqueadas, las ordenas arrastrando una sobre otra (o tocando dos para intercambiarlas).
4. Al formar la imagen original, el tablero se une y aparece el **vídeo**.

El progreso se guarda en el navegador (`localStorage`); el botón *Reiniciar* lo borra.

## Estructura

```
index.html
config.js              <- lo único que tienes que editar
css/style.css
js/app.js
assets/
  piezas/1.jpg … 9.jpg <- tus 9 trozos
  video/video.mp4      <- tu vídeo final
  media/               <- imágenes/vídeos usados en preguntas o respuestas
herramientas/dividir_imagen.py   <- (opcional) corta una imagen en 3×3
```

## Personalizarlo

1. **Piezas**: sustituye `assets/piezas/1.jpg … 9.jpg` por tus trozos, en orden de lectura (`1 2 3 / 4 5 6 / 7 8 9`).
   Todas deben tener el mismo tamaño. Si quieres cortar una imagen automáticamente:
   `pip install pillow && python herramientas/dividir_imagen.py mi_foto.jpg`
2. **Vídeo**: copia tu vídeo a `assets/video/` y ajusta `video.src` en `config.js`. Usa **MP4 (H.264 + AAC)** para que funcione en todos los navegadores.
3. **Preguntas**: edita la lista `preguntas` en `config.js` (necesitas 9). Ejemplos de imagen/vídeo en pregunta y en respuestas están dentro del propio archivo.
4. Borra los ejemplos que no uses (`assets/media/ejemplo.jpg`, etc.).

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub y sube el contenido de esta carpeta (rama `main`).
2. En el repositorio: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, rama `main`, carpeta `/ (root)` → **Save**.
3. En uno o dos minutos la web estará en `https://TU_USUARIO.github.io/NOMBRE_DEL_REPO/`.

> GitHub rechaza archivos de más de **100 MB** (y avisa a partir de 50 MB). Si tu vídeo pesa más, comprímelo, por ejemplo:
> `ffmpeg -i original.mov -c:v libx264 -crf 28 -preset slow -c:a aac -b:a 128k -movflags +faststart video.mp4`
> (`+faststart` además hace que empiece a reproducirse antes).

## Probarlo en local

Basta con abrir `index.html` con doble clic, o bien: `python3 -m http.server` y entrar en `http://localhost:8000`.

## Nota

Como toda la web es estática, las respuestas correctas viajan en `config.js`: alguien con conocimientos podría verlas en las herramientas del navegador. Para un juego entre amigos o familia es más que suficiente.
