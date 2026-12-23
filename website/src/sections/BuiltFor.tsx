import { useEffect, useRef, useState } from 'react';

const audiences = [
  ['AI Engineers', 'Run the same prompt on two models and compare their replies.'],
  ['ML Engineers', 'Prepare a dataset and compare runs before and after a change.'],
  ['Researchers', 'Keep the settings and raw answers together so you can repeat a test.'],
  ['Students', 'Try a small model on your laptop and see what one word changes.'],
  ['Security Engineers', 'Read the replies that failed a safety check and export the evidence.'],
  ['Developers & Hobbyists', 'Find a model that fits your machine and test it on your own examples.'],
];

// Sample the actual line breaks to land dots on the same letters as the selectable text.
function ink(span: HTMLElement) {
  const rect = span.getBoundingClientRect();
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(rect.width);
  canvas.height = Math.ceil(rect.height);
  const ctx = canvas.getContext('2d', {willReadFrequently:true})!;
  const style = getComputedStyle(span);
  ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
  ctx.letterSpacing = style.letterSpacing==='normal' ? '0px' : style.letterSpacing;
  ctx.textBaseline = 'middle';
  const range = document.createRange();
  for (const word of span.textContent!.matchAll(/\S+/g)) {
    range.setStart(span.firstChild!, word.index!);
    range.setEnd(span.firstChild!, word.index! + word[0].length);
    const b = range.getBoundingClientRect();
    ctx.fillText(word[0], b.x-rect.x, b.y-rect.y+b.height/2);
  }
  const pixels = ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const points: number[][] = [];
  for(let y=0;y<canvas.height;y+=2) for(let x=0;x<canvas.width;x+=2) {
    if (pixels[(y*canvas.width+x)*4+3]>78) points.push([x,y]);
  }
  return {rect, points};
}

function scatter(row: HTMLElement) {
  const canvas = row.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const origin = ink(row.querySelector('span')!);
  const end = ink(row.querySelector('em')!);
  if (!origin.points.length || !end.points.length) return;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.ceil(rect.width);
  canvas.height = Math.ceil(rect.height);
  const dots = end.points.slice(0,1500).map(([x,y],i) => {
    const [sx,sy] = origin.points[(i*79)%origin.points.length];
    return [origin.rect.x-rect.x+sx,origin.rect.y-rect.y+sy,end.rect.x-rect.x+x,end.rect.y-rect.y+y,
      24*Math.sin(i*31),Math.random()*.2+.13*x/end.rect.width];
  });
  const start = performance.now();
  let raf = 0;
  ctx.fillStyle='#ff655d';
  function draw(now: number) {
    const time = (now-start)/585;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if (time>=1) return;
    ctx.globalAlpha = Math.min(.9,(1-time)*4);
    for(const [sx,sy,x,y,bend,delay] of dots) {
      const t = Math.max(0,Math.min(1,(time-delay)/.55));
      const ease = t*t*(3-2*t);
      ctx.fillRect(sx+(x-sx)*ease,sy+(y-sy)*ease+bend*4*t*(1-t),1.6,1.6);
    }
    raf=requestAnimationFrame(draw);
  }
  raf=requestAnimationFrame(draw);
  return () => {cancelAnimationFrame(raf);ctx.clearRect(0,0,canvas.width,canvas.height)};
}

function orbit(label: HTMLElement) {
  const canvas=label.parentElement!.querySelector<HTMLCanvasElement>('.orbit')!;
  const ctx=canvas.getContext('2d')!;
  const {rect,points}=ink(label);
  const view=canvas.getBoundingClientRect();
  canvas.width=Math.ceil(view.width);
  canvas.height=Math.ceil(view.height);
  const cx=rect.left-view.left+rect.width/2, cy=rect.top-view.top+rect.height/2;
  const particles=Array.from({length:Math.min(points.length,370)},()=>{
    const [x,y]=points[Math.floor(Math.random()*points.length)];
    return [x-rect.width/2,y-rect.height/2,Math.random()*6.28,Math.random()*.2,
      (Math.random()>.5?1:-1)*(4+Math.random()*5),Math.random()*15];
  });
  let frame=0;
  const start=performance.now();
  function spin(now:number){
    const elapsed=(now-start)/1550;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(elapsed>=1) return;
    ctx.fillStyle='#ff473c';
    for(const [x,y,angle,delay,rate,extra] of particles){
      const p=Math.max(0,Math.min(1,(elapsed-delay)/.8));
      const arc=angle+p*rate, weight=Math.sin(p*Math.PI)**.65;
      const dx=Math.cos(arc)*(rect.width*.52+extra),dy=Math.sin(arc)*(rect.height*.58+extra);
      ctx.globalAlpha=Math.min(.95,p*10,(1-p)*12);
      ctx.fillRect(cx+x+(dx-x)*weight,cy+y+(dy-y)*weight,1.8,1.8);
    }
    frame=requestAnimationFrame(spin);
  }
  frame=requestAnimationFrame(spin);
  return ()=>{cancelAnimationFrame(frame);ctx.clearRect(0,0,canvas.width,canvas.height)};
}

export function BuiltFor() {
  const [active,setActive]=useState(-1);
  const root=useRef<HTMLElement>(null);
  const stopOrbit=useRef<(()=>void) | undefined>();
  useEffect(()=>{
    const container=root.current!;
    const rows=Array.from(container.querySelectorAll('button'));
    let raf=0;
    function check(){
      raf=0;
      const rect=container.getBoundingClientRect();
      if(rect.top>innerHeight || rect.bottom<0) return;
      const aim=innerHeight*.49;
      let nearest=0, gap=Infinity;
      rows.forEach((row,i)=>{
        const b=row.getBoundingClientRect();
        const d=Math.abs(b.top+b.height/2-aim);
        if(d<gap){nearest=i;gap=d}
      });
      setActive(nearest);
    }
    function schedule(){ if(!raf) raf=requestAnimationFrame(check); }
    check();
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
    return ()=>{
      window.removeEventListener('scroll',schedule);
      window.removeEventListener('resize',schedule);
      cancelAnimationFrame(raf);
      stopOrbit.current?.();
    };
  },[]);
  useEffect(()=>{
    if(active<0 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    return scatter(root.current!.querySelector<HTMLElement>('[aria-pressed=true]')!);
  },[active]);
  function circle(label:HTMLElement){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    stopOrbit.current?.();
    stopOrbit.current=orbit(label);
  }
  return (
    <section id="capabilities" ref={root} aria-label="Who uses RedForge" className="roles">
      {audiences.map(([title,copy],i)=>(
        <button key={title} className="role-row focus-ring" aria-pressed={active===i}
          onFocus={()=>setActive(i)} onClick={()=>setActive(i)}>
          <span onPointerEnter={e=>{if(e.pointerType==='mouse')circle(e.currentTarget)}}>{title}</span>
          <em>{copy}</em><canvas aria-hidden="true"/><canvas className="orbit" aria-hidden="true"/>
        </button>
      ))}
    </section>
  );
}
