import { Mail, MapPin, MapPinOff, MessageCircle, Phone, Search } from 'lucide-react';
import { whatsappLink } from '../Contact/contactUtils';
import { bdt, mapUrl, stageOf, today } from './constants';

const dayNumber = (day) => Date.parse(`${day}T00:00:00Z`) / 86400000;

// "Overdue by 3 days" reads faster than a date.
export const followUp = (day) => {
      if (!day) return { text: 'No follow-up', tone: 'muted' };
      const diff = dayNumber(day) - dayNumber(today());
      if (diff < 0) return { text: `Overdue ${-diff}d`, tone: 'bad' };
      if (diff === 0) return { text: 'Today', tone: 'warn' };
      if (diff === 1) return { text: 'Tomorrow', tone: 'warn' };
      return { text: new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }), tone: 'muted' };
};

export const Avatar = ({ name, image }) => image
      ? <img className="sl-avatar" src={image} alt="" />
      : <span className="sl-avatar" aria-hidden="true">{(name || '?').trim().charAt(0).toUpperCase()}</span>;

export const StageChip = ({ stage }) => <span className="sl-stage" style={{ '--c': stageOf(stage).color }}>{stageOf(stage).label}</span>;

export const Chips = ({ label, value, onChange, options }) => (
      <div className="sl-chipset" role="group" aria-label={label}>
            {options.map(([id, text, count]) => (
                  <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{text}{count !== undefined && <b>{count}</b>}</button>
            ))}
      </div>
);

export const SearchBar = ({ value, onChange, placeholder }) => (
      <label className="sl-search">
            <Search size={18} aria-hidden="true" />
            <input type="search" aria-label={placeholder} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
);

export const Note = ({ children }) => <p className="sl-note">{children}</p>;

export const Panel = ({ title, aside, children }) => (
      <section className="sl-panel">
            {title && <header><h2>{title}</h2>{aside}</header>}
            {children}
      </section>
);

// One lead, everywhere: who, stage, money, next step, and one-tap contact.
export function LeadRow({ lead, onOpen, showOwner, children, ...rest }) {
      const next = followUp(lead.nextFollowUp);
      const closed = lead.stage === 'won' || lead.stage === 'lost';
      const name = lead.company || lead.contactName;
      const wa = lead.phone && whatsappLink(lead.phone);
      return (
            <li className="sl-lead" {...rest}>
                  <Avatar name={name} />
                  <div className="sl-who">
                        <button type="button" onClick={() => onOpen(lead._id)}>{name}</button>
                        <p>{[lead.company && lead.contactName, lead.phone, lead.interest].filter(Boolean).join(' · ') || 'No contact details'}</p>
                  </div>
                  <div className="sl-meta">
                        <StageChip stage={lead.stage} />
                        <span className="sl-money">{bdt(lead.value)}</span>
                        {!closed && <span className={`sl-due ${next.tone}`}>{next.text}</span>}
                        {showOwner && lead.ownerName && <span className="sl-owner">{lead.ownerName}</span>}
                  </div>
                  <div className="sl-contact">
                        {lead.phone && <a href={`tel:${lead.phone}`} aria-label={`Call ${name}`}><Phone size={18} /></a>}
                        {wa && <a href={wa} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${name}`}><MessageCircle size={18} /></a>}
                        {!lead.phone && lead.email && <a href={`mailto:${lead.email}`} aria-label={`Email ${name}`}><Mail size={18} /></a>}
                  </div>
                  {children}
            </li>
      );
}

const clock = (iso) => new Date(iso).toLocaleTimeString('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit' });
const shortDay = (iso) => new Date(iso).toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short' });

export function VisitRow({ visit: v, onOpen, showDay }) {
      return (
            <li className="sl-visit-row">
                  <time dateTime={v.at}><b>{clock(v.at)}</b>{showDay && <span>{shortDay(v.at)}</span>}</time>
                  <div className="sl-who">
                        <button type="button" onClick={() => onOpen(v.leadId)}>{v.company}</button>
                        <p>{v.purpose || 'Visit'} · {v.userName}</p>
                        {v.notes && <p className="sl-clamp">{v.notes}</p>}
                        {v.photos?.length > 0 && (
                              <div className="sl-photos">
                                    {v.photos.map((p) => <a key={p} href={p} target="_blank" rel="noreferrer"><img src={p} alt="Visit" loading="lazy" /></a>)}
                              </div>
                        )}
                  </div>
                  <div className="sl-tags">
                        {v.outcome && <span className="sl-outcome">{v.outcome}</span>}
                        {v.gps
                              ? <a className="sl-spot" href={mapUrl(v.gps)} target="_blank" rel="noreferrer"><MapPin size={14} /> Map{v.gps.accuracy ? ` ±${v.gps.accuracy}m` : ''}</a>
                              : <span className="sl-spot warn"><MapPinOff size={14} /> No location</span>}
                  </div>
            </li>
      );
}
