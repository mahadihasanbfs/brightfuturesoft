import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import JoditEditor from 'jodit-react';
import { Briefcase, CalendarClock, MapPin, PenLine, Plus, Search, Trash2, Users } from 'lucide-react';
import { base_url } from '../../../layout/Title';
import { Modal, confirm, toastError } from '../Invoice/ui';
import { DateField, TextField } from '../Sales/fields';
import { today } from '../Sales/constants';
import './JobManagement.css';

const request = async (path, method = 'GET', body) => {
      const res = await fetch(`${base_url}/job-post/${path}`, {
            method,
            headers: { 'content-type': 'application/json', author: 'bright_future_soft', Authorization: `Bearer ${localStorage.getItem('token')}` },
            body: body && JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false) throw new Error(json.message || 'Request failed');
      return json.data;
};

// Kept outside the component: a new object on each render rebuilds the editor and loses what was typed.
const EDITOR = {
      height: 280,
      toolbarSticky: false,
      toolbarAdaptive: false,
      showCharsCounter: false,
      showWordsCounter: false,
      showXPathInStatusbar: false,
      placeholder: 'Role, requirements, benefits…',
      buttons: ['paragraph', 'bold', 'italic', 'underline', '|', 'ul', 'ol', '|', 'link', '|', 'undo', 'redo'],
};
const TYPES = ['Full time', 'Part time', 'Contract', 'Internship'];
const PLACES = ['On-site', 'Remote', 'Hybrid'];

const day = (value) => (Date.parse(value) ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'No deadline');
const isOpen = (job) => !job.dateline || job.dateline >= today();

function Choice({ label, value, options, onChange }) {
      const all = value && !options.includes(value) ? [...options, value] : options;
      return (
            <div className="jm-choice" role="group" aria-label={label}>
                  <span>{label}</span>
                  <div>{all.map((o) => <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)}>{o}</button>)}</div>
            </div>
      );
}

function JobForm({ job, onClose, onSaved }) {
      const isEdit = Boolean(job._id);
      const [f, setF] = useState(() => ({ job_position: job.job_position || '', job_type: job.job_type || '', workplace: job.workplace || '', vacancy: job.vacancy || '', dateline: job.dateline || '' }));
      const [initial] = useState(() => JSON.stringify(f));
      const description = useRef(job.description || '');
      const [saving, setSaving] = useState(false);
      const set = (key) => (value) => setF((x) => ({ ...x, [key]: value }));
      const dirty = () => JSON.stringify(f) !== initial || description.current !== (job.description || '');
      const close = async () => (!dirty() || await confirm('Your changes are not saved.', 'Discard')) && onClose();

      const submit = async (e) => {
            e.preventDefault();
            if (!f.job_position.trim()) return toastError(new Error('Job position is required'));
            setSaving(true);
            try {
                  const body = { ...f, description: description.current };
                  await (isEdit ? request(`update-job?job_post_id=${job._id}`, 'PUT', body) : request('add-job', 'POST', body));
                  onSaved();
            } catch (err) { toastError(err); setSaving(false); }
      };

      return (
            <Modal title={isEdit ? 'Edit job post' : 'New job post'} onClose={close} className="jm-modal" wide>
                  <form className="jm-form" onSubmit={submit}>
                        <TextField label="Job position" required value={f.job_position} onChange={(e) => set('job_position')(e.target.value)} />
                        <Choice label="Job type" value={f.job_type} options={TYPES} onChange={set('job_type')} />
                        <Choice label="Workplace" value={f.workplace} options={PLACES} onChange={set('workplace')} />
                        <div className="jm-two">
                              <TextField label="Vacancy" inputMode="numeric" value={f.vacancy} onChange={(e) => set('vacancy')(e.target.value)} />
                              <DateField label="Deadline" value={f.dateline} onChange={set('dateline')} />
                        </div>
                        <span className="jm-label">Description</span>
                        <div className="jm-editor">
                              <JoditEditor value={job.description || ''} config={EDITOR} onChange={(html) => { description.current = html; }} />
                        </div>
                        <footer>
                              <button type="button" className="jm-plain" onClick={close}>Cancel</button>
                              <button type="submit" className="jm-primary" disabled={saving}>{saving ? 'Saving…' : isEdit ? 'Update' : 'Publish'}</button>
                        </footer>
                  </form>
            </Modal>
      );
}

const JobManagement = ({ openNew = false }) => {
      const { data: jobs = [], isPending, error, refetch } = useQuery({ queryKey: ['job_data'], queryFn: async () => (await request('all-job')) || [] });
      const [editing, setEditing] = useState(openNew ? {} : null);
      const [filter, setFilter] = useState('all');
      const [q, setQ] = useState('');

      const remove = async (job) => {
            if (!(await confirm(`“${job.job_position}” will be removed permanently.`, 'Delete'))) return;
            try {
                  await request(`delete-job?job_post_id=${job._id}`, 'DELETE');
                  refetch();
            } catch (err) { toastError(err); }
      };

      const open = jobs.filter(isOpen).length;
      const needle = q.trim().toLowerCase();
      const shown = jobs.filter((job) => (filter === 'all' || isOpen(job) === (filter === 'open'))
            && (!needle || `${job.job_position} ${job.job_type} ${job.workplace}`.toLowerCase().includes(needle)));

      return (
            <div className="jm">
                  <header className="jm-head">
                        <div>
                              <h1>Job posts</h1>
                              <p>{open} open · {jobs.reduce((n, j) => n + (j.application_count || 0), 0)} applications</p>
                        </div>
                        <button type="button" className="jm-new" onClick={() => setEditing({})}><Plus size={20} /> New job post</button>
                  </header>

                  <div className="jm-tools">
                        <label className="jm-search">
                              <Search size={19} aria-hidden="true" />
                              <input type="search" aria-label="Search job posts" placeholder="Search position or type" value={q} onChange={(e) => setQ(e.target.value)} />
                        </label>
                        <div className="jm-filters" role="group" aria-label="Status">
                              {[['all', 'All', jobs.length], ['open', 'Open', open], ['closed', 'Closed', jobs.length - open]].map(([key, text, n]) => (
                                    <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>{text} <b>{n}</b></button>
                              ))}
                        </div>
                  </div>

                  {error ? <p className="jm-empty">{error.message}</p> : isPending ? <p className="jm-empty">Loading…</p> : shown.length === 0 ? (
                        <p className="jm-empty"><Briefcase size={34} />{jobs.length ? 'No job post matches.' : 'No job posts yet.'}</p>
                  ) : (
                        <div className="jm-list">
                              <div className="jm-row jm-th" aria-hidden="true"><span>Job position</span><span>Type</span><span>Workplace</span><span>Vacancy</span><span>Deadline</span><span>Applications</span><span>Actions</span></div>
                              {shown.map((job) => (
                                    <article key={job._id} className="jm-row">
                                          <div className="jm-name">
                                                <strong>{job.job_position}</strong>
                                                <em className={isOpen(job) ? 'jm-on' : ''}>{isOpen(job) ? 'Open' : 'Closed'}</em>
                                          </div>
                                          <span className="jm-type"><Briefcase size={14} />{job.job_type || '—'}</span>
                                          <span className="jm-place"><MapPin size={14} />{job.workplace || '—'}</span>
                                          <span className="jm-vac"><Users size={14} />{job.vacancy || '—'}<i> vacancy</i></span>
                                          <span className="jm-date"><CalendarClock size={14} />{day(job.dateline)}</span>
                                          <Link className="jm-apps" to={`/dashboard/job-management/apply_list?job_post_id=${job._id}`}><b>{job.application_count ?? 0}</b> applications</Link>
                                          <div className="jm-actions">
                                                <button type="button" className="jm-edit" onClick={() => setEditing(job)}><PenLine size={16} /> Edit</button>
                                                <button type="button" className="jm-del" onClick={() => remove(job)} aria-label={`Delete ${job.job_position}`} title="Delete"><Trash2 size={18} /></button>
                                          </div>
                                    </article>
                              ))}
                        </div>
                  )}

                  {editing && <JobForm key={editing._id || 'new'} job={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refetch(); }} />}
            </div>
      );
};

export default JobManagement;
