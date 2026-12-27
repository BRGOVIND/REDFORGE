import { useEffect, useRef, type CSSProperties } from 'react';

const lines = ['Your model.', 'Your machine.', 'Your data.'];

export function Local() {
  const title = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const group = title.current!;
    if (location.hash === '#local' && window.scrollY === 0) {
      group.parentElement?.scrollIntoView({ behavior: 'instant' });
    }
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    const native = CSS.supports('animation-timeline: view()');
    let frame = 0;
    let visible = false;

    // Older browsers only measure the group while it is on screen.
    function update() {
      frame = 0;
      const { top, height } = group.getBoundingClientRect();
      const progress = (innerHeight - top) / (innerHeight + height);
      group.style.setProperty('--travel', String(Math.min(1, Math.max(0, progress))));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function sync() {
      if (!native && visible && motion.matches) {
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
        schedule();
      } else {
        window.removeEventListener('scroll', schedule);
        window.removeEventListener('resize', schedule);
        cancelAnimationFrame(frame);
        frame = 0;
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (entry.intersectionRatio >= .75) group.classList.add('entered');
      else if (!visible) group.classList.remove('entered');
      sync();
    }, {threshold:[0,.75]});
    observer.observe(group);
    motion.addEventListener('change', sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', sync);
      visible = false;
      sync();
    };
  }, []);

  return (
    <section id="local">
      <div ref={title} className="local-type">
        {lines.map((line, row) => (
          <h2 key={line} aria-label={line}>
            <span aria-hidden="true">
              {Array.from(line, (letter, i) => letter === ' ' ? ' ' : (
                <span key={i} style={{
                  '--delay': ((i * 7 + row * 5) % 13) * 44 + 'ms',
                } as CSSProperties}>{letter}</span>
              ))}
            </span>
          </h2>
        ))}
      </div>
      <p>The strict desktop profile runs locally with Ollama, LM Studio, llama.cpp or vLLM. Your projects and results stay on your machine.</p>
    </section>
  );
}
