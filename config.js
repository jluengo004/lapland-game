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

   3) PREGUNTAS: dos bloques.
        - "preguntas":     banco de 9 preguntas normales. Salen en orden aleatorio.
                           Si fallas una, pasa a la siguiente y esa vuelve a salir más tarde;
                           si la aciertas, se desbloquea una pieza y sale del banco.
                           Al acertar 7, la siguiente pregunta es la final.
        - "preguntaFinal": una pregunta final (se puede reintentar hasta acertarla;
                           al acertarla se desbloquea la 8ª pieza).
      Cada pregunta tiene:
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
                      Si hay varias válidas, usa una lista: correcta: [0, 2]
                      (se acepta cualquiera de ellas)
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

  // Mensaje de bienvenida que se muestra al entrar (con botón "Continuar").
  bienvenida: {
    titulo: "¡¡Bienvenida al puzzle viajero!!",
    parrafos: [
      "Responde correctamente 8 preguntas para desbloquear las piezas del puzzle. Una vez desbloqueadas, cuadra el puzzle dejando la pieza vacía en el centro.",
      "¡Esto completará el puzzle y obtendrás tu <b>premio!</b>",
    ],
    recomendacion: "Recomendación: Conecta el móvil a la tele para poder ver el juego en grande",
    boton: "Continuar",
  },

  // Sonido. La música empieza al pulsar "Continuar" y se apaga al aparecer el vídeo.
  // Si quitas una ruta (o pones ""), ese sonido simplemente no suena.
  audio: {
    musica: "assets/audio/musica.mp3",        // música de fondo (en bucle)
    correcto: "assets/audio/correcto.mp3",    // al acertar
    incorrecto: "assets/audio/incorrecto.mp3",// al fallar
    completado: "assets/audio/completado.mp3",// al completar el puzzle
    volumenMusica: 0.35,                      // 0 a 1
    volumenEfectos: 0.8,                      // 0 a 1
  },

  // Nieve de fondo. activa: false la quita; copos: cantidad aprox.; velocidad: 1 normal.
  nieve: { activa: true, copos: 70, velocidad: 1 },

  // Vídeo que aparece al completar el puzzle.
  video: {
    src: "assets/video/video.mp4",
    poster: "assets/video/portada.png", // opcional: imagen de portada, p. ej. "assets/video/portada.jpg"
    titulo: "¡Lo conseguiste!",
  },

  // ---- Pregunta final (la que aparece tras 7 aciertos) ----
  preguntaFinal: {
    pregunta: "PREGUNTA FINAL: ¿Querrás hacer otro viaje conmigo mientras recordamos los anteriores?",
      media: { tipo: "imagen", src: "assets/media/final.jpg" },
    respuestas: ["Sí", "Já", "'Ae'", "Joo"],
    correcta: [1,2,3,4],
  },

  // ---- Banco de 9 preguntas normales (EJEMPLOS: sustitúyelos por las tuyas) ----
  preguntas: [
    {
      // Pregunta con una imagen debajo del enunciado
      pregunta: "¿Cómo se llama esta casacada?",
      media: { tipo: "imagen", src: "assets/media/cascada.jpg" },
      respuestas: ["Bruarfoss", "Godafoss", "Gullfoss", "Selfoss"],
      correcta: 2,
    },
    {
      pregunta: "Nombre de este puedo costero especializado en avistamiento de ballenas",
      media: { tipo: "imagen", src: "assets/media/pueblo.jpg" },
      respuestas: ["Húsavík", "Kittila","Myvatn", "Vik"],
      correcta: 0,
    },
    {
      pregunta: "¿Cuándo se grabo este famoso disco: 'La perdida de visión'?",
      media: { tipo: "imagen", src: "assets/media/disco.jpg" },
      respuestas: ["Marzo 2024", "Junio 2024", "Marzo 2025", "Junio 2025"],
      correcta: 0,
    },
    {
      pregunta: "¿Donde se encuentra este verde paseo?",
      media: { tipo: "imagen", src: "assets/media/paseo.jpg" },
      respuestas: ["Hawaii", "Islandia", "Navarra", "Francia"],
      correcta: 2,
    },
    {
      pregunta: "Bonita foto de tu legado pero...¿En que año se hundió Burón?",
      media: { tipo: "imagen", src: "assets/media/buron.jpg" },
      respuestas: ["1957", "1967", "1977", "1987"],
      correcta: 2,
    },
    {
      pregunta: "¿En qué isla vivimos este bonito atardecer?",
      media: { tipo: "imagen", src: "assets/media/isla.jpg" },
      respuestas: ["Kauai","Maui", "Waimea", "O'ahu"],
      correcta: 1,
    },
    {
      pregunta: "¿Nombre de la playa donde apareció terminator?",
      media: { tipo: "imagen", src: "assets/media/playa.jpg" },
      respuestas: ["Hanakapi'ai", "Hanalei Beach", "Turtle Beach", "Poipu Beach"],
      correcta: 0,
    },
    {
      pregunta: "¿Dónde estaba este hotel?",
      media: { tipo: "imagen", src: "assets/media/piscina.jpg" },
      respuestas: ["Arriondas, Asturias", "Arriondas, Cantabria", "Caleao, Asturias", "Caleao, Cantabria"],
      correcta: 2,
    },
    {
      pregunta: "¿Nombre de este cañon?",
      media: { tipo: "imagen", src: "assets/media/canon.jpg" },
      respuestas: ["Kalalau", "Waipiʻo", "Waimanu", "Waimea"],
      correcta: 3,
    }
  ],
};
