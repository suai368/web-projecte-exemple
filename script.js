/* =========================
   Upgrader — interacciones
   ========================= */
(() => {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scrollBehavior = reduceMotion ? "auto" : "smooth";

  /* ---------- Año del pie de página ---------- */
  const year = $("#yr");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Header al hacer scroll ---------- */
  const header = $("#siteHeader");
  const updateHeader = () => {
    if (header) header.classList.toggle("scrolled", window.scrollY > 8);
  };
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  /* ---------- Menú móvil ---------- */
  const navToggle = $("#navToggle");
  const navLinks = $("#navLinks");

  const setMenu = (open) => {
    if (!navLinks || !navToggle) return;
    navLinks.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute(
      "aria-label",
      open ? "Cerrar menú de navegación" : "Abrir menú de navegación"
    );
    document.body.classList.toggle("menu-open", open);
  };

  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      setMenu(!navLinks.classList.contains("open"));
    });

    $$("a", navLinks).forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && navLinks.classList.contains("open")) {
        setMenu(false);
        navToggle.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (
        navLinks.classList.contains("open") &&
        header &&
        !header.contains(event.target)
      ) {
        setMenu(false);
      }
    });

    const desktop = window.matchMedia("(min-width: 821px)");
    const onDesktop = (event) => {
      if (event.matches) setMenu(false);
    };
    if (typeof desktop.addEventListener === "function") {
      desktop.addEventListener("change", onDesktop);
    } else if (typeof desktop.addListener === "function") {
      desktop.addListener(onDesktop);
    }
  }

  /* ---------- Scrollspy: enlace activo ---------- */
  const spyLinks = $$("#navLinks a").filter((a) =>
    (a.getAttribute("href") || "").startsWith("#")
  );
  const spyTargets = new Map();

  spyLinks.forEach((link) => {
    const id = link.getAttribute("href").slice(1);
    const section = document.getElementById(id);
    if (section) spyTargets.set(section, link);
  });

  if (!reduceMotion && "IntersectionObserver" in window && spyTargets.size) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          spyLinks.forEach((link) => link.classList.remove("active"));
          spyTargets.get(entry.target)?.classList.add("active");
        });
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 }
    );
    spyTargets.forEach((_, section) => spy.observe(section));
  }

  /* ---------- Animaciones de aparición ---------- */
  const revealItems = $$(".reveal");

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((el) => el.classList.add("visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    revealItems.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- Formulario de canje (demo) ---------- */
  const form = $("#redeemForm");
  const keyInput = $("#key");
  const planSelect = $("#plan");
  const formMsg = $("#formMsg");

  const setMessage = (text, type) => {
    if (!formMsg) return;
    formMsg.textContent = text;
    formMsg.classList.toggle("ok", type === "ok");
    formMsg.classList.toggle("err", type === "err");
  };

  const setFieldError = (field, invalid) => {
    if (!field) return;
    const control = $("input, select", field);
    field.classList.toggle("invalid", invalid);
    if (control) {
      if (invalid) control.setAttribute("aria-invalid", "true");
      else control.removeAttribute("aria-invalid");
    }
  };

  const keyField = keyInput ? keyInput.closest(".field") : null;
  const planField = planSelect ? planSelect.closest(".field") : null;
  const KEY_PATTERN = /^[A-Z0-9]{4}(-[A-Z0-9]{4}){2}$/;

  /* Formateo automático: MAYÚSCULAS y bloques de 4 con guiones */
  if (keyInput) {
    keyInput.addEventListener("input", () => {
      const el = keyInput;
      const originalCaret = el.selectionStart ?? el.value.length;
      const typedBeforeCaret = el.value
        .slice(0, originalCaret)
        .replace(/[^a-z0-9]/gi, "").length;

      const raw = el.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
      const formatted = raw.replace(/(.{4})(?=.)/g, "$1-");
      el.value = formatted;

      let caret = 0;
      let counted = 0;
      while (caret < formatted.length && counted < typedBeforeCaret) {
        if (formatted[caret] !== "-") counted += 1;
        caret += 1;
      }
      if (formatted[caret] === "-") caret += 1;
      try {
        el.setSelectionRange(caret, caret);
      } catch {
        /* algunos navegadores no permiten mover el cursor: se ignora */
      }

      setFieldError(keyField, false);
      if (formMsg && formMsg.classList.contains("err")) setMessage("", null);
    });
  }

  if (planSelect) {
    planSelect.addEventListener("change", () => {
      setFieldError(planField, false);
      if (formMsg && formMsg.classList.contains("err")) setMessage("", null);
    });
  }

  if (form && keyInput && planSelect) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const key = keyInput.value.trim().toUpperCase();
      const plan = planSelect.value;
      const keyValid = KEY_PATTERN.test(key);
      const planValid = plan !== "";

      setFieldError(keyField, !keyValid);
      setFieldError(planField, !planValid);

      if (!keyValid) {
        setMessage("La clave debe tener el formato XXXX-XXXX-XXXX.", "err");
        keyInput.focus();
        return;
      }

      if (!planValid) {
        setMessage("Elige un pack antes de canjear.", "err");
        planSelect.focus();
        return;
      }

      const packLabel =
        planSelect.selectedOptions[0]?.textContent?.trim() || `pack de ${plan}`;

      setMessage(
        `✓ Clave válida para «${packLabel}». Demo completada: no se ha enviado nada.`,
        "ok"
      );
      form.reset();
      setFieldError(keyField, false);
      setFieldError(planField, false);
    });
  }

  /* ---------- Botones de precio → formulario ---------- */
  $$("[data-plan]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!planSelect) return;
      planSelect.value = button.dataset.plan || "";
      planSelect.dispatchEvent(new Event("change", { bubbles: true }));
      setFieldError(planField, false);

      const target = document.getElementById("contact");
      if (target) target.scrollIntoView({ behavior: scrollBehavior, block: "start" });

      const finePointer = window.matchMedia("(pointer: fine)").matches;
      if (keyInput && finePointer) {
        window.setTimeout(() => {
          keyInput.focus({ preventScroll: true });
        }, reduceMotion ? 0 : 450);
      }
    });
  });
})();
