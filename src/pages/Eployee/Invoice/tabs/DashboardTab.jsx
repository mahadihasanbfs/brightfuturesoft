import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowDownLeft, Users, Wallet } from 'lucide-react';
import { api } from '../api';
import { money, fmtDate } from '../format';
import { Empty, Summary, card } from '../ui';

export const useSummary = (year) =>
      useQuery({ queryKey: ['acc-summary', year], queryFn: () => api(`/reports/summary?year=${year}`) });

const AGING = [['Not yet due', 'current', 'bg-blue-500'], ['1–30 days', '0-30', 'bg-sky-400'], ['31–60 days', '31-60', 'bg-amber-400'], ['61–90 days', '61-90', 'bg-orange-500'], ['90+ days', '90+', 'bg-red-500']];

const Heading = ({ children }) => <h2 className="mb-2.5 text-base font-semibold text-white">{children}</h2>;

export default function DashboardTab() {
      const year = new Date().getFullYear();
      const { data: s, error } = useSummary(year);
      const { data: invoices = [] } = useQuery({ queryKey: ['acc-invoices'], queryFn: () => api('/invoices') });

      if (error) return <Empty>{error.message}</Empty>;
      if (!s) return <Empty>Loading…</Empty>;

      const overdue = invoices.filter((i) => i.status === 'overdue').sort((a, b) => b.daysOverdue - a.daysOverdue);
      const aging = AGING.map(([label, key, color]) => ({ label, color, value: s.aging[key] || 0 }));
      const agingTotal = aging.reduce((t, a) => t + a.value, 0);
      const debtorMax = Math.max(...s.topDebtors.map((d) => d.balance), 1);
      const negative = s.totals.netCash < 0;

      return (
            <div className="space-y-6 sm:space-y-8">
                  <div className="space-y-3">
                        <section className={`${card} p-5 sm:p-6`}>
                              <p className="text-sm font-medium text-gray-400">Net cash {year}</p>
                              <p className={`mt-1 whitespace-nowrap text-4xl font-bold tabular-nums tracking-tight ${negative ? 'text-red-400' : 'text-emerald-400'}`}>{money(s.totals.netCash)}</p>
                              <p className="mt-2 text-xs text-gray-500">Collected − expenses − salary paid</p>
                        </section>
                        <Summary items={[
                              { icon: ArrowDownLeft, label: 'Receivable', hint: 'Unpaid, partial, overdue', value: money(s.receivable) },
                              { icon: AlertTriangle, label: 'Overdue', hint: `${s.overdueCount} invoice${s.overdueCount === 1 ? '' : 's'}`, value: money(s.overdue), tone: s.overdue > 0 ? 'text-red-400' : 'text-white', chip: 'bg-red-500/15 text-red-400' },
                              { icon: Wallet, label: 'Salary payable', hint: 'Unpaid payslips', value: money(s.salaryPayable), tone: s.salaryPayable > 0 ? 'text-amber-400' : 'text-white', chip: 'bg-amber-500/15 text-amber-400' },
                        ]} />
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
                        <section>
                              <Heading>Receivables aging</Heading>
                              <div className={`${card} p-4 sm:p-5`}>
                                    <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-gray-500/20">
                                          {aging.filter((a) => a.value > 0).map((a) => <span key={a.label} className={a.color} style={{ width: `${(a.value / agingTotal) * 100}%` }} />)}
                                    </div>
                                    <ul className="mt-4 space-y-3 text-sm">
                                          {aging.map((a) => (
                                                <li key={a.label} className="flex items-center gap-2.5">
                                                      <span className={`size-2.5 rounded-full ${a.color} ${a.value ? '' : 'opacity-30'}`} />
                                                      <span className="flex-1 text-gray-400">{a.label}</span>
                                                      <span className={`tabular-nums ${a.value ? 'font-semibold text-white' : 'text-gray-500'}`}>{money(a.value)}</span>
                                                </li>
                                          ))}
                                    </ul>
                              </div>
                        </section>
                        <section>
                              <Heading>Top clients owing</Heading>
                              {s.topDebtors.length === 0 ? <Empty><Users size={18} className="mx-auto mb-2" />Nobody owes anything.</Empty> : (
                                    <ul className={`${card} space-y-4 p-4 sm:p-5`}>
                                          {s.topDebtors.map((d) => (
                                                <li key={d.client} className="text-sm">
                                                      <div className="flex justify-between gap-3">
                                                            <span className="truncate text-gray-300">{d.client}</span>
                                                            <b className="whitespace-nowrap tabular-nums text-white">{money(d.balance)}</b>
                                                      </div>
                                                      <div className="mt-1.5 h-1.5 rounded-full bg-gray-500/20"><div className="h-full rounded-full bg-blue-500" style={{ width: `${(d.balance / debtorMax) * 100}%` }} /></div>
                                                </li>
                                          ))}
                                    </ul>
                              )}
                        </section>
                  </div>

                  <section>
                        <Heading>Overdue invoices</Heading>
                        {overdue.length === 0 ? <Empty>No overdue invoices.</Empty> : (
                              <ul className={card}>
                                    {overdue.map((i) => (
                                          <li key={i._id} className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3.5 text-sm first:border-t-0 sm:px-5">
                                                <span className="min-w-0">
                                                      <span className="block truncate font-semibold text-white">{i.client?.name}</span>
                                                      <span className="block truncate text-xs text-gray-500">{i.number} · due {fmtDate(i.dueDate)}</span>
                                                </span>
                                                <span className="text-right tabular-nums">
                                                      <span className="block whitespace-nowrap font-bold text-white">{money(i.balance, i.currency)}</span>
                                                      <span className="block text-xs text-red-400">{i.daysOverdue} days late</span>
                                                      {i.currency !== 'BDT' && <span className="block text-xs text-gray-500">{money(i.balanceBase)}</span>}
                                                </span>
                                          </li>
                                    ))}
                              </ul>
                        )}
                  </section>
            </div>
      );
}
