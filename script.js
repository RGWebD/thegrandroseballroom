(() => {
  const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // 1. Scroll Progress Bar
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    document.documentElement.style.setProperty("--sp", p.toFixed(4));
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // 2. Once-per-session Skippable Velvet-Door Intro (homepage only)
  const intro = $("#grbIntro");
  if (intro) {
    if (RM || sessionStorage.getItem("grb_intro_seen")) {
      intro.remove();
    } else {
      sessionStorage.setItem("grb_intro_seen", "1");
      intro.hidden = false;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        intro.classList.add("open");
        setTimeout(() => intro.classList.add("fade"), 750);
        setTimeout(() => intro.remove(), 1400);
      };
      intro.addEventListener("click", finish);
      window.addEventListener("keydown", finish, { once: true });
      setTimeout(finish, 1150);
    }
  }

  // 3. Mobile Menu + iOS Safari pageshow scroll-lock reset
  const burger = $("#grbBurger");
  const mmenu = $("#grbMmenu");
  const closeMenu = () => {
    if (!burger || !mmenu) return;
    burger.setAttribute("aria-expanded", "false");
    mmenu.hidden = true;
    document.body.style.overflow = "";
  };
  if (burger && mmenu) {
    burger.addEventListener("click", () => {
      const open = burger.getAttribute("aria-expanded") === "true";
      if (open) closeMenu();
      else {
        burger.setAttribute("aria-expanded", "true");
        mmenu.hidden = false;
        document.body.style.overflow = "hidden";
      }
    });
    window.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
    window.addEventListener("pageshow", closeMenu);
  }

  // Desktop Dropdown keyboard/click toggle
  $$(".grb-dd").forEach(dd => {
    const btn = $(".grb-dd-btn", dd);
    if (!btn) return;
    btn.addEventListener("click", () => {
      const open = dd.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", e => {
      if (!dd.contains(e.target)) {
        dd.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
      }
    });
  });

  // 4. Live Open/Closed Badge (America/New_York; Mon-Fri 9-17, Sat 8-17, Sun Closed)
  const badge = $("#grbStatus");
  if (badge) {
    try {
      const now = new Date();
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        weekday: "short",
        hour: "numeric",
        minute: "numeric",
        hour12: false,
      }).formatToParts(now);
      const wd = parts.find(p => p.type === "weekday")?.value || "Mon";
      const hr = parseInt(parts.find(p => p.type === "hour")?.value || "12", 10);
      const mn = parseInt(parts.find(p => p.type === "minute")?.value || "0", 10);
      const mins = hr * 60 + mn;
      let isOpen = false;
      if (["Mon", "Tue", "Wed", "Thu", "Fri"].includes(wd)) isOpen = mins >= 540 && mins < 1020;
      else if (wd === "Sat") isOpen = mins >= 480 && mins < 1020;
      const dot = $(".status-dot", badge);
      const txt = $(".status-txt", badge);
      if (isOpen) {
        dot.classList.remove("closed");
        txt.textContent = "Open Today · VIP Tours by Appt";
      } else {
        dot.classList.add("closed");
        txt.textContent = "VIP Tours by Appointment";
      }
    } catch {}
  }

  // 5. Signature Prop: Ballroom Uplight & Color-Story Stage
  const stage = $("#grbStage");
  if (stage) {
    const slides = $$(".stage-slide", stage);
    const tabs = $$(".swatch-btn", stage);
    const osdK = $("#stageKicker");
    const osdC = $("#stageCaption");
    const hero = stage.closest(".hero");
    let cur = 0;
    let timer = null;

    const showSlide = idx => {
      cur = (idx + slides.length) % slides.length;
      slides.forEach((s, i) => {
        s.classList.toggle("active", i === cur);
        if (i === cur) {
          const im = $("img", s);
          if (im) im.loading = "eager";
        }
      });
      tabs.forEach((t, i) => t.setAttribute("aria-selected", String(i === cur)));
      const active = slides[cur];
      if (osdK) osdK.textContent = active.dataset.kicker || "";
      if (osdC) osdC.textContent = active.dataset.caption || "";
      if (hero && active.dataset.glow) {
        hero.style.setProperty("--uplight", active.dataset.glow);
      }
    };

    tabs.forEach((t, i) => t.addEventListener("click", () => { showSlide(i); stop(); }));
    const start = () => { if (!RM && !timer) timer = setInterval(() => showSlide(cur + 1), 5400); };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    stage.addEventListener("mouseenter", stop);
    stage.addEventListener("focusin", stop);
    stage.addEventListener("mouseleave", start);
    document.addEventListener("visibilitychange", () => document.hidden ? stop() : start());
    showSlide(0);
    start();
  }

  // 6. Scroll Reveals
  const revs = $$("[data-r]");
  if (RM) {
    revs.forEach(el => el.classList.add("in"));
  } else if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });
    revs.forEach(el => io.observe(el));
  } else {
    revs.forEach(el => el.classList.add("in"));
  }

  // 7. Odometer Counters (exact final values)
  const odos = $$("[data-odo]");
  const runOdo = el => {
    if (el.dataset.done) return;
    el.dataset.done = "1";
    $$(".odo-strip", el).forEach((strip, idx) => {
      const target = parseInt(strip.dataset.d || "0", 10);
      strip.style.transitionDelay = RM ? "0ms" : (idx * 90) + "ms";
      strip.style.transform = "translateY(-" + target + "em)";
    });
  };
  if (RM) {
    odos.forEach(runOdo);
  } else if (odos.length && "IntersectionObserver" in window) {
    const oio = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { runOdo(e.target); oio.unobserve(e.target); }
      });
    }, { threshold: 0.25 });
    odos.forEach(el => oio.observe(el));
  } else {
    odos.forEach(runOdo);
  }

  // 8. Scroll-Drawn Timeline (steps stay lit once reached)
  const tl = $("#grbTimeline");
  if (tl) {
    const steps = $$(".tl-step", tl);
    const updateTl = () => {
      const rect = tl.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.72 - rect.top) / Math.max(1, rect.height)));
      tl.style.setProperty("--tl", p.toFixed(3));
      steps.forEach((st, i) => {
        if (RM || p >= i / steps.length) st.classList.add("on");
      });
    };
    window.addEventListener("scroll", updateTl, { passive: true });
    updateTl();
  }

  // 9. Interactive Event Styling Studio -> Pre-filled mailto Brief
  const studio = $("#grbStudio");
  if (studio) {
    const state = {
      event: "Wedding Ceremony & Reception",
      service: "All-Inclusive Custom Design",
      color: "Crimson Rose & Noir",
      guests: 120,
    };
    const syncStudio = () => {
      const capNote = state.guests <= 200 ? "Seated Dinner or Reception" : "Unseated Reception (up to 300)";
      $("#brEvent").textContent = state.event;
      $("#brService").textContent = state.service;
      $("#brColor").textContent = state.color;
      $("#brGuests").textContent = state.guests + " guests · " + capNote;
      $("#guestOut").textContent = String(state.guests);
      const subj = encodeURIComponent("VIP Tour & Styling Inquiry — " + state.event);
      const body = encodeURIComponent(
        "Hello Pam & The Grand Rose Ballroom team,\n\n" +
        "I would love to schedule a VIP Tour and discuss pricing for my upcoming event:\n" +
        "- Event Type: " + state.event + "\n" +
        "- Package Style: " + state.service + "\n" +
        "- Favorite Ballroom Look: " + state.color + "\n" +
        "- Estimated Guest Count: " + state.guests + " (" + capNote + ")\n\n" +
        "Preferred Event Date: \nBest Phone Number to Reach Me: \n"
      );
      $("#brMail").href = "mailto:thegrandroseballroom7@gmail.com?subject=" + subj + "&body=" + body;
    };
    $$("[data-st-group]", studio).forEach(group => {
      const key = group.dataset.stGroup;
      $$(".chip", group).forEach(btn => {
        btn.addEventListener("click", () => {
          $$(".chip", group).forEach(b => { b.classList.remove("active"); b.setAttribute("aria-pressed", "false"); });
          btn.classList.add("active");
          btn.setAttribute("aria-pressed", "true");
          state[key] = btn.dataset.val;
          syncStudio();
        });
      });
    });
    const slider = $("#guestRange");
    if (slider) slider.addEventListener("input", () => { state.guests = parseInt(slider.value, 10); syncStudio(); });
    syncStudio();
  }

  // 10. Contact Page VIP Tour Form -> Pre-filled mailto
  const cform = $("#grbContactForm");
  if (cform) {
    cform.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(cform);
      const subj = encodeURIComponent("VIP Tour Request — " + (fd.get("type") || "Event") + " (" + (fd.get("name") || "") + ")");
      const lines = [
        "Hello Pam & The Grand Rose Ballroom team,",
        "",
        "I would like to schedule a VIP Tour:",
        "Name: " + (fd.get("name") || ""),
        "Email: " + (fd.get("email") || ""),
        "Phone: " + (fd.get("phone") || ""),
        "Event Date: " + (fd.get("date") || ""),
        "Type of Event: " + (fd.get("type") || ""),
        "Estimated Guest Count: " + (fd.get("guests") || ""),
        "Ideal Budget Range: " + (fd.get("budget") || ""),
        "How I Heard About You: " + (fd.get("heard") || ""),
        "Notes: " + (fd.get("notes") || ""),
      ];
      window.location.href = "mailto:thegrandroseballroom7@gmail.com?subject=" + subj + "&body=" + encodeURIComponent(lines.join("\n"));
    });
  }

  // 11. Gallery Filters + Lightbox (with keyboard, swipe & focus trap)
  const galGrid = $("#grbGal");
  const lb = $("#grbLb");
  if (galGrid) {
    const items = $$(".gal-item", galGrid);
    $$(".gal-filters .chip").forEach(btn => {
      btn.addEventListener("click", () => {
        $$(".gal-filters .chip").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const f = btn.dataset.filter;
        items.forEach(it => {
          it.hidden = f !== "all" && it.dataset.cat !== f;
        });
      });
    });

    if (lb) {
      const lbImg = $(".grb-lb-img", lb);
      const lbCap = $(".grb-lb-cap", lb);
      const lbClose = $("#lbClose");
      let vis = [];
      let idx = 0;
      let lastFocus = null;

      const showLb = i => {
        idx = (i + vis.length) % vis.length;
        const el = vis[idx];
        lbImg.src = el.dataset.full;
        lbImg.alt = el.dataset.alt || "";
        lbCap.textContent = el.dataset.alt || "";
      };
      const openLb = el => {
        vis = items.filter(it => !it.hidden);
        lastFocus = document.activeElement;
        lb.hidden = false;
        showLb(vis.indexOf(el));
        lbClose.focus();
      };
      const closeLb = () => {
        lb.hidden = true;
        lbImg.removeAttribute("src");
        if (lastFocus) lastFocus.focus();
      };

      items.forEach(it => it.addEventListener("click", () => openLb(it)));
      lbClose.addEventListener("click", closeLb);
      $("#lbPrev").addEventListener("click", () => showLb(idx - 1));
      $("#lbNext").addEventListener("click", () => showLb(idx + 1));
      lb.addEventListener("click", e => { if (e.target === lb) closeLb(); });
      window.addEventListener("keydown", e => {
        if (lb.hidden) return;
        if (e.key === "Escape") closeLb();
        else if (e.key === "ArrowLeft") showLb(idx - 1);
        else if (e.key === "ArrowRight") showLb(idx + 1);
      });
      let sx = 0;
      lb.addEventListener("touchstart", e => { sx = e.touches[0].clientX; }, { passive: true });
      lb.addEventListener("touchend", e => {
        const dx = e.changedTouches[0].clientX - sx;
        if (Math.abs(dx) > 45) showLb(idx + (dx < 0 ? 1 : -1));
      }, { passive: true });
    }
  }

  // 12. Subtle Gold Candlelight Bokeh Canvas (absolute behind hero, paused off-screen)
  $$(".hero-canvas, .phero-canvas").forEach(cv => {
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0, pts = [], active = true, raf = 0;
    const resize = () => {
      const rect = cv.parentElement.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(42, Math.max(14, Math.floor((w * h) / 28000)));
      pts = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.2 + Math.random() * 2.6,
        vy: -0.15 - Math.random() * 0.35,
        a: 0.16 + Math.random() * 0.38,
        c: Math.random() > 0.3 ? "212,175,99" : "206,75,107",
      }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(" + p.c + "," + p.a + ")";
        ctx.fill();
        if (!RM) {
          p.y += p.vy;
          if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w; }
        }
      }
      if (!RM && active) raf = requestAnimationFrame(draw);
    };
    resize();
    draw();
    let rt = 0;
    window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { resize(); if (RM) draw(); }, 180); });
    if ("IntersectionObserver" in window && !RM) {
      new IntersectionObserver(entries => {
        active = entries[0].isIntersecting;
        if (active) { cancelAnimationFrame(raf); draw(); }
      }).observe(cv);
    }
  });

  // 13. Dismissible RGWebD Preview Pill
  const demoClose = $("#grbDemoClose");
  if (demoClose) {
    demoClose.addEventListener("click", () => demoClose.closest(".grb-demo")?.remove());
  }
})();
