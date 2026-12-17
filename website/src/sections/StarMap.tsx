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
  // The second route bends through the three unlabelled belt stars.
  const route=stars.map(([x,y],i)=> (id==='security' && i===3 ? '351,155 292,176 236,198 ' : '')+x+','+y);
  const line='M'+route.join(' ');
  useEffect(()=>{
    const root=section.current!;
    const pin=root.querySelector<HTMLElement>('.atlas-pin')!;
    const track=trace.current!;
    const total=track.getTotalLength();
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let length=0;
    const stops=route.map((segment,i)=>{
      let [x,y]=stars[Math.max(0,i-1)];
      for(const point of segment.split(' ')){
        const [nx,ny]=point.split(',').map(Number);
        length+=Math.hypot(nx-x,ny-y);
        x=nx;y=ny;
      }
      return length;
    });
    let raf=0, last=-1, start=0, travel=0;
    function render(pos:number) {
      const place=Math.max(0,Math.min(stars.length-1,pos));
      const current=Math.round(place);
      if (last!==current) {set(current);last=current;}
      const i=Math.floor(place);
      const dist=reduced.matches ? stops[current] : stops[i]+(place-i)*((stops[i+1]??total)-stops[i]);
      const point=track.getPointAtLength(dist);
      track.style.strokeDasharray=dist+' '+(total+1);
      spark.current!.setAttribute('cx',String(point.x));
      spark.current!.setAttribute('cy',String(point.y));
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
  },[id,line,stars.length]);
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
