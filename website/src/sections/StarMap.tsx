import { useEffect, useRef, useState } from 'react';

type Star = [number, number, string, string];

const sky = Array.from({length:135},(_,i)=>
  <circle key={i} cx={(i*193.84)%600} cy={180+Math.sin(i*17.2)*166} r={i%5===0?1.15:.75}
    fill="#fff1d9" opacity={.12+(i%7)*.065} />);

export function StarMap({id,heading,path,stars}:{id:string; heading:string; path:string; stars:Star[]}) {
  const [active,set]=useState(0);
  const section=useRef<HTMLElement>(null);
  const trace=useRef<SVGPathElement>(null);
  const spark=useRef<SVGCircleElement>(null);
  const jump=useRef<(i:number,commit:boolean)=>void>(()=>{});
  const line='M'+stars.map(([x,y])=>x+','+y).join(' ');
  useEffect(()=>{
    const root=section.current!;
    const pin=root.querySelector<HTMLElement>('.atlas-pin')!;
    const track=trace.current!;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    // The workflow uses straight segments. Interpolate in SVG coordinates
    // without querying rendered path geometry during a scroll.
    let total=0;
    const stops=stars.map(([x,y],i)=>{
      if(i) total+=Math.hypot(x-stars[i-1][0],y-stars[i-1][1]);
      return total;
    });
    track.style.strokeDasharray=String(total+1);
    let raf=0, last=-1, start=0, travel=0, previous=-1;
    function render(pos:number) {
      const place=Math.max(0,Math.min(stars.length-1,pos));
      const current=Math.round(place);
      if(last!==current) {set(current);last=current;}
      const progress=reduced.matches?current:place;
      if(progress===previous) return;
      previous=progress;
      const i=Math.min(stars.length-2,Math.floor(progress));
      const lerp=(a:number,b:number)=>a+(progress-i)*(b-a);
      track.style.strokeDashoffset=String(total+1-lerp(stops[i],stops[i+1]));
      spark.current!.setAttribute('cx',String(lerp(stars[i][0],stars[i+1][0])));
      spark.current!.setAttribute('cy',String(lerp(stars[i][1],stars[i+1][1])));
    }
    function update(){
      raf=0;
      if(scrollY<start-innerHeight || scrollY>start+travel+innerHeight) return;
      render((scrollY-start)/travel*stars.length-.5);
    }
    function schedule(){ if(!raf) raf=requestAnimationFrame(update); }
    function measure(){
      start=root.getBoundingClientRect().top+scrollY;
      travel=Math.max(1,root.offsetHeight-pin.offsetHeight);
      update();
    }
    jump.current=(i,commit)=>{
      if(commit && scrollY>=start-1 && scrollY<=start+travel+1) {
        window.scrollTo({top:start+travel*(i+.5)/stars.length,behavior:'instant'});
      }
      render(i);
    };
    render(0);
    const resize=new ResizeObserver(measure);
    resize.observe(root);
    resize.observe(document.body);
    window.addEventListener('scroll',schedule,{passive:true});
    return ()=>{resize.disconnect();cancelAnimationFrame(raf);window.removeEventListener('scroll',schedule)};
  },[stars]);
  return (
    <section id={id} className="atlas" ref={section} >
      <div className="atlas-pin">
        <div className="atlas-inner">
          <div className="atlas-copy">
            <h2>{heading}</h2>
            <div aria-live="polite" className="atlas-note" key={active}>
              <h3>{stars[active][2]}</h3>
              <p>{stars[active][3]}</p>
            </div>
          </div>
          <div className="chart">
            <svg viewBox="0 0 600 360" aria-hidden="true">
              {sky}
              <path d={path} fill="none" stroke="#fff4e45c" strokeWidth="1.1" />
              <path ref={trace} d={line} fill="none" stroke="#ff7166" strokeWidth="1.6" />
              <circle ref={spark} r="4" fill="#fff1db" style={{filter:'drop-shadow(0 0 6px #ff4833)'}}/>
            </svg>
            {stars.map(([x,y,label],i)=>(
              <button className="focus-ring" type="button" key={label} aria-pressed={i===active}
                style={{left:x/6+'%',top:y/3.6+'%'}} onClick={()=>jump.current(i,true)}
                onPointerMove={e=>{if(e.pointerType==='mouse' && i!==active && (e.movementX || e.movementY))jump.current(i,false)}}
                onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))jump.current(i,false)}}>
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div aria-hidden="true" style={{height:'calc('+stars.length+' * var(--step-length))'}}/>
    </section>
  );
}
