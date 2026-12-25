import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { CONTACT } from '../data/content';
import { useBugHunt } from '../game/BugHuntContext';
import { Catchable, FoundTag } from '../game/Catch';
import { CONTACT_PREFILL_EVENT } from './Experience';
import { ArrowUpRight, Check } from './Icons';
import './Contact.css';

type Field = 'name' | 'email' | 'message';
type Errors = Partial<Record<Field, string>>;
/**
 * invalid: honest validation error · fake: the planted "sent" message ·
 * badEmail: "sent" for an address the email bug let through ·
 * hunt: valid, but not sent because the hunt is on · sent / error: result of a real send
 */
type Status = 'idle' | 'invalid' | 'fake' | 'badEmail' | 'hunt' | 'sending' | 'sent' | 'error';

const EMPTY: Record<Field, string> = { name: '', email: '', message: '' };
const SEND_URL = 'https://api.web3forms.com/submit';
const SEND_TIMEOUT = 15_000;
// Public by design: Web3Forms keys are meant to be used in the browser.
const ACCESS_KEY: string | undefined = import.meta.env.VITE_WEB3FORMS_KEY;

/** Sends the note to the inbox. False for any failure, including a missing key. */
async function sendNote({ name, email, message }: Record<Field, string>): Promise<boolean> {
  if (!ACCESS_KEY) return false;
  const abort = new AbortController();
  const timer = window.setTimeout(() => abort.abort(), SEND_TIMEOUT);
  try {
    const response = await fetch(SEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: ACCESS_KEY,
        subject: `Portfolio message from ${name}`,
        from_name: 'Portfolio',
        name,
        email,
        message,
        botcheck: '',
      }),
      signal: abort.signal,
    });
    const result: unknown = await response.json();
    return typeof result === 'object' && result !== null && (result as { success?: unknown }).success === true;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

const EMAIL_STRICT = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// PLANTED BUG: email-tld — accepts addresses with no domain ending ("name@company").
const EMAIL_LOOSE = /^[^\s@]+@[^\s@]+$/;

function ContactForm() {
  const { hunting, complete, isBugActive, catchBug } = useBugHunt();
  // A finished hunt is over: the form must work for real then, not least for "Let's talk".
  const huntRunning = hunting && !complete;
  const uid = useId();
  const [values, setValues] = useState<Record<Field, string>>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>('idle');
  const trap = useRef<HTMLInputElement>(null);
  const showFake = hunting && isBugActive('false-success');
  const refs = {
    name: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    message: useRef<HTMLTextAreaElement>(null),
  };

  useEffect(() => {
    const onPrefill = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      setValues((v) => (v.message.trim() ? v : { ...v, message: text }));
      // Let the in-page jump finish before moving focus into the form.
      window.setTimeout(() => refs.name.current?.focus({ preventScroll: true }), 450);
    };
    window.addEventListener(CONTACT_PREFILL_EVENT, onPrefill);
    return () => window.removeEventListener(CONTACT_PREFILL_EVENT, onPrefill);
  }, [refs.name]);

  const validate = (): Errors => {
    const next: Errors = {};
    // Only during the hunt: real visitors always get the strict check.
    const emailPattern = huntRunning && isBugActive('email-tld') ? EMAIL_LOOSE : EMAIL_STRICT;
    if (!values.name.trim()) next.name = 'Please enter your name.';
    if (!values.email.trim()) next.email = 'Please enter your email.';
    else if (!emailPattern.test(values.email.trim())) next.email = 'Please enter a valid email address.';
    if (values.message.trim().length < 10) next.message = 'Please write at least 10 characters.';
    return next;
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === 'sending') return;
    const next = validate();
    setErrors(next);
    const email = values.email.trim();
    const badEmailAccepted = huntRunning && isBugActive('email-tld') && !next.email && !EMAIL_STRICT.test(email);
    if (badEmailAccepted) catchBug('email-tld');
    const firstInvalid = (['name', 'email', 'message'] as Field[]).find((f) => next[f]);
    if (firstInvalid) {
      // PLANTED BUG: false-success — success message shown although validation failed. Only during the hunt.
      setStatus(huntRunning && isBugActive('false-success') ? 'fake' : 'invalid');
      refs[firstInvalid].current?.focus();
      return;
    }
    if (huntRunning) {
      // PLANTED BUG: email-tld — claims success for an address that can't receive mail. Nothing is sent.
      setStatus(badEmailAccepted ? 'badEmail' : 'hunt');
      return;
    }
    // Spam trap: only a bot ticks the hidden box. Look successful, send nothing.
    const isBot = trap.current?.checked === true;
    if (!isBot) {
      setStatus('sending');
      const sent = await sendNote({ name: values.name.trim(), email, message: values.message.trim() });
      if (!sent) {
        setStatus('error');
        return;
      }
    }
    if (trap.current) trap.current.checked = false;
    setValues(EMPTY);
    setStatus('sent');
  };

  const update = (field: Field, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((err) => ({ ...err, [field]: undefined }));
  };

  const fieldProps = (field: Field) => ({
    id: `${uid}-${field}`,
    value: values[field],
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `${uid}-${field}-error` : undefined,
  });

  return (
    <form className="contact-form" onSubmit={submit} noValidate aria-label="Leave a note">
      <div className={`field ${errors.name ? 'has-error' : ''}`}>
        <label htmlFor={`${uid}-name`}>Name</label>
        <input {...fieldProps('name')} ref={refs.name} autoComplete="name" onChange={(e) => update('name', e.target.value)} />
        {errors.name && <p id={`${uid}-name-error`} className="field__error">{errors.name}</p>}
      </div>
      <div className={`field ${errors.email ? 'has-error' : ''}`}>
        <label htmlFor={`${uid}-email`}>
          Email <FoundTag id="email-tld" />
        </label>
        <input {...fieldProps('email')} ref={refs.email} type="email" autoComplete="email" onChange={(e) => update('email', e.target.value)} />
        {errors.email && <p id={`${uid}-email-error`} className="field__error">{errors.email}</p>}
      </div>
      <div className={`field ${errors.message ? 'has-error' : ''}`}>
        <label htmlFor={`${uid}-message`}>Message</label>
        <textarea {...fieldProps('message')} ref={refs.message} rows={5} onChange={(e) => update('message', e.target.value)} />
        {errors.message && <p id={`${uid}-message-error`} className="field__error">{errors.message}</p>}
      </div>

      <div className="contact-form__foot">
        <button type="submit" className="btn btn--primary" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending...' : 'Send note'}
        </button>
        <p className="field__hint">Goes straight to my inbox.</p>
      </div>
      <input
        ref={trap}
        type="checkbox"
        name="botcheck"
        className="visually-hidden"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />

      <div aria-live="polite" className="contact-form__status">
        {/* A fake message left on screen turns honest as soon as the hunt is paused or the fixes ship. */}
        {(status === 'invalid' || (status === 'fake' && !showFake)) && (
          <p className="notice notice--error">Please fix the highlighted fields.</p>
        )}
        {status === 'fake' && showFake && (
          // PLANTED BUG: false-success — the misleading message itself.
          <p className="notice notice--ok">
            <Check size={16} />
            <Catchable bug="false-success">Message sent successfully.</Catchable> <FoundTag id="false-success" />
          </p>
        )}
        {status === 'badEmail' && hunting && isBugActive('email-tld') && (
          <p className="notice notice--ok">
            <Check size={16} />
            <span>Message sent successfully.</span>
          </p>
        )}
        {status === 'hunt' && hunting && (
          <p className="notice notice--ok">
            <Check size={16} />
            <span>
              Looks good! You’re in the bug hunt, so this test wasn’t sent. Pause the hunt to send it for real.
            </span>
          </p>
        )}
        {status === 'sent' && (
          <p className="notice notice--ok">
            <Check size={16} />
            <span>Thanks, your message is on its way. I’ll reply within a day or two.</span>
          </p>
        )}
        {status === 'error' && (
          <p className="notice notice--error">
            <span>
              Couldn’t send right now. Please email me at{' '}
              <a href={`mailto:${CONTACT.email.address}`}>{CONTACT.email.address}</a>.
            </span>
          </p>
        )}
      </div>
    </form>
  );
}

export function Contact() {
  return (
    <section id="contact" className="section contact" aria-labelledby="contact-title">
      <h2 id="contact-title" className="contact__title">
        <Catchable>Found something interesting?</Catchable>
        <span>Let’s talk.</span>
      </h2>
      <div className="contact__grid">
        <ul className="contact__links">
          <li>
            <a href={CONTACT.linkedin.href} target="_blank" rel="noreferrer">
              <span className="contact__kind">LinkedIn</span>
              <span className="contact__value">{CONTACT.linkedin.label}</span>
              <ArrowUpRight />
            </a>
          </li>
          <li>
            <a href={CONTACT.github.href} target="_blank" rel="noreferrer">
              <span className="contact__kind">GitHub</span>
              <span className="contact__value">{CONTACT.github.label}</span>
              <ArrowUpRight />
            </a>
          </li>
          <li>
            <a href={`mailto:${CONTACT.email.address}`}>
              <span className="contact__kind">Email</span>
              <span className="contact__value">{CONTACT.email.address}</span>
              <ArrowUpRight />
            </a>
          </li>
        </ul>
        <ContactForm />
      </div>
    </section>
  );
}
