import { useEffect } from 'react';

export function PageMotion() {
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let raf=0, target=0, current=0, prev=0;
    function stop() { cancelAnimationFrame(raf); raf=0; }
    function step(time: number) {
      if (Math.abs(scrollY-current)>2 || reduce.matches) { stop(); return; }
      current+=(target-current)*(1-Math.exp(-Math.max(1,time-prev)/145));
      prev=time;
      if (Math.abs(current-target)<.6) current=target;
      window.scrollTo({top:current,behavior:'instant'});
      raf=current===target ? 0 : requestAnimationFrame(step);
    }
    function wheel(e: WheelEvent) {
      if (reduce.matches || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented || !e.cancelable ||
          !e.deltaY || Math.abs(e.deltaX)>Math.abs(e.deltaY) || document.querySelector('dialog[open]')) return;
      if ((e.target as Element).closest('textarea,select,pre,[contenteditable=true]')) return;
      const pixels=e.deltaY*(e.deltaMode===1 ? 18 : e.deltaMode===2 ? innerHeight : 1);
      const end=document.documentElement.scrollHeight-innerHeight;
      if(end<=0) return;
      if(!raf) current=target=scrollY;
      // Shorter travel per notch, with a bounded tail after a fast trackpad flick.
      const limit=innerHeight*.62;
      if ((target-current)*pixels<0) target=current;
      const pending=Math.max(-limit,Math.min(limit,target-current+pixels*.51));
      target=Math.max(0,Math.min(end,current+pending));
      e.preventDefault();
      if(!raf) { prev=performance.now(); raf=requestAnimationFrame(step); }
    }
    const control=new AbortController();
    const signal=control.signal;
    window.addEventListener('wheel',wheel,{passive:false,signal});
    for(const event of ['keydown','pointerdown','touchstart','hashchange','resize']) window.addEventListener(event,stop,{signal});
    return ()=>{ control.abort(); stop(); };
  },[]);
  return null;
}
