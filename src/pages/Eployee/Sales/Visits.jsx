import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { List, Map as MapIcon, Users } from 'lucide-react';
import { Dropdown } from './fields';
import { api } from './api';
import { fmtWhen, mapUrl } from './constants';
import MapView from './MapView';
import { Note, Panel, SearchBar, VisitRow } from './parts';

const RANGES = [[1, 'Today'], [7, '7 days'], [30, '30 days']];
const DAY = { timeZone: 'Asia/Dhaka', weekday: 'long', day: 'numeric', month: 'long' };
const escape = (s) => String(s || '').replace(/</g, '&lt;');

export default function Visits({ onOpen }) {
      const [days, setDays] = useState(7);
      const [view, setView] = useState('list');
      const [q, setQ] = useState('');
      const [who, setWho] = useState('');
      const { data: visits = [], isPending, error } = useQuery({
            queryKey: ['sales-visits', days],
            queryFn: () => api(`/visits?from=${new Date(Date.now() - (days - 1) * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' })}`),
      });
      const people = [...new Map(visits.map((v) => [v.userId, v.userName])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1])));
      const shown = visits.filter((v) => (!who || v.userId === who) && (!q.trim() || `${v.company} ${v.userName} ${v.purpose}`.toLowerCase().includes(q.trim().toLowerCase())));
      const byDay = shown.reduce((groups, v) => {
            const day = new Date(v.at).toLocaleDateString('en-GB', DAY);
            (groups[day] ||= []).push(v);
            return groups;
      }, {});
      const points = useMemo(() => shown.filter((v) => v.gps).map((v) => ({ lat: v.gps.lat, lng: v.gps.lng, label: `<b>${escape(v.company)}</b><br>${escape(v.userName)} · ${fmtWhen(v.at)}`, href: mapUrl(v.gps) })),
            // Rebuild only when the visible visits change, so the map does not jump on every render.
            // eslint-disable-next-line react-hooks/exhaustive-deps
            [visits, q, who]);
      const unlocated = shown.length - points.length;

      return (
            <section className="sl-stack">
                  <div className="sl-bar">
                        <SearchBar value={q} onChange={setQ} placeholder="Search company, person, purpose" />
                        <Dropdown className="sl-pick" label="Salesperson" icon={<Users size={18} />} value={who} onChange={setWho} options={[{ value: '', label: 'All salespeople' }, ...people.map(([id, name]) => ({ value: id, label: name || 'Unknown' }))]} />
                        <div className="sl-segment" role="group" aria-label="Period">
                              {RANGES.map(([d, label]) => <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)}>{label}</button>)}
                        </div>
                        <div className="sl-segment" role="group" aria-label="Layout">
                              <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}><List size={16} /> List</button>
                              <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}><MapIcon size={16} /> Map</button>
                        </div>
                  </div>

                  <p className="sl-summary">{shown.length} visits · {new Set(shown.map((v) => v.leadId)).size} companies · by {new Set(shown.map((v) => v.userId)).size} on the team{unlocated > 0 && <span className="sl-due warn"> · {unlocated} without location</span>}</p>

                  {error ? <Note>{error.message}</Note>
                        : isPending ? <Note>Loading…</Note>
                        : shown.length === 0 ? <Note>No visits in this period. Use New visit to record one.</Note>
                        : view === 'map' ? (points.length ? <MapView points={points} height={520} /> : <Note>None of these visits has a location.</Note>)
                        : Object.entries(byDay).map(([day, list]) => (
                              <Panel key={day} title={day} aside={<span className="sl-count">{list.length}</span>}>
                                    <ul className="sl-list">{list.map((v) => <VisitRow key={v._id} visit={v} onOpen={onOpen} />)}</ul>
                              </Panel>
                        ))}
            </section>
      );
}
