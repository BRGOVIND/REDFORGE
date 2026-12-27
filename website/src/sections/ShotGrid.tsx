import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ScreenshotViewer } from '../components/ScreenshotViewer';
import type { ScreenName } from '../components/ProductScreen';

type Shot = {
  screen: ScreenName;
  label: string;
  title: string;
  body: string;
  /** origin of the settle push: where the subject sits inside the crop */
  focus: string;
};

const SHOTS: Shot[] = [
  {
    screen: 'models',
    label: 'Models',
    title: 'Find your local models',
    body: 'Check each model’s size, format and runtime before you choose one.',
    focus: '36% 56%',
  },
  {
    screen: 'evaluation',
    label: 'Evaluate',
    title: 'Will it fit on your machine?',
    body: 'Preview the test count, run time and memory needs for a quick scan or a full evaluation.',
    focus: '50% 40%',
  },
  {
    screen: 'live',
    label: 'Observe',
    title: 'Follow a test live',
    body: 'See which test is running, read the verdict and pause the run if you need to.',
    focus: '42% 62%',
  },
  {
    screen: 'findings',
    label: 'Inspect',
    title: 'What broke, and how often',
    body: 'Failures grouped by category, each with the count that produced its score.',
    focus: '56% 55%',
  },
  {
    screen: 'report',
    label: 'Report',
    title: 'Read the report',
    body: 'See how many tests failed and export the findings as JSON, Markdown or PDF.',
    focus: '34% 46%',
  },
  {
    screen: 'benchmarks',
    label: 'Compare',
    title: 'Models side by side',
    body: 'Compare answers, speed and scores from the same set of tests.',
    focus: '52% 62%',
  },
];

// Cards share a low-resolution wave field. A hovered card has its own initial pulse.
function useRipples(paused:boolean) {
  const grid=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const root=grid.current!;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const hover=matchMedia('(hover: hover)');
    if(paused) return;
    const w=56;
    const cards=Array.from(root.querySelectorAll('button'),element=>{
      const canvas=element.querySelector('canvas')!;
      const ctx=canvas.getContext('2d')!;
      const ink=getComputedStyle(element).getPropertyValue('--flare').trim();
      const color=[1,3,5].map(i=>parseInt(ink.slice(i,i+2),16));
      return {element,canvas,ctx,color,visible:false,opened:0,pixels:ctx.createImageData(1,1)};
    });
    let frame=0, lastIdle=-100, timer=0;
    let distance=new Float32Array(), alpha=new Uint8ClampedArray();
    function measure() {
      const first=cards[0].element;
      const h=Math.max(1,Math.round(w*first.clientHeight/Math.max(1,first.clientWidth)));
      if(distance.length===w*h) return;
      distance=new Float32Array(w*h);
      alpha=new Uint8ClampedArray(w*h);
      for(let i=0;i<distance.length;i++) {
        distance[i]=Math.hypot((w*.86-i%w)*.86,Math.floor(i/w)-h*.13)+Math.sin(i*73)*.44;
      }
      for(const card of cards) {
        card.canvas.width=w;
        card.canvas.height=h;
        card.pixels=card.ctx.createImageData(w,h);
        for(let i=0;i<distance.length;i++) card.pixels.data.set(card.color,i*4);
      }
    }
    function wave(now:number,opened:number) {
      const time=(now-opened)/1000;
      const phase=now*.0024+(opened ? 6*(1-Math.exp(-time*2.9)) : 0);
      for(let i=0;i<distance.length;i++) {
        const r=distance[i];
        const swell=Math.cos(r*.55-phase+Math.sin(r*.18+now*.001)*.55);
        const crest=Math.round((swell+1)**2*2)/8;
        const age=time-r/44;
        const pulse=opened && age>0 && age<2 ? 75*Math.exp(-age*3.5)*(1-Math.cos(age*12)) : 0;
        alpha[i]=(opened?34:14)*crest+pulse;
      }
    }
    function paint(card:typeof cards[number]) {
      const data=card.pixels.data;
      for(let i=0;i<alpha.length;i++) data[i*4+3]=alpha[i];
      card.ctx.putImageData(card.pixels,0,0);
    }
    function draw(now:number) {
      const active=cards.find(c=>c.visible && c.element.dataset.open==='true');
      // These ripples only need 10 idle updates or 24 hover updates per second.
      timer=window.setTimeout(()=>{frame=requestAnimationFrame(draw);},active?26:80);
      if(!active || now-lastIdle>=90) {
        lastIdle=now;
        wave(now,0);
        for(const card of cards) {
          if(card===active) continue;
          card.opened=0;
          if(card.visible) paint(card);
        }
      }
      if(active) {
        active.opened ||= now;
        wave(now,active.opened);
        paint(active);
      }
    }
    function sync() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      if(!document.hidden && !reduced.matches && hover.matches && cards.some(c=>c.visible)) frame=requestAnimationFrame(draw);
      if(reduced.matches || !hover.matches) for(const {ctx,canvas} of cards) ctx.clearRect(0,0,w,canvas.height);
    }
    const view=new IntersectionObserver(entries=>{
      for(const entry of entries) cards.find(c=>c.element===entry.target)!.visible=entry.isIntersecting;
      sync();
    });
    const resize=new ResizeObserver(measure);
    measure();
    resize.observe(cards[0].element);
    cards.forEach(card=>view.observe(card.element));
    reduced.addEventListener('change',sync);
    hover.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    return ()=>{
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      view.disconnect();
      resize.disconnect();
      reduced.removeEventListener('change',sync);
      hover.removeEventListener('change',sync);
      document.removeEventListener('visibilitychange',sync);
    };
  },[paused]);
  return grid;
}

function Card({shot, open, onActive, onOpen}: {
  shot: Shot;
  open: boolean;
  onActive: (s: ScreenName | null) => void;
  onOpen: (s: ScreenName) => void;
}) {
  const enter = () => onActive(shot.screen);
  const leave = () => { if (open) onActive(null); };

  return (
    <button
      type="button"
      className="shot focus-ring"
      data-open={open}
      style={{ ['--focus' as string]: shot.focus }}
      onPointerEnter={e => { if (e.pointerType !== 'touch') enter(); }}
      onPointerLeave={leave}
      onFocus={e => { if (!open && e.currentTarget.matches(':focus-visible')) enter(); }}
      onBlur={leave}
      onClick={() => onOpen(shot.screen)}
      aria-label={`${shot.title}. ${shot.body} Opens the full screenshot.`}
    >
      <span className="shot-media" aria-hidden="true">
        <img src={`/screens/zoom/${shot.screen}.webp`} alt=""
             srcSet={`/screens/zoom/${shot.screen}-720.webp 720w, /screens/zoom/${shot.screen}.webp 1040w`}
             sizes="(max-width: 639px) calc(100vw - 48px), (max-width: 790px) calc(100vw - 80px), (max-width: 1120px) calc((100vw - 105px) / 2), 380px"
             width={1040} height={650} decoding="async" loading="lazy" />
        <canvas />
      </span>
      <span className="shot-wash" aria-hidden="true" />
      <span className="shot-go" aria-hidden="true"><ArrowUpRight size={15} /></span>
      <span className="shot-body">
        <span className="shot-label">{shot.label}</span>
        <span className="shot-title">{shot.title}</span>
        <span className="shot-text">{shot.body}</span>
      </span>
    </button>
  );
}

export function ShotGrid() {
  const [active,setActive] = useState<ScreenName | null>(null);
  const [viewing, setViewing] = useState<ScreenName | null>(null);
  const grid=useRipples(!!viewing);
  return (
    <section id="product-tour" className="relative border-t border-steel-800 py-16 sm:py-20">
      <div className="mx-auto max-w-editorial px-6 sm:px-10">
        <div className="gallery-intro">
          <div>
            <h2 className="display text-4xl text-bone sm:text-5xl">Inside RedForge.</h2>
            <strong>One place. One job.</strong>
          </div>
          <p className="text-[15px] leading-relaxed text-steel-300">
            Run an AI model on your machine and find out where it goes wrong.
            Pick a test, read the actual replies, then compare results after a change.
          </p>
        </div>

        <div className="shot-grid mt-10" ref={grid}>
          {SHOTS.map(s => <Card key={s.screen} shot={s} open={active===s.screen && !viewing} onActive={setActive} onOpen={setViewing} />)}
        </div>
      </div>
      {viewing && <ScreenshotViewer initial={viewing} onClose={() => setViewing(null)} />}
    </section>
  );
}
