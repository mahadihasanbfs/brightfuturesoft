// Sales form controls: our own dropdown, date picker and text field instead of the browser's.
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, CalendarRange, Check, ChevronDown, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { today } from './constants';
import './fields.css';

// Popups live at the dashboard root, so no dialog or scroll area can clip them and the theme still applies.
const root = () => document.querySelector('.dash-root') || document.body;
const phone = () => window.matchMedia('(max-width: 639px)').matches;

// Closes on Escape before anything underneath reacts.
const useEscape = (open, close) => useEffect(() => {
      if (!open) return;
      const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
      window.addEventListener('keydown', onKey, true);
      return () => window.removeEventListener('keydown', onKey, true);
}, [open, close]);

export function Dropdown({ label, value, onChange, options, icon, className = '' }) {
      const [box, setBox] = useState(null); // null: closed
      const button = useRef(null);
      const list = useRef(null);
      const current = options.find((o) => o.value === value) || options[0];
      const close = () => { setBox(null); button.current?.focus(); };
      useEscape(Boolean(box), close);
      useEffect(() => {
            if (!box) return;
            (list.current?.querySelector('[aria-selected="true"]') || list.current?.querySelector('button'))?.focus();
            const shut = () => setBox(null);
            window.addEventListener('resize', shut);
            return () => window.removeEventListener('resize', shut);
      }, [box]);

      const open = () => {
            if (phone()) return setBox({});
            const r = button.current.getBoundingClientRect();
            const up = window.innerHeight - r.bottom < 280 && r.top > window.innerHeight - r.bottom;
            const width = Math.max(r.width, options.some((o) => o.icon) ? 290 : 220);
            setBox({ left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)), width, ...(up ? { bottom: window.innerHeight - r.top + 6, maxHeight: r.top - 16 } : { top: r.bottom + 6, maxHeight: window.innerHeight - r.bottom - 16 }) });
      };
      const onArrows = (e) => {
            if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
            e.preventDefault();
            const items = [...list.current.querySelectorAll('button')];
            items[(items.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
      };

      return (
            <div className={`sf sf-drop ${className}`}>
                  <button ref={button} type="button" className="sf-box" aria-haspopup="listbox" aria-expanded={Boolean(box)} onClick={open}>
                        {icon && <span className="sf-icon" aria-hidden="true">{icon}</span>}
                        <span className="sf-text"><small>{label}</small><b>{current?.label}</b></span>
                        <ChevronDown size={18} className="sf-caret" aria-hidden="true" />
                  </button>
                  {box && createPortal(
                        <div className="sf-layer" onMouseDown={(e) => e.target === e.currentTarget && setBox(null)}>
                              <div className="sf-menu" style={box} onKeyDown={onArrows}>
                                    <p className="sf-menu-title">{label}</p>
                                    <ul ref={list} role="listbox" aria-label={label}>
                                          {options.map((o) => (
                                                <li key={o.value} className={o.danger ? 'sf-danger' : undefined}>
                                                      <button type="button" role="option" aria-selected={o.value === value} onClick={() => { onChange(o.value); close(); }}>
                                                            {o.dot && <i style={{ background: o.dot }} />}
                                                            {o.icon && <span className="sf-opt-icon" style={{ '--tone': o.color }} aria-hidden="true">{o.icon}</span>}
                                                            <span>{o.label}</span>
                                                            {o.value === value && <Check size={18} />}
                                                      </button>
                                                </li>
                                          ))}
                                    </ul>
                              </div>
                        </div>, root())}
            </div>
      );
}

const DAY = 86400000;
const iso = (time) => new Date(time).toISOString().slice(0, 10);
const utc = (day) => Date.parse(`${day}T00:00:00Z`);
const format = (day, options) => new Date(utc(day)).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });

const AHEAD = [['Today', 0], ['Tomorrow', 1], ['In 3 days', 3], ['Next week', 7]];
const BEHIND = [['Today', 0], ['Yesterday', -1], ['A week ago', -7]];

// min / max are YYYY-MM-DD; an empty string means no limit.
function DatePicker({ label, value, onPick, onClose, min, max, clearable }) {
      const now = today();
      const [picked, setPicked] = useState(value || now);
      const [month, setMonth] = useState(() => `${(value || now).slice(0, 7)}-01`);
      useEscape(true, onClose);
      const first = new Date(utc(month));
      const lead = (first.getUTCDay() + 1) % 7; // the week starts on Saturday here
      const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
      const move = (step) => setMonth(iso(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + step, 1)));
      const jump = (n) => { const day = iso(utc(now) + n * DAY); setPicked(day); setMonth(`${day.slice(0, 7)}-01`); };

      return createPortal(
            <div className="sf-layer sf-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
                  <div className="sf-picker" role="dialog" aria-modal="true" aria-label={label}>
                        <header><small>{label}</small><strong>{format(picked, { weekday: 'short', day: 'numeric', month: 'short' })}</strong></header>
                        <div className="sf-quick">
                              {(min ? AHEAD : BEHIND).filter(([, n]) => (!min || iso(utc(now) + n * DAY) >= min) && (!max || iso(utc(now) + n * DAY) <= max)).map(([text, n]) => <button key={text} type="button" aria-pressed={picked === iso(utc(now) + n * DAY)} onClick={() => jump(n)}>{text}</button>)}
                        </div>
                        <div className="sf-month">
                              <b>{format(month, { month: 'long', year: 'numeric' })}</b>
                              <button type="button" onClick={() => move(-1)} aria-label="Previous month"><ChevronLeft size={20} /></button>
                              <button type="button" onClick={() => move(1)} aria-label="Next month"><ChevronRight size={20} /></button>
                        </div>
                        <div className="sf-grid">
                              {['S', 'S', 'M', 'T', 'W', 'T', 'F'].map((d, i) => <small key={i}>{d}</small>)}
                              {Array.from({ length: lead }, (_, i) => <span key={`e${i}`} />)}
                              {Array.from({ length }, (_, i) => {
                                    const day = `${month.slice(0, 8)}${String(i + 1).padStart(2, '0')}`;
                                    return <button key={day} type="button" aria-label={format(day, { day: 'numeric', month: 'long' })} aria-pressed={day === picked} data-today={day === now || undefined} disabled={Boolean((min && day < min) || (max && day > max))} onClick={() => setPicked(day)}>{i + 1}</button>;
                              })}
                        </div>
                        <footer>
                              {value && clearable && <button type="button" className="sf-clear" onClick={() => onPick('')}>Clear</button>}
                              <button type="button" onClick={onClose}>Cancel</button>
                              <button type="button" onClick={() => onPick(picked)}>OK</button>
                        </footer>
                  </div>
            </div>, root());
}

// Follow-ups start today; pass min="" for dates that may be in the past.
export function DateField({ label, value, onChange, className = '', min = today(), max = '', clearable = true }) {
      const [open, setOpen] = useState(false);
      return (
            <div className={`sf ${className}`}>
                  <button type="button" className="sf-box" aria-haspopup="dialog" onClick={() => setOpen(true)}>
                        <span className="sf-icon" aria-hidden="true"><CalendarDays size={20} /></span>
                        <span className="sf-text"><small>{label}</small><b>{value ? format(value, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : 'Pick a date'}</b></span>
                        <ChevronDown size={18} className="sf-caret" aria-hidden="true" />
                  </button>
                  {open && <DatePicker label={label} value={value} min={min} max={max} clearable={clearable} onClose={() => setOpen(false)} onPick={(day) => { onChange(day); setOpen(false); }} />}
            </div>
      );
}

// Filled field with a label that rises when you type.
export function TextField({ label, icon, multiline, className = '', ...props }) {
      const id = useId();
      const Tag = multiline ? 'textarea' : 'input';
      return (
            <div className={`sf sf-field ${className}`}>
                  <div className="sf-box">
                        {icon && <span className="sf-icon" aria-hidden="true">{icon}</span>}
                        <span className="sf-text">
                              <Tag id={id} {...props} placeholder=" " rows={multiline ? props.rows || 3 : undefined} />
                              <label htmlFor={id}>{label}</label>
                        </span>
                  </div>
            </div>
      );
}

// The last three years, newest first.
export function MonthField({ label = 'Month', value, onChange, className = '' }) {
      const [year, month] = today().split('-').map(Number);
      const options = Array.from({ length: 36 }, (_, i) => {
            const day = iso(Date.UTC(year, month - 1 - i, 1));
            return { value: day.slice(0, 7), label: format(day, { month: 'long', year: 'numeric' }) };
      });
      if (value && !options.some((o) => o.value === value)) options.push({ value, label: format(`${value}-01`, { month: 'long', year: 'numeric' }) });
      return <Dropdown className={className} label={label} icon={<CalendarRange size={20} />} value={value} onChange={onChange} options={options} />;
}

const two = (n) => String(n).padStart(2, '0');
// "14:05" shown as "2:05 PM".
const clockText = (value) => { const [h, m] = value.split(':').map(Number); return `${h % 12 || 12}:${two(m)} ${h < 12 ? 'AM' : 'PM'}`; };

function TimePicker({ label, value, onPick, onClose, clearable }) {
      const [h, m] = (value || '10:00').split(':').map(Number);
      const [time, setTime] = useState({ hour: h % 12 || 12, minute: m, pm: h >= 12 });
      const lists = useRef(null);
      useEscape(true, onClose);
      // Open with the current hour and minute in view.
      useEffect(() => { lists.current?.querySelectorAll('[aria-pressed="true"]').forEach((b) => b.scrollIntoView({ block: 'center' })); }, []);
      const result = `${two((time.hour % 12) + (time.pm ? 12 : 0))}:${two(time.minute)}`;
      const column = (name, items, key) => (
            <div role="group" aria-label={name}>
                  {items.map(([v, text]) => <button key={text} type="button" aria-pressed={time[key] === v} onClick={() => setTime((t) => ({ ...t, [key]: v }))}>{text}</button>)}
            </div>
      );

      return createPortal(
            <div className="sf-layer sf-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
                  <div className="sf-picker" role="dialog" aria-modal="true" aria-label={label}>
                        <header><small>{label}</small><strong>{clockText(result)}</strong></header>
                        <div className="sf-time" ref={lists}>
                              {column('Hour', Array.from({ length: 12 }, (_, i) => [i + 1, two(i + 1)]), 'hour')}
                              {column('Minute', Array.from({ length: 60 }, (_, i) => [i, two(i)]), 'minute')}
                              {column('AM or PM', [[false, 'AM'], [true, 'PM']], 'pm')}
                        </div>
                        <footer>
                              {value && clearable && <button type="button" className="sf-clear" onClick={() => onPick('')}>Clear</button>}
                              <button type="button" onClick={onClose}>Cancel</button>
                              <button type="button" onClick={() => onPick(result)}>OK</button>
                        </footer>
                  </div>
            </div>, root());
}

export function TimeField({ label, value, onChange, className = '', clearable = false }) {
      const [open, setOpen] = useState(false);
      return (
            <div className={`sf ${className}`}>
                  <button type="button" className="sf-box" aria-haspopup="dialog" onClick={() => setOpen(true)}>
                        <span className="sf-icon" aria-hidden="true"><Clock size={20} /></span>
                        <span className="sf-text"><small>{label}</small><b>{value ? clockText(value) : 'Set time'}</b></span>
                  </button>
                  {open && <TimePicker label={label} value={value} clearable={clearable} onClose={() => setOpen(false)} onPick={(time) => { onChange(time); setOpen(false); }} />}
            </div>
      );
}
