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
      if(t<1 && scrollY < height) {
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
    let raf=0, previous=0, lastPaint=0, settle=0;
    let width=0, height=0, size=0, x=0, y=0;
    let pressed=false, proximity=false, keyboard=false, resumeAt=0;
    const phase=Math.random()*turn;
    const sections=Array.from(document.querySelectorAll<HTMLElement>('main > section, main > details, footer'));

    let current='', leftSide=false;
    let bounds={left:0,right:0,top:0,bottom:0};

    // Choose a clear band once the page settles. Never measure layout in the animation loop.
    function findClearBand() {
      const pad=size/2+5;
      const areas=Array.from(document.querySelectorAll(
        'main h2, main h3, main p, main a, #download .scroll-reveal, .shot, .gallery-intro, .chart, .forge-visual, .role-row span, .role-row[aria-pressed=true] em, #download button, #download li, summary, footer a, footer p, footer h2, .site-credits, .rf-controls, .rf-signs span, .rf-room, .rf-finding:not([hidden])'
      ),el=>el.getBoundingClientRect()).filter(r=>r.bottom>0 && r.top<height && r.width);
      let best=0;
      // The compact header has a free corner even on a screen filled with cards.
      const edge=leftSide ? pad : width-pad;
      bounds={left:edge-3,right:edge+3,top:pad,bottom:pad+36};
      for(let cy=58+pad;cy<=height-pad;cy+=18) {
        const busy=areas.filter(r=>r.bottom>cy-pad && r.top<cy+pad).sort((a,b)=>a.left-b.left);
        let start=0;
        for(let i=0;i<=busy.length;i++) {
          const end=busy[i]?.left ?? width;
          const span=end-start-2*pad;
          const score=span-Math.abs(cy-height*.43)*.08;
          if(span>20 && score>best) {
            best=score;
            bounds={left:start+pad,right:end-pad,top:cy,bottom:cy};
          }
          if(i<busy.length) start=Math.max(start,busy[i].right);
        }
      }
      // Let the path rise and fall where there is room.
      if(best>0) {
        const cy=bounds.top;
        const near=areas.filter(r=>r.right>bounds.left-pad && r.left<bounds.right+pad);
        bounds.top=Math.max(62+pad,cy-54,...near.filter(r=>r.bottom<=cy).map(r=>r.bottom+pad));
        bounds.bottom=Math.min(height-pad,cy+54,...near.filter(r=>r.top>=cy).map(r=>r.top-pad));
      }
    }

    function locate() {
      current='';
      for (const el of sections) {
        if(el.getBoundingClientRect().top>height*.46) break;
        current=el.id || 'footer';
      }
      leftSide=current==='how'||current==='local'||current==='terminal';
      if(current==='capabilities') {
        const row=Array.from(document.querySelectorAll('.role-row')).findIndex(el=>el.getBoundingClientRect().bottom>height*.49);
        leftSide=row%2===1;
      }
      const pad=size/2+6;
      if(scrollY<48) {
        const top=Math.max(pad+56,centerY-14);
        const roof=height*.32;
        const bottom=Math.max(top,Math.min(height*.32,roof-pad));
        // On wide phones the outer towers reach the header.
        const inset=height<=500 && width>height ? .35 : .23;
        bounds={left:width*inset,right:width*(1-inset),top,bottom};
      } else if(current==='security' || width<760 || matchMedia('(pointer:coarse)').matches) {
        findClearBand();
      } else if(current==='how' && height>560) {
        bounds={left:width*.12,right:width*.42,top:pad+50,bottom:Math.max(pad+55,height*.21)};
      } else {
        const rail=Math.max(pad+8,(width-1280)/2-pad,width*(current==='local' ? .14 : .065));
        bounds={left:leftSide?pad:width-rail,right:leftSide?rail:width-pad,top:pad+54,bottom:height-pad};
      }
    }
    function measure() {
      width=document.documentElement.clientWidth;
      height=innerHeight;
      size=orb.offsetWidth;
      const pixels=Math.min(240,Math.round(size*Math.max(1.5,devicePixelRatio)));
      if(canvas.width!==pixels) {
        canvas.width=canvas.height=pixels;
        lastPaint=0;
      }
      ctx.setTransform(pixels/120,0,0,pixels/120,pixels/2,pixels/2);
      const box=heading.getBoundingClientRect();
      centerY=box.top+scrollY+box.height/2;
      locate();
    }
    const portal = document.querySelector<HTMLDialogElement>('.rf-portal');
    let time=0;
    function animate(now:number) {
      if (portal?.open) return;
      const dt=Math.min(65,now-previous);
      previous=now;
      const still=reduced.matches;
      form(now);
      if(!formed && orb.style.visibility!=='visible') {
        if(!still && now-start>=holdMs) raf=requestAnimationFrame(animate);
        return;
      }
      if(!pressed && !keyboard && !proximity && now>=resumeAt) {
        // The clock is independent of scroll distance and pointer position.
        if(!still) time+=dt*.001;
        const {left,right,top,bottom}=bounds;
        const horizontal=.5+.37*Math.sin(time*.62+phase)+.13*Math.sin(time*1.43);
        const vertical=.5+.36*Math.sin(time*.81)+.14*Math.cos(time*1.56+phase);
        const forming=!formed && scrollY<48;
        const targetX=forming ? width/2 : left+(right-left)*horizontal;
        const targetY=forming ? centerY-scrollY : top+(bottom-top)*vertical;
        const speed=width<760 ? 90 : 240;
        const distance=Math.hypot(targetX-x,targetY-y);
        const follow=still||!x ? 1 : Math.min(1-Math.exp(-dt/280),speed*dt/1000/Math.max(distance,1));
        x=clamp(x+(targetX-x)*follow,size/2,width-size/2);
        y=clamp(y+(targetY-y)*follow,size/2,height-size/2);
        orb.style.transform='translate3d('+(x-size/2)+'px,'+(y-size/2)+'px,0)';
      }
      if(!lastPaint || (!still && now-lastPaint>=36)) { paint(ctx,still?0:now/1000); lastPaint=now; }
      if(!still)raf=requestAnimationFrame(animate);
    }
    const reset=()=>{
      cancelAnimationFrame(raf);
      const wasPortrait=height>width;
      const previousWidth=width;
      measure();
      // Re-enter the sky immediately on rotation, clear of the room controls.
      if(scrollY<48 && wasPortrait!==(height>width)) x=0;
      // A column change can put the hammer or model controls under the old path.
      if(current==='security' && previousWidth!==width) x=0;
      proximity=false;
      animate(performance.now());
    };
    const pointer=(e:PointerEvent)=>{
      if(e.pointerType!=='mouse')return;
      const distance=Math.hypot(e.clientX-x,e.clientY-y);
      proximity=distance < size*(proximity ? 1.16 : .8);
    };
    const scroll=()=>{
      clearTimeout(settle);
      settle=window.setTimeout(()=>{locate(); if(reduced.matches) reset();},140);
    };
    const listeners=new AbortController();
    const opts={signal:listeners.signal,passive:true};
    orb.addEventListener('pointerdown',e=>{
      pressed=true;
      orb.setPointerCapture(e.pointerId);
    },opts);
    const release=()=>{
      pressed=false;
      resumeAt=performance.now()+260;
    };
    orb.addEventListener('lostpointercapture',release,opts);
    orb.addEventListener('pointerup',release,opts);
    orb.addEventListener('pointercancel',release,opts);
    orb.addEventListener('focus',()=>{keyboard=orb.matches(':focus-visible')},opts);
    orb.addEventListener('blur',()=>{keyboard=false},opts);
    orb.addEventListener('click',()=>{keyboard=false;proximity=false;release()},opts);
    document.documentElement.addEventListener('pointerleave',()=>{proximity=false},opts);
    window.addEventListener('pointermove',pointer,opts);
    window.addEventListener('resize',reset,opts);
    window.addEventListener('scroll',scroll,opts);
    document.querySelector('#download')?.addEventListener('transitionend',scroll,opts);
    portal?.addEventListener('close',reset,opts);
    reduced.addEventListener('change',reset,opts);
    const layout=new ResizeObserver(reset);
    layout.observe(document.body);
    const wake=setTimeout(()=>{ if(!formed) reset(); },holdMs+20);
    reset();
    return ()=>{
      clearTimeout(wake);
      clearTimeout(settle);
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
