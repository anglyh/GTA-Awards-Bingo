(() => {
  const canvas = document.getElementById('stage3d');
  if (!canvas || typeof THREE === 'undefined') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: true,
      powerPreference: 'low-power'
    });
  } catch {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = 16;

  // Subtle gold dust particles (lighter on mobile)
  const particleCount = window.innerWidth < 768 ? 55 : 110;
  const positions = new Float32Array(particleCount * 3);
  const speeds = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 34;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 22;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 14 - 2;
    speeds[i] = 0.002 + Math.random() * 0.005;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const particleMat = new THREE.PointsMaterial({
    color: 0xe8c766,
    size: 0.075,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  // Subtle floating TGA-inspired geometric gold wireframes in deep background
  const shards = [];
  const shardGeo = new THREE.OctahedronGeometry(1.15, 0);
  const shardConfigs = [
    { x: -9.5, y: 4.5, z: -5, scale: 1.4, rx: 0.0018, ry: 0.0024 },
    { x: 10.2, y: -3.2, z: -6, scale: 1.7, rx: -0.0015, ry: 0.002 },
    { x: 0.4, y: 6.2, z: -8, scale: 2.2, rx: 0.001, ry: -0.0016 }
  ];

  shardConfigs.forEach((cfg) => {
    const edges = new THREE.EdgesGeometry(shardGeo);
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xd4af37,
      transparent: true,
      opacity: 0.13
    });
    const wireframe = new THREE.LineSegments(edges, lineMat);
    wireframe.position.set(cfg.x, cfg.y, cfg.z);
    wireframe.scale.set(cfg.scale * 0.72, cfg.scale * 1.45, cfg.scale * 0.72);
    scene.add(wireframe);
    shards.push({ mesh: wireframe, cfg, mat: lineMat });
  });

  // Live theme color updates from app.js
  window.addEventListener('theme:changed', (e) => {
    const t = (e && e.detail) || {};
    if (t.preset === 'neon') {
      particleMat.color.set(t.accent2 || '#FF7A3D');
      particleMat.opacity = 0.65;
      shards.forEach((s, idx) => {
        s.mat.color.set(idx % 2 === 0 ? (t.accent || '#FF2A85') : '#00E5D4');
        s.mat.opacity = 0.24;
      });
    } else if (t.preset === 'gta6') {
      particleMat.color.set(t.accent2 || '#2df1dd');
      particleMat.opacity = 0.65;
      shards.forEach((s, idx) => {
        s.mat.color.set(idx % 2 === 0 ? (t.accent || '#fe74a7') : '#ffffff');
        s.mat.opacity = 0.24;
      });
    } else {
      particleMat.color.set(t.accent2 || '#e8c766');
      particleMat.opacity = 0.5;
      shards.forEach((s) => {
        s.mat.color.set(t.accent || '#d4af37');
        s.mat.opacity = 0.13;
      });
    }
  });

  let targetX = 0;
  let targetY = 0;
  window.addEventListener('pointermove', (e) => {
    targetX = ((e.clientX / window.innerWidth) - 0.5) * 1.1;
    targetY = -((e.clientY / window.innerHeight) - 0.5) * 0.7;
  }, { passive: true });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  let rafId = null;
  function animate() {
    rafId = requestAnimationFrame(animate);

    camera.position.x += (targetX - camera.position.x) * 0.03;
    camera.position.y += (targetY - camera.position.y) * 0.03;
    camera.lookAt(0, 0, -2);

    const posAttr = particleGeo.attributes.position;
    for (let i = 0; i < particleCount; i++) {
      let y = posAttr.getY(i) + speeds[i];
      if (y > 11) y = -11;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;
    particles.rotation.y += 0.00035;

    shards.forEach(({ mesh, cfg }) => {
      mesh.rotation.x += cfg.rx;
      mesh.rotation.y += cfg.ry;
    });

    renderer.render(scene, camera);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden && !rafId) {
      animate();
    }
  });

  animate();
})();
