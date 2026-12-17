import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ReceiptText } from 'lucide-react';
import { api } from './api';
import { money, monthLabel } from './format';
import PayslipDetailModal from './modal/PayslipDetailModal';
import './print/doc.css';

const Status = ({ status }) => <span className="ps-status" data-status={status}>{status}</span>;

// Any signed-in employee: their own payslips, read only.
export default function MyPayslips() {
      const [selected, setSelected] = useState(null);
      const { data: slips = [], isLoading, error } = useQuery({ queryKey: ['acc-my-payslips'], queryFn: () => api('/my-payslips') });

      const sorted = [...slips].sort((a, b) => b.month.localeCompare(a.month));
      const [latest] = sorted;
      const years = [...new Set(sorted.map((s) => s.month.slice(0, 4)))];

      return (
            <main className="ps">
                  <h1>My payslips</h1>
                  {error || isLoading || !latest ? (
                        <p className="ps-empty">{error ? error.message : isLoading ? 'Loading your payslips…' : 'No payslips yet. They show here once accounts creates one.'}</p>
                  ) : (
                        <>
                              <section className="ps-latest">
                                    <div>
                                          <p>Net pay for {monthLabel(latest.month)}</p>
                                          <strong>{money(latest.net)}</strong>
                                          <dl>
                                                <div><dt>Gross</dt><dd>{money(latest.gross)}</dd></div>
                                                <div><dt>Deductions</dt><dd>{money(latest.totalDeductions)}</dd></div>
                                                <div><dt>Paid</dt><dd>{money(latest.paid)}</dd></div>
                                                {latest.balance > 0 && <div><dt>Still to pay</dt><dd>{money(latest.balance)}</dd></div>}
                                          </dl>
                                    </div>
                                    <button type="button" onClick={() => setSelected(latest)}><ReceiptText size={18} /> Open payslip</button>
                              </section>

                              {years.map((year) => {
                                    const rows = sorted.filter((s) => s.month.startsWith(year));
                                    return (
                                          <section key={year}>
                                                <h2>{year}<small>Paid to you: {money(rows.reduce((t, s) => t + (s.paid || 0), 0))}</small></h2>
                                                <ul className="ps-list">
                                                      {rows.map((s) => (
                                                            <li key={s._id}>
                                                                  <button type="button" onClick={() => setSelected(s)}>
                                                                        <span className="ps-month">{monthLabel(s.month).slice(0, 3)}</span>
                                                                        <span className="ps-main">
                                                                              <b>{monthLabel(s.month).split(' ')[0]}</b>
                                                                              <span>Gross {money(s.gross)}</span>
                                                                              {s.totalDeductions > 0 && <span>Deductions {money(s.totalDeductions)}</span>}
                                                                        </span>
                                                                        <span className="ps-end"><b>{money(s.net)}</b><Status status={s.status} /></span>
                                                                  </button>
                                                            </li>
                                                      ))}
                                                </ul>
                                          </section>
                                    );
                              })}
                        </>
                  )}
                  {selected && <PayslipDetailModal slip={selected} admin={false} onClose={() => setSelected(null)} />}
            </main>
      );
}
