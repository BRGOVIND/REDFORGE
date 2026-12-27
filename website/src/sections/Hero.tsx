import { lazy, memo, Suspense, useEffect, useRef, useState } from 'react';
import './hero.css';

const loadCity = () => import('./CityDemo');
const City = memo(lazy(loadCity));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const rows = [
  'esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 ◉',
  '` 1 2 3 4 5 6 7 8 9 0 - = delete',
  'tab Q W E R T Y U I O P [ ] \\',
  'caps A S D F G H J K L ; \' return',
  'shift Z X C V B N M , . / shift',
  'fn ⌃ ⌥ ⌘ space ⌘ ⌥ ◀ ▲ ▼ ▶',
];
const widths: Record<string,number> = { tab:1.5, delete:1.5, caps:1.85, return:1.85, shift:2.45, space:5.7 };

const Keyboard = memo(function Keyboard() {
  return <span className="rf-keys" onPointerDown={event=>{
    const cap = event.target as HTMLElement;
    if (!cap.dataset.key) return;
    cap.setPointerCapture(event.pointerId);
    if (!reduced()) cap.animate([
      { transform:'none' },
      { transform:'translateY(.48cqw) scale(.87)', background:'#c63c23', boxShadow:'0 0 2cqw #ff4928',offset:.18 },
      { transform:'translateY(-.14cqw) scale(1.05)',offset:.56 },
      { transform:'none' },
    ], {duration:310, easing:'ease-out'});
  }}>
    {rows.map(row=><span key={row}>
      {row.split(' ').map((key,i)=><i key={i} data-key={key} style={{flex:widths[key] ?? 1}}>
        {key==='space'?'':key}
      </i>)}
    </span>)}
  </span>;
});

export function Hero({ started }: { started: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const laptop = useRef<HTMLButtonElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [scrolls, setScrolls] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const el = stage.current!;
    let frame = 0;
    let previous = -1;
    function position() {
      frame = 0;
      const box = el.parentElement!.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, -box.top / Math.max(1,box.height-el.offsetHeight)));
      if (previous === t) return;
      previous = t;
      el.style.setProperty('--advance', String(t));
      el.toggleAttribute('data-unfold', t > .52);
    }
    function queue() { if (!frame) frame = requestAnimationFrame(position); }
    position();
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) window.addEventListener('scroll', queue, {passive:true});
      else window.removeEventListener('scroll', queue);
      queue();
    });
    observer.observe(el.parentElement!);
    window.addEventListener('resize', queue);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, []);

  function enter() {
    const dialog = modal.current!;
    const rect = laptop.current!.querySelector('.rf-lid')!.getBoundingClientRect();
    dialog.style.setProperty('--origin', (rect.x+rect.width/2)+'px '+(rect.y+rect.height/2)+'px');
    const orb = document.querySelector<HTMLElement>('.download-orb');
    const box = orb && getComputedStyle(orb).visibility === 'visible' ? orb.getBoundingClientRect() : rect;
    dialog.dataset.orbX = String(box.left + box.width/2);
    dialog.dataset.orbY = String(box.top + box.height/2);
    setScrolls(0);
    dialog.showModal();
    dialog.focus({preventScroll:true});
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const dialog = modal.current!;
    let count = 0, startY = 0, swiped = false;
    let lastWheel = -Infinity, distance = 0, counted = false;
    const leave = () => setLeaving(true);
    const reset = () => { count = 0; setScrolls(0); };
    const advance = () => {
      if (++count >= 3) { setScrolls(0); leave(); }
      else setScrolls(count);
    };
    // A trackpad flick can send dozens of wheel events, including inertia.
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.timeStamp - lastWheel > 165) {
        counted = false;
        distance = 0;
      }
      lastWheel = e.timeStamp;
      if (counted) return;
      distance += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      if (distance >= 40) { counted = true; advance(); }
      else if (distance <= -40) { counted = true; reset(); }
    };
    const touch = (e: TouchEvent) => { startY = e.touches[0].clientY; swiped = false; };
    const swipe = (e: TouchEvent) => {
      if (swiped || e.touches.length !== 1) return;
      const dy = startY - e.touches[0].clientY;
      if (Math.abs(dy) < 48) return;
      swiped = true;
      if (dy > 0) advance(); else reset();
    };
    const keys = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'PageDown' || e.key === 'ArrowDown') advance();
      if (e.key === 'PageUp' || e.key === 'ArrowUp') reset();
    };
    const events = new AbortController();
    const opts = {signal:events.signal, passive:true};
    dialog.addEventListener('click', reset, opts);
    dialog.addEventListener('touchstart', touch, opts);
    dialog.addEventListener('touchmove', swipe, opts);
    dialog.addEventListener('keydown', keys, opts);
    dialog.addEventListener('city-complete', leave, opts);
    // Ignore trackpad momentum carried over from the page.
    const timer = setTimeout(()=>dialog.addEventListener('wheel',wheel,opts),650);
    return () => { clearTimeout(timer); events.abort(); };
  }, [open]);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => {
      modal.current!.close();
      setOpen(false);
      setLeaving(false);
    }, reduced() ? 2150 : 2850);
    return () => clearTimeout(timer);
  }, [leaving]);

  return (
    <section id="top" aria-hidden={!started}>
      <div ref={stage} className={'rf-stage'+(open?' entering':'')}>
        <div className="rf-front">
          <h1 className="rf-brand">Red<span>Forge</span></h1>
          <p className="rf-tagline">Build locally.<br/>Know what works.</p>
        </div>
        <div className="rf-begin">
          <small>(For beginners to understand)</small>
          <h2>Why we need<br/>RedForge<span>.</span></h2>
          <p>A model can sound right and still be wrong. Open the laptop and pick a yellow window to see how.</p>
        </div>
        <button type="button" ref={laptop} disabled={!started} className="rf-laptop"
          onPointerDown={e=>e.currentTarget.removeAttribute('data-keyboard')}
          onKeyDown={e=>e.currentTarget.setAttribute('data-keyboard','')}
          onPointerEnter={()=>void loadCity()} onFocus={e=>{
            if(e.currentTarget.matches(':focus-visible') && !open) e.currentTarget.setAttribute('data-keyboard','');
            void loadCity();
          }}
          onClick={event=>{
            const target = event.target as HTMLElement;
            if (target.closest('.rf-keys') && target.dataset.key!=='return') return;
            enter();
          }}
          aria-label="Why we need RedForge. Open the interactive model city" aria-haspopup="dialog">
          <span className="rf-hardware" aria-hidden="true">
            <span className="rf-deck"><Keyboard/><i className="rf-trackpad"/></span>
            <span className="rf-lid">
              <span className="rf-metal">
                <svg viewBox="0 0 100 120" width="19%" fill="currentColor">
                  <path d="M50 28C49 15 60 3 74 1C74 14 64 28 50 28M51 35C64 31 79 20 94 40C75 52 79 75 98 82C92 99 82 116 71 116C64 116 60 111 50 111C40 111 36 116 28 116C13 116 -4 79 3 53C8 31 25 25 38 30Z"/>
                </svg>
              </span>
              <span className="rf-display"><b>Enter city ↗</b></span>
            </span>
            {open && Array.from('010101{}[]<>', (c,i)=><i className="rf-spark" key={i} style={{rotate:i*30+'deg'}}>{c}</i>)}
          </span>
          <span className="rf-invite">Explore the demo ↗</span>
        </button>
      </div>
      <dialog ref={modal} className={'rf-portal'+(leaving?' leaving':'')} aria-label="Why we need RedForge"
        onCancel={e=>{e.preventDefault();setLeaving(true)}}>
        {open && <>
          <div className="rf-repair" aria-hidden="true">
            <canvas width="240" height="360" />
          </div>
          <div className="rf-scene">
            <Suspense fallback={<p>Opening model city…</p>}><City/></Suspense>
            <div className="rf-demo-bar"><span role="status">{scrolls ? (scrolls === 1 ? '2 more scrolls to finish' : '1 more scroll to finish') : 'Demo · Select a yellow window'}</span>
              <button onClick={()=>setLeaving(true)}>Finish ×</button>
            </div>
            {leaving && <div className="rf-verdict" role="status">
              {['Models make mistakes.', 'RedForge helps you find them.'].map(line=>
                <div key={line} aria-label={line}>{Array.from(line,(letter,i)=>
                  <span key={i} aria-hidden="true" style={{'--dx':Math.sin(i*43)*48+'vw','--dy':Math.cos(i*31)*49+'vh'} as React.CSSProperties}>{letter}</span>
                )}</div>)}
            </div>}
          </div>
        </>}
      </dialog>
    </section>
  );
}
