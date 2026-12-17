import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Camera, CheckCircle2, ExternalLink, Loader2, LocateFixed, Mail, MapPin, MapPinPlus, MessageCircle, NotebookPen, Pencil, Phone, Share2, Target, Trash2, User, X } from 'lucide-react';
import Swal from 'sweetalert2';
import uploadImage from '../../../Hook/ImageUpload';
import { Empty, Modal, btnGhost, btnPrimary, card, confirm, toastError } from '../Invoice/ui';
import { api } from './api';
import { OUTCOMES, STAGES, bdt, fmtWhen, stageOf, today } from './constants';
import LeadForm from './LeadForm';
import MapPreview from './MapPreview';
import { useLiveGps } from './gps';
import { promptDialog } from '../../../Hook/confirmDialog';
import { whatsappLink } from '../Contact/contactUtils';
import { DateField, TextField } from './fields';

const PURPOSES = ['First visit', 'Product demo', 'Follow up', 'Proposal', 'Payment'];
const heading = 'mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-400';
const chip = (on) => `sl-chip rounded-full border px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${on ? 'border-blue-500 bg-blue-500/15 text-blue-300' : 'border-white/10 text-gray-400 hover:bg-white/5'}`;
const dayLabel = (day) => new Date(`${day}T00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

function VisitForm({ lead, onSaved }) {
      const { status, gps, error, locate, approximate } = useLiveGps();
      const [f, setF] = useState({ purpose: '', outcome: '', notes: '', nextFollowUp: lead.nextFollowUp || '', stage: lead.stage });
      const [files, setFiles] = useState([]);
      const put = (k, v) => setF((x) => ({ ...x, [k]: v }));
      const save = useMutation({
            mutationFn: async () => {
                  const photos = (await Promise.all(files.map(uploadImage))).filter(Boolean);
                  if (files.length && photos.length !== files.length) throw new Error('A photo failed to upload. Try again.');
                  return api(`/leads/${lead._id}/visits`, { method: 'POST', body: { ...f, photos, gps } });
            },
            onSuccess: () => { Swal.fire({ icon: 'success', title: 'Visit saved', timer: 1200, showConfirmButton: false }); onSaved(); },
            onError: toastError,
      });
      return (
            <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className={`${card} sl-visit space-y-5 p-5`}>
                  <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              {status === 'locating' && <span className="inline-flex items-center gap-1.5 text-gray-400"><Loader2 size={13} className="animate-spin" /> Getting your location…</span>}
                              {status === 'ok' && <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300"><CheckCircle2 size={13} /> {approximate ? 'Approximate location' : 'Location captured'} ±{Math.round(gps.accuracy)}m</span>}
                              {status === 'error' && <span className="max-w-md text-amber-300">{error}</span>}
                              <button type="button" onClick={locate} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-gray-300 hover:bg-white/10"><LocateFixed size={12} /> Retry</button>
                        </div>
                        {gps && <MapPreview gps={gps} height={120} />}
                        {status !== 'ok' && <p className="text-xs text-amber-300">Without a location this visit will show “No location” to your manager.</p>}
                  </div>

                  <div>
                        <span className={heading}>Purpose</span>
                        <div className="mb-2 flex flex-wrap gap-2">{PURPOSES.map((p) => <button key={p} type="button" onClick={() => put('purpose', p)} aria-pressed={f.purpose === p} className={chip(f.purpose === p)}>{p}</button>)}</div>
                        <TextField label="Or type another purpose" icon={<Target size={18} />} value={f.purpose} onChange={(e) => put('purpose', e.target.value)} />
                  </div>
                  <div>
                        <span className={heading}>Outcome</span>
                        <div className="flex flex-wrap gap-2">{OUTCOMES.map((o) => <button key={o} type="button" onClick={() => put('outcome', f.outcome === o ? '' : o)} aria-pressed={f.outcome === o} className={chip(f.outcome === o)}>{o}</button>)}</div>
                  </div>
                  <TextField label="What was discussed?" icon={<NotebookPen size={18} />} multiline value={f.notes} onChange={(e) => put('notes', e.target.value)} />

                  <div>
                        <span className={heading}>Photos</span>
                        <div className="flex flex-wrap gap-2">
                              {files.map((file, i) => (
                                    <span key={i} className="relative">
                                          <img src={URL.createObjectURL(file)} alt="" className="h-20 w-20 rounded-xl object-cover" />
                                          <button type="button" onClick={() => setFiles((l) => l.filter((_, j) => j !== i))} className="absolute -right-1.5 -top-1.5 rounded-full p-1" style={{ background: '#dc2626', color: '#fff' }} aria-label="Remove photo"><X size={12} /></button>
                                    </span>
                              ))}
                              {files.length < 6 && (
                                    <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-white/15 text-gray-400 hover:border-blue-500/60 focus-within:ring-2 focus-within:ring-blue-500">
                                          <Camera size={20} /><span className="text-[11px]">Add photo</span>
                                          <input type="file" accept="image/*" capture="environment" multiple className="sr-only" onChange={(e) => setFiles((l) => [...l, ...Array.from(e.target.files)].slice(0, 6))} />
                                    </label>
                              )}
                        </div>
                  </div>

                  <div>
                        <span className={heading}>Move deal to</span>
                        <div className="flex flex-wrap gap-2">{STAGES.filter((s) => s.id !== 'lost').map((s) => <button key={s.id} type="button" onClick={() => put('stage', s.id)} aria-pressed={f.stage === s.id} className={chip(f.stage === s.id)}>{s.label}</button>)}</div>
                  </div>
                  <DateField label="Next follow-up" value={f.nextFollowUp} onChange={(day) => put('nextFollowUp', day)} />

                  <div className="sl-actions"><button className={`${btnPrimary} w-full !py-3`} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save visit'}</button></div>
            </form>
      );
}

function Timeline({ visits, canDelete, onDelete }) {
      if (!visits.length) return <Empty>No visits logged yet.</Empty>;
      return (
            <ol className="space-y-4 border-l-2 border-white/10 pl-5">
                  {visits.map((v) => (
                        <li key={v._id} className={`${card} relative space-y-3 p-4`}>
                              <span aria-hidden="true" className="absolute -left-[1.72rem] top-5 h-3 w-3 rounded-full bg-blue-500" />
                              <div className="flex items-start justify-between gap-3">
                                    <div>
                                          <p className="text-sm font-semibold">{v.purpose || 'Visit'}</p>
                                          <p className="text-xs text-gray-400">{fmtWhen(v.at)} · {v.userName}</p>
                                    </div>
                                    {canDelete(v) && <button onClick={() => onDelete(v)} className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/15" aria-label="Delete visit"><Trash2 size={14} /></button>}
                              </div>
                              {v.outcome && <span className="inline-block rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-300">{v.outcome}</span>}
                              {v.notes && <p className="whitespace-pre-wrap text-sm text-gray-300">{v.notes}</p>}
                              {v.photos?.length > 0 && (
                                    <div className="flex flex-wrap gap-2">
                                          {v.photos.map((p) => <a key={p} href={p} target="_blank" rel="noreferrer"><img src={p} alt="Visit" loading="lazy" className="h-20 w-20 rounded-lg object-cover transition hover:opacity-80" /></a>)}
                                    </div>
                              )}
                              <MapPreview gps={v.gps} height={120} />
                        </li>
                  ))}
            </ol>
      );
}

// Where the deal stands. Each step is a button that moves it there.
function Stages({ stage, onMove, busy }) {
      const path = STAGES.filter((s) => s.id !== 'lost');
      const at = path.findIndex((s) => s.id === stage);
      return (
            <div className="flex flex-wrap items-center gap-2">
                  <div role="group" aria-label="Deal stage" className="flex min-w-0 basis-full gap-1 sm:flex-1 sm:basis-0">
                        {path.map((s, i) => (
                              <button key={s.id} type="button" disabled={busy || s.id === stage} onClick={() => onMove(s.id)} aria-pressed={s.id === stage} title={s.label} className="min-w-0 flex-1 rounded-lg px-0.5 pb-1 pt-2 text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 enabled:hover:bg-white/5">
                                    <span className="block h-1.5 rounded-full" style={{ background: i <= at ? STAGES[at].color : 'rgba(148,163,184,.35)' }} />
                                    <span className={`sr-only mt-1.5 truncate text-xs font-semibold sm:not-sr-only sm:block ${s.id === stage ? s.tone : 'text-gray-500'}`}>{s.label}</span>
                              </button>
                        ))}
                  </div>
                  <span className={`text-sm font-semibold sm:hidden ${stageOf(stage).tone}`}>Stage: {stageOf(stage).label}</span>
                  <button type="button" disabled={busy || stage === 'lost'} onClick={() => onMove('lost')} aria-pressed={stage === 'lost'} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${stage === 'lost' ? 'ml-auto border-red-500 bg-red-500/15 sm:ml-0 text-red-400' : 'ml-auto border-white/10 text-gray-400 hover:bg-red-500/15 hover:text-red-400 sm:ml-0'}`}>{stage === 'lost' ? 'Lost' : 'Mark lost'}</button>
            </div>
      );
}

const Info = ({ icon, label, children }) => (
      <div className="flex gap-3">
            <span className="mt-0.5 text-gray-500">{icon}</span>
            <div className="min-w-0"><dt className="text-xs text-gray-500">{label}</dt><dd className="break-words text-sm text-gray-200">{children}</dd></div>
      </div>
);

// Newest first: which stage the deal reached, who moved it and when.
function History({ history }) {
      const [all, setAll] = useState(false);
      const items = [...history].reverse();
      return (
            <section className={`${card} ld-history p-4`}>
                  <h4>Stage history <span>{items.length}</span></h4>
                  <ol>
                        {(all ? items : items.slice(0, 3)).map((h, i) => (
                              <li key={`${h.at}-${i}`} style={{ '--c': stageOf(h.to).color }}>
                                    <p><b>{stageOf(h.to).label}</b>{i === 0 && <em>Current</em>}</p>
                                    <small>{h.from ? `Moved from ${stageOf(h.from).label}` : 'Lead created'}</small>
                                    <small>{h.by} · <time dateTime={h.at}>{fmtWhen(h.at)}</time></small>
                              </li>
                        ))}
                  </ol>
                  {items.length > 3 && <button type="button" onClick={() => setAll((v) => !v)}>{all ? 'Show less' : `Show all ${items.length}`}</button>}
            </section>
      );
}

const action = 'flex flex-1 flex-col items-center gap-1 rounded-xl border border-white/10 py-2.5 text-xs font-semibold text-gray-200 hover:bg-white/5';

export default function LeadDetail({ id, me, admin, onClose }) {
      const qc = useQueryClient();
      const [editing, setEditing] = useState(false);
      const [pane, setPane] = useState('visits'); // phones show one of the two columns
      const [logging, setLogging] = useState(null); // null: open only while there are no visits yet
      const { data: lead, error, refetch } = useQuery({ queryKey: ['sales-lead', id], queryFn: () => api(`/leads/${id}`) });
      const refresh = () => { refetch(); qc.invalidateQueries({ queryKey: ['sales-leads'] }); qc.invalidateQueries({ queryKey: ['sales-summary'] }); qc.invalidateQueries({ queryKey: ['sales-visits'] }); qc.invalidateQueries({ queryKey: ['sales-monitor'] }); };

      const move = useMutation({
            mutationFn: async (stage) => {
                  let lostReason;
                  if (stage === 'lost') {
                        const reason = await promptDialog({ title: 'Why was this deal lost?', label: 'Reason', placeholder: 'What happened?', requiredMessage: 'A reason helps the team learn', confirmText: 'Mark lost', tone: 'danger' });
                        if (reason === null) return null;
                        lostReason = reason;
                  }
                  return api(`/leads/${id}`, { method: 'PUT', body: { stage, lostReason } });
            },
            onSuccess: refresh,
            onError: toastError,
      });
      const remove = useMutation({ mutationFn: () => api(`/leads/${id}`, { method: 'DELETE' }), onSuccess: () => { refresh(); onClose(); }, onError: toastError });
      const delVisit = useMutation({ mutationFn: (v) => api(`/visits/${v._id}`, { method: 'DELETE' }), onSuccess: refresh, onError: toastError });

      if (error) return <Modal title="Lead" onClose={onClose} className="sl-dialog"><Empty>{error.message}</Empty></Modal>;
      if (!lead) return <Modal title="Lead" onClose={onClose} className="sl-dialog"><Empty>Loading…</Empty></Modal>;

      const open = lead.stage !== 'won' && lead.stage !== 'lost';
      const showForm = open && (logging ?? lead.visits.length === 0);
      const whatsapp = lead.phone && whatsappLink(lead.phone);
      const lastSpot = lead.visits.find((v) => v.gps)?.gps;
      const name = lead.contactName || lead.company;

      return (
            <Modal title={lead.company || lead.contactName} onClose={onClose} wide className="sl-dialog">
                  <div className="ld space-y-6">
                        <div className={`${card} ld-summary space-y-3 p-4`}>
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                    <p className="text-2xl font-bold tabular-nums">{bdt(lead.value)}</p>
                                    {lead.nextFollowUp && <p className={`text-sm font-semibold ${open && lead.nextFollowUp < today() ? 'text-red-400' : 'text-amber-300'}`}>Follow up {dayLabel(lead.nextFollowUp)}</p>}
                              </div>
                              <Stages stage={lead.stage} busy={move.isPending} onMove={(stage) => move.mutate(stage)} />
                              {lead.stage === 'lost' && lead.lostReason && <p className="rounded-xl border border-red-500/30 px-3 py-2 text-sm text-red-300">Lost: {lead.lostReason}</p>}
                        </div>

                        <div className="sl-panes" role="tablist">
                              {[['visits', `Visits (${lead.visits.length})`], ['details', 'Details']].map(([k, label]) => <button key={k} type="button" role="tab" aria-selected={pane === k} onClick={() => setPane(k)}>{label}</button>)}
                        </div>

                        <div className="ld-grid grid items-start gap-6 lg:grid-cols-5" data-pane={pane}>
                              <div className="sl-details space-y-4 lg:col-span-2">
                                    <div className={`${card} space-y-4 p-4`}>
                                          <div className="flex items-center gap-3">
                                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-500/15 text-lg font-bold text-blue-300">{name?.trim().charAt(0).toUpperCase() || '?'}</span>
                                                <div className="min-w-0">
                                                      <p className="truncate font-semibold">{name}</p>
                                                      {lead.designation && <p className="truncate text-xs text-gray-400">{lead.designation}</p>}
                                                </div>
                                          </div>
                                          {(lead.phone || lead.email) && (
                                                <div className="flex gap-2">
                                                      {lead.phone && <a href={`tel:${lead.phone}`} className={action}><Phone size={16} />Call</a>}
                                                      {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer" className={action}><MessageCircle size={16} />WhatsApp</a>}
                                                      {lead.email && <a href={`mailto:${lead.email}`} className={action}><Mail size={16} />Email</a>}
                                                </div>
                                          )}
                                          <dl className="space-y-3">
                                                {lead.phone && <Info icon={<Phone size={14} />} label="Phone">{lead.phone}</Info>}
                                                {lead.email && <Info icon={<Mail size={14} />} label="Email">{lead.email}</Info>}
                                                {lead.interest && <Info icon={<Briefcase size={14} />} label="Interested in">{lead.interest}</Info>}
                                                <Info icon={<Share2 size={14} />} label="Source"><span className="capitalize">{lead.source}</span></Info>
                                                <Info icon={<User size={14} />} label="Owner">{lead.ownerName}</Info>
                                          </dl>
                                          {lead.notes && <p className="whitespace-pre-wrap rounded-xl bg-white/5 p-3 text-sm text-gray-300">{lead.notes}</p>}
                                    </div>

                                    {(lead.address || lastSpot) && (
                                          <div className={`${card} space-y-3 p-4`}>
                                                {lead.address && (
                                                      <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lead.address)}`} target="_blank" rel="noreferrer" className="flex gap-3 text-sm text-gray-200 hover:text-blue-300">
                                                            <MapPin size={14} className="mt-0.5 shrink-0 text-gray-500" />
                                                            <span>{lead.address} <ExternalLink size={12} className="inline" /></span>
                                                      </a>
                                                )}
                                                {lastSpot && <div><p className="mb-1.5 text-xs text-gray-500">Last visit location</p><MapPreview gps={lastSpot} /></div>}
                                          </div>
                                    )}

                                    {lead.cardImage && (
                                          <a href={lead.cardImage} target="_blank" rel="noreferrer" className={`${card} block overflow-hidden`} title="Open visiting card">
                                                <img src={lead.cardImage} alt="Visiting card" className="w-full object-contain" />
                                          </a>
                                    )}

                                    {lead.history?.length > 1 && <History history={lead.history} />}

                                    <div className="flex gap-2">
                                          <button className={`${btnGhost} flex-1`} onClick={() => setEditing(true)}><Pencil size={14} /> Edit lead</button>
                                          <button className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 px-4 py-2.5 text-sm font-semibold text-red-400 hover:bg-red-500/15" onClick={async () => (await confirm(`Delete ${lead.company || lead.contactName} and all its visits?`, 'Delete')) && remove.mutate()}><Trash2 size={14} /> Delete</button>
                                    </div>
                              </div>

                              <div className="sl-visits space-y-4 lg:col-span-3">
                                    <div className="flex items-center justify-between gap-3">
                                          <h3 className="font-semibold">Visits ({lead.visits.length})</h3>
                                          {open && <button type="button" onClick={() => setLogging(!showForm)} className={showForm ? btnGhost : btnPrimary}>{showForm ? <><X size={14} /> Close form</> : <><MapPinPlus size={14} /> Log a visit</>}</button>}
                                    </div>
                                    {showForm && <VisitForm lead={lead} onSaved={() => { setLogging(false); refresh(); }} />}
                                    {(lead.visits.length > 0 || !showForm) && <Timeline visits={lead.visits} canDelete={(v) => admin || v.userId === me} onDelete={async (v) => (await confirm('Delete this visit?', 'Delete')) && delVisit.mutate(v)} />}
                              </div>
                        </div>
                  </div>
                  {editing && <LeadForm lead={lead} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); refresh(); }} />}
            </Modal>
      );
}
