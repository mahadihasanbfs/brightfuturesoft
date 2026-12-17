import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import { fmtWhen, mapUrl } from './constants';
import MapView from './MapView';
import { Avatar, Chips, LeadRow, Note, Panel } from './parts';

const REASONS = {
      overdue: { label: 'Overdue follow-up', hint: 'The follow-up date has passed.' },
      stale: { label: 'Gone cold', hint: 'No activity for 7 days or more.' },
      untouched: { label: 'Not contacted', hint: 'New for 2 days or more with no visit.' },
      stuck: { label: 'Stuck deal', hint: 'Proposal or negotiation, idle 5 days or more.' },
      no_followup: { label: 'No follow-up set', hint: 'Past New, but no next date.' },
};

const sinceLabel = (iso) => {
      const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
      return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
};
const escape = (s) => String(s || '').replace(/</g, '&lt;');

export default function Monitor({ admin, onOpen }) {
      const [reason, setReason] = useState('all');
      const { data, isPending, error } = useQuery({ queryKey: ['sales-monitor'], queryFn: () => api('/monitor'), refetchInterval: 60000 });
      const rows = useMemo(() => (data?.attention || []).filter((r) => reason === 'all' || r.reasons.includes(reason)), [data, reason]);
      const points = useMemo(() => (data?.points || []).map((p) => ({ lat: p.lat, lng: p.lng, label: `<b>${escape(p.company)}</b><br>${escape(p.userName)} · ${fmtWhen(p.at)}`, href: mapUrl(p) })), [data]);

      if (error) return <Note>{error.message}</Note>;
      if (isPending) return <Note>Loading…</Note>;

      return (
            <div className="sl-stack">
                  <Chips label="Problem" value={reason} onChange={setReason} options={[['all', 'All', data.attentionTotal], ...Object.entries(REASONS).map(([k, r]) => [k, r.label, data.counts[k]])]} />
                  <p className="sl-summary">{reason === 'all' ? `${data.attentionTotal} of ${data.openLeads} open leads need attention.` : REASONS[reason].hint}{data.noGpsMonth > 0 && <span className="sl-due warn"> · {data.noGpsMonth} of {data.visitsMonth} visits this month have no location</span>}</p>

                  {rows.length === 0 ? <Note>{data.attentionTotal ? 'No leads match this filter.' : 'Every open lead is on track.'}</Note> : (
                        <ul className="sl-leads">
                              {rows.map((l) => (
                                    <LeadRow key={l._id} lead={l} onOpen={onOpen} showOwner={admin}>
                                          <div className="sl-why">
                                                <span>Idle {l.idleDays}d</span>
                                                {l.reasons.map((r) => <span key={r} data-reason={r}>{REASONS[r].label}</span>)}
                                          </div>
                                    </LeadRow>
                              ))}
                        </ul>
                  )}

                  <div className="sl-two">
                        <Panel title="Visits on the map" aside={<span className="sl-count">Last 7 days</span>}>
                              {points.length === 0 ? <Note>No visits with a location in the last 7 days.</Note> : <MapView points={points} height={360} zoom={15} />}
                        </Panel>
                        <Panel title={admin ? 'Field team' : 'Your recent visits'}>
                              {data.field.length === 0 ? <Note>No visits in the last 7 days.</Note> : (
                                    <ul className="sl-list sl-scroll">
                                          {data.field.map((u) => (
                                                <li key={u.userId} className="sl-item">
                                                      <Avatar name={u.name} image={u.image} />
                                                      <span className="sl-grow">
                                                            <b>{u.name}</b>
                                                            <span>{u.lastVisit.company} · {sinceLabel(u.lastVisit.at)}</span>
                                                            {u.lastVisit.gps
                                                                  ? <a className="sl-spot" href={mapUrl(u.lastVisit.gps)} target="_blank" rel="noreferrer">Last location</a>
                                                                  : <span className="sl-due warn">No location</span>}
                                                      </span>
                                                      <span className="sl-end"><b>{u.visitsToday} today</b><span>{u.visitsWeek} this week</span></span>
                                                </li>
                                          ))}
                                    </ul>
                              )}
                        </Panel>
                  </div>
            </div>
      );
}
