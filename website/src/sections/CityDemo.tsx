import { createElement } from 'react';
import '../city.js';
import '../city.css';

export default function CityDemo() {
  return createElement('rf-city', { 'aria-label': 'Model city' },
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
      <div className="rf-rooms" role="group" aria-label="Lit rooms with illustrative model failures"></div>
      <div className="rf-finding" role="status" aria-live="polite" hidden>
        <div className="rf-detail">
          <strong></strong>
          <p></p><small className="rf-test" />
        </div>
      </div>
      <div className="rf-rescue" aria-hidden="true" hidden>
        <div className="rf-beam" />
        <svg viewBox="0 0 160 60" fill="#201d24" stroke="#c3afb2">
          <path d="M25 14v12l35 12h40l35-12V14m-4 0v8l-35 6H64l-35-6v-8Z"/>
          {[27,133].map(x => <g key={x}>
            <ellipse cx={x} cy="11" rx="26" ry="4" fill="#ffafa440"/>
            <rect x={x-9} y="13" width="18" height="13" rx="4"/>
            <path d={`M${x-8} 20h16`} stroke="#ff423c" strokeWidth="3"/>
          </g>)}
          <path d="M45 21 59 15h42l14 6-8 20-16 4H69l-16-4Z"/>
          <path d="M52 27h56" stroke="#f43" strokeWidth="2"/>
          <text x="80" y="24" fontSize="9" textAnchor="middle" stroke="none" fill="white">REDFORGE</text>
          <circle cx="80" cy="43" r="10"/><circle cx="80" cy="44" r="6" fill="#ffedab"/>
        </svg>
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
