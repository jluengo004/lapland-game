/* Lógica del puzzle (tipo "puzzle deslizante").
   No hace falta editar este archivo: todo se configura en config.js

   - 9 casillas (3x3), pero solo 8 piezas se desbloquean (una por acierto).
   - Hay un banco de preguntas que se presentan en orden aleatorio. Si fallas una,
     pasa a la siguiente y la fallada vuelve a salir más tarde; si la aciertas,
     se desbloquea una pieza y esa pregunta sale del banco.
   - Tras 7 aciertos, la siguiente pregunta es la pregunta final ("preguntaFinal").
   - La pieza "hueco" (por defecto la nº 5, la del centro) nunca se desbloquea:
     su casilla queda vacía y las piezas vecinas se deslizan hacia ella.
   - Al dejar todas las piezas en su sitio, el hueco queda en el centro,
     aparece la pieza que faltaba y se muestra el vídeo. */
(function () {
  "use strict";

  const CFG = window.PUZZLE_CONFIG;
  const N = 9;      // casillas
  const Q = N - 1;  // piezas desbloqueables = aciertos totales (7 normales + 1 final)
  const ACIERTOS_FINAL = Q - 1; // tras estos aciertos sale la pregunta final
  const COLS = 3;
  const $ = (id) => document.getElementById(id);

  // Pieza que no se desbloquea (1..9, por defecto 5 = centro). Se numera en orden de lectura.
  const HUECO = Math.min(N, Math.max(1, parseInt(CFG.piezaHueco, 10) || 5)) - 1;

  const el = {
    titulo: $("titulo"), subtitulo: $("subtitulo"),
    barra: $("barra-relleno"), progresoTxt: $("progreso-texto"),
    tablero: $("tablero"), ayuda: $("ayuda-tablero"), pista: $("btn-pista"),
    fasePreg: $("fase-preguntas"), numPreg: $("num-pregunta"), enunciado: $("enunciado"),
    mediaPreg: $("media-pregunta"), respuestas: $("respuestas"), feedback: $("feedback"),
    faseVideo: $("fase-video"), videoTitulo: $("video-titulo"), video: $("video"), videoError: $("video-error"),
    reiniciar: $("btn-reiniciar"),
    resolverOculto: $("btn-resolver-oculto"),
    bienvenida: $("bienvenida"), bienTitulo: $("bienvenida-titulo"), bienTexto: $("bienvenida-texto"),
    bienRecom: $("bienvenida-recomendacion"), continuar: $("btn-continuar"),
    sonido: $("btn-sonido"),
  };

  /* ---------- Audio: música de fondo y efectos ---------- */
  const AUD = CFG.audio || {};
  const VOL_MUSICA = Math.min(1, Math.max(0, AUD.volumenMusica ?? 0.35));
  const VOL_FX = Math.min(1, Math.max(0, AUD.volumenEfectos ?? 0.8));
  const nuevoAudio = (src, vol) => {
    if (!src) return null;
    const a = new Audio(src);
    a.preload = "auto"; a.volume = vol;
    return a;
  };
  const musica = nuevoAudio(AUD.musica, VOL_MUSICA);
  if (musica) musica.loop = true;
  const fxOk = nuevoAudio(AUD.correcto, VOL_FX);
  const fxMal = nuevoAudio(AUD.incorrecto, VOL_FX);
  const fxFin = nuevoAudio(AUD.completado, VOL_FX);

  let sonidoActivo = true;        // botón "Sonido"
  let bienvenidaCerrada = false;  // la música solo puede empezar tras un clic del usuario
  let musicaCortadaPorVideo = false;
  let fadeTimer = null;

  const reproducir = (a) => {
    if (!a) return;
    const p = a.play();
    if (p && p.catch) p.catch(() => {}); // el navegador puede bloquear el audio: no pasa nada
  };
  function efecto(a) {
    if (!a || !sonidoActivo) return;
    try { a.currentTime = 0; } catch (_) {}
    reproducir(a);
  }
  function arrancarMusica() {
    if (!musica || !sonidoActivo || !bienvenidaCerrada || musicaCortadaPorVideo) return;
    clearInterval(fadeTimer);
    musica.volume = VOL_MUSICA;
    reproducir(musica);
  }
  function apagarMusica(conFundido) {
    if (!musica) return;
    clearInterval(fadeTimer);
    if (!conFundido) { musica.pause(); return; }
    fadeTimer = setInterval(() => {
      const v = musica.volume - VOL_MUSICA / 20;
      if (v <= 0.01) { clearInterval(fadeTimer); musica.pause(); musica.volume = VOL_MUSICA; }
      else musica.volume = v;
    }, 50); // fundido de 1 segundo
  }

  /* ---------- Validación de la configuración ---------- */
  let pool = (CFG.preguntas || []).slice();           // banco de preguntas normales
  let FINAL = CFG.preguntaFinal || null;               // pregunta final
  if (!FINAL && pool.length) {
    console.error("config.js: falta 'preguntaFinal'; se usa la última de 'preguntas' como final.");
    FINAL = pool.pop();
  }
  if (!Array.isArray(CFG.piezas) || CFG.piezas.length !== N) {
    console.error("config.js: 'piezas' debe tener exactamente 9 rutas.");
  }
  if (pool.length < ACIERTOS_FINAL) {
    console.error(`config.js: hay ${pool.length} preguntas en 'preguntas'; hacen falta al menos ${ACIERTOS_FINAL}.`);
  } else if (pool.length < ACIERTOS_FINAL + 2) {
    console.warn(`config.js: con ${pool.length} preguntas casi no hay margen de fallo (recomendado: ${ACIERTOS_FINAL + 2}).`);
  }

  /* ---------- Estado (con guardado en localStorage) ---------- */
  const KEY = "puzzle-v3:" + (CFG.piezas || []).join("|") + ":" + HUECO + ":" + pool.length;
  // arr[casilla] = nº de pieza que hay en ella · order = orden en que se desbloquean las casillas
  // unlocked = aciertos · cola = índices de 'pool' pendientes (la primera es la pregunta actual)
  let S; // { arr, order, unlocked, cola }
  let bloqueoRespuesta = false;

  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} };
  const borrar = () => { try { localStorage.removeItem(KEY); } catch (_) {} };
  const cargar = () => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      const distintos = (a, len) => Array.isArray(a) && a.length === len &&
        new Set(a).size === len && a.every((v) => Number.isInteger(v) && v >= 0 && v < N);
      const colaOk = Array.isArray(s && s.cola) && new Set(s.cola).size === s.cola.length &&
        s.cola.every((v) => Number.isInteger(v) && v >= 0 && v < pool.length);
      if (s && distintos(s.arr, N) && distintos(s.order, Q) && colaOk &&
          Number.isInteger(s.unlocked) && s.unlocked >= 0 && s.unlocked <= Q &&
          (s.unlocked >= ACIERTOS_FINAL || s.cola.length > 0)) {
        return s;
      }
    } catch (_) {}
    return null;
  };

  function barajar(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* ---------- Geometría ---------- */
  const fila = (i) => Math.floor(i / COLS);
  const col = (i) => i % COLS;
  const adyacentes = (a, b) => Math.abs(fila(a) - fila(b)) + Math.abs(col(a) - col(b)) === 1;
  const vecinos = (i) => [...Array(N).keys()].filter((j) => adyacentes(i, j));

  /* Mezcla SIEMPRE resoluble: parte del puzzle resuelto y hace movimientos
     legales al azar (una permutación aleatoria pura sería irresoluble el 50 % de las veces). */
  function mezclaDeslizante() {
    let arr, hueco;
    do {
      arr = [...Array(N).keys()];
      hueco = HUECO;
      let previo = -1;
      const pasos = 60 + Math.floor(Math.random() * 60);
      for (let k = 0; k < pasos; k++) {
        const opciones = vecinos(hueco).filter((v) => v !== previo);
        const v = opciones[Math.floor(Math.random() * opciones.length)];
        [arr[hueco], arr[v]] = [arr[v], arr[hueco]];
        previo = hueco;
        hueco = v;
      }
    } while (hueco === HUECO || arr.filter((p, i) => p !== i).length < 6);
    return arr;
  }

  function estadoNuevo() {
    const arr = mezclaDeslizante();
    const hueco = arr.indexOf(HUECO);
    const order = barajar([...Array(N).keys()].filter((i) => i !== hueco));
    // Orden aleatorio de las preguntas normales en cada partida nueva
    const cola = barajar([...Array(pool.length).keys()]);
    return { arr, order, unlocked: 0, cola };
  }

  const enFinal = () => S.unlocked >= ACIERTOS_FINAL && S.unlocked < Q;
  const preguntaActual = () => (enFinal() ? FINAL : pool[S.cola[0]]);

  const todoDesbloqueado = () => S.unlocked === Q;
  const resuelto = () => todoDesbloqueado() && S.arr.every((p, i) => p === i);

  /* ---------- Utilidades de medios ---------- */
  function crearMedia(tipo, src, alt) {
    if (tipo === "video") {
      const v = document.createElement("video");
      v.src = src; v.controls = true; v.playsInline = true; v.preload = "metadata";
      return v;
    }
    const img = document.createElement("img");
    img.src = src; img.alt = alt || ""; img.loading = "lazy";
    return img;
  }

  /* ---------- Tablero ---------- */
  function renderTablero(celdaNueva) {
    const sol = resuelto();
    const fase2 = todoDesbloqueado();
    const hueco = S.arr.indexOf(HUECO);
    const desbloqueadas = new Set(S.order.slice(0, S.unlocked));

    el.tablero.classList.toggle("ordenando", fase2 && !sol);
    el.tablero.classList.toggle("resuelto", sol);
    el.pista.hidden = !fase2 || sol;
    el.tablero.replaceChildren();

    for (let i = 0; i < N; i++) {
      const c = document.createElement("div");
      c.className = "celda";
      c.dataset.i = i;

      if (S.arr[i] === HUECO && !sol) {
        c.classList.add("hueco");
        c.setAttribute("aria-label", "Hueco");
      } else if (fase2 || desbloqueadas.has(i)) {
        const img = document.createElement("img");
        img.src = CFG.piezas[S.arr[i]];
        img.alt = "Pieza del puzzle";
        img.draggable = false;
        c.appendChild(img);
        if (i === celdaNueva) c.classList.add("nueva");
        if (fase2 && !sol && adyacentes(i, hueco)) {
          c.classList.add("movible");
          c.tabIndex = 0;
          c.setAttribute("role", "button");
          c.setAttribute("aria-label", "Mover pieza al hueco");
        }
      } else {
        c.classList.add("bloqueada");
        c.setAttribute("aria-label", "Pieza bloqueada");
      }
      el.tablero.appendChild(c);
    }
  }

  function renderProgreso() {
    el.barra.style.width = (S.unlocked / Q) * 100 + "%";
    el.progresoTxt.textContent = `${S.unlocked} de ${Q} piezas desbloqueadas.  PRUEBA`;
  }

  function renderAyuda() {
    if (resuelto()) el.ayuda.textContent = "¡Puzzle completado!";
    else if (todoDesbloqueado()) el.ayuda.textContent = "Desliza las piezas hacia el hueco: toca una pieza pegada a él (o arrástrala hasta él) para moverla.";
    else el.ayuda.textContent = "Cada respuesta correcta desbloquea una pieza. Una de ellas no se desbloquea nunca: es el hueco.";
  }

  /* ---------- Preguntas ---------- */
  function renderPregunta() {
    const p = preguntaActual();
    bloqueoRespuesta = false;
    el.fasePreg.classList.toggle("final", enFinal());
    el.numPreg.textContent = enFinal()
      ? "⭐ Pregunta final"
      : `Aciertos: ${S.unlocked} de ${ACIERTOS_FINAL}`;
    el.enunciado.textContent = p.pregunta;
    el.feedback.textContent = ""; el.feedback.className = "feedback";

    el.mediaPreg.replaceChildren();
    if (p.media && p.media.src) {
      el.mediaPreg.appendChild(crearMedia(p.media.tipo, p.media.src, p.pregunta));
    }

    el.respuestas.replaceChildren();
    p.respuestas.forEach((r, idx) => {
      const datos = typeof r === "string" ? { texto: r } : r;
      const b = document.createElement("div");
      b.className = "respuesta";
      b.setAttribute("role", "button");
      b.tabIndex = 0;
      if (datos.imagen) b.appendChild(crearMedia("imagen", datos.imagen, datos.texto));
      if (datos.video) b.appendChild(crearMedia("video", datos.video));
      if (datos.texto) {
        const t = document.createElement("span");
        t.textContent = datos.texto;
        b.appendChild(t);
      }
      const accion = (ev) => {
        if (ev.target.tagName === "VIDEO") return; // los controles del vídeo no responden
        responder(idx, b);
      };
      b.addEventListener("click", accion);
      b.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); accion(ev); }
      });
      el.respuestas.appendChild(b);
    });
  }

  function responder(idx, nodo) {
    if (bloqueoRespuesta || nodo.classList.contains("mal")) return;
    const p = preguntaActual();
    const final = enFinal();

    // 'correcta' puede ser un número (una válida) o una lista [0, 2] (varias válidas)
    const esCorrecta = Array.isArray(p.correcta) ? p.correcta.includes(idx) : idx === p.correcta;

    if (esCorrecta) {
      bloqueoRespuesta = true;
      nodo.classList.add("bien");
      efecto(fxOk);
      el.feedback.textContent = "¡Correcto! Pieza desbloqueada 🎉";
      el.feedback.className = "feedback ok";
      [...el.respuestas.children].forEach((n) => n.classList.add("off"));

      setTimeout(() => {
        const celda = S.order[S.unlocked];
        S.unlocked += 1;
        if (!final) S.cola.shift();           // la pregunta acertada sale del banco
        guardar();
        renderProgreso();
        renderTablero(celda);
        renderAyuda();
        if (S.unlocked < Q) renderPregunta();
        else el.fasePreg.hidden = true;
        el.tablero.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 900);
    } else if (final) {
      // La pregunta final se puede reintentar hasta acertarla
      nodo.classList.add("mal", "off");
      efecto(fxMal);
      el.feedback.textContent = "Respuesta incorrecta, prueba otra.";
      el.feedback.className = "feedback error";
    } else {
      // Fallo en una pregunta normal: se pasa a la siguiente y esta vuelve a salir más tarde
      bloqueoRespuesta = true;
      efecto(fxMal);
      nodo.classList.add("mal");
      [...el.respuestas.children].forEach((n) => n.classList.add("off"));
      el.feedback.textContent = "Respuesta incorrecta. Pasamos a otra pregunta; esta volverá a salir más tarde.";
      el.feedback.className = "feedback error";
      S.cola.push(S.cola.shift());
      guardar();
      setTimeout(renderPregunta, 1500);
    }
  }

  /* ---------- Pistas: calcula los dos próximos movimientos óptimos ---------- */
  function calcularDosMovimientos() {
    const inicio = S.arr.join(",");
    const objetivo = [...Array(N).keys()].join(",");
    if (inicio === objetivo) return [];

    // Búsqueda en anchura: el tablero 3x3 tiene un espacio de estados pequeño.
    const cola = [S.arr.slice()];
    let cabeza = 0;
    const visitados = new Map([[inicio, null]]);
    let encontrado = false;

    while (cabeza < cola.length && !encontrado) {
      const estado = cola[cabeza++];
      const clave = estado.join(",");
      const hueco = estado.indexOf(HUECO);
      for (const desde of vecinos(hueco)) {
        const siguiente = estado.slice();
        const pieza = siguiente[desde];
        [siguiente[hueco], siguiente[desde]] = [siguiente[desde], siguiente[hueco]];
        const sigClave = siguiente.join(",");
        if (visitados.has(sigClave)) continue;
        visitados.set(sigClave, { anterior: clave, pieza });
        if (sigClave === objetivo) { encontrado = true; break; }
        cola.push(siguiente);
      }
    }

    if (!visitados.has(objetivo)) return [];
    const movimientos = [];
    let actual = objetivo;
    while (actual !== inicio) {
      const paso = visitados.get(actual);
      movimientos.push(paso.pieza);
      actual = paso.anterior;
    }
    movimientos.reverse();
    return movimientos.slice(0, 2);
  }

  function pedirPista() {
    if (!todoDesbloqueado() || resuelto()) return;
    el.tablero.querySelectorAll(".pista-primera, .pista-segunda").forEach((c) =>
      c.classList.remove("pista-primera", "pista-segunda"));
    const movimientos = calcularDosMovimientos();
    if (!movimientos.length) return;
    const primera = S.arr.indexOf(movimientos[0]);
    const segunda = movimientos.length > 1 ? S.arr.indexOf(movimientos[1]) : -1;
    const c1 = el.tablero.querySelector(`.celda[data-i="${primera}"]`);
    const c2 = segunda >= 0 ? el.tablero.querySelector(`.celda[data-i="${segunda}"]`) : null;
    if (c1) c1.classList.add("pista-primera");
    if (c2 && c2 !== c1) c2.classList.add("pista-segunda");
  }
  el.pista.addEventListener("click", pedirPista);

  /* ---------- Mover piezas hacia el hueco ---------- */
  function mover(i) {
    el.tablero.querySelectorAll(".pista-primera, .pista-segunda").forEach((c) =>
      c.classList.remove("pista-primera", "pista-segunda"));
    const hueco = S.arr.indexOf(HUECO);
    if (!adyacentes(i, hueco)) return;
    [S.arr[i], S.arr[hueco]] = [S.arr[hueco], S.arr[i]];
    guardar();
    const fin = resuelto();
    renderTablero(fin ? HUECO : undefined); // al terminar se revela la pieza que faltaba
    renderAyuda();
    if (fin) mostrarVideo();
  }

  function rechazar(celda) {
    celda.classList.remove("rechazo");
    void celda.offsetWidth; // reinicia la animación
    celda.classList.add("rechazo");
  }

  let drag = null;
  const celdaDe = (x, y) => {
    const n = document.elementFromPoint(x, y);
    return n && n.closest ? n.closest("#tablero .celda") : null;
  };

  el.tablero.addEventListener("pointerdown", (e) => {
    if (!el.tablero.classList.contains("ordenando") || e.button > 0) return;
    const c = e.target.closest(".celda");
    if (!c || c.classList.contains("hueco")) return;
    if (!c.classList.contains("movible")) { rechazar(c); return; }
    drag = { i: +c.dataset.i, cell: c, x0: e.clientX, y0: e.clientY, moved: false, ghost: null, over: null };
  });

  window.addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 8) return;
      drag.moved = true;
      const r = drag.cell.getBoundingClientRect();
      const g = document.createElement("div");
      g.className = "fantasma";
      g.style.width = r.width + "px"; g.style.height = r.height + "px";
      g.appendChild(drag.cell.querySelector("img").cloneNode());
      document.body.appendChild(g);
      drag.ghost = g;
      drag.cell.classList.add("arrastrando");
    }
    const g = drag.ghost;
    g.style.left = e.clientX - g.offsetWidth / 2 + "px";
    g.style.top = e.clientY - g.offsetHeight / 2 + "px";
    const t = celdaDe(e.clientX, e.clientY);
    const nuevo = t && t.classList.contains("hueco") ? t : null;
    if (drag.over && drag.over !== nuevo) drag.over.classList.remove("destino");
    if (nuevo) nuevo.classList.add("destino");
    drag.over = nuevo;
  });

  function terminarDrag(e, cancelado) {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.ghost) d.ghost.remove();
    d.cell.classList.remove("arrastrando");
    if (d.over) d.over.classList.remove("destino");
    if (cancelado) return;
    if (!d.moved) { mover(d.i); return; }                  // toque / clic
    const t = celdaDe(e.clientX, e.clientY);
    if (t && t.classList.contains("hueco")) mover(d.i);    // arrastrada hasta el hueco
  }
  window.addEventListener("pointerup", (e) => terminarDrag(e, false));
  window.addEventListener("pointercancel", (e) => terminarDrag(e, true));

  // Teclado: Enter/Espacio sobre una pieza que esté junto al hueco
  el.tablero.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const c = e.target.closest(".celda.movible");
    if (!c) return;
    e.preventDefault();
    mover(+c.dataset.i);
  });

  /* ---------- Vídeo final ---------- */
  let transicionFinalIniciada = false;

  function mostrarVideo() {
    if (transicionFinalIniciada) return;
    transicionFinalIniciada = true;
    if (bienvenidaCerrada) efecto(fxFin); // sonido de puzzle completado
    el.fasePreg.hidden = true;
    el.ayuda.hidden = true;

    // Destaca la pieza central antes de retirar el puzzle.
    const centro = el.tablero.querySelector(`.celda[data-i="${HUECO}"]`);
    if (centro) {
      centro.classList.remove("nueva", "pieza-central-final");
      void centro.offsetWidth;
      centro.classList.add("pieza-central-final");
    }
    el.tablero.classList.add("celebrando");

    // Mantiene la imagen completa unos segundos y después la desvanece.
    setTimeout(() => {
      el.tablero.classList.add("desvaneciendo");
      setTimeout(() => {
        el.tablero.hidden = true;
        el.faseVideo.hidden = false;
        musicaCortadaPorVideo = true;   // aparece el reproductor: la música se apaga
        apagarMusica(true);
        el.faseVideo.classList.remove("video-entrando");
        void el.faseVideo.offsetWidth;
        el.faseVideo.classList.add("video-entrando");
        el.videoTitulo.textContent = (CFG.video && CFG.video.titulo) || "¡Lo conseguiste!";
        el.videoError.hidden = true;
        if (CFG.video && CFG.video.poster) el.video.poster = CFG.video.poster;
        el.video.src = (CFG.video && CFG.video.src) || "";
        el.video.load();
        el.faseVideo.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 1050);
    }, 2600);
  }
  el.video.addEventListener("error", () => { el.videoError.hidden = false; });

  /* ---------- Inicio / reinicio ---------- */
  function iniciar(nuevo) {
    transicionFinalIniciada = false;
    musicaCortadaPorVideo = false;
    arrancarMusica(); // solo suena si ya se cerró la bienvenida
    el.tablero.hidden = false;
    el.tablero.classList.remove("celebrando", "desvaneciendo", "resuelto");
    el.faseVideo.hidden = true;
    el.faseVideo.classList.remove("video-entrando");
    el.ayuda.hidden = false;
    S = (!nuevo && cargar()) || estadoNuevo();
    guardar();

    el.titulo.textContent = CFG.titulo || "Puzzle";
    el.subtitulo.textContent = CFG.subtitulo || "";
    document.title = CFG.titulo || "Puzzle";

    el.faseVideo.hidden = true;
    el.video.removeAttribute("src");
    el.fasePreg.hidden = todoDesbloqueado();

    renderProgreso();
    renderTablero();
    renderAyuda();

    if (!todoDesbloqueado()) renderPregunta();
    else if (resuelto()) mostrarVideo();
  }

  // El tablero adopta las proporciones reales de las piezas
  const probe = new Image();
  probe.onload = () => {
    if (probe.naturalWidth && probe.naturalHeight) {
      document.documentElement.style.setProperty("--ratio", `${probe.naturalWidth} / ${probe.naturalHeight}`);
    }
  };
  if (CFG.piezas && CFG.piezas[0]) probe.src = CFG.piezas[0];

  // Controles auxiliares de prueba.
  function responderTodasCorrectamente() {
    bloqueoRespuesta = true;
    S.unlocked = Q;
    guardar();
    el.fasePreg.hidden = true;
    renderProgreso();
    renderTablero();
    renderAyuda();
    el.ayuda.hidden = false;
  }

  function resolverPuzzleCompleto() {
    bloqueoRespuesta = true;
    S.arr = [...Array(N).keys()];
    S.order = [...Array(N).keys()].filter((i) => i !== HUECO);
    S.unlocked = Q;
    guardar();
    renderProgreso();
    renderTablero(HUECO);
    renderAyuda();
    mostrarVideo();
  }

  el.resolverOculto.addEventListener("click", resolverPuzzleCompleto);

  el.reiniciar.addEventListener("click", () => {
    if (confirm("¿Empezar de nuevo? Se perderá el progreso.")) { borrar(); iniciar(true); }
  });

  /* ---------- Bienvenida y botón de sonido ---------- */
  function cerrarBienvenida() {
    el.bienvenida.hidden = true;
    document.body.classList.remove("con-bienvenida");
    bienvenidaCerrada = true;
    arrancarMusica(); // el clic en "Continuar" permite que el navegador reproduzca audio
  }

  const B = CFG.bienvenida;
  if (B && (B.titulo || (B.parrafos && B.parrafos.length))) {
    el.bienTitulo.textContent = B.titulo || "";
    (B.parrafos || []).forEach((t) => {
      const p = document.createElement("p");
      p.textContent = t;
      el.bienTexto.appendChild(p);
    });
    el.bienRecom.textContent = B.recomendacion || "";
    el.bienRecom.hidden = !B.recomendacion;
    el.continuar.textContent = B.boton || "Continuar";
    el.bienvenida.hidden = false;
    document.body.classList.add("con-bienvenida");
    el.continuar.addEventListener("click", cerrarBienvenida);
    el.continuar.focus();
  } else {
    bienvenidaCerrada = true; // sin mensaje: la música empezará con el primer clic
    document.addEventListener("pointerdown", arrancarMusica, { once: true });
  }

  el.sonido.addEventListener("click", () => {
    sonidoActivo = !sonidoActivo;
    el.sonido.textContent = sonidoActivo ? "🔊 Sonido: sí" : "🔇 Sonido: no";
    el.sonido.setAttribute("aria-pressed", String(sonidoActivo));
    if (sonidoActivo) arrancarMusica(); else apagarMusica(false);
  });

  iniciar(false);
})();
