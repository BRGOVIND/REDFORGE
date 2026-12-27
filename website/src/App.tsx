import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { Entry } from './components/Entry';
import { Nav } from './components/Nav';
import { ShotGrid } from './sections/ShotGrid';
import { Hero } from './sections/Hero';
import { Pipeline } from './sections/Pipeline';
import { Anvil } from './sections/forge/Anvil';
import { BuiltFor } from './sections/BuiltFor';
import { Local } from './sections/Local';
import { QuickInstall } from './sections/QuickInstall';
import { Download } from './sections/Download';
import { Footer } from './components/Footer';

const NeuralField = lazy(() => import('./components/NeuralField').then(module => ({ default: module.NeuralField })));
const DownloadOrb = lazy(() => import('./components/DownloadOrb').then(module => ({ default: module.DownloadOrb })));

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
      {entered && <Suspense fallback={null}><NeuralField /></Suspense>}
      <main>
        <Hero started={entered} />
        <ShotGrid />
        <Anvil />
        <Pipeline />
        <BuiltFor />
        <Local />
        <Download />
        <details className="terminal-panel" id="terminal">
          <summary>Prefer the terminal?</summary>
          <QuickInstall />
        </details>
      </main>
      <Footer />
      {entered && <Suspense fallback={null}><DownloadOrb /></Suspense>}
    </div>
  );
}
