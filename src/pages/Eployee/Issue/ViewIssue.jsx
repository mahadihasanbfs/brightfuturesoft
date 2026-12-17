import { useEffect } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import { Modal } from '../Invoice/ui';
import { STATUS, actionsFor, fullDate, readIssue, safeHtml, typeOf } from './issue';

// Our shared popup: a centred box on laptops, a bottom sheet on phones (swipe the title up for full height).
export default function ViewIssue({ issue, userName, busy, onStatus, onDelete, onClose }) {
      useEffect(() => {
            const onKey = (e) => e.key === 'Escape' && onClose();
            window.addEventListener('keydown', onKey);
            return () => window.removeEventListener('keydown', onKey);
      }, [onClose]);

      const { type, urgency, html, shots } = readIssue(issue.body);
      const status = STATUS[issue.status] || STATUS.pending;
      const can = actionsFor(issue, userName);
      const kind = typeOf(type);

      return (
            <Modal className="il-modal" onClose={onClose} title={<span className="il-title">Issue #{issue.issue_number}<span className={`il-pill ${status.tone}`}>{status.icon}{status.label}</span></span>}>
                  <div className="il-body">
                        <h3>{issue.subject}</h3>
                        <div className="il-meta">
                              <span className="il-avatar" aria-hidden="true">{(issue.author_name || '?').charAt(0).toUpperCase()}</span>
                              <div>
                                    <strong>{issue.author_name}</strong>
                                    <small>{fullDate(issue.issue_date)}</small>
                              </div>
                        </div>
                        {(type || urgency) && (
                              <dl className="il-facts">
                                    {type && <div><dt>Type</dt><dd>{kind.icon}{type}</dd></div>}
                                    {urgency && <div><dt>Urgency</dt><dd className={urgency === 'Urgent' ? 'bad' : ''}>{urgency}</dd></div>}
                              </dl>
                        )}
                        <div className="il-html" dangerouslySetInnerHTML={{ __html: safeHtml(html) || '<p>No description.</p>' }} />
                        {shots.length > 0 && (
                              <div className="il-shots">
                                    {shots.map((src, i) => <img key={i} src={src} alt={`Screenshot ${i + 1}`} />)}
                              </div>
                        )}
                  </div>
                  <footer className="il-foot">
                        {can.remove && <button type="button" className="il-btn danger" disabled={busy} onClick={() => onDelete(issue)}><Trash2 size={17} /> {issue.status === 'pending' ? 'Remove' : 'Delete Issue'}</button>}
                        {can.reject && <button type="button" className="il-btn danger" disabled={busy} onClick={() => onStatus(issue, 'rejected')}><X size={17} /> Reject</button>}
                        {can.accept && <button type="button" className="il-btn filled" disabled={busy} onClick={() => onStatus(issue, 'approved')}><Check size={17} /> Accept Issue</button>}
                  </footer>
            </Modal>
      );
}
