/* Motor de proyección isométrica 3D -> SVG y simuladores interactivos de campo/laboratorio para Benchline */
(function () {
  "use strict";

  const COS30 = Math.cos(Math.PI / 6);
  const SIN30 = 0.5;
  const NS = "http://www.w3.org/2000/svg";

  function el(id) {
    return document.getElementById(id);
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS(NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => node.setAttribute(k, String(attrs[k])));
    }
    return node;
  }

  class IsoCam {
    constructor(ox, oy, scale) {
      this.ox = ox;
      this.oy = oy;
      this.s = scale;
    }

    p(x, y, z) {
      return [
        this.ox + (x - y) * COS30 * this.s,
        this.oy + (x + y) * SIN30 * this.s - z * this.s,
      ];
    }

    pts(arr) {
      return arr.map((pt) => `${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(" ");
    }

    poly(parent, coords3d, fill, stroke, sw) {
      const node = svgEl("polygon", {
        points: this.pts(coords3d.map((c) => this.p(c[0], c[1], c[2]))),
        fill: fill || "none",
      });
      if (stroke) {
        node.setAttribute("stroke", stroke);
        node.setAttribute("stroke-width", String(sw || 0.7));
        node.setAttribute("stroke-linejoin", "round");
      }
      parent.appendChild(node);
      return node;
    }

    line(parent, a, b, stroke, sw, dash) {
      const pa = this.p(a[0], a[1], a[2]);
      const pb = this.p(b[0], b[1], b[2]);
      const attrs = {
        x1: pa[0].toFixed(1),
        y1: pa[1].toFixed(1),
        x2: pb[0].toFixed(1),
        y2: pb[1].toFixed(1),
        stroke: stroke || "#64748b",
        "stroke-width": String(sw || 1.4),
        "stroke-linecap": "round",
      };
      if (dash) attrs["stroke-dasharray"] = dash;
      const node = svgEl("line", attrs);
      parent.appendChild(node);
      return node;
    }

    /** Dibuja prisma 3D extruido: cara superior, cara frontal izq (y=y1) y cara frontal der (x=x1). */
    prism(parent, x0, y0, z0, x1, y1, z1, pal, stroke, sw) {
      const g = svgEl("g");
      const st = stroke || "rgba(15,23,42,0.35)";
      const w = sw || 0.65;
      // Front-left face (y = y1)
      this.poly(g, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], pal.left, st, w);
      // Front-right face (x = x1)
      this.poly(g, [[x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0]], pal.right, st, w);
      // Top face (z = z1)
      this.poly(g, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], pal.top, st, w);
      parent.appendChild(g);
      return g;
    }

    /** Dibuja cilindro vertical isométrico centrado en (cx, cy) entre z0 y z1. */
    cyl(parent, cx, cy, z0, z1, r, bodyFill, topFill, stroke) {
      const g = svgEl("g");
      const rx = r * Math.SQRT2 * COS30 * this.s;
      const ry = r * Math.SQRT2 * SIN30 * this.s;
      const bot = this.p(cx, cy, z0);
      const top = this.p(cx, cy, z1);
      const st = stroke || "rgba(15,23,42,0.45)";
      const d = [
        `M ${(top[0] - rx).toFixed(1)} ${top[1].toFixed(1)}`,
        `L ${(bot[0] - rx).toFixed(1)} ${bot[1].toFixed(1)}`,
        `A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 0 ${(bot[0] + rx).toFixed(1)} ${bot[1].toFixed(1)}`,
        `L ${(top[0] + rx).toFixed(1)} ${top[1].toFixed(1)} Z`,
      ].join(" ");
      g.appendChild(svgEl("path", { d, fill: bodyFill, stroke: st, "stroke-width": "0.7" }));
      g.appendChild(
        svgEl("ellipse", {
          cx: top[0].toFixed(1),
          cy: top[1].toFixed(1),
          rx: rx.toFixed(1),
          ry: ry.toFixed(1),
          fill: topFill,
          stroke: st,
          "stroke-width": "0.7",
        })
      );
      parent.appendChild(g);
      return g;
    }

    ellipse(parent, cx, cy, cz, r, attrs) {
      const c = this.p(cx, cy, cz);
      const rx = r * Math.SQRT2 * COS30 * this.s;
      const ry = r * Math.SQRT2 * SIN30 * this.s;
      const node = svgEl("ellipse", {
        cx: c[0].toFixed(1),
        cy: c[1].toFixed(1),
        rx: rx.toFixed(1),
        ry: ry.toFixed(1),
        ...attrs,
      });
      parent.appendChild(node);
      return node;
    }

    /** Dibuja estrato en L dejando esquina frontal [xCut..xMax, yCut..yMax] abierta para corte vertical. */
    cutawayStratum(parent, xMin, yMin, xMax, yMax, xCut, yCut, z0, z1, pal) {
      const g = svgEl("g");
      // 1. Bloque trasero (y de yMin a yCut)
      this.prism(g, xMin, yMin, z0, xMax, yCut, z1, pal);
      // 2. Ala izquierda frontal (x de xMin a xCut, y de yCut a yMax)
      this.prism(g, xMin, yCut, z0, xCut, yMax, z1, pal);
      parent.appendChild(g);
      return g;
    }
  }

  function bindPressHold(node, onPulse, intervalMs) {
    if (!node) return;
    let timer = null;
    const stop = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };
    node.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      onPulse();
      stop();
      timer = setInterval(onPulse, intervalMs || 180);
    });
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    node.addEventListener("pointerleave", stop);
  }

  function pulseCounterClass(node) {
    if (!node) return;
    node.classList.remove("spt-pop");
    void node.offsetWidth;
    node.classList.add("spt-pop");
  }

  /** Agrega sombra ambiental suave bajo los modelos 3D para presentación orgánica sin recuadros. */
  function attachSoftShadow(svg, id) {
    const defs = svgEl("defs");
    const flt = svgEl("filter", { id, x: "-20%", y: "-20%", width: "140%", height: "145%" });
    flt.appendChild(svgEl("feDropShadow", { dx: "0", dy: "4", stdDeviation: "4.5", "flood-color": "#14191f", "flood-opacity": "0.14" }));
    defs.appendChild(flt);
    svg.appendChild(defs);
    return `url(#${id})`;
  }

  /** Ciclo automático orgánico al entrar en pantalla; cede al usuario al interactuar y retoma al reiniciar. */
  function createAutoCycle(svg, stepFn, intervalMs) {
    const panel = svg ? svg.closest(".sim-panel") : null;
    const titleSpan = panel ? panel.querySelector(".sim-bar > span") : null;
    let dot = null;
    if (titleSpan && !titleSpan.querySelector(".sim-live-dot")) {
      dot = document.createElement("i");
      dot.className = "sim-live-dot";
      dot.setAttribute("aria-hidden", "true");
      titleSpan.prepend(dot);
    } else if (titleSpan) {
      dot = titleSpan.querySelector(".sim-live-dot");
    }

    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let userPaused = false;
    let inView = true;
    let timer = null;

    const syncDot = () => {
      if (dot) dot.classList.toggle("paused", userPaused || reduced);
    };

    const tick = () => {
      if (reduced || userPaused || !inView) return;
      if (svg.offsetParent === null) return;
      stepFn();
    };

    const start = () => {
      if (timer || reduced) return;
      timer = setInterval(tick, intervalMs);
      syncDot();
    };

    if ("IntersectionObserver" in window && svg) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => { inView = e.isIntersecting; });
        },
        { threshold: 0.18 }
      );
      obs.observe(svg);
    }
    start();

    return {
      pauseByUser() {
        userPaused = true;
        syncDot();
      },
      resume() {
        userPaused = false;
        syncDot();
      },
    };
  }

  /* =========================================================
     1. SIMULADOR ISOMÉTRICO SPT (ASTM D1586)
     ========================================================= */
  function initIsoSpt() {
    const svg = el("portalSptSimSvg");
    const blowBtn = el("portalSptBlow");
    const auto5Btn = el("portalSptAuto5");
    const soilBtn = el("portalSptSoilBtn");
    const resetBtn = el("portalSptReset");
    if (!svg || !blowBtn) return;

    const cam = new IsoCam(114, 124, 17.2);
    const profiles = [
      { name: "Arena media", targets: [5, 7, 9] },
      { name: "Suelo blando", targets: [2, 3, 4] },
      { name: "Estrato denso (R)", targets: [8, 50, 50] },
    ];
    let pIdx = 0;
    let spt = { stage: 1, n1: 0, n2: 0, n3: 0 };

    svg.innerHTML = "";
    const sptFilter = attachSoftShadow(svg, "sptIsoShadow");
    const gWrap = svgEl("g", { filter: sptFilter });
    const gBack = svgEl("g");
    const gPipe = svgEl("g");
    const gFrontSoil = svgEl("g");
    const gRig = svgEl("g");
    const gShock = svgEl("g");
    gWrap.append(gBack, gPipe, gFrontSoil, gRig, gShock);
    svg.appendChild(gWrap);

    // Suelo en corte L isométrico (3 tramos de 15 cm visibles en la esquina interior)
    const p1 = { top: "#7c9a4d", left: "#cbb18a", right: "#a98c63" };
    const p2 = { top: "#c9a87c", left: "#b68e66", right: "#8f6948" };
    const p3 = { top: "#d8b473", left: "#d5ad64", right: "#a98344" };
    // Estratos de fondo (y <= 0.15)
    cam.prism(gBack, -2.5, -2.5, -4.5, 2.5, 0.0, -3.0, p3);
    cam.prism(gBack, -2.5, -2.5, -3.0, 2.5, 0.0, -1.5, p2);
    cam.prism(gBack, -2.5, -2.5, -1.5, 2.5, 0.0, 0.0, p1);
    // Alas izquierdas de primer plano (x <= 0.0, y de 0 a 2.5)
    cam.prism(gFrontSoil, -2.5, 0.0, -4.5, 0.0, 2.5, -3.0, p3);
    cam.prism(gFrontSoil, -2.5, 0.0, -3.0, 0.0, 2.5, -1.5, p2);
    cam.prism(gFrontSoil, -2.5, 0.0, -1.5, 0.0, 2.5, 0.0, p1);
    // Etiquetas tramos sobre la cara cortada
    [
      { z: -0.75, t: '0–15 cm (6")' },
      { z: -2.25, t: '15–30 cm (12")' },
      { z: -3.75, t: '30–45 cm (18")' },
    ].forEach((lbl) => {
      const pt = cam.p(2.65, -0.15, lbl.z);
      const txt = svgEl("text", { x: pt[0].toFixed(1), y: pt[1].toFixed(1), "font-size": "7.2", fill: "currentColor", opacity: "0.9" });
      txt.textContent = lbl.t;
      gBack.appendChild(txt);
    });

    // Tubo dinámico (varilla + martillo + cuchara partida en el vértice expuesto 0.35, 0.35)
    function drawDynamicRig(hammerDropPx, spoonZ) {
      gPipe.innerHTML = "";
      gRig.innerHTML = "";
      const bx = 0.38;
      const by = 0.38;

      // Camisa superficial (casing)
      cam.cyl(gPipe, bx, by, -0.5, 0.25, 0.34, "#475569", "#94a3b8");
      // Cuchara partida (azul Benchline)
      cam.cyl(gPipe, bx, by, spoonZ - 1.35, spoonZ, 0.22, "#0284c7", "#38bdf8");
      // Sarta de varillas graduadas cada tramo
      for (let k = 0; k < 4; k++) {
        const z0 = spoonZ + k * 0.9;
        const z1 = Math.min(3.1, z0 + 0.88);
        if (z1 > z0) {
          cam.cyl(gPipe, bx, by, z0, z1, 0.11, k % 2 === 0 ? "#cbd5e1" : "#ea580c", "#f8fafc");
        }
      }
      // Yunque / cabeza de golpeo
      cam.cyl(gPipe, bx, by, 3.05, 3.38, 0.24, "#334155", "#64748b");

      // Martillo de seguridad 63.5 kg (con desplazamiento por caída)
      const hZ0 = 4.35 - hammerDropPx;
      cam.cyl(gRig, bx, by, hZ0, hZ0 + 0.95, 0.35, "#d97706", "#fbbf24");

      // Trípode 3D + polea superior + malacate + cuerda manila animada
      const apex = [bx, by, 6.2];
      [
        [-2.05, 2.05, 0],
        [2.15, -1.9, 0],
        [-1.95, -2.05, 0],
      ].forEach((leg) => cam.line(gRig, leg, apex, "#64748b", 2.3));
      // Polea arriba
      cam.cyl(gRig, bx, by, 6.05, 6.32, 0.26, "#475569", "#94a3b8");
      // Cuerda manila animada conectando malacate lateral -> polea -> martillo
      const winch = [-2.2, 1.3, 0.75];
      cam.prism(gRig, -2.45, 0.95, 0, -1.85, 1.55, 0.8, { top: "#475569", left: "#334155", right: "#1e293b" });
      const ropeA = cam.line(gRig, winch, apex, "#f59e0b", 1.3, "5,3");
      ropeA.classList.add("iso-rope");
      const ropeB = cam.line(gRig, apex, [bx, by, hZ0 + 0.95], "#f59e0b", 1.3, "5,3");
      ropeB.classList.add("iso-rope");
    }

    function triggerShock() {
      gShock.innerHTML = "";
      [0.45, 0.85].forEach((r, idx) => {
        const elRing = cam.ellipse(gShock, 0.38, 0.38, 3.38, r, {
          fill: "none",
          stroke: "#ea580c",
          "stroke-width": idx === 0 ? "2.0" : "1.2",
          class: "spt-shock-ring",
        });
        elRing.style.animationDelay = `${idx * 70}ms`;
      });
    }

    function syncSpt(hammerDrop) {
      const target = profiles[pIdx].targets;
      const refusal = spt.n1 >= 50 || spt.n2 >= 50 || spt.n3 >= 50;
      const fracStage =
        spt.stage === 1
          ? Math.min(1, spt.n1 / target[0])
          : spt.stage === 2
            ? 1 + Math.min(1, spt.n2 / Math.min(target[1], 50))
            : 2 + Math.min(1, spt.n3 / Math.min(target[2], 50));
      const spoonZ = -fracStage * 1.45;
      drawDynamicRig(hammerDrop || 0, spoonZ);

      if (el("pSimN1")) {
        el("pSimN1").textContent = String(spt.n1);
        el("pSimN2").textContent = String(spt.n2);
        el("pSimN3").textContent = String(spt.n3);
        el("pSimNTotal").textContent = refusal ? "R (Rechazo >= 50)" : String(spt.n2 + spt.n3);
      }
      if (soilBtn) soilBtn.textContent = `Perfil: ${profiles[pIdx].name}`;
      if (el("pSimMsg")) {
        el("pSimMsg").textContent = refusal
          ? "Rechazo normativo alcanzado (>= 50 golpes en 15 cm)."
          : `Tramo ${spt.stage}: ${["0–15 cm (asentamiento)", "15–30 cm (N2)", "30–45 cm (N3)"][spt.stage - 1]} · clic o mantén pulsado.`;
      }
      [1, 2, 3].forEach((idx) => {
        const row = el(`pRow${idx}`);
        if (row) row.classList.toggle("active", !refusal && spt.stage === idx);
      });
    }

    function blow(n) {
      const targets = profiles[pIdx].targets;
      const alreadyRef = spt.n1 >= 50 || spt.n2 >= 50 || spt.n3 >= 50;
      if (alreadyRef) return;
      for (let i = 0; i < n; i++) {
        if (spt.stage === 1) {
          spt.n1++;
          if (spt.n1 >= targets[0]) spt.stage = 2;
        } else if (spt.stage === 2) {
          if (spt.n2 < 50) spt.n2++;
          if (spt.n2 >= targets[1] && spt.n2 < 50) spt.stage = 3;
        } else {
          if (spt.n3 < 50) spt.n3++;
        }
      }
      syncSpt(0.95);
      triggerShock();
      pulseCounterClass(el("pSimNTotal"));
      setTimeout(() => syncSpt(0), 120);
    }

    bindPressHold(blowBtn, () => { auto.pauseByUser(); blow(1); }, 175);
    bindPressHold(svg, () => { auto.pauseByUser(); blow(1); }, 175);
    svg.style.cursor = "pointer";
    if (auto5Btn) auto5Btn.addEventListener("click", () => { auto.pauseByUser(); blow(5); });
    if (soilBtn) {
      soilBtn.addEventListener("click", () => {
        auto.pauseByUser();
        pIdx = (pIdx + 1) % profiles.length;
        spt = { stage: 1, n1: 0, n2: 0, n3: 0 };
        syncSpt(0);
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        spt = { stage: 1, n1: 0, n2: 0, n3: 0 };
        syncSpt(0);
        auto.resume();
      });
    }
    const auto = createAutoCycle(svg, () => {
      const target = profiles[pIdx].targets;
      const done = spt.n1 >= 50 || spt.n2 >= 50 || spt.n3 >= 50 || (spt.stage === 3 && spt.n3 >= target[2]);
      if (done) {
        pIdx = (pIdx + 1) % 2; // alterna entre Arena media y Suelo blando para vista fluida
        spt = { stage: 1, n1: 0, n2: 0, n3: 0 };
        syncSpt(0);
      } else {
        blow(2);
      }
    }, 1150);
    syncSpt(0);
  }

  /* =========================================================
     2. APIQUE A CIELO ABIERTO 3D ISOMÉTRICO (INV E-101)
     ========================================================= */
  function initIsoApique() {
    const svg = el("portalApiqueSvg");
    const digBtn = el("apqDigBtn");
    if (!svg || !digBtn) return;

    const cam = new IsoCam(128, 92, 18.0);
    let apq = { depth: 0, water: false, block: false, bag: false };

    function render() {
      svg.innerHTML = "";
      const sh = attachSoftShadow(svg, "apqIsoShadow");
      const g = svgEl("g", { filter: sh });
      svg.appendChild(g);

      const sOrg = { top: "#5c8340", left: "#7c5e3c", right: "#5c4227" };
      const sLimo = { top: "#d6bd96", left: "#c9a87c", right: "#a48258" };
      const sArc = { top: "#bfa080", left: "#b08968", right: "#8a6648" };
      const d = apq.depth; // 0..2.5 m -> z depth 0..-3.0
      const zPit = -(d / 2.5) * 3.0;

      // Bloque L trasero + ala izquierda manteniendo el hueco central [-0.7..1.4, -0.7..1.4] o abierto frontal
      // Dibujamos en 2 capas alrededor del foso [-0.7..1.35, -0.7..1.35]
      cam.cutawayStratum(g, -2.3, -2.3, 2.3, 2.3, -0.7, -0.7, -3.0, -1.8, sArc);
      cam.cutawayStratum(g, -2.3, -2.3, 2.3, 2.3, -0.7, -0.7, -1.8, -0.6, sLimo);
      cam.cutawayStratum(g, -2.3, -2.3, 2.3, 2.3, -0.7, -0.7, -0.6, 0.0, sOrg);

      // Piso dinámico del foso excavado dentro de [-0.7..2.3, -0.7..2.3] hasta zPit
      if (zPit > -3.0) {
        const floorPal = d < 0.5 ? sOrg : d < 1.5 ? sLimo : sArc;
        cam.prism(g, -0.7, -0.7, -3.0, 2.3, 2.3, zPit, floorPal);
      }

      // Talud derecho/frontal bajo (borde de excavación en planta)
      cam.prism(g, 1.35, -0.7, -3.0, 2.3, 2.3, 0.0, { top: "rgba(92,131,64,0.22)", left: "rgba(176,137,104,0.16)", right: "rgba(138,102,72,0.16)" }, "rgba(100,116,139,0.35)", 0.45);

      // Montículo lateral excavado arriba-izquierda (crece con profundidad)
      if (d > 0) {
        const mh = 0.25 + d * 0.28;
        cam.poly(g, [[-2.2, -1.9, 0], [-1.0, -1.9, 0], [-1.6, -1.3, mh]], "#a47e53", "#64748b", 0.7);
        cam.poly(g, [[-2.2, -1.9, 0], [-2.2, -0.8, 0], [-1.6, -1.3, mh]], "#8a6648", "#64748b", 0.7);
      }

      // Entibado de madera 3D cuando excavación >= 1.5 m
      if (d >= 1.5) {
        const wood = { top: "#b45309", left: "#92400e", right: "#78350f" };
        cam.prism(g, -0.68, -0.68, zPit, -0.52, -0.52, 0.1, wood);
        cam.prism(g, 1.18, -0.68, zPit, 1.34, -0.52, 0.1, wood);
        cam.prism(g, -0.68, 1.18, zPit, -0.52, 1.34, 0.1, wood);
        cam.prism(g, -0.52, -0.68, -1.1, 1.2, -0.56, -0.92, wood);
        cam.prism(g, -0.68, -0.52, -1.1, -0.56, 1.2, -0.92, wood);
      }

      // Agua freática traslúcida en el foso si NF activo y d > 1.4 m
      if (apq.water && d > 1.4) {
        const zNf = -(1.4 / 2.5) * 3.0;
        if (zNf > zPit) {
          cam.prism(g, -0.68, -0.68, zPit, 1.32, 1.32, zNf, {
            top: "rgba(56,189,248,0.45)",
            left: "rgba(2,132,199,0.35)",
            right: "rgba(3,105,161,0.42)",
          }, "#0284c7", 0.7);
        }
      }

      // Bloque inalterado cúbico parafinado 30x30 cm en el fondo del foso
      if (apq.block) {
        cam.prism(g, 0.05, 0.05, zPit, 0.72, 0.72, zPit + 0.68, {
          top: "#fbbf24",
          left: "#d97706",
          right: "#b45309",
        }, "#0f172a", 0.9);
      }

      // Marcador de cota
      const topPt = cam.p(2.45, 0.0, 0);
      const botPt = cam.p(2.45, 0.0, zPit);
      const mLine = svgEl("line", { x1: topPt[0], y1: topPt[1], x2: botPt[0], y2: botPt[1], stroke: "var(--primary)", "stroke-width": "1.6" });
      const mTxt = svgEl("text", { x: botPt[0] + 4, y: botPt[1] + 2, "font-size": "8", "font-weight": "700", fill: "var(--primary)" });
      mTxt.textContent = `${d.toFixed(1)} m`;
      g.append(mLine, mTxt);

      // Etiquetas estratos
      [["0–0.5m Org", -0.3], ["0.5–1.5m ML", -1.2], ["1.5–2.5m CL", -2.4]].forEach((row) => {
        const pt = cam.p(-2.48, 1.95, row[1]);
        const t = svgEl("text", { x: pt[0] - 4, y: pt[1], "text-anchor": "end", "font-size": "7", fill: "currentColor", opacity: "0.85" });
        t.textContent = row[0];
        g.appendChild(t);
      });

      el("apqDepthTxt").textContent = `${d.toFixed(1)} / 2.5 m`;
      el("apqShoringTxt").textContent = d >= 1.5 ? "Activo (≥1.5m)" : "No req.";
      el("apqSamplesTxt").textContent = apq.block ? "Alt. + Bloque" : apq.bag ? "Alterada (M-1)" : "0";
      el("apqStratumTxt").textContent = d === 0 ? "Superficie (0.0 m)" : d <= 0.5 ? "Capa orgánica" : d <= 1.5 ? "Limo residual (ML)" : "Arcilla firme (CL)";
      el("apqMsg").textContent = apq.water && d >= 1.5
        ? "Nivel freático interceptado a 1.40 m: requiere achique para tallado."
        : apq.block
          ? "Bloque cúbico inalterado 30×30 cm parafinado y muestra alterada listos."
          : "Excava por tramos (+0.5 m) para observar el entibado y tallar bloque.";
    }

    const digStep = () => {
      if (apq.depth < 2.5) {
        apq.depth = Math.round((apq.depth + 0.5) * 10) / 10;
        if (apq.depth >= 1.0) apq.bag = true;
      }
      render();
    };
    const auto = createAutoCycle(svg, () => {
      if (apq.depth < 2.5) {
        apq.depth = Math.round((apq.depth + 0.5) * 10) / 10;
        if (apq.depth >= 1.0) apq.bag = true;
        if (apq.depth >= 2.0) apq.water = true;
        if (apq.depth >= 2.5) apq.block = true;
      } else {
        apq = { depth: 0.5, water: false, block: false, bag: false };
      }
      render();
    }, 1750);
    digBtn.addEventListener("click", () => { auto.pauseByUser(); digStep(); });
    svg.style.cursor = "pointer";
    svg.addEventListener("click", () => { auto.pauseByUser(); digStep(); });
    el("apqBlockBtn").addEventListener("click", () => {
      auto.pauseByUser();
      if (apq.depth < 1.5) apq.depth = 1.5;
      apq.bag = true;
      apq.block = true;
      render();
    });
    el("apqWaterBtn").addEventListener("click", () => {
      auto.pauseByUser();
      apq.water = !apq.water;
      render();
    });
    el("apqResetBtn").addEventListener("click", () => {
      apq = { depth: 0, water: false, block: false, bag: false };
      render();
      auto.resume();
    });
    apq = { depth: 1.5, water: false, block: false, bag: true };
    render();
  }

  /* =========================================================
     3. PERFORACIÓN ROTATORIA 3D · TCR Y RQD (ASTM D6032)
     ========================================================= */
  function initIsoRqd() {
    const svg = el("portalRqdSvg");
    const runBtn = el("rqdRunBtn");
    if (!svg || !runBtn) return;

    const cam = new IsoCam(62, 76, 14.2);
    const modes = {
      fractured: [14, 7, 18, 6, 8, 22, 5, 16, 7, 11],
      sound: [26, 22, 18, 9, 28, 24, 15],
    };
    let mode = "fractured";
    let ran = false;

    function render(drillDepth) {
      svg.innerHTML = "";
      const sh = attachSoftShadow(svg, "rqdIsoShadow");
      const g = svgEl("g", { filter: sh });
      svg.appendChild(g);

      const rock = { top: "#94a3b8", left: "#64748b", right: "#475569" };
      const topSoil = { top: "#65a30d", left: "#9ca3af", right: "#64748b" };
      // Macizo rocoso cutaway en izquierda
      cam.cutawayStratum(g, -2.0, -2.0, 1.8, 1.8, 0.0, 0.0, -4.4, -0.5, rock);
      cam.cutawayStratum(g, -2.0, -2.0, 1.8, 1.8, 0.0, 0.0, -0.5, 0.0, topSoil);

      // Barril sacatestigos NQ rotatorio en el vértice 0.35, 0.35
      const zBit = ran ? -3.6 * drillDepth : -0.4;
      cam.cyl(g, 0.35, 0.35, zBit + 1.5, 2.4, 0.16, "#475569", "#94a3b8"); // varilla
      cam.cyl(g, 0.35, 0.35, zBit + 0.25, zBit + 1.5, 0.32, "#0284c7", "#38bdf8"); // barril NQ
      cam.cyl(g, 0.35, 0.35, zBit, zBit + 0.25, 0.35, "#d97706", "#fbbf24"); // corona diamante
      const fluidLine = cam.line(g, [0.35, 0.35, 2.1], [0.35, 0.35, zBit], "#38bdf8", 1.1, "4,3");
      fluidLine.classList.add("iso-rope");

      const lbl = svgEl("text", { x: "8", y: "16", "font-size": "8", "font-weight": "700", fill: "currentColor" });
      lbl.textContent = "Barril NQ · L = 1.50 m";
      g.appendChild(lbl);

      // Caja de testigos 3D a la derecha
      const box = new IsoCam(164, 52, 13.5);
      box.prism(g, -2.4, -0.4, -6.8, 2.4, 1.2, 0.2, { top: "var(--surface)", left: "#cbd5e1", right: "#94a3b8" }, "#475569", 0.8);
      const boxLbl = svgEl("text", { x: "130", y: "16", "font-size": "8", "font-weight": "700", fill: "currentColor" });
      boxLbl.textContent = "Caja de Testigos";
      g.appendChild(boxLbl);

      const segs = modes[mode];
      if (!ran) {
        el("rqdTcrTxt").textContent = "0 %";
        el("rqdValTxt").textContent = "0 %";
        el("rqdClassTxt").textContent = "Listo para corrida";
        el("rqdMsg").textContent = "Ejecuta una corrida de 1.50 m para clasificar trozos ≥ 10 cm (ASTM D6032).";
      } else {
        let sumRec = 0;
        let sumRqd = 0;
        let col = 0;
        let zCur = -0.35;
        segs.forEach((cm) => {
          sumRec += cm;
          if (cm >= 10) sumRqd += cm;
          const segH = (cm / 35) * 1.35;
          if (zCur - segH < -6.4) {
            col++;
            zCur = -0.35;
          }
          const cx = -1.2 + col * 2.2;
          const isRqd = cm >= 10;
          box.cyl(g, cx, 0.55, zCur - segH, zCur - 0.05, 0.42, isRqd ? "#0f766e" : "#d97706", isRqd ? "#14b8a6" : "#f59e0b");
          zCur -= segH + 0.14;
        });
        const tcr = Math.round((sumRec / 150) * 100);
        const rqd = Math.round((sumRqd / 150) * 100);
        const qClass = rqd >= 90 ? "Excelente (90–100%)" : rqd >= 75 ? "Buena (75–90%)" : rqd >= 50 ? "Regular (50–75%)" : rqd >= 25 ? "Mala (25–50%)" : "Muy Mala (<25%)";
        el("rqdTcrTxt").textContent = `${tcr} % (${sumRec} cm)`;
        el("rqdValTxt").textContent = `${rqd} % (${sumRqd} cm)`;
        el("rqdClassTxt").textContent = qClass;
        el("rqdMsg").textContent = `Corrida ${mode === "sound" ? "macizo sano" : "roca fracturada"}: Σ≥10 cm = ${sumRqd} cm / 150 cm.`;
      }

      const leg = svgEl("text", { x: "118", y: "178", "font-size": "7.2", fill: "#0f766e" });
      leg.innerHTML = '■ ≥10 cm (RQD)  <tspan fill="#d97706">■ &lt;10 cm</tspan>';
      g.appendChild(leg);
    }

    const auto = createAutoCycle(svg, () => {
      if (!ran) {
        ran = true;
      } else {
        mode = mode === "fractured" ? "sound" : "fractured";
      }
      render(1);
    }, 3000);

    runBtn.addEventListener("click", () => {
      auto.pauseByUser();
      ran = true;
      render(1);
    });
    el("rqdFractBtn").addEventListener("click", () => {
      auto.pauseByUser();
      mode = "fractured";
      ran = true;
      render(1);
    });
    el("rqdSoundBtn").addEventListener("click", () => {
      auto.pauseByUser();
      mode = "sound";
      ran = true;
      render(1);
    });
    ran = true;
    render(1);
  }

  /* =========================================================
     4. CUCHARA DE CASAGRANDE 3D Y CARTA USCS (ASTM D4318)
     ========================================================= */
  function initIsoAtterberg() {
    const svg = el("portalAtterbergSvg");
    const dropBtn = el("attDropBtn");
    if (!svg || !dropBtn) return;

    const cam = new IsoCam(84, 70, 14.5);
    const soils = [
      { code: "CH", label: "Suelo: CH", ll: 68, lp: 27, desc: "CH · Arcilla alta plasticidad" },
      { code: "CL", label: "Suelo: CL", ll: 39, lp: 18, desc: "CL · Arcilla baja plasticidad" },
      { code: "ML", label: "Suelo: ML", ll: 42, lp: 31, desc: "ML · Limo compresible" },
    ];
    let sIdx = 0;
    let blows = 0;

    function render(lift) {
      svg.innerHTML = "";
      const sh = attachSoftShadow(svg, "attIsoShadow");
      const g = svgEl("g", { filter: sh });
      svg.appendChild(g);

      const s = soils[sIdx];
      const ip = s.ll - s.lp;
      const frac = Math.min(1, blows / 25);

      // Base de ebonita 3D isométrica
      cam.prism(g, -2.5, -1.6, 0, 2.2, 1.4, 0.65, { top: "#334155", left: "#1e293b", right: "#0f172a" });
      // Soporte metálico & manivela derecha
      cam.prism(g, 1.35, -0.5, 0.65, 2.0, 0.5, 1.65, { top: "#94a3b8", left: "#64748b", right: "#475569" });
      cam.cyl(g, 2.2, 0.0, 1.25 - lift * 0.25, 1.45 - lift * 0.25, 0.32, "#cbd5e1", "#e2e8f0");

      // Cazuela de bronce levantándose 10 mm y cayendo sobre la base
      const cupZ = 0.68 + lift;
      cam.cyl(g, -0.35, 0.0, cupZ, cupZ + 0.55, 1.25, "#b45309", "#d97706");
      // Torta de suelo y ranura V central que cierra hacia 13 mm
      cam.cyl(g, -0.35, 0.0, cupZ + 0.55, cupZ + 0.72, 1.05, "#7c5e3c", "#8d6e63");
      const gap = Math.max(0.03, 0.28 * (1 - frac));
      cam.prism(g, -1.15, -gap, cupZ + 0.66, 0.45, gap, cupZ + 0.76, { top: "var(--surface-alt)", left: "#cbd5e1", right: "#94a3b8" }, "none", 0);

      // Etiquetas superiores
      const t1 = svgEl("text", { x: "10", y: "16", "font-size": "8", "font-weight": "700", fill: "currentColor" });
      t1.textContent = "Cazuela Casagrande (caída 10 mm)";
      const t2 = svgEl("text", { x: "10", y: "28", "font-size": "7.3", fill: "var(--primary)" });
      t2.textContent = blows >= 25 ? "Ranura cerrada 13 mm (LL alcanzado)" : `Ranura abierta: ${(2.0 * (1 - frac)).toFixed(1)} mm`;
      g.append(t1, t2);

      // Carta de Plasticidad Casagrande (parte inferior)
      g.append(
        svgEl("line", { x1: "26", y1: "168", x2: "202", y2: "168", stroke: "#64748b", "stroke-width": "1" }),
        svgEl("line", { x1: "26", y1: "108", x2: "26", y2: "168", stroke: "#64748b", "stroke-width": "1" }),
        svgEl("line", { x1: "114", y1: "108", x2: "114", y2: "168", stroke: "#94a3b8", "stroke-width": "0.9", "stroke-dasharray": "3,2" }),
        svgEl("line", { x1: "61", y1: "168", x2: "196", y2: "110", stroke: "var(--primary)", "stroke-width": "1.3" })
      );
      [["CH", 132, 118, "var(--primary)"], ["CL", 82, 140, "currentColor"], ["MH", 156, 152, "currentColor"], ["ML", 80, 162, "currentColor"], ["LL (%)", 172, 179, "#64748b"]].forEach((lbl) => {
        const tl = svgEl("text", { x: lbl[1], y: lbl[2], "font-size": "7.2", fill: lbl[3] });
        tl.textContent = lbl[0];
        g.appendChild(tl);
      });
      const cx = 26 + (s.ll / 100) * 176;
      const cy = 168 - (ip / 60) * 60;
      g.appendChild(svgEl("circle", { cx: cx.toFixed(1), cy: cy.toFixed(1), r: "4.5", fill: "#0f766e", stroke: "#ffffff", "stroke-width": "1.2" }));

      el("attBlowsTxt").textContent = `${blows} / 25`;
      el("attLimitsTxt").textContent = `${s.ll} / ${s.lp}`;
      el("attIpTxt").textContent = `${ip} %`;
      el("attUscsTxt").textContent = s.desc;
      el("attSoilBtn").textContent = s.label;
      el("attMsg").textContent = blows >= 25
        ? `LL = ${s.ll} % · IP = ${ip} % clasificado ${s.code} en Carta de Casagrande.`
        : `Pulsa o mantén para girar la manivela hasta cerrar 13 mm en N = 25.`;
    }

    const doDrop = (n) => {
      if (blows >= 25) return;
      blows = Math.min(25, blows + n);
      render(0.55);
      setTimeout(() => render(0), 140);
    };

    const auto = createAutoCycle(svg, () => {
      if (blows >= 25) {
        sIdx = (sIdx + 1) % soils.length;
        blows = 5;
        render(0);
      } else {
        doDrop(5);
      }
    }, 1050);

    bindPressHold(dropBtn, () => { auto.pauseByUser(); doDrop(1); }, 185);
    el("attAutoBtn").addEventListener("click", () => {
      auto.pauseByUser();
      blows = 25;
      render(0);
    });
    el("attSoilBtn").addEventListener("click", () => {
      auto.pauseByUser();
      sIdx = (sIdx + 1) % soils.length;
      blows = 25;
      render(0);
    });
    blows = 15;
    render(0);
  }

  /* =========================================================
     5. CORTE DIRECTO 3D ISOMÉTRICO (ASTM D3080)
     ========================================================= */
  function initIsoShear() {
    const svg = el("portalShearSvg");
    const runBtn = el("shrRunBtn");
    if (!svg || !runBtn) return;

    const cam = new IsoCam(94, 58, 13.5);
    const sigmas = [50, 100, 200];
    const trueC = 18.0;
    const truePhiRad = (29.0 * Math.PI) / 180.0;
    let sIdx = 1;
    let tested = {};

    function render(shearDx) {
      svg.innerHTML = "";
      const sh = attachSoftShadow(svg, "shrIsoShadow");
      const g = svgEl("g", { filter: sh });
      svg.appendChild(g);

      const sig = sigmas[sIdx];
      const brassBot = { top: "#94a3b8", left: "#64748b", right: "#475569" };
      const brassTop = { top: "#cbd5e1", left: "#94a3b8", right: "#64748b" };
      const soilPal = { top: "#d4a373", left: "#b08968", right: "#8a6648" };

      // Mitad inferior móvil (desplazada +shearDx en x)
      cam.prism(g, -1.6 + shearDx, -1.4, -0.9, 1.6 + shearDx, 1.4, 0.0, brassBot);
      // Muestra de suelo intermedia expuesta al cizallar
      cam.prism(g, -1.2 + shearDx * 0.5, -1.0, 0.0, 1.2 + shearDx * 0.5, 1.0, 0.45, soilPal);
      // Plano de falla tangencial rojo
      cam.line(g, [-1.5, 1.4, 0.22], [1.9, 1.4, 0.22], "#ef4444", 1.2, "3,2");
      // Mitad superior fija
      cam.prism(g, -1.6, -1.4, 0.45, 1.6, 1.4, 1.35, brassTop);
      // Pistón de carga normal vertical arriba
      cam.cyl(g, 0.0, 0.0, 1.35, 2.55, 0.34, "#d97706", "#fbbf24");
      cam.line(g, [0, 0, 3.1], [0, 0, 2.55], "#b45309", 2.0);
      // Vector empuje horizontal T
      cam.line(g, [-2.7 + shearDx, 0, -0.45], [-1.7 + shearDx, 0, -0.45], "var(--primary)", 2.1);

      const nLbl = svgEl("text", { x: "120", y: "26", "font-size": "8", "font-weight": "700", fill: "#d97706" });
      nLbl.textContent = `σₙ = ${sig} kPa`;
      g.appendChild(nLbl);

      // Gráfica Mohr-Coulomb abajo
      g.append(
        svgEl("line", { x1: "24", y1: "168", x2: "202", y2: "168", stroke: "#64748b", "stroke-width": "1" }),
        svgEl("line", { x1: "24", y1: "108", x2: "24", y2: "168", stroke: "#64748b", "stroke-width": "1" })
      );
      const ptsKeys = Object.keys(tested).map(Number).sort((a, b) => a - b);
      if (ptsKeys.length >= 2) {
        g.appendChild(
          svgEl("line", {
            x1: "24",
            y1: "161.2",
            x2: "196",
            y2: "111.4",
            stroke: "var(--accent)",
            "stroke-width": "1.6",
            "stroke-dasharray": "4,2",
          })
        );
      }
      ptsKeys.forEach((sv) => {
        const tv = tested[sv];
        const px = 24 + (sv / 240) * 172;
        const py = 168 - (tv / 160) * 60;
        g.appendChild(svgEl("circle", { cx: px.toFixed(1), cy: py.toFixed(1), r: "4", fill: "#005f9e", stroke: "#ffffff", "stroke-width": "1" }));
      });
      [["σₙ (kPa)", 155, 179], ["τ (kPa)", 28, 117]].forEach((l) => {
        const tl = svgEl("text", { x: l[1], y: l[2], "font-size": "7", fill: "#64748b" });
        tl.textContent = l[0];
        g.appendChild(tl);
      });

      el("shrSigmaBtn").textContent = `σₙ: ${sig} kPa`;
      el("shrSigmaTxt").textContent = `${sig} kPa`;
      const tauVal = tested[sig];
      el("shrTauTxt").textContent = tauVal !== undefined ? `${tauVal.toFixed(1)} kPa` : "—";
      el("shrCountTxt").textContent = `${ptsKeys.length} / 3`;
      if (ptsKeys.length >= 2) {
        el("shrPhiTxt").textContent = "c' = 18.0 kPa · φ' = 29.0°";
        el("shrMsg").textContent = `Envolvente Mohr-Coulomb ajustada con ${ptsKeys.length} puntos: τ = 18.0 + σₙ·tan(29°).`;
      } else {
        el("shrPhiTxt").textContent = "Cizalla ≥ 2 cargas σₙ";
        el("shrMsg").textContent = `Alterna σₙ (50 / 100 / 200 kPa) y pulsa "Cizallar" para ajustar c' y φ'.`;
      }
    }

    const shearOnce = () => {
      const sig = sigmas[sIdx];
      tested[sig] = Math.round((trueC + sig * Math.tan(truePhiRad)) * 10) / 10;
      render(0.85);
      setTimeout(() => render(0), 650);
    };

    const auto = createAutoCycle(svg, () => {
      if (Object.keys(tested).length >= 3) {
        tested = {};
        sIdx = 0;
        shearOnce();
      } else {
        sIdx = Object.keys(tested).length % sigmas.length;
        shearOnce();
      }
    }, 2000);

    runBtn.addEventListener("click", () => {
      auto.pauseByUser();
      shearOnce();
    });
    el("shrSigmaBtn").addEventListener("click", () => {
      auto.pauseByUser();
      sIdx = (sIdx + 1) % sigmas.length;
      render(0);
    });
    el("shrResetBtn").addEventListener("click", () => {
      tested = {};
      render(0);
      auto.resume();
    });
    tested[50] = Math.round((trueC + 50 * Math.tan(truePhiRad)) * 10) / 10;
    tested[100] = Math.round((trueC + 100 * Math.tan(truePhiRad)) * 10) / 10;
    render(0);
  }

  /* =========================================================
     6. ESTABILIDAD DE TALUDES 3D ISOMÉTRICO (BISHOP + ANCLAJES)
     ========================================================= */
  function initIsoSlope() {
    const svg = el("portalSlopeSvg");
    const ancBtn = el("slpAnchorBtn");
    if (!svg || !ancBtn) return;

    const cam = new IsoCam(118, 126, 12.2);
    const ruVals = [0.0, 0.25, 0.45];
    const khVals = [0.0, 0.15, 0.25];
    let ruIdx = 1;
    let khIdx = 0;
    let anchors = false;

    function render() {
      svg.innerHTML = "";
      const sh = attachSoftShadow(svg, "slopeIsoShadow");
      const g = svgEl("g", { filter: sh });
      svg.appendChild(g);

      const ru = ruVals[ruIdx];
      const kh = khVals[khIdx];
      // Calibrated Bishop-like response for H=12m, beta=38 deg, c'=22 kPa, phi'=28 deg
      let fs = 1.88 * (1 - 0.62 * ru) / (1 + 2.15 * kh) + (anchors ? 0.36 : 0.0);
      fs = Math.max(0.55, Math.round(fs * 100) / 100);
      const slipShift = fs < 1.05 ? 0.48 : fs < 1.25 ? 0.16 : 0.0;

      // Base rocosa inferior
      cam.prism(g, -4.6, -2.5, -1.6, 4.6, 2.5, 0.0, { top: "#94a3b8", left: "#64748b", right: "#475569" });

      // Bloque izquierdo (corona alta del talud, x: -4.6..-0.6, z: 0..3.8)
      // Cara trasera y perfiles del talud en 3D
      const crestX = -0.7;
      const toeX = 2.1;
      const topZ = 3.7;
      // Polígono perfil talud frontal (y = 2.5) y trasero (y = -2.5)
      const profFront = [[-4.6, 2.5, 0], [-4.6, 2.5, topZ], [crestX, 2.5, topZ], [toeX, 2.5, 0.45], [4.6, 2.5, 0.45], [4.6, 2.5, 0]];
      const profRight = [[4.6, -2.5, 0], [4.6, -2.5, 0.45], [4.6, 2.5, 0.45], [4.6, 2.5, 0]];
      const faceCrest = [[-4.6, -2.5, topZ], [crestX, -2.5, topZ], [crestX, 2.5, topZ], [-4.6, 2.5, topZ]];
      const faceSlope = [[crestX, -2.5, topZ], [toeX, -2.5, 0.45], [toeX, 2.5, 0.45], [crestX, 2.5, topZ]];
      const faceToe = [[toeX, -2.5, 0.45], [4.6, -2.5, 0.45], [4.6, 2.5, 0.45], [toeX, 2.5, 0.45]];

      cam.poly(g, profFront, "#c9a374", "rgba(15,23,42,0.45)", 0.75);
      cam.poly(g, profRight, "#9d7952", "rgba(15,23,42,0.45)", 0.75);
      cam.poly(g, faceCrest, "#86a873", "rgba(15,23,42,0.35)", 0.65);
      cam.poly(g, faceSlope, "#a7c492", "rgba(15,23,42,0.35)", 0.65);
      cam.poly(g, faceToe, "#7c9f69", "rgba(15,23,42,0.35)", 0.65);

      // Nivel freático azul sobre el corte frontal cuando ru > 0
      if (ru > 0.01) {
        const wzL = 0.7 + ru * 5.1;
        const wzM = 0.55 + ru * 3.4;
        cam.poly(
          g,
          [[-4.6, 2.52, 0.05], [-4.6, 2.52, wzL], [0.5, 2.52, wzM], [toeX, 2.52, 0.48], [4.6, 2.52, 0.35], [4.6, 2.52, 0.05]],
          "rgba(56,189,248,0.28)",
          "#0284c7",
          1.15
        );
      }

      // Arco de falla circular sobre la cara frontal y proyección en la cara del talud
      const arcPts = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const ax = -2.35 + t * 4.45;
        const az = topZ * (1 - t) + 0.45 * t - Math.sin(t * Math.PI) * 1.65;
        arcPts.push([ax + slipShift * 0.55, 2.55, Math.max(0.08, az - slipShift * 0.35)]);
      }
      const wedgePoly = [[-2.35 + slipShift * 0.55, 2.55, topZ - slipShift * 0.35], [crestX + slipShift * 0.55, 2.55, topZ - slipShift * 0.35], [toeX + slipShift * 0.55, 2.55, 0.45 - slipShift * 0.15], ...[...arcPts].reverse()];
      const wedgeFill = fs < 1.05 ? "rgba(220,38,38,0.28)" : fs < 1.5 ? "rgba(217,119,6,0.20)" : "rgba(15,118,110,0.16)";
      const arcCol = fs < 1.05 ? "#dc2626" : fs < 1.5 ? "#d97706" : "#0f766e";
      cam.poly(g, wedgePoly, wedgeFill, "none", 0);
      for (let i = 0; i < arcPts.length - 1; i++) {
        cam.line(g, arcPts[i], arcPts[i + 1], arcCol, 2.0, "4,2");
      }
      // Grieta en corona en la cara superior
      cam.line(g, [-2.35, -2.5, topZ + 0.03], [-2.35, 2.5, topZ + 0.03], arcCol, 1.5, "3,2");

      // Anclajes activos postensados si están encendidos
      if (anchors) {
        [
          { sx: 0.15, sz: 2.75, tx: -3.2, tz: 1.55 },
          { sx: 0.95, sz: 1.80, tx: -2.5, tz: 0.65 },
        ].forEach((a) => {
          cam.line(g, [a.sx, 2.58, a.sz], [a.tx, 2.58, a.tz], "#f59e0b", 2.1);
          cam.line(g, [a.tx + 0.9, 2.58, a.tz + 0.32], [a.tx, 2.58, a.tz], "#b45309", 4.0);
          const hd = cam.p(a.sx, 2.58, a.sz);
          g.appendChild(svgEl("rect", { x: (hd[0] - 3).toFixed(1), y: (hd[1] - 3).toFixed(1), width: "6", height: "6", fill: "#fbbf24", stroke: "#78350f", "stroke-width": "0.9" }));
        });
      }

      // Vector sísmico kh
      if (kh > 0) {
        cam.line(g, [-3.3, 0, topZ + 1.1], [-1.3, 0, topZ + 1.1], "#dc2626", 2.2);
        const tip = cam.p(-1.3, 0, topZ + 1.1);
        g.appendChild(svgEl("polygon", { points: `${tip[0].toFixed(1)},${tip[1].toFixed(1)} ${(tip[0] - 7).toFixed(1)},${(tip[1] - 3).toFixed(1)} ${(tip[0] - 5).toFixed(1)},${(tip[1] + 4).toFixed(1)}`, fill: "#dc2626" }));
        const kl = svgEl("text", { x: "18", y: "20", "font-size": "8.5", "font-weight": "700", fill: "#dc2626" });
        kl.textContent = `Sismo kh = ${kh.toFixed(2)}g`;
        g.appendChild(kl);
      }

      // Etiqueta FS flotante integrada al plano
      const pillCol = fs >= (kh > 0 ? 1.05 : 1.5) ? "#0e4d42" : fs >= 1.05 ? "#b45309" : "#b91c1c";
      const gBadge = svgEl("g");
      gBadge.appendChild(svgEl("rect", { x: "148", y: "10", width: "68", height: "22", rx: "3", fill: pillCol }));
      const ft = svgEl("text", { x: "182", y: "24.5", "text-anchor": "middle", "font-size": "9.5", "font-weight": "700", "font-family": "IBM Plex Mono, Consolas, monospace", fill: "#ffffff" });
      ft.textContent = `FS = ${fs.toFixed(2)}`;
      gBadge.appendChild(ft);
      svg.appendChild(gBadge);

      // Actualizar contadores
      ancBtn.textContent = anchors ? "Anclajes: ON" : "Anclajes: OFF";
      el("slpRuBtn").textContent = `ru: ${ru.toFixed(2)}`;
      el("slpKhBtn").textContent = `kh: ${kh.toFixed(2)}`;
      el("slpFsTxt").textContent = fs.toFixed(2);
      el("slpFsTxt").style.color = pillCol;
      el("slpRuTxt").textContent = `${ru.toFixed(2)} | k=${kh.toFixed(2)}`;
      el("slpAncTxt").textContent = anchors ? "2×140 kN/m" : "Ninguno";
      const minReq = kh > 0 ? 1.05 : 1.5;
      const ok = fs >= minReq;
      el("slpStatusTxt").textContent = ok
        ? `CUMPLE NSR-10 (≥ ${minReq.toFixed(2)})`
        : fs < 1.05
        ? "INESTABLE — Falla activa"
        : `MARGINAL (< ${minReq.toFixed(2)})`;
      el("slpStatusTxt").style.color = pillCol;
      el("slpMsg").textContent = ok
        ? `Estabilidad verificada en Slope (Bishop): FS = ${fs.toFixed(2)} ≥ ${minReq.toFixed(2)} (${kh > 0 ? "sismo" : "estático"}).`
        : `FS = ${fs.toFixed(2)} por debajo del umbral NSR-10 (${minReq.toFixed(2)}): activa anclajes o reduce ru.`;
    }

    const scenarios = [
      { ru: 1, kh: 0, anc: false },
      { ru: 2, kh: 1, anc: false },
      { ru: 2, kh: 1, anc: true },
      { ru: 0, kh: 0, anc: true },
    ];
    let scIdx = 0;
    const auto = createAutoCycle(svg, () => {
      scIdx = (scIdx + 1) % scenarios.length;
      ruIdx = scenarios[scIdx].ru;
      khIdx = scenarios[scIdx].kh;
      anchors = scenarios[scIdx].anc;
      render();
    }, 2600);

    ancBtn.addEventListener("click", () => { auto.pauseByUser(); anchors = !anchors; render(); });
    el("slpRuBtn").addEventListener("click", () => { auto.pauseByUser(); ruIdx = (ruIdx + 1) % ruVals.length; render(); });
    el("slpKhBtn").addEventListener("click", () => { auto.pauseByUser(); khIdx = (khIdx + 1) % khVals.length; render(); });
    el("slpResetBtn").addEventListener("click", () => { ruIdx = 1; khIdx = 0; anchors = false; scIdx = 0; render(); auto.resume(); });
    render();
  }

  /* =========================================================
     7. COMPACTACIÓN PROCTOR & CBR 3D (INV E-141 / E-148)
     ========================================================= */
  function initIsoProctor() {
    const svg = el("portalProctorSvg");
    const runBtn = el("prcCompactBtn");
    if (!svg || !runBtn) return;

    const cam = new IsoCam(58, 72, 11.8);
    const pts = [
      { w: 9.5, gd: 18.45 },
      { w: 12.0, gd: 19.62 },
      { w: 14.5, gd: 20.38 },
      { w: 17.0, gd: 19.78 },
      { w: 19.5, gd: 18.65 },
    ];
    let count = 2;

    function render(ramDrop) {
      svg.innerHTML = "";
      const sh = attachSoftShadow(svg, "prcIsoShadow");
      const g = svgEl("g", { filter: sh });
      svg.appendChild(g);

      // Base metálica + molde Proctor cilíndrico + capas compactadas
      cam.prism(g, -2.0, -2.0, -0.45, 2.0, 2.0, 0.0, { top: "#94a3b8", left: "#64748b", right: "#475569" });
      const fillH = Math.min(2.3, 0.45 * Math.max(1, count));
      cam.cyl(g, 0, 0, 0.0, 2.4, 1.38, "rgba(148,163,184,0.36)", "rgba(203,213,225,0.45)", "#475569");
      cam.cyl(g, 0, 0, 0.02, fillH, 1.24, "#b08968", "#d4a373", "#7c5a3c");
      // Mazo de compactación animado
      const ramZ0 = fillH + (ramDrop ? 0.05 : 1.05);
      cam.cyl(g, 0, 0, ramZ0, ramZ0 + 0.95, 0.46, "#334155", "#94a3b8", "#0f172a");
      cam.line(g, [0, 0, ramZ0 + 0.95], [0, 0, ramZ0 + 2.05], "#64748b", 2.0);

      // Curva Proctor + ZAV a la derecha
      const x0 = 114, y0 = 152, pw = 92, ph = 116;
      g.append(
        svgEl("line", { x1: x0, y1: y0, x2: x0 + pw, y2: y0, stroke: "#64748b", "stroke-width": "1" }),
        svgEl("line", { x1: x0, y1: y0 - ph, x2: x0, y2: y0, stroke: "#64748b", "stroke-width": "1" })
      );
      const sx = (w) => x0 + ((w - 8) / 13) * pw;
      const sy = (gd) => y0 - ((gd - 17.8) / 3.4) * ph;

      // Curva ZAV punteada azul (Gs=2.68)
      const zavD = [10, 12, 14, 16, 18, 20].map((w, i) => {
        const gdz = (2.68 * 9.81) / (1 + 2.68 * (w / 100));
        return `${i === 0 ? "M" : "L"} ${sx(w).toFixed(1)} ${Math.max(y0 - ph, sy(gdz)).toFixed(1)}`;
      }).join(" ");
      g.appendChild(svgEl("path", { d: zavD, fill: "none", stroke: "#0284c7", "stroke-width": "1.2", "stroke-dasharray": "3,2" }));

      const shown = pts.slice(0, count);
      if (shown.length >= 2) {
        const curveD = shown.map((p, i) => `${i === 0 ? "M" : "L"} ${sx(p.w).toFixed(1)} ${sy(p.gd).toFixed(1)}`).join(" ");
        g.appendChild(svgEl("path", { d: curveD, fill: "none", stroke: "#0f766e", "stroke-width": "2" }));
      }
      shown.forEach((p) => {
        g.appendChild(svgEl("circle", { cx: sx(p.w).toFixed(1), cy: sy(p.gd).toFixed(1), r: "3.4", fill: "#dc2626", stroke: "#ffffff", "stroke-width": "0.9" }));
      });
      [["w (%)", x0 + 62, y0 + 13], ["γd", x0 + 4, y0 - ph + 9], ["ZAV", x0 + 66, y0 - ph + 16]].forEach((l) => {
        const t = svgEl("text", { x: l[1], y: l[2], "font-size": "7.2", fill: l[0] === "ZAV" ? "#0284c7" : "#64748b" });
        t.textContent = l[0];
        g.appendChild(t);
      });

      const best = shown.reduce((a, b) => (b.gd > a.gd ? b : a), shown[0] || { w: 0, gd: 0 });
      el("prcPtsTxt").textContent = `${count} / 5`;
      el("prcOptTxt").textContent = count >= 3 ? `${best.gd.toFixed(2)} kN/m³` : "Pendiente";
      el("prcWoptTxt").textContent = count >= 3 ? `${best.w.toFixed(1)} %` : `${(shown[shown.length - 1]?.w || 0).toFixed(1)} %`;
      el("prcCbrTxt").textContent = count >= 4 ? "CBR 95% = 42.5 % · Mr = 212 MPa" : "Compacta ≥ 4 puntos";
      el("prcMsg").textContent = count >= 5
        ? `Curva Proctor Modificado completa (GeoLab): γd máx = ${best.gd.toFixed(2)} kN/m³ con w ópt = ${best.w.toFixed(1)} %.`
        : `Pulsa "Compactar" para agregar humedades (punto ${count}/5) y hallar γd máx y CBR.`;
    }

    const auto = createAutoCycle(svg, () => {
      count = count < pts.length ? count + 1 : 1;
      render(true);
      setTimeout(() => render(false), 200);
    }, 1500);

    runBtn.addEventListener("click", () => {
      auto.pauseByUser();
      if (count < pts.length) count += 1;
      render(true);
      setTimeout(() => render(false), 180);
    });
    el("prcAutoBtn").addEventListener("click", () => { auto.pauseByUser(); count = 5; render(false); });
    el("prcResetBtn").addEventListener("click", () => { count = 1; render(false); auto.resume(); });
    count = 3;
    render(false);
  }

  function initIsoHydro() {
    const svg = el("portalHydroSvg");
    const stormBtn = el("hydStormBtn");
    if (!svg || !stormBtn) return;

    const cam = new IsoCam(108, 122, 16.5);
    const r15Options = [30, 65, 115];
    let r15Idx = 1;
    let r3 = 22;

    function render(flash = false) {
      svg.innerHTML = "";
      const sh = attachSoftShadow(svg, "hydroIsoShadow");
      const g = svgEl("g", { filter: sh });
      svg.appendChild(g);
      const r15 = r15Options[r15Idx];
      const thr = Math.max(5, 70 - 0.47 * r15);
      const trig = r3 >= thr;
      const sat = Math.min(1, (r15 + r3) / 175);

      // Bloque basal de cuenca andina en corte isométrico
      cam.poly(g, [[-3.1, 2.2, -1.7], [3.1, 2.2, -1.7], [3.1, 2.2, -0.35], [-3.1, 2.2, 1.55]], "#78716c", "#44403c", 0.7);
      cam.poly(g, [[3.1, -2.2, -1.7], [3.1, 2.2, -1.7], [3.1, 2.2, -0.35], [3.1, -2.2, -0.35]], "#57534e", "#44403c", 0.7);
      // Subsuelo húmedo / infiltración SCS
      const infZ = -1.1 + sat * 0.95;
      const infNode = cam.poly(g, [[-3.1, 2.2, -1.7], [3.1, 2.2, -1.7], [3.1, 2.2, Math.min(-0.4, infZ)], [-3.1, 2.2, Math.min(1.15, infZ + 0.95)]], "#1b5e8a", null, 0);
      infNode.setAttribute("fill-opacity", "0.38");

      // Ladera alta y valle fluvial
      cam.poly(g, [[-3.1, -2.2, 1.55], [0.55, -2.2, 0.15], [0.55, 2.2, 0.15], [-3.1, 2.2, 1.55]], trig ? "#9a3d1d" : "#5a7c4b", "#394d32", 0.65);
      cam.poly(g, [[0.55, -2.2, 0.15], [3.1, -2.2, -0.35], [3.1, 2.2, -0.35], [0.55, 2.2, 0.15]], "#729460", "#394d32", 0.65);

      // Cauce / lámina de escorrentía creciente
      const chH = -0.32 + sat * 0.48;
      const chNode = cam.poly(g, [[1.05, -2.2, chH], [2.25, -2.2, chH], [2.25, 2.2, chH], [1.05, 2.2, chH]], "#1b5e8a", "#14496c", 0.7);
      chNode.setAttribute("fill-opacity", "0.92");

      // Estación pluviométrica IDEAM en la cresta
      cam.cyl(g, -2.1, -0.6, 1.15, 2.05, 0.24, "#cbd5e1", "#f8fafc", "#334155");
      cam.cyl(g, -2.1, -0.6, 2.05, 2.25, 0.28, "#1b5e8a", "#6cb4e0", "#0f172a");

      // Trazo continuo de lluvia animada (intensidad proporcional a R3)
      const nDrops = Math.min(16, Math.max(5, Math.round(r3 / 5)));
      for (let i = 0; i < nDrops; i++) {
        const dx = -2.6 + (i % 5) * 1.25;
        const dy = -1.6 + Math.floor(i / 5) * 1.15;
        const zTop = flash ? 3.5 : 3.25;
        const drop = cam.line(g, [dx, dy, zTop], [dx + 0.18, dy, zTop - 1.1], trig ? "#b91c1c" : "#1b5e8a", flash ? 1.6 : 1.2, "5,7");
        drop.classList.add("iso-rain");
      }

      const cn = 78;
      const sVal = 25400 / cn - 254;
      const qScs = r3 > 0.2 * sVal ? ((r3 - 0.2 * sVal) ** 2) / (r3 + 0.8 * sVal) : 0;

      el("hydR15Btn").textContent = `R15: ${r15} mm`;
      el("hydR3Txt").textContent = `${r3} mm`;
      el("hydThrTxt").textContent = `${thr.toFixed(1)} mm`;
      el("hydScsTxt").textContent = `${qScs.toFixed(1)} mm`;
      const st = el("hydStatusTxt");
      st.textContent = trig ? "DETONANTE SGC (R3 ≥ Umbral)" : "Bajo envolvente SGC";
      st.style.color = trig ? "#b91c1c" : "var(--app-accent)";
      el("hydMsg").textContent = trig
        ? `R3 (${r3} mm) supera el umbral SGC (${thr.toFixed(1)} mm) con escorrentía SCS de ${qScs.toFixed(1)} mm.`
        : `Pulsa "+ Tormenta R3" o varía R15 para explorar la envolvente detonante SGC.`;
    }

    const hydroSteps = [
      { r15: 1, r3: 22 },
      { r15: 1, r3: 42 },
      { r15: 2, r3: 64 },
      { r15: 0, r3: 28 },
    ];
    let hIdx = 0;
    const auto = createAutoCycle(svg, () => {
      hIdx = (hIdx + 1) % hydroSteps.length;
      r15Idx = hydroSteps[hIdx].r15;
      r3 = hydroSteps[hIdx].r3;
      render(true);
      setTimeout(() => render(false), 260);
    }, 2400);

    stormBtn.addEventListener("click", () => {
      auto.pauseByUser();
      r3 = Math.min(120, r3 + 18);
      render(true);
      setTimeout(() => render(false), 180);
    });
    el("hydR15Btn").addEventListener("click", () => {
      auto.pauseByUser();
      r15Idx = (r15Idx + 1) % r15Options.length;
      render(false);
    });
    el("hydResetBtn").addEventListener("click", () => {
      r3 = 22;
      r15Idx = 1;
      hIdx = 0;
      render(false);
      auto.resume();
    });
    render(false);
  }

  document.addEventListener("DOMContentLoaded", () => {
    [initIsoHydro, initIsoSpt, initIsoApique, initIsoRqd, initIsoAtterberg, initIsoShear, initIsoSlope, initIsoProctor].forEach((fn) => {
      try { fn(); } catch (err) { console.error("IsoSim init error:", err); }
    });
  });
})();
