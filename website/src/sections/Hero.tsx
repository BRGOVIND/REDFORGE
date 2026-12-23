import { createElement } from 'react';
import '../city.js';
import '../city.css';

export function Hero({ started }: { started: boolean }) {
  return createElement('rf-city', { id: 'top', 'aria-hidden': !started },
    <>
      <div className="rf-photo" aria-hidden="true">
        <picture>
          <source media="(max-aspect-ratio: 4/5)" srcSet="/screens/towers-portrait.webp" />
          <img src="/screens/towers.webp" alt="" decoding="async" />
        </picture>
        <canvas className="rf-ascii" />
        <canvas className="rf-spill" />
      </div>
      <div className="rf-sky" aria-hidden="true" />
      <canvas aria-hidden="true" />
      <div className="rf-signs" aria-hidden="true" />
      <div className="rf-copy">
        <h1>Build locally.<br /><span>Know what works.</span></h1>
      </div>
      <div className="rf-rooms" role="group" aria-label="Lit rooms with illustrative model failures"></div>
      <div className="rf-finding" role="status" aria-live="polite" hidden>
        <div className="rf-detail">
          <strong></strong>
          <p></p>
        </div>
      </div>
      <div className="rf-controls">
        <button type="button" className="rf-hint"><i aria-hidden="true"></i><span>Hover to reveal a mistake</span></button>
        <div className="rf-step">
          <button type="button" aria-label="Previous failure">←</button>
          <output aria-live="off">– / 10</output>
          <button type="button" aria-label="Next failure">→</button>
        </div>
      </div>
    </>
  );
}
