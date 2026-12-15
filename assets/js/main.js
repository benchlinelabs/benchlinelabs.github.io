/* Benchline Portal — Interactividad, Búsqueda Ctrl+K, Galería y Tema Claro/Oscuro */
(function () {
  "use strict";

  const SHOWCASE_VIEWS = {
    gis: {
      src: "assets/img/hidroclima/ui_gis_light.png",
      title: "HidroClima Studio · Mapa GIS y red nacional sobre Bogotá D.C.",
      caption: "HidroClima Studio v1.0.1: catálogo nacional de 8.973 estaciones, corredor KML/KMZ, curvas IDF, balance FAO-56 y TMAP."
    },
    slope_lem: {
      src: "assets/img/slope/slope_anchored.png",
      title: "Slope v1.2.0 · Equilibrio Límite 2D, Anclajes Activos y GLE ACADS 1(a)",
      caption: "Slope v1.2.0: 7 métodos LEM con solver Fredlund-Krahn GLE verificado contra ACADS 1(a), anclajes postensados y auditoría NSR-10 H.2.4."
    },
    slope_fem: {
      src: "assets/img/slope/slope_fem.png",
      title: "Slope v1.2.0 · Malla FEM P1 (Filtración Darcy acoplada y SSRM)",
      caption: "Slope v1.2.0: malla triangular FEM P1 para presiones de poro Darcy acoplables a LEM y reducción de resistencia SSRM con escalas y ejes."
    },
    logs_sec: {
      src: "assets/img/logs/logs_section_2d.png",
      title: "Logs v1.2.0 · Sección Geológica 2D CAD DXF y Puente AutoLISP",
      caption: "Logs v1.2.0: perfil topográfico desde curvas DXF, corrección SPT/NSR-10 verificada y exportación editable .DXF / AutoLISP (.LSP)."
    },
    geolab: {
      src: "assets/img/geolab/geolab_grad.png",
      title: "GeoLab v1.1.0 · Laboratorio de Suelos, Pavimentos y Puente a Slope",
      caption: "GeoLab v1.1.0: granulometría, Atterberg (USCS/AASHTO M 145), Proctor + ZAV + CBR/Mr, Mohr-Coulomb, Consolidación 1D y exportación a Slope."
    },
    dark: {
      src: "assets/img/geolab/geolab_dark.png",
      title: "Suite Benchline · Modo Oscuro Estructural para Trabajo Prolongado",
      caption: "Interfaz técnica coherente en modo claro y oscuro en HidroClima Studio, Slope, Logs y GeoLab."
    }
  };

  let allApps = [];
  let activeCategory = "all";

  const el = (id) => document.getElementById(id);

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function initTheme() {
    const saved = localStorage.getItem("benchline_theme");
    if (saved === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    }
    const btn = el("themeToggleBtn");
    if (!btn) return;
    const syncLabel = () => {
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      btn.textContent = dark ? "☀" : "◐";
      btn.title = dark ? "Cambiar a tema claro" : "Cambiar a tema oscuro";
    };
    syncLabel();
    btn.addEventListener("click", () => {
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      if (dark) {
        document.documentElement.removeAttribute("data-theme");
        localStorage.setItem("benchline_theme", "light");
      } else {
        document.documentElement.setAttribute("data-theme", "dark");
        localStorage.setItem("benchline_theme", "dark");
      }
      syncLabel();
    });
  }

  function initSidebarAndToc() {
    const mobileBtn = el("mobileMenuBtn");
    const sidebar = el("leftSidebar");
    if (mobileBtn && sidebar) {
      mobileBtn.addEventListener("click", () => sidebar.classList.toggle("open"));
      sidebar.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => sidebar.classList.remove("open"));
      });
    }

    const sections = document.querySelectorAll("[data-toc-section]");
    const tocLinks = document.querySelectorAll(".toc-link");
    const sideLinks = document.querySelectorAll(".sidebar-link[data-toc-ref]");
    if (!sections.length) return;

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute("id");
          tocLinks.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === `#${id}`));
          sideLinks.forEach((l) => l.classList.toggle("active", l.getAttribute("data-toc-ref") === id));
        });
      },
      { rootMargin: "-20% 0px -68% 0px" }
    );
    sections.forEach((sec) => obs.observe(sec));
  }

  function initShowcaseSwitcher() {
    const btns = document.querySelectorAll("[data-showcase-key]");
    const img = el("heroShowcaseImg");
    const barTitle = el("heroShowcaseTitle");
    const cap = el("heroShowcaseCaption");
    const stage = el("heroShowcaseStage");
    if (!btns.length || !img || !cap) return;

    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-showcase-key");
        const view = SHOWCASE_VIEWS[key];
        if (!view) return;
        btns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        img.src = view.src;
        img.alt = view.title;
        if (barTitle) barTitle.textContent = view.title;
        cap.textContent = view.caption;
      });
    });

    if (stage) {
      stage.addEventListener("click", () => openLightbox(img.src, cap.textContent));
    }
  }

  function initLightbox() {
    document.querySelectorAll(".tour-card").forEach((card) => {
      card.addEventListener("click", () => {
        const img = card.querySelector("img");
        const cap = card.querySelector(".tour-caption");
        if (img) openLightbox(img.src, cap ? cap.textContent : img.alt);
      });
    });

    const backdrop = el("lightboxModal");
    const closeBtn = el("lightboxCloseBtn");
    if (!backdrop || !closeBtn) return;
    const close = () => {
      backdrop.classList.remove("open");
      backdrop.setAttribute("aria-hidden", "true");
    };
    closeBtn.addEventListener("click", close);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });
  }

  function openLightbox(src, caption) {
    const backdrop = el("lightboxModal");
    const img = el("lightboxImg");
    const cap = el("lightboxCaption");
    if (!backdrop || !img || !cap) return;
    img.src = src;
    img.alt = caption || "";
    cap.textContent = caption || "";
    backdrop.classList.add("open");
    backdrop.setAttribute("aria-hidden", "false");
  }

  function renderApps(apps) {
    const grid = el("appsGrid");
    if (!grid) return;

    const filtered = activeCategory === "all"
      ? apps
      : apps.filter((item) => item.category === activeCategory);

    if (!filtered.length) {
      grid.innerHTML = "<p>No hay módulos registrados en esta categoría.</p>";
      return;
    }

    grid.innerHTML = filtered.map((app) => {
      const tagsHtml = (app.tags || [])
        .map((tag) => `<span class="token">${escapeHtml(tag)}</span>`)
        .join("");

      const dlLink = Array.isArray(app.downloads) && app.downloads.length
        ? `<a class="link-accent" href="${escapeHtml(app.downloads[0].url)}" target="_blank" rel="noopener">Descargar ${escapeHtml(app.version)} →</a>`
        : "";

      const repoItem = Array.isArray(app.downloads)
        ? app.downloads.find((d) => (d.label || "").toLowerCase().includes("github") && !(d.url || "").includes("/releases")) || app.downloads[app.downloads.length - 1]
        : null;
      const repoLink = repoItem
        ? `<a class="link-accent" href="${escapeHtml(repoItem.url)}" target="_blank" rel="noopener">Código fuente →</a>`
        : "";

      const iconHtml = app.icon
        ? `<img src="${escapeHtml(app.icon)}" alt="" class="hl-app-mark" width="26" height="26" />`
        : "";
      const verPill = app.version && app.version.startsWith("v")
        ? `<span class="mini-pill">${escapeHtml(app.version)}</span>`
        : "";

      return `
        <article class="hl-card ${app.featured ? "featured" : ""}">
          <div class="hl-top">
            <span class="hl-domain">${escapeHtml(app.domain)}</span>
            <span class="status-tag ${escapeHtml(app.status_class || "status-plan")}">${escapeHtml(app.status)}</span>
          </div>
          <div class="hl-title-row">
            ${iconHtml}
            <h3>${escapeHtml(app.name)}</h3>
            ${verPill}
          </div>
          <p>${escapeHtml(app.short)}</p>
          <div class="token-row">${tagsHtml}</div>
          <div class="hl-links">
            ${dlLink}
            <button type="button" class="link-accent" data-app-detail="${escapeHtml(app.id)}">Especificación técnica →</button>
            ${repoLink}
          </div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll("[data-app-detail]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = allApps.find((a) => a.id === btn.getAttribute("data-app-detail"));
        if (found) openAppModal(found);
      });
    });
  }

  function openAppModal(app) {
    const backdrop = el("appModal");
    const domain = el("modalDomain");
    const title = el("modalTitle");
    const body = el("modalBody");
    if (!backdrop || !domain || !title || !body) return;

    domain.textContent = `${app.domain} · ${app.version} · ${app.platform}`;
    title.textContent = app.name;

    const featuresHtml = (app.features || []).map((f) => `<li>${escapeHtml(f)}</li>`).join("");
    const standardsHtml = (app.standards || []).map((s) => `<span class="token">${escapeHtml(s)}</span>`).join("");

    const downloadsHtml = Array.isArray(app.downloads) && app.downloads.length
      ? `
        <div>
          <strong>Descargas y código fuente</strong>
          <div class="release-grid" style="margin-top:8px; margin-bottom:0;">
            ${app.downloads.map((d) => `
              <a class="download-tile" href="${escapeHtml(d.url)}" target="_blank" rel="noopener">
                <div>
                  <strong>${escapeHtml(d.label)}</strong>
                  <small>${escapeHtml(d.meta)}</small>
                </div>
                <span class="dl-badge secondary">Abrir ↗</span>
              </a>
            `).join("")}
          </div>
        </div>
      `
      : `<p style="margin:0;color:var(--muted);">Estado actual: <strong>${escapeHtml(app.status)}</strong>. La documentación y compilados se publicarán en Benchline al finalizar las pruebas de validación numérica.</p>`;

    body.innerHTML = `
      <p style="margin:0;">${escapeHtml(app.short)}</p>
      <div>
        <strong>Capacidades técnicas</strong>
        <ul style="margin:6px 0 0; padding-left:18px;">${featuresHtml}</ul>
      </div>
      <div>
        <strong>Normativa y estándares</strong>
        <div class="token-row" style="margin-top:6px;">${standardsHtml}</div>
      </div>
      ${downloadsHtml}
    `;

    backdrop.classList.add("open");
    backdrop.setAttribute("aria-hidden", "false");
  }

  function initSearchPalette() {
    const openBtn = el("openSearchBtn");
    const backdrop = el("searchModal");
    const closeBtn = el("searchCloseBtn");
    const input = el("searchInput");
    const resultsBox = el("searchResults");
    if (!openBtn || !backdrop || !input || !resultsBox) return;

    const staticDocs = [
      { type: "Manual PDF", title: "HC-DOC-01 · Manual de Información General", sub: "Arquitectura, fuentes abiertas e instalación en Windows", href: "docs/manuals/01_Manual_Informacion_General.pdf" },
      { type: "Manual PDF", title: "HC-DOC-02 · Manual Tutorial y Casos Prácticos", sub: "Caso guiado Bogotá D.C. (21205791 + 21205580), Thornthwaite y puentes", href: "docs/manuals/02_Manual_Tutorial.pdf" },
      { type: "Manual PDF", title: "HC-DOC-03 · Manual Científico y Formulación", sub: "Ecuaciones FAO-56, INVIAS, RAS 0330, SGC, RUSLE, SPEI y Shell TMAP", href: "docs/manuals/03_Manual_Cientifico.pdf" },
      { type: "Manual PDF", title: "HC-DOC-04 · Manual de Referencia y Verificación", sub: "17 formatos exportables, 10 hojas Excel y pruebas automatizadas", href: "docs/manuals/04_Manual_Referencia_y_Verificacion.pdf" },
      { type: "Descarga", title: "HidroClimaStudio-Setup-1.0.1.exe", sub: "Instalador Windows / Portable .ZIP / macOS / Linux / pip install", href: "https://github.com/pperillav/HidroClima-Studio/releases/latest" },
      { type: "Descarga", title: "Slope-Setup-1.2.0.exe", sub: "Estabilidad de taludes 2D (7 LEM GLE ACADS 1(a), FEM Darcy→LEM, SSRM) + Portable .ZIP / macOS / pip", href: "https://github.com/benchlinelabs/Slope/releases/latest" },
      { type: "Código Fuente", title: "Slope v1.2.0 (GitHub benchlinelabs/Slope)", sub: "Repositorio MIT: Fredlund-Krahn GLE, Hoek-Brown, FEM Darcy/SSRM, .glogs y DXF/LSP", href: "https://github.com/benchlinelabs/Slope" },
      { type: "Descarga", title: "Logs-Setup-1.2.0.exe", sub: "Exploración geotécnica, SPT/RQD, secciones 2D y puente AutoLISP/DXF + Portable .ZIP", href: "https://github.com/benchlinelabs/Logs/releases/latest" },
      { type: "Código Fuente", title: "Logs v1.2.0 (GitHub benchlinelabs/Logs)", sub: "Repositorio MIT: geodesia EPSG:9377, AGS 4.1, verificación ASTM D1586 y DXF/LSP", href: "https://github.com/benchlinelabs/Logs" },
      { type: "Descarga", title: "GeoLab-Setup-1.1.0.exe", sub: "Laboratorio de suelos y pavimentos (USCS/AASHTO, Proctor, CBR, Mohr, Consolidación) + Portable .ZIP", href: "https://github.com/benchlinelabs/GeoLab/releases/latest" },
      { type: "Código Fuente", title: "GeoLab v1.1.0 (GitHub benchlinelabs/GeoLab)", sub: "Repositorio MIT: INV E / ASTM verificados, PDF 240 DPI, Excel 5 hojas y puente directo a Slope", href: "https://github.com/benchlinelabs/GeoLab" }
    ];

    const renderHits = (q) => {
      const term = (q || "").trim().toLowerCase();
      const appHits = allApps.map((a) => ({
        type: a.status,
        title: a.name,
        sub: `${a.domain} · ${(a.tags || []).join(" · ")}`,
        searchBlob: `${a.name} ${a.domain} ${a.short} ${(a.tags || []).join(" ")} ${(a.standards || []).join(" ")}`.toLowerCase(),
        appId: a.id
      }));

      const docHits = staticDocs.map((d) => ({
        ...d,
        searchBlob: `${d.title} ${d.sub}`.toLowerCase()
      }));

      const combined = [...appHits, ...docHits].filter((item) => !term || item.searchBlob.includes(term));

      resultsBox.innerHTML = combined.length
        ? combined.slice(0, 10).map((hit) => `
            <div class="search-hit" data-hit-app="${escapeHtml(hit.appId || "")}" data-hit-href="${escapeHtml(hit.href || "")}">
              <div>
                <strong>${escapeHtml(hit.title)}</strong>
                <div style="font-size:0.79rem;color:var(--muted);">${escapeHtml(hit.sub)}</div>
              </div>
              <span class="token">${escapeHtml(hit.type)}</span>
            </div>
          `).join("")
        : "<p style='margin:6px 0;color:var(--muted);'>Sin coincidencias para esa búsqueda.</p>";

      resultsBox.querySelectorAll(".search-hit").forEach((node) => {
        node.addEventListener("click", () => {
          const appId = node.getAttribute("data-hit-app");
          const href = node.getAttribute("data-hit-href");
          closeSearch();
          if (appId) {
            const app = allApps.find((a) => a.id === appId);
            if (app) openAppModal(app);
          } else if (href) {
            window.open(href, "_blank", "noopener");
          }
        });
      });
    };

    const openSearch = () => {
      backdrop.classList.add("open");
      backdrop.setAttribute("aria-hidden", "false");
      input.value = "";
      renderHits("");
      setTimeout(() => input.focus(), 40);
    };

    const closeSearch = () => {
      backdrop.classList.remove("open");
      backdrop.setAttribute("aria-hidden", "true");
    };

    openBtn.addEventListener("click", openSearch);
    if (closeBtn) closeBtn.addEventListener("click", closeSearch);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeSearch();
    });
    input.addEventListener("input", () => renderHits(input.value));

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      } else if (e.key === "Escape") {
        closeSearch();
        const am = el("appModal");
        const lm = el("lightboxModal");
        [am, lm].forEach((m) => {
          if (m && m.classList.contains("open")) {
            m.classList.remove("open");
            m.setAttribute("aria-hidden", "true");
          }
        });
      }
    });
  }

  function initFiltersAndModals() {
    document.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCategory = btn.getAttribute("data-filter") || "all";
        document.querySelectorAll("[data-filter]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderApps(allApps);
      });
    });

    const backdrop = el("appModal");
    const closeBtn = el("modalCloseBtn");
    if (backdrop && closeBtn) {
      const close = () => {
        backdrop.classList.remove("open");
        backdrop.setAttribute("aria-hidden", "true");
      };
      closeBtn.addEventListener("click", close);
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) close();
      });
    }
  }

  async function loadCatalog() {
    try {
      const resp = await fetch("assets/data/apps.json", { cache: "no-store" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      allApps = await resp.json();
      renderApps(allApps);
    } catch (err) {
      const grid = el("appsGrid");
      if (grid) {
        grid.innerHTML = "<p>Error al cargar el catálogo desde <code>assets/data/apps.json</code>.</p>";
      }
      console.error("Error apps.json:", err);
    }
  }

  function initCadDemoAndSpt() {
    const cadSvg = el("portalCadSvg");
    const replayBtn = el("replayCadBtn");
    if (cadSvg) {
      const triggerCad = () => {
        cadSvg.classList.remove("play");
        void cadSvg.getBoundingClientRect();
        cadSvg.classList.add("play");
      };
      if ("IntersectionObserver" in window) {
        const obs = new IntersectionObserver(
          (entries) => {
            entries.forEach((e) => {
              if (e.isIntersecting) {
                cadSvg.classList.add("play");
                obs.disconnect();
              }
            });
          },
          { threshold: 0.2 }
        );
        obs.observe(cadSvg);
      } else {
        cadSvg.classList.add("play");
      }
      if (replayBtn) replayBtn.addEventListener("click", triggerCad);
    }
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    fallbackCopy(text);
    return Promise.resolve();
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (_) {}
    document.body.removeChild(ta);
  }

  function initCopyPipButtons() {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-copy-pip]");
      if (!btn) return;
      const cmd = btn.getAttribute("data-copy-pip") || "";
      if (!cmd) return;
      copyText(cmd).then(() => {
        const sub = btn.querySelector(".dl-card-sub");
        const prev = sub ? sub.textContent : "";
        btn.classList.add("copied");
        if (sub) sub.textContent = "¡Comando copiado al portapapeles!";
        clearTimeout(btn._copyTid);
        btn._copyTid = setTimeout(() => {
          btn.classList.remove("copied");
          if (sub) sub.textContent = prev;
        }, 1800);
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initSidebarAndToc();
    initShowcaseSwitcher();
    initLightbox();
    initCopyPipButtons();
    initFiltersAndModals();
    initSearchPalette();
    initCadDemoAndSpt();
    loadCatalog();
  });
})();
