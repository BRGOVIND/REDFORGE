import { usePinProgress } from '../motion/useScrollProgress';

const lines = ['Your model.', 'Your machine.', 'Your data.'];

// Only rerender at the original three lighting cues and the copy reveal.
function cue(progress: number) {
  if (progress >= (2-.15)/3) return 3;
  if (progress > .6) return 2;
  return progress >= (1-.15)/3 ? 1 : 0;
}

export function Local() {
  const [ref, stage] = usePinProgress<HTMLElement>(cue);
  const active = stage === 3 ? 2 : Math.min(stage, 1);

  return (
    <section id="local" ref={ref}>
      <div>
        {lines.map((line, i) => (
          <h2 key={line} className={i === active ? 'current' : i > active ? 'upcoming' : undefined}>
            {line}
          </h2>
        ))}
        <p className={stage >= 2 ? 'revealed' : undefined}>
          The strict desktop profile runs locally with Ollama, LM Studio, llama.cpp or vLLM. Your projects and results stay on your machine.
        </p>
      </div>
    </section>
  );
}
