import { useEffect, useRef, useState, type RefObject } from 'react';
import { Download, Moon, Sun } from 'lucide-react';
import { Wordmark } from './marks';
import { cn } from '../lib/cn';

const LINKS = [
  { href: '#product-tour', label: 'Inside' },
  { href: '#security', label: 'Security' },
  { href: '#how', label: 'Workflow' },
  { href: '#capabilities', label: 'For you' },
  { href: '#local', label: 'Local' },
];

export function Nav({ visible, logoRef, onReplay }: { visible: boolean; logoRef: RefObject<HTMLDivElement>; onReplay: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const open = visible && (expanded || hovered || focused);
  const [scrolled, setScrolled] = useState(false);
  const [pastIntro,setPastIntro] = useState(false);
  const [dark,setDark] = useState(()=>{
    try { return localStorage.getItem('rf-theme') !== 'light'; } catch { return true; }
  });
  useEffect(()=>{
    const theme = dark ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('rf-theme',theme); } catch { /* Storage is optional. */ }
  },[dark]);
  const [active, setActive] = useState('');
  const shell = useRef<HTMLDivElement>(null);
  const returnToCompass = useRef(false);
  const compassRef = useRef<HTMLButtonElement>(null);

  const progressRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open && returnToCompass.current) {
      returnToCompass.current = false;
      compassRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  useEffect(() => {
    if (!expanded) return;
    const frame = requestAnimationFrame(() => document.querySelector<HTMLAnchorElement>('#forge-desktop-links a')?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [expanded]);

  useEffect(() => {
    let raf = 0;
    let wasScrolled = false, past = false;
    let previousActive = '';
    const sections = [...LINKS, { href: '#download' }].map(({href}) => ({
      href, element: document.getElementById(href.slice(1))!, top: 0,
    }));
    let max = 0;
    function compute() {
      raf = 0;
      const y = window.scrollY;
      const progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      if (progressRef.current) progressRef.current.style.transform = 'scaleX(' + (.08 + .92 * progress) + ')';
      const pastFirst = y >= innerHeight - 1;
      if (pastFirst !== past) { past = pastFirst; setPastIntro(past); }
      const next = y > 40;
      if (next !== wasScrolled) {
        wasScrolled = next;
        setScrolled(next);
      }
      let section = '';
      if (next) for (const link of sections) {
        if (link.top > y + 160) break;
        section = link.href;
      }
      if (section !== previousActive) { previousActive = section; setActive(section); }
    }
    function measure() {
      max = document.documentElement.scrollHeight - innerHeight;
      for (const link of sections) link.top = link.element.getBoundingClientRect().top + scrollY;
      onScroll();
    }
    function onScroll() { if (!raf) raf = requestAnimationFrame(compute); }
    const resize = new ResizeObserver(measure);
    resize.observe(document.body);
    for (const link of sections) resize.observe(link.element);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      resize.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      cancelAnimationFrame(raf);
    };
  }, []);

  function close() {
    setHovered(false);
    setFocused(false);
    setExpanded(false);
  }

  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (!shell.current?.contains(event.target as Node)) close();
    };
    document.addEventListener('pointerdown', outside);
    window.addEventListener('scroll', close, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('scroll', close);
    };
  }, [open]);

  return (
    <header className={cn('forge-nav fixed inset-x-0 top-0', visible ? 'is-ready is-on-light' : 'is-forging')}>
      <div ref={shell} className={cn('thermo', scrolled && 'is-scrolled', open && 'is-expanded')}
        onPointerMove={e => { if (e.pointerType === 'mouse' && e.target === compassRef.current) setHovered(true); }}
        onPointerLeave={e => { if (e.pointerType === "mouse") setHovered(false); }}
        onFocusCapture={e => { if (e.target.matches('a:focus-visible')) setFocused(true); }}
        onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) close(); }}
        onKeyDown={e => {
          if (e.key === 'Escape') {
            e.preventDefault();
            returnToCompass.current = true;
            close();
          }
        }}>
        <button ref={compassRef} type="button" className="thermo-trigger focus-ring" aria-label="Expand navigation"
          aria-expanded={open} aria-controls="forge-desktop-links" onClick={() => setExpanded(true)} />
        <div className="thermo-glass" aria-hidden="true">
          <div className="thermo-scale"><span ref={progressRef} /></div>
        </div>
        <nav aria-label="Main navigation">
          <a href="#top" className="thermo-home focus-ring" aria-label="RedForge home" data-forge-home
            onClick={e => { e.preventDefault(); close(); e.currentTarget.blur(); onReplay(); }}>
            <div ref={logoRef} className="forge-nav-logo"><Wordmark /></div>
          </a>
          <div id="forge-desktop-links">
            {LINKS.map(link => (
              <a key={link.href} href={link.href} className="focus-ring" onClick={close}
                aria-current={active === link.href ? 'location' : undefined}>{link.label}</a>
            ))}
            <a href="#download" className="focus-ring" aria-label="Download" onClick={close}
              aria-current={active === '#download' ? 'location' : undefined}>
              <Download size={14} aria-hidden="true"/><span>Download</span>
            </a>
          </div>
        </nav>
      </div>
      {visible && pastIntro && (
        <button type="button" role="switch" className="theme-switch focus-ring"
          aria-label="Dark mode" aria-checked={dark} title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={()=>setDark(value=>!value)}>
          <span><Sun size={13} aria-hidden="true"/><Moon size={13} aria-hidden="true"/></span>
        </button>
      )}
    </header>
  );
}
