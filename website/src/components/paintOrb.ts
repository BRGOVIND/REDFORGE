const turn = Math.PI * 2;

export function paintSpark(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  const glow = ctx.createRadialGradient(x,y,0,x,y,radius*3.4);
  glow.addColorStop(0,'#fff9');
  glow.addColorStop(1,'#fff0');
  ctx.fillStyle=glow;
  ctx.fillRect(x-radius*3.4,y-radius*3.4,radius*6.8,radius*6.8);
  ctx.beginPath();
  ctx.arc(x,y,radius,0,turn);
  ctx.fillStyle='#fff';
  ctx.fill();
  ctx.strokeStyle='#131217';
  ctx.lineWidth=1.4;
  ctx.stroke();
  ctx.restore();
}

// Project an open particle shell. There is no opaque sphere underneath.
export function paintOrb(ctx: CanvasRenderingContext2D, t: number) {
  const phase = t % 1.34;
  const pulse = (at: number) => Math.exp(-(((phase-at)/.084)**2));
  const beat = pulse(.2) + .58*pulse(.41);
  ctx.clearRect(-60,-60,120,120);
  ctx.save();
  ctx.scale(1 + beat*.095,1 + beat*.095);
  ctx.globalCompositeOperation = 'lighter';
  // A transparent, tilted shell. Front and back particles share the same orbit.
  for(let band=0;band<12;band++) {
    const tilt=.24+.68*Math.sin(band*1.7+t*.36);
    const spin=band*2.4+t*.23;
    const cs=Math.cos(spin),sn=Math.sin(spin);
    const radius=band<3 ? 9+band*3+beat*3 : 28+band*.72+Math.sin(t*1.8+band);
    const phase=t*(band%2?-.49:.45)+band;
    ctx.fillStyle=band<3?'#d92d25':'#bd1714';
    for(let i=0;i<58;i++) {
      const a=turn*i/58+phase;
      const r=radius+Math.cos(a*5+t+band)*1.6;
      const x=Math.cos(a)*r, y=Math.sin(a)*r*tilt;
      const depth=.5+.5*Math.sin(a);
      const size=.5+depth*.98+beat*.38;
      ctx.globalAlpha=.22+depth*.52;
      ctx.fillRect(x*cs-y*sn,x*sn+y*cs,size,size);
    }
    ctx.globalAlpha=.46;
    ctx.beginPath();
    ctx.ellipse(0,0,radius,radius*Math.abs(tilt),spin,phase,phase+1.9);
    ctx.strokeStyle='#c82a24';
    ctx.lineWidth=.62;
    ctx.stroke();
  }
  ctx.fillStyle='#c8211c';
  for (let i=0;i<140;i++) {
    const u = (i*.618 + t*.22)%1, angle = i*1.85+t*.34;
    const radius = 27+u*25;
    ctx.globalAlpha=.84*(1-u);
    ctx.fillRect(radius*Math.cos(angle),radius*Math.sin(angle),1.6,1.6);
  }
  ctx.globalAlpha=1;
  for(let i=0;i<9;i++){
    const a=i*2.23+t*(i%2 ? .45 : -.62);
    ctx.beginPath();
    ctx.arc(0,0,18+i*3.1,a,a+turn*(.055+i*.014));
    ctx.strokeStyle=i%3 ? '#c4211d70' : '#d52f279e';
    ctx.lineWidth=i%2 ? .5 : .92;
    ctx.stroke();
  }
  ctx.restore();
  const angle=t*1.55;
  paintSpark(ctx,Math.cos(angle)*23,Math.sin(angle)*13,3.4);
}
