/* ==========================================================================
   aalec.co — Interactive Controls (Zero Dependencies)
   Theme toggle, Links dropdown, and photo/multi-photo project viewer.
   ========================================================================== */

(function () {
  "use strict";

  /* 1. Theme Toggle */
  const root = document.documentElement;
  const themeButtons = document.querySelectorAll("[data-theme-toggle]");

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("aalec-theme", theme);
    } catch (_) {}
  }

  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const current = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
      applyTheme(current === "dark" ? "light" : "dark");
    });
  });

  /* 2. Top-Right Links Dropdown */
  const dropdowns = Array.from(document.querySelectorAll("[data-dropdown]"));

  function closeAllDropdowns() {
    dropdowns.forEach((dd) => {
      dd.classList.remove("is-open");
      const trigger = dd.querySelector("[data-dropdown-trigger]");
      if (trigger) trigger.setAttribute("aria-expanded", "false");
    });
  }

  dropdowns.forEach((dd) => {
    const trigger = dd.querySelector("[data-dropdown-trigger]");
    if (!trigger) return;

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !dd.classList.contains("is-open");
      closeAllDropdowns();
      if (willOpen) {
        dd.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
      }
    });
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-dropdown]")) {
      closeAllDropdowns();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeAllDropdowns();
    }
  });

  /* 3. Project & Gallery Lightbox Viewer (no text captions) */
  const lightbox = document.querySelector("[data-lightbox]");
  const items = Array.from(document.querySelectorAll("[data-lightbox-item]"));

  if (lightbox && items.length) {
    const lbImg = lightbox.querySelector("[data-lightbox-img]");
    const lbCounter = lightbox.querySelector("[data-lightbox-counter]");
    const lbThumbs = lightbox.querySelector("[data-lightbox-thumbs]");
    const btnClose = lightbox.querySelector("[data-lightbox-close]");
    const btnPrev = lightbox.querySelector("[data-lightbox-prev]");
    const btnNext = lightbox.querySelector("[data-lightbox-next]");

    let activePhotos = [];
    let activeIndex = 0;
    let showFilmstrip = false;
    let lastFocused = null;
    let touchStartX = null;

    function renderThumbs() {
      if (!lbThumbs) return;
      lbThumbs.innerHTML = "";
      if (!showFilmstrip || activePhotos.length <= 1) {
        lbThumbs.classList.remove("is-visible");
        return;
      }

      activePhotos.forEach((src, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lightbox-thumb" + (i === activeIndex ? " is-active" : "");
        btn.setAttribute("aria-label", `Photo ${i + 1} of ${activePhotos.length}`);

        const img = document.createElement("img");
        img.src = src;
        img.alt = "";
        btn.appendChild(img);

        btn.addEventListener("click", () => showPhoto(i));
        lbThumbs.appendChild(btn);
      });

      lbThumbs.classList.add("is-visible");
    }

    function showPhoto(idx) {
      if (!activePhotos.length) return;
      activeIndex = (idx + activePhotos.length) % activePhotos.length;

      if (lbImg) {
        lbImg.src = activePhotos[activeIndex];
        lbImg.alt = "";
      }

      const multiple = activePhotos.length > 1;
      if (lbCounter) {
        lbCounter.textContent = multiple ? `${activeIndex + 1} / ${activePhotos.length}` : "";
      }
      if (btnPrev) btnPrev.classList.toggle("is-hidden", !multiple);
      if (btnNext) btnNext.classList.toggle("is-hidden", !multiple);

      if (lbThumbs && showFilmstrip) {
        Array.from(lbThumbs.children).forEach((child, i) => {
          child.classList.toggle("is-active", i === activeIndex);
        });
      }
    }

    function openViewer(photos, startIndex, withFilmstrip) {
      lastFocused = document.activeElement;
      activePhotos = photos;
      activeIndex = startIndex || 0;
      showFilmstrip = Boolean(withFilmstrip);

      renderThumbs();
      showPhoto(activeIndex);

      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      if (btnClose) btnClose.focus();
    }

    function closeViewer() {
      lightbox.classList.remove("is-open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    }

    items.forEach((item) => {
      item.setAttribute("tabindex", "0");
      item.setAttribute("role", "button");

      const handleOpen = () => {
        const projectAttr = item.getAttribute("data-project-photos");
        if (projectAttr) {
          try {
            const parsed = JSON.parse(projectAttr);
            if (Array.isArray(parsed) && parsed.length) {
              openViewer(parsed, 0, parsed.length > 1);
              return;
            }
          } catch (_) {}
        }

        const galleryGroup = item.getAttribute("data-gallery-group");
        if (galleryGroup) {
          const groupItems = items.filter((el) => el.getAttribute("data-gallery-group") === galleryGroup);
          const groupSrcs = groupItems
            .map((el) => {
              const img = el.querySelector("img");
              return img ? img.getAttribute("src") : null;
            })
            .filter(Boolean);
          const idx = groupItems.indexOf(item);
          openViewer(groupSrcs, Math.max(0, idx), false);
          return;
        }

        const img = item.querySelector("img");
        if (img && img.getAttribute("src")) {
          openViewer([img.getAttribute("src")], 0, false);
        }
      };

      item.addEventListener("click", handleOpen);
      item.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleOpen();
        }
      });
    });

    if (btnClose) btnClose.addEventListener("click", closeViewer);
    if (btnPrev) btnPrev.addEventListener("click", () => showPhoto(activeIndex - 1));
    if (btnNext) btnNext.addEventListener("click", () => showPhoto(activeIndex + 1));

    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox || e.target.classList.contains("lightbox-stage")) {
        closeViewer();
      }
    });

    lightbox.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length === 1) {
          touchStartX = e.touches[0].clientX;
        }
      },
      { passive: true }
    );

    lightbox.addEventListener(
      "touchend",
      (e) => {
        if (touchStartX === null || activePhotos.length <= 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        touchStartX = null;
        if (Math.abs(dx) > 42) {
          showPhoto(dx < 0 ? activeIndex + 1 : activeIndex - 1);
        }
      },
      { passive: true }
    );

    document.addEventListener("keydown", (e) => {
      if (!lightbox.classList.contains("is-open")) return;
      if (e.key === "Escape") closeViewer();
      else if (e.key === "ArrowLeft" && activePhotos.length > 1) showPhoto(activeIndex - 1);
      else if (e.key === "ArrowRight" && activePhotos.length > 1) showPhoto(activeIndex + 1);
    });
  }
})();
