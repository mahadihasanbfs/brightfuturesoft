import { Pencil, Ban, RotateCcw, Trash2 } from 'lucide-react';
import { api } from '../api';
import { PaymentsPanel, StatusBadge, confirm, toastError } from '../ui';
import { InvoiceDocument } from '../print/Documents';
import DocModal, { Figures } from '../print/DocModal';
import { BASE_CURRENCY, money, fmtDate } from '../format';

const PAYMENT_TYPES = [
      { value: 'partial', label: 'Partial' },
      { value: 'advance', label: 'Advance' },
      { value: 'final', label: 'Final' },
];

export default function InvoiceDetailModal({ invoice, onClose, onChanged, onEdit }) {
      const run = async (fn) => {
            try {
                  await fn();
            } catch (err) {
                  toastError(err);
            }
      };

      const addPayment = async (body) => {
            const updated = await api(`/invoices/${invoice._id}/payments`, { method: 'POST', body });
            onChanged(updated);
      };

      const removePayment = (p) =>
            run(async () => {
                  if (!(await confirm(`Remove payment of ${money(p.amount)}?`, 'Remove'))) return;
                  onChanged(await api(`/invoices/${invoice._id}/payments/${p._id}`, { method: 'DELETE' }));
            });

      const cancel = () =>
            run(async () => {
                  if (!(await confirm('Cancelled invoices stop counting as receivable.', 'Cancel invoice'))) return;
                  await api(`/invoices/${invoice._id}/cancel`, { method: 'POST' });
                  onChanged({ ...invoice, cancelled: true, status: 'cancelled' }, true);
            });

      const restore = () =>
            run(async () => {
                  await api(`/invoices/${invoice._id}/restore`, { method: 'POST' });
                  onChanged(await api(`/invoices/${invoice._id}`), true);
            });

      const remove = () =>
            run(async () => {
                  if (!(await confirm('This permanently deletes the invoice.', 'Delete'))) return;
                  await api(`/invoices/${invoice._id}`, { method: 'DELETE' });
                  onChanged(null, true);
                  onClose();
            });

      const foreign = invoice.currency !== BASE_CURRENCY;
      const issued = invoice.status !== 'draft' && invoice.status !== 'cancelled';

      return (
            <DocModal
                  title={`${invoice.number}, ${invoice.client?.name}`}
                  name={invoice.number}
                  onClose={onClose}
                  renderDoc={(ref) => <InvoiceDocument ref={ref} invoice={invoice} />}
                  summary={(
                        <>
                              <div className="doc-note">
                                    <StatusBadge status={invoice.status} />
                                    <span>Due {fmtDate(invoice.dueDate)}</span>
                                    {invoice.daysOverdue > 0 && invoice.balance > 0 && <span className="text-red-400">{invoice.daysOverdue} days overdue</span>}
                              </div>
                              <Figures items={[
                                    ['Total', money(invoice.total, invoice.currency), undefined, foreign && money(invoice.totalBase)],
                                    ['Paid', money(invoice.paid, invoice.currency), 'good', foreign && money(invoice.paidBase)],
                                    ['Balance', money(invoice.balance, invoice.currency), invoice.balance > 0 ? 'warn' : undefined, foreign && money(invoice.balanceBase)],
                              ]} />
                        </>
                  )}
                  actions={(
                        <>
                              <button type="button" onClick={() => onEdit(invoice)}><Pencil size={16} /> Edit</button>
                              {invoice.status === 'cancelled'
                                    ? <button type="button" onClick={restore}><RotateCcw size={16} /> Restore</button>
                                    : <button type="button" onClick={cancel}><Ban size={16} /> Cancel</button>}
                              {invoice.payments.length === 0 && <button type="button" className="danger" onClick={remove}><Trash2 size={16} /> Delete</button>}
                        </>
                  )}
            >
                  {foreign && (
                        <p className="text-xs text-gray-400">
                              Invoice rate 1 {invoice.currency} = {money(invoice.exchangeRate)}.
                              {invoice.payments.length > 0 && <> Exchange {invoice.fxGain >= 0 ? 'gain' : 'loss'} on payments: <b className={invoice.fxGain >= 0 ? 'text-emerald-400' : 'text-red-400'}>{money(Math.abs(invoice.fxGain))}</b></>}
                        </p>
                  )}

                  <PaymentsPanel
                        currency={invoice.currency}
                        rate={invoice.exchangeRate}
                        payments={invoice.payments}
                        balance={invoice.balance}
                        canPay={issued}
                        onAdd={addPayment}
                        onRemove={removePayment}
                        types={PAYMENT_TYPES}
                  />
            </DocModal>
      );
}
