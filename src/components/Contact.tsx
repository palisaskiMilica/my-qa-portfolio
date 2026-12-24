import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { CONTACT } from '../data/content';
import { useBugHunt } from '../game/BugHuntContext';
import { Catchable, FoundTag } from '../game/Catch';
import { CONTACT_PREFILL_EVENT } from './Experience';
import { ArrowUpRight, Check } from './Icons';
import './Contact.css';

type Field = 'name' | 'email' | 'message';
type Errors = Partial<Record<Field, string>>;

const EMAIL_STRICT = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// PLANTED BUG: email-tld — accepts addresses with no domain ending ("name@company").
const EMAIL_LOOSE = /^[^\s@]+@[^\s@]+$/;

function ContactForm() {
  const { isBugActive, catchBug } = useBugHunt();
  const uid = useId();
  const [values, setValues] = useState<Record<Field, string>>({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<'idle' | 'invalid' | 'done'>('idle');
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
    const emailPattern = isBugActive('email-tld') ? EMAIL_LOOSE : EMAIL_STRICT;
    if (!values.name.trim()) next.name = 'Please enter your name.';
    if (!values.email.trim()) next.email = 'Please enter your email.';
    else if (!emailPattern.test(values.email.trim())) next.email = 'Please enter a valid email address.';
    if (values.message.trim().length < 10) next.message = 'Please write at least 10 characters.';
    return next;
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    const email = values.email.trim();
    if (isBugActive('email-tld') && !next.email && !EMAIL_STRICT.test(email)) catchBug('email-tld');
    const firstInvalid = (['name', 'email', 'message'] as Field[]).find((f) => next[f]);
    if (firstInvalid) {
      setStatus('invalid');
      refs[firstInvalid].current?.focus();
      return;
    }
    setStatus('done');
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
        <button type="submit" className="btn btn--primary">Send note</button>
        <p className="field__hint">Demo form — nothing is sent anywhere.</p>
      </div>

      <div aria-live="polite" className="contact-form__status">
        {status === 'invalid' && !isBugActive('false-success') && (
          <p className="notice notice--error">Please fix the highlighted fields.</p>
        )}
        {status === 'invalid' && isBugActive('false-success') && (
          // PLANTED BUG: false-success — success message shown although validation failed.
          <p className="notice notice--ok">
            <Check size={16} />
            <Catchable bug="false-success">Message sent successfully.</Catchable> <FoundTag id="false-success" />
          </p>
        )}
        {status === 'done' && (
          <p className="notice notice--ok">
            <Check size={16} /> Looks good. This demo doesn’t send messages, so please email me at{' '}
            {CONTACT.email.address} instead.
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
