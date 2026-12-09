import { useState } from 'react';
import { useStore } from '../store.jsx';
import { useNav } from '../nav.jsx';
import { TopBar, Button, Icon, Chip, useToast, ConfirmTap, readPhoto, Art } from '../ui.jsx';
import { BOARDS, BOARD_ORDER, AVOID, byId } from '../data/recipes.js';
import { uid } from '../lib.js';

// Family recipes (v15, 2026-12-06): the recipes of the house, kept with a photo of the card as it is.
// No AI and no text reading: the photo IS the recipe. The person types only what the app needs: a name, and if
// they want the ingredients on the shopping list, one per line (iPhone Live Text and Google Lens let them copy text
// from the photo themselves). The preview keeps photos in this browser, so it allows up to MAX recipes.
export const MAX_FAMILY = 12;
const familyOf = (user) => user.cook?.family || [];

export default function FamilyRecipes() {
  const { user } = useStore();
  const nav = useNav();
  const list = familyOf(user);
  return (
    <>
      <TopBar title="Family recipes" />
      <div className="pad family">
        {list.length === 0 ? (
          <div className="family-empty">
            <Art name="family-recipes" size={88} className="family-empty-art" />
            <h1 className="display-m">The recipes of your house.</h1>
            <p className="body">Take a photo of the card, give it a name, and it joins your week like any other dinner.</p>
          </div>
        ) : (
          <div className="family-grid">
            {list.map((f) => (
              <button key={f.id} className="family-card" onClick={() => nav.push('recipe', { id: f.id })}>
                {f.photo ? <img src={f.photo} alt="" /> : <span className="family-noimg"><Art name="family-recipes" size={48} /></span>}
                <span className="family-name">{f.name}</span>
              </button>
            ))}
          </div>
        )}
        <Button block style={{ marginTop: 18 }} icon="plus" disabled={list.length >= MAX_FAMILY} onClick={() => nav.push('family-edit', {})}>Add a family recipe</Button>
        {list.length >= MAX_FAMILY && <p className="small muted" style={{ marginTop: 8 }}>This preview keeps up to {MAX_FAMILY}.</p>}
      </div>
    </>
  );
}

export function FamilyEdit({ params = {} }) {
  const { user, updateUser } = useStore();
  const nav = useNav();
  const toast = useToast();
  const prev = familyOf(user).find((f) => f.id === params.id);
  const [v, setV] = useState(() => prev ? { contains: [], checked: false, ...prev, ingText: (prev.ing || []).join('\n') } : { name: '', photo: null, ingText: '', time: '', boards: [], notes: '', contains: [], checked: false });
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setBusy(true);
    try { const photo = await readPhoto(file); setV((x) => ({ ...x, photo })); } catch (err) { toast('That photo couldn’t be read. Try another.'); }
    setBusy(false);
  };
  // v20: what is in it, so a plan that leaves out gluten or meat can tell. Any answer, "None of these" included, marks it checked.
  const toggleContains = (a) => setV((x) => ({ ...x, checked: true, contains: x.contains.includes(a) ? x.contains.filter((y) => y !== a) : [...x.contains, a] }));
  const toggleBoard = (b) => setV((x) => ({ ...x, boards: x.boards.includes(b) ? x.boards.filter((y) => y !== b) : [...x.boards, b] }));
  const save = () => {
    const rec = { id: prev?.id || uid('fam'), name: v.name.trim().slice(0, 80), photo: v.photo, ing: v.ingText.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 40), time: Number(v.time) || '', boards: v.boards, contains: v.contains, checked: v.checked, notes: v.notes.trim().slice(0, 2000), addedAt: prev?.addedAt || new Date().toISOString() };
    try {
      updateUser((u) => {
        u.cook = u.cook || {};
        const list = u.cook.family || [];
        const i = list.findIndex((f) => f.id === rec.id);
        if (i >= 0) list[i] = rec; else list.push(rec);
        u.cook.family = list;
      });
      toast(prev ? 'Saved.' : `${rec.name} is in your family recipes.`);
      nav.pop();
    } catch (e) { toast('No room left in this preview. Remove a recipe or a photo.'); }
  };
  const remove = () => {
    updateUser((u) => {
      u.cook.family = (u.cook.family || []).filter((f) => f.id !== prev.id);
      if (u.cook.plan) u.cook.plan.days = u.cook.plan.days.map((d) => (d.id === prev.id ? { ...d, id: null } : d));
    });
    toast('Removed.');
    nav.pop(2);
  };
  return (
    <>
      <TopBar title={prev ? 'Edit recipe' : 'Family recipe'} />
      <div className="pad family-edit">
        <label className={'family-photo' + (v.photo ? ' has-photo' : '')}>
          <input type="file" accept="image/*" onChange={pick} />
          {v.photo ? <img src={v.photo} alt="The recipe card" /> : <span><Art name="camera" size={44} /><span>{busy ? 'Reading the photo…' : 'Photo of the recipe'}</span></span>}
        </label>
        {v.photo && <button className="link" style={{ marginTop: 6 }} onClick={() => setV((x) => ({ ...x, photo: null }))}>Remove photo</button>}

        <label className="field" style={{ marginTop: 18 }}><span className="label">Name</span>
          <input className="input" value={v.name} maxLength={80} placeholder="Grandma’s Sunday stew" onChange={(e) => setV({ ...v, name: e.target.value })} /></label>

        <label className="field" style={{ marginTop: 18 }}><span className="label">Ingredients, one per line · optional</span>
          <textarea className="input textarea" rows={5} value={v.ingText} placeholder={'2 lb beef chuck\n3 carrots\n1 onion'} onChange={(e) => setV({ ...v, ingText: e.target.value })} /></label>
        <p className="small muted" style={{ margin: '6px 0 0' }}>They go on your shopping list. Tip: press and hold the text in a photo to copy it.</p>

        <div className="g-q">Boards it uses</div>
        <div className="g-types">{BOARD_ORDER.map((b) => <Chip key={b} active={v.boards.includes(b)} onClick={() => toggleBoard(b)}>{BOARDS[b].name}</Chip>)}</div>

        <div className="g-q">What’s in it · optional</div>
        <div className="g-types">
          {AVOID.map(([id, l]) => <Chip key={id} active={v.contains.includes(id)} onClick={() => toggleContains(id)}>{l}</Chip>)}
          <Chip active={v.checked && !v.contains.length} onClick={() => setV((x) => ({ ...x, checked: !(x.checked && !x.contains.length), contains: [] }))}>None of these</Chip>
        </div>
        <p className="small muted" style={{ margin: '6px 0 0' }}>So your week plan can tell when it fits.</p>

        <label className="field" style={{ marginTop: 18, width: 140 }}><span className="label">Minutes · optional</span>
          <input className="input" type="number" inputMode="numeric" min="0" value={v.time} onChange={(e) => setV({ ...v, time: e.target.value })} /></label>

        <label className="field" style={{ marginTop: 18 }}><span className="label">Notes · optional</span>
          <textarea className="input textarea" rows={3} value={v.notes} placeholder="Double the garlic. Mom’s way." onChange={(e) => setV({ ...v, notes: e.target.value })} /></label>

        <Button block style={{ marginTop: 22 }} disabled={!v.name.trim() || busy} onClick={save}>{prev ? 'Save' : 'Save recipe'}</Button>
        {prev && <ConfirmTap onConfirm={remove} render={(armed, tap) => <Button block variant="text" style={{ marginTop: 6 }} onClick={tap}>{armed ? 'Tap again to remove' : 'Remove recipe'}</Button>} />}
      </div>
    </>
  );
}

// The recipe screen for a family recipe: the card first, then what the app knows about it.
export function FamilyView({ r, spines, Cooked }) {
  const nav = useNav();
  return (
    <>
      <TopBar title="Family recipe" right={<button className="link" onClick={() => nav.push('family-edit', { id: r.id })}>Edit</button>} />
      <article className="pad recipe">
        {r.photo ? <img className="family-hero" src={r.photo} alt={`Recipe card: ${r.name}`} /> : null}
        <div className="eyebrow" style={{ marginTop: 16 }}>From your family{r.time ? ` · ${r.time} min` : ''}</div>
        <h1 className="display-m" style={{ marginTop: 6 }}>{r.name}</h1>
        {r.boards.length > 0 && (
          <section className="recipe-sec">
            <h2 className="h2">Boards</h2>
            <div className="family-spines">{BOARD_ORDER.filter((b) => r.boards.includes(b)).map((b) => <img key={b} className="board-spine" src={spines[b]} alt={`${BOARDS[b].name} board`} />)}</div>
          </section>
        )}
        {r.lines.length > 0 && (
          <section className="recipe-sec">
            <h2 className="h2">Ingredients</h2>
            <ul className="ing-list">{r.lines.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </section>
        )}
        {r.notes && <section className="recipe-sec"><h2 className="h2">Notes</h2><p className="body" style={{ whiteSpace: 'pre-line' }}>{r.notes}</p></section>}
        <div style={{ marginTop: 22 }}><Cooked r={r} /></div>
      </article>
    </>
  );
}

export const isFamily = (id) => !!byId(id)?.family;
