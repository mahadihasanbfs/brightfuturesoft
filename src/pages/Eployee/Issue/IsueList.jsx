import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Check, CircleUserRound, Eye, Inbox, Plus, Search, Trash2, X } from 'lucide-react';
import { base_url } from '../../../layout/Title';
import { AuthContext } from '../../../context/UseContext/AuthProvider';
import { confirm, toastError } from '../Invoice/ui';
import ViewIssue from './ViewIssue';
import { STATUS, actionsFor, fullDate, readIssue } from './issue';
import './IssueList.css';

const request = async (path, options) => {
      const res = await fetch(`${base_url}/issue/${path}`, { ...options, headers: { 'content-type': 'application/json', author: 'bright_future_soft' } });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || 'Request failed');
      return json.data;
};

const FILTERS = [['all', 'All'], ['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected']];

const IssueList = () => {
      const { user } = useContext(AuthContext);
      const qc = useQueryClient();
      const [filter, setFilter] = useState('all');
      const [q, setQ] = useState('');
      const [openId, setOpenId] = useState(null);

      const { data: issues = [], isPending, error } = useQuery({
            queryKey: ['issue_data', user?.name],
            queryFn: () => request(`get-issue?author_name=${encodeURIComponent(user?.name)}`),
            enabled: Boolean(user?.name),
      });

      const change = useMutation({
            mutationFn: ({ id, status }) => (status
                  ? request(`update-issue?issue_id=${id}`, { method: 'PUT', body: JSON.stringify({ status }) })
                  : request(`delete-issue?issue_id=${id}`, { method: 'DELETE' })),
            onSuccess: () => qc.invalidateQueries({ queryKey: ['issue_data'] }),
            onError: toastError,
      });
      const setStatus = (issue, status) => change.mutate({ id: issue._id, status });
      const remove = async (issue) => {
            if (!(await confirm(`Issue #${issue.issue_number} will be removed permanently.`, 'Delete'))) return;
            setOpenId(null);
            change.mutate({ id: issue._id });
      };

      const needle = q.trim().toLowerCase();
      const rows = issues
            .map((issue) => ({ issue, info: readIssue(issue.body) }))
            .filter(({ issue, info }) => (filter === 'all' || issue.status === filter)
                  && (!needle || `#${issue.issue_number} ${issue.subject} ${issue.author_name} ${info.text}`.toLowerCase().includes(needle)));
      const shown = issues.find((i) => i._id === openId);
      const detail = { userName: user?.name, busy: change.isPending, onStatus: setStatus, onDelete: remove };

      return (
            <div className="il">
                  <header className="il-top">
                        <div>
                              <h1>Issues Submission</h1>
                              <p>If you have any issue please create a new issue</p>
                        </div>
                        <Link to="/dashboard/issue-submit/new" className="il-btn filled il-new"><Plus size={18} /> Create New Issue</Link>
                  </header>

                  <section className="il-card">
                        <div className="il-tools">
                              <div className="il-tabs" role="group" aria-label="Filter by status">
                                    {FILTERS.map(([key, label]) => (
                                          <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>
                                                {label} <b>{key === 'all' ? issues.length : issues.filter((i) => i.status === key).length}</b>
                                          </button>
                                    ))}
                              </div>
                              <label className="il-search">
                                    <Search size={18} aria-hidden="true" />
                                    <input type="search" aria-label="Search issues" placeholder="Search issues" value={q} onChange={(e) => setQ(e.target.value)} />
                              </label>
                        </div>

                        {error ? <p className="il-empty">{error.message}</p> : isPending ? <p className="il-empty">Loading…</p> : rows.length === 0 ? (
                              <p className="il-empty"><Inbox size={36} />{issues.length ? 'No issue matches.' : 'No issues yet.'}</p>
                        ) : (
                              <table>
                                    <thead>
                                          <tr>
                                                <th>Issue number</th>
                                                <th>Employee name</th>
                                                <th>Subject</th>
                                                <th>Publish date</th>
                                                <th>Status</th>
                                                <th>Action</th>
                                          </tr>
                                    </thead>
                                    <tbody>
                                          {rows.map(({ issue }) => {
                                                const status = STATUS[issue.status] || STATUS.pending;
                                                const can = actionsFor(issue, user?.name);
                                                return (
                                                      <tr key={issue._id}>
                                                            <td className="il-no"># {issue.issue_number}</td>
                                                            <td className="il-by"><span><CircleUserRound size={17} aria-hidden="true" />{issue.author_name}</span></td>
                                                            <td className="il-subject"><button type="button" onClick={() => setOpenId(issue._id)}>{issue.subject}</button></td>
                                                            <td className="il-date"><span><CalendarDays size={16} aria-hidden="true" />{fullDate(issue.issue_date)}</span></td>
                                                            <td className="il-state"><span className={`il-pill ${status.tone}`}>{status.icon}{status.label}</span></td>
                                                            <td className="il-act">
                                                                  <div>
                                                                        <button type="button" className="il-btn outline" onClick={() => setOpenId(issue._id)}><Eye size={16} /> View Issue</button>
                                                                        {can.accept && <button type="button" className="il-btn accept" disabled={change.isPending} onClick={() => setStatus(issue, 'approved')}><Check size={16} /> Accept Issue</button>}
                                                                        {can.reject && <button type="button" className="il-btn danger" disabled={change.isPending} onClick={() => setStatus(issue, 'rejected')}><X size={16} /> Reject</button>}
                                                                        {can.remove && <button type="button" className="il-btn danger" disabled={change.isPending} onClick={() => remove(issue)}><Trash2 size={16} /> {issue.status === 'pending' ? 'Remove' : 'Delete Issue'}</button>}
                                                                  </div>
                                                            </td>
                                                      </tr>
                                                );
                                          })}
                                    </tbody>
                              </table>
                        )}
                  </section>

                  {shown && <ViewIssue issue={shown} {...detail} onClose={() => setOpenId(null)} />}
            </div>
      );
};

export default IssueList;
