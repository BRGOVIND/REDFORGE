import { useEffect, useRef } from 'react';
import './orb.css';
import { titleParticles } from './titleParticles';

const turn = Math.PI * 2;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

// Project an open particle shell. There is no opaque sphere underneath.
function paint(ctx: CanvasRenderingContext2D, t: number) {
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
    ctx.fillStyle=band<3?'#ff392b':'#ff1810';
    for(let i=0;i<58;i++) {
      const a=turn*i/58+phase;
      const r=radius+Math.cos(a*5+t+band)*1.6;
      const x=Math.cos(a)*r, y=Math.sin(a)*r*tilt;
      const depth=.5+.5*Math.sin(a);
      const size=.5+depth*.98+beat*.38;
      ctx.globalAlpha=.25+depth*.59;
      ctx.fillRect(x*cs-y*sn,x*sn+y*cs,size,size);
    }
    ctx.globalAlpha=.46;
    ctx.beginPath();
    ctx.ellipse(0,0,radius,radius*Math.abs(tilt),spin,phase,phase+1.9);
    ctx.strokeStyle='#ff352b';
    ctx.lineWidth=.62;
    ctx.stroke();
  }
  ctx.fillStyle='#ff2a22';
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
    ctx.strokeStyle=i%3 ? '#fa231f78' : '#ff3a2bb0';
    ctx.lineWidth=i%2 ? .5 : .92;
    ctx.stroke();
  }
  ctx.restore();
}

export function DownloadOrb() {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const orb=link.current!;
    const canvas=orb.querySelector('canvas')!;
    const ctx=canvas.getContext('2d')!;
    ctx.setTransform(2,0,0,2,120,120);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const heading=document.querySelector<HTMLElement>('.rf-copy h1')!;
    const start=performance.now();
    const holdMs=5000, gatherMs=1450;
    let particles:ReturnType<typeof titleParticles>;
    let formed=false, centerY=0;
    function form(now:number) {
      if(formed) return;
      const elapsed=now-start-holdMs;
      if(elapsed<0) return;
      const t=reduced.matches ? 1 : Math.min(1,elapsed/gatherMs);
      if(t<1) {
        particles ??= titleParticles(heading,size);
        particles?.draw(t);
      }
      heading.style.opacity=String(Math.max(0,1-t*6));
      const material=clamp((t-.72)/.28,0,1);
      if(material>0) {
        orb.style.visibility='visible';
        orb.style.opacity=String(material);
      }
      if(t===1) {
        formed=true;
        particles?.remove();
        particles=undefined;
        orb.style.pointerEvents='auto';
      }
    }
    let raf=0, previous=0, lastPaint=0, nextDrift=0;
    let width=0, height=0, size=0, x=0, y=0;
    let driftX=.4, driftY=0, cursor=.52, pointerX=.5, lastScroll=scrollY, impulse=0;
    let fixed=false, proximity=false;
    let travelSinceDrift=0;
    function randomize(now:number) {
      driftX=Math.random();
      driftY=Math.random()-.5;
      nextDrift=now+1250+Math.random()*1650;
      travelSinceDrift=0;
    }
    // Cache section boundaries, recalculating only when the document reflows.
    const sections = Array.from(document.querySelectorAll<HTMLElement>('main > section, main > details, footer'));
    let stops: {top:number;id:string}[]=[];
    let current='', offset=0;
    let roleCenters:number[]=[];
    let crossing=false;
    let side=false;
    let desired=false;
    function chooseSide() {
      const at = scrollY + height*.46;
      const old=current;
      current='';
      offset=0;
      for (const stop of stops) {
        if (at < stop.top) break;
        current=stop.id;
        offset=scrollY-stop.top;
      }
      if(old!==current) nextDrift=0;
      desired=current==='how' || current==='local' || current==='terminal';
      if(current==='capabilities'){
        const row=roleCenters.findIndex(center=>center>=scrollY+height*.49);
        desired=(row<0?roleCenters.length-1:row)%2===1;
      }
    }
    function measure() {
      width=document.documentElement.clientWidth;
      height=innerHeight;
      size=orb.offsetWidth;
      const box=heading.getBoundingClientRect();
      centerY=box.top+scrollY+box.height/2;
      stops=sections.map(el=>({
        top:el.getBoundingClientRect().top+scrollY,
        id:el.id || 'footer',
      }));
      roleCenters=Array.from(document.querySelectorAll('.role-row'),row=>{
        const box=row.getBoundingClientRect();
        return box.top+scrollY+box.height;
      });
      chooseSide();
    }
    function animate(now:number) {
      const dt=Math.min(65,now-previous);
      previous=now;
      const still=reduced.matches;
      form(now);
      if(!formed && orb.style.visibility!=='visible') {
        if(!still && now-start>=holdMs) raf=requestAnimationFrame(animate);
        return;
      }
      const t=still?0:now/1000;
      if((now>nextDrift || travelSinceDrift>height*.36) && !still) randomize(now);
      const small=width<760;
      const home=scrollY<48;
      const atlas=current==='how' || current==='security';
      const spread=.66*driftX+.12*pointerX+.11+.1*Math.sin(t*1.21);
      const lane=small ? 32 : size*.55;
      let inset=small ? size*.53+spread*width*.076 : size*.53 + spread*Math.max(width*.089-size*.5,(width-1290)/2);
      let altitude=small ? lane : clamp(height*(.23+.51*cursor+driftY*.38)+impulse+Math.sin(t*1.45)*8,100,height-70);
      if(home && !formed) {
        inset=width/2;
        altitude=centerY-scrollY;
      } else if(home) {
        if(small){
          altitude=Math.min(height*.24,Math.max(142,height*.218))+driftY*height*.04;
          inset=size*.59+spread*width*.58;
        } else {
          // The opening between the headline and the middle rooftop.
          inset=width*(.355+spread*.258);
          altitude=height*(.305+driftY*.039)+Math.sin(t)*4;
        }
      } else if(atlas && height>560 && offset>=-height*.18) {
        // Drift above the chart, opposite the text. Follow the step along the map.
        const walk=clamp(offset/(height*(current==='how'?1.82:1.3)),0,1);
        if(!small) {
          inset=width*(.105+.135*walk+.227*spread);
          altitude=Math.max(size*.78,height*(.155+driftY*.112+.05*cursor));
        } else {
          inset=size*.53+spread*width*.08;
        }
      } else if(current==='local' && !small) {
        inset=width*(.06+.111*spread);
        altitude=clamp(height*(.46+.57*driftY)+impulse,108,height-size*.53);
      } else if (current==='capabilities' && !small) {
        inset=size*.51+spread*Math.max(0,width*.083-size*.88);
      } else if(!current && !small) {
        inset=size*.55+width*spread*.05;
        altitude=height*(.16+.11*spread);

      }
      const destination=desired ? inset : width-inset;
      // Return to an open lane before changing sides. Never teleport on scroll.
      if(still || !x) {side=desired;crossing=false}
      if(side!==desired) crossing=true;
      if(crossing && y<lane+14) side=desired;
      if(crossing && Math.abs(destination-x)<size*.38) crossing=false;
      const targetX=side!==desired ? x : destination;
      const targetY=crossing ? lane : altitude;
      impulse*=Math.exp(-dt/400);
      if(!fixed && !proximity) {
        const follow=still||!x ? 1 : 1-Math.exp(-dt/(crossing ? 145 : 425));
        x+=(targetX-x)*follow;
        y+=(targetY-y)*follow;
        orb.style.transform='translate3d('+(x-size/2)+'px,'+(y-size/2)+'px,0)';
      }
      if(!lastPaint || (!still && now-lastPaint>=36)) { paint(ctx,t); lastPaint=now; }
      if(!still)raf=requestAnimationFrame(animate);
    }
    const reset=()=>{
      cancelAnimationFrame(raf);
      measure();
      if(x>width || y>height){fixed=false;proximity=false}
      animate(performance.now());
    };
    const pointer=(e:PointerEvent)=>{
      if(e.pointerType!=='mouse')return;
      cursor=e.clientY/height;
      pointerX=e.clientX/width;
      const distance=Math.hypot(e.clientX-x,e.clientY-y);
      // Hold before the pointer reaches a particle. A wider release radius prevents jitter.
      proximity=distance < size*(proximity ? 1.28 : .94);
    };
    const scroll=()=>{
      if(document.activeElement!==orb) fixed=false;
      travelSinceDrift+=Math.abs(scrollY-lastScroll);
      impulse=clamp(impulse+(scrollY-lastScroll)*.18,-76,76);
      lastScroll=scrollY;
      chooseSide();
      if(reduced.matches)reset();
    };
    const hold=()=>{fixed=true};
    const release=()=>{fixed=false};
    const listeners=new AbortController();
    const opts={signal:listeners.signal,passive:true};
    orb.addEventListener('pointerenter',hold,opts);
    orb.addEventListener('pointerleave',release,opts);
    orb.addEventListener('focus',hold,opts);
    orb.addEventListener('blur',release,opts);
    orb.addEventListener('click',()=>{release();proximity=false},opts);
    document.documentElement.addEventListener('pointerleave',()=>{proximity=false;release()},opts);
    window.addEventListener('pointermove',pointer,opts);
    window.addEventListener('resize',reset,opts);
    window.addEventListener('scroll',scroll,opts);
    reduced.addEventListener('change',reset,opts);
    const layout=new ResizeObserver(reset);
    layout.observe(document.body);
    const wake=setTimeout(()=>{ if(!formed) reset(); },holdMs+20);
    reset();
    return ()=>{
      clearTimeout(wake);
      cancelAnimationFrame(raf);
      listeners.abort();
      layout.disconnect();
      particles?.remove();
      heading.style.removeProperty('opacity');
    };
  },[]);
  return (
    <a ref={link} href="#download" className="download-orb focus-ring" aria-label="Go to RedForge downloads">
      <canvas width="240" height="240" aria-hidden="true" />
    </a>
  );
}
