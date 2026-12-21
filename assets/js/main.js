/* Benchline Portal — Interactividad, ScrollSpy, Tabs, QA Filter, Citas, Búsqueda Ctrl+K y Tema */
(function () {
  "use strict";

  const SHOWCASE_VIEWS = {
    gis: {
      src: "assets/img/hidroclima/ui_gis_light.png",
      chrome: "LÁMINA 01 // HIDROCLIMA STUDIO v1.0.1 — GIS Y RED NACIONAL",
      title: "HidroClima Studio · Mapa GIS y red nacional sobre Bogotá D.C.",
      caption: "HidroClima Studio v1.0.1 — Catálogo nacional de 8.973 estaciones, corredor KML/KMZ, curvas IDF, balance FAO-56 y TMAP."
    },
    slope_lem: {
      src: "assets/img/slope/slope_lem.png",
      chrome: "LÁMINA 02 // SLOPE v1.2.0 — FREDLUND-KRAHN GLE Y MAPA FS",
      title: "Slope v1.2.0 · Equilibrio Límite GLE, Mapa de Centros FS y Cuerpo Libre",
      caption: "Slope v1.2.0 — Solver Fredlund-Krahn GLE validado con ACADS 1(a), mapa de centros FS y diagrama de cuerpo libre por dovela."
    },
    slope_fem: {
      src: "assets/img/slope/slope_fem.png",
      chrome: "LÁMINA 03 // SLOPE v1.2.0 — MALLA FEM DARCY Y SSRM",
      title: "Slope v1.2.0 · Malla FEM P1 (Filtración Darcy acoplada y SSRM)",
      caption: "Slope v1.2.0 — Malla triangular FEM P1 para presiones de poro Darcy acoplables a LEM y reducción de resistencia SSRM."
    },
    logs_sec: {
      src: "assets/img/logs/logs_section_2d.png",
      chrome: "LÁMINA 04 // LOGS v1.3.0 — SECCIÓN 2D, PLANTILLAS gINT Y ÓRDENES",
      title: "Logs v1.3.0 · Plantillas gINT/Campo/Apique, Órdenes de Ensayo y CAD DXF",
      caption: "Logs v1.3.0 — Registros gINT Tabloide 17×11, Campo y Apique en PDF/Excel, Órdenes de Ensayo (.georder) y secciones CAD DXF."
    },
    geolab: {
      src: "assets/img/geolab/geolab_cons.png",
      chrome: "LÁMINA 05 // GEOLAB v1.2.0 — FORMATOS ISO 17025 / SGI Y TERZAGHI",
      title: "GeoLab v1.2.0 · Formatos ISO 17025 / SGI INVIAS 2022 y Consolidación 1D",
      caption: "GeoLab v1.2.0 — Informes ISO/IEC 17025 y SGI INVIAS 2022 en PDF/Excel con fotos, firmas, órdenes .georder y puente a Slope."
    },
    dark: {
      src: "assets/img/geolab/geolab_dark.png",
      chrome: "LÁMINA 06 // BENCHLINE — MODO OSCURO TÉCNICO",
      title: "Suite Benchline · Modo Oscuro Estructural para Trabajo Prolongado",
      caption: "Interfaz técnica coherente en modo claro y oscuro en HidroClima Studio, Slope, Logs y GeoLab."
    }
  };

  const CITATIONS = {
    text: "Benchline — Civil, Hydrology & Geosciences Software (2026).\nHidroClima Studio v1.0.1 · Slope v1.2.0 · Logs v1.3.0 · GeoLab v1.2.0.\nLicencia MIT · https://benchlinelabs.github.io/",
    apa: "Benchline Labs. (2026). Benchline Open Engineering Suite: HidroClima Studio (v1.0.1), Slope (v1.2.0), Logs (v1.3.0) & GeoLab (v1.2.0) [Software de escritorio]. Licencia MIT. https://benchlinelabs.github.io/",
    bib: "@software{benchline2026,\n  author = {{Benchline Labs}},\n  title = {Benchline: Open-Source Civil, Hydrology \\& Geotechnical Desktop Suite},\n  year = {2026},\n  version = {2026.2},\n  license = {MIT},\n  url = {https://benchlinelabs.github.io/}\n}"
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

  function syncThemeMarks() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    document.querySelectorAll("img[data-light-src][data-dark-src]").forEach((img) => {
      const target = dark ? img.getAttribute("data-dark-src") : img.getAttribute("data-light-src");
      if (target && img.getAttribute("src") !== target) img.setAttribute("src", target);
    });
  }

  function initTheme() {
    const qpTheme = new URLSearchParams(window.location.search).get("theme");
    const saved = qpTheme || localStorage.getItem("benchline_theme");
    if (saved === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    }
    const btn = el("themeToggleBtn");
    const syncLabel = () => {
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      if (btn) {
        btn.innerHTML = dark
          ? '<svg class="ui-ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
          : '<svg class="ui-ico" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
        btn.title = dark ? "Cambiar a tema claro" : "Cambiar a tema oscuro";
      }
      syncThemeMarks();
    };
    syncLabel();
    if (!btn) return;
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

  function initMobileNav() {
    const mobileBtn = el("mobileMenuBtn");
    const navDrawer = el("mobileNavDrawer");
    if (!mobileBtn || !navDrawer) return;
    mobileBtn.addEventListener("click", () => navDrawer.classList.toggle("open"));
    navDrawer.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => navDrawer.classList.remove("open"));
    });
  }

  function initScrollSpy() {
    const navLinks = Array.from(document.querySelectorAll(".header-nav a[href^='#']"));
    const sections = navLinks
      .map((a) => ({ a, sec: document.querySelector(a.getAttribute("href")) }))
      .filter((x) => x.sec);
    if (!sections.length || !("IntersectionObserver" in window)) return;

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            navLinks.forEach((l) => l.classList.remove("active"));
            const hit = sections.find((s) => s.sec === entry.target);
            if (hit) hit.a.classList.add("active");
          }
        });
      },
      { rootMargin: "-25% 0px -65% 0px" }
    );
    sections.forEach((s) => obs.observe(s.sec));
  }

  function initShowcaseSwitcher() {
    const btns = document.querySelectorAll("[data-showcase-key]");
    const img = el("heroShowcaseImg");
    const cap = el("heroShowcaseCaption");
    const chrome = el("heroChromeLabel");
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
        cap.textContent = view.caption;
        if (chrome) chrome.textContent = view.chrome;
      });
    });

    if (stage) {
      stage.addEventListener("click", () => openLightbox(img.src, cap.textContent));
    }
  }

  function initProductPanelTabs() {
    document.querySelectorAll("[data-panel-group]").forEach((group) => {
      const tabs = group.querySelectorAll("[data-panel-tab]");
      const panes = group.querySelectorAll("[data-panel-pane]");
      tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          const key = tab.getAttribute("data-panel-tab");
          tabs.forEach((t) => t.classList.toggle("active", t === tab));
          panes.forEach((p) => p.classList.toggle("active", p.getAttribute("data-panel-pane") === key));
          if (key === "logs-cad") {
            const cadSvg = el("portalCadSvg");
            if (cadSvg) {
              cadSvg.classList.remove("play");
              void cadSvg.getBoundingClientRect();
              cadSvg.classList.add("play");
            }
          }
        });
      });
    });
  }

  function initQaFilters() {
    const btns = document.querySelectorAll("[data-qa-filter]");
    const rows = document.querySelectorAll("#qaTable tbody tr[data-qa-app]");
    if (!btns.length || !rows.length) return;
    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-qa-filter") || "all";
        btns.forEach((b) => b.classList.toggle("active", b === btn));
        rows.forEach((tr) => {
          const show = target === "all" || tr.getAttribute("data-qa-app") === target;
          tr.style.display = show ? "" : "none";
        });
      });
    });
  }

  function initCitations() {
    const box = el("citationBox");
    const copyBtn = el("copyCitationBtn");
    const tabs = document.querySelectorAll("[data-cite-fmt]");
    if (!box || !tabs.length) return;
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const fmt = tab.getAttribute("data-cite-fmt") || "text";
        tabs.forEach((t) => t.classList.toggle("active", t === tab));
        box.textContent = CITATIONS[fmt] || CITATIONS.text;
      });
    });
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        copyText(box.textContent || "").then(() => {
          const prev = copyBtn.textContent;
          copyBtn.textContent = "✓ Cita copiada";
          setTimeout(() => { copyBtn.textContent = prev; }, 1600);
        });
      });
    }
  }

  function initLightbox() {
    document.querySelectorAll(".tour-card, .media-shot-box").forEach((card) => {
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

    const dark = document.documentElement.getAttribute("data-theme") === "dark";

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
        ? `<a class="link-accent" href="${escapeHtml(repoItem.url)}" target="_blank" rel="noopener">GitHub ↗</a>`
        : "";

      const lightIcon = app.icon || "";
      const darkIcon = lightIcon ? lightIcon.replace(".svg", "-dark.svg") : "";
      const iconHtml = lightIcon
        ? `<img src="${escapeHtml(dark ? darkIcon : lightIcon)}" data-light-src="${escapeHtml(lightIcon)}" data-dark-src="${escapeHtml(darkIcon)}" alt="" class="hl-app-mark" width="24" height="24" />`
        : "";
      const verPill = app.version && app.version.startsWith("v")
        ? `<span class="mini-pill">${escapeHtml(app.version)}</span>`
        : "";

      return `
        <article class="hl-card">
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
            <button type="button" class="link-accent" data-app-detail="${escapeHtml(app.id)}">Especificación →</button>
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
                <span class="dl-badge">Abrir ↗</span>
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
      { type: "Descarga", title: "Slope-Setup-1.2.0.exe", sub: "Estabilidad de taludes 2D (Fredlund-Krahn GLE ACADS 1(a), FEM Darcy→LEM, SSRM) + Portable .ZIP", href: "https://github.com/benchlinelabs/Slope/releases/latest" },
      { type: "Descarga", title: "Logs-Setup-1.3.0.exe", sub: "Plantillas gINT/Campo/Apique PDF+Excel, Órdenes de Ensayo (.georder), SPT y DXF/AutoLISP + Portable .ZIP", href: "https://github.com/benchlinelabs/Logs/releases/latest" },
      { type: "Descarga", title: "GeoLab-Setup-1.2.0.exe", sub: "Formatos ISO 17025 / SGI INVIAS 2022 PDF+Excel, logos/fotos/firmas, Órdenes .georder y puente Slope + Portable .ZIP", href: "https://github.com/benchlinelabs/GeoLab/releases/latest" }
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
        [el("appModal"), el("lightboxModal")].forEach((m) => {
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

  function initCadDemo() {
    const cadSvg = el("portalCadSvg");
    const replayBtn = el("replayCadBtn");
    if (!cadSvg) return;
    let cadVisible = false;
    let cadLoopId = null;
    const triggerCad = () => {
      cadSvg.classList.remove("play");
      void cadSvg.getBoundingClientRect();
      cadSvg.classList.add("play");
    };
    const startLoop = () => {
      if (cadLoopId || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      cadLoopId = setInterval(() => {
        if (cadVisible && cadSvg.offsetParent !== null) triggerCad();
      }, 7800);
    };
    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            cadVisible = e.isIntersecting;
            if (e.isIntersecting) {
              triggerCad();
              startLoop();
            }
          });
        },
        { threshold: 0.25 }
      );
      obs.observe(cadSvg);
    } else {
      cadSvg.classList.add("play");
    }
    if (replayBtn) replayBtn.addEventListener("click", triggerCad);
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

  function initCopyButtons() {
    document.addEventListener("click", (e) => {
      const pipBtn = e.target.closest("[data-copy-pip]");
      if (pipBtn) {
        const cmd = pipBtn.getAttribute("data-copy-pip") || "";
        if (!cmd) return;
        copyText(cmd).then(() => {
          const sub = pipBtn.querySelector(".dl-card-sub");
          const prev = sub ? sub.textContent : "";
          pipBtn.classList.add("copied");
          if (sub) sub.textContent = "✓ Copiado al portapapeles";
          clearTimeout(pipBtn._copyTid);
          pipBtn._copyTid = setTimeout(() => {
            pipBtn.classList.remove("copied");
            if (sub) sub.textContent = prev;
          }, 1800);
        });
        return;
      }

      const txtBtn = e.target.closest("[data-copy-text]");
      if (txtBtn) {
        const txt = txtBtn.getAttribute("data-copy-text") || "";
        if (!txt) return;
        copyText(txt).then(() => {
          const prev = txtBtn.textContent;
          txtBtn.textContent = "✓ Copiado";
          setTimeout(() => { txtBtn.textContent = prev; }, 1600);
        });
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initMobileNav();
    initScrollSpy();
    initShowcaseSwitcher();
    initProductPanelTabs();
    initQaFilters();
    initCitations();
    initLightbox();
    initCopyButtons();
    initFiltersAndModals();
    initSearchPalette();
    initCadDemo();
    loadCatalog();
  });
})();
