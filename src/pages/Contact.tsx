import { lazy, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { profile } from '../data/projects';
import type { ClipboardHandle, Field, Note } from '../components/Clipboard3D';
import { Lazy } from '../components/Lazy';
import { Magnetic, Scramble, SplitTitle } from '../components/ui';
import { useReveals } from '../lib/useReveals';

const Clipboard3D = lazy(() =>
  import('../components/Clipboard3D').then((m) => ({ default: m.Clipboard3D })),
);

export function Contact() {
  const root = useRef<HTMLDivElement>(null);
  const board = useRef<ClipboardHandle>(null);
  const inputs = {
    name: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    msg: useRef<HTMLTextAreaElement>(null),
  };
  const [values, setValues] = useState({ name: '', email: '', msg: '' });
  const [active, setActive] = useState<Field | null>(null);
  const [sent, setSent] = useState(false);
  useReveals(root);

  const note: Note = { ...values, active };

  const focus = (f: Field) => inputs[f].current?.focus();
  const focusNextEmpty = () => {
    const order: Field[] = ['name', 'email', 'msg'];
    focus(order.find((f) => !values[f]) ?? 'msg');
  };
  const enterNext = (next: Field) => (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      focus(next);
    }
  };

  // Sem servidor: a folha voa e o app de e-mail abre com a mensagem pronta.
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!values.name || !values.msg) {
      focusNextEmpty();
      return;
    }
    await board.current?.send();
    const body = `Nome: ${values.name}\nE-mail: ${values.email}\n\n${values.msg}`;
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent('Recado pelo portfólio')}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  const again = () => {
    setValues({ name: '', email: '', msg: '' });
    setSent(false);
    board.current?.reset();
  };

  const bind = (f: Field) => ({
    value: values[f],
    onChange: (ev: { target: { value: string } }) =>
      setValues((v) => ({ ...v, [f]: ev.target.value })),
    onFocus: () => setActive(f),
    onBlur: () => setActive((a) => (a === f ? null : a)),
  });

  return (
    <div ref={root}>
      <section className="scene contact" data-scene="Contato">
        <div className="contact__left">
          <h1 className="page-hero__title">
            <SplitTitle text="Me escreve" />
          </h1>
          <p className="contact__lead">
            Escreve o recado aqui. Quando enviar, o seu app de e-mail abre com tudo
            preenchido.
          </p>
          <a className="contact__mail" href={`mailto:${profile.email}`}>
            <Scramble>{profile.email}</Scramble>
          </a>
          <p className="contact__links">
            {profile.socials.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noreferrer">
                <Scramble>{s.label}</Scramble>
              </a>
            ))}
            <a href={profile.cv} target="_blank" rel="noreferrer">
              <Scramble>Currículo em PDF</Scramble>
            </a>
          </p>
        </div>

        <form className="contact__board" onSubmit={submit}>
          <Lazy
            loading={<div className="clip3d" />}
            failed={<div className="clip3d clip3d--off" />}
          >
            <Clipboard3D ref={board} note={note} onFieldClick={focus} />
          </Lazy>

          {/* Campos reais: ficam invisíveis, mas recebem o teclado e o leitor de tela. */}
          <div className="contact__fields">
            <label>
              <span>Seu nome</span>
              <input
                ref={inputs.name}
                name="name"
                autoComplete="name"
                required
                maxLength={40}
                onKeyDown={enterNext('email')}
                {...bind('name')}
              />
            </label>
            <label>
              <span>Seu e-mail</span>
              <input
                ref={inputs.email}
                name="email"
                type="email"
                autoComplete="email"
                maxLength={48}
                onKeyDown={enterNext('msg')}
                {...bind('email')}
              />
            </label>
            <label>
              <span>Mensagem</span>
              <textarea
                ref={inputs.msg}
                name="msg"
                required
                maxLength={600}
                {...bind('msg')}
              />
            </label>
          </div>

          <div className="contact__controls">
            <span className="muted contact__hint">
              Clique em De, E-mail ou Mensagem para escrever.
            </span>
            {sent ? (
              <button type="button" className="button" onClick={again}>
                <Scramble>Escrever outra</Scramble>
              </button>
            ) : (
              <Magnetic>
                <button className="button" type="submit">
                  <Scramble>Enviar</Scramble>
                </button>
              </Magnetic>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
