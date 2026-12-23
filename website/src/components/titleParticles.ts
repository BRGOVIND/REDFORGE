/** Sample the actual heading font once, then pull the two lines into a particle shell. */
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
    draw(t: number) {
      ctx.clearRect(0,0,width,height);
      ctx.globalAlpha = Math.min(1,t*9,(1-t)*4);
      ctx.fillStyle = '#ff352e';
      const dot = Math.max(1.15,step*(.92-.64*t));
      for (const d of dots) {
        const time = Math.min(1,Math.max(0,(t-d.delay)/.79));
        const f = time*time*(3-2*time);
        const bend = 4*f*(1-f);
        const angle = d.angle+f*2.4;
        const x = (d.x-cx)*(1-f)+Math.cos(angle)*d.radius*f + Math.sin(d.angle)*bend*20;
        const y = (d.y-cy)*(1-f)+Math.sin(angle)*d.radius*f + d.arc*bend;
        ctx.fillRect(cx+x,cy+y,dot,dot);
      }
    },
    remove() { canvas.remove(); },
  };
}
