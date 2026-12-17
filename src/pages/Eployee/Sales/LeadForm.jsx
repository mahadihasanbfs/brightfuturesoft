import { useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { BadgeCheck, Banknote, Building2, Camera, ChevronDown, Mail, MapPin, NotebookPen, Package, Phone, User } from 'lucide-react';
import { DateField, TextField } from './fields';
import uploadImage from '../../../Hook/ImageUpload';
import { Modal, btnGhost, btnPrimary, toastError } from '../Invoice/ui';
import { api } from './api';
import { SOURCES } from './constants';

// Create or edit a lead. The visiting card photo is uploaded first and its link is saved on the lead.
export default function LeadForm({ lead, onClose, onSaved }) {
      const [f, setF] = useState({
            company: lead?.company || '', contactName: lead?.contactName || '', designation: lead?.designation || '', phone: lead?.phone || '', email: lead?.email || '',
            address: lead?.address || '', interest: lead?.interest || '', value: lead?.value || '', source: lead?.source || 'walk-in', nextFollowUp: lead?.nextFollowUp || '', notes: lead?.notes || '',
      });
      const [file, setFile] = useState(null);
      const preview = useMemo(() => (file ? URL.createObjectURL(file) : lead?.cardImage || ''), [file, lead]);
      const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
      // Extra details stay folded on a new lead; an existing one opens them if any are filled in.
      const [more, setMore] = useState(Boolean(lead && (lead.designation || lead.email || lead.address || lead.notes)));
      const named = Boolean(f.company.trim() || f.contactName.trim());
      const save = useMutation({
            mutationFn: async () => {
                  let cardImage = lead?.cardImage || '';
                  if (file) {
                        cardImage = await uploadImage(file);
                        if (!cardImage) throw new Error('Visiting card upload failed. Try again.');
                  }
                  const body = { ...f, value: Number(f.value) || 0, cardImage };
                  return lead ? api(`/leads/${lead._id}`, { method: 'PUT', body }) : api('/leads', { method: 'POST', body });
            },
            onSuccess: onSaved,
            onError: toastError,
      });
      return (
            <Modal className="sl-dialog" title={lead ? 'Edit lead' : 'New lead'} onClose={onClose}>
                  <form onSubmit={(e) => { e.preventDefault(); if (named) save.mutate(); }} className="sl-leadform">
                        <label className="sl-card-scan">
                              {preview ? <img src={preview} alt="Visiting card" /> : <span aria-hidden="true"><Camera size={22} /></span>}
                              <span>
                                    <b>{preview ? 'Visiting card added' : 'Add visiting card'}</b>
                                    <small>{preview ? 'Tap to replace the photo' : 'Take or upload a photo of their card'}</small>
                              </span>
                              <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => setFile(e.target.files[0] || null)} />
                        </label>

                        <section>
                              <h3>Who is it</h3>
                              <TextField label="Company" icon={<Building2 size={18} />} value={f.company} onChange={set('company')} />
                              <div className="sl-pair">
                                    <TextField label="Contact person" icon={<User size={18} />} value={f.contactName} onChange={set('contactName')} />
                                    <TextField label="Phone" icon={<Phone size={18} />} type="tel" value={f.phone} onChange={set('phone')} />
                              </div>
                        </section>

                        <section>
                              <h3>Deal</h3>
                              <TextField label="Product interested in" icon={<Package size={18} />} value={f.interest} onChange={set('interest')} />
                              <div className="sl-pair">
                                    <TextField label="Deal value (BDT)" icon={<Banknote size={18} />} inputMode="decimal" value={f.value} onChange={set('value')} />
                                    <DateField label="Next follow-up" value={f.nextFollowUp} onChange={(nextFollowUp) => setF((x) => ({ ...x, nextFollowUp }))} />
                              </div>
                        </section>

                        <section>
                              <h3 id="lead-source">How did you meet</h3>
                              <div className="sl-source" role="group" aria-labelledby="lead-source">
                                    {SOURCES.map((value) => <button key={value} type="button" className="sl-chip" aria-pressed={f.source === value} onClick={() => setF((x) => ({ ...x, source: value }))}>{value}</button>)}
                              </div>
                        </section>

                        <button type="button" className="sl-more" aria-expanded={more} onClick={() => setMore((m) => !m)}><ChevronDown size={18} /> {more ? 'Fewer details' : 'Email, address and notes'}</button>
                        {more && (
                              <section>
                                    <div className="sl-pair">
                                          <TextField label="Their designation" icon={<BadgeCheck size={18} />} value={f.designation} onChange={set('designation')} />
                                          <TextField label="Email" icon={<Mail size={18} />} type="email" value={f.email} onChange={set('email')} />
                                    </div>
                                    <TextField label="Address" icon={<MapPin size={18} />} value={f.address} onChange={set('address')} />
                                    <TextField label="Notes" icon={<NotebookPen size={18} />} multiline value={f.notes} onChange={set('notes')} />
                              </section>
                        )}

                        <div className="sl-actions flex items-center justify-end gap-3">
                              {!named && <span className="sl-need">Enter a company or contact name</span>}
                              <button type="button" className={btnGhost} onClick={onClose}>Cancel</button>
                              <button className={btnPrimary} disabled={save.isPending || !named}>{save.isPending ? 'Saving…' : lead ? 'Save changes' : 'Add lead'}</button>
                        </div>
                  </form>
            </Modal>
      );
}
