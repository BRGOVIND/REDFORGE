import { useEffect, useRef } from 'react';

// Match the five silhouettes in the hero. Keep the pattern stable on resize.
function drawCity(canvas: HTMLCanvasElement) {
  const light = document.documentElement.dataset.theme === 'light';
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!width || !height) return;
  const dpr = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  // Bake the distant lights and lettering once. Only the five towers move.
  const backdrop = document.createElement('canvas');
  backdrop.width = canvas.width;
  backdrop.height = canvas.height;
  const ctx = backdrop.getContext('2d')!;
  const front = canvas.getContext('2d')!;
  front.scale(dpr, dpr);
  ctx.scale(dpr, dpr);
  const size = Math.max(7, Math.min(12, width / 140));
  ctx.font = size + 'px Consolas, monospace';
  ctx.textBaseline = 'top';
  const dx = ctx.measureText('M').width;
  const dy = size * .95;
  const cols = Math.ceil(width / dx);
  const rows = Math.floor(height / dy);
  let seed = 2049;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  type Glyph = {x:number; y:number; char:string; strength:number; start:number; vx:number; vy:number};
  const towersInk: Glyph[] = [];
  let recording = false;
  function type(x: number, y: number, chars: string, strength: number) {
    if (recording) {
      for (let i=0; i<chars.length; i++) {
        if (chars[i] !== ' ') towersInk.push({
          x:(x+i)*dx, y:y*dy, char:chars[i], strength, start:-Infinity, vx:0, vy:0,
        });
      }
      return;
    }
    ctx.fillStyle = strength > .85 ? '#ffb393' : '#ff5b53';
    ctx.globalAlpha = strength;
    ctx.fillText(chars, x * dx, y * dy);
  }

  for (let i = 0; i < cols * .65; i++) {
    type(Math.floor(rand()*cols), Math.floor(rand()*rows), rand() > .93 ? '+' : '.', rand()*.5);
  }
  function block(x: number, roof: number, w: number, light: number, scaffold = false) {
    ctx.clearRect(x*dx, roof*dy, w*dx, height);
    type(x, roof, '+' + '-'.repeat(w-2) + '+', light * .78);
    const gap = w > 10 ? 4 : 3;
    for (let y = roof+1; y < rows; y++) {
      const slab = (y-roof)%4 === 0;
      const floor = light * (.24 + rand()*.43);
      for (let i = 0; i < w; i++) {
        const frame = i === 0 || i === w-1 || i%gap === 0;
        if (frame || slab) {
          type(x+i, y, slab ? (frame ? '+' : '=') : '|', light*(.24+rand()*.39));
        } else if (scaffold && y < roof+6) {
          type(x+i, y, i%2 ? '/' : '\\', floor);
        } else if (rand() < .10) {
          type(x+i, y, rand() < .58 ? '#' : '@', light*(.66+rand()*.34));
        } else {
          type(x+i, y, ':.:-% '[Math.floor(rand()*6)], floor);
        }
      }
    }
  }
  // Haze, distant towers, roof machinery, then the closest rooftops.
  for (const [level, brightness] of [[.46,.23],[.55,.44]]) {
    for (let x = -3; x < cols;) {
      const w = Math.floor(4+rand()*9);
      const y = Math.floor(rows*(level+rand()*.33));
      if (rand() < .5) type(x+1, y-1, '|_', brightness);
      block(x, y, w, brightness);
      x += w + Math.floor(rand()*3);
    }
  }
  const names = ['DEEPSEEK','FALCON','GRANITE','YI','NEMOTRON'];
  const towers = [[.112,.26,.107],[.32,.38,.082],[.51,.47,.108],[.699,.42,.071],[.89,.23,.108]];
  recording = true;
  towers.forEach(([center,top,span], index) => {
    const first = towersInk.length;
    const w = Math.max(6, Math.floor(cols*span));
    const x = Math.floor(cols*center-w/2);
    const y = Math.max(5, Math.floor(rows*top));
    if (index === 1) {
      type(x, y-4, '/\\'.repeat(w-1), .56);
      type(x, y-5, '_'.repeat(w*2-2), .55);
      for (let j = 1; j <= 3; j++) type(x+2, y-j, '|X|', .57);
      type(x+w*2-3, y-3, '|', .45);
      type(x+w*2-3, y-2, 'J', .64);
    } else {
      for(let j=0;j<w-3;j+=4) type(x+j, y-1, rand() < .5 ? '[=]' : '_||', .47);
      const mast = x+Math.floor(w*.67);
      type(mast, y-4, '*', .94);
      type(mast, y-3, '|', .68);
      type(mast-1, y-2, '/|\\', .55);
    }
    block(x, y, w, .96, index===1);
    // Leave a clear storey for each sign, including on narrow screens.
    const signY = (y + (index===1 ? 3 : 1.85))*dy;
    const signX = (x+w/2)*dx;
    ctx.save();
    ctx.font = 'bold ' + Math.max(10, size*1.28) + 'px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const signWidth = Math.min(width*.17, ctx.measureText(names[index]).width+dx*2);
    for (let i=towersInk.length-1; i>=first; i--) {
      const g = towersInk[i];
      if (Math.abs(g.x+dx/2-signX)<signWidth/2 && Math.abs(g.y+dy/2-signY)<dy) {
        towersInk.splice(i,1);
      }
    }
    ctx.clearRect(signX-signWidth/2,signY-dy*.84,signWidth,dy*1.68);
    ctx.globalAlpha = .98;
    ctx.shadowColor = '#ff2f25';
    ctx.shadowBlur = light ? 0 : 5;
    ctx.fillStyle = light ? '#792b25' : '#ffb4a3';
    ctx.fillText(names[index],signX,signY,signWidth-3);
    ctx.restore();
  });
  recording = false;
  const roofs: number[] = [];
  for (let x = -2; x < cols; x += 8) {
    const roof = Math.floor(rows*(.78+rand()*.2));
    block(x, roof, 9, .51);
    roofs.push(roof*dy);
  }
  const glyphs = towersInk.filter(g => g.y < roofs[Math.floor((g.x/dx+2)/8)]);
  // Rasterize each distinct symbol once, including its antialiased edges.
  const sheet = document.createElement('canvas');
  const tile = Math.ceil((size+4)*dpr);
  const symbols = [...new Set(glyphs.map(g=>g.char))];
  sheet.width = symbols.length*tile;
  sheet.height = tile*2;
  const ink = sheet.getContext('2d')!;
  ink.scale(dpr,dpr);
  ink.font = ctx.font;
  ink.textBaseline = 'top';
  symbols.forEach((symbol,i)=>{
    ink.fillStyle='#ff5b53';
    ink.fillText(symbol,i*tile/dpr+2,1);
    ink.fillStyle='#ffb393';
    ink.fillText(symbol,i*tile/dpr+2,tile/dpr+1);
  });
  const cells=glyphs.map(g=>({...g, u:symbols.indexOf(g.char)*tile, v:g.strength>.85?tile:0}));
  const radius = Math.min(72, width*.11);
  const duration = 820;
  // Clip both axes to the glyphs still in motion, including their return paths.
  let left=0, right=width, top=0, bottom=height;
  function scatter(x:number, y:number, now:number) {
    for (const g of cells) {
      const ax = g.x + dx/2 - x, ay = g.y + dy/2 - y;
      if (Math.abs(ax)>=radius || Math.abs(ay)>=radius) continue;
      const distance = Math.hypot(ax,ay);
      if (distance>=radius) continue;
      // Let a slow approach deepen a small nudge without restarting the return.
      const fresh = now-g.start >= duration;
      if (!fresh && (now-g.start>190 || radius-distance<2*Math.hypot(g.vx,g.vy))) continue;
      const angle = Math.atan2(ay,ax) + (Math.random()-.5)*1.7;
      const travel = (radius-distance)*(.32+Math.random()*.51);
      if (fresh) g.start = now;
      g.vx = Math.cos(angle)*travel;
      g.vy = Math.sin(angle)*travel;
      const padding = Math.abs(g.vx) + 2*dx;
      left = Math.min(left, Math.floor(g.x-padding));
      right = Math.max(right, Math.ceil(g.x+padding));
      const vertical = Math.abs(g.vy) + 2*dy;
      top = Math.min(top, Math.floor(g.y-vertical));
      bottom = Math.max(bottom, Math.ceil(g.y+vertical));
    }
  }
  function paint(now:number) {
    if(right<=left || bottom<=top) return false;
    // Clip on physical pixel boundaries, even at fractional browser zoom.
    const x0 = Math.max(0,Math.floor(left*dpr)), x1 = Math.min(canvas.width, Math.ceil(right*dpr));
    const y0 = Math.max(0,Math.floor(top*dpr)), y1 = Math.min(canvas.height, Math.ceil(bottom*dpr));
    front.save();
    front.resetTransform();
    front.beginPath();
    front.rect(x0,y0,x1-x0,y1-y0);
    front.clip();
    front.clearRect(x0,y0,x1-x0,y1-y0);
    front.drawImage(backdrop,x0,y0,x1-x0,y1-y0,x0,y0,x1-x0,y1-y0);
    let nextLeft=width, nextRight=0, nextTop=height, nextBottom=0;
    for (const g of cells) {
      if (g.x+dx*2<left || g.x-dx>right || g.y+dy*2<top || g.y-dy>bottom) continue;
      const t = Math.max(0,(now-g.start)/duration);
      // Quick impulse, then a gentler return to the exact original cell.
      const pulse = t<1 ? 9.48*t*(1-t)**3 : 0;
      if (t<1) {
        const pad = Math.abs(g.vx)+2*dx;
        nextLeft = Math.min(nextLeft,Math.floor(g.x-pad));
        nextRight = Math.max(nextRight,Math.ceil(g.x+pad));
        const vertical = Math.abs(g.vy)+2*dy;
        nextTop=Math.min(nextTop,Math.floor(g.y-vertical));
        nextBottom=Math.max(nextBottom,Math.ceil(g.y+vertical));
      }
      front.globalAlpha = Math.min(1,g.strength+pulse*.32);
      const x=Math.round((g.x+g.vx*pulse-2)*dpr);
      const y=Math.round((g.y+g.vy*pulse-1)*dpr);
      front.drawImage(sheet,g.u,g.v,tile,tile,x,y,tile,tile);
    }
    front.restore();
    left=nextLeft;
    right=nextRight;
    top=nextTop;
    bottom=nextBottom;
    return right>left;
  }
  paint(0);
  return {scatter,paint};
}

export function AsciiCity() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const footer = canvas.closest('footer')!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let city: ReturnType<typeof drawCity>;
    let frame = 0;
    let pointer: PointerEvent | undefined;
    function tick(now:number) {
      if (pointer && city) {
        const box = canvas.getBoundingClientRect();
        city.scatter(pointer.clientX-box.left,pointer.clientY-box.top,now);
        pointer=undefined;
      }
      frame = city?.paint(now) ? requestAnimationFrame(tick) : 0;
    }
    function move(e:PointerEvent) {
      if (!city || reduced.matches) return;
      pointer=e;
      if (!frame) frame=requestAnimationFrame(tick);
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame=0;
      pointer=undefined;
      city=undefined;
      resize.disconnect();
      footer.removeEventListener('pointerdown',move);
      footer.removeEventListener('pointermove',move);
    }
    const redraw = () => { city=drawCity(canvas); };
    const resize = new ResizeObserver(redraw);
    const theme = new MutationObserver(() => { if (city) redraw(); });
    theme.observe(document.documentElement, { attributes:true, attributeFilter:['data-theme'] });
    const visible = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) { stop(); return; }
      resize.observe(canvas);
      footer.addEventListener('pointerdown',move,{passive:true});
      footer.addEventListener('pointermove',move,{passive:true});
    }, {rootMargin: '200px'});
    visible.observe(canvas);
    return () => { visible.disconnect(); theme.disconnect(); stop(); };
  }, []);
  return <canvas className="ascii-city" ref={ref} aria-hidden="true" />;
}
