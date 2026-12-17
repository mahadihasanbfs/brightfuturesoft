import { useRef } from 'react';
import { Bug, Check, FileText, Loader2, Paperclip, Plus, Sparkles, X } from 'lucide-react';
import { DateField } from '../Sales/fields';
import AssigneePicker from './AssigneePicker';
import './NewTaskForm.css';

const TYPES = [
      { id: 'bug', label: 'Bug', icon: <Bug size={17} /> },
      { id: 'feature', label: 'Feature', icon: <Sparkles size={17} /> },
      { id: 'blank', label: 'Task', icon: <FileText size={17} /> },
];
const PRIORITY = ['low', 'medium', 'high', 'critical'];

// Step two of "New task". The state lives in the task board, which also saves it.
export default function NewTaskForm({ onSubmit, onCancel, saving, type, setType, priority, setPriority, members, assignees, toggleAssignee, labels, selectedLabels, toggleLabel, newLabel, setNewLabel, addLabel, deadline, setDeadline, description, setDescription, files, pickFiles, removeFile }) {
      const fileInput = useRef(null);

      return (
            <form className="nt" onSubmit={onSubmit}>
                  <div className="nt-write">
                        <input name="title" required autoComplete="off" aria-label="Task title" placeholder="Task title" />
                        <textarea rows={4} aria-label="Description" placeholder="Add details…" value={description} onChange={(e) => setDescription(e.target.value)} />
                        <div className="nt-files">
                              {files.map((f, i) => (
                                    <span key={`${f.name}-${i}`} className="nt-file">
                                          <span>{f.name}</span>
                                          <button type="button" aria-label={`Remove ${f.name}`} onClick={() => removeFile(i)}><X size={14} /></button>
                                    </span>
                              ))}
                              <button type="button" className="nt-attach" onClick={() => fileInput.current?.click()}><Paperclip size={16} /> Attach files</button>
                              <input ref={fileInput} type="file" multiple hidden onChange={pickFiles} />
                        </div>
                  </div>

                  <fieldset>
                        <legend>Type</legend>
                        <div className="nt-segment">
                              {TYPES.map((t) => <button key={t.id} type="button" aria-pressed={type === t.id} onClick={() => setType(t.id)}>{t.icon}{t.label}</button>)}
                        </div>
                  </fieldset>

                  <fieldset>
                        <legend>Priority</legend>
                        <div className="nt-segment">
                              {PRIORITY.map((p) => <button key={p} type="button" data-level={p} aria-pressed={priority === p} onClick={() => setPriority(p)}><i />{p}</button>)}
                        </div>
                  </fieldset>

                  <AssigneePicker members={members} selected={assignees} onToggle={toggleAssignee} />

                  <fieldset>
                        <legend>Labels</legend>
                        <div className="nt-labels">
                              {labels.map((l) => {
                                    const on = selectedLabels.includes(l.id);
                                    return <button key={l.id} type="button" aria-pressed={on} onClick={() => toggleLabel(l.id)}>{on && <Check size={14} />}{l.name}</button>;
                              })}
                              <span className="nt-new">
                                    <input aria-label="New label" placeholder="New label" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLabel(); } }} />
                                    <button type="button" aria-label="Add label" disabled={!newLabel.trim()} onClick={addLabel}><Plus size={16} /></button>
                              </span>
                        </div>
                  </fieldset>

                  <DateField label="Deadline" value={deadline} onChange={setDeadline} />

                  <footer>
                        <button type="button" className="nt-cancel" onClick={onCancel}>Cancel</button>
                        <button type="submit" className="nt-create" disabled={saving}>{saving && <Loader2 size={17} className="animate-spin" />}{saving ? 'Creating…' : 'Create task'}</button>
                  </footer>
            </form>
      );
}
