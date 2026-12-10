import { useNav } from '../nav.jsx';
import { useStore } from '../store.jsx';
import { TopBar, Button, Kicker, Icon, DemoNote, Sprig, useToast, ConfirmTap } from '../ui.jsx';
import { fmtDate } from '../lib.js';
import { useCelebrate } from '../celebrate.jsx';
import { ACHIEVEMENTS, achievementOf } from '../achievements.js';
import { RECIPES } from '../data/recipes.js';

// Every celebration in the app, grouped as the achievements file lists them. The recipe one uses a sample dish.
const CEL_KEYS = Object.keys(ACHIEVEMENTS).map((k) => (k === 'recipe' ? 'recipe:' + RECIPES[0].id : k));
import { aiAccess, PLANS } from './Assistant.jsx';
import { WidgetsSoon } from './HomeExtras.jsx';
import { kitchenName, cleanPerson, AvatarPicker, PalArt } from '../pals.jsx';

export default function Profile({ onSignOut }) {
  const nav = useNav();
  const toast = useToast();
  const { homeNo, email, account, update, state, today, resetDemo, user, updateUser } = useStore();
  const offset = state.demo.dayOffset || 0;
  const celebrate = useCelebrate();
  return (
    <>
      <TopBar title="Your Home" />
      <div className="pad" style={{ textAlign: 'center', marginTop: 6 }}>
        {user.avatar ? <div className="profile-avatar"><PalArt size={96} happy /></div> : <Sprig className="sprout" style={{ height: 76 }} />}
        {kitchenName(user) ? <>
          <div style={{ fontFamily: 'var(--display)', fontWeight: 300, fontSize: 36, lineHeight: 1.1, marginTop: 12 }}>{kitchenName(user)}</div>
          <div className="kicker" style={{ marginTop: 6 }}>Home No. {homeNo}</div>
        </> : <>
          <div className="kicker" style={{ marginTop: 10 }}>Home No.</div>
          <div style={{ fontFamily: 'var(--display)', fontWeight: 300, fontSize: 64, lineHeight: 1 }}>{homeNo}</div>
        </>}
      </div>

      <div className="pad section">
        <Kicker>Your kitchen</Kicker>
        <div className="welcome-names" style={{ marginTop: 6 }}>
          <input className="input" defaultValue={user.firstName || ''} maxLength={20} placeholder="Your first name" aria-label="Your first name"
            onBlur={(e) => updateUser((u) => { const v = cleanPerson(e.target.value); if (v) u.firstName = v; else delete u.firstName; })} />
          <input className="input" defaultValue={user.family || ''} maxLength={20} placeholder="Family name, for The ___ Kitchen" aria-label="Family name"
            onBlur={(e) => updateUser((u) => { const v = cleanPerson(e.target.value); if (v) u.family = v; else delete u.family; })} />
        </div>
        <p className="small" style={{ margin: '14px 0 0' }}>Your Home’s picture</p>
        <AvatarPicker value={user.avatar} onChange={(k) => updateUser((u) => { u.avatar = k; })} />
      </div>

      <WidgetsSoon />

      <div className="pad section">
        <Kicker>Account</Kicker>
        <div className="list-row"><div className="round-ico"><Icon name="mail" size={18} /></div><div className="grow"><div>{email}</div><div className="sub">Signed in with a one-time code</div></div></div>
        <button className="list-row" role="switch" aria-checked={account.marketing} onClick={() => update((d) => { d.backend.accounts[email].marketing = !d.backend.accounts[email].marketing; })}>
          <div className="grow"><div>News and ideas by email</div></div>
          <span className={'switch' + (account.marketing ? ' is-on' : '')} />
        </button>
        <AssistantRow />
        <button className="list-row" onClick={() => nav.push('notifications')}>
          <div className="round-ico"><Icon name="bell" size={18} /></div>
          <div className="grow"><div>Notifications</div></div>
          <Icon name="chevron" size={18} />
        </button>
        <button className="list-row" role="switch" aria-checked={user.sound !== false} onClick={() => updateUser((u) => { u.sound = u.sound === false; })}>
          <div className="grow"><div>Sounds</div><div className="sub">A soft chime when you reach something</div></div>
          <span className={'switch' + (user.sound !== false ? ' is-on' : '')} />
        </button>
        <button className="list-row" onClick={onSignOut}>
          <div className="round-ico"><Icon name="back" size={18} /></div>
          <div className="grow"><div>Sign out</div></div>
        </button>
      </div>

      <div className="pad section">
        <Kicker>Preview tools</Kicker>
        <button className="list-row" onClick={() => nav.push('review')}>
          <div className="grow"><div>Review panel</div><div className="sub">What is real, simulated and pending in this preview</div></div>
          <Icon name="chevron" size={18} />
        </button>
        {/* v26.1 (owner): every celebration, one tap each, for the owner's review. Removed before the native app. */}
        <details className="cel-review">
          <summary className="list-row">
            <div className="grow"><div>All celebrations</div><div className="sub">Owner review only · {CEL_KEYS.length} moments · removed before the native app</div></div>
            <Icon name="star" size={18} />
          </summary>
          <button className="link cel-review-all" onClick={() => CEL_KEYS.forEach((k) => celebrate({ key: k + Date.now(), ...achievementOf(k) }))}>Play all, one after another</button>
          {CEL_KEYS.map((k) => { const a = achievementOf(k); return (
            <button key={k} className="list-row cel-review-row" onClick={() => celebrate({ key: k + Date.now(), ...a })}>
              <div className="grow"><div>{a.title}</div><div className="sub">{a.group} · {a.tier === 'grand' ? 'Grand' : a.tier === 'big' ? 'Big' : 'Small'}{k.startsWith('recipe:') ? ' · each recipe, first time' : ''}</div></div>
              <Icon name="play" size={16} />
            </button>
          ); })}
        </details>
        <div className="card card-pad" style={{ marginTop: 10 }}>
          <div className="small">Preview date: <strong style={{ fontWeight: 500, color: 'var(--c-black)' }}>{fmtDate(today, true)}</strong>{offset ? ` (${offset > 0 ? '+' : ''}${offset} days)` : ''}</div>
          <div className="row wrap" style={{ gap: 8, marginTop: 10 }}>
            <Button small variant="ghost" onClick={() => { update((d) => { d.demo.dayOffset = (d.demo.dayOffset || 0) + 14; }); toast('Moved 2 weeks ahead.'); }}>+2 weeks</Button>
            <Button small variant="ghost" onClick={() => { update((d) => { d.demo.dayOffset = (d.demo.dayOffset || 0) + 42; }); toast('Moved 6 weeks ahead.'); }}>+6 weeks</Button>
            <Button small variant="ghost" onClick={() => { update((d) => { d.demo.dayOffset = (d.demo.dayOffset || 0) + 183; }); toast('Moved 6 months ahead.'); }}>+6 months</Button>
            {offset !== 0 && <Button small variant="text" onClick={() => update((d) => { d.demo.dayOffset = 0; })}>Back to today</Button>}
          </div>
          <p className="small muted" style={{ marginTop: 10 }}>Move the preview date to see care checks and gift reminders come due.</p>
        </div>
        <ConfirmTap onConfirm={() => { resetDemo(); nav.resetAll(); }} render={(armed, tap) => (
          <Button block variant="ghost" style={{ marginTop: 12 }} onClick={tap}>{armed ? 'Tap again to clear everything' : 'Reset demo'}</Button>
        )} />
        <div style={{ marginTop: 12 }}><DemoNote keep>Everything here is simulated and stored only in this browser. No production accounts, counters or emails are involved.</DemoNote></div>
      </div>
    </>
  );
}

// The assistant's status in Your Home: until when it is included, or the plan in place.
function AssistantRow() {
  const nav = useNav();
  const toast = useToast();
  const { account, user, today, updateUser } = useStore();
  const a = aiAccess(account, user, today);
  const sub = a.sub ? `${a.sub.plan === 'year' ? 'Yearly' : 'Monthly'} plan, ${PLANS[a.sub.plan].price} ${PLANS[a.sub.plan].per}`
    : a.included ? `Included until ${a.untilText}` : `Your included year ended on ${a.untilText}`;
  return (
    <>
      <button className="list-row" onClick={() => nav.switchTab('cook', { name: 'assistant', params: { t: Date.now() } })}>
        <div className="round-ico"><Icon name="spark" size={18} /></div>
        <div className="grow"><div>{user.helper?.name ? `${user.helper.name} · your kitchen assistant` : 'Your kitchen assistant'}</div><div className="sub">{sub}</div></div>
        <Icon name="chevron" size={18} />
      </button>
      {a.sub && <button className="link" style={{ margin: '2px 0 8px 56px' }} onClick={() => { updateUser((u) => { delete u.aiSub; }); toast('Preview: plan cancelled. In the app this is done in the store settings.'); }}>Cancel plan (preview)</button>}
    </>
  );
}
