import { useState } from 'react';
import { ABOUT_ME, MINDSET } from '../data/content';
import { Plus } from './Icons';
import './Mindset.css';

export function Mindset() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section id="mindset" className="section" aria-labelledby="mindset-title">
      <div className="section__head">
        <h2 id="mindset-title" className="section__title">
          Mindset
        </h2>
        <p className="section__intro">The person behind the bug reports.</p>
      </div>
      <ul className="about">
        {ABOUT_ME.map((item) => (
          <li key={item.title} className="about__item">
            <h3 className="about__title">{item.title}</h3>
            <p className="about__text">{item.text}</p>
          </li>
        ))}
      </ul>
      <h3 className="mind__heading">How I think about quality</h3>
      <ol className="mind">
        {MINDSET.map((item, index) => {
          const isOpen = open === index;
          const detailId = `mind-detail-${index}`;
          return (
            <li key={item.statement} className={`mind__item ${isOpen ? 'is-open' : ''}`}>
              <button
                type="button"
                className="mind__button"
                aria-expanded={isOpen}
                aria-controls={detailId}
                onClick={() => setOpen(isOpen ? null : index)}
              >
                <span className="mind__statement">{item.statement}</span>
                <Plus size={24} className="mind__icon" />
              </button>
              <p id={detailId} className="mind__detail" hidden={!isOpen}>
                {item.detail}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
