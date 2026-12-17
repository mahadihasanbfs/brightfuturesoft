import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Search, UserPlus } from 'lucide-react';

const Photo = ({ member }) => (
      <span className="nt-photo" aria-hidden="true">
            {member.avatar ? <img src={member.avatar} alt="" /> : member.name.slice(0, 2).toUpperCase()}
      </span>
);

// A dropdown with search; it opens in place, so the popup never clips it.
export default function AssigneePicker({ members, selected, onToggle }) {
      const [open, setOpen] = useState(false);
      const [q, setQ] = useState('');
      const box = useRef(null);
      const chosen = members.filter((m) => selected.includes(m.id));
      const needle = q.trim().toLowerCase();
      const shown = members.filter((m) => !needle || `${m.name} ${m.email}`.toLowerCase().includes(needle));

      useEffect(() => {
            if (!open) return undefined;
            box.current.scrollIntoView({ block: 'start' });
            const outside = (e) => !box.current.contains(e.target) && setOpen(false);
            document.addEventListener('pointerdown', outside);
            return () => document.removeEventListener('pointerdown', outside);
      }, [open]);

      return (
            <div className="nt-pick" ref={box} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
                  <button type="button" className="nt-pick-btn" aria-expanded={open} onClick={() => { setOpen((v) => !v); setQ(''); }}>
                        {chosen.length === 0 ? <span className="nt-pick-icon"><UserPlus size={20} /></span> : (
                              <span className="nt-stack">{chosen.slice(0, 3).map((m) => <Photo key={m.id} member={m} />)}</span>
                        )}
                        <span className="nt-pick-text">
                              <small>Assign to</small>
                              <strong>{chosen.length === 0 ? 'Choose people' : chosen.length > 2 ? `${chosen.length} people` : chosen.map((m) => m.name).join(', ')}</strong>
                        </span>
                        <ChevronDown size={20} className="nt-pick-arrow" />
                  </button>

                  {open && (
                        <div className="nt-menu">
                              <label className="nt-search">
                                    <Search size={18} aria-hidden="true" />
                                    <input type="search" aria-label="Search people" placeholder="Search people" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
                              </label>
                              <ul>
                                    {shown.map((m) => {
                                          const on = selected.includes(m.id);
                                          return (
                                                <li key={m.id}>
                                                      <button type="button" aria-pressed={on} onClick={() => onToggle(m.id)}>
                                                            <Photo member={m} />
                                                            <span className="nt-pick-text"><strong>{m.name}</strong>{m.email && <small>{m.email}</small>}</span>
                                                            <i>{on && <Check size={15} />}</i>
                                                      </button>
                                                </li>
                                          );
                                    })}
                                    {shown.length === 0 && <li className="nt-none">No one found.</li>}
                              </ul>
                              <button type="button" className="nt-done" onClick={() => setOpen(false)}>Done{chosen.length > 0 && ` · ${chosen.length}`}</button>
                        </div>
                  )}
            </div>
      );
}
