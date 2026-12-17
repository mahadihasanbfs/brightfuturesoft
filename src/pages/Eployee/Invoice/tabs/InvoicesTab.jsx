import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, ChevronRight, Clock, Plus, Search, Wallet } from 'lucide-react';
import { api } from '../api';
import { money, fmtDate } from '../format';
import { Avatar, Empty, StatusBadge, Summary, TabHeader, input, btnPrimary, card } from '../ui';
import InvoiceFormModal from '../modal/InvoiceFormModal';
import InvoiceDetailModal from '../modal/InvoiceDetailModal';

const STATUSES = ['all', 'unpaid', 'partial', 'overdue', 'paid', 'draft', 'cancelled'];
const COLS = 'lg:grid lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1.1fr)_6.5rem_1rem] lg:items-center lg:gap-4';

const sum = (list, key) => list.reduce((t, i) => t + (i[key] || 0), 0);
const plural = (n) => `${n} invoice${n === 1 ? '' : 's'}`;

function InvoiceRow({ invoice: i, onClick }) {
      const pct = i.total > 0 ? Math.min(100, Math.round((i.paid / i.total) * 100)) : 0;
      const foreign = i.currency !== 'BDT';
      const late = i.status === 'overdue';
      return (
            <li className="border-t border-white/10 first:border-t-0">
                  <button type="button" onClick={onClick} className={`${COLS} flex w-full flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 text-left text-sm transition hover:bg-white/[0.04] focus-visible:bg-white/[0.06] focus-visible:outline-none sm:px-5`}>
                        <span className="flex w-full min-w-0 items-center gap-3">
                              <Avatar name={i.client?.name} />
                              <span className="min-w-0 flex-1">
                                    <span className="block truncate font-semibold text-white">{i.client?.name}</span>
                                    <span className="block truncate text-xs text-gray-500">{[i.number, i.projectName].filter(Boolean).join(' · ')}</span>
                              </span>
                              <span className="lg:hidden"><StatusBadge status={i.status} /></span>
                        </span>

                        <span className={late ? 'text-red-400' : 'text-gray-400'}>
                              <span className="block whitespace-nowrap">{fmtDate(i.dueDate)}</span>
                              <span className={`block text-xs ${late ? '' : 'capitalize'}`}>{late ? `${i.daysOverdue}d late` : i.kind}</span>
                        </span>

                        <span className="order-last w-full lg:order-none lg:w-auto">
                              <span className="flex justify-between gap-2 text-xs text-gray-400">
                                    <span className="truncate">Paid {money(i.paid, i.currency)}</span>
                                    <span className="tabular-nums">{pct}%</span>
                              </span>
                              <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-gray-500/20">
                                    <span className={`block h-full rounded-full ${pct >= 100 ? 'bg-emerald-500' : late ? 'bg-red-500' : 'bg-blue-500'}`} style={{ width: `${pct}%` }} />
                              </span>
                        </span>

                        <span className="ml-auto text-right tabular-nums lg:ml-0">
                              <span className="block whitespace-nowrap text-base font-bold text-white">{money(i.total, i.currency)}</span>
                              <span className="block text-xs text-gray-500">
                                    {i.balance > 0 ? `Due ${money(i.balance, i.currency)}` : 'Nothing due'}
                                    {foreign && <span className="block">{money(i.totalBase)}</span>}
                              </span>
                        </span>

                        <span className="hidden lg:block"><StatusBadge status={i.status} /></span>
                        <ChevronRight size={16} className="hidden text-gray-500 lg:block" />
                  </button>
            </li>
      );
}

export default function InvoicesTab() {
      const qc = useQueryClient();
      const [status, setStatus] = useState('all');
      const [search, setSearch] = useState('');
      const [form, setForm] = useState(null); // null closed, {} new, invoice = edit
      const [selected, setSelected] = useState(null);

      const { data: invoices = [], isLoading, error } = useQuery({ queryKey: ['acc-invoices'], queryFn: () => api('/invoices') });
      const { data: clients = [] } = useQuery({ queryKey: ['acc-clients'], queryFn: () => api('/clients') });

      const refresh = () => {
            qc.invalidateQueries({ queryKey: ['acc-invoices'] });
            qc.invalidateQueries({ queryKey: ['acc-summary'] });
      };

      const rows = invoices.filter((i) => {
            if (status !== 'all' && i.status !== status) return false;
            const q = search.trim().toLowerCase();
            return !q || [i.number, i.client?.name, i.client?.company, i.projectName].some((v) => v?.toLowerCase().includes(q));
      });

      const live = invoices.filter((i) => !['draft', 'cancelled'].includes(i.status));
      const open = live.filter((i) => i.status !== 'paid');
      const overdue = open.filter((i) => i.status === 'overdue');
      // Most recent rate used per currency, to prefill new invoices.
      const lastRates = {};
      [...invoices].reverse().forEach((i) => { if (i.currency !== 'BDT') lastRates[i.currency] = i.exchangeRate; });

      if (error) return <Empty>{error.message}</Empty>;

      return (
            <div className="space-y-5">
                  <TabHeader title="Invoices" subtitle={plural(invoices.length)}>
                        <button type="button" onClick={() => setForm({})} className={btnPrimary}><Plus size={16} /> New invoice</button>
                  </TabHeader>

                  <Summary items={[
                        { icon: Wallet, label: 'Outstanding', hint: plural(open.length), value: money(sum(open, 'balanceBase')) },
                        { icon: AlertTriangle, label: 'Overdue', hint: plural(overdue.length), value: money(sum(overdue, 'balanceBase')), tone: overdue.length ? 'text-red-400' : 'text-white', chip: 'bg-red-500/15 text-red-400' },
                        { icon: CheckCircle2, label: 'Collected', hint: `of ${money(sum(live, 'totalBase'))}`, value: money(sum(live, 'paidBase')), tone: 'text-emerald-400', chip: 'bg-emerald-500/15 text-emerald-400' },
                  ]} />

                  <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                        <div className="flex gap-2 overflow-x-auto pb-1 xl:pb-0">
                              {STATUSES.map((s) => {
                                    const count = s === 'all' ? invoices.length : invoices.filter((i) => i.status === s).length;
                                    const active = status === s;
                                    return (
                                          <button key={s} type="button" aria-pressed={active} onClick={() => setStatus(s)}
                                                className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium capitalize transition ${active ? 'border-blue-500/50 bg-blue-500/15 text-blue-400' : 'border-white/10 text-gray-400 hover:bg-white/[0.06]'}`}>
                                                {s}
                                                <span className="text-xs tabular-nums opacity-70">{count}</span>
                                          </button>
                                    );
                              })}
                        </div>
                        <label className="relative block xl:w-72">
                              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                              <input type="search" aria-label="Search invoices" className={`${input} !pl-10`} placeholder="Search number, client, project…" value={search} onChange={(e) => setSearch(e.target.value)} />
                        </label>
                  </div>

                  {isLoading ? <Empty><Clock size={18} className="mx-auto mb-2" />Loading…</Empty> : rows.length === 0 ? (
                        <Empty>{invoices.length ? 'No invoices match.' : clients.length ? 'No invoices yet. Create the first one.' : 'Add a client first (Clients tab), then create invoices.'}</Empty>
                  ) : (
                        <div className={`${card} overflow-hidden`}>
                              <div className={`${COLS} hidden border-b border-white/10 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-gray-500`}>
                                    <span>Client</span><span>Due</span><span>Payment</span><span className="text-right">Amount</span><span>Status</span><span />
                              </div>
                              <ul>
                                    {rows.map((i) => <InvoiceRow key={i._id} invoice={i} onClick={() => setSelected(i)} />)}
                              </ul>
                        </div>
                  )}

                  {form && (
                        <InvoiceFormModal
                              invoice={form._id ? form : null}
                              clients={clients}
                              lastRates={lastRates}
                              onClose={() => setForm(null)}
                              onSaved={(saved) => {
                                    setForm(null);
                                    refresh();
                                    setSelected(saved);
                              }}
                        />
                  )}
                  {selected && !form && (
                        <InvoiceDetailModal
                              invoice={selected}
                              onClose={() => setSelected(null)}
                              onEdit={(inv) => setForm(inv)}
                              onChanged={(inv) => {
                                    refresh();
                                    setSelected(inv);
                              }}
                        />
                  )}
            </div>
      );
}
