import { useState, type FocusEvent } from 'react';
import { EXPERIENCE } from '../data/content';
import { useBugHunt } from '../game/BugHuntContext';
import { Catchable, FoundTag, useMedia } from '../game/Catch';
import { ArrowRight, Plus } from './Icons';
import './Experience.css';

export const CONTACT_PREFILL_EVENT = 'portfolio:prefill-contact';
const CV_REQUEST = 'Hi Milica, I’d like to see your full CV. ';

export function Experience() {
  const { isBugActive, catchBug } = useBugHunt();
  const narrow = useMedia('(max-width: 900px)');
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const toggle = (id: string) => setOpen((prev) => ({ ...prev, [id]: !prev[id] }));
  const requestCv = () => window.dispatchEvent(new CustomEvent(CONTACT_PREFILL_EVENT, { detail: CV_REQUEST }));

  // PLANTED BUG: cv-focus — reaching the button by keyboard is how the missing outline is caught.
  const onCvFocus = (e: FocusEvent<HTMLAnchorElement>) => {
    if (isBugActive('cv-focus') && e.currentTarget.matches(':focus-visible')) catchBug('cv-focus');
  };

  return (
    <section id="experience" className="section" aria-labelledby="experience-title">
      <div className="section__head">
        <h2 id="experience-title" className="section__title">
          Experience
        </h2>
        <p className="section__intro">Three products, three kinds of risk.</p>
      </div>

      <ol className="exp-list">
        {EXPERIENCE.map((entry) => {
          const isOpen = Boolean(open[entry.id]);
          const bodyId = `exp-${entry.id}-details`;
          const isFireside = entry.id === 'fireside';
          // PLANTED BUG: card-offset — the Fireside heading is knocked off the shared grid.
          const drift = isFireside && isBugActive('card-offset') ? ' exp__head--drift' : '';
          // PLANTED BUG: tags-clip — tag rows stop wrapping and clip on narrower screens.
          const clip = isBugActive('tags-clip');

          return (
            <li key={entry.id} className={`exp ${isOpen ? 'is-open' : ''}`}>
              <div className="exp__row">
                <div className={`exp__head${drift}`}>
                  <h3 className="exp__title">
                    <Catchable bug={isFireside ? 'card-offset' : undefined}>{entry.title}</Catchable>{' '}
                    {isFireside && <FoundTag id="card-offset" />}
                  </h3>
                  <p className="exp__role">{entry.role}</p>
                </div>
                <div className="exp__summary">
                  <p className="exp__preview">{entry.preview}</p>
                  <div className="exp__tags">
                    <Catchable bug="tags-clip" showing={narrow && clip} className={`tags${clip ? ' tags--clip' : ''}`}>
                      {entry.tags.map((tag) => (
                        <span key={tag} className="tag">
                          {tag}
                        </span>
                      ))}
                    </Catchable>
                    {entry.id === 'fintech' && <FoundTag id="tags-clip" />}
                  </div>
                </div>
                <button
                  type="button"
                  className="exp__toggle"
                  aria-expanded={isOpen}
                  aria-controls={bodyId}
                  onClick={() => toggle(entry.id)}
                >
                  {isOpen ? 'Hide experience' : 'View experience'}
                  <Plus size={16} className="exp__plus" />
                </button>
              </div>
              <div id={bodyId} className="exp__body" hidden={!isOpen}>
                <ul className="exp__topics">
                  {entry.topics.map((topic) => (
                    <li key={topic}>{topic}</li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="exp-cv">
        <p>This is the short version. The full CV is one message away.</p>
        <span className="exp-cv__action">
          <a
            href="#contact"
            onClick={requestCv}
            onFocus={onCvFocus}
            className={`btn btn--red cv-btn${isBugActive('cv-focus') ? ' cv-btn--nofocus' : ''}`}
          >
            Request my full CV <ArrowRight />
          </a>
          <FoundTag id="cv-focus" />
        </span>
      </div>
    </section>
  );
}
