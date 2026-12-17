import { Pencil, Trash2 } from 'lucide-react';
import { api } from '../api';
import { PaymentsPanel, confirm, toastError } from '../ui';
import { PayslipDocument } from '../print/Documents';
import DocModal, { Figures } from '../print/DocModal';
import { money, monthLabel } from '../format';

const PAYMENT_TYPES = [
      { value: 'salary', label: 'Salary' },
      { value: 'advance', label: 'Advance' },
      { value: 'partial', label: 'Partial' },
];

// `admin` false = employee viewing their own payslip: download and print only.
export default function PayslipDetailModal({ slip, admin = true, onClose, onChanged, onEdit }) {
      const run = async (fn) => {
            try {
                  await fn();
            } catch (err) {
                  toastError(err);
            }
      };

      const addPayment = async (body) => onChanged(await api(`/payslips/${slip._id}/payments`, { method: 'POST', body }));

      const removePayment = (p) =>
            run(async () => {
                  if (!(await confirm(`Remove payment of ${money(p.amount)}?`, 'Remove'))) return;
                  onChanged(await api(`/payslips/${slip._id}/payments/${p._id}`, { method: 'DELETE' }));
            });

      const remove = () =>
            run(async () => {
                  if (!(await confirm('This permanently deletes the payslip.', 'Delete'))) return;
                  await api(`/payslips/${slip._id}`, { method: 'DELETE' });
                  onChanged(null);
                  onClose();
            });

      return (
            <DocModal
                  title={admin ? `${slip.employee?.name}, ${monthLabel(slip.month)}` : `Payslip, ${monthLabel(slip.month)}`}
                  name={`Payslip ${slip.month} ${slip.employee?.name || ''}`}
                  onClose={onClose}
                  renderDoc={(ref) => <PayslipDocument ref={ref} slip={slip} />}
                  summary={<Figures items={[['Net pay', money(slip.net)], ['Paid', money(slip.paid), 'good'], ['Balance', money(slip.balance), slip.balance > 0 ? 'warn' : undefined]]} />}
                  actions={admin && (
                        <>
                              <button type="button" onClick={() => onEdit(slip)}><Pencil size={16} /> Edit</button>
                              {slip.payments.length === 0 && <button type="button" className="danger" onClick={remove}><Trash2 size={16} /> Delete</button>}
                        </>
                  )}
            >
                  {admin && <PaymentsPanel payments={slip.payments} balance={slip.balance} canPay onAdd={addPayment} onRemove={removePayment} types={PAYMENT_TYPES} />}
            </DocModal>
      );
}
