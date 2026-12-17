import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowDownLeft, Mail, Pencil, Phone, Plus, Receipt, Search, Trash2 } from 'lucide-react';
import { api } from '../api';
import { money } from '../format';
import { Avatar, Empty, Field, IconButton, List, ListRow, Modal, Summary, TabHeader, input, btnPrimary, btnGhost, confirm, toastError } from '../ui';

const blank = { name: '', company: '', email: '', phone: '', address: '', notes: '' };

function ClientForm({ client, onClose, onSaved }) {
      const [form, setForm] = useState(client ? { ...blank, ...client } : blank);
      const [saving, setSaving] = useState(false);
      const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

      const submit = async (e) => {
            e.preventDefault();
            setSaving(true);
            try {
                  const body = Object.fromEntries(Object.entries(form).filter(([k]) => k !== '_id' && k !== 'createdAt'));
                  await api(client ? `/clients/${client._id}` : '/clients', { method: client ? 'PUT' : 'POST', body });
                  onSaved();
            } catch (err) {
                  toastError(err);
            } finally {
                  setSaving(false);
            }
      };

      return (
            <Modal title={client ? 'Edit client' : 'New client'} onClose={onClose}>
                  <form onSubmit={submit} className="grid grid-cols-2 gap-4">
                        <Field label="Name" className="col-span-2"><input required className={input} value={form.name} onChange={set('name')} /></Field>
                        <Field label="Company"><input className={input} value={form.company} onChange={set('company')} /></Field>
                        <Field label="Phone"><input className={input} value={form.phone} onChange={set('phone')} /></Field>
                        <Field label="Email" className="col-span-2"><input type="email" className={input} value={form.email} onChange={set('email')} /></Field>
                        <Field label="Address" className="col-span-2"><textarea rows={2} className={input} value={form.address} onChange={set('address')} /></Field>
                        <Field label="Notes" className="col-span-2"><textarea rows={2} className={input} value={form.notes} onChange={set('notes')} /></Field>
                        <div className="col-span-2 flex justify-end gap-3">
                              <button type="button" onClick={onClose} className={btnGhost}>Cancel</button>
                              <button disabled={saving} className={btnPrimary}>{saving ? 'Saving…' : 'Save'}</button>
                        </div>
                  </form>
            </Modal>
      );
}

export default function ClientsTab() {
      const qc = useQueryClient();
      const [form, setForm] = useState(null);
      const [search, setSearch] = useState('');
      const { data: clients = [], isLoading, error } = useQuery({ queryKey: ['acc-clients'], queryFn: () => api('/clients') });
      const { data: invoices = [] } = useQuery({ queryKey: ['acc-invoices'], queryFn: () => api('/invoices') });

      const refresh = () => qc.invalidateQueries({ queryKey: ['acc-clients'] });

      const stats = (id) => {
            const mine = invoices.filter((i) => i.clientId === id && !['draft', 'cancelled'].includes(i.status));
            return {
                  billed: mine.reduce((t, i) => t + i.totalBase, 0),
                  due: mine.reduce((t, i) => t + i.balanceBase, 0),
                  overdue: mine.filter((i) => i.status === 'overdue').reduce((t, i) => t + i.balanceBase, 0),
            };
      };

      const remove = async (c) => {
            if (!(await confirm(`Delete ${c.name}?`, 'Delete'))) return;
            try {
                  await api(`/clients/${c._id}`, { method: 'DELETE' });
                  refresh();
            } catch (err) {
                  toastError(err);
            }
      };

      if (error) return <Empty>{error.message}</Empty>;

      const list = clients.map((c) => ({ ...c, ...stats(c._id) }));
      const q = search.trim().toLowerCase();
      const rows = list.filter((c) => !q || [c.name, c.company, c.email, c.phone].some((v) => v?.toLowerCase().includes(q))).sort((a, b) => b.due - a.due);
      const total = (k) => list.reduce((t, c) => t + c[k], 0);
      const link = 'inline-flex min-w-0 items-center gap-1.5 hover:text-blue-400';

      return (
            <div className="space-y-5">
                  <TabHeader title="Clients" subtitle={`${clients.length} client${clients.length === 1 ? '' : 's'}`}>
                        <button type="button" onClick={() => setForm({})} className={btnPrimary}><Plus size={16} /> New client</button>
                  </TabHeader>
                  <Summary items={[
                        { icon: Receipt, label: 'Billed', value: money(total('billed')) },
                        { icon: ArrowDownLeft, label: 'Due', value: money(total('due')), chip: 'bg-amber-500/15 text-amber-400' },
                        { icon: AlertTriangle, label: 'Overdue', value: money(total('overdue')), chip: 'bg-red-500/15 text-red-400', tone: total('overdue') > 0 ? 'text-red-400' : 'text-white' },
                  ]} />
                  <label className="relative block sm:max-w-sm">
                        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                        <input type="search" aria-label="Search clients" className={`${input} !pl-10`} placeholder="Search name, company, phone…" value={search} onChange={(e) => setSearch(e.target.value)} />
                  </label>
                  {isLoading ? <Empty>Loading…</Empty> : rows.length === 0 ? <Empty>{clients.length ? 'No clients match.' : 'No clients yet.'}</Empty> : (
                        <List>
                              {rows.map((c) => (
                                    <ListRow
                                          key={c._id}
                                          lead={<Avatar name={c.name} />}
                                          title={c.name}
                                          sub={c.company}
                                          value={money(c.due)}
                                          note={c.overdue > 0 ? <span className="text-red-400">{money(c.overdue)} overdue</span> : `of ${money(c.billed)}`}
                                          footer={(
                                                <div className="-mt-1 flex items-center gap-4 pb-2 pl-[4.25rem] pr-2 text-xs text-gray-400 sm:pl-[4.75rem] sm:pr-3">
                                                      {c.phone && <a href={`tel:${c.phone}`} className={`${link} shrink-0`}><Phone size={13} />{c.phone}</a>}
                                                      {c.email && <a href={`mailto:${c.email}`} className={link}><Mail size={13} className="shrink-0" /><span className="truncate">{c.email}</span></a>}
                                                      <span className="ml-auto flex shrink-0">
                                                            <IconButton label="Edit" onClick={() => setForm(c)}><Pencil size={15} /></IconButton>
                                                            <IconButton label="Delete" danger onClick={() => remove(c)}><Trash2 size={15} /></IconButton>
                                                      </span>
                                                </div>
                                          )}
                                    />
                              ))}
                        </List>
                  )}
                  {form && (
                        <ClientForm
                              client={form._id ? form : null}
                              onClose={() => setForm(null)}
                              onSaved={() => { setForm(null); refresh(); }}
                        />
                  )}
            </div>
      );
}
