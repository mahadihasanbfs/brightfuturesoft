import { useContext, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import Swal from 'sweetalert2';
import { CheckCircle2, Clock, Copy, Link2, Plus, Trash2, Video } from 'lucide-react';
import { base_url } from '../../../layout/Title';
import { AuthContext } from '../../../context/UseContext/AuthProvider';
import { Modal, confirm, toastError } from '../Invoice/ui';
import NewMeeting from './Add_Metting';
import './meeting.css';

const request = async (path, method = 'GET', body) => {
      const res = await fetch(`${base_url}/meeting/${path}`, { method, headers: { 'content-type': 'application/json', author: 'bright_future_soft' }, body: body && JSON.stringify(body) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false) throw new Error(json.message || 'Request failed');
      return json.data;
};

// The agenda is stored as HTML; only its words are shown, one line per paragraph, so no stored markup ever runs here.
const words = (html) => new DOMParser().parseFromString(String(html || '').replace(/<li[^>]*>/gi, '• ').replace(/<\/(p|li|div|h\d)>|<br\s*\/?>/gi, '\n'), 'text/html').body.textContent.trim();
const copyLink = async (link) => { await navigator.clipboard?.writeText(link).catch(() => {}); Swal.fire({ toast: true, position: 'bottom', icon: 'success', title: 'Link copied', timer: 1500, showConfirmButton: false }); };
const Face = ({ person: p }) => (p?.image
      ? <img className="mt-avatar" src={p.image} alt="" title={p.name} />
      : <i className="mt-avatar" title={p?.name}>{(p?.name || '?').charAt(0).toUpperCase()}</i>);
const startOf = (m) => new Date(m.date).getTime() || 0;
const isPast = (m, now) => m.status === 'end' || startOf(m) + (Number(m.duration) || 0) * 60000 < now;
const safeLink = (link) => (/^https?:\/\//i.test(link || '') ? link : '');

function Item({ meeting: m, user, manager, past, live, onOpen, onEnd, onDelete }) {
      const start = new Date(m.date);
      const people = m.selectedUsers || [];
      const link = safeLink(m.link);
      const invited = manager || people.some((p) => p?.email === user?.email);
      return (
            <li className="mt-item" data-past={past || undefined}>
                  <time className="mt-date" dateTime={m.date}>
                        <b>{start.toLocaleDateString('en-GB', { day: 'numeric' })}</b>
                        <span>{start.toLocaleDateString('en-GB', { month: 'short' })}</span>
                  </time>
                  <div className="mt-info">
                        <h2><button type="button" className="mt-open" onClick={() => onOpen(m._id)}>{m.title || 'Meeting'}</button>{(live || m.status === 'end') && <span className="mt-status" data-live={live || undefined}>{live ? 'Now' : 'Ended'}</span>}</h2>
                        <p>{start.toLocaleDateString('en-GB', { weekday: 'long' })}, {start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} · {m.duration} min</p>
                        {words(m.agenda) && <p className="mt-agenda">{words(m.agenda)}</p>}
                        {people.length > 0 && (
                              <div className="mt-faces">
                                    {people.slice(0, 5).map((p, i) => <Face key={p?.email || i} person={p} />)}
                                    <span>{people.length} {people.length === 1 ? 'person' : 'people'}</span>
                              </div>
                        )}
                  </div>
                  <div className="mt-tools">
                        {link && invited && !past && <a className="mt-join" href={link} target="_blank" rel="noreferrer"><Video size={18} /> Join</a>}
                        {link && invited && <button type="button" onClick={() => copyLink(link)} aria-label="Copy link" title="Copy link"><Copy size={18} /></button>}
                        {manager && m.status !== 'end' && <button type="button" onClick={() => onEnd(m)} aria-label="Mark as ended" title="Mark as ended"><CheckCircle2 size={18} /></button>}
                        {manager && <button type="button" onClick={() => onDelete(m)} aria-label="Delete meeting" title="Delete"><Trash2 size={18} /></button>}
                  </div>
            </li>
      );
}

function Details({ meeting: m, user, manager, past, fresh, onClose, onEnd, onDelete }) {
      const start = new Date(m.date);
      const end = new Date(start.getTime() + (Number(m.duration) || 0) * 60000);
      const clock = (d) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      const people = m.selectedUsers || [];
      const invited = manager || people.some((p) => p?.email === user?.email);
      const link = invited ? safeLink(m.link) : '';
      const isMeet = link.includes('meet.google.com');
      const agenda = words(m.agenda);
      const state = m.status === 'end' ? 'Ended' : past ? 'Past' : 'Scheduled';
      return (
            <Modal title={fresh ? <span className="md-done"><CheckCircle2 size={20} /> Meeting scheduled</span> : 'Meeting details'} onClose={onClose} className="mt-dialog">
                  <div className="md">
                        <div className="md-hero">
                              <time dateTime={m.date}>
                                    <span>{start.toLocaleDateString('en-GB', { month: 'short' })}</span>
                                    <b>{start.getDate()}</b>
                              </time>
                              <div>
                                    <h3>{m.title || 'Meeting'}</h3>
                                    <p>{start.toLocaleDateString('en-GB', { weekday: 'long' })} · {clock(start)} to {clock(end)}</p>
                                    <p className="md-tags"><span data-state={state}>{state}</span><span><Clock size={13} /> {m.duration} min</span></p>
                              </div>
                        </div>

                        {link ? (
                              <div className="md-link">
                                    <span className="md-icon">{isMeet ? <Video size={22} /> : <Link2 size={22} />}</span>
                                    <div>
                                          <strong>{isMeet ? 'Google Meet' : 'Meeting link'}</strong>
                                          <a href={link} target="_blank" rel="noreferrer">{link.replace(/^https?:\/\//, '')}</a>
                                    </div>
                                    <button type="button" onClick={() => copyLink(link)} aria-label="Copy link" title="Copy link"><Copy size={19} /></button>
                                    {!past && <a className="md-join" href={link} target="_blank" rel="noreferrer">Join now</a>}
                              </div>
                        ) : invited && (
                              <div className="md-link" data-none>
                                    <span className="md-icon"><Link2 size={22} /></span>
                                    <div><strong>No meeting link</strong><small>This meeting was saved without one.</small></div>
                              </div>
                        )}

                        {agenda && (
                              <section>
                                    <h4>Agenda</h4>
                                    <p className="md-agenda">{agenda}</p>
                              </section>
                        )}

                        <section>
                              <h4>{people.length} {people.length === 1 ? 'person' : 'people'}</h4>
                              <ul className="md-people">
                                    {people.map((p, i) => <li key={p?.email || i} title={p?.email}><Face person={p} />{p?.name || p?.email}</li>)}
                              </ul>
                        </section>

                        <div className="md-foot">
                              {manager && <button type="button" className="md-delete" onClick={() => onDelete(m)}><Trash2 size={18} /> Delete</button>}
                              {manager && m.status !== 'end' && <button type="button" className="md-outline" onClick={() => onEnd(m)}><CheckCircle2 size={18} /> Mark ended</button>}
                              <button type="button" className="md-close" onClick={onClose}>Done</button>
                        </div>
                  </div>
            </Modal>
      );
}

export default function MeetingManagement() {
      const { state } = useLocation(); // the old /new address lands here with the form open
      const [creating, setCreating] = useState(Boolean(state?.new));
      const [openId, setOpenId] = useState(null);
      const { user } = useContext(AuthContext);
      const [tab, setTab] = useState('upcoming');
      const { data: meetings = [], refetch, isLoading, error, dataUpdatedAt } = useQuery({
            queryKey: ['meeting_data', user?.email],
            queryFn: () => request(`get-meetings?email=${user?.email}`),
            enabled: !!user?.email,
            refetchInterval: 60000,
            refetchOnMount: 'always',
      });
      const manager = user?.designation === 'Chief Executive Officer' || user?.designation === 'manager';
      const now = dataUpdatedAt;
      const groups = {
            upcoming: meetings.filter((m) => !isPast(m, now)).sort((a, b) => startOf(a) - startOf(b)),
            past: meetings.filter((m) => isPast(m, now)).sort((a, b) => startOf(b) - startOf(a)),
      };

      const open = meetings.find((m) => m._id === openId);

      const run = async (work) => { try { await work(); refetch(); } catch (err) { toastError(err); } };
      const end = (m) => run(() => request(`edit-meeting?meeting_id=${m._id}`, 'PUT', { status: 'end' }));
      const remove = async (m) => (await confirm(`Delete “${m.title}”?`, 'Delete')) && run(() => request(`delete-meeting?meeting_id=${m._id}`, 'DELETE'));

      return (
            <main className="mt">
                  <header className="mt-top">
                        <div>
                              <h1>Meetings</h1>
                              <p>{manager ? 'Every team meeting.' : 'Meetings you are invited to.'}</p>
                        </div>
                        <button type="button" className="mt-new" onClick={() => setCreating(true)}><Plus size={20} /> New meeting</button>
                  </header>
                  <nav className="mt-tabs" role="tablist">
                        {[['upcoming', 'Upcoming'], ['past', 'Past']].map(([id, label]) => (
                              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}<b>{groups[id].length}</b></button>
                        ))}
                  </nav>
                  {error ? <p className="mt-empty">{error.message}</p>
                        : isLoading ? <p className="mt-empty">Loading…</p>
                        : groups[tab].length === 0 ? <p className="mt-empty">{tab === 'upcoming' ? 'No upcoming meetings.' : 'No past meetings yet.'}</p>
                        : (
                              <ul className="mt-list">
                                    {groups[tab].map((m) => <Item key={m._id} meeting={m} user={user} manager={manager} past={tab === 'past'} live={tab === 'upcoming' && startOf(m) <= now} onOpen={setOpenId} onEnd={end} onDelete={remove} />)}
                              </ul>
                        )}
                  {creating && <NewMeeting onClose={() => setCreating(false)} onCreated={(id) => { setCreating(false); setTab('upcoming'); setOpenId(id); refetch(); }} />}
                  {open && <Details fresh={state?.open === open._id} meeting={open} user={user} manager={manager} past={isPast(open, now)} onClose={() => setOpenId(null)} onEnd={end} onDelete={remove} />}
            </main>
      );
}
