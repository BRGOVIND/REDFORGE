import { paintSpark } from './paintOrb';

// Walk the exposed edges of the rendered glyphs, including enclosed counters.
function glyphContours(pixels: Uint8ClampedArray, width: number, height: number) {
  const stride = width + 1;
  const edges = new Map<number, number[]>();
  const filled = (x: number, y: number) =>
    x >= 0 && x < width && y >= 0 && y < height && pixels[(y * width + x) * 4 + 3] >= 128;
  function edge(from: number, to: number) {
    const outgoing = edges.get(from);
    if (outgoing) outgoing.push(to);
    else edges.set(from, [to]);
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!filled(x,y)) continue;
      const top = y * stride + x;
      const bottom = top + stride;
      if (!filled(x,y-1)) edge(top,top+1);
      if (!filled(x+1,y)) edge(top+1,bottom+1);
      if (!filled(x,y+1)) edge(bottom+1,bottom);
      if (!filled(x-1,y)) edge(bottom,top);
    }
  }
  const contours = [];
  while (edges.size) {
    const start = edges.keys().next().value!;
    let vertex = start;
    let left = start % stride;
    const points = [start];
    do {
      const outgoing = edges.get(vertex)!;
      const next = outgoing.pop()!;
      if (!outgoing.length) edges.delete(vertex);
      points.push(next);
      left = Math.min(left, next % stride);
      vertex = next;
    } while (vertex !== start);
    if (points.length > 9) contours.push({points,left});
  }
  const path = new Path2D();
  const trace: {x:number; y:number; start:boolean; end:boolean}[] = [];
  for (const {points} of contours.sort((a,b) => a.left-b.left)) {
    points.forEach((vertex,i) => {
      const x = vertex % stride;
      const y = Math.floor(vertex / stride);
      const start = i===0, end = i===points.length-1;
      trace.push({x,y,start,end});
      if (start) path.moveTo(x,y);
      else if (end) path.closePath();
      else if (vertex-points[i-1]!==points[i+1]-vertex) path.lineTo(x,y);
    });
  }
  return {path,trace};
}

/** Sample the heading and draw its particles at any point in the scroll transition. */
export function titleParticles(heading: HTMLElement, diameter: number) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  if (!ctx) return;
  const font = getComputedStyle(heading);
  const lineHeight = parseFloat(font.lineHeight);
  const lines = heading.innerText.trim().toUpperCase().split('\n');
  const face = font.fontWeight + ' ' + font.fontSize + ' ' + font.fontFamily;
  ctx.font = face;
  ctx.letterSpacing = font.letterSpacing;
  const width = Math.ceil(Math.max(...lines.map(line => ctx.measureText(line).width)) + 84);
  const height = Math.ceil(heading.offsetHeight + diameter + 60);
  canvas.width = width;
  canvas.height = height;
  const cx = width / 2, cy = height / 2;
  canvas.style.cssText = 'position:absolute;pointer-events:none;top:50%;left:50%;translate:-50% -50%;';
  ctx.font = face;
  ctx.textAlign = 'center';
  ctx.letterSpacing = font.letterSpacing;
  ctx.wordSpacing = font.wordSpacing;
  const cap = ctx.measureText('H').actualBoundingBoxAscent;
  lines.forEach((line,i) => ctx.fillText(line,cx,cy + (i-(lines.length-1)/2)*lineHeight + cap/2));
  const pixels = ctx.getImageData(0,0,width,height).data;
  const {path,trace} = glyphContours(pixels,width,height);
  const step = Math.max(2, Math.round(lineHeight / 16));
  const dots: { x:number; y:number; angle:number; radius:number; arc:number; delay:number }[] = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (pixels[4*(y*width+x)+3] < 100) continue;
      const angle = Math.random()*Math.PI*2;
      const radius = diameter*(.18+.14*Math.random());
      dots.push({x,y,angle,radius,delay:Math.random()*.18,arc:(Math.random()-.5)*diameter*.8});
    }
  }
  heading.parentElement!.append(canvas);
  return {
    draw(t: number, sweep: number) {
      ctx.clearRect(0,0,width,height);
      if (t<.2) {
        ctx.globalAlpha = (1-t*5)*.88;
        ctx.strokeStyle = '#111014';
        ctx.lineWidth = diameter>90 ? 1.8 : 1.1;
        ctx.stroke(path);
      }
      ctx.globalAlpha = Math.min(1,t*9,(1-t)*4);
      ctx.fillStyle = '#ff352e';
      const dot = Math.max(1.15,step*(.92-.64*t));
      for (const d of dots) {
        if (!t) break;
        const time = Math.min(1,Math.max(0,(t-d.delay)/.79));
        const f = time*time*(3-2*time);
        const bend = 4*f*(1-f);
        const angle = d.angle+f*2.4;
        const x = (d.x-cx)*(1-f)+Math.cos(angle)*d.radius*f + Math.sin(d.angle)*bend*20;
        const y = (d.y-cy)*(1-f)+(Math.sin(angle)*d.radius+diameter*.24)*f + d.arc*bend;
        ctx.fillRect(cx+x,cy+y,dot,dot);
      }
      if (!trace.length) return;
      const index = sweep*(trace.length-1);
      const point = trace[Math.floor(index)];
      const next = trace[Math.ceil(index)];
      const fraction = index % 1;
      if (next.start && point.end && fraction>0) return;
      const gather = Math.min(1,t/.85);
      const x = point.x+(next.x-point.x)*fraction;
      const y = point.y+(next.y-point.y)*fraction;
      ctx.globalAlpha = Math.min(1,(1-t)*5);
      paintSpark(ctx,x+(cx-x)*gather,y+(cy+diameter*.24-y)*gather,diameter>90 ? 5 : 3.4);
    },
    remove() { canvas.remove(); },
  };
}
