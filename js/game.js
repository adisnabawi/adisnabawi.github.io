// Light gamification: XP, levels, achievements, toasts and confetti.
// Progress is kept in localStorage so returning visitors keep their level.
(() => {
  const KEY = "resume-game-v1";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ACHIEVEMENTS = [
    { id: "scroll",   icon: "🧭", name: "First Steps",     desc: "Start scrolling",                xp: 10 },
    { id: "orb",      icon: "✨", name: "Orb Hunter",      desc: "Collect a skill orb",            xp: 15 },
    { id: "orbs",     icon: "🧠", name: "Skill Collector", desc: "Collect every skill orb",        xp: 40 },
    { id: "explorer", icon: "🗺️", name: "Explorer",        desc: "Visit every section",            xp: 30 },
    { id: "theme",    icon: "🌗", name: "Shapeshifter",    desc: "Switch light / dark mode",       xp: 10 },
    { id: "research", icon: "📚", name: "Deep Diver",      desc: "Open a research paper",          xp: 15 },
    { id: "pdf",      icon: "🖨️", name: "Paper Trail",     desc: "Download the PDF",               xp: 15 },
    { id: "contact",  icon: "📬", name: "Say Hello",       desc: "Start an email",                 xp: 20 },
    { id: "konami",   icon: "🕹️", name: "Cheat Code",      desc: "↑ ↑ ↓ ↓ ← → ← → B A",            xp: 25, secret: true },
  ];
  const LEVELS = [[0, "Visitor"], [40, "Explorer"], [100, "Scout"], [170, "Recruiter"], [250, "Legend"]];
  const SECTIONS = [...document.querySelectorAll("main section[id]")].filter(s => s.id !== "top");
  const XP_SECTION = 5, XP_ORB = 5;

  const fresh = () => ({ xp: 0, ach: [], sections: [], orbs: [] });
  let state;
  try { state = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch (e) { state = fresh(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

  // Exposed for the 3D scene so collected orbs survive a reload
  window.resumeGame = { orbs: () => state.orbs.slice() };

  const levelOf = xp => {
    let i = 0;
    while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1][0]) i++;
    const floor = LEVELS[i][0], next = LEVELS[i + 1] ? LEVELS[i + 1][0] : null;
    return { n: i + 1, title: LEVELS[i][1], pct: next ? (xp - floor) / (next - floor) : 1 };
  };

  // ---------- HUD ----------
  const hud = document.createElement("div");
  hud.className = "hud no-print";
  hud.innerHTML = `
    <div class="hud-panel" id="hud-panel" hidden>
      <div class="hud-panel-head">
        <b>Achievements</b>
        <span class="hud-stats"><span class="orb-stat">✦ <b class="orb-count">0/12</b></span> 🏆 <b class="ach-count"></b></span>
      </div>
      <ul class="ach-list"></ul>
      <p class="hud-tip">Tip: drag the 3D scene and click the orbs.</p>
      <button class="hud-reset" type="button">Reset progress</button>
    </div>
    <button class="hud-main" type="button" aria-expanded="false" aria-controls="hud-panel">
      <span class="hud-lvl">LV<b>1</b></span>
      <span class="hud-info"><span class="hud-title">Visitor</span><span class="hud-bar"><i></i></span></span>
      <span class="hud-xp">0 XP</span>
    </button>`;
  document.body.append(hud);
  const toasts = document.createElement("div");
  toasts.className = "toasts no-print";
  toasts.setAttribute("aria-live", "polite");
  document.body.append(toasts);

  const $ = s => hud.querySelector(s);
  const main = $(".hud-main"), panel = $(".hud-panel");
  let orbTotal = 12, lastLevel = levelOf(state.xp).n;

  const render = () => {
    const lv = levelOf(state.xp);
    $(".hud-lvl b").textContent = lv.n;
    $(".hud-title").textContent = lv.title;
    $(".hud-xp").textContent = `${state.xp} XP`;
    $(".hud-bar i").style.transform = `scaleX(${lv.pct})`;
    $(".orb-count").textContent = `${state.orbs.length}/${orbTotal}`;
    $(".ach-count").textContent = `${state.ach.length}/${ACHIEVEMENTS.length}`;
    $(".ach-list").innerHTML = ACHIEVEMENTS.map(a => {
      const got = state.ach.includes(a.id);
      const hidden = a.secret && !got;
      return `<li class="${got ? "got" : ""}">
        <span class="ach-icon">${hidden ? "🔒" : a.icon}</span>
        <span><b>${hidden ? "Secret" : a.name}</b><small>${hidden ? "Some things are best discovered" : a.desc}</small></span>
        <em>+${a.xp}</em></li>`;
    }).join("");
  };

  main.addEventListener("click", () => {
    const open = panel.hidden;
    panel.hidden = !open;
    main.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", e => {
    if (!panel.hidden && !hud.contains(e.target)) { panel.hidden = true; main.setAttribute("aria-expanded", "false"); }
  });
  $(".hud-reset").addEventListener("click", () => {
    state = fresh(); save(); lastLevel = 1; render();
    document.dispatchEvent(new CustomEvent("game:reset"));
    toast({ icon: "↺", title: "Progress reset", body: "Fresh start. Go explore!" });
  });

  // ---------- Toasts ----------
  function toast({ icon, title, body, xp, kind = "" }) {
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.innerHTML = `<span class="toast-icon">${icon}</span><span><small>${title}</small><b>${body}</b></span>${xp ? `<em>+${xp} XP</em>` : ""}`;
    toasts.append(el);
    requestAnimationFrame(() => el.classList.add("in"));
    setTimeout(() => { el.classList.remove("in"); setTimeout(() => el.remove(), 500); }, 3600);
  }

  const bump = () => {
    main.classList.remove("bump");
    void main.offsetWidth;
    main.classList.add("bump");
  };

  function addXP(n) {
    state.xp += n;
    save();
    render();
    bump();
    const lv = levelOf(state.xp);
    if (lv.n > lastLevel) {
      lastLevel = lv.n;
      setTimeout(() => {
        toast({ icon: "⭐", title: `Level ${lv.n} reached`, body: lv.title, kind: "level" });
        confetti();
      }, 400);
    }
  }

  function unlock(id) {
    if (state.ach.includes(id)) return;
    const a = ACHIEVEMENTS.find(x => x.id === id);
    state.ach.push(id);
    toast({ icon: a.icon, title: "Achievement unlocked", body: a.name, xp: a.xp });
    addXP(a.xp);
    if (state.ach.length === ACHIEVEMENTS.length) {
      setTimeout(() => { toast({ icon: "🏆", title: "100% complete", body: "You've seen it all. Let's talk!", kind: "level" }); confetti(); }, 1200);
    }
  }

  // ---------- Triggers ----------
  const onScroll = () => { if (scrollY > 80) { unlock("scroll"); removeEventListener("scroll", onScroll); } };
  addEventListener("scroll", onScroll, { passive: true });

  const seen = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting || state.sections.includes(e.target.id)) return;
      state.sections.push(e.target.id);
      addXP(XP_SECTION);
      if (SECTIONS.every(s => state.sections.includes(s.id))) unlock("explorer");
    });
  }, { threshold: 0.25 });
  SECTIONS.forEach(s => seen.observe(s));

  document.addEventListener("game:scene-ready", e => {
    orbTotal = e.detail.total;
    hud.classList.add("has-orbs");
    render();
  });
  document.addEventListener("game:orb", e => {
    const { name, count, total } = e.detail;
    if (!state.orbs.includes(name)) state.orbs.push(name);
    orbTotal = total;
    addXP(XP_ORB);
    if (count < total) toast({ icon: "✦", title: `Skill collected · ${count}/${total}`, body: name });
    unlock("orb");
    if (count >= total) unlock("orbs");
    document.querySelector(".hero-hint")?.classList.add("done");
  });

  document.querySelector(".theme-toggle")?.addEventListener("click", () => unlock("theme"));
  document.querySelectorAll(".edu a").forEach(a => a.addEventListener("click", () => unlock("research")));
  document.querySelectorAll('a[href^="mailto:"]').forEach(a => a.addEventListener("click", () => unlock("contact")));
  document.querySelector("a[download]").addEventListener("click", () => unlock("pdf"));

  const code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let pos = 0;
  addEventListener("keydown", e => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    pos = k === code[pos] ? pos + 1 : (k === code[0] ? 1 : 0);
    if (pos === code.length) { pos = 0; unlock("konami"); confetti(); }
  });

  // ---------- Confetti ----------
  function confetti() {
    if (reduce) return;
    const c = document.createElement("canvas");
    c.className = "confetti";
    document.body.append(c);
    const ctx = c.getContext("2d");
    const dpr = Math.min(devicePixelRatio, 2);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr;
    ctx.scale(dpr, dpr);
    const css = getComputedStyle(document.documentElement);
    const palette = ["--accent", "--accent-2", "--accent-3"].map(v => css.getPropertyValue(v).trim()).concat("#ffd166");
    const parts = Array.from({ length: 160 }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 200, y: innerHeight * 0.35,
      vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 14 - 4,
      w: 6 + Math.random() * 6, h: 3 + Math.random() * 4,
      r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
      color: palette[(Math.random() * palette.length) | 0],
    }));
    const start = performance.now();
    const frame = now => {
      const t = now - start;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.globalAlpha = Math.max(0, 1 - t / 2600);
      parts.forEach(p => {
        p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (t < 2600) requestAnimationFrame(frame); else c.remove();
    };
    requestAnimationFrame(frame);
  }

  render();
  if (state.xp === 0) {
    setTimeout(() => toast({ icon: "🎮", title: "This resume is a game", body: "Collect skill orbs & unlock achievements" }), 2200);
  }
})();
