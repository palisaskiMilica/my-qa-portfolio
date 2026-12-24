import { useEffect } from 'react';
import { BugHuntProvider, useBugHunt } from './game/BugHuntContext';
import { AllClearDialog } from './game/AllClearDialog';
import { HuntBar } from './game/HuntBar';
import { RunningBug } from './game/RunningBug';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Experience } from './components/Experience';
import { Mindset } from './components/Mindset';
import { Toolkit } from './components/Toolkit';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';

/** A crosshair cursor while the hunt is on. */
function HuntCursor() {
  const { hunting, complete } = useBugHunt();
  useEffect(() => {
    document.body.classList.toggle('is-hunting', hunting && !complete);
  }, [hunting, complete]);
  return null;
}

export default function App() {
  return (
    <BugHuntProvider>
      <HuntCursor />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Experience />
        <Mindset />
        <Toolkit />
        <Contact />
      </main>
      <Footer />
      <HuntBar />
      <AllClearDialog />
      <RunningBug />
    </BugHuntProvider>
  );
}
