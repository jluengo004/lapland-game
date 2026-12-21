/* Lógica del puzzle. No hace falta editar este archivo: todo se configura en config.js */
(function () {
  "use strict";

  const CFG = window.PUZZLE_CONFIG;
  const N = 9; // 3x3
  const $ = (id) => document.getElementById(id);

  const el = {
    titulo: $("titulo"), subtitulo: $("subtitulo"),
    barra: $("barra-relleno"), progresoTxt: $("progreso-texto"),
    tablero: $("tablero"), ayuda: $("ayuda-tablero"),
    fasePreg: $("fase-preguntas"), numPreg: $("num-pregunta"), enunciado: $("enunciado"),
    mediaPreg: $("media-pregunta"), respuestas: $("respuestas"), feedback: $("feedback"),
    faseVideo: $("fase-video"), videoTitulo: $("video-titulo"), video: $("video"), videoError: $("video-error"),
    reiniciar: $("btn-reiniciar"),
  };

  /* ---------- Validación de la configuración ---------- */
  const preguntas = (CFG.preguntas || []).slice(0, N);
  if (!Array.isArray(CFG.piezas) || CFG.piezas.length !== N) {
    console.error("config.js: 'piezas' debe tener exactamente 9 rutas.");
  }
  if (preguntas.length < N) {
    console.warn(`config.js: hay ${preguntas.length} preguntas; necesitas 9 (una por pieza).`);
  }

  /* ---------- Estado (con guardado en localStorage) ---------- */
  const KEY = "puzzle-v1:" + (CFG.piezas || []).join("|") + ":" + preguntas.length;
  let S; // { arr, order, unlocked, q }
  let seleccion = null; // celda seleccionada al ordenar
  let bloqueoRespuesta = false;

  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} };
  const cargar = () => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      const esPerm = (a) => Array.isArray(a) && a.length === N && [...a].sort((x, y) => x - y).every((v, i) => v === i);
      if (s && esPerm(s.arr) && esPerm(s.order) && Number.isInteger(s.unlocked) && s.unlocked >= 0 && s.unlocked <= N) {
        s.q = s.unlocked;
        return s;
      }
    } catch (_) {}
    return null;
  };
  const borrar = () => { try { localStorage.removeItem(KEY); } catch (_) {} };

  function barajar(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Desorden en el que ninguna pieza queda en su sitio correcto
  function desordenCompleto() {
    const base = [...Array(N).keys()];
    let a;
    do { a = barajar(base); } while (a.some((v, i) => v === i));
    return a;
  }

  function estadoNuevo() {
    return { arr: desordenCompleto(), order: barajar([...Array(N).keys()]), unlocked: 0, q: 0 };
  }

  const resuelto = () => S.unlocked === N && S.arr.every((p, i) => p === i);
  const completoDesbloqueado = () => S.unlocked === N;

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
    const desbloqueadas = new Set(S.order.slice(0, S.unlocked));
    const ordenando = completoDesbloqueado() && !resuelto();
    el.tablero.classList.toggle("ordenando", ordenando);
    el.tablero.classList.toggle("resuelto", resuelto());
    el.tablero.replaceChildren();

    for (let i = 0; i < N; i++) {
      const c = document.createElement("div");
      c.className = "celda";
      c.dataset.i = i;
      if (desbloqueadas.has(i)) {
        const img = document.createElement("img");
        img.src = CFG.piezas[S.arr[i]];
        img.alt = "Pieza del puzzle";
        img.draggable = false;
        c.appendChild(img);
        if (i === celdaNueva) c.classList.add("nueva");
      } else {
        c.classList.add("bloqueada");
        c.setAttribute("aria-label", "Pieza bloqueada");
      }
      if (ordenando) {
        c.tabIndex = 0;
        c.setAttribute("role", "button");
        c.setAttribute("aria-label", "Pieza " + (i + 1) + ", pulsa para mover");
        if (i === seleccion) c.classList.add("seleccionada");
      }
      el.tablero.appendChild(c);
    }
  }

  function renderProgreso() {
    el.barra.style.width = (S.unlocked / N) * 100 + "%";
    el.progresoTxt.textContent = `${S.unlocked} de ${N} piezas desbloqueadas`;
  }

  function renderAyuda() {
    if (resuelto()) el.ayuda.textContent = "¡Puzzle completado!";
    else if (completoDesbloqueado()) el.ayuda.textContent = "Ordena las piezas: arrastra una sobre otra, o toca dos para intercambiarlas.";
    else el.ayuda.textContent = "Cada respuesta correcta desbloquea una pieza.";
  }

  /* ---------- Preguntas ---------- */
  function renderPregunta() {
    const p = preguntas[S.q];
    bloqueoRespuesta = false;
    el.numPreg.textContent = `Pregunta ${S.q + 1} de ${N}`;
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
    const p = preguntas[S.q];

    if (idx === p.correcta) {
      bloqueoRespuesta = true;
      nodo.classList.add("bien");
      el.feedback.textContent = "¡Correcto! Pieza desbloqueada 🎉";
      el.feedback.className = "feedback ok";
      [...el.respuestas.children].forEach((n) => n.classList.add("off"));

      setTimeout(() => {
        const celda = S.order[S.unlocked];
        S.unlocked += 1;
        S.q = S.unlocked;
        guardar();
        renderProgreso();
        renderTablero(celda);
        renderAyuda();
        if (S.unlocked < N) {
          renderPregunta();
        } else {
          el.fasePreg.hidden = true;
        }
        el.tablero.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 900);
    } else {
      nodo.classList.add("mal", "off");
      el.feedback.textContent = "Respuesta incorrecta, prueba otra.";
      el.feedback.className = "feedback error";
    }
  }

  /* ---------- Ordenar piezas (clic/tocar o arrastrar) ---------- */
  function intercambiar(a, b) {
    [S.arr[a], S.arr[b]] = [S.arr[b], S.arr[a]];
    seleccion = null;
    guardar();
    renderTablero();
    renderAyuda();
    if (resuelto()) mostrarVideo();
  }

  function clicCelda(i) {
    if (seleccion === null) seleccion = i;
    else if (seleccion === i) seleccion = null;
    else { intercambiar(seleccion, i); return; }
    renderTablero();
  }

  let drag = null;
  const celdaDe = (x, y) => {
    const n = document.elementFromPoint(x, y);
    return n && n.closest ? n.closest("#tablero .celda") : null;
  };

  el.tablero.addEventListener("pointerdown", (e) => {
    if (!el.tablero.classList.contains("ordenando") || e.button > 0) return;
    const c = e.target.closest(".celda");
    if (!c) return;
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
    if (drag.over && drag.over !== t) drag.over.classList.remove("destino");
    if (t && t !== drag.cell) t.classList.add("destino");
    drag.over = t;
  });

  function terminarDrag(e, cancelado) {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.ghost) d.ghost.remove();
    d.cell.classList.remove("arrastrando");
    if (d.over) d.over.classList.remove("destino");
    if (cancelado) return;
    if (!d.moved) { clicCelda(d.i); return; }
    const t = celdaDe(e.clientX, e.clientY);
    if (t && +t.dataset.i !== d.i) intercambiar(d.i, +t.dataset.i);
  }
  window.addEventListener("pointerup", (e) => terminarDrag(e, false));
  window.addEventListener("pointercancel", (e) => terminarDrag(e, true));

  // Teclado: Enter/Espacio sobre una pieza
  el.tablero.addEventListener("keydown", (e) => {
    if (!el.tablero.classList.contains("ordenando")) return;
    if (e.key !== "Enter" && e.key !== " ") return;
    const c = e.target.closest(".celda");
    if (!c) return;
    e.preventDefault();
    clicCelda(+c.dataset.i);
    const nuevo = el.tablero.querySelector(`.celda[data-i="${c.dataset.i}"]`);
    if (nuevo) nuevo.focus();
  });

  /* ---------- Vídeo final ---------- */
  function mostrarVideo() {
    el.fasePreg.hidden = true;
    el.faseVideo.hidden = false;
    el.videoTitulo.textContent = (CFG.video && CFG.video.titulo) || "¡Lo conseguiste!";
    el.videoError.hidden = true;
    if (CFG.video && CFG.video.poster) el.video.poster = CFG.video.poster;
    el.video.src = (CFG.video && CFG.video.src) || "";
    el.video.load();
    setTimeout(() => el.faseVideo.scrollIntoView({ behavior: "smooth", block: "start" }), 700);
  }
  el.video.addEventListener("error", () => { el.videoError.hidden = false; });

  /* ---------- Inicio / reinicio ---------- */
  function iniciar(nuevo) {
    S = (!nuevo && cargar()) || estadoNuevo();
    seleccion = null;
    guardar();

    el.titulo.textContent = CFG.titulo || "Puzzle";
    el.subtitulo.textContent = CFG.subtitulo || "";
    document.title = CFG.titulo || "Puzzle";

    el.faseVideo.hidden = true;
    el.video.removeAttribute("src");
    el.fasePreg.hidden = completoDesbloqueado();

    renderProgreso();
    renderTablero();
    renderAyuda();

    if (!completoDesbloqueado()) renderPregunta();
    else if (resuelto()) { el.fasePreg.hidden = true; el.faseVideo.hidden = false; mostrarVideo(); }
  }

  // El tablero adopta las proporciones reales de las piezas
  const probe = new Image();
  probe.onload = () => {
    if (probe.naturalWidth && probe.naturalHeight) {
      document.documentElement.style.setProperty("--ratio", `${probe.naturalWidth} / ${probe.naturalHeight}`);
    }
  };
  if (CFG.piezas && CFG.piezas[0]) probe.src = CFG.piezas[0];

  el.reiniciar.addEventListener("click", () => {
    if (confirm("¿Empezar de nuevo? Se perderá el progreso.")) { borrar(); iniciar(true); }
  });

  iniciar(false);
})();
