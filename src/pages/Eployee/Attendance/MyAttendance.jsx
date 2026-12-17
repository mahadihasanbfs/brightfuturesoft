import { MonthField, TextField } from '../Sales/fields';
import { useEffect, useState } from 'react';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ChevronDown, Download, FileText, History, Hourglass, LogIn, LogOut, Plus, Send } from 'lucide-react';
import Swal from 'sweetalert2';
import './m3.css';
import { api } from './api';
import Badge from './Badge';
import { fmtDay, fmtHours, fmtTime, localDate, localMonth } from './format';
import { lastMonths } from './performance';
import CalendarStrip from './CalendarStrip';
import MyLeave from './MyLeave';
import MyPerformance from './MyPerformance';
import ReportView from './ReportView';
import { Empty, Modal, PageHeader, Row, Table, Td, btnDanger, btnGhost, btnPrimary, card, toastError } from '../Invoice/ui';

// The current time, refreshed every second.
function useNow() {
      const [now, setNow] = useState(() => Date.now());
      useEffect(() => {
            const t = setInterval(() => setNow(Date.now()), 1000);
            return () => clearInterval(t);
      }, []);
      return now;
}

const MIN_REPORT = 10;

const REPORT_FIELDS = [
      { key: 'done', label: 'What did you finish today?', help: 'e.g. Built the leave approval screen' },
      { key: 'progress', label: 'Still in progress', add: 'In progress', help: 'e.g. Discord report, about 70% done' },
      { key: 'blockers', label: 'Blockers or help needed', add: 'Blocker', help: 'What is stopping you, and who can help' },
];

// Ending the day: a short three-part report. The server enforces the required part too.
function CheckoutModal({ rec, busy, onSubmit, onClose }) {
      // Always starts empty: each end of day is a fresh report.
      const [f, setF] = useState({ done: '', progress: '', blockers: '' });
      const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
      const [extra, setExtra] = useState([]); // optional fields the person asked for
      const left = MIN_REPORT - f.done.trim().length;
      const [now] = useState(() => Date.now());
      const live = rec?.open && rec?.sessions?.length ? Math.round((now - new Date(rec.sessions[rec.sessions.length - 1].in).getTime()) / 60000) : 0;
      const worked = (rec?.workedMinutes || 0) + Math.max(live, 0);
      return (
            <Modal title="End your day" onClose={onClose}>
                  <form onSubmit={(e) => { e.preventDefault(); onSubmit({ done: f.done.trim(), progress: f.progress.trim(), blockers: f.blockers.trim() }); }} className="eod">
                        <div className="eod-summary">
                              <p>{fmtHours(worked) === '-' ? '0h 00m' : fmtHours(worked)}</p>
                              <span>worked · {fmtTime(rec?.checkIn)} to {fmtTime(new Date(now).toISOString())}</span>
                        </div>
                        {REPORT_FIELDS.filter((x) => x.key === 'done' || extra.includes(x.key)).map(({ key, label, help }) => (
                              <div key={key}>
                                    <TextField label={label} multiline autoFocus required={key === 'done'} rows={key === 'done' ? 4 : 2} maxLength={1500} value={f[key]} onChange={set(key)} />
                                    <p className="eod-help">
                                          <span>{key === 'done' && left > 0 && f.done ? `${left} more character${left === 1 ? '' : 's'} needed` : help}</span>
                                          <span>{f[key].length}/1500</span>
                                    </p>
                              </div>
                        ))}
                        {extra.length < 2 && (
                              <div className="eod-chips">
                                    {REPORT_FIELDS.filter((x) => x.add && !extra.includes(x.key)).map((x) => <button key={x.key} type="button" onClick={() => setExtra((list) => [...list, x.key])}><Plus size={16} /> {x.add}</button>)}
                              </div>
                        )}
                        <p className="eod-note"><Send size={16} /> Your name, times and report are posted to the team's Discord.</p>
                        <div className="eod-actions">
                              <button type="button" className="eod-text" onClick={onClose}>Cancel</button>
                              <button className="eod-filled" disabled={busy || left > 0}><LogOut size={18} /> {busy ? 'Ending day…' : 'End day'}</button>
                        </div>
                  </form>
            </Modal>
      );
}

const STATE = {
      idle: { label: 'Not checked in', dot: 'bg-gray-500', tone: 'text-gray-300' },
      in: { label: 'In office', dot: 'bg-emerald-500', tone: 'text-emerald-300' },
      out: { label: 'Stepped out', dot: 'bg-amber-500', tone: 'text-amber-300' },
      ended: { label: 'Day ended', dot: 'bg-sky-500', tone: 'text-sky-300' },
};

const dur = (m) => (m === null ? '' : m < 1 ? '<1m' : m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`);
const sessionMins = (x) => (x.out ? Math.round((new Date(x.out) - new Date(x.in)) / 60000) : null);

// Sessions of the day. Long lists collapse to the latest few.
function SessionList({ sessions }) {
      const [all, setAll] = useState(false);
      const LIMIT = 4;
      const list = all ? sessions : sessions.slice(-LIMIT);
      return (
            <div>
                  <ol className="ml-1.5 space-y-4 border-l-2 border-white/10 pl-5">
                        {list.map((x) => (
                              <li key={x.in} className="relative flex items-center justify-between gap-3">
                                    <span aria-hidden="true" className={`absolute -left-[1.72rem] top-1.5 h-3 w-3 rounded-full ${x.out ? 'bg-blue-500' : 'animate-pulse bg-emerald-500'}`} />
                                    <span className="text-sm tabular-nums text-gray-200">{fmtTime(x.in)} to {x.out ? fmtTime(x.out) : <b className="text-emerald-400">now</b>}</span>
                                    <span className="text-xs font-semibold tabular-nums text-gray-400">{dur(sessionMins(x))}</span>
                              </li>
                        ))}
                  </ol>
                  {sessions.length > LIMIT && (
                        <button onClick={() => setAll((v) => !v)} className="mt-4 text-sm font-semibold text-blue-300 hover:underline">{all ? 'Show fewer' : `Show all ${sessions.length} sessions`}</button>
                  )}
            </div>
      );
}

function TodayCard() {
      const qc = useQueryClient();
      const { data, isPending, error } = useQuery({ queryKey: ['att-today'], queryFn: () => api('/today') });
      const refresh = () => {
            qc.invalidateQueries({ queryKey: ['att-today'] });
            qc.invalidateQueries({ queryKey: ['att-my'] });
      };
      const [checkingOut, setCheckingOut] = useState(false);
      const punch = useMutation({
            mutationFn: ({ kind, body }) => api(`/${kind}`, { method: 'POST', body }),
            onSuccess: (_d, { kind, body }) => {
                  refresh();
                  setCheckingOut(false);
                  Swal.fire({ icon: 'success', title: kind === 'check-in' ? 'Checked in' : body?.endDay ? 'Day ended. Report sent.' : 'Checked out', timer: 1600, showConfirmButton: false });
            },
            onError: (e) => { toastError(e); refresh(); },
      });
      const now = useNow();

      const rec = data?.record;
      const state = !rec ? 'idle' : rec.open ? 'in' : rec.dayClosedAt ? 'ended' : 'out';
      const st = STATE[state];
      const busy = isPending || punch.isPending;
      const open = rec?.open && rec?.sessions?.length ? rec.sessions[rec.sessions.length - 1] : null;
      // Counts the running session too, so the total moves while you are in.
      const worked = (rec?.workedMinutes || 0) + (open ? Math.max(Math.floor((now - new Date(open.in).getTime()) / 60000), 0) : 0);
      const lastOut = rec?.sessions?.length ? rec.sessions[rec.sessions.length - 1].out : null;
      const big = 'w-full !py-4 !text-base';

      return (
            <section className="space-y-4">
                  <div className={`${card} p-5 sm:p-6`}>
                        <div className="flex items-center justify-between gap-3">
                              <p className="text-sm text-gray-400">{new Date(now).toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka', weekday: 'short', day: 'numeric', month: 'short' })}</p>
                              <p className={`inline-flex items-center gap-2 text-sm font-semibold ${st.tone}`}>
                                    <span className={`h-2 w-2 rounded-full ${st.dot} ${state === 'in' ? 'animate-pulse' : ''}`} /> {st.label}
                                    {rec && <Badge status={rec.status} />}
                              </p>
                        </div>

                        <div className="mt-6 text-center">
                              <p className="text-5xl font-bold tabular-nums tracking-tight text-white">{Math.floor(worked / 60)}h {String(worked % 60).padStart(2, '0')}m</p>
                              <p className="mt-1 text-sm text-gray-400">worked today</p>
                              <p className="mt-3 text-sm font-semibold tabular-nums text-gray-300">{new Date(now).toLocaleTimeString('en-US', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</p>
                        </div>

                        {error ? <p className="mt-4 text-center text-sm text-red-400">{error.message}</p> : (
                              <dl className="mt-5 grid grid-cols-3 divide-x divide-white/10 text-center">
                                    {[['First in', isPending ? '…' : fmtTime(rec?.checkIn)], ['Last out', isPending ? '…' : rec?.open ? 'In office' : fmtTime(lastOut)], ['Sessions', rec?.sessions?.length || 0]].map(([label, value]) => (
                                          <div key={label} className="px-1"><dt className="text-xs text-gray-500">{label}</dt><dd className="mt-0.5 text-base font-semibold tabular-nums">{value}</dd></div>
                                    ))}
                              </dl>
                        )}

                        <div className={`mt-6 grid gap-3 ${state === 'in' || state === 'out' ? 'grid-cols-2' : ''}`}>
                              {state === 'in'
                                    ? <button className={`${btnGhost} ${big}`} disabled={busy} onClick={() => punch.mutate({ kind: 'check-out' })}><LogOut size={18} /> Check out</button>
                                    : <button className={`${btnPrimary} ${big}`} disabled={busy} onClick={() => punch.mutate({ kind: 'check-in' })}><LogIn size={18} /> {state === 'idle' ? 'Check in' : 'Check in again'}</button>}
                              {(state === 'in' || state === 'out') && <button className={`${btnDanger} ${big}`} disabled={busy} onClick={() => setCheckingOut(true)}><FileText size={18} /> End day</button>}
                        </div>
                        <p className="mt-3 text-center text-xs text-gray-500">
                              {state === 'in' ? 'Check out for a break. End day sends your report.' : state === 'out' ? 'Back at work, or done for today?' : state === 'ended' ? 'Your day is closed.' : 'Start your day.'}
                        </p>
                  </div>

                  {rec?.sessions?.length > 0 && (
                        <div className={`${card} p-5`}>
                              <h3 className="mb-4 font-semibold">Today’s sessions</h3>
                              <SessionList sessions={rec.sessions} />
                        </div>
                  )}

                  {rec?.report && (
                        <div className={`${card} p-5`}>
                              <div className="mb-3 flex items-center justify-between">
                                    <h3 className="flex items-center gap-2 font-semibold"><FileText size={16} className="text-gray-400" /> Today’s report</h3>
                                    {rec.reportAt && <span className="text-xs text-gray-500">Sent {fmtTime(rec.reportAt)}</span>}
                              </div>
                              <ReportView parts={rec.reportParts} report={rec.report} />
                        </div>
                  )}
                  {checkingOut && <CheckoutModal rec={rec} busy={punch.isPending} onSubmit={(parts) => punch.mutate({ kind: 'check-out', body: { ...parts, endDay: true } })} onClose={() => setCheckingOut(false)} />}
            </section>
      );
}

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

// Month totals + calendar.
function MonthSummary({ data, title }) {
      const s = data.summary;
      return (
            <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-3">
                        <h3 className="font-semibold">{title}</h3>
                        <p className="text-sm text-gray-400"><b className="tabular-nums text-gray-200">{fmtHours(s.workedMinutes) === '-' ? '0h' : fmtHours(s.workedMinutes)}</b> in {s.workingDays} working days</p>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                        {[['Present', s.present, 'text-emerald-400'], ['Late', s.late, 'text-amber-400'], ['Leave', s.leave, 'text-sky-400'], ['Absent', s.absent, 'text-red-400']].map(([label, value, tone]) => (
                              <div key={label} className={`${card} px-1 py-3 text-center`}>
                                    <p className={`text-2xl font-bold tabular-nums ${tone}`}>{value}</p>
                                    <p className="text-xs text-gray-400">{label}</p>
                              </div>
                        ))}
                  </div>
                  <CalendarStrip days={data.days} />
            </div>
      );
}

function PendingLeaveBanner({ onOpen }) {
      const { data: leaves = [] } = useQuery({ queryKey: ['att-my-leaves'], queryFn: () => api('/my-leaves') });
      const pending = leaves.filter((l) => l.status === 'pending').length;
      if (!pending) return null;
      return (
            <button onClick={onOpen} className="flex w-full items-center gap-3 rounded-2xl border border-amber-500/30 px-5 py-3 text-left text-sm text-amber-300 transition hover:bg-amber-500/10">
                  <Hourglass size={16} />
                  <span><b>{pending}</b> leave request{pending === 1 ? ' is' : 's are'} waiting for approval. Those days count as absent until approved.</span>
            </button>
      );
}

// The latest earlier days that have a report, newest first. The first one opens by default.
function PreviousReports({ onSeeAll }) {
      const months = lastMonths(2);
      const results = useQueries({ queries: months.map((m) => ({ queryKey: ['att-my', m], queryFn: () => api(`/my?month=${m}`) })) });
      const today = localDate();
      const days = results.flatMap((r) => r.data?.days || []).filter((d) => d.report && d.date < today).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5);
      if (results.every((r) => r.isPending)) return null;
      return (
            <div className="rounded-2xl border border-white/10 p-6">
                  <div className="mb-4 flex items-center justify-between">
                        <h3 className="flex items-center gap-2 font-semibold"><History size={16} className="text-gray-400" /> Previous reports</h3>
                        <button onClick={onSeeAll} className="text-xs font-medium text-blue-300 hover:underline">See all</button>
                  </div>
                  {days.length === 0 ? <p className="text-sm text-gray-500">No earlier reports yet. They appear here after you end a day.</p> : (
                        <div className="divide-y divide-white/10">
                              {days.map((d, i) => (
                                    <details key={d.date} open={i === 0} className="group py-3 first:pt-0 last:pb-0">
                                          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm">
                                                <span className="font-medium">{fmtDay(d.date)}{i === 0 && <span className="ml-2 rounded-full bg-blue-500/15 px-2 py-0.5 text-[11px] font-semibold text-blue-300">Latest</span>}</span>
                                                <span className="flex items-center gap-3 text-xs text-gray-500">
                                                      {d.reportParts?.blockers && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-300">blocker</span>}
                                                      {fmtHours(d.workedMinutes) !== '-' && <span>{fmtHours(d.workedMinutes)}</span>}
                                                      <ChevronDown size={14} className="transition group-open:rotate-180" />
                                                </span>
                                          </summary>
                                          <div className="mt-3"><ReportView parts={d.reportParts} report={d.report} /></div>
                                    </details>
                              ))}
                        </div>
                  )}
            </div>
      );
}

function Overview({ goLeave, goReport }) {
      const month = localMonth();
      const { data, isPending, error } = useQuery({ queryKey: ['att-my', month], queryFn: () => api(`/my?month=${month}`) });
      return (
            <div className="space-y-4">
                  <PendingLeaveBanner onOpen={goLeave} />
                  <div className="grid items-start gap-6 lg:grid-cols-2">
                        <TodayCard />
                        <div className="space-y-6">
                              {error ? <Empty>{error.message}</Empty> : isPending || !data?.days ? <Empty>Loading…</Empty> : <MonthSummary data={data} title="This month" />}
                              <PreviousReports onSeeAll={goReport} />
                        </div>
                  </div>
            </div>
      );
}

function Report() {
      const [month, setMonth] = useState(localMonth());
      const [viewing, setViewing] = useState(null);
      const { data, isPending, error } = useQuery({ queryKey: ['att-my', month], queryFn: () => api(`/my?month=${month}`) });
      const exportCsv = () => {
            const lines = [['Date', 'Status', 'Check in', 'Check out', 'Worked', 'Daily report'], ...(data?.days || []).map((d) => [d.date, d.status, fmtTime(d.checkIn), d.open ? 'in office' : fmtTime(d.checkOut), fmtHours(d.workedMinutes), d.report])];
            const url = URL.createObjectURL(new Blob([lines.map((l) => l.map(csvCell).join(',')).join('\n')], { type: 'text/csv' }));
            Object.assign(document.createElement('a'), { href: url, download: `my-attendance-${month}.csv` }).click();
            URL.revokeObjectURL(url);
      };
      return (
            <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                        <MonthField className="w-full sm:w-60" value={month} onChange={setMonth} />
                        <button className={btnGhost} disabled={!data?.days} onClick={exportCsv}><Download size={16} /> Export CSV</button>
                  </div>
                  {error ? <Empty>{error.message}</Empty> : isPending ? <Empty>Loading…</Empty> : !data?.days ? <Empty>No report came back for this month. Refresh the page and try again.</Empty> : (
                        <>
                              <MonthSummary data={data} title="Month summary" />
                              {/* Phones get a list; the table needs a wider screen. */}
                              <ul className="space-y-2 sm:hidden">
                                    {data.days.filter((d) => d.checkIn || d.report).slice().reverse().map((d) => (
                                          <li key={d.date} className={`${card} p-4`}>
                                                <div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold">{fmtDay(d.date)}</p><Badge status={d.status} /></div>
                                                <div className="mt-2 flex items-center justify-between gap-3 text-sm text-gray-400">
                                                      <span className="tabular-nums">{fmtTime(d.checkIn)} to {d.open ? 'now' : fmtTime(d.checkOut)}</span>
                                                      <span className="font-semibold tabular-nums text-gray-200">{fmtHours(d.workedMinutes)}</span>
                                                </div>
                                                {d.report && <button className="mt-2 text-sm font-semibold text-blue-300" onClick={() => setViewing(d)}>View report</button>}
                                          </li>
                                    ))}
                                    {!data.days.some((d) => d.checkIn || d.report) && <li><Empty>No check-ins this month.</Empty></li>}
                              </ul>
                              <div className="hidden sm:block">
                              <Table head={['Date', 'Status', 'Check in', 'Check out', 'Worked', 'Daily report']}>
                                    {data.days.map((d) => (
                                          <Row key={d.date}>
                                                <Td className="font-medium">{fmtDay(d.date)}</Td>
                                                <Td><Badge status={d.status} /></Td>
                                                <Td>{fmtTime(d.checkIn)}</Td>
                                                <Td>{d.open ? <span className="text-emerald-400">in office</span> : fmtTime(d.checkOut)}</Td>
                                                <Td>{fmtHours(d.workedMinutes)}</Td>
                                                <Td>{d.report ? <button className="text-sm font-medium text-blue-300 hover:underline" onClick={() => setViewing(d)}>View report</button> : <span className="text-gray-500">-</span>}</Td>
                                          </Row>
                                    ))}
                              </Table>
                              </div>
                        </>
                  )}
                  {viewing && <Modal title={`Report · ${fmtDay(viewing.date)}`} onClose={() => setViewing(null)}><ReportView parts={viewing.reportParts} report={viewing.report} /></Modal>}
            </div>
      );
}

const TABS = [['overview', 'Overview'], ['performance', 'Performance'], ['report', 'Report'], ['leave', 'Leave']];

// Any signed-in employee.
export default function MyAttendance() {
      const [tab, setTab] = useState('overview');
      return (
            <main className="m3 w-full space-y-4 p-4 pb-24 text-white sm:space-y-6 sm:p-8">
                  <div className="hidden sm:block"><PageHeader title="Attendance" subtitle="Check in, track your performance and request leave." /></div>
                  <nav className="m3-tabs" role="tablist">
                        {TABS.map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className="m3-tab">{label}</button>)}
                  </nav>
                  {tab === 'overview' && <Overview goLeave={() => setTab('leave')} goReport={() => setTab('report')} />}
                  {tab === 'performance' && <MyPerformance />}
                  {tab === 'report' && <Report />}
                  {tab === 'leave' && <MyLeave />}
            </main>
      );
}
