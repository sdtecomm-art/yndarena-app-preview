import { useStore } from '../store.jsx';
import { useNav } from '../nav.jsx';
import { Icon, Kicker, Sprig, Button, Art, OffTabLink } from '../ui.jsx';
import { NextStep, ProductStrip, useCareActions, WaterTestFeature, careView } from './Care.jsx';
import { tonight, TonightCard, showCookWeek } from './Cook.jsx';
import { rhythm, rhythmLine } from '../rhythm.js';
import { giftInfo, giftWho, fmtShort, whenText, giftChannelText } from '../lib.js';
import { WORDMARK } from '../assets.js';
import { GatheringCard } from './Gatherings.jsx';
import { useShared } from '../gatherings/useShared.js';
import { host } from '../gatherings/sim.js';
import { startInstant } from '../gatherings/model.js';
import { PalArt, kitchenName, greeting } from '../pals.jsx';
import { helperName } from './Assistant.jsx';

const MAX_GIFTS = 3;

export function AppHead({ onProfile }) {
  const { homeNo, user } = useStore();
  const k = kitchenName(user);
  return (
    <div className="app-head">
      <img className="wordmark" src={WORDMARK} alt="Yndarena, turning houses into homes" />
      <button className={'home-chip' + (k ? ' is-named' : '')} onClick={onProfile} aria-label={`${k ? k + ', ' : ''}Home No. ${homeNo}. Open your Home settings`}>
        <Sprig />
        {k ? <span className="hc-two"><span>{k}</span><span className="hc-no">No. {homeNo}</span></span> : <>Home No. {homeNo}</>}
      </button>
    </div>
  );
}

// v22.2 (owner, 2026-12-09): the Home shows one line per thing, the detail lives one tap deeper (as in the recipe
// apps people like). Boards: one row with the next step; the full water test is in Care.
function BoardsRow({ care, today }) {
  const act = useCareActions();
  const v = careView(care, today);
  return (
    <section className="section pad" aria-label="Your boards">
      <div className="section-head" style={{ padding: 0 }}>
        <h2 className="h2">Your boards</h2>
        <button className="link" onClick={() => act('care')}>Care</button>
      </div>
      <button className={'reminder-card tap home-row' + (v.hot ? ' is-hot' : '')} style={{ marginTop: 12 }} onClick={() => act(v.primary[1] === 'start' ? 'care' : v.primary[1])}>
        <div className="round-ico is-3d"><Art name={v.key === 'oil' ? 'board-oiling' : 'care-calendar'} size={34} /></div>
        <div>
          <div style={{ fontSize: 16, lineHeight: 1.3 }}>{v.key === 'upcoming' ? `Next water test ${v.title}` : v.key === 'oil' ? 'Oil your boards' : v.key === 'due' ? 'Water test due' : v.kicker}</div>
          <div className="small">{v.primary[0]}</div>
        </div>
        <Icon name="chevron" size={18} />
      </button>
    </section>
  );
}

// eslint-disable-next-line no-unused-vars
function CareHero({ care, today }) {
  const act = useCareActions();
  return (
    <section className="care-hero" aria-label="Your Yndarena Care Plan">
      {/* v19.1 (owner, 2026-12-08): no slogan or product photo here. The app is for using the boards, not selling them. */}
      <div className="section-head">
        <h2 className="h2">Board care</h2>
        <button className="link" onClick={() => act('care')}>Care</button>
      </div>
      <div className="pad stack-12">
        {/* Oil pending or boards not home yet come first; otherwise the water test leads. */}
        {careView(care, today).primary[1] !== 'water-test' && <NextStep care={care} today={today} compact />}
        <WaterTestFeature care={care} today={today} />
      </div>
    </section>
  );
}


function CookBlock({ user, today }) {
  const nav = useNav();
  const r = tonight(user, today);
  const people = user.cook?.prefs?.people || 4;
  return (
    <section className="section pad" aria-label="Dinner">
      <div className="section-head" style={{ padding: 0 }}>
        <h2 className="h2">{r ? 'Tonight' : 'This week’s dinners'}</h2>
        <button className="link" onClick={() => { showCookWeek(); nav.switchTab('cook'); }}>{user.cook?.plan ? 'Your week' : 'Cook'}</button>
      </div>
      {rhythmLine(rhythm(user, today)) && <p className="small rhythm-line">{rhythmLine(rhythm(user, today))}</p>}
      <div style={{ marginTop: 12 }}>
        {r ? <TonightCard r={r} /> : (
          <>
            <button className="reminder-card tap" onClick={() => { showCookWeek(); if (user.cook?.plan) nav.switchTab('cook'); else nav.switchTab('cook', { name: 'cook-setup' }); }}>
              <div className="round-ico is-3d"><Art name="cook" size={34} /></div>
              <div style={{ fontSize: 16, lineHeight: 1.3 }}>{user.cook?.plan ? 'Nothing planned tonight' : 'Plan my week'}</div>
              <Icon name={user.cook?.plan ? 'chevron' : 'plus'} size={18} />
            </button>
            <TonightCard r={null} />
          </>
        )}
      </div>
    </section>
  );
}

function GiftBlock({ gifts, today }) {
  const nav = useNav();
  const list = gifts.map((g) => ({ g, ...giftInfo(g, today) })).filter((x) => x.date).sort((a, b) => a.days - b.days);
  const next = list[0];
  // v21: a gift date takes a card on the Home only in its reminder window. Otherwise it's a small link.
  if (!next || next.days > 21) return null;
  return (
    <section className="section pad" aria-label="Gift dates">
      <div className="section-head" style={{ padding: 0 }}>
        <h2 className="h2">Gift dates</h2>
        {gifts.length > 0 && <button className="link" onClick={() => nav.switchTab('gifts')}>Manage</button>}
      </div>
      {gifts.length === 0 ? (
        <button className="reminder-card tap" style={{ marginTop: 12 }} onClick={() => nav.switchTab('gifts', { name: 'gifts', params: { add: true, t: Date.now() } })}>
          <div className="round-ico is-3d"><Art name="gifts" size={34} /></div>
          <div style={{ fontSize: 16, lineHeight: 1.3 }}>Add a gift date</div>
          <Icon name="plus" size={18} />
        </button>
      ) : (
        <>
          <div className="stack-8" style={{ marginTop: 12 }}>
            {list.slice(0, 1).map((x) => (
              <button key={x.g.id} className="reminder-card tap" onClick={() => nav.switchTab('gifts')}>
                <div className="round-ico is-3d" style={x.stage ? { background: 'rgba(172,162,189,.25)', borderColor: 'rgba(172,162,189,.6)' } : undefined}><Art name="gifts" size={34} /></div>
                <div>
                  <div style={{ fontSize: 16, lineHeight: 1.3 }}>{giftWho(x.g)}</div>
                  <div className="small">{fmtShort(x.date)} · {whenText(x.days)}</div>
                </div>
                <Icon name="chevron" size={18} />
              </button>
            ))}
          </div>
          {gifts.length < MAX_GIFTS && <Button block variant="text" icon="plus" style={{ marginTop: 6 }} onClick={() => nav.switchTab('gifts', { name: 'gifts', params: { add: true, t: Date.now() } })}>Add a date</Button>}
        </>
      )}
    </section>
  );
}

// A compact way into Gatherings: the next one if there is one, else the action to plan one.
function GatheringsBlock() {
  const nav = useNav();
  const { email } = useStore();
  const list = useShared(() => host.list(email));
  const next = list.filter((g) => g.status === 'active' && startInstant(g.startsAt, g.tz) > Date.now() - 6 * 3600e3).sort((a, b) => startInstant(a.startsAt, a.tz) - startInstant(b.startsAt, b.tz))[0];
  if (!next) return null; // v21: no upcoming gathering, no section. A small link offers it instead.
  return (
    <section className="section pad" aria-label="Gatherings">
      <div className="section-head" style={{ padding: 0 }}>
        <h2 className="h2">Gatherings</h2>
        {next && <button className="link" onClick={() => nav.switchTab('gatherings')}>All</button>}
      </div>
      <div style={{ marginTop: 12 }}>
        {next ? <GatheringCard g={next} compact /> : (
          <button className="reminder-card tap" onClick={() => nav.switchTab('gatherings', { name: 'gathering-new' })}>
            <div className="round-ico is-3d"><Art name="gatherings" size={34} /></div>
            <div style={{ fontSize: 16, lineHeight: 1.3 }}>Plan a gathering</div>
            <Icon name="plus" size={18} />
          </button>
        )}
      </div>
    </section>
  );
}

// v23: a short hello with the Home's companion. One line, nothing to do.
function HomeHello({ user }) {
  const nav = useNav();
  const name = helperName(user);
  const pal = user.helper?.pal;
  return (
    <section className="home-hello pad" aria-label="Hello">
      <div>
        <h1 className="home-hello-t">{greeting()}{user.firstName ? `, ${user.firstName}` : ''}.</h1>
        <p className="small">{pal && name ? `${name} is here when you want to plan.` : 'Welcome home.'}</p>
      </div>
      <button className="home-pal" aria-label={pal && name ? `Talk to ${name}` : 'Pick your kitchen companion'}
        onClick={() => nav.switchTab('cook', { name: 'assistant', params: { t: Date.now() } })}>
        <PalArt size={52} happy={!!pal} />
      </button>
    </section>
  );
}

export default function Home({ openProfile }) {
  const { user, today } = useStore();
  const nav = useNav();

  return (
    <div className="home">
      <AppHead onProfile={openProfile} />
      <HomeHello user={user} />
      {/* v22.2: tonight (or planning) first, then the boards, then a date only when it's close. The assistant lives in Cook. */}
      <CookBlock user={user} today={today} />
      <BoardsRow care={user.care} today={today} />
      <GiftBlock gifts={user.gifts} today={today} />
      <GatheringsBlock />
      <div className="pad off-links">
        {!user.gifts.some((g) => { const x = giftInfo(g, today); return x.date && x.days <= 21; }) && <OffTabLink kind="gift" />}
        <OffTabLink kind="gathering" />
      </div>

      <footer className="home-sign">
        <Sprig style={{ height: 40 }} />
        <div className="label">turning houses into homes</div>
      </footer>
    </div>
  );
}
