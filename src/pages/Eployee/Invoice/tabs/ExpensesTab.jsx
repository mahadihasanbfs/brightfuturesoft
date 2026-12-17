import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Plus, Receipt, Sigma, Trash2 } from 'lucide-react';
import { api } from '../api';
import { money, fmtDate, monthLabel, todayISO } from '../format';
import { Empty, Field, IconButton, List, ListRow, Modal, Summary, TabHeader, input, btnPrimary, btnGhost, confirm, toastError } from '../ui';

const CATEGORIES = ['Office rent', 'Utilities', 'Internet', 'Software / SaaS', 'Hosting / Domain', 'Marketing', 'Equipment', 'Travel', 'Food / Entertainment', 'Tax / Govt fee', 'Other'];

function ExpenseForm({ expense, onClose, onSaved }) {
      const [form, setForm] = useState(() => ({
            title: expense?.title || '',
            category: expense?.category || CATEGORIES[0],
            amount: expense?.amount || '',
            date: expense?.date || todayISO(),
            vendor: expense?.vendor || '',
            method: expense?.method || 'Cash',
            notes: expense?.notes || '',
      }));
      const [saving, setSaving] = useState(false);
      const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

      const submit = async (e) => {
            e.preventDefault();
            setSaving(true);
            try {
                  await api(expense ? `/expenses/${expense._id}` : '/expenses', { method: expense ? 'PUT' : 'POST', body: { ...form, amount: Number(form.amount) } });
                  onSaved();
            } catch (err) {
                  toastError(err);
            } finally {
                  setSaving(false);
            }
      };

      return (
            <Modal title={expense ? 'Edit expense' : 'New expense'} onClose={onClose}>
                  <form onSubmit={submit} className="grid grid-cols-2 gap-4">
                        <Field label="Title" className="col-span-2"><input required className={input} value={form.title} onChange={set('title')} /></Field>
                        <Field label="Category">
                              <select className={input} value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
                        </Field>
                        <Field label="Amount (৳)"><input required type="number" min="0.01" step="any" className={input} value={form.amount} onChange={set('amount')} /></Field>
                        <Field label="Date"><input required type="date" className={input} value={form.date} onChange={set('date')} /></Field>
                        <Field label="Paid via">
                              <select className={input} value={form.method} onChange={set('method')}>{['Cash', 'Bank Transfer', 'bKash', 'Nagad', 'Card', 'Cheque'].map((m) => <option key={m}>{m}</option>)}</select>
                        </Field>
                        <Field label="Vendor" className="col-span-2"><input className={input} value={form.vendor} onChange={set('vendor')} /></Field>
                        <Field label="Notes" className="col-span-2"><textarea rows={2} className={input} value={form.notes} onChange={set('notes')} /></Field>
                        <div className="col-span-2 flex justify-end gap-3">
                              <button type="button" onClick={onClose} className={btnGhost}>Cancel</button>
                              <button disabled={saving} className={btnPrimary}>{saving ? 'Saving…' : 'Save'}</button>
                        </div>
                  </form>
            </Modal>
      );
}

export default function ExpensesTab() {
      const qc = useQueryClient();
      const [form, setForm] = useState(null);
      const [category, setCategory] = useState('all');
      const { data: expenses = [], isLoading, error } = useQuery({ queryKey: ['acc-expenses'], queryFn: () => api('/expenses') });

      const refresh = () => {
            qc.invalidateQueries({ queryKey: ['acc-expenses'] });
            qc.invalidateQueries({ queryKey: ['acc-summary'] });
      };

      const rows = category === 'all' ? expenses : expenses.filter((e) => e.category === category);
      const month = todayISO().slice(0, 7);
      const thisMonthTotal = expenses.filter((e) => e.date.startsWith(month)).reduce((t, e) => t + e.amount, 0);

      const remove = async (e) => {
            if (!(await confirm(`Delete "${e.title}"?`, 'Delete'))) return;
            try {
                  await api(`/expenses/${e._id}`, { method: 'DELETE' });
                  refresh();
            } catch (err) {
                  toastError(err);
            }
      };

      if (error) return <Empty>{error.message}</Empty>;

      const used = ['all', ...CATEGORIES.filter((c) => expenses.some((e) => e.category === c))];
      const months = [...new Set(rows.map((e) => e.date.slice(0, 7)))].sort().reverse();

      return (
            <div className="space-y-5">
                  <TabHeader title="Expenses" subtitle={`${expenses.length} record${expenses.length === 1 ? '' : 's'}`}>
                        <button type="button" onClick={() => setForm({})} className={btnPrimary}><Plus size={16} /> New expense</button>
                  </TabHeader>
                  <Summary items={[
                        { icon: CalendarDays, label: 'This month', hint: monthLabel(month), value: money(thisMonthTotal) },
                        { icon: Sigma, label: category === 'all' ? 'All time' : category, hint: `${rows.length} shown`, value: money(rows.reduce((t, e) => t + e.amount, 0)), chip: 'bg-red-500/15 text-red-400' },
                        { icon: Receipt, label: 'Average', hint: 'per record shown', value: money(rows.length ? Math.round(rows.reduce((t, e) => t + e.amount, 0) / rows.length) : 0), chip: 'bg-amber-500/15 text-amber-400' },
                  ]} />
                  <div className="flex gap-2 overflow-x-auto pb-1">
                        {used.map((c) => (
                              <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}
                                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${category === c ? 'border-blue-500/50 bg-blue-500/15 text-blue-400' : 'border-white/10 text-gray-400 hover:bg-white/[0.06]'}`}>
                                    {c === 'all' ? 'All' : c}
                              </button>
                        ))}
                  </div>
                  {isLoading ? <Empty>Loading…</Empty> : rows.length === 0 ? <Empty>No expenses.</Empty> : months.map((m) => {
                        const inMonth = rows.filter((e) => e.date.startsWith(m)).sort((a, b) => b.date.localeCompare(a.date));
                        return (
                              <section key={m}>
                                    <h3 className="mb-2 flex justify-between px-1 text-sm font-semibold text-gray-400">
                                          <span>{monthLabel(m)}</span>
                                          <span className="tabular-nums">{money(inMonth.reduce((t, e) => t + e.amount, 0))}</span>
                                    </h3>
                                    <List>
                                          {inMonth.map((e) => (
                                                <ListRow
                                                      key={e._id}
                                                      onClick={() => setForm(e)}
                                                      lead={<span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400"><Receipt size={18} /></span>}
                                                      title={e.title}
                                                      sub={[e.category, e.vendor].filter(Boolean).join(' · ')}
                                                      value={money(e.amount)}
                                                      note={fmtDate(e.date)}
                                                      actions={<IconButton label="Delete" danger onClick={() => remove(e)}><Trash2 size={16} /></IconButton>}
                                                />
                                          ))}
                                    </List>
                              </section>
                        );
                  })}
                  {form && <ExpenseForm expense={form._id ? form : null} onClose={() => setForm(null)} onSaved={() => { setForm(null); refresh(); }} />}
            </div>
      );
}
