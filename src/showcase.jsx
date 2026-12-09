import { useState } from 'react';
import { Celebration } from './celebrate.jsx';
import { ACHIEVEMENTS, SHOWCASE } from './achievements.js';
import { WORDMARK } from './assets.js';

// The celebrations reel (v16): 1920x1080, rendered frame by frame by a script that sets the time with window.__setT.
// Open with ?showcase. Not part of the app the customer sees.
export const INTRO = 4, SCENE = 5.5, OUTRO = 4.5;
export const TIMELINE = [
  { kind: 'intro', start: 0, len: INTRO },
  ...SHOWCASE.map((k, i) => ({ kind: 'cel', key: k, n: i + 1, start: INTRO + i * SCENE, len: SCENE })),
  { kind: 'outro', start: INTRO + SHOWCASE.length * SCENE, len: OUTRO },
];
export const TOTAL = INTRO + SHOWCASE.length * SCENE + OUTRO;
if (typeof window !== 'undefined') window.__timeline = { scenes: TIMELINE.map(({ kind, key, start }) => ({ kind, tier: key ? ACHIEVEMENTS[key].tier : null, start })), total: TOTAL };

const fade = (t, s) => { const a = Math.min(1, (t - s.start) / 0.35), b = Math.min(1, (s.start + s.len - t) / 0.35); return Math.max(0, Math.min(a, b)); };

export default function Showcase() {
  const [t, setT] = useState(0);
  window.__setT = setT;
  const s = TIMELINE.find((x) => t >= x.start && t < x.start + x.len) || TIMELINE[TIMELINE.length - 1];
  const bg = new URLSearchParams(location.search).get('bg');
  return (
    <div className="sc">
      <div className={'sc-wash' + (s.kind === 'cel' ? '' : ' is-center')} />
      <img className="sc-mark" src={WORDMARK} alt="" style={{ opacity: s.kind === 'cel' ? 1 : 0 }} />
      <div key={s.start} className="sc-scene" style={{ opacity: fade(t, s) }}>
        {s.kind === 'intro' && (
          <div className="sc-card">
            <img className="sc-card-mark" src={WORDMARK} alt="Yndarena" />
            <div className="sc-card-line" />
            <h1 className="sc-card-title">Celebrations</h1>
            <p className="sc-card-sub">The moments the app celebrates</p>
          </div>
        )}
        {s.kind === 'outro' && (
          <div className="sc-card">
            <img className="sc-card-mark" src={WORDMARK} alt="Yndarena" />
            <div className="sc-card-line" />
            <p className="sc-card-sub">{SHOWCASE.length} moments · one at a time · a soft chime</p>
          </div>
        )}
        {s.kind === 'cel' && (
          <div className="sc-cel">
            <div className="sc-label">
              <div className="sc-n">{String(s.n).padStart(2, '0')}</div>
              <div className="sc-group">{ACHIEVEMENTS[s.key].group}</div>
              <h2 className="sc-title">{ACHIEVEMENTS[s.key].title}</h2>
              <p className="sc-when">{WHEN[s.key]}</p>
              {ACHIEVEMENTS[s.key].reward && <p className="sc-reward">Unlocks {ACHIEVEMENTS[s.key].reward}</p>}
            </div>
            <div className="sc-phone">
              <div className="sc-screen app">
                {bg && <img className="sc-bg" src={bg} alt="" />}
                <Celebration item={{ key: s.key, ...ACHIEVEMENTS[s.key] }} sound={false} embedded onDone={() => {}} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const WHEN = {
  'water-first': 'After the first water test.',
  oiled: 'When the boards get oiled.',
  'gift-first': 'When the first gift date is saved.',
  'family-first': 'When the first family recipe is saved.',
  week: 'The third dinner cooked at home in a week.',
  'weeks-4': 'Four weeks in a row. Also at 2, 8, 12 and 26.',
  'care-3': 'After three water tests.',
  'gathering-first': 'After the first gathering where guests brought something.',
  'weeks-52': 'A meal at home every week, for a whole year.',
};
