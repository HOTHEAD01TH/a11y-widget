/**
 * Site behaviour: theme, navigation, tabs, copy buttons and the live widget demo.
 * No dependencies, no tracking. Everything degrades to plain links and text.
 */
(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ----------------------------------------------------------------- theme */

  const themeButton = document.querySelector("[data-theme-toggle]");

  function currentTheme() {
    return root.dataset.theme === "dark" ? "dark" : "light";
  }

  function syncThemeButton() {
    if (!themeButton) return;
    const dark = currentTheme() === "dark";
    themeButton.setAttribute("aria-pressed", String(dark));
    themeButton.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#12171c" : "#f7f4ec");
  }

  function setTheme(next, persist) {
    root.dataset.theme = next;
    if (persist) {
      try {
        localStorage.setItem("a11y-site-theme", next);
      } catch {
        /* storage is optional */
      }
    }
    syncThemeButton();
    const widget = window.a11yWidget;
    if (widget && typeof widget.set === "function") {
      try {
        widget.set("settings.theme", next);
      } catch {
        /* widget may not be ready */
      }
    }
  }

  syncThemeButton();
  if (themeButton) {
    themeButton.addEventListener("click", () => {
      setTheme(currentTheme() === "dark" ? "light" : "dark", true);
    });
  }

  /* ------------------------------------------------------------- mobile nav */

  const navToggle = document.querySelector("[data-nav-toggle]");
  const nav = document.querySelector("#site-nav");

  function closeNav(returnFocus) {
    if (!navToggle || !nav) return;
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
    if (returnFocus) navToggle.focus();
  }

  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      if (open) nav.querySelector("a")?.focus();
    });

    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeNav(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("is-open")) closeNav(true);
    });

    document.addEventListener("pointerdown", (event) => {
      if (!nav.classList.contains("is-open")) return;
      if (!nav.contains(event.target) && !navToggle.contains(event.target)) closeNav(false);
    });
  }

  const head = document.querySelector("[data-head]");
  const onScroll = () => head?.classList.toggle("is-stuck", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ------------------------------------------------------------------ tabs */

  document.querySelectorAll("[data-tabs]").forEach((group) => {
    const list = group.querySelector('[role="tablist"]');
    if (!list) return;
    const tabs = Array.from(list.querySelectorAll('[role="tab"]')).filter((tab) =>
      document.getElementById(tab.getAttribute("aria-controls") || ""),
    );
    if (tabs.length === 0) return;

    function select(tab, moveFocus) {
      tabs.forEach((item) => {
        const selected = item === tab;
        item.setAttribute("aria-selected", String(selected));
        item.tabIndex = selected ? 0 : -1;
        const panel = document.getElementById(item.getAttribute("aria-controls") || "");
        if (panel) panel.hidden = !selected;
      });
      if (moveFocus) tab.focus();
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => select(tab, false));
      tab.addEventListener("keydown", (event) => {
        const index = tabs.indexOf(tab);
        let next = null;
        if (event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
        if (event.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length];
        if (event.key === "Home") next = tabs[0];
        if (event.key === "End") next = tabs[tabs.length - 1];
        if (!next) return;
        event.preventDefault();
        select(next, true);
      });
    });
  });

  /* ------------------------------------------------------------------ copy */

  document.querySelectorAll(".copy").forEach((button) => {
    button.addEventListener("click", async () => {
      const card = button.closest(".code-card");
      if (!card) return;
      const text = Array.from(card.querySelectorAll("pre code"))
        .map((block) => block.textContent.trim())
        .join("\n\n");
      let status = card.nextElementSibling;
      if (!status || !status.classList.contains("copy-status")) {
        status = card.closest(".tabpanel")?.querySelector(".copy-status") || null;
      }
      try {
        await navigator.clipboard.writeText(text);
        if (status) status.textContent = "Copied to the clipboard.";
      } catch {
        if (status) status.textContent = "Copy failed. Select the code and copy it manually.";
      }
      window.setTimeout(() => {
        if (status) status.textContent = "";
      }, 3200);
    });
  });

  /* ------------------------------------------------------------ open widget */

  document.querySelectorAll("[data-open-widget]").forEach((button) => {
    button.addEventListener("click", () => {
      const widget = window.a11yWidget;
      if (widget && typeof widget.open === "function") widget.open();
    });
  });

  /* -------------------------------------------------------------- profiles */

  const profileGroup = document.querySelector("[data-profiles]");
  if (profileGroup) {
    const picks = Array.from(profileGroup.querySelectorAll("[data-profile-choice]"));
    const preview = profileGroup.querySelector("[data-profile-preview]");
    const name = profileGroup.querySelector("[data-profile-name]");
    const labels = {
      dyslexia: "Dyslexia",
      "low-vision": "Low vision",
      adhd: "ADHD",
      motor: "Motor impairment",
    };

    picks.forEach((pick) => {
      pick.addEventListener("click", () => {
        const id = pick.dataset.profileChoice;
        const already = pick.getAttribute("aria-pressed") === "true";
        picks.forEach((item) => item.setAttribute("aria-pressed", "false"));
        if (already) {
          preview.dataset.profile = "default";
          if (name) name.textContent = "Choose a profile";
          return;
        }
        pick.setAttribute("aria-pressed", "true");
        if (preview) preview.dataset.profile = id;
        if (name) name.textContent = labels[id] || "Profile";
      });
    });
  }

  /* ------------------------------------------------------------ live demo */

  const demo = document.querySelector("[data-demo]");
  if (demo) {
    const switches = Array.from(demo.querySelectorAll("[data-demo-switch]"));
    const status = demo.querySelector("[data-demo-status]");
    const reset = demo.querySelector("[data-demo-reset]");
    let widget = null;

    const read = (id) => {
      try {
        return widget?.get(id);
      } catch {
        return undefined;
      }
    };

    const sync = () => {
      if (!widget) return;
      switches.forEach((control) => {
        const id = control.dataset.control;
        const value = read(id);
        const on = id === "colour.mode" ? value !== "default" : value === true;
        control.setAttribute("aria-checked", String(on));
      });
    };

    const say = (message) => {
      if (status) status.textContent = message;
    };

    switches.forEach((control) => {
      control.addEventListener("click", () => {
        if (!widget) return;
        const id = control.dataset.control;
        const active = control.getAttribute("aria-checked") === "true";
        try {
          if (active) widget.reset(id);
          else if (id === "colour.mode") widget.set(id, "hcDark");
          else widget.set(id, true);
          sync();
          say(active ? "Setting turned off." : "Setting applied to this page.");
        } catch {
          say("The widget is not ready yet. Try again in a moment.");
        }
      });
    });

    if (reset) {
      reset.addEventListener("click", () => {
        if (!widget) return;
        try {
          widget.reset("text.dyslexiaFont");
          widget.reset("colour.mode");
          widget.reset("reading.mode");
          sync();
          say("Demo settings reset.");
        } catch {
          say("The widget is not ready yet.");
        }
      });
    }

    const attach = () => {
      const candidate = window.a11yWidget;
      if (!candidate) return false;
      widget = candidate;
      if (typeof widget.on === "function") {
        try {
          widget.on("change", sync);
        } catch {
          /* older build without events */
        }
      }
      sync();
      return true;
    };

    if (!attach()) {
      let tries = 0;
      const timer = window.setInterval(() => {
        tries += 1;
        if (attach() || tries > 40) window.clearInterval(timer);
      }, 250);
    }
  }

  /* ------------------------------------------------------------- scroll spy */

  const docsNav = document.querySelector(".docs .side-nav");
  if (docsNav) {
    const links = Array.from(docsNav.querySelectorAll('a[href^="#"]'));
    const targets = links
      .map((link) => document.getElementById(link.getAttribute("href").slice(1)))
      .filter(Boolean);
    if (links[0]) links[0].setAttribute("aria-current", "true");
    if (targets.length && "IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            links.forEach((link) =>
              link.setAttribute(
                "aria-current",
                String(link.getAttribute("href") === `#${entry.target.id}`),
              ),
            );
          });
        },
        { rootMargin: "-20% 0px -68% 0px", threshold: 0 },
      );
      targets.forEach((target) => observer.observe(target));
    }
  }

})();
