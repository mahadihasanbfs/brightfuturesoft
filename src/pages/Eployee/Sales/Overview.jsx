import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { api } from './api';
import { STAGES, bdt, stageOf, today } from './constants';
import { Avatar, Note, Panel, StageChip, VisitRow, followUp } from './parts';

export default function Overview({ onOpen, onStage, onTab }) {
      const { data, isPending, error } = useQuery({ queryKey: ['sales-summary'], queryFn: () => api('/summary') });
      const recent = useQuery({ queryKey: ['sales-visits', 7], queryFn: () => api(`/visits?from=${new Date(Date.parse(today()) - 6 * 86400000).toISOString().slice(0, 10)}`) });
      if (error) return <Note>{error.message}</Note>;
      if (isPending) return <Note>Loading…</Note>;
      const stages = data.stages.filter((s) => s.stage !== 'lost');
      const most = Math.max(1, ...stages.map((s) => s.count));
      const lost = data.stages.find((s) => s.stage === 'lost')?.count || 0;
      const figures = [
            ['Open pipeline', bdt(data.openValue), `${data.openCount} open deals`],
            ['Won this month', bdt(data.wonMonth.value), `${data.wonMonth.count} ${data.wonMonth.count === 1 ? 'deal' : 'deals'}`],
            ['Win rate', data.winRate === null ? '–' : `${data.winRate}%`, 'Of closed deals'],
            ['Visits today', data.visitsToday, `${data.visitsMonth} this month`],
      ];
      return (
            <div className="sl-stack">
                  <dl className="sl-figures">
                        {figures.map(([label, value, hint]) => <div key={label}><dt>{label}</dt><dd>{value}</dd><dd>{hint}</dd></div>)}
                  </dl>

                  <div className="sl-two">
                        <Panel title="Follow up now" aside={<span className="sl-count">{data.dueCount}</span>}>
                              {data.followUps.length === 0 ? <Note>Nothing due today. You are up to date.</Note> : (
                                    <ul className="sl-list sl-scroll">
                                          {data.followUps.map((f) => {
                                                const due = followUp(f.nextFollowUp);
                                                return (
                                                      <li key={f._id}>
                                                            <button type="button" className="sl-item" onClick={() => onOpen(f._id)}>
                                                                  <Avatar name={f.company} />
                                                                  <span className="sl-grow"><b>{f.company}</b><span className={`sl-due ${due.tone}`}>{due.text}</span></span>
                                                                  <StageChip stage={f.stage} />
                                                                  <ChevronRight size={18} aria-hidden="true" />
                                                            </button>
                                                      </li>
                                                );
                                          })}
                                    </ul>
                              )}
                        </Panel>

                        <Panel title="Pipeline" aside={<button type="button" className="sl-text" onClick={() => onStage('open')}>All leads</button>}>
                              <ul className="sl-funnel">
                                    {stages.map((s) => (
                                          <li key={s.stage}>
                                                <button type="button" onClick={() => onStage(s.stage)} style={{ '--c': stageOf(s.stage).color, '--w': `${(s.count / most) * 100}%` }}>
                                                      <span>{STAGES.find((x) => x.id === s.stage)?.label}</span>
                                                      <i aria-hidden="true" />
                                                      <b>{s.count}</b>
                                                      <span className="sl-money">{bdt(s.value)}</span>
                                                </button>
                                          </li>
                                    ))}
                              </ul>
                              {lost > 0 && <button type="button" className="sl-text" onClick={() => onStage('lost')}>{lost} lost</button>}
                        </Panel>
                  </div>

                  <div className="sl-two">
                        <Panel title="Latest visits" aside={<button type="button" className="sl-text" onClick={() => onTab('visits')}>All visits</button>}>
                              {recent.data?.length ? <ul className="sl-list">{recent.data.slice(0, 5).map((v) => <VisitRow key={v._id} visit={v} onOpen={onOpen} showDay />)}</ul> : <Note>No visits in the last 7 days.</Note>}
                        </Panel>

                        {data.team && (
                              <Panel title="Team this month">
                                    {data.team.length === 0 ? <Note>No sales activity yet.</Note> : (
                                          <ul className="sl-list">
                                                {data.team.map((t) => (
                                                      <li key={t.userId} className="sl-item">
                                                            <Avatar name={t.name} image={t.image} />
                                                            <span className="sl-grow"><b>{t.name}</b><span>{t.visits} visits · {t.open} open of {t.leads} leads</span></span>
                                                            <span className="sl-end"><b>{bdt(t.wonValue)}</b><span>{t.wonCount} won</span></span>
                                                      </li>
                                                ))}
                                          </ul>
                                    )}
                              </Panel>
                        )}
                  </div>
            </div>
      );
}
