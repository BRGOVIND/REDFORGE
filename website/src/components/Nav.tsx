import { useEffect, useRef, useState, type RefObject } from 'react';
import { Download } from 'lucide-react';
import { Wordmark } from './marks';
import { cn } from '../lib/cn';

const LINKS = [
  { href: '#product-tour', label: 'Inside' },
  { href: '#how', label: 'Workflow' },
  { href: '#security', label: 'Security' },
  { href: '#capabilities', label: 'For you' },
  { href: '#local', label: 'Local' },
];

export function Nav({ visible, logoRef, onReplay }: { visible: boolean; logoRef: RefObject<HTMLDivElement>; onReplay: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const open = visible && (expanded || hovered || focused);
  const [scrolled, setScrolled] = useState(false);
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
    let wasScrolled = false;
    let previousActive = '';
    const compute = () => {
        raf = 0;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progressRef.current?.style.setProperty('transform', `scaleX(${.08 + .92 * (max > 0 ? Math.min(1,window.scrollY / max) : 0)})`);
        const next = window.scrollY > 40;
        if (next !== wasScrolled) {
          wasScrolled = next;
          setScrolled(next);
        }
        const section = !next ? '' : [...LINKS, { href: '#download', label: 'Download' }].reduce((current, link) => {
          const element = document.querySelector(link.href);
          return element && element.getBoundingClientRect().top <= 160 ? link.href : current;
        }, '');
        if (section !== previousActive) { previousActive = section; setActive(section); }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(compute); };
    compute();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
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
    </header>
  );
}
