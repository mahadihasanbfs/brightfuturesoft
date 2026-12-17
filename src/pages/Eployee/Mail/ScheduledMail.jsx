import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, X } from 'lucide-react';
import { mail } from './mailApi';
import { confirmDialog } from '../../../Hook/confirmDialog';

// Messages waiting to be sent, and any that could not be sent.
export default function ScheduledMail({ onClose }) {
      const queryClient = useQueryClient();
      const [problem, setProblem] = useState('');
      const { data = [], isLoading, error } = useQuery({ queryKey: ['mail-scheduled'], queryFn: mail.scheduled, refetchInterval: 30000 });

      const cancel = async (item) => {
            const failed = item.status === 'failed';
            if (!(await confirmDialog({ title: failed ? 'Remove this message?' : 'Cancel this scheduled message?', message: 'It is deleted and will not be sent.', confirmText: failed ? 'Remove' : 'Cancel message', tone: 'danger' }))) return;
            setProblem('');
            try { await mail.cancelScheduled(item._id); } catch (e) { setProblem(e.message); }
            queryClient.invalidateQueries({ queryKey: ['mail-scheduled'] });
      };

      return (
            <div className="dm-overlay fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
                  <div role="dialog" aria-modal="true" aria-label="Scheduled messages" onClick={(e) => e.stopPropagation()} className="dm-panel flex max-h-[80vh] w-full max-w-lg flex-col rounded-2xl border border-gray-700 bg-gray-800">
                        <div className="flex items-center justify-between border-b border-gray-700 px-5 py-4">
                              <h2 className="text-base font-semibold text-white">Scheduled messages</h2>
                              <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-700"><X size={16} /></button>
                        </div>
                        {(error || problem) && <p role="alert" className="px-5 pt-3 text-sm text-red-400">{problem || error.message}</p>}
                        <ul className="divide-y divide-gray-700 overflow-y-auto">
                              {data.map((item) => (
                                    <li key={item._id} className="flex items-start gap-3 px-5 py-4">
                                          <Clock size={16} className={`mt-0.5 shrink-0 ${item.status === 'failed' ? 'text-red-400' : 'text-blue-400'}`} />
                                          <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium text-gray-200">{item.subject}</p>
                                                <p className="truncate text-xs text-gray-400">To {item.to.join(', ')}</p>
                                                <p className={`mt-1 text-xs ${item.status === 'failed' ? 'text-red-400' : 'text-gray-400'}`}>
                                                      {item.status === 'failed' ? `Not sent: ${item.error}` : item.status === 'sending' ? 'Sending now' : new Date(item.scheduledAt).toLocaleString('en', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                                                </p>
                                          </div>
                                          {item.status !== 'sending' && <button type="button" onClick={() => cancel(item)} className="shrink-0 rounded-lg border border-gray-700 px-3 py-1.5 text-xs text-gray-300 hover:bg-gray-700">{item.status === 'failed' ? 'Remove' : 'Cancel'}</button>}
                                    </li>
                              ))}
                              {!data.length && !error && <li className="p-8 text-center text-sm text-gray-400">{isLoading ? 'Loading...' : 'Nothing is scheduled. Use the clock button when writing a message.'}</li>}
                        </ul>
                  </div>
            </div>
      );
}
