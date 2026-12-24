import { SITE } from '../data/content';
import { useBugHunt } from '../game/BugHuntContext';
import { FoundTag } from '../game/Catch';
import './Header.css';

export function Header() {
  const { isBugActive, catchBug } = useBugHunt();
  // PLANTED BUG: nav-anchor — the Mindset link points at the Toolkit section.
  const mindsetBroken = isBugActive('nav-anchor');

  return (
    <header className="header">
      <div className="header__inner">
      <a className="header__name" href="#top">
        {SITE.owner}
      </a>
      <nav aria-label="Main" className="header__nav">
        <a href="#experience">Experience</a>
        <span className="header__item">
          <a href={mindsetBroken ? '#toolkit' : '#mindset'} onClick={() => mindsetBroken && catchBug('nav-anchor')}>
            Mindset
          </a>
          <FoundTag id="nav-anchor" />
        </span>
        <a href="#toolkit">Toolkit</a>
        <a href="#contact">Contact</a>
      </nav>
      </div>
    </header>
  );
}
