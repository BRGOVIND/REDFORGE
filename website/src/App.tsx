import { useCallback, useRef, useState } from 'react';
import { Entry } from './components/Entry';
import { Nav } from './components/Nav';
import { ShotGrid } from './sections/ShotGrid';
import { Hero } from './sections/Hero';
import { Pipeline } from './sections/Pipeline';
import { AttackViz } from './sections/AttackViz';
import { BuiltFor } from './sections/BuiltFor';
import { Local } from './sections/Local';
import { QuickInstall } from './sections/QuickInstall';
import { Download } from './sections/Download';
import { Footer } from './components/Footer';
import { PageMotion } from './components/PageMotion';
import { DownloadOrb } from './components/DownloadOrb';
import { ForgeCursor } from './components/ForgeCursor';

export default function App() {
  const [entered, setEntered] = useState(false);
  const logoRef = useRef<HTMLDivElement>(null);
  const finishEntry = useCallback(() => setEntered(true), []);

  const replayEntry = () => {
    history.replaceState(null, "", location.pathname + location.search);
    window.scrollTo({ top: 0, behavior: "instant" });
    setEntered(false);
  };

  return (
    <div className="grain landing-night relative min-h-screen">
      <Nav visible={entered} logoRef={logoRef} onReplay={replayEntry} />
      {!entered && <Entry logoRef={logoRef} onDone={finishEntry} />}
      <main>
        <Hero started={entered} />
        <ShotGrid />
        <Pipeline />
        <AttackViz />
        <BuiltFor />
        <Local />
        <Download />
        <details className="terminal-panel" id="terminal">
          <summary>Prefer the terminal?</summary>
          <QuickInstall />
        </details>
      </main>
      <Footer />
      <PageMotion />
      {entered && <DownloadOrb />}
      <ForgeCursor />
    </div>
  );
}
