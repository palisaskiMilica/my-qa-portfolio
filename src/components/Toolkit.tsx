import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { SKILLS, SKILL_FILTERS, type SkillId } from '../data/content';
import { CURRENCIES, convert, type Currency, type FxResponse } from '../data/fx';
import { useBugHunt } from '../game/BugHuntContext';
import { Catchable, FoundTag } from '../game/Catch';
import { Send } from './Icons';
import './Toolkit.css';

type Filter = SkillId | 'all' | null;

function SkillBrowser() {
  const { isBugActive, catchBug } = useBugHunt();
  // null = no filter applied (everything visible)
  const [filter, setFilter] = useState<Filter>(null);

  const choose = (id: SkillId | 'all') => {
    if (id !== 'all') return setFilter(id);
    // PLANTED BUG: filter-all — stores 'all' as a filter value that no skill matches.
    if (isBugActive('filter-all')) {
      setFilter('all');
      catchBug('filter-all');
    } else {
      setFilter(null);
    }
  };

  const visible = filter === null ? SKILLS : SKILLS.filter((skill) => skill.id === filter);
  const isPressed = (id: SkillId | 'all') => (id === 'all' ? filter === null || filter === 'all' : filter === id);

  return (
    <div className="skills">
      <div className="chips-row">
        <div className="chips" role="group" aria-label="Filter skills">
          {SKILL_FILTERS.map((f) => (
            <button key={f.id} type="button" className="chip" aria-pressed={isPressed(f.id)} onClick={() => choose(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
        <FoundTag id="filter-all" />
      </div>
      <p className="visually-hidden" aria-live="polite">
        Showing {visible.length} of {SKILLS.length} areas
      </p>
      {visible.length === 0 ? (
        <p className="skills__empty">No skills match this filter.</p>
      ) : (
        <ul className="skills__list">
          {visible.map((skill) => (
            <li key={skill.id} className="skill">
              <h3 className="skill__name">
                <Catchable>{skill.name}</Catchable>
              </h3>
              <p className="skill__summary">{skill.summary}</p>
              {skill.tech.length > 0 && (
                <ul className="tags" aria-label={`${skill.name} tools`}>
                  {skill.tech.map((tech) => (
                    <li key={tech} className="tag">
                      {tech}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Quick-fill amounts: both limits, just under the maximum, and an ordinary value. */
const SAMPLE_AMOUNTS = ['0.01', '250.00', '9,999.99', '10,000.00'];

interface Exchange {
  response: FxResponse;
  ms: number;
}

function ApiTester() {
  const { isBugActive, catchBug } = useBugHunt();
  const uid = useId();
  const [amount, setAmount] = useState('250.00');
  const [from, setFrom] = useState<Currency>('EUR');
  const [to, setTo] = useState<Currency>('USD');
  const [pending, setPending] = useState(false);
  const [exchange, setExchange] = useState<Exchange | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    timer.current = window.setTimeout(() => {
      // PLANTED BUG: amount-limit — the documented maximum is treated as exclusive.
      const buggy = isBugActive('amount-limit');
      const response = convert(amount, from, to, { maxInclusive: !buggy });
      if (buggy && response.status !== 200 && convert(amount, from, to, { maxInclusive: true }).status === 200) {
        catchBug('amount-limit');
      }
      setExchange({ response, ms: 80 + ((amount.length * 17) % 60) });
      setPending(false);
    }, 450);
  };

  const status = exchange?.response.status;
  const statusText = status === 200 ? 'OK' : status === 400 ? 'Bad Request' : 'Unprocessable Entity';

  return (
    <div className="api">
      <div className="api__head">
        <h3 className="api__title">Try it: a currency conversion API</h3>
        <p className="api__note">Simulated in your browser with sample rates. No real system is called.</p>
      </div>
      <div className="api__panes">
        <form className="api__req" onSubmit={send} noValidate aria-label="Request">
          <p className="api__line">
            <span className="api__method">POST</span> /v1/fx/convert
          </p>
          <div className="field">
            <label htmlFor={`${uid}-amount`}>Amount</label>
            <input
              id={`${uid}-amount`}
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-describedby={`${uid}-amount-hint`}
            />
            <p id={`${uid}-amount-hint`} className="field__hint">
              Accepted: 0.01 to 10,000.00, up to 2 decimals
            </p>
            <div className="api__try" role="group" aria-label="Try an amount">
              <span aria-hidden="true">Try:</span>
              {SAMPLE_AMOUNTS.map((sample) => (
                <button key={sample} type="button" className="chip chip--small" onClick={() => setAmount(sample)}>
                  {sample}
                </button>
              ))}
            </div>
          </div>
          <div className="api__pair">
            <div className="field">
              <label htmlFor={`${uid}-from`}>From</label>
              <select id={`${uid}-from`} value={from} onChange={(e) => setFrom(e.target.value as Currency)}>
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor={`${uid}-to`}>To</label>
              <select id={`${uid}-to`} value={to} onChange={(e) => setTo(e.target.value as Currency)}>
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn--red btn--small" disabled={pending}>
            <Send size={15} /> {pending ? 'Sending...' : 'Send request'}
          </button>
        </form>
        <div className="api__res" aria-live="polite" aria-busy={pending}>
          {exchange ? (
            <>
              <p className="api__line">
                <span className={`api__status ${status === 200 ? 'is-ok' : 'is-err'}`}>
                  {status} {statusText}
                </span>
                <FoundTag id="amount-limit" />
                <span className="api__ms">{exchange.ms} ms</span>
              </p>
              <pre className="api__json">
                <code>{JSON.stringify(exchange.response.body, null, 2)}</code>
              </pre>
            </>
          ) : (
            <p className="api__empty">{pending ? 'Waiting for the response...' : 'Send a request to see the response.'}</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function Toolkit() {
  return (
    <section id="toolkit" className="section" aria-labelledby="toolkit-title">
      <div className="section__head">
        <h2 id="toolkit-title" className="section__title">
          Toolkit
        </h2>
        <p className="section__intro">Tools matter less than judgement, but here is what I reach for.</p>
      </div>
      <SkillBrowser />
      <ApiTester />
    </section>
  );
}
