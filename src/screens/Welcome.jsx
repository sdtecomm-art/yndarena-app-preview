import { useState } from 'react';
import { useStore } from '../store.jsx';
import { cleanPerson, AvatarPicker } from '../pals.jsx';
import { Button, Sprig } from '../ui.jsx';

const BENEFITS = [
  { title: 'Care that stays with you', text: 'Know when and how to care for your board, with guidance and timely reminders.' },
  { title: 'Gatherings, organized', text: 'Share one list and everyone picks what they’ll bring. Guests don’t need the app.' },
  { title: 'Thoughtful gifts, right on time', text: 'Keep special dates close, with reminders to help you plan your next gift.' },
];

export default function Welcome({ onDone }) {
  const { homeNo, updateUser } = useStore();
  const [first, setFirst] = useState('');
  const [family, setFamily] = useState('');
  const [avatar, setAvatar] = useState(null);
  const done = () => { updateUser((u) => { u.welcomed = true; if (cleanPerson(first)) u.firstName = cleanPerson(first); if (cleanPerson(family)) u.family = cleanPerson(family); if (avatar) u.avatar = avatar; }); onDone?.(); };
  return (
    <div className="auth">
      <div className="light-window" />
      <div className="auth-inner" style={{ position: 'relative' }}>
        <div className="trio" style={{ marginTop: 18 }}>
          <Sprig className="sprout" /><Sprig className="sprout" /><Sprig className="sprout" />
        </div>
        <h1 style={{ marginTop: 22 }}>Welcome to Home No.&nbsp;{homeNo}.</h1>
        <p className="quote" style={{ marginTop: 10, color: 'var(--c-brown)' }}>Let’s make memories.</p>
        <div style={{ marginTop: 22 }}>
          <div className="kicker" style={{ marginBottom: 6 }}>Included in your Home</div>
          {BENEFITS.map((b, i) => (
            <div className="welcome-benefit" key={b.title} style={{ animationDelay: `${0.3 + i * 0.18}s` }}>
              <span className="num">0{i + 1}</span>
              <div>
                <h3>{b.title}</h3>
                <p>{b.text}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="welcome-names">
          <div className="kicker" style={{ marginBottom: 2 }}>Make it yours</div>
          <p className="small" style={{ margin: 0 }}>Pick your Home’s picture</p>
          <AvatarPicker value={avatar} onChange={setAvatar} />
          <input className="input" value={first} maxLength={20} placeholder="Your first name" aria-label="Your first name" autoComplete="given-name" onChange={(e) => setFirst(e.target.value)} />
          <input className="input" value={family} maxLength={20} placeholder="Family name, for The ___ Kitchen" aria-label="Family name" autoComplete="family-name" onChange={(e) => setFamily(e.target.value)} />
          {cleanPerson(family) && <p className="small" style={{ marginTop: 6 }}>The {cleanPerson(family)} Kitchen · No. {homeNo}</p>}
        </div>
        <div style={{ marginTop: 'auto', paddingTop: 20 }}>
          <Button block onClick={done}>Explore your Home</Button>
          <p className="small muted" style={{ marginTop: 8, textAlign: 'center' }}>Both are optional. You can add them later in Your Home.</p>
        </div>
      </div>
    </div>
  );
}
