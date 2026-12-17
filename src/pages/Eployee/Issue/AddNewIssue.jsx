import { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { AppWindow, ArrowLeft, Bug, ImagePlus, KeyRound, Loader2, MonitorSmartphone, Send, X } from 'lucide-react';
import { base_url } from '../../../layout/Title';
import { AuthContext } from '../../../context/UseContext/AuthProvider';
import './AddNewIssue.css';

const TYPES = [
      { label: 'Bug', hint: 'Something broke', icon: <Bug size={22} /> },
      { label: 'Access', hint: 'Login or permission', icon: <KeyRound size={22} /> },
      { label: 'Device', hint: 'PC, phone, internet', icon: <MonitorSmartphone size={22} /> },
      { label: 'Other', hint: 'Anything else', icon: <AppWindow size={22} /> },
];
const URGENCY = ['Low', 'Normal', 'Urgent'];
const MAX_SHOTS = 3;

// Screenshots travel inside the description, so shrink them before sending.
const shrink = async (file) => {
      const image = await createImageBitmap(file);
      const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.75);
};

const escape = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const AddNewIssue = () => {
      const { user } = useContext(AuthContext);
      const navigate = useNavigate();
      const [loading, setLoading] = useState(false);
      const [type, setType] = useState('Bug');
      const [urgency, setUrgency] = useState('Normal');
      const [subject, setSubject] = useState('');
      const [details, setDetails] = useState('');
      const [shots, setShots] = useState([]);
      const ready = subject.trim() && details.trim();

      const addShots = async (e) => {
            const files = [...e.target.files].slice(0, MAX_SHOTS - shots.length);
            e.target.value = '';
            try {
                  const added = await Promise.all(files.map(shrink));
                  setShots((s) => [...s, ...added].slice(0, MAX_SHOTS));
            } catch {
                  Swal.fire('Could not read that image', 'Try a PNG or JPG screenshot.', 'info');
            }
      };

      const submit = async (e) => {
            e.preventDefault();
            if (!ready) return;
            setLoading(true);
            const body = `<p><strong>Type:</strong> ${type} · <strong>Urgency:</strong> ${urgency}</p><p>${escape(details.trim()).replace(/\n/g, '<br>')}</p>${shots.map((src) => `<p><img src="${src}" alt="Screenshot" style="max-width:100%"></p>`).join('')}`;
            try {
                  const res = await fetch(`${base_url}/issue/add-issue`, {
                        method: 'POST',
                        headers: { 'content-type': 'application/json', author: 'bright_future_soft' },
                        body: JSON.stringify({ author_name: user?.name, subject: subject.trim(), body, status: 'pending', issue_date: Date.now() }),
                  });
                  if (res.status === 413) return Swal.fire('Screenshots are too large', 'Remove one and send again.', 'info');
                  const data = await res.json();
                  if (!data.success) return Swal.fire(data.message || 'Could not send the issue', '', 'info');
                  Swal.fire(data.message, ' ', 'success');
                  navigate('/dashboard/issue-submit');
            } catch (err) {
                  Swal.fire('Could not send the issue', err.message, 'error');
            } finally {
                  setLoading(false);
            }
      };

      return (
            <form className="is" onSubmit={submit}>
                  <header className="is-hero">
                        <Link to="/dashboard/issue-submit" className="is-back" aria-label="Back to issue list"><ArrowLeft size={20} /></Link>
                        <h1>What went wrong?</h1>
                        <p>Tell us once. The team takes it from here.</p>
                  </header>

                  <div className="is-grid">
                        <fieldset className="is-types">
                              <legend>Type</legend>
                              {TYPES.map((t) => (
                                    <button key={t.label} type="button" aria-pressed={type === t.label} onClick={() => setType(t.label)}>
                                          <span aria-hidden="true">{t.icon}</span>
                                          <strong>{t.label}</strong>
                                          <small>{t.hint}</small>
                                    </button>
                              ))}
                        </fieldset>

                        <section className="is-card">
                              <label className="is-title">
                                    <span>Title</span>
                                    <input required maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Short summary" />
                              </label>
                              <label className="is-details">
                                    <span>Details</span>
                                    <textarea required rows={4} maxLength={4000} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="What happened? What did you expect?" />
                              </label>
                              <div className="is-shots">
                                    {shots.map((src, i) => (
                                          <figure key={src.slice(-40) + i}>
                                                <img src={src} alt={`Screenshot ${i + 1}`} />
                                                <button type="button" aria-label={`Remove screenshot ${i + 1}`} onClick={() => setShots((s) => s.filter((_, n) => n !== i))}><X size={14} /></button>
                                          </figure>
                                    ))}
                                    {shots.length < MAX_SHOTS && (
                                          <label className="is-add">
                                                <ImagePlus size={20} /> Add screenshot
                                                <input type="file" accept="image/*" multiple onChange={addShots} />
                                          </label>
                                    )}
                              </div>
                        </section>

                        <fieldset className="is-urgency">
                              <legend>How urgent?</legend>
                              <div>
                                    {URGENCY.map((u) => <button key={u} type="button" data-level={u} aria-pressed={urgency === u} onClick={() => setUrgency(u)}>{u}</button>)}
                              </div>
                        </fieldset>
                  </div>

                  <div className="is-bar">
                        <button type="submit" className="is-send" disabled={loading || !ready}>
                              {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />} {loading ? 'Sending…' : 'Submit issue'}
                        </button>
                  </div>
            </form>
      );
};

export default AddNewIssue;
