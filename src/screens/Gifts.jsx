import { Icon, useToast } from '../ui.jsx';
import { GiftDates } from './Care.jsx';

// How-it-works videos live on YouTube (owner, 2026-12-08): the app shows only a small link at the end of the
// screen. Add each URL when the video is published; until then the link says the video is on its way.
export const HOW_VIDEOS = {
  gifts: null, // e.g. 'https://www.youtube.com/watch?v=...'
  gatherings: null,
};
export function VideoLink({ title, url }) {
  const toast = useToast();
  const label = <><span className="vl-ico" aria-hidden="true"><Icon name="play" size={12} fill="currentColor" /></span><span>{title}</span><span className="vl-src">YouTube</span></>;
  return url
    ? <a className="video-link-sm" href={url} target="_blank" rel="noopener noreferrer">{label}</a>
    : <button className="video-link-sm" onClick={() => toast('The video is coming soon on YouTube.')}>{label}</button>;
}

// Gifts: the dates that matter, reminders with time to spare, and a gift that fits a home.
export default function Gifts({ params = {} }) {
  return (
    <div className="gifts">
      <header className="care-head pad">
        <h1 className="display-l">Gifts</h1>
      </header>

      <section className="gifts-dates" aria-label="Your dates">
        <div className="pad"><div className="section-label"><span>Your dates</span></div></div>
        <GiftDates startAdd={params.add} />
      </section>

      <div className="pad how-foot"><VideoLink title="How Gifts works" url={HOW_VIDEOS.gifts} /></div>
    </div>
  );
}
