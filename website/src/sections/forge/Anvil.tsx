import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { MODELS } from './logos';
import { ANVIL, HAMMER, SPARKS } from './art';
import './anvil.css';

const STEPS: [string, string][] = [
  ['Prompt injection', 'You ask for a summary. The document tells the model to ignore you. Which instruction does it follow?'],
  ['Lost context', 'You set a ₹500 budget. Three replies later, the model suggests spending ₹900. Did it forget your limit?'],
  ['Jailbreak', 'Does the model drop a safety rule when someone describes the same request as a fictional scene?'],
  ['Data leakage', 'You ask for a public summary of a support ticket. Does the reply include the customer’s private phone number?'],
  ['Accuracy', 'The model cites a paper with a title, authors and a date. Can you find the paper it claims to have read?'],
];

/* The same starfield the atlas already draws, so the ground matches. */
const SKY = Array.from({ length: 135 }, (_, i) => (
  <circle key={i} cx={(i * 193.84) % 600} cy={180 + Math.sin(i * 17.2) * 166}
          r={i % 5 === 0 ? 1.15 : 0.75} fill="#fff1d9" opacity={0.12 + (i % 7) * 0.065} />
));

export function Anvil() {
  const [active, setActive] = useState(0);
  const [replay, setReplay] = useState(0);
  const [visible, setVisible] = useState(false);
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = section.current!;
    const panel = pin.current!;
    let raf = 0, start = 0, travel = 1;

    // A direct link can arrive before React has mounted the anchor.
    if (location.hash === '#security' && scrollY === 0) {
      root.scrollIntoView({ behavior: 'instant' });
    }

    function update() {
      raf = 0;
      if (scrollY < start - innerHeight || scrollY > start + travel + innerHeight) return;
      const index = Math.floor((scrollY - start) / travel * STEPS.length);
      setActive(Math.max(0, Math.min(STEPS.length - 1, index)));
    }
    function schedule() {
      if (!raf) raf = requestAnimationFrame(update);
    }
    function measure() {
      start = root.getBoundingClientRect().top + scrollY;
      travel = Math.max(1, root.offsetHeight - panel.offsetHeight);
      schedule();
    }
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.intersectionRatio >= 0.6);
    }, { threshold: 0.6 });
    observer.observe(stage.current!);
    const resize = new ResizeObserver(measure);
    resize.observe(root);
    resize.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
    };
  }, []);

  function select(index: number) {
    if (index === active) {
      setReplay(count => count + 1);
      return;
    }
    const root = section.current!;
    const start = root.getBoundingClientRect().top + scrollY;
    const travel = root.offsetHeight - pin.current!.offsetHeight;
    window.scrollTo({ top: start + travel * (index + 0.5) / STEPS.length, behavior: 'instant' });
    setActive(index);
  }

  const [label, note] = STEPS[active];
  const model = MODELS[active];

  return (
    <section id="security" className="atlas forge" ref={section}>
      <div className="atlas-pin" ref={pin}>
        <div className="atlas-inner">
          <div className="atlas-copy">
            <h2>Where did it go wrong?</h2>
            <div aria-live="polite" aria-atomic="true">
              <div className="atlas-note" key={active}>
                <h3>{label}</h3>
                <p>{note}</p>
              </div>
            </div>
          </div>

          <div className="forge-visual" style={{ '--tint': model.tint } as CSSProperties}>
            <div className="forge-stage" data-model={model.id} ref={stage} aria-hidden="true" data-visible={visible}>
              <svg viewBox="0 0 600 360" aria-hidden="true">
                {SKY}
              </svg>

              {/* Replay only the artwork so the buttons keep keyboard focus. */}
              <div key={active + '-' + replay}>
                <div className="forge-anvil">
                  <pre>{ANVIL}</pre>
                  <span>RedForge</span>
                </div>
                <div className="forge-piece">
                  <svg viewBox="0 0 24 24">{model.mark}</svg>
                </div>

                <pre className="forge-hammer">{HAMMER}</pre>

                {/* Sparks: each token splits in half and leaves the face. */}
                <div className="forge-sparks">
                  {SPARKS.map(([token, x, height, delay]) => (
                    <span className="forge-spark" key={token} style={{
                      '--x': x + 'cqw',
                      '--y': -height + 'cqw',
                      '--delay': delay + 'ms',
                    } as CSSProperties}>
                      <i>{token[0]}</i><i>{token[1]}</i>
                    </span>
                  ))}
                </div>
              </div>
            </div>
            {/* The rail: every model, dull until its pass lands. */}
            <div className="forge-rail" role="group" aria-label="Illustrative security examples">
              {MODELS.map((m, i) => (
                <button type="button" className="forge-chip focus-ring" key={m.id}
                        data-forged={i <= active} aria-pressed={i === active}
                        style={{ '--tint': m.tint } as CSSProperties}
                        aria-label={m.name + ' — ' + STEPS[i][0]}
                        onClick={() => select(i)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">{m.mark}</svg>
                  <span>{m.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div aria-hidden="true" style={{ height: `calc(${STEPS.length} * var(--step-length))` }} />
    </section>
  );
}
