import { useContext, useMemo, useRef, useState } from 'react';
import Swal from 'sweetalert2';
import { useQuery } from '@tanstack/react-query';
import JoditEditor from 'jodit-react';
import { CalendarPlus, Check, Link2, Search, Type, Video, X } from 'lucide-react';
import { AuthContext } from '../../../context/UseContext/AuthProvider';
import { Modal, confirm } from '../Invoice/ui';
import { base_url } from '../../../layout/Title';
import { DateField, TextField, TimeField } from '../Sales/fields';
import './meeting.css';

const DURATIONS = [15, 30, 45, 60, 90, 120];
const HEADERS = { 'content-type': 'application/json', author: 'bright_future_soft' };

const Avatar = ({ name, image }) => image
      ? <img className="mt-avatar" src={image} alt="" />
      : <i className="mt-avatar" aria-hidden="true">{(name || '?').trim().charAt(0).toUpperCase()}</i>;

// Opened over the meeting list, so scheduling never leaves the page.
export default function NewMeeting({ onClose, onCreated }) {
      const { user } = useContext(AuthContext);
      const [f, setF] = useState({ title: '', date: '', time: '', link: '' });
      const [duration, setDuration] = useState(60);
      const [createMeet, setCreateMeet] = useState(true);
      const [chosen, setChosen] = useState(null); // null: just you, even if your profile loads late
      const selectedUsers = chosen ?? (user?.email ? [{ name: user.name, email: user.email, image: user.image }] : []);
      const [q, setQ] = useState('');
      const [uploading, setUploading] = useState(false);
      const agenda = useRef(''); // a ref, so typing does not re-render and reset the editor
      const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

      const { data: allUsers = [], isLoading } = useQuery({
            queryKey: ['all_users'],
            queryFn: async () => {
                  const res = await fetch(`${base_url}/auth/all?email=${user?.email}`, { headers: HEADERS });
                  return (await res.json()).data || [];
            },
      });

      const editor = useMemo(() => ({
            height: 260,
            placeholder: 'What will you talk about?',
            toolbarSticky: false,
            toolbarAdaptive: false,
            showCharsCounter: false,
            showWordsCounter: false,
            showXPathInStatusbar: false,
            buttons: ['bold', 'italic', 'underline', '|', 'ul', 'ol', '|', 'link', '|', 'undo', 'redo'],
      }), []);

      const picked = new Set(selectedUsers.map((u) => u.email));
      const toggle = (u) => setChosen(picked.has(u.email) ? selectedUsers.filter((x) => x.email !== u.email) : [...selectedUsers, { name: u.name, email: u.email, image: u.image }]);
      const found = allUsers.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase()));
      const missing = [!f.title.trim() && 'title', !f.date && 'date', !f.time && 'time'].filter(Boolean);

      const meeting = async (e) => {
            e.preventDefault();
            if (missing.length || uploading) return;
            setUploading(true);
            try {
                  const res = await fetch(`${base_url}/meeting/add-meeting`, {
                        method: 'POST',
                        headers: HEADERS,
                        body: JSON.stringify({ title: f.title.trim(), agenda: agenda.current, date: `${f.date}T${f.time}`, duration, link: createMeet ? '' : f.link.trim(), createMeet, selectedUsers, status: 'pending' }),
                  });
                  const data = await res.json();
                  if (!data.success) throw new Error(data.message || 'The meeting was not saved.');
                  if (createMeet && !data.data?.link) Swal.fire('Saved without a Meet link', 'The server did not create one. Restart or update the backend, then schedule again.', 'warning');
                  onCreated(data.data?._id);
            } catch (err) {
                  Swal.fire('Could not schedule the meeting', err.message, 'error');
            } finally {
                  setUploading(false);
            }
      };

      // A stray click outside must not throw away what was typed.
      const close = async () => ((f.title.trim() || agenda.current) && !(await confirm('Discard this meeting?', 'Discard'))) || onClose();

      return (
            <Modal title="New meeting" onClose={close} wide className="mt-dialog mt-compose">
                  <form onSubmit={meeting}>
                        <div className="mt-grid">
                              <div>
                                    <section className="mt-card">
                                          <TextField label="Meeting title" icon={<Type size={18} />} value={f.title} onChange={set('title')} />
                                          <h2>Agenda</h2>
                                          <JoditEditor config={editor} onChange={(value) => { agenda.current = value; }} />
                                    </section>
                              </div>
                              <div>
                                    <section className="mt-card">
                                          <h2>When and where</h2>
                                          <div className="mt-pair">
                                                <DateField label="Date" value={f.date} onChange={(date) => setF((x) => ({ ...x, date }))} />
                                                <TimeField label="Start time" value={f.time} onChange={(time) => setF((x) => ({ ...x, time }))} />
                                          </div>
                                          <span className="mt-label" id="mt-duration">Duration (minutes)</span>
                                          <div className="mt-chips" role="group" aria-labelledby="mt-duration">
                                                {DURATIONS.map((m) => <button key={m} type="button" aria-pressed={duration === m} onClick={() => setDuration(m)}>{m}</button>)}
                                          </div>
                                          <span className="mt-label" id="mt-where">Where</span>
                                          <div className="mt-segment" role="group" aria-labelledby="mt-where">
                                                <button type="button" aria-pressed={createMeet} onClick={() => setCreateMeet(true)}><Video size={16} /> Google Meet</button>
                                                <button type="button" aria-pressed={!createMeet} onClick={() => setCreateMeet(false)}><Link2 size={16} /> Other link</button>
                                          </div>
                                          {createMeet
                                                ? <p className="mt-hint">A Meet link is created when you schedule. {selectedUsers.length === 1 ? 'The selected person is added as a guest' : `All ${selectedUsers.length} selected people are added as guests`} and emailed the link.</p>
                                                : <TextField label="Meeting link" icon={<Link2 size={18} />} value={f.link} onChange={set('link')} />}
                                    </section>

                                    <section className="mt-card">
                                          <div className="mt-label"><h2>People</h2><span>{selectedUsers.length} selected</span></div>
                                          {selectedUsers.length > 0 && (
                                                <div className="mt-picked">
                                                      {selectedUsers.map((u) => <button key={u.email} type="button" onClick={() => toggle(u)} aria-label={`Remove ${u.name}`}><Avatar {...u} />{u.name}<X size={14} /></button>)}
                                                </div>
                                          )}
                                          <label className="mt-search">
                                                <Search size={18} aria-hidden="true" />
                                                <input type="search" aria-label="Search people" placeholder="Search people" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
                                          </label>
                                          <ul className="mt-people">
                                                {found.map((u) => (
                                                      <li key={u.email}>
                                                            <button type="button" aria-pressed={picked.has(u.email)} onClick={() => toggle(u)}>
                                                                  <Avatar {...u} />
                                                                  <span>{u.name}</span>
                                                                  <b className="mt-check">{picked.has(u.email) && <Check size={14} />}</b>
                                                            </button>
                                                      </li>
                                                ))}
                                                {found.length === 0 && <li className="mt-label">{isLoading ? 'Loading people…' : 'No one matches that name.'}</li>}
                                          </ul>
                                    </section>
                              </div>
                        </div>
                        <div className="mt-actions">
                              {missing.length > 0 && <span className="mt-need">Add a {missing.join(', ')} to schedule</span>}
                              <button type="button" className="mt-text" onClick={close}>Cancel</button>
                              <button type="submit" className="mt-filled" disabled={uploading || missing.length > 0}><CalendarPlus size={18} /> {uploading ? 'Scheduling…' : 'Schedule meeting'}</button>
                        </div>
                  </form>
            </Modal>
      );
}
