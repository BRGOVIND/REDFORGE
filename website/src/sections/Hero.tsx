import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import './hero.css';

const City = lazy(() => import('./CityDemo'));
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

function Keyboard() {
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
}

export function Hero({ started }: { started: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const laptop = useRef<HTMLButtonElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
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
      el.classList.toggle('unfold', t > .52);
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
    dialog.showModal();
    dialog.focus({preventScroll:true});
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const dialog = modal.current!;
    let y = 0;
    const leave = () => setLeaving(true);
    const wheel = (e: WheelEvent) => { if (!e.ctrlKey && Math.abs(e.deltaY)>2) leave(); };
    const touch = (e: TouchEvent) => { y = e.touches[0].clientY; };
    const swipe = (e: TouchEvent) => { if (Math.abs(e.touches[0].clientY-y)>45) leave(); };
    const keys = (e: KeyboardEvent) => {
      if (['PageDown','PageUp','ArrowDown','ArrowUp'].includes(e.key)) leave();
    };
    const events = new AbortController();
    const opts = {signal:events.signal, passive:true};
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
      laptop.current?.focus({preventScroll:true});
    }, reduced() ? 2150 : 2850);
    return () => clearTimeout(timer);
  }, [leaving]);

  return (
    <section id="top" aria-hidden={!started}>
      <div ref={stage} className={'rf-stage'+(open?' entering':'')}>
        <div className="rf-front">
          <div className="rf-copy"><h1>Build locally.<br/><span>Know what works.</span></h1></div>
          <div className="rf-brand">Red<span>Forge</span></div>
          <p>Run, compare and test AI models on your own machine.</p>
        </div>
        <div className="rf-begin">
          <small>(For beginners to understand)</small>
          <h2>Why we need<br/>RedForge<span>.</span></h2>
          <p>A model can sound right and still be wrong. Open the laptop and pick a yellow window to see how.</p>
        </div>
        <button type="button" ref={laptop} disabled={!started} className="rf-laptop"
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
          <Suspense fallback={<p>Opening model city…</p>}><City/></Suspense>
          <div className="rf-demo-bar"><span>Demo · Select a yellow window</span>
            <button onClick={()=>setLeaving(true)}>Finish ×</button>
          </div>
          {leaving && <div className="rf-verdict" role="status">
            {['Models make mistakes.', 'RedForge helps you find them.'].map(line=>
              <div key={line} aria-label={line}>{Array.from(line,(letter,i)=>
                <span key={i} aria-hidden="true" style={{'--dx':Math.sin(i*43)*48+'vw','--dy':Math.cos(i*31)*49+'vh'} as React.CSSProperties}>{letter}</span>
              )}</div>)}
          </div>}
        </>}
      </dialog>
    </section>
  );
}
