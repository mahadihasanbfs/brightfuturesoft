import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowLeftRight, CheckCircle2, FileText, Receipt, Wallet } from 'lucide-react';
import { money, monthLabel } from '../format';
import { Empty, List, ListRow, Stepper, Summary, TabHeader, card } from '../ui';
import { useSummary } from './DashboardTab';

export default function ReportsTab() {
      const [year, setYear] = useState(new Date().getFullYear());
      const { data: s, error } = useSummary(year);

      if (error) return <Empty>{error.message}</Empty>;
      if (!s) return <Empty>Loading…</Empty>;

      const chart = s.months.map((m) => ({ ...m, name: monthLabel(m.month).slice(0, 3) }));
      const categories = Object.entries(s.expenseByCategory).sort((a, b) => b[1] - a[1]);

      const catMax = Math.max(...categories.map(([, v]) => v), 1);
      const months = s.months.filter((m) => m.invoiced || m.collected || m.expenses || m.salaryPaid).reverse();

      return (
            <div className="space-y-6">
                  <TabHeader title="Reports" subtitle="Cash basis, by calendar year">
                        <Stepper label="year" onPrev={() => setYear(year - 1)} onNext={() => setYear(year + 1)}>
                              <span className="w-16 text-center text-sm font-semibold tabular-nums text-white">{year}</span>
                        </Stepper>
                  </TabHeader>

                  <Summary items={[
                        { icon: FileText, label: 'Invoiced', value: money(s.totals.invoiced) },
                        { icon: CheckCircle2, label: 'Collected', value: money(s.totals.collected), tone: 'text-emerald-400', chip: 'bg-emerald-500/15 text-emerald-400' },
                        { icon: Receipt, label: 'Expenses', value: money(s.totals.expenses), tone: 'text-red-400', chip: 'bg-red-500/15 text-red-400' },
                        { icon: Wallet, label: 'Salary paid', value: money(s.totals.salaryPaid), tone: 'text-amber-400', chip: 'bg-amber-500/15 text-amber-400' },
                        { icon: ArrowLeftRight, label: 'FX gain / loss', hint: 'Payment vs invoice rate', value: money(s.totals.fxGain), tone: s.totals.fxGain < 0 ? 'text-red-400' : 'text-emerald-400' },
                  ]} />

                  <section>
                        <h3 className="mb-2.5 text-base font-semibold text-white">Money in vs out</h3>
                        <div className={`${card} h-72 py-4 pr-3 sm:h-80`}>
                              <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={chart} barGap={1}>
                                          <CartesianGrid vertical={false} stroke="#64748b33" />
                                          <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} />
                                          <YAxis width={44} stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} />
                                          <Tooltip cursor={{ fill: '#64748b1a' }} formatter={(v) => money(v)} contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: 12 }} />
                                          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                                          <Bar dataKey="collected" name="Collected" fill="#10b981" radius={[4, 4, 0, 0]} />
                                          <Bar dataKey="expenses" name="Expenses" fill="#f87171" radius={[4, 4, 0, 0]} />
                                          <Bar dataKey="salaryPaid" name="Salary paid" fill="#fbbf24" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                              </ResponsiveContainer>
                        </div>
                  </section>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <section>
                              <h3 className="mb-2.5 text-base font-semibold text-white">Monthly detail</h3>
                              {months.length === 0 ? <Empty>No activity in {year}.</Empty> : (
                                    <List>
                                          {months.map((m) => (
                                                <ListRow
                                                      key={m.month}
                                                      title={monthLabel(m.month)}
                                                      sub={<>Invoiced {money(m.invoiced)}</>}
                                                      value={<span className="text-emerald-400">+ {money(m.collected)}</span>}
                                                      note={<span className="text-red-400">− {money(m.expenses + m.salaryPaid)}</span>}
                                                />
                                          ))}
                                    </List>
                              )}
                        </section>
                        <section>
                              <h3 className="mb-2.5 text-base font-semibold text-white">Expenses by category</h3>
                              {categories.length === 0 ? <Empty>No expenses in {year}.</Empty> : (
                                    <ul className={`${card} space-y-4 p-4 sm:p-5`}>
                                          {categories.map(([c, v]) => (
                                                <li key={c} className="text-sm">
                                                      <div className="flex justify-between gap-3">
                                                            <span className="truncate text-gray-300">{c}</span>
                                                            <b className="whitespace-nowrap tabular-nums text-white">{money(v)}</b>
                                                      </div>
                                                      <div className="mt-1.5 h-1.5 rounded-full bg-gray-500/20"><div className="h-full rounded-full bg-red-500" style={{ width: `${(v / catMax) * 100}%` }} /></div>
                                                </li>
                                          ))}
                                    </ul>
                              )}
                        </section>
                  </div>
            </div>
      );
}
