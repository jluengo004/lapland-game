/* Efecto de nieve leve (canvas). Se configura en config.js → nieve: { activa, copos, velocidad }
   Se desactiva solo si el sistema pide "reducir movimiento". No bloquea clics. */
(function () {
  "use strict";

  const cfg = Object.assign({ activa: true, copos: 70, velocidad: 1 }, (window.PUZZLE_CONFIG || {}).nieve);
  if (!cfg.activa) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.className = "nieve";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  let w = 0, h = 0, dpr = 1, copos = [];

  function copo(inicio) {
    const z = Math.random();                       // profundidad: 0 lejos, 1 cerca
    return {
      x: Math.random() * w,
      y: inicio ? Math.random() * h : -10,
      r: 0.8 + z * 2.2,                            // radio 0.8–3 px
      v: (0.25 + z * 0.75) * cfg.velocidad,        // velocidad de caída
      a: 0.35 + z * 0.5,                           // opacidad
      fase: Math.random() * Math.PI * 2,
      vaiven: 0.2 + Math.random() * 0.5,
    };
  }

  function ajustar() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // menos copos en pantallas pequeñas
    const n = Math.round(cfg.copos * Math.min(1, (w * h) / (1280 * 720)) + 20);
    while (copos.length < n) copos.push(copo(true));
    copos.length = n;
  }

  let t = 0;
  function frame() {
    t += 0.016;
    ctx.clearRect(0, 0, w, h);
    for (const c of copos) {
      c.y += c.v;
      c.x += Math.sin(t * c.vaiven + c.fase) * 0.35 + 0.08;
      if (c.y > h + 5 || c.x > w + 5) { Object.assign(c, copo(false)); c.x = Math.random() * w; }
      if (c.x < -5) c.x = w + 5;
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${c.a})`;
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", ajustar);
  ajustar();
  requestAnimationFrame(frame);
})();
