(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("year").textContent = new Date().getFullYear();

  // Light / dark toggle with a circular reveal from the button
  const toggle = document.querySelector(".theme-toggle");
  const root = document.documentElement;
  const label = () => toggle.setAttribute("aria-label", `Switch to ${root.dataset.theme === "light" ? "dark" : "light"} mode`);
  label();
  toggle.addEventListener("click", e => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    const apply = () => {
      root.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch (err) {}
      label();
    };
    if (!document.startViewTransition || reduce) {
      root.classList.add("theme-fade");
      apply();
      setTimeout(() => root.classList.remove("theme-fade"), 450);
      return;
    }
    const x = e.clientX || innerWidth / 2, y = e.clientY || 40;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(.2,.8,.2,1)", pseudoElement: "::view-transition-new(root)" }
      );
    });
  });

  // Typewriter
  const typed = document.querySelector(".typed");
  const words = JSON.parse(typed.dataset.words);
  if (reduce) { typed.textContent = words[0]; }
  else {
    let w = 0, i = 0, del = false;
    const tick = () => {
      const word = words[w];
      typed.textContent = word.slice(0, i);
      if (!del && i === word.length) { del = true; return setTimeout(tick, 1600); }
      if (del && i === 0) { del = false; w = (w + 1) % words.length; }
      i += del ? -1 : 1;
      setTimeout(tick, del ? 35 : 70);
    };
    setTimeout(tick, 900);
  }

  // Reveal on scroll + count-up
  const countUp = el => {
    const target = +el.dataset.count, start = performance.now(), dur = 1200;
    const step = t => {
      const p = Math.min((t - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      e.target.querySelectorAll("[data-count]").forEach(reduce ? el => el.textContent = el.dataset.count : countUp);
      io.unobserve(e.target);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));

  // Scroll progress, timeline fill, active nav
  const bar = document.querySelector(".progress");
  const timeline = document.querySelector(".timeline");
  const fill = document.querySelector(".timeline .fill");
  const links = [...document.querySelectorAll("nav a")];
  const sections = links.map(a => document.querySelector(a.getAttribute("href")));
  let lastActive = -1;
  const onScroll = () => {
    const h = document.documentElement;
    bar.style.transform = `scaleX(${h.scrollTop / (h.scrollHeight - h.clientHeight || 1)})`;
    const r = timeline.getBoundingClientRect();
    const p = Math.min(Math.max((innerHeight * 0.7 - r.top) / r.height, 0), 1);
    fill.style.height = `calc(${p * 100}% - 12px)`;
    let current = 0;
    sections.forEach((s, idx) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) current = idx; });
    if (current !== lastActive) {
      lastActive = current;
      links.forEach((a, idx) => a.classList.toggle("active", idx === current));
      // Keep the active link visible when the nav scrolls sideways on phones
      const nav = links[current].parentElement;
      if (nav.scrollWidth > nav.clientWidth) {
        nav.scrollTo({ left: links[current].offsetLeft - nav.clientWidth / 2 + links[current].offsetWidth / 2, behavior: reduce ? "auto" : "smooth" });
      }
    }
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (reduce || matchMedia("(hover: none)").matches) return;

  // Cursor spotlight + card glow
  addEventListener("pointermove", e => {
    document.documentElement.style.setProperty("--mx", e.clientX + "px");
    document.documentElement.style.setProperty("--my", e.clientY + "px");
  });
  document.querySelectorAll(".card").forEach(card => {
    card.addEventListener("pointermove", e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--x", e.clientX - r.left + "px");
      card.style.setProperty("--y", e.clientY - r.top + "px");
    });
  });

  // 3D tilt on project cards
  document.querySelectorAll(".tilt").forEach(card => {
    card.addEventListener("pointermove", e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transition = "transform .1s";
      card.style.transform = `perspective(900px) rotateX(${-y * 6}deg) rotateY(${x * 8}deg) translateY(-4px)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transition = "transform .6s cubic-bezier(.2,.8,.2,1), opacity .9s, border-color .3s, background .3s";
      card.style.transform = "";
    });
  });

  // Magnetic buttons
  document.querySelectorAll(".magnetic").forEach(btn => {
    btn.addEventListener("pointermove", e => {
      const r = btn.getBoundingClientRect();
      btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
    });
    btn.addEventListener("pointerleave", () => btn.style.transform = "");
  });
})();
