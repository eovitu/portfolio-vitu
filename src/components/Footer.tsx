import { profile } from '../data/projects';
import { Link } from '../lib/router';
import { useRouter } from '../lib/useRouter';
import { Clock, Magnetic, Scramble } from './ui';

const year = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
});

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
      <nav className="footer__row" aria-label="Contato e redes">
        <a href={`mailto:${profile.email}`}>
          <Scramble>{profile.email}</Scramble>
        </a>
        {profile.socials.map((s) => (
          <a key={s.label} href={s.href} target="_blank" rel="noreferrer">
            <Scramble>{s.label}</Scramble>
          </a>
        ))}
        <a href={profile.cv} target="_blank" rel="noreferrer">
          <Scramble>Currículo em PDF</Scramble>
        </a>
      </nav>
      <p className="footer__meta mono">
        <Clock />
        <span>
          © {year.format(new Date())} {profile.name} (eovitu)
        </span>
      </p>
      <div className="footer__giant" aria-hidden="true">
        VITU
      </div>
    </footer>
  );
}
