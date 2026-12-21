/* Motor de proyección isométrica 3D -> SVG y simuladores autoanimados de campo y laboratorio para Benchline */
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

    path3d(parent, coords3d, closed, fill, stroke, sw, dash) {
      const pts = coords3d.map((c) => this.p(c[0], c[1], c[2]));
      const d =
        pts.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(" ") +
        (closed ? " Z" : "");
      const attrs = {
        d,
        fill: fill || "none",
        "stroke-linejoin": "round",
        "stroke-linecap": "round",
      };
      if (stroke) {
        attrs.stroke = stroke;
        attrs["stroke-width"] = String(sw || 1.2);
      }
      if (dash) attrs["stroke-dasharray"] = dash;
      const node = svgEl("path", attrs);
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
        stroke: stroke || "#52606d",
        "stroke-width": String(sw || 1.35),
        "stroke-linecap": "round",
      };
      if (dash) attrs["stroke-dasharray"] = dash;
      const node = svgEl("line", attrs);
      parent.appendChild(node);
      return node;
    }

    /** Dibuja prisma 3D estanco: cara frontal izq (y=y1), cara frontal der (x=x1) y cara superior (z=z1). */
    prism(parent, x0, y0, z0, x1, y1, z1, pal, stroke, sw) {
      const g = svgEl("g");
      const st = stroke || "rgba(20,25,31,0.34)";
      const w = sw !== undefined ? sw : 0.65;
      this.poly(g, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], pal.left, st, w);
      this.poly(g, [[x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0]], pal.right, st, w);
      this.poly(g, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], pal.top, st, w);
      parent.appendChild(g);
      return g;
    }

    /** Dibuja cilindro vertical isométrico centrado en (cx, cy) entre z0 y z1. */
    cyl(parent, cx, cy, z0, z1, r, bodyFill, topFill, stroke, sw) {
      const g = svgEl("g");
      const rx = r * Math.SQRT2 * COS30 * this.s;
      const ry = r * Math.SQRT2 * SIN30 * this.s;
      const bot = this.p(cx, cy, z0);
      const top = this.p(cx, cy, z1);
      const st = stroke || "rgba(20,25,31,0.44)";
      const w = sw !== undefined ? sw : 0.7;
      const d = [
        `M ${(top[0] - rx).toFixed(1)} ${top[1].toFixed(1)}`,
        `L ${(bot[0] - rx).toFixed(1)} ${bot[1].toFixed(1)}`,
        `A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 0 ${(bot[0] + rx).toFixed(1)} ${bot[1].toFixed(1)}`,
        `L ${(top[0] + rx).toFixed(1)} ${top[1].toFixed(1)} Z`,
      ].join(" ");
      g.appendChild(svgEl("path", { d, fill: bodyFill, stroke: st, "stroke-width": String(w) }));
      g.appendChild(
        svgEl("ellipse", {
          cx: top[0].toFixed(1),
          cy: top[1].toFixed(1),
          rx: rx.toFixed(1),
          ry: ry.toFixed(1),
          fill: topFill,
          stroke: st,
          "stroke-width": String(w),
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

    /** Dibuja estrato en L dejando esquina frontal [xCut..xMax, yCut..yMax] abierta para corte vertical limpio. */
    cutawayStratum(parent, xMin, yMin, xMax, yMax, xCut, yCut, z0, z1, pal) {
      const g = svgEl("g");
      this.prism(g, xMin, yMin, z0, xMax, yCut, z1, pal);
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

  function attachSoftShadow(svg, id) {
    const defs = svgEl("defs");
    const flt = svgEl("filter", { id, x: "-18%", y: "-18%", width: "136%", height: "140%" });
    flt.appendChild(
      svgEl("feDropShadow", {
        dx: "0",
        dy: "3.5",
        stdDeviation: "3.5",
        "flood-color": "#14191f",
        "flood-opacity": "0.14",
      })
    );
    defs.appendChild(flt);
    svg.appendChild(defs);
    return `url(#${id})`;
  }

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

    if (!reduced) {
      timer = setInterval(tick, intervalMs);
      syncDot();
    }

    if ("IntersectionObserver" in window && svg) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            inView = e.isIntersecting;
          });
        },
        { threshold: 0.18 }
      );
      obs.observe(svg);
    }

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
     1. CUENCA HIDRO-GEOTÉCNICA 3D & UMBRAL SGC (HIDROCLIMA)
     Bloque continuo con cauce trapezoidal excavado estanco,
     nivel de agua confinado entre orillas, suelo estratificado,
     estación IDEAM sobre pedestal y lluvia real desde nube.
     ========================================================= */
  function initIsoHydro() {
    const svg = el("portalHydroSvg");
    const stormBtn = el("hydStormBtn");
    if (!svg || !stormBtn) return;

    const cam = new IsoCam(112, 118, 16.2);
    const r15Options = [30, 65, 115];
    let r15Idx = 1;
    let r3 = 22;

    // Perfil continuo z(x) de la cuenca con cauce trapezoidal excavado en [0.45 .. 1.95]
    const profPts = [
      [-2.9, 1.55], // borde izq meseta alta
      [-1.7, 1.55], // borde der meseta (base horizontal estación IDEAM)
      [0.45, 0.22], // hombro izquierdo del cauce
      [0.82, -0.34], // fondo izq del cauce
      [1.62, -0.34], // fondo der del cauce
      [1.98, 0.22], // hombro derecho del cauce
      [2.9, 0.22], // terraza derecha
    ];

    function zTerrain(x) {
      for (let i = 0; i < profPts.length - 1; i++) {
        const [x0, z0] = profPts[i];
        const [x1, z1] = profPts[i + 1];
        if (x >= x0 && x <= x1) {
          const t = (x - x0) / (x1 - x0 || 1);
          return z0 + t * (z1 - z0);
        }
      }
      return profPts[profPts.length - 1][1];
    }

    function render(flash = false) {
      svg.innerHTML = "";
      const sh = attachSoftShadow(svg, "hydroIsoShadow");
      const g = svgEl("g", { filter: sh });
      svg.appendChild(g);

      const r15 = r15Options[r15Idx];
      const thr = Math.max(5, 70 - 0.47 * r15);
      const trig = r3 >= thr;
      const sat = Math.min(1, (r15 + r3) / 175);

      const yB = -2.0;
      const yF = 2.0;
      const zBot = -1.65;
      const zRock = -0.92;

      // 1. Basamento rocoso (cara frontal y cara derecha)
      cam.poly(g, [[-2.9, yF, zBot], [2.9, yF, zBot], [2.9, yF, zRock], [-2.9, yF, zRock + 0.35]], "#636b73", "#3b434b", 0.65);
      cam.poly(g, [[2.9, yB, zBot], [2.9, yF, zBot], [2.9, yF, zRock], [2.9, yB, zRock]], "#4c545c", "#3b434b", 0.65);

      // 2. Suelo coluvial sobre roca (cara frontal siguiendo el perfil excavado y cara derecha)
      const frontSoil = [
        [-2.9, yF, zRock + 0.35],
        ...profPts.map(([x, z]) => [x, yF, z]),
        [2.9, yF, zRock],
      ];
      cam.poly(g, frontSoil, "#9c856b", "#5c4a38", 0.65);
      cam.poly(g, [[2.9, yB, zRock], [2.9, yF, zRock], [2.9, yF, 0.22], [2.9, yB, 0.22]], "#7d6852", "#5c4a38", 0.65);

      // 3. Frente húmedo / infiltración subterránea estrictamente dentro del suelo (conectado al nivel del río)
      const zWater = -0.22 + sat * 0.34; // estrictamente en [-0.22 .. +0.12] < hombro 0.22
      const zWetL = zRock + 0.52 + sat * 0.72; // máx ~1.24 < cresta 1.55
      const zWetM = zWater + 0.08 + sat * 0.16;
      const wetPoly = [
        [-2.9, yF, zRock + 0.35],
        [-2.9, yF, Math.min(1.42, zWetL)],
        [-1.3, yF, Math.min(1.12, zWetL - 0.18)],
        [0.45, yF, Math.min(0.18, zWetM)],
        [0.82, yF, -0.34],
        [1.62, yF, -0.34],
        [1.98, yF, Math.min(0.14, zWater + 0.02)],
        [2.9, yF, Math.min(0.08, zWater - 0.03)],
        [2.9, yF, zRock],
      ];
      const infNode = cam.poly(g, wetPoly, "#1b5e8a", "#164d72", 0.5);
      infNode.setAttribute("fill-opacity", "0.42");

      // 4. Superficies topográficas (meseta, ladera, taludes del cauce, fondo y terraza)
      const slopeFill = trig ? "#9f5233" : "#5e824c";
      const flatFill = trig ? "#8d6b47" : "#6f935c";
      const bankFill = "#8f7a62";
      const bedFill = "#6f5d49";

      const stripColors = [flatFill, slopeFill, bankFill, bedFill, bankFill, flatFill];
      for (let i = 0; i < profPts.length - 1; i++) {
        const [x0, z0] = profPts[i];
        const [x1, z1] = profPts[i + 1];
        cam.poly(
          g,
          [[x0, yB, z0], [x1, yB, z1], [x1, yF, z1], [x0, yF, z0]],
          stripColors[i],
          "rgba(32,44,34,0.38)",
          0.55
        );
      }

      // 5. Lámina de agua estrictamente confinada dentro del cauce trapezoidal (cero desborde)
      const fracH = (zWater - -0.34) / (0.22 - -0.34); // en (0..0.82)
      const xWL = 0.82 - fracH * (0.82 - 0.45);
      const xWR = 1.62 + fracH * (1.98 - 1.62);
      // Superficie del río (yB -> yF)
      const riverTop = cam.poly(
        g,
        [[xWL, yB, zWater], [xWR, yB, zWater], [xWR, yF, zWater], [xWL, yF, zWater]],
        "#2176a8",
        "#155175",
        0.65
      );
      riverTop.setAttribute("fill-opacity", "0.90");
      // Sección transversal frontal del agua (en y = yF)
      const riverFront = cam.poly(
        g,
        [[xWL, yF, zWater], [xWR, yF, zWater], [1.62, yF, -0.34], [0.82, yF, -0.34]],
        "#155a85",
        "#0f4466",
        0.6
      );
      riverFront.setAttribute("fill-opacity", "0.92");
      // Brillo sutil de corriente en el cauce
      const flow = cam.line(g, [(xWL + xWR) * 0.5, yB + 0.25, zWater + 0.02], [(xWL + xWR) * 0.5, yF - 0.25, zWater + 0.02], "#bae6fd", 0.9, "4,4");
      flow.classList.add("iso-rope");

      // 6. Estación pluviométrica IDEAM asentada firmemente sobre pedestal en la meseta (z = 1.55)
      cam.prism(g, -2.55, -0.75, 1.55, -1.95, -0.15, 1.68, { top: "#cbd5e1", left: "#94a3b8", right: "#64748b" }, "#334155", 0.55);
      cam.cyl(g, -2.25, -0.45, 1.68, 2.35, 0.18, "#e2e8f0", "#f8fafc", "#334155", 0.6);
      cam.cyl(g, -2.25, -0.45, 2.35, 2.50, 0.21, "#1b5e8a", "#5aa6d6", "#1e293b", 0.6);
      // Mástil + pequeño panel solar acoplado al pedestal
      cam.line(g, [-2.05, -0.62, 1.68], [-2.05, -0.62, 2.68], "#475569", 1.15);
      cam.poly(g, [[-2.16, -0.68, 2.48], [-1.92, -0.68, 2.36], [-1.92, -0.48, 2.36], [-2.16, -0.48, 2.48]], "#1e3a5f", "#0f172a", 0.5);

      // 7. Nube de tormenta sutil + lluvia cayendo exactamente hasta el terreno zTerrain(x)
      const gSky = svgEl("g");
      svg.appendChild(gSky);
      const cloudC = cam.p(-0.35, -0.25, 3.65);
      const cloudFill = trig ? "rgba(130, 82, 72, 0.22)" : "rgba(27, 94, 138, 0.14)";
      const cloudStroke = trig ? "rgba(154, 61, 29, 0.35)" : "rgba(27, 94, 138, 0.28)";
      [
        [cloudC[0] - 24, cloudC[1] + 2, 16, 8],
        [cloudC[0] - 6, cloudC[1] - 4, 21, 10],
        [cloudC[0] + 15, cloudC[1] + 1, 17, 8],
      ].forEach(([cx, cy, rx, ry]) => {
        gSky.appendChild(svgEl("ellipse", { cx: cx.toFixed(1), cy: cy.toFixed(1), rx, ry, fill: cloudFill, stroke: cloudStroke, "stroke-width": "0.6" }));
      });

      const dropCoords = [
        [-1.35, -0.9], [-0.55, -0.6], [0.25, -0.8], [1.05, -0.5],
        [-1.05, 0.4], [-0.20, 0.5], [0.65, 0.45], [1.40, 0.55],
        [-0.70, 1.2], [0.20, 1.25], [1.15, 1.15],
      ];
      const activeDrops = Math.min(dropCoords.length, Math.max(5, Math.round(r3 / 6)));
      for (let i = 0; i < activeDrops; i++) {
        const [dx, dy] = dropCoords[i];
        const zHit = Math.max(zWater, zTerrain(dx));
        const zStart = 3.18;
        const drop = cam.line(
          gSky,
          [dx - 0.14, dy, zStart],
          [dx, dy, zHit + 0.08],
          trig ? "#b91c1c" : "#1b5e8a",
          flash ? 1.35 : 1.0,
          "4,6"
        );
        drop.setAttribute("opacity", "0.78");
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
      { r15: 1, r3: 44 },
      { r15: 2, r3: 66 },
      { r15: 0, r3: 28 },
    ];
    let hIdx = 0;
    const auto = createAutoCycle(svg, () => {
      hIdx = (hIdx + 1) % hydroSteps.length;
      r15Idx = hydroSteps[hIdx].r15;
      r3 = hydroSteps[hIdx].r3;
      render(true);
      setTimeout(() => render(false), 240);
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

  /* =========================================================
     2. ESTABILIDAD DE TALUDES 3D (SLOPE · BISHOP + ANCLAJES)
     Talud estratificado estanco, nivel freático confinado dentro
     del perfil, arco de falla con dovelas y anclajes con cabezal
     apoyado exactamente sobre la cara del talud.
     ========================================================= */
  function initIsoSlope() {
    const svg = el("portalSlopeSvg");
    const ancBtn = el("slpAnchorBtn");
    if (!svg || !ancBtn) return;

    const cam = new IsoCam(116, 128, 12.2);
    const ruVals = [0.0, 0.25, 0.45];
    const khVals = [0.0, 0.15, 0.25];
    let ruIdx = 1;
    let khIdx = 0;
    let anchors = false;

    const crestX = -0.8;
    const toeX = 2.1;
    const topZ = 3.55;
    const toeZ = 0.55;

    function zSlope(x) {
      if (x <= crestX) return topZ;
      if (x >= toeX) return toeZ;
      const t = (x - crestX) / (toeX - crestX);
      return topZ + t * (toeZ - topZ);
    }

    function xOnSlope(z) {
      const t = (topZ - z) / (topZ - toeZ);
      return crestX + t * (toeX - crestX);
    }

    function render() {
      svg.innerHTML = "";
      const sh = attachSoftShadow(svg, "slopeIsoShadow");
      const g = svgEl("g", { filter: sh });
      svg.appendChild(g);

      const ru = ruVals[ruIdx];
      const kh = khVals[khIdx];
      let fs = (1.88 * (1 - 0.62 * ru)) / (1 + 2.15 * kh) + (anchors ? 0.36 : 0.0);
      fs = Math.max(0.55, Math.round(fs * 100) / 100);

      const yB = -2.35;
      const yF = 2.35;

      // 1. Basamento rocoso firme
      cam.prism(g, -4.4, yB, -1.25, 4.4, yF, 0.0, { top: "#8d99a6", left: "#636d78", right: "#49525c" }, "#334155", 0.65);

      // 2. Estrato 2 (arcilla firme media) y Estrato 1 (suelo coluvial superior) en corte frontal y lateral
      const profFront = [
        [-4.4, yF, 0.0],
        [-4.4, yF, topZ],
        [crestX, yF, topZ],
        [toeX, yF, toeZ],
        [4.4, yF, toeZ],
        [4.4, yF, 0.0],
      ];
      cam.poly(g, profFront, "#c5a27a", "#4a3b2c", 0.7);
      // Estrato basal más oscuro en corte frontal (0..1.35 m)
      const midZ = 1.45;
      const xMid = xOnSlope(midZ);
      cam.poly(
        g,
        [[-4.4, yF, 0.0], [-4.4, yF, midZ], [xMid, yF, midZ], [toeX, yF, toeZ], [4.4, yF, toeZ], [4.4, yF, 0.0]],
        "#a8845e",
        "rgba(60,46,34,0.45)",
        0.55
      );
      // Cara lateral derecha
      cam.poly(g, [[4.4, yB, 0.0], [4.4, yF, 0.0], [4.4, yF, toeZ], [4.4, yB, toeZ]], "#8b6b4b", "#4a3b2c", 0.7);

      // Superficies vegetales superiores
      cam.poly(g, [[-4.4, yB, topZ], [crestX, yB, topZ], [crestX, yF, topZ], [-4.4, yF, topZ]], "#779765", "rgba(32,46,34,0.35)", 0.6);
      cam.poly(g, [[crestX, yB, topZ], [toeX, yB, toeZ], [toeX, yF, toeZ], [crestX, yF, topZ]], "#91b07d", "rgba(32,46,34,0.35)", 0.6);
      cam.poly(g, [[toeX, yB, toeZ], [4.4, yB, toeZ], [4.4, yF, toeZ], [toeX, yF, toeZ]], "#6c8c5b", "rgba(32,46,34,0.35)", 0.6);

      // 3. Nivel freático estrictamente dentro de la cara frontal (y = yF, nunca sobresale del talud)
      if (ru > 0.01) {
        const wzL = Math.min(topZ - 0.35, 0.75 + ru * 4.9);
        const xWExit = xOnSlope(Math.min(1.65, toeZ + ru * 1.65));
        const zWExit = zSlope(xWExit);
        const wPoly = [
          [-4.4, yF, 0.0],
          [-4.4, yF, wzL],
          [crestX - 0.3, yF, Math.min(topZ - 0.5, wzL * 0.88)],
          [xWExit, yF, zWExit],
          [toeX, yF, toeZ],
          [4.4, yF, Math.min(toeZ - 0.08, 0.35)],
          [4.4, yF, 0.0],
        ];
        cam.poly(g, wPoly, "rgba(33,118,168,0.28)", "#1b5e8a", 1.1);
      }

      // 4. Superficie de falla circular + dovelas (exactamente entre corona xEntry y pie toeX)
      const xEntry = -2.35;
      const arcPts = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const ax = xEntry + t * (toeX - xEntry);
        const chordZ = topZ * (1 - t) + toeZ * t;
        const sag = Math.sin(t * Math.PI) * 1.48;
        arcPts.push([ax, yF, Math.max(0.08, chordZ - sag)]);
      }
      const wedgePoly = [
        [xEntry, yF, topZ],
        [crestX, yF, topZ],
        [toeX, yF, toeZ],
        ...[...arcPts].reverse(),
      ];
      const wedgeFill = fs < 1.05 ? "rgba(185,28,28,0.26)" : fs < 1.5 ? "rgba(180,83,9,0.20)" : "rgba(14,77,66,0.16)";
      const arcCol = fs < 1.05 ? "#b91c1c" : fs < 1.5 ? "#b45309" : "#0e4d42";
      cam.poly(g, wedgePoly, wedgeFill, "none", 0);

      // Dovelas verticales sutiles dentro de la cuña
      for (let s = 1; s <= 7; s++) {
        const sx = xEntry + (s / 8) * (toeX - xEntry);
        const t = s / 8;
        const zBase = Math.max(0.08, topZ * (1 - t) + toeZ * t - Math.sin(t * Math.PI) * 1.48);
        cam.line(g, [sx, yF, zBase], [sx, yF, zSlope(sx)], arcCol, 0.55);
      }
      cam.path3d(g, arcPts, false, "none", arcCol, 2.0, "4,2");
      // Escarpe / grieta de tracción en la corona (de yB a yF sobre z = topZ)
      cam.line(g, [xEntry, yB, topZ], [xEntry, yF, topZ], arcCol, 1.5, "4,2");

      // 5. Anclajes activos postensados apoyados con placa de concreto exactamente sobre la cara del talud
      if (anchors) {
        [2.65, 1.65].forEach((az) => {
          const sx = xOnSlope(az);
          const tx = sx - 3.05;
          const tz = az - 0.88;
          // Longitud libre (cable tensado)
          cam.line(g, [sx, yF, az], [tx + 0.95, yF, tz + 0.28], "#d97706", 1.85);
          // Bulbo inyectado de concreto detrás del círculo de falla
          cam.line(g, [tx + 0.95, yF, tz + 0.28], [tx, yF, tz], "#92400e", 4.2);
          // Cabezal de concreto apoyado en la cara inclinada (en dos puntos a lo largo del talud)
          const hd = cam.p(sx, yF, az);
          g.appendChild(
            svgEl("rect", {
              x: (hd[0] - 3.2).toFixed(1),
              y: (hd[1] - 3.2).toFixed(1),
              width: "6.4",
              height: "6.4",
              rx: "1",
              fill: "#f59e0b",
              stroke: "#78350f",
              "stroke-width": "0.9",
            })
          );
          // Fila de placas visibles sobre la cara inclinada del talud (en y = 0.6 y y = -1.1)
          [0.6, -1.1].forEach((py) => {
            const p2 = cam.p(sx, py, az);
            g.appendChild(svgEl("rect", { x: (p2[0] - 2.3).toFixed(1), y: (p2[1] - 2.3).toFixed(1), width: "4.6", height: "4.6", rx: "0.8", fill: "#e2e8f0", stroke: "#475569", "stroke-width": "0.65" }));
          });
        });
      }

      // 6. Vector sísmico kh
      if (kh > 0) {
        const gSeis = svgEl("g");
        svg.appendChild(gSeis);
        cam.line(gSeis, [-3.2, 0, topZ + 1.0], [-1.3, 0, topZ + 1.0], "#b91c1c", 2.0);
        const tip = cam.p(-1.3, 0, topZ + 1.0);
        gSeis.appendChild(
          svgEl("polygon", {
            points: `${tip[0].toFixed(1)},${tip[1].toFixed(1)} ${(tip[0] - 6.5).toFixed(1)},${(tip[1] - 3).toFixed(1)} ${(tip[0] - 5).toFixed(1)},${(tip[1] + 3.6).toFixed(1)}`,
            fill: "#b91c1c",
          })
        );
        const kl = svgEl("text", { x: "14", y: "22", "font-size": "8.5", "font-weight": "700", "font-family": "IBM Plex Mono, Consolas, monospace", fill: "#b91c1c" });
        kl.textContent = `Sismo kh = ${kh.toFixed(2)}g`;
        gSeis.appendChild(kl);
      }

      // 7. Etiqueta FS flotante integrada
      const pillCol = fs >= (kh > 0 ? 1.05 : 1.5) ? "#0e4d42" : fs >= 1.05 ? "#b45309" : "#b91c1c";
      const gBadge = svgEl("g");
      gBadge.appendChild(svgEl("rect", { x: "148", y: "10", width: "68", height: "22", rx: "3", fill: pillCol }));
      const ft = svgEl("text", {
        x: "182",
        y: "24.5",
        "text-anchor": "middle",
        "font-size": "9.5",
        "font-weight": "700",
        "font-family": "IBM Plex Mono, Consolas, monospace",
        fill: "#ffffff",
      });
      ft.textContent = `FS = ${fs.toFixed(2)}`;
      gBadge.appendChild(ft);
      svg.appendChild(gBadge);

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
     3. SIMULADOR ISOMÉTRICO SPT (ASTM D1586)
     Sondeo alojado exactamente en el vértice del corte L (0, 0),
     patas del trípode apoyadas sobre la superficie z = 0.
     ========================================================= */
  function initIsoSpt() {
    const svg = el("portalSptSimSvg");
    const blowBtn = el("portalSptBlow");
    const auto5Btn = el("portalSptAuto5");
    const soilBtn = el("portalSptSoilBtn");
    const resetBtn = el("portalSptReset");
    if (!svg || !blowBtn) return;

    const cam = new IsoCam(108, 128, 16.6);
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
    const gFrontSoil = svgEl("g");
    const gPipe = svgEl("g");
    const gRig = svgEl("g");
    const gShock = svgEl("g");
    const gLabels = svgEl("g");
    gWrap.append(gBack, gFrontSoil, gPipe, gRig, gShock);
    svg.append(gWrap, gLabels);

    // Suelo en corte L limpio: bloque trasero (y <= 0) + ala izquierda (x <= 0)
    const p1 = { top: "#789456", left: "#cbb28b", right: "#a78c65" };
    const p2 = { top: "#c6a77e", left: "#b38c65", right: "#8d6948" };
    const p3 = { top: "#d2b073", left: "#ccaa68", right: "#a48247" };
    cam.prism(gBack, -2.3, -2.3, -4.5, 2.3, 0.0, -3.0, p3);
    cam.prism(gBack, -2.3, -2.3, -3.0, 2.3, 0.0, -1.5, p2);
    cam.prism(gBack, -2.3, -2.3, -1.5, 2.3, 0.0, 0.0, p1);

    cam.prism(gFrontSoil, -2.3, 0.0, -4.5, 0.0, 2.3, -3.0, p3);
    cam.prism(gFrontSoil, -2.3, 0.0, -3.0, 0.0, 2.3, -1.5, p2);
    cam.prism(gFrontSoil, -2.3, 0.0, -1.5, 0.0, 2.3, 0.0, p1);

    // Líneas de cota limpias en el borde derecho exterior (x = +2.3, y = -2.3) — cero solapamiento con el suelo
    [
      { z: -0.75, t: "0–15 cm" },
      { z: -2.25, t: "15–30 cm" },
      { z: -3.75, t: "30–45 cm" },
    ].forEach((lbl) => {
      const pEdge = cam.p(2.34, -2.3, lbl.z);
      const pTick = [pEdge[0] + 6, pEdge[1]];
      gLabels.appendChild(svgEl("line", { x1: pEdge[0].toFixed(1), y1: pEdge[1].toFixed(1), x2: pTick[0].toFixed(1), y2: pTick[1].toFixed(1), stroke: "#64748b", "stroke-width": "0.8" }));
      const txt = svgEl("text", { x: (pTick[0] + 3).toFixed(1), y: (pTick[1] + 2.5).toFixed(1), "font-size": "6.9", "font-family": "IBM Plex Mono, Consolas, monospace", fill: "currentColor", opacity: "0.85" });
      txt.textContent = lbl.t;
      gLabels.appendChild(txt);
    });

    function drawDynamicRig(hammerDropPx, spoonZ) {
      gPipe.innerHTML = "";
      gRig.innerHTML = "";
      // Eje exactamente en la esquina expuesta del corte L (0.14, 0.14) — totalmente visible y continuo
      const bx = 0.14;
      const by = 0.14;
      const anvilBotZ = 2.95;
      const anvilTopZ = 3.28;

      // Camisa metálica superficial embebida en la boca del pozo
      cam.cyl(gPipe, bx, by, -0.35, 0.28, 0.29, "#475569", "#94a3b8");
      // Cuchara partida penetrando continuamente los 3 tramos de 15 cm
      cam.cyl(gPipe, bx, by, spoonZ - 1.35, spoonZ, 0.21, "#1b5e8a", "#5aa6d6");

      // Varillaje AW CONTINUO desde el tope de la cuchara (spoonZ) hasta la base exacta del yunque (anvilBotZ) — CERO ESPACIOS
      const segH = 0.92;
      let zCur = spoonZ;
      let segIdx = 0;
      while (zCur < anvilBotZ - 0.01) {
        const zNext = Math.min(anvilBotZ, zCur + segH);
        cam.cyl(gPipe, bx, by, zCur, zNext, 0.10, segIdx % 2 === 0 ? "#cbd5e1" : "#c85a32", "#f8fafc", "#334155", 0.55);
        zCur = zNext;
        segIdx++;
      }

      // Yunque / cabeza de golpeo soldado sobre el varillaje
      cam.cyl(gPipe, bx, by, anvilBotZ, anvilTopZ, 0.23, "#334155", "#64748b");

      // Barra guía vertical continua desde el yunque hasta la polea superior (el martillo corre sobre esta barra guía)
      cam.cyl(gPipe, bx, by, anvilTopZ, 5.88, 0.075, "#94a3b8", "#cbd5e1", "#475569", 0.5);

      // Martillo de seguridad 63.5 kg deslizándose exactamente sobre la barra guía
      const hZ0 = 4.18 - hammerDropPx;
      cam.cyl(gRig, bx, by, hZ0, hZ0 + 0.92, 0.34, "#b45309", "#f59e0b");

      // Trípode con las 3 patas apoyadas estrictamente sobre la superficie sólida (z = 0)
      const apex = [bx, by, 5.95];
      [
        [-1.85, 1.75, 0.0],
        [1.85, -1.75, 0.0],
        [-1.80, -1.80, 0.0],
      ].forEach((leg) => {
        cam.line(gRig, leg, apex, "#52606d", 2.1);
        cam.ellipse(gRig, leg[0], leg[1], 0.02, 0.15, { fill: "#334155", opacity: "0.7" });
      });

      // Polea superior + malacate apoyado sobre el ala izquierda sólida
      cam.cyl(gRig, bx, by, 5.82, 6.08, 0.24, "#475569", "#94a3b8");
      cam.prism(gRig, -2.05, 0.72, 0.0, -1.48, 1.28, 0.64, { top: "#52606d", left: "#334155", right: "#1e293b" });
      const winch = [-1.76, 1.00, 0.64];
      const ropeA = cam.line(gRig, winch, apex, "#d97706", 1.25, "5,3");
      ropeA.classList.add("iso-rope");
      const ropeB = cam.line(gRig, apex, [bx, by, hZ0 + 0.92], "#d97706", 1.25, "5,3");
      ropeB.classList.add("iso-rope");
    }

    function triggerShock() {
      gShock.innerHTML = "";
      [0.42, 0.78].forEach((r, idx) => {
        const elRing = cam.ellipse(gShock, 0.14, 0.14, 3.28, r, {
          fill: "none",
          stroke: "#c85a32",
          "stroke-width": idx === 0 ? "1.9" : "1.1",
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
      if (spt.n1 >= 50 || spt.n2 >= 50 || spt.n3 >= 50) return;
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
      syncSpt(0.92);
      triggerShock();
      pulseCounterClass(el("pSimNTotal"));
      setTimeout(() => syncSpt(0), 120);
    }

    const auto = createAutoCycle(svg, () => {
      const target = profiles[pIdx].targets;
      const done = spt.n1 >= 50 || spt.n2 >= 50 || spt.n3 >= 50 || (spt.stage === 3 && spt.n3 >= target[2]);
      if (done) {
        pIdx = (pIdx + 1) % 2;
        spt = { stage: 1, n1: 0, n2: 0, n3: 0 };
        syncSpt(0);
      } else {
        blow(2);
      }
    }, 1150);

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
    syncSpt(0);
  }

  /* =========================================================
     4. APIQUE A CIELO ABIERTO 3D (INV E-101-22)
     Excavación estanca en corte L sin cajas fantasma, entibado
     ajustado a las paredes, agua confinada y bloque cúbico tallado.
     ========================================================= */
  function initIsoApique() {
    const svg = el("portalApiqueSvg");
    const digBtn = el("apqDigBtn");
    if (!svg || !digBtn) return;

    const cam = new IsoCam(118, 92, 17.5);
    let apq = { depth: 1.5, water: false, block: false, bag: true };

    function render() {
      svg.innerHTML = "";
      const sh = attachSoftShadow(svg, "apqIsoShadow");
      const g = svgEl("g", { filter: sh });
      svg.appendChild(g);

      const sOrg = { top: "#698a52", left: "#7b6043", right: "#5c452e" };
      const sLimo = { top: "#d2bb98", left: "#c4a57d", right: "#a0815b" };
      const sArc = { top: "#b89b7e", left: "#aa8566", right: "#856347" };
      const d = apq.depth;
      const zPit = -(d / 2.5) * 3.0;

      // Paredes traseras e izquierda del bloque cortado alrededor de la excavación [-0.6 .. 2.1, -0.6 .. 2.1]
      cam.cutawayStratum(g, -2.2, -2.2, 2.1, 2.1, -0.6, -0.6, -3.0, -1.8, sArc);
      cam.cutawayStratum(g, -2.2, -2.2, 2.1, 2.1, -0.6, -0.6, -1.8, -0.6, sLimo);
      cam.cutawayStratum(g, -2.2, -2.2, 2.1, 2.1, -0.6, -0.6, -0.6, 0.0, sOrg);

      // Piso sólido de la excavación (desde -3.0 hasta zPit)
      if (zPit > -3.0) {
        const floorPal = d <= 0.5 ? sOrg : d <= 1.5 ? sLimo : sArc;
        cam.prism(g, -0.6, -0.6, -3.0, 2.1, 2.1, zPit, floorPal);
      }

      // Acopio de suelo excavado apoyado sobre la superficie trasera (z = 0)
      if (d > 0) {
        const mh = 0.22 + d * 0.24;
        cam.poly(g, [[-2.0, -1.85, 0], [-0.85, -1.85, 0], [-1.42, -1.25, mh]], "#a4825b", "#5c452e", 0.65);
        cam.poly(g, [[-2.0, -1.85, 0], [-2.0, -0.85, 0], [-1.42, -1.25, mh]], "#856347", "#5c452e", 0.65);
      }

      // Entibado de madera ajustado exactamente a las caras excavadas cuando d >= 1.5 m
      if (d >= 1.5) {
        const wood = { top: "#b5763a", left: "#965c29", right: "#78461c" };
        // Postes verticales pegados a las 3 esquinas visibles
        cam.prism(g, -0.58, -0.58, zPit, -0.44, -0.44, 0.08, wood);
        cam.prism(g, 1.88, -0.58, zPit, 2.02, -0.44, 0.08, wood);
        cam.prism(g, -0.58, 1.88, zPit, -0.44, 2.02, 0.08, wood);
        // Largueros horizontales pegados a las 2 paredes excavadas
        cam.prism(g, -0.44, -0.58, -0.95, 1.88, -0.46, -0.78, wood);
        cam.prism(g, -0.58, -0.44, -0.95, -0.46, 1.88, -0.78, wood);
      }

      // Agua freática estanca estrictamente dentro del foso [-0.58 .. 2.08]
      if (apq.water && d > 1.4) {
        const zNf = -(1.4 / 2.5) * 3.0;
        if (zNf > zPit) {
          cam.prism(
            g,
            -0.58,
            -0.58,
            zPit,
            2.08,
            2.08,
            zNf,
            {
              top: "rgba(33,118,168,0.45)",
              left: "rgba(27,94,138,0.38)",
              right: "rgba(20,73,108,0.44)",
            },
            "#1b5e8a",
            0.65
          );
        }
      }

      // Bloque cúbico inalterado 30x30 cm parafinado apoyado en el piso del foso
      if (apq.block) {
        cam.prism(
          g,
          0.25,
          0.25,
          zPit,
          0.95,
          0.95,
          zPit + 0.68,
          { top: "#f5c25b", left: "#d99b26", right: "#b07b16" },
          "#4a3510",
          0.8
        );
      }

      // Cota de profundidad limpia
      const topPt = cam.p(2.28, -0.45, 0);
      const botPt = cam.p(2.28, -0.45, zPit);
      g.append(
        svgEl("line", { x1: topPt[0], y1: topPt[1], x2: botPt[0], y2: botPt[1], stroke: "var(--app-accent)", "stroke-width": "1.4" }),
        svgEl("circle", { cx: botPt[0], cy: botPt[1], r: "2", fill: "var(--app-accent)" })
      );
      const mTxt = svgEl("text", { x: botPt[0] + 5, y: botPt[1] + 3, "font-size": "7.5", "font-weight": "600", "font-family": "IBM Plex Mono, Consolas, monospace", fill: "var(--app-accent)" });
      mTxt.textContent = `${d.toFixed(1)} m`;
      g.appendChild(mTxt);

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
    }, 1850);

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
    el("apqWaterBtn").addEventListener("click", () => { auto.pauseByUser(); apq.water = !apq.water; render(); });
    el("apqResetBtn").addEventListener("click", () => { apq = { depth: 0, water: false, block: false, bag: false }; render(); auto.resume(); });
    render();
  }

  /* =========================================================
     5. PERFORACIÓN ROTATORIA 3D · TCR Y RQD (ASTM D6032)
     Barril NQ alojado en el pozo del macizo rocoso (izquierda) y
     caja portatestigos ortográfica compartimentada (derecha) con
     núcleos estrictamente contenidos dentro de cada canaleta.
     ========================================================= */
  function initIsoRqd() {
    const svg = el("portalRqdSvg");
    const runBtn = el("rqdRunBtn");
    if (!svg || !runBtn) return;

    const cam = new IsoCam(58, 76, 13.8);
    const modes = {
      fractured: [14, 7, 18, 6, 8, 22, 5, 16, 7, 11],
      sound: [26, 22, 18, 9, 28, 24, 15],
    };
    let mode = "fractured";
    let ran = true;

    function render(drillDepth) {
      svg.innerHTML = "";
      const sh = attachSoftShadow(svg, "rqdIsoShadow");
      const g = svgEl("g", { filter: sh });
      svg.appendChild(g);

      const rock = { top: "#8d99a6", left: "#636d78", right: "#49525c" };
      const topSoil = { top: "#6f935c", left: "#8f8578", right: "#6d655b" };
      // Macizo rocoso cutaway en izquierda con el barril exactamente en el vértice (0.06, 0.06)
      cam.cutawayStratum(g, -2.0, -2.0, 1.7, 1.7, 0.0, 0.0, -4.3, -0.55, rock);
      cam.cutawayStratum(g, -2.0, -2.0, 1.7, 1.7, 0.0, 0.0, -0.55, 0.0, topSoil);

      const zBit = ran ? -3.4 * drillDepth : -0.45;
      cam.cyl(g, 0.06, 0.06, zBit + 1.45, 2.25, 0.15, "#475569", "#94a3b8");
      cam.cyl(g, 0.06, 0.06, zBit + 0.25, zBit + 1.45, 0.28, "#1b5e8a", "#5aa6d6");
      cam.cyl(g, 0.06, 0.06, zBit, zBit + 0.25, 0.30, "#b45309", "#f59e0b");
      const fluidLine = cam.line(g, [0.06, 0.06, 2.05], [0.06, 0.06, zBit], "#6cb4e0", 1.0, "4,3");
      fluidLine.classList.add("iso-rope");

      const lbl = svgEl("text", { x: "8", y: "16", "font-size": "7.5", "font-weight": "600", "font-family": "IBM Plex Mono, Consolas, monospace", fill: "currentColor" });
      lbl.textContent = "Barril NQ · 1.50 m";
      svg.appendChild(lbl);

      // Caja portatestigos de madera vista en planta técnica limpia (3 canaletas de 50 cm = 150 cm)
      const bx0 = 118, by0 = 26, bw = 96, bh = 136;
      const gBox = svgEl("g");
      gBox.appendChild(svgEl("rect", { x: bx0, y: by0, width: bw, height: bh, rx: "2", fill: "#d8c3a5", stroke: "#7d6042", "stroke-width": "1.2" }));
      gBox.appendChild(svgEl("rect", { x: bx0 + 4, y: by0 + 4, width: bw - 8, height: bh - 8, fill: "#ece2d2", stroke: "#a08261", "stroke-width": "0.8" }));
      // 3 canaletas verticales (divisores interiores)
      const colW = (bw - 12) / 3;
      for (let c = 1; c < 3; c++) {
        const dx = bx0 + 6 + c * colW;
        gBox.appendChild(svgEl("line", { x1: dx, y1: by0 + 4, x2: dx, y2: by0 + bh - 4, stroke: "#8f6f4c", "stroke-width": "1.4" }));
      }
      svg.appendChild(gBox);

      const boxLbl = svgEl("text", { x: "118", y: "16", "font-size": "7.5", "font-weight": "600", "font-family": "IBM Plex Mono, Consolas, monospace", fill: "currentColor" });
      boxLbl.textContent = "Caja Portatestigos";
      svg.appendChild(boxLbl);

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
        let yCur = by0 + 8;
        const maxBottom = by0 + bh - 8;
        const pxPerCm = (bh - 20) / 52; // ~50 cm por canaleta
        segs.forEach((cm) => {
          sumRec += cm;
          if (cm >= 10) sumRqd += cm;
          const segH = Math.max(6, cm * pxPerCm);
          if (yCur + segH > maxBottom && col < 2) {
            col++;
            yCur = by0 + 8;
          }
          const rx = bx0 + 9 + col * colW;
          const rw = colW - 6;
          const isRqd = cm >= 10;
          gBox.appendChild(
            svgEl("rect", {
              x: rx.toFixed(1),
              y: yCur.toFixed(1),
              width: rw.toFixed(1),
              height: Math.min(segH, maxBottom - yCur).toFixed(1),
              rx: "2.5",
              fill: isRqd ? "#0e6b5c" : "#c47d2b",
              stroke: isRqd ? "#08453b" : "#7c4d14",
              "stroke-width": "0.7",
            })
          );
          yCur += segH + 2.6;
        });
        const tcr = Math.round((sumRec / 150) * 100);
        const rqd = Math.round((sumRqd / 150) * 100);
        const qClass = rqd >= 90 ? "Excelente (90–100%)" : rqd >= 75 ? "Buena (75–90%)" : rqd >= 50 ? "Regular (50–75%)" : rqd >= 25 ? "Mala (25–50%)" : "Muy Mala (<25%)";
        el("rqdTcrTxt").textContent = `${tcr} % (${sumRec} cm)`;
        el("rqdValTxt").textContent = `${rqd} % (${sumRqd} cm)`;
        el("rqdClassTxt").textContent = qClass;
        el("rqdMsg").textContent = `Corrida ${mode === "sound" ? "macizo sano" : "roca fracturada"}: Σ≥10 cm = ${sumRqd} cm / 150 cm.`;
      }

      const leg = svgEl("text", { x: "118", y: "176", "font-size": "7.2", "font-family": "IBM Plex Mono, Consolas, monospace", fill: "#0e6b5c" });
      leg.innerHTML = '■ ≥10 cm (RQD)  <tspan fill="#c47d2b">■ &lt;10 cm</tspan>';
      svg.appendChild(leg);
    }

    const auto = createAutoCycle(svg, () => {
      mode = mode === "fractured" ? "sound" : "fractured";
      ran = true;
      render(1);
    }, 3000);

    runBtn.addEventListener("click", () => { auto.pauseByUser(); ran = true; render(1); });
    el("rqdFractBtn").addEventListener("click", () => { auto.pauseByUser(); mode = "fractured"; ran = true; render(1); });
    el("rqdSoundBtn").addEventListener("click", () => { auto.pauseByUser(); mode = "sound"; ran = true; render(1); });
    render(1);
  }

  /* =========================================================
     6. CUCHARA DE CASAGRANDE 3D Y CARTA USCS (ASTM D4318)
     Base de ebonita, soporte metálico con eje y manivela
     conectados, cazuela de bronce y ranura estrictamente dentro
     de la torta de suelo.
     ========================================================= */
  function initIsoAtterberg() {
    const svg = el("portalAtterbergSvg");
    const dropBtn = el("attDropBtn");
    if (!svg || !dropBtn) return;

    const cam = new IsoCam(90, 68, 14.2);
    const soils = [
      { code: "CH", label: "Suelo: CH", ll: 68, lp: 27, desc: "CH · Arcilla alta plasticidad" },
      { code: "CL", label: "Suelo: CL", ll: 39, lp: 18, desc: "CL · Arcilla baja plasticidad" },
      { code: "ML", label: "Suelo: ML", ll: 42, lp: 31, desc: "ML · Limo compresible" },
    ];
    let sIdx = 0;
    let blows = 15;

    function render(lift) {
      svg.innerHTML = "";
      const sh = attachSoftShadow(svg, "attIsoShadow");
      const g = svgEl("g", { filter: sh });
      svg.appendChild(g);

      const s = soils[sIdx];
      const ip = s.ll - s.lp;
      const frac = Math.min(1, blows / 25);

      // Base de ebonita sólida
      cam.prism(g, -2.3, -1.45, 0.0, 2.1, 1.45, 0.62, { top: "#3b444e", left: "#262e36", right: "#181f26" });
      // Soporte metálico atornillado sobre la base
      cam.prism(g, 1.25, -0.45, 0.62, 1.95, 0.45, 1.55, { top: "#9aa5b1", left: "#6b7785", right: "#52606d" });
      // Eje horizontal + brazo de manivela conectado físicamente al soporte
      cam.line(g, [1.95, 0.0, 1.28], [2.45, 0.0, 1.28], "#64748b", 2.2);
      const crankZ = 1.28 + (lift > 0 ? 0.35 : -0.35);
      cam.line(g, [2.45, 0.0, 1.28], [2.45, 0.35, crankZ], "#475569", 2.0);
      cam.line(g, [2.45, 0.35, crankZ], [2.85, 0.35, crankZ], "#1f2933", 2.8);

      // Brazo articulado que conecta la cazuela al soporte
      const cupZ = 0.66 + lift;
      cam.line(g, [0.82, 0.0, cupZ + 0.45], [1.32, 0.0, 1.28], "#64748b", 1.8);

      // Cazuela de bronce y torta de suelo
      cam.cyl(g, -0.35, 0.0, cupZ, cupZ + 0.52, 1.20, "#a8661d", "#d49134", "#5c340b", 0.7);
      cam.cyl(g, -0.35, 0.0, cupZ + 0.52, cupZ + 0.66, 1.00, "#7c5e3c", "#927252", "#4d3822", 0.6);

      // Ranura V central estrictamente contenida dentro del radio de la torta de suelo (x: -1.05 .. +0.35)
      const halfGap = Math.max(0.03, 0.20 * (1 - frac));
      cam.poly(
        g,
        [
          [-1.02, -halfGap, cupZ + 0.67],
          [0.32, -halfGap, cupZ + 0.67],
          [0.32, halfGap, cupZ + 0.67],
          [-1.02, halfGap, cupZ + 0.67],
        ],
        "#c8a27a",
        "#5c4227",
        0.55
      );

      // Etiquetas limpias sin filtro de sombra
      const t1 = svgEl("text", { x: "10", y: "14", "font-size": "7.8", "font-weight": "600", "font-family": "IBM Plex Sans, sans-serif", fill: "currentColor" });
      t1.textContent = "Cazuela Casagrande (caída 10 mm)";
      const t2 = svgEl("text", { x: "10", y: "25", "font-size": "7.1", "font-family": "IBM Plex Mono, Consolas, monospace", fill: "var(--app-accent)" });
      t2.textContent = blows >= 25 ? "Ranura cerrada 13 mm (LL alcanzado)" : `Ranura abierta: ${(2.0 * (1 - frac)).toFixed(1)} mm`;
      svg.append(t1, t2);

      // Carta de Plasticidad Casagrande (parte inferior)
      const gChart = svgEl("g");
      svg.appendChild(gChart);
      gChart.append(
        svgEl("line", { x1: "26", y1: "168", x2: "202", y2: "168", stroke: "#64748b", "stroke-width": "1" }),
        svgEl("line", { x1: "26", y1: "108", x2: "26", y2: "168", stroke: "#64748b", "stroke-width": "1" }),
        svgEl("line", { x1: "114", y1: "108", x2: "114", y2: "168", stroke: "#94a3b8", "stroke-width": "0.85", "stroke-dasharray": "3,2" }),
        svgEl("line", { x1: "61", y1: "168", x2: "196", y2: "110", stroke: "var(--app-accent)", "stroke-width": "1.3" })
      );
      [["CH", 132, 118, "var(--app-accent)"], ["CL", 82, 140, "currentColor"], ["MH", 156, 152, "currentColor"], ["ML", 80, 162, "currentColor"], ["LL (%)", 172, 179, "#64748b"]].forEach((lbl) => {
        const tl = svgEl("text", { x: lbl[1], y: lbl[2], "font-size": "7.1", "font-family": "IBM Plex Mono, Consolas, monospace", fill: lbl[3] });
        tl.textContent = lbl[0];
        gChart.appendChild(tl);
      });
      const cx = 26 + (s.ll / 100) * 176;
      const cy = 168 - (ip / 60) * 60;
      gChart.appendChild(svgEl("circle", { cx: cx.toFixed(1), cy: cy.toFixed(1), r: "4.2", fill: "#284b7a", stroke: "#ffffff", "stroke-width": "1.2" }));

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
      render(0.50);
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
    el("attAutoBtn").addEventListener("click", () => { auto.pauseByUser(); blows = 25; render(0); });
    el("attSoilBtn").addEventListener("click", () => { auto.pauseByUser(); sIdx = (sIdx + 1) % soils.length; blows = 25; render(0); });
    render(0);
  }

  /* =========================================================
     7. CORTE DIRECTO 3D ISOMÉTRICO (ASTM D3080)
     Caja partida con pistón y empujador acoplados + Mohr-Coulomb.
     ========================================================= */
  function initIsoShear() {
    const svg = el("portalShearSvg");
    const runBtn = el("shrRunBtn");
    if (!svg || !runBtn) return;

    const cam = new IsoCam(98, 58, 13.4);
    const sigmas = [50, 100, 200];
    const trueC = 18.0;
    const truePhiRad = (29.0 * Math.PI) / 180.0;
    let sIdx = 1;
    let tested = {
      50: Math.round((trueC + 50 * Math.tan(truePhiRad)) * 10) / 10,
      100: Math.round((trueC + 100 * Math.tan(truePhiRad)) * 10) / 10,
    };

    function render(shearDx) {
      svg.innerHTML = "";
      const sh = attachSoftShadow(svg, "shrIsoShadow");
      const g = svgEl("g", { filter: sh });
      svg.appendChild(g);

      const sig = sigmas[sIdx];
      const brassBot = { top: "#9aa5b1", left: "#6b7785", right: "#4c5661" };
      const brassTop = { top: "#cbd5e1", left: "#94a3b8", right: "#64748b" };
      const soilPal = { top: "#c9a074", left: "#a8805a", right: "#846142" };

      // Mitad inferior móvil + muestra intermedia + mitad superior fija
      cam.prism(g, -1.55 + shearDx, -1.35, -0.85, 1.55 + shearDx, 1.35, 0.0, brassBot);
      cam.prism(g, -1.18 + shearDx * 0.5, -0.98, 0.0, 1.18 + shearDx * 0.5, 0.98, 0.42, soilPal);
      cam.line(g, [-1.55, 1.35, 0.21], [1.85, 1.35, 0.21], "#b91c1c", 1.15, "3,2");
      cam.prism(g, -1.55, -1.35, 0.42, 1.55, 1.35, 1.28, brassTop);

      // Placa y pistón de carga normal asentados sobre el centro exacto
      cam.cyl(g, 0.0, 0.0, 1.28, 1.50, 0.72, "#78716c", "#a8a29e");
      cam.cyl(g, 0.0, 0.0, 1.50, 2.38, 0.26, "#b45309", "#f59e0b");
      // Empujador horizontal conectado directamente a la cara izq del carro inferior
      cam.line(g, [-2.55 + shearDx, 0, -0.42], [-1.55 + shearDx, 0, -0.42], "#284b7a", 2.2);

      const nLbl = svgEl("text", { x: "126", y: "26", "font-size": "8", "font-weight": "700", "font-family": "IBM Plex Mono, Consolas, monospace", fill: "#b45309" });
      nLbl.textContent = `σₙ = ${sig} kPa`;
      svg.appendChild(nLbl);

      // Gráfica Mohr-Coulomb abajo
      const gChart = svgEl("g");
      svg.appendChild(gChart);
      gChart.append(
        svgEl("line", { x1: "24", y1: "168", x2: "202", y2: "168", stroke: "#64748b", "stroke-width": "1" }),
        svgEl("line", { x1: "24", y1: "108", x2: "24", y2: "168", stroke: "#64748b", "stroke-width": "1" })
      );
      const ptsKeys = Object.keys(tested).map(Number).sort((a, b) => a - b);
      if (ptsKeys.length >= 2) {
        gChart.appendChild(
          svgEl("line", { x1: "24", y1: "161.2", x2: "196", y2: "111.4", stroke: "#284b7a", "stroke-width": "1.6", "stroke-dasharray": "4,2" })
        );
      }
      ptsKeys.forEach((sv) => {
        const tv = tested[sv];
        const px = 24 + (sv / 240) * 172;
        const py = 168 - (tv / 160) * 60;
        gChart.appendChild(svgEl("circle", { cx: px.toFixed(1), cy: py.toFixed(1), r: "3.8", fill: "#284b7a", stroke: "#ffffff", "stroke-width": "1" }));
      });
      [["σₙ (kPa)", 155, 179], ["τ (kPa)", 28, 117]].forEach((l) => {
        const tl = svgEl("text", { x: l[1], y: l[2], "font-size": "7", "font-family": "IBM Plex Mono, Consolas, monospace", fill: "#64748b" });
        tl.textContent = l[0];
        gChart.appendChild(tl);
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
      render(0.72);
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
    }, 2100);

    runBtn.addEventListener("click", () => { auto.pauseByUser(); shearOnce(); });
    el("shrSigmaBtn").addEventListener("click", () => { auto.pauseByUser(); sIdx = (sIdx + 1) % sigmas.length; render(0); });
    el("shrResetBtn").addEventListener("click", () => { tested = {}; render(0); auto.resume(); });
    render(0);
  }

  /* =========================================================
     8. COMPACTACIÓN PROCTOR & CBR 3D (INV E-141 / E-148-22)
     Molde Proctor asentado sobre placa base con varillas + curva.
     ========================================================= */
  function initIsoProctor() {
    const svg = el("portalProctorSvg");
    const runBtn = el("prcCompactBtn");
    if (!svg || !runBtn) return;

    const cam = new IsoCam(58, 96, 12.2);
    const pts = [
      { w: 9.5, gd: 18.45 },
      { w: 12.0, gd: 19.62 },
      { w: 14.5, gd: 20.38 },
      { w: 17.0, gd: 19.78 },
      { w: 19.5, gd: 18.65 },
    ];
    let count = 3;

    function render(ramDrop) {
      svg.innerHTML = "";
      const sh = attachSoftShadow(svg, "prcIsoShadow");
      const g = svgEl("g", { filter: sh });
      svg.appendChild(g);

      // Placa base metálica + molde cilíndrico + suelo compactado por capas + mazo coaxial
      cam.prism(g, -1.9, -1.9, -0.40, 1.9, 1.9, 0.0, { top: "#9aa5b1", left: "#6b7785", right: "#4c5661" });
      const fillH = Math.min(2.25, 0.44 * Math.max(1, count));
      cam.cyl(g, 0, 0, 0.0, 2.35, 1.32, "rgba(148,163,184,0.34)", "rgba(203,213,225,0.44)", "#475569");
      cam.cyl(g, 0, 0, 0.02, fillH, 1.18, "#a8805a", "#caa176", "#6e4f33");
      // Varillas laterales de sujeción del molde
      cam.line(g, [-1.52, 0.0, 0.0], [-1.52, 0.0, 2.45], "#475569", 1.3);
      cam.line(g, [1.52, 0.0, 0.0], [1.52, 0.0, 2.45], "#475569", 1.3);
      // Mazo de compactación coaxial
      const ramZ0 = fillH + (ramDrop ? 0.04 : 0.92);
      cam.cyl(g, 0, 0, ramZ0, ramZ0 + 0.88, 0.44, "#3b444e", "#8b969e", "#14191f");
      cam.line(g, [0, 0, ramZ0 + 0.88], [0, 0, ramZ0 + 1.92], "#52606d", 2.0);

      // Curva Proctor + ZAV a la derecha
      const gChart = svgEl("g");
      svg.appendChild(gChart);
      const x0 = 114, y0 = 152, pw = 92, ph = 116;
      gChart.append(
        svgEl("line", { x1: x0, y1: y0, x2: x0 + pw, y2: y0, stroke: "#64748b", "stroke-width": "1" }),
        svgEl("line", { x1: x0, y1: y0 - ph, x2: x0, y2: y0, stroke: "#64748b", "stroke-width": "1" })
      );
      const sx = (w) => x0 + ((w - 8) / 13) * pw;
      const sy = (gd) => y0 - ((gd - 17.8) / 3.4) * ph;

      const zavPts = [10, 11.5, 13, 14.5, 16, 17.5, 19]
        .map((w) => {
          const gdz = (2.68 * 9.81) / (1 + 2.68 * (w / 100));
          return [sx(w), Math.min(y0 - 2, Math.max(y0 - ph + 2, sy(gdz)))];
        })
        .filter(([, py]) => py <= y0 - 2 && py >= y0 - ph + 2);
      if (zavPts.length >= 2) {
        const zavD = zavPts.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(" ");
        gChart.appendChild(svgEl("path", { d: zavD, fill: "none", stroke: "#1b5e8a", "stroke-width": "1.2", "stroke-dasharray": "3,2" }));
      }

      const shown = pts.slice(0, count);
      if (shown.length >= 2) {
        const curveD = shown.map((p, i) => `${i === 0 ? "M" : "L"} ${sx(p.w).toFixed(1)} ${sy(p.gd).toFixed(1)}`).join(" ");
        gChart.appendChild(svgEl("path", { d: curveD, fill: "none", stroke: "#0e4d42", "stroke-width": "2" }));
      }
      shown.forEach((p) => {
        gChart.appendChild(svgEl("circle", { cx: sx(p.w).toFixed(1), cy: sy(p.gd).toFixed(1), r: "3.4", fill: "#b91c1c", stroke: "#ffffff", "stroke-width": "0.9" }));
      });
      [["w (%)", x0 + 62, y0 + 13], ["γd", x0 + 4, y0 - ph + 9], ["ZAV", x0 + 66, y0 - ph + 16]].forEach((l) => {
        const t = svgEl("text", { x: l[1], y: l[2], "font-size": "7.2", "font-family": "IBM Plex Mono, Consolas, monospace", fill: l[0] === "ZAV" ? "#1b5e8a" : "#64748b" });
        t.textContent = l[0];
        gChart.appendChild(t);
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
    render(false);
  }

  document.addEventListener("DOMContentLoaded", () => {
    [initIsoHydro, initIsoSlope, initIsoSpt, initIsoApique, initIsoRqd, initIsoAtterberg, initIsoShear, initIsoProctor].forEach((fn) => {
      try { fn(); } catch (err) { console.error("IsoSim init error:", err); }
    });
  });
})();
