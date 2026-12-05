// Hero 3D scene: a glowing core with skill orbs on orbits.
// Drag to spin, click an orb to collect it (feeds the game in game.js).
import * as THREE from "three";

const host = document.querySelector(".hero-3d");
if (host) {
  try { init(); } catch (err) { console.warn("3D scene disabled:", err); host.classList.add("off"); }
}

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function init() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 10);

  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 2);
  key.position.set(4, 5, 6);
  scene.add(key);
  const rim = new THREE.PointLight(0xffffff, 40, 30);
  rim.position.set(-5, -3, 4);
  scene.add(rim);

  const world = new THREE.Group();
  scene.add(world);

  // Core
  const coreMat = new THREE.MeshStandardMaterial({ flatShading: true, metalness: 0.35, roughness: 0.3 });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), coreMat);
  const wireMat = new THREE.MeshBasicMaterial({ wireframe: true, transparent: true, opacity: 0.35 });
  const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.85, 1), wireMat);
  world.add(core, wire);

  // Orbits
  const ringMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.2 });
  const ringDefs = [
    { r: 2.7, tilt: [1.25, 0, 0.25], speed: 0.22 },
    { r: 3.5, tilt: [1.05, 0.55, -0.4], speed: -0.16 },
    { r: 4.3, tilt: [1.45, -0.5, 0.2], speed: 0.11 },
  ];
  const spinners = ringDefs.map(def => {
    const tilt = new THREE.Group();
    tilt.rotation.set(...def.tilt);
    const spin = new THREE.Group();
    spin.userData.speed = def.speed;
    spin.add(new THREE.Mesh(new THREE.TorusGeometry(def.r, 0.008, 8, 200), ringMat));
    tilt.add(spin);
    world.add(tilt);
    return spin;
  });

  // Skill orbs
  const skills = ["Laravel", "Node.js", "MongoDB", "PostgreSQL", "MariaDB", "AWS", "Azure", "Payments", "AI", "Vue", "Docker", "Linux"];
  const saved = new Set((window.resumeGame && window.resumeGame.orbs()) || []);
  const orbGeo = new THREE.SphereGeometry(0.17, 32, 16);
  const haloGeo = new THREE.SphereGeometry(0.3, 24, 12);
  const orbs = skills.map((name, i) => {
    const ring = i % 3, slot = Math.floor(i / 3);
    const r = ringDefs[ring].r;
    const a = slot * (Math.PI / 2) + ring * 0.6;
    const g = new THREE.Group();
    g.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.1, emissiveIntensity: 0.9 });
    const mesh = new THREE.Mesh(orbGeo, mat);
    const halo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.12, depthWrite: false }));
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
    label.scale.set(1.4, 0.35, 1);
    label.position.y = 0.48;
    g.add(mesh, halo, label);
    // Undo the ring tilt for the label so it stays readable (sprites face the camera anyway)
    spinners[ring].add(g);
    const orb = { name, group: g, mesh, halo, label, collected: saved.has(name), hover: 0, pop: 0, phase: Math.random() * 6 };
    mesh.userData.orb = orb;
    return orb;
  });

  // Stars
  const starCount = 700;
  const pos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(6 + Math.random() * 10);
    pos.set([v.x, v.y, v.z], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const starMat = new THREE.PointsMaterial({ size: 0.035, transparent: true, opacity: 0.7, depthWrite: false });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Theme colours come from the CSS variables
  const labelTexture = (text, color) => {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 128;
    const ctx = c.getContext("2d");
    ctx.font = "600 52px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(text, 256, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  let colors = {};
  const paintOrb = orb => {
    const c = orb.collected ? colors.accent : colors.accent3;
    orb.mesh.material.color.copy(c);
    orb.mesh.material.emissive.copy(c).multiplyScalar(orb.collected ? 0.6 : 0.35);
    orb.halo.material.color.copy(c);
    orb.halo.material.opacity = orb.collected ? 0.22 : 0.1;
    if (orb.label.material.map) orb.label.material.map.dispose();
    orb.label.material.map = labelTexture(orb.collected ? `✓ ${orb.name}` : orb.name, orb.collected ? colors.accentHex : colors.textHex);
    orb.label.material.needsUpdate = true;
  };
  const applyTheme = () => {
    colors = {
      accent: new THREE.Color(cssVar("--accent")),
      accent2: new THREE.Color(cssVar("--accent-2")),
      accent3: new THREE.Color(cssVar("--accent-3")),
      text: new THREE.Color(cssVar("--text")),
      accentHex: cssVar("--accent"),
      textHex: cssVar("--muted"),
    };
    const light = document.documentElement.dataset.theme === "light";
    coreMat.color.copy(colors.accent2);
    coreMat.emissive.copy(colors.accent).multiplyScalar(light ? 0.05 : 0.18);
    wireMat.color.copy(colors.accent);
    ringMat.color.copy(colors.text);
    ringMat.opacity = light ? 0.16 : 0.2;
    starMat.color.copy(colors.text);
    starMat.opacity = light ? 0.35 : 0.7;
    orbs.forEach(paintOrb);
  };
  applyTheme();
  new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // Size
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    const wide = w / h >= 1.1;
    camera.position.z = wide ? 12.5 : 13.5;
    world.position.x = wide ? 0.8 : 0;
    const k = wide ? 1 : 1.45; // larger labels on narrow screens
    orbs.forEach(o => { o.label.scale.set(1.4 * k, 0.35 * k, 1); o.label.position.y = 0.48 * k; });
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(host);
  resize();

  // Interaction: drag to spin, click to collect
  const canvas = renderer.domElement;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2(9, 9);
  let hovered = null, dragging = false, moved = 0, lastX = 0, lastY = 0;
  const spin = { x: 0, y: 0, vx: 0, vy: 0 };
  const look = { x: 0, y: 0 };

  const setPointer = e => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };
  canvas.addEventListener("pointerdown", e => {
    dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => {
    setPointer(e);
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    spin.vy = dx * 0.006; spin.vx = dy * 0.004;
    lastX = e.clientX; lastY = e.clientY;
  });
  canvas.addEventListener("pointerup", e => {
    dragging = false;
    if (moved > 6) return;
    setPointer(e);
    const orb = pick();
    if (orb && !orb.collected) collect(orb);
  });
  canvas.addEventListener("pointerleave", () => { ndc.set(9, 9); });
  addEventListener("pointermove", e => {
    look.x = (e.clientX / innerWidth - 0.5) * 0.5;
    look.y = (e.clientY / innerHeight - 0.5) * 0.3;
  }, { passive: true });

  const pick = () => {
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(orbs.flatMap(o => [o.mesh]), false)[0];
    return hit ? hit.object.userData.orb : null;
  };

  const collect = orb => {
    orb.collected = true;
    orb.pop = 1;
    paintOrb(orb);
    const count = orbs.filter(o => o.collected).length;
    document.dispatchEvent(new CustomEvent("game:orb", { detail: { name: orb.name, count, total: orbs.length } }));
  };

  document.addEventListener("game:reset", () => {
    orbs.forEach(o => { o.collected = false; paintOrb(o); });
  });

  document.dispatchEvent(new CustomEvent("game:scene-ready", {
    detail: { total: orbs.length, count: orbs.filter(o => o.collected).length },
  }));

  // Render loop: pause when off-screen or tab hidden
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(host);
  const clock = new THREE.Clock();
  const tick = () => {
    requestAnimationFrame(tick);
    if (!visible || document.hidden) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const motion = reduce ? 0 : 1;

    core.rotation.x += dt * 0.25 * motion;
    core.rotation.y += dt * 0.35 * motion;
    wire.rotation.y -= dt * 0.15 * motion;
    wire.rotation.z += dt * 0.08 * motion;
    core.scale.setScalar(1 + Math.sin(t * 1.6) * 0.03 * motion);
    spinners.forEach(s => { s.rotation.z += s.userData.speed * dt * motion; });
    stars.rotation.y += dt * 0.01 * motion;

    spin.x += spin.vx; spin.y += spin.vy;
    spin.vx *= 0.92; spin.vy *= 0.92;
    spin.y += dt * 0.05 * motion;
    world.rotation.x += (spin.x + look.y - world.rotation.x) * 0.06;
    world.rotation.y += (spin.y + look.x - world.rotation.y) * 0.06;

    const h = dragging ? null : pick();
    if (h !== hovered) {
      hovered = h;
      canvas.style.cursor = h && !h.collected ? "pointer" : dragging ? "grabbing" : "grab";
    }
    orbs.forEach(o => {
      o.hover += ((o === hovered ? 1 : 0) - o.hover) * 0.15;
      o.pop *= 0.9;
      const s = 1 + o.hover * 0.5 + o.pop * 1.2 + Math.sin(t * 2 + o.phase) * 0.05 * motion;
      o.mesh.scale.setScalar(s);
      o.halo.scale.setScalar(s * (1 + o.pop * 2));
    });

    renderer.render(scene, camera);
  };
  tick();
}
