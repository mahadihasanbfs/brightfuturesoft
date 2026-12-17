import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDownUp, Columns3, List, Plus, Users } from 'lucide-react';
import { Dropdown } from './fields';
import { toastError } from '../Invoice/ui';
import { api } from './api';
import { STAGES, bdt } from './constants';
import LeadForm from './LeadForm';
import { promptDialog } from '../../../Hook/confirmDialog';
import { Chips, LeadRow, Note, SearchBar, followUp } from './parts';

const isOpen = (l) => l.stage !== 'won' && l.stage !== 'lost';
const SORTS = {
      // Dated follow-ups first, oldest first; leads without one go last.
      next: ['Next follow-up', (a, b) => (a.nextFollowUp || '9999').localeCompare(b.nextFollowUp || '9999')],
      value: ['Highest value', (a, b) => (b.value || 0) - (a.value || 0)],
      recent: ['Recently updated', (a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))],
};

export default function Pipeline({ admin, onOpen, stage, onStage }) {
      const qc = useQueryClient();
      const [q, setQ] = useState('');
      const [owner, setOwner] = useState('');
      const [sort, setSort] = useState('next');
      const [view, setView] = useState('list');
      const [adding, setAdding] = useState(false);
      const [over, setOver] = useState('');
      const { data: leads = [], isPending, error } = useQuery({ queryKey: ['sales-leads'], queryFn: () => api('/leads') });
      const refresh = () => { qc.invalidateQueries({ queryKey: ['sales-leads'] }); qc.invalidateQueries({ queryKey: ['sales-summary'] }); };

      const move = useMutation({
            mutationFn: async ({ id, stage: to }) => {
                  let lostReason;
                  if (to === 'lost') {
                        const reason = await promptDialog({ title: 'Why was this deal lost?', label: 'Reason', placeholder: 'What happened?', requiredMessage: 'A reason helps the team learn', confirmText: 'Mark lost', tone: 'danger' });
                        if (reason === null) return null;
                        lostReason = reason;
                  }
                  return api(`/leads/${id}`, { method: 'PUT', body: { stage: to, lostReason } });
            },
            onSuccess: refresh,
            onError: toastError,
      });

      const owners = useMemo(() => [...new Map(leads.map((l) => [l.ownerId, l.ownerName])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]))), [leads]);
      const found = useMemo(() => leads.filter((l) => (!owner || l.ownerId === owner) && (!q.trim() || `${l.company} ${l.contactName} ${l.phone} ${l.email} ${l.interest}`.toLowerCase().includes(q.trim().toLowerCase()))), [leads, q, owner]);
      const inStage = (id) => found.filter((l) => (id === 'all' ? true : id === 'open' ? isOpen(l) : l.stage === id));
      const rows = [...inStage(stage)].sort(SORTS[sort][1]);
      const late = rows.filter((l) => isOpen(l) && followUp(l.nextFollowUp).tone === 'bad').length;

      return (
            <section className="sl-stack">
                  <div className="sl-bar">
                        <SearchBar value={q} onChange={setQ} placeholder="Search company, contact, phone" />
                        <Dropdown className="sl-pick" label="Salesperson" icon={<Users size={18} />} value={owner} onChange={setOwner} options={[{ value: '', label: 'All salespeople' }, ...owners.map(([id, name]) => ({ value: id, label: name || 'Unknown' }))]} />
                        {view === 'list' && <Dropdown className="sl-pick" label="Sort by" icon={<ArrowDownUp size={18} />} value={sort} onChange={setSort} options={Object.entries(SORTS).map(([value, [label]]) => ({ value, label }))} />}
                        <div className="sl-segment sl-wide" role="group" aria-label="Layout">
                              <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}><List size={16} /> List</button>
                              <button type="button" aria-pressed={view === 'board'} onClick={() => setView('board')}><Columns3 size={16} /> Board</button>
                        </div>
                        <button type="button" className="sl-filled" onClick={() => setAdding(true)}><Plus size={18} /> New lead</button>
                  </div>

                  {view === 'list' && <Chips label="Stage" value={stage} onChange={onStage} options={[['open', 'Open', inStage('open').length], ...STAGES.map((s) => [s.id, s.label, inStage(s.id).length]), ['all', 'All', found.length]]} />}

                  {error ? <Note>{error.message}</Note> : isPending ? <Note>Loading…</Note> : leads.length === 0 ? <Note>No leads yet. Add your first lead, ideally with a photo of their visiting card.</Note> : view === 'board' ? (
                        <div className="sl-board">
                              {STAGES.map((s) => {
                                    const column = found.filter((l) => l.stage === s.id);
                                    return (
                                          <div key={s.id} style={{ '--c': s.color }} data-over={over === s.id || undefined}
                                                onDragOver={(e) => { e.preventDefault(); setOver(s.id); }} onDragLeave={() => setOver('')}
                                                onDrop={(e) => { e.preventDefault(); setOver(''); const id = e.dataTransfer.getData('text/plain'); const lead = leads.find((l) => l._id === id); if (lead && lead.stage !== s.id) move.mutate({ id, stage: s.id }); }}>
                                                <h3>{s.label} <b>{column.length}</b><span>{bdt(column.reduce((n, l) => n + (l.value || 0), 0))}</span></h3>
                                                <ul>
                                                      {column.map((l) => <LeadRow key={l._id} lead={l} onOpen={onOpen} showOwner={admin} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', l._id)} />)}
                                                      {column.length === 0 && <li className="sl-empty">Drop a lead here</li>}
                                                </ul>
                                          </div>
                                    );
                              })}
                        </div>
                  ) : (
                        <>
                              <p className="sl-summary">{rows.length} leads · {bdt(rows.reduce((n, l) => n + (l.value || 0), 0))}{late > 0 && <span className="sl-due bad"> · {late} overdue</span>}</p>
                              {rows.length === 0 ? <Note>No leads match these filters.</Note> : <ul className="sl-leads">{rows.map((l) => <LeadRow key={l._id} lead={l} onOpen={onOpen} showOwner={admin} />)}</ul>}
                        </>
                  )}
                  {adding && <LeadForm onClose={() => setAdding(false)} onSaved={() => { setAdding(false); refresh(); }} />}
            </section>
      );
}
