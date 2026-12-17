import { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import Swal from 'sweetalert2';
import { confirmDialog } from '../../../Hook/confirmDialog';
import { BASE_CURRENCY, money, todayISO } from './format';

export const input =
      'w-full rounded-xl border border-white/10 bg-transparent px-3.5 py-2.5 text-sm text-white placeholder-gray-500 transition focus:border-blue-500/70 focus:outline-none focus:ring-4 focus:ring-blue-500/15';
export const btn =
      'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50';
export const btnPrimary = `${btn} bg-gradient-to-b from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-600/20 hover:from-blue-400 hover:to-blue-500`;
export const btnGhost = `${btn} border border-white/10 bg-white/[0.03] text-gray-200 hover:bg-white/[0.08]`;
export const btnDanger = `${btn} bg-red-500/90 text-white shadow-lg shadow-red-600/20 hover:bg-red-500`;

export const card = 'rounded-2xl border border-white/10';

export function PageHeader({ title, subtitle, action }) {
      return (
            <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h1>
                        {subtitle && <p className="mt-1 text-sm text-gray-400">{subtitle}</p>}
                  </div>
                  {action}
            </div>
      );
}

export const toastError = (err) =>
      Swal.fire({ icon: 'error', title: 'Error', text: err.message, confirmButtonColor: '#0A65B4' });

export const confirm = (text, confirmText = 'Yes') =>
      confirmDialog({ title: 'Are you sure?', message: text, confirmText, tone: 'danger' });

export function Field({ label, children, className = '' }) {
      return (
            <label className={`block ${className}`}>
                  <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-400">{label}</span>
                  {children}
            </label>
      );
}

export function Modal({ title, onClose, children, wide = false, className = '' }) {
      // Phones: swipe the title up for full height, down to go back. Larger screens ignore this.
      const [full, setFull] = useState(false);
      const from = useRef(null);
      const grab = {
            onPointerDown: (e) => { if (e.target.closest('button')) return; from.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); },
            onPointerUp: (e) => {
                  if (from.current === null) return;
                  const moved = e.clientY - from.current;
                  from.current = null;
                  if (moved < -30) setFull(true);
                  else if (moved > 30) setFull(false);
            },
            onPointerCancel: () => { from.current = null; },
      };
      const dialog = (
            <div className={`dm-overlay ${className} fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
                  <div data-full={full || undefined} className={`dm-panel my-8 w-full ${wide ? 'max-w-4xl' : 'max-w-xl'} rounded-2xl border border-white/10 bg-gray-900 shadow-2xl shadow-black/50`}>
                        <div {...grab} className="dm-head flex items-center justify-between border-b border-white/10 px-6 py-4">
                              <h2 className="text-lg font-semibold">{title}</h2>
                              <button onClick={onClose} className="rounded-lg p-1.5 text-gray-400 transition hover:bg-white/10 hover:text-white" aria-label="Close">
                                    <X size={20} />
                              </button>
                        </div>
                        <div className="dm-body p-6">{children}</div>
                  </div>
            </div>
      );
      return className ? createPortal(dialog, document.querySelector('.dash-root') || document.body) : dialog;
}

const STATUS_STYLE = {
      paid: 'bg-emerald-500/15 text-emerald-400',
      partial: 'bg-amber-500/15 text-amber-400',
      unpaid: 'bg-sky-500/15 text-sky-400',
      overdue: 'bg-red-500/15 text-red-400',
      draft: 'bg-gray-500/20 text-gray-300',
      cancelled: 'bg-gray-500/20 text-gray-500 line-through',
};

export function StatusBadge({ status }) {
      return (
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLE[status] || STATUS_STYLE.draft}`}>
                  {status}
            </span>
      );
}

export function Stat({ label, value, tone = 'text-white', hint, icon: Icon }) {
      return (
            <div className={`${card} min-w-0 p-4 transition hover:border-white/20 sm:p-5`}>
                  <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{label}</p>
                        {Icon && <Icon size={16} className={tone === 'text-white' ? 'text-gray-500' : tone} />}
                  </div>
                  <p className={`mt-2 whitespace-nowrap text-xl font-bold tabular-nums tracking-tight sm:text-3xl ${tone}`}>{value}</p>
                  {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
            </div>
      );
}

export const Empty = ({ children }) => (
      <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-12 text-center text-sm text-gray-500">{children}</div>
);

export const Table = ({ head, children }) => (
      <div className={`${card} overflow-x-auto`}>
            <table className="w-full text-left text-sm" style={Object.fromEntries(head.map((h, i) => [`--c${i + 1}`, JSON.stringify(typeof h === 'string' ? h : '')]))}>
                  <thead className="border-b border-white/10 text-[11px] uppercase tracking-wider text-gray-400">
                        <tr>{head.map((h, i) => <th key={i} className="whitespace-nowrap px-4 py-3.5 font-semibold">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">{children}</tbody>
            </table>
      </div>
);

export const Row = ({ children, onClick }) => (
      <tr onClick={onClick} className={`transition-colors ${onClick ? 'cursor-pointer hover:bg-white/[0.05]' : 'hover:bg-white/[0.02]'}`}>{children}</tr>
);

export const Td = ({ children, className = '', ...rest }) => <td {...rest} className={`px-4 py-3.5 ${className}`}>{children}</td>;

// Records a payment against an invoice or payslip and lists existing ones.
export function PaymentsPanel({ payments = [], balance, canPay, onAdd, onRemove, types, currency = BASE_CURRENCY, rate = 1 }) {
      const foreign = currency !== BASE_CURRENCY;
      const [form, setForm] = useState({ amount: '', date: todayISO(), method: 'Bank Transfer', type: types[0].value, note: '', rate: '' });
      const [saving, setSaving] = useState(false);
      const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

      const submit = async (e) => {
            e.preventDefault();
            setSaving(true);
            try {
                  await onAdd({ ...form, amount: Number(form.amount), rate: foreign ? Number(form.rate) || rate : undefined });
                  setForm({ ...form, amount: '', note: '', rate: '' });
            } catch (err) {
                  toastError(err);
            } finally {
                  setSaving(false);
            }
      };

      return (
            <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-gray-300">Payments</h3>
                  {payments.length === 0 ? (
                        <p className="text-sm text-gray-500">No payments recorded yet.</p>
                  ) : (
                        <ul className="divide-y divide-gray-800 rounded-lg border border-gray-800">
                              {payments.map((p) => (
                                    <li key={p._id} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
                                          <div>
                                                <span className="font-semibold text-emerald-400">{money(p.amount, currency)}</span>
                                                <span className="ml-2 text-gray-400">
                                                      {foreign && <>= {money(p.amount * p.rate)} @ {p.rate} · </>}
                                                      {p.date} · {p.method} · <span className="capitalize">{p.type}</span>
                                                      {p.note ? ` · ${p.note}` : ''}
                                                </span>
                                          </div>
                                          <button onClick={() => onRemove(p)} className="text-xs text-red-400 hover:text-red-300">Remove</button>
                                    </li>
                              ))}
                        </ul>
                  )}
                  {canPay && balance > 0 && (
                        <form onSubmit={submit} className="grid grid-cols-2 gap-3 rounded-lg border border-gray-800 p-4 md:grid-cols-5">
                              <Field label={`Amount (due ${money(balance, currency)})`} className="col-span-2">
                                    <input required type="number" min="0.01" step="0.01" max={balance} className={input} value={form.amount} onChange={set('amount')} />
                              </Field>
                              <Field label="Date"><input required type="date" className={input} value={form.date} onChange={set('date')} /></Field>
                              <Field label="Type">
                                    <select className={input} value={form.type} onChange={set('type')}>
                                          {types.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                                    </select>
                              </Field>
                              <Field label="Method">
                                    <select className={input} value={form.method} onChange={set('method')}>
                                          {['Cash', 'Bank Transfer', 'bKash', 'Nagad', 'Cheque', 'Card'].map((m) => <option key={m}>{m}</option>)}
                                    </select>
                              </Field>
                              {foreign && (
                                    <Field label={`Rate today (BDT per 1 ${currency})`} className="col-span-2">
                                          <input type="number" min="0" step="any" className={input} value={form.rate} onChange={set('rate')} placeholder={`Invoice rate ${rate}`} />
                                    </Field>
                              )}
                              <Field label="Note" className="col-span-2 md:col-span-4">
                                    <input className={input} value={form.note} onChange={set('note')} placeholder="Reference, txn id…" />
                              </Field>
                              <div className="flex items-end">
                                    <button disabled={saving} className={`${btnPrimary} w-full`}>{saving ? 'Saving…' : 'Record'}</button>
                              </div>
                        </form>
                  )}
            </div>
      );
}

// Shared layout pieces for the account tabs.
export function TabHeader({ title, subtitle, children }) {
      return (
            <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                        <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">{title}</h2>
                        {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
                  </div>
                  {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
            </div>
      );
}

const SUMMARY_COLS = { 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4', 5: 'sm:grid-cols-3 xl:grid-cols-5' };

// One card of rows on phones, separate tiles on larger screens.
export function Summary({ items }) {
      return (
            <ul className={`rounded-2xl border-white/10 divide-white/10 max-sm:divide-y max-sm:border sm:grid sm:gap-3 ${SUMMARY_COLS[items.length] || SUMMARY_COLS[3]}`}>
                  {items.map(({ icon: Icon, chip = 'bg-blue-500/15 text-blue-400', label, hint, value, tone = 'text-white' }) => (
                        <li key={label} className="flex min-w-0 items-center gap-3 border-white/10 px-4 py-3.5 sm:flex-col sm:items-start sm:rounded-2xl sm:border sm:p-5">
                              <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${chip}`}><Icon size={18} /></span>
                              <span className="min-w-0 flex-1 sm:flex-none">
                                    <span className="block text-sm font-medium text-gray-300">{label}</span>
                                    {hint && <span className="block text-xs text-gray-500">{hint}</span>}
                              </span>
                              <span className={`whitespace-nowrap text-lg font-bold tabular-nums tracking-tight sm:text-2xl ${tone}`}>{value}</span>
                        </li>
                  ))}
            </ul>
      );
}

export const Avatar = ({ name }) => (
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-500/15 text-xs font-bold text-blue-400">
            {(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
      </span>
);

export const List = ({ children }) => <ul className={`${card} overflow-hidden`}>{children}</ul>;

// lead + title/sub on the left, value/note on the right. `actions` sit outside the clickable area.
export function ListRow({ lead, title, sub, value, note, actions, footer, onClick }) {
      const Main = onClick ? 'button' : 'div';
      return (
            <li className="border-t border-white/10 first:border-t-0">
                  <div className="flex items-center">
                        <Main {...(onClick ? { type: 'button', onClick } : {})} className={`flex min-w-0 flex-1 items-center gap-3 px-4 py-3.5 text-left text-sm sm:px-5 ${onClick ? 'transition hover:bg-white/[0.04] focus-visible:bg-white/[0.06] focus-visible:outline-none' : ''}`}>
                              {lead}
                              <span className="min-w-0 flex-1">
                                    <span className="block truncate font-semibold text-white">{title}</span>
                                    {sub && <span className="block text-xs text-gray-500">{sub}</span>}
                              </span>
                              <span className="shrink-0 text-right tabular-nums">
                                    <span className="block whitespace-nowrap font-bold text-white">{value}</span>
                                    {note && <span className="block text-xs text-gray-500">{note}</span>}
                              </span>
                        </Main>
                        {actions && <div className="flex shrink-0 gap-1 pr-2 sm:pr-3">{actions}</div>}
                  </div>
                  {footer}
            </li>
      );
}

export const IconButton = ({ label, danger, children, ...rest }) => (
      <button type="button" aria-label={label} title={label} {...rest} className={`flex size-9 items-center justify-center rounded-lg text-gray-500 transition hover:bg-white/[0.08] ${danger ? 'hover:text-red-400' : 'hover:text-blue-400'}`}>
            {children}
      </button>
);

export function Stepper({ label, onPrev, onNext, children }) {
      return (
            <div className="flex items-center rounded-xl border border-white/10">
                  <IconButton label={`Previous ${label}`} onClick={onPrev}><ChevronLeft size={18} /></IconButton>
                  {children}
                  <IconButton label={`Next ${label}`} onClick={onNext}><ChevronRight size={18} /></IconButton>
            </div>
      );
}
