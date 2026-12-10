(() => {
  const layer = document.getElementById('policeLights');
  if (!layer) return;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PALETTE = {
    red: ['rgba(255, 58, 92, 0.95)', 'rgba(255, 40, 110, 0.38)'],
    blue: ['rgba(64, 118, 255, 0.95)', 'rgba(70, 150, 255, 0.36)']
  };
  const MAX_LIGHTS = window.innerWidth < 768 ? 3 : 6;

  let active = false;
  let timer = null;
  let sideToggle = false;

  const rand = (min, max) => min + Math.random() * (max - min);

  function edgePosition(side) {
    if (side === 'left') return { x: rand(-8, 6), y: rand(8, 92) };
    if (side === 'right') return { x: rand(94, 108), y: rand(8, 92) };
    if (side === 'top') return { x: rand(0, 100), y: rand(-10, 4) };
    return { x: rand(0, 100), y: rand(96, 110) };
  }

  function pickColor(side) {
    if (side === 'left') return 'red';
    if (side === 'right') return 'blue';
    return Math.random() < 0.5 ? 'red' : 'blue';
  }

  function spawn() {
    if (!active || document.hidden || layer.childElementCount >= MAX_LIGHTS) return;
    sideToggle = !sideToggle;
    const roll = Math.random();
    const side = roll < 0.4 ? (sideToggle ? 'left' : 'right') : roll < 0.8 ? (sideToggle ? 'right' : 'left') : roll < 0.9 ? 'top' : 'bottom';
    const { x, y } = edgePosition(side);
    const [c1, c2] = PALETTE[pickColor(side)];
    const light = document.createElement('span');
    light.className = 'police-light';
    light.style.left = `${x}%`;
    light.style.top = `${y}%`;
    light.style.setProperty('--size', `${Math.round(rand(38, 62))}vmax`);
    light.style.setProperty('--c1', c1);
    light.style.setProperty('--c2', c2);
    light.style.setProperty('--peak', rand(0.32, 0.58).toFixed(2));
    light.style.setProperty('--dur', `${rand(3.8, 6.5).toFixed(2)}s`);
    light.addEventListener('animationend', () => light.remove(), { once: true });
    layer.appendChild(light);
  }

  function loop() {
    spawn();
    timer = setTimeout(loop, rand(900, 1800));
  }

  function setActive(next) {
    if (next === active) return;
    active = next;
    if (active && !reducedMotion) {
      loop();
    } else {
      clearTimeout(timer);
      timer = null;
      layer.replaceChildren();
    }
  }

  window.addEventListener('theme:changed', (e) => {
    const t = (e && e.detail) || {};
    setActive(t.preset === 'gta6');
  });

  setActive(document.documentElement.dataset.theme === 'gta6');
})();
