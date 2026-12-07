import { profile } from '../data/projects';
import { Link, useRouter } from '../lib/router';
import { Clock, Magnetic, Scramble } from './ui';

export function Footer() {
  const { path } = useRouter();
  if (path === '/contato') return null;
  return (
    <footer className="scene footer" data-scene="Contato">
      <p className="footer__ask">Tem um sistema que precisa ficar de pé?</p>
      <Magnetic strength={0.15}>
        <Link to="/contato" label="Contato" className="footer__title" data-cursor="Oi!">
          Vamos conversar →
        </Link>
      </Magnetic>
      <div className="footer__row">
        <a href={`mailto:${profile.email}`}>
          <Scramble>{profile.email}</Scramble>
        </a>
        {profile.socials.map((s) => (
          <a key={s.label} href={s.href} target="_blank" rel="noreferrer">
            <Scramble>{s.label}</Scramble>
          </a>
        ))}
        <Clock />
        <span>© 2027 Victor Hugo Araujo</span>
      </div>
      <div className="footer__giant" aria-hidden="true">
        VITU
      </div>
    </footer>
  );
}
