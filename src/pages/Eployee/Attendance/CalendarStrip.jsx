import { fmtDay } from './format';
import { card } from '../Invoice/ui';

const DOT = {
      present: 'bg-emerald-500/20 text-emerald-400',
      late: 'bg-amber-500/20 text-amber-400',
      leave: 'bg-sky-500/20 text-sky-400',
      absent: 'bg-red-500/20 text-red-400',
      not_in: 'bg-red-500/10 text-red-400',
      weekend: 'text-gray-500',
      upcoming: 'text-gray-500',
};
const KEY = [['present', 'Present', 'bg-emerald-500'], ['late', 'Late', 'bg-amber-500'], ['leave', 'Leave', 'bg-sky-500'], ['absent', 'Absent', 'bg-red-500']];
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarStrip({ days }) {
      // Blank cells so the first day sits under its weekday.
      const lead = days.length ? new Date(`${days[0].date}T00:00:00Z`).getUTCDay() : 0;
      return (
            <div className={`${card} p-4`}>
                  <div className="grid grid-cols-7 gap-1 text-center">
                        {WEEK.map((d) => <span key={d} className="pb-1 text-[11px] font-semibold text-gray-500">{d}</span>)}
                        {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
                        {days.map((d) => {
                              const label = `${fmtDay(d.date)}: ${d.status === 'not_in' ? 'not in yet' : d.status}`;
                              return (
                                    <span key={d.date} title={label} aria-label={label} className={`m3-day flex h-10 items-center justify-center rounded-xl text-sm font-semibold tabular-nums ${DOT[d.status] || DOT.upcoming}`}>
                                          {Number(d.date.slice(8))}
                                    </span>
                              );
                        })}
                  </div>
                  <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-gray-400">
                        {KEY.map(([k, label, dot]) => <span key={k} className="inline-flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${dot}`} />{label}</span>)}
                  </div>
            </div>
      );
}
