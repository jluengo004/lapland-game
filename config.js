/* ============================================================
   CONFIGURACIÓN DEL PUZZLE  (este es el único archivo que tienes que editar)
   ============================================================

   1) PIEZAS: pon tus 9 trozos en assets/piezas/ con los nombres 1.jpg ... 9.jpg
      Orden de lectura (izquierda→derecha, arriba→abajo):
          1 2 3
          4 5 6
          7 8 9
      Si tus archivos son .png u otro nombre, cambia la lista "piezas".

   2) VÍDEO: copia tu vídeo en assets/video/ y ajusta "video.src".
      (GitHub limita los archivos a 100 MB; mira el README si pesa mucho.)

   3) PREGUNTAS: necesitas 9 (una por cada trozo). Cada pregunta tiene:
        - pregunta:   texto
        - media:      (opcional) imagen o vídeo bajo la pregunta
                      { tipo: "imagen", src: "assets/media/foto.jpg" }
                      { tipo: "video",  src: "assets/media/clip.mp4" }
        - respuestas: exactamente 4. Cada una puede ser un texto
                      "Madrid"
                      o un objeto con imagen o vídeo propio:
                      { texto: "Esta", imagen: "assets/media/a.jpg" }
                      { texto: "Esta", video:  "assets/media/a.mp4" }
        - correcta:   posición de la respuesta correcta (0, 1, 2 o 3)
*/

window.PUZZLE_CONFIG = {
  titulo: "El gran puzzle",
  subtitulo: "Responde bien para desbloquear los trozos de la imagen.",

  // Los 9 trozos de la imagen original, en orden de lectura.
  piezas: [
    "assets/piezas/1.png", "assets/piezas/2.png", "assets/piezas/3.png",
    "assets/piezas/4.png", "assets/piezas/5.png", "assets/piezas/6.png",
    "assets/piezas/7.png", "assets/piezas/8.png", "assets/piezas/9.png",
  ],

  // Vídeo que aparece al completar el puzzle.
  video: {
    src: "assets/video/Pole_North_v2.mp4",
    poster: "", // opcional: imagen de portada, p. ej. "assets/video/portada.jpg"
    titulo: "¡Lo conseguiste!",
  },

  // ---- EJEMPLOS: sustitúyelos por tus preguntas ----
  preguntas: [
    {
      pregunta: "¿Cuál es la capital de España?",
      respuestas: ["Barcelona", "Madrid", "Sevilla", "Valencia"],
      correcta: 1,
    },
    {
      // Pregunta con una imagen debajo del enunciado
      pregunta: "¿Qué forma geométrica aparece en la imagen?",
      media: { tipo: "imagen", src: "assets/media/ejemplo.jpg" },
      respuestas: ["Un triángulo", "Un cuadrado", "Un círculo", "Un rombo"],
      correcta: 2,
    },
    {
      pregunta: "¿Cuántos días tiene una semana?",
      respuestas: ["5", "6", "7", "8"],
      correcta: 2,
    },
    {
      pregunta: "¿Cuál es el planeta más grande del sistema solar?",
      respuestas: ["Saturno", "Júpiter", "Neptuno", "Tierra"],
      correcta: 1,
    },
    {
      // Ejemplo de respuestas con imagen (descomenta y ajusta tus rutas):
      pregunta: "¿Cuál de estos colores es el que resulta de mezclar azul y amarillo?",
      respuestas: ["Verde", "Naranja", "Morado", "Rosa"],
      correcta: 0,
      // respuestas: [
      //   { texto: "Verde",   imagen: "assets/media/verde.jpg" },
      //   { texto: "Naranja", imagen: "assets/media/naranja.jpg" },
      //   { texto: "Morado",  imagen: "assets/media/morado.jpg" },
      //   { texto: "Rosa",    imagen: "assets/media/rosa.jpg" },
      // ],
    },
    {
      // Ejemplo con vídeo en la pregunta (descomenta y ajusta tu ruta):
      pregunta: "¿Cuántos lados tiene un hexágono?",
      // media: { tipo: "video", src: "assets/media/clip.mp4" },
      respuestas: ["5", "6", "7", "8"],
      correcta: 1,
    },
    {
      pregunta: "¿En qué continente está Egipto?",
      respuestas: ["Asia", "Europa", "África", "Oceanía"],
      correcta: 2,
    },
    {
      pregunta: "¿Cuántos minutos tiene una hora?",
      respuestas: ["30", "45", "60", "100"],
      correcta: 2,
    },
    {
      pregunta: "¿Qué océano baña la costa este de España?",
      respuestas: ["Atlántico", "Pacífico", "Índico", "Ninguno: es el mar Mediterráneo"],
      correcta: 3,
    },
  ],
};
