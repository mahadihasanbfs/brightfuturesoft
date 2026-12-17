import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Swal from 'sweetalert2';
import { CheckCircle2, Clock, Plus, Settings2, Wallet, Wand2 } from 'lucide-react';
import { api } from '../api';
import { money, thisMonth, monthLabel } from '../format';
import { Avatar, Empty, Field, List, ListRow, Modal, StatusBadge, Stepper, Summary, TabHeader, input, btnPrimary, btnGhost, toastError } from '../ui';
import PayslipFormModal, { DEFAULT_PF, LineEditor, PfEditor } from '../modal/PayslipFormModal';
import PayslipDetailModal from '../modal/PayslipDetailModal';

const FIXED_KINDS = [['allowance', 'Allowance'], ['ta', 'TA (travel)'], ['da', 'DA (daily)'], ['other', 'Other']];

function ProfilesModal({ employees, profiles, onClose, onSaved }) {
      const [employeeId, setEmployeeId] = useState('');
      const [basic, setBasic] = useState('');
      const [allowances, setAllowances] = useState([]);
      const [pf, setPf] = useState({ ...DEFAULT_PF });
      const [saving, setSaving] = useState(false);

      const pick = (e) => {
            const id = e.target.value;
            const p = profiles.find((x) => x.employeeId === id);
            setEmployeeId(id);
            setBasic(p?.basic ?? '');
            setAllowances((p?.allowances || []).map((a) => ({ ...a })));
            setPf(p?.pf ? { ...DEFAULT_PF, ...p.pf } : { ...DEFAULT_PF });
      };

      const save = async (e) => {
            e.preventDefault();
            setSaving(true);
            try {
                  await api(`/salary-profiles/${employeeId}`, {
                        method: 'PUT',
                        body: {
                              basic: Number(basic) || 0,
                              allowances: allowances.filter((a) => Number(a.amount) > 0).map((a) => ({ ...a, amount: Number(a.amount) })),
                              pf: { ...pf, employeePercent: Number(pf.employeePercent) || 0, companyPercent: Number(pf.companyPercent) || 0 },
                        },
                  });
                  onSaved();
                  setEmployeeId('');
            } catch (err) {
                  toastError(err);
            } finally {
                  setSaving(false);
            }
      };

      return (
            <Modal title="Pay profiles (default monthly pay)" onClose={onClose}>
                  <form onSubmit={save} className="space-y-4">
                        <Field label="Employee">
                              <select required className={input} value={employeeId} onChange={pick}>
                                    <option value="">Select…</option>
                                    {employees.map((u) => {
                                          const p = profiles.find((x) => x.employeeId === u._id);
                                          return <option key={u._id} value={u._id}>{u.name}{p ? ` — ${money(p.basic)}` : ' — not set'}</option>;
                                    })}
                              </select>
                        </Field>
                        {employeeId && (
                              <>
                                    <Field label="Basic salary (৳)"><input required type="number" min="0" step="any" className={input} value={basic} onChange={(e) => setBasic(e.target.value)} /></Field>
                                    <LineEditor title="Fixed monthly allowances (optional)" kinds={FIXED_KINDS} rows={allowances} onChange={setAllowances} />
                                    <PfEditor pf={pf} onChange={setPf} />
                                    <div className="flex justify-end gap-3">
                                          <button type="button" onClick={onClose} className={btnGhost}>Close</button>
                                          <button disabled={saving} className={btnPrimary}>{saving ? 'Saving…' : 'Save profile'}</button>
                                    </div>
                              </>
                        )}
                  </form>
            </Modal>
      );
}

export default function SalaryTab() {
      const qc = useQueryClient();
      const [month, setMonth] = useState(thisMonth());
      const [form, setForm] = useState(null);
      const [selected, setSelected] = useState(null);
      const [showProfiles, setShowProfiles] = useState(false);
      const [missing, setMissing] = useState([]);

      const { data: slips = [], isLoading, error } = useQuery({ queryKey: ['acc-payslips', month], queryFn: () => api(`/payslips?month=${month}`) });
      const { data: employees = [] } = useQuery({ queryKey: ['acc-employees'], queryFn: () => api('/employees') });
      const { data: fund } = useQuery({ queryKey: ['acc-pf'], queryFn: () => api('/provident-fund') });
      const { data: profiles = [] } = useQuery({ queryKey: ['acc-profiles'], queryFn: () => api('/salary-profiles') });

      const refresh = () => {
            qc.invalidateQueries({ queryKey: ['acc-payslips'] });
            qc.invalidateQueries({ queryKey: ['acc-pf'] });
            qc.invalidateQueries({ queryKey: ['acc-summary'] });
      };

      const totals = slips.reduce((t, s) => ({ net: t.net + s.net, paid: t.paid + s.paid, balance: t.balance + s.balance }), { net: 0, paid: 0, balance: 0 });

      // Server creates each missing payslip from the employee's pay profile and reports who has none.
      const generate = async ({ recalculate = false } = {}) => {
            try {
                  const r = await api('/payslips/generate', { method: 'POST', body: { month, recalculate } });
                  setMissing(r.missingProfile);
                  if (r.created || r.updated) refresh();
                  const lines = [];
                  if (r.updated) lines.push(`${r.updated} unpaid payslip(s) recalculated from attendance (absent, unpaid leave, late). Paid payslips and your manual lines were left alone.`);
                  if (r.created) lines.push(`${r.created} payslip(s) created. Open each to add TA/DA, extra work and deductions.`);
                  else if (r.skipped) lines.push('Every employee already has a payslip for this month.');
                  if (r.missingProfile.length) lines.push(`No pay profile (basic salary) for: ${r.missingProfile.map((u) => u.name).join(', ')}. Set it under "Pay profiles".`);
                  Swal.fire({ icon: r.missingProfile.length ? 'warning' : r.created || r.updated ? 'success' : 'info', title: r.created || r.updated ? 'Payslips generated' : 'Nothing new to generate', text: lines.join(' ') || 'No employees found.' });
            } catch (err) {
                  toastError(err);
            }
      };

      if (error) return <Empty>{error.message}</Empty>;

      const shift = (by) => {
            const [y, m] = month.split('-').map(Number);
            const d = new Date(Date.UTC(y, m - 1 + by, 1));
            setMonth(d.toISOString().slice(0, 7));
      };

      return (
            <div className="space-y-5">
                  <TabHeader title="Salary" subtitle={`${slips.length} payslip${slips.length === 1 ? '' : 's'} for ${monthLabel(month)}`}>
                        <Stepper label="month" onPrev={() => shift(-1)} onNext={() => shift(1)}>
                              <input type="month" aria-label="Month" className="w-40 bg-transparent py-2 text-center text-sm font-semibold text-white focus:outline-none [.dash-root:not(.dash-light)_&]:[color-scheme:dark]" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
                        </Stepper>
                  </TabHeader>

                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                        <button type="button" onClick={() => setForm({})} className={`${btnPrimary} max-sm:col-span-2`}><Plus size={16} /> New payslip</button>
                        <button type="button" onClick={() => generate({ recalculate: true })} className={btnGhost}><Wand2 size={16} /> Generate</button>
                        <button type="button" onClick={() => setShowProfiles(true)} className={btnGhost}><Settings2 size={16} /> Pay profiles</button>
                  </div>

                  {missing.length > 0 && (
                        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
                              No payslip yet for {missing.map((u) => u.name).join(', ')} — they have no pay profile.{' '}
                              <button type="button" onClick={() => setShowProfiles(true)} className="underline">Set pay profiles</button>
                        </div>
                  )}

                  <Summary items={[
                        { icon: Wallet, label: 'Net payable', value: money(totals.net) },
                        { icon: CheckCircle2, label: 'Paid', value: money(totals.paid), tone: 'text-emerald-400', chip: 'bg-emerald-500/15 text-emerald-400' },
                        { icon: Clock, label: 'Still to pay', value: money(totals.balance), tone: totals.balance > 0 ? 'text-amber-400' : 'text-white', chip: 'bg-amber-500/15 text-amber-400' },
                  ]} />

                  {isLoading ? <Empty>Loading…</Empty> : slips.length === 0 ? (
                        <Empty>No payslips for {monthLabel(month)}. Set pay profiles, then generate.</Empty>
                  ) : (
                        <List>
                              {slips.map((s) => (
                                    <ListRow
                                          key={s._id}
                                          onClick={() => setSelected(s)}
                                          lead={<Avatar name={s.employee?.name} />}
                                          title={s.employee?.name}
                                          sub={<><span className="block truncate">{s.employee?.designation}</span><span className="mt-1 inline-block"><StatusBadge status={s.status} /></span></>}
                                          value={money(s.net)}
                                          note={<>
                                                <span className="block">Gross {money(s.gross)}</span>
                                                {s.totalDeductions > 0 && <span className="block text-red-400">− {money(s.totalDeductions)}</span>}
                                                {s.paid > 0 && s.balance > 0 && <span className="block">Due {money(s.balance)}</span>}
                                          </>}
                                    />
                              ))}
                        </List>
                  )}

                  <section>
                        <h3 className="mb-2.5 flex items-end justify-between gap-3 text-base font-semibold text-white">
                              Provident fund
                              {fund?.rows.length > 0 && <span className="whitespace-nowrap tabular-nums text-emerald-400">{money(fund.totals.balance)}</span>}
                        </h3>
                        {!fund || fund.rows.length === 0 ? <Empty>No provident fund contributions yet.</Empty> : (
                              <>
                                    <List>
                                          {fund.rows.map((r) => (
                                                <ListRow
                                                      key={r.employeeId}
                                                      lead={<Avatar name={r.employee?.name} />}
                                                      title={r.employee?.name}
                                                      sub={<>Own {money(r.employeeTotal)} · Company {money(r.companyTotal)}</>}
                                                      value={money(r.balance)}
                                                      note={`${r.entries.length} month${r.entries.length === 1 ? '' : 's'}`}
                                                />
                                          ))}
                                    </List>
                                    <p className="mt-2 px-1 text-xs text-gray-500">All months. Own {money(fund.totals.employee)} · Company {money(fund.totals.company)}</p>
                              </>
                        )}
                  </section>

                  {form && (
                        <PayslipFormModal
                              slip={form._id ? form : null}
                              employees={employees}
                              profiles={profiles}
                              defaultMonth={month}
                              onClose={() => setForm(null)}
                              onSaved={(saved) => { setForm(null); refresh(); setSelected(saved); }}
                        />
                  )}
                  {selected && !form && (
                        <PayslipDetailModal
                              slip={selected}
                              onClose={() => setSelected(null)}
                              onEdit={(s) => setForm(s)}
                              onChanged={(s) => { refresh(); setSelected(s); }}
                        />
                  )}
                  {showProfiles && (
                        <ProfilesModal
                              employees={employees}
                              profiles={profiles}
                              onClose={() => setShowProfiles(false)}
                              onSaved={() => {
                                    qc.invalidateQueries({ queryKey: ['acc-profiles'] });
                              }}
                        />
                  )}
            </div>
      );
}
