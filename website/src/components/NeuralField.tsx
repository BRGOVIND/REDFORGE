import { useEffect, useRef } from 'react';

// A repeatable, unbounded mesh. Only the rows near the viewport are drawn.
function noise(seed: number) {
  const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function NeuralField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    const touch = matchMedia('(hover: none) and (pointer: coarse)');
    let width = 0, height = 0, frame = 0, timer = 0;
    let px = -1000, py = -1000, pulse = 0;
    let active = false, strength = 0;
    let travel = 0, signalStart = -Infinity;
    const weights = new Map<number, number>();

    function queue() {
      clearTimeout(timer);
      if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
    }
    const draw = (now: number) => {
      frame = 0;
      if (document.hidden || document.querySelector('dialog[open]')) return;
      const mobile = width < 700;
      const light = document.documentElement.dataset.theme === 'light';
      const spacing = Math.max(mobile ? 94 : 138, Math.sqrt(width * height / 110));
      const cols = Math.ceil(width / spacing) + 4;
      const rows = Math.ceil(height / spacing) + 4;
      const offset = scrollY * (motion.matches ? .43 : 1);
      const first = Math.floor(offset / spacing) - 2;
      const drift = motion.matches && !touch.matches;
      const time = drift ? now * .00023 : 0;
      const burst = Math.max(0, (pulse - now) / 800);
      strength += (Number(active) - strength) * .18;
      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = .75;
      // A forward pass and a returning correction follow pointer movement.
      if (motion.matches && travel > 0 && now - signalStart > 750) signalStart = now;
      const pass = (now - signalStart) / 750;
      const learningRate = 1 - Math.exp(-travel / spacing);
      travel = 0;
      // Forget offscreen rows so a long scroll never grows the simulation.
      for (const seed of weights.keys()) {
        if (seed < first*137-2 || seed >= (first+rows)*137-2) weights.delete(seed);
      }
      const points = Array.from({length: cols * rows}, (_, i) => {
        const row = first + Math.floor(i / cols);
        const col = i % cols - 2;
        const seed = row * 137 + col;
        const angle = time + seed * 3.73;
        const x = spacing * (col + noise(seed) * .92 + .14 * Math.sin(angle));
        const y = spacing * (row + noise(seed + 53) * .92 + .14 * Math.cos(angle * .83)) - offset;
        const dx = px - x, dy = py - y;
        const near = Math.max(0, 1 - Math.hypot(dx, dy) / (spacing * 1.25));
        const hot = near * Math.max(strength, burst);
        const pull = motion.matches ? hot * (.25 - burst * .85) : 0;
        return {x:x + dx * pull, y:y + dy * pull, hot, seed};
      });
      // Each edge belongs to one node, including diagonals across row boundaries.
      const neighbours = [1, cols - 1, cols, cols + 1];
      const opacityStep = .02;
      const edges: (Path2D | undefined)[] = [];
      const signals = new Path2D();
      ctx.strokeStyle = light ? '#333743' : '#dce3f2';
      const progress = 1 - Math.abs(2 * pass - 1);
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        for (const step of neighbours) {
          const b = points[i + step];
          if (!b) continue;
          const length = Math.hypot(a.x - b.x, a.y - b.y) / spacing;
          if (length > 1.72) continue;
          const glow = Math.max(a.hot, b.hot);
          const opacity = Math.min(.085, (1.72 - length) * .095) + glow * .17;
          const tier = Math.round(opacity / opacityStep);
          if (tier > 0) {
            const path = edges[tier] ??= new Path2D();
            path.moveTo(a.x, a.y);
            path.lineTo(b.x, b.y);
          }
          if (pass < 1 && glow > .2 && step !== cols) {
            const x = a.x + (b.x - a.x) * progress;
            const y = a.y + (b.y - a.y) * progress;
            signals.moveTo(x + 1.55, y);
            signals.arc(x, y, 1.55, 0, 2 * Math.PI);
          }
        }
      }
      edges.forEach((path, tier) => {
        if (!path) return;
        ctx.globalAlpha = tier * opacityStep;
        ctx.stroke(path);
      });
      if (pass < 1) {
        ctx.globalAlpha = Math.sin(pass * Math.PI) * .65;
        ctx.fillStyle = pass < .5 ? '#fff' : '#ff645d';
        ctx.fill(signals);
      }
      for (const a of points) {
        ctx.globalAlpha = .18 + noise(a.seed + 19) * .13 + a.hot * .39;
        ctx.fillStyle = a.hot > .25 ? '#ff716a' : light ? '#424551' : '#f2f5ff';
        ctx.beginPath();
        ctx.arc(a.x, a.y, .85 + noise(a.seed + 1) * .68 + a.hot, 0, 2 * Math.PI);
        ctx.fill();
      }
      // Illustrative weights converge on a projection of the pointer position.
      // Distance travelled, rather than frame rate, controls the update.
      const labels: {x:number; y:number}[] = [];
      ctx.font = (mobile ? 10 : 11) + 'px monospace';
      ctx.fillStyle = light ? '#363844' : '#f7f9ff';
      for (const node of points) {
        if (node.hot < .07) continue;
        const {x, y, seed, hot} = node;
        const angle = noise(seed + 91) * Math.PI * 2;
        const target = Math.tanh(Math.cos(angle)*(2*px/width-1) + Math.sin(angle)*(2*py/height-1));
        const previous = weights.get(seed) ?? noise(seed + 37)*2-1;
        const weight = previous + learningRate * hot * (target - previous);
        weights.set(seed, weight);
        const left = x > width-54 ? x-47 : x+6;
        const baseline = y < 19 ? y+15 : y-6;
        if (x < 0 || x > width || y < 0 || y > height ||
            labels.some(p => Math.abs(p.x-left)<48 && Math.abs(p.y-baseline)<15)) continue;
        labels.push({x:left, y:baseline});
        ctx.globalAlpha = Math.min(.78, (hot-.07)*1.25);
        ctx.fillText((weight>=0 ? '+' : '') + weight.toFixed(3), left, baseline);
      }
      if (burst || pass < 1 || Math.abs(strength - Number(active)) > .01) queue();
      else if (drift) timer = window.setTimeout(queue, mobile ? 95 : 65);
    };

    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(devicePixelRatio, width < 700 ? 1.25 : 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
      queue();
    }
    function move(e: PointerEvent) {
      if (active) travel += Math.hypot(e.clientX-px, e.clientY-py);
      if (e.type === 'pointerdown') travel += 50;
      px = e.clientX;
      py = e.clientY;
      active = true;
      if (e.type === 'pointerdown' && motion.matches) pulse = performance.now() + 800;
      queue();
    }
    function leave() { active = false; queue(); }
    const abort = new AbortController();
    const options = {signal:abort.signal, passive:true};
    window.addEventListener('scroll', queue, options);
    window.addEventListener('pointermove', move, options);
    window.addEventListener('pointerdown', move, options);
    window.addEventListener('pointerup', e => { if (e.pointerType === 'touch') leave(); }, options);
    window.addEventListener('pointercancel', leave, options);
    document.documentElement.addEventListener('pointerleave', leave, options);
    document.addEventListener('visibilitychange', queue, options);
    document.addEventListener('close', leave, {...options, capture:true});
    motion.addEventListener('change', queue, options);
    touch.addEventListener('change', queue, options);
    const theme = new MutationObserver(queue);
    theme.observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      theme.disconnect();
      abort.abort();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}
