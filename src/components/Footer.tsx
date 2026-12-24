import { SITE } from '../data/content';
import { useBugHunt } from '../game/BugHuntContext';
import { Catchable, FoundTag } from '../game/Catch';
import './Footer.css';

export function Footer() {
  const { isBugActive } = useBugHunt();
  // PLANTED BUG: tagline-drift — the footer copy contradicts the headline.
  const tagline = isBugActive('tagline-drift') ? 'Quality is rarely accidental.' : SITE.motto;

  return (
    <footer className="footer">
      <p className="footer__tagline">
        <Catchable bug="tagline-drift">{tagline}</Catchable> <FoundTag id="tagline-drift" />
      </p>
      <p className="footer__meta">
        <Catchable>
          © {new Date().getFullYear()} {SITE.owner}
        </Catchable>
        <a href="#top">Back to top</a>
      </p>
    </footer>
  );
}
