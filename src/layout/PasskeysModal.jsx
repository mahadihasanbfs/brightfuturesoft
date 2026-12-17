import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Fingerprint, Loader2, Trash2 } from 'lucide-react';
import { Modal, btnPrimary, input } from '../pages/Eployee/Invoice/ui';
import { addPasskey, listPasskeys, passkeyMessage, passkeysSupported, removePasskey } from '../component/Form/SignIn/passkey';
import { confirmDialog } from '../Hook/confirmDialog';

const day = (at) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const thisDevice = () => (/iPhone|iPad/.test(navigator.userAgent) ? 'iPhone or iPad' : /Android/.test(navigator.userAgent) ? 'Android phone' : /Mac/.test(navigator.userAgent) ? 'Mac' : 'Computer');

export default function PasskeysModal({ onClose }) {
      const { data: keys, error, isLoading, refetch } = useQuery({ queryKey: ['passkeys'], queryFn: listPasskeys, retry: false });
      const [name, setName] = useState(thisDevice);
      const [password, setPassword] = useState('');
      const [busy, setBusy] = useState(false);
      const [note, setNote] = useState({ ok: true, text: '' });

      const add = async (e) => {
            e.preventDefault();
            setBusy(true);
            setNote({ ok: true, text: '' });
            try {
                  await addPasskey(password, name);
                  setPassword('');
                  setNote({ ok: true, text: 'Passkey added. You can use it next time you sign in.' });
                  refetch();
            } catch (err) {
                  setNote({ ok: false, text: passkeyMessage(err) });
            }
            setBusy(false);
      };

      const remove = async (key) => {
            if (!(await confirmDialog({ title: `Remove “${key.name}”?`, message: 'That device will need your password to sign in.', confirmText: 'Remove', tone: 'danger' }))) return;
            try { await removePasskey(key._id); refetch(); } catch (err) { setNote({ ok: false, text: err.message }); }
      };

      return (
            <Modal title="Passkeys" onClose={onClose}>
                  <p className="text-sm text-gray-400">Sign in with your fingerprint, face or screen lock instead of a password.</p>

                  <ul className="my-4 space-y-2">
                        {isLoading && <li className="text-sm text-gray-400">Loading…</li>}
                        {error && <li className="text-sm text-amber-300">{error.message}</li>}
                        {keys?.length === 0 && <li className="rounded-xl border border-dashed border-white/15 p-4 text-center text-sm text-gray-400">No passkeys yet.</li>}
                        {keys?.map((k) => (
                              <li key={k._id} className="flex items-center gap-3 rounded-xl border border-white/10 p-3">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500/15 text-blue-300"><Fingerprint size={18} /></span>
                                    <div className="min-w-0 flex-1">
                                          <p className="truncate text-sm font-semibold">{k.name}</p>
                                          <p className="text-xs text-gray-400">{k.rpID} · added {day(k.createdAt)}{k.lastUsedAt ? `, last used ${day(k.lastUsedAt)}` : ''}</p>
                                    </div>
                                    <button type="button" onClick={() => remove(k)} aria-label={`Remove ${k.name}`} className="rounded-lg p-2 text-red-400 hover:bg-red-500/15"><Trash2 size={16} /></button>
                              </li>
                        ))}
                  </ul>

                  {passkeysSupported() ? (
                        <form onSubmit={add} className="space-y-3 border-t border-white/10 pt-4">
                              <input className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required aria-label="Passkey name" placeholder="Name this passkey" />
                              <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" aria-label="Your password" placeholder="Your password, to confirm it is you" />
                              <button className={`${btnPrimary} w-full`} disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Fingerprint size={16} />} Add a passkey for this device</button>
                        </form>
                  ) : <p className="border-t border-white/10 pt-4 text-sm text-gray-400">This app cannot create passkeys. Open the dashboard in your browser to add one.</p>}
                  {note.text && <p role="status" className={`mt-3 text-sm ${note.ok ? 'text-emerald-300' : 'text-amber-300'}`}>{note.text}</p>}
            </Modal>
      );
}
