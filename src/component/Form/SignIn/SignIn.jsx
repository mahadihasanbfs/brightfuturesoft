import { useContext, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Fingerprint, Loader2, Lock, Mail, MapPin, CalendarCheck, Check, ArrowRight, ShieldCheck } from 'lucide-react';
import logo from '../../../Assctes/logo.png';
import { base_url } from '../../../layout/Title';
import { AuthContext } from '../../../context/UseContext/AuthProvider';
import { passkeyMessage, passkeysSupported, signInWithPasskey } from './passkey';
import './SignIn.css';

const SignIn = () => {
      const location = useLocation();
      const { user, user_loading, setUser } = useContext(AuthContext);
      const navigate = useNavigate();
      const from = location.state?.from?.pathname || '/dashboard/home';
      const [busy, setBusy] = useState(''); // '', 'password' or 'passkey'
      const [error, setError] = useState('');
      const [showPassword, setShowPassword] = useState(false);

      const finish = (data) => {
            localStorage.setItem('data', JSON.stringify(data.user));
            if (data.token) localStorage.setItem('token', data.token);
            setUser(data.user);
            navigate(from);
      };

      const withPassword = async (e) => {
            e.preventDefault();
            const { email, password } = e.target.elements;
            setError('');
            setBusy('password');
            try {
                  const res = await fetch(`${base_url}/auth/sign-in`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', author: 'bright_future_soft' },
                        body: JSON.stringify({ email: email.value.trim(), password: password.value }),
                  });
                  const data = await res.json();
                  if (!data.user) return setError(data.message || 'Check your email and password, then try again.');
                  finish(data);
            } catch {
                  setError('Cannot reach the server. Check your internet connection and try again.');
            } finally {
                  setBusy('');
            }
      };

      const withPasskey = async () => {
            setError('');
            setBusy('passkey');
            try {
                  finish(await signInWithPasskey());
            } catch (e) {
                  setError(passkeyMessage(e));
            } finally {
                  setBusy('');
            }
      };

      // Already signed in: skip this page.
      if (!user_loading && user) return <Navigate to={from} replace />;

      return (
            <main className="si">
                  <div className="si-shell">
                        <aside className="si-aside">
                              <img src={logo} alt="Bright Future Soft" className="si-logo" />
                              <div className="si-pitch">
                                    <h2>Your workday, <em>in one place.</em></h2>
                                    <p>Attendance, tasks, client visits and company mail for our team.</p>
                                    <ul className="si-points">
                                          <li><ShieldCheck size={16} /> Passkey and password sign-in</li>
                                          <li><ShieldCheck size={16} /> Private, staff-only workspace</li>
                                    </ul>
                              </div>
                              {/* Decorative preview of the dashboard. */}
                              <div className="si-preview" aria-hidden="true">
                                    <div className="si-tile si-tile-wide">
                                          <span className="si-chip"><CalendarCheck size={20} /></span>
                                          <div><strong>Attendance</strong><small>Check in with one tap</small></div>
                                          <b><Check size={14} /> On time</b>
                                    </div>
                                    <div className="si-tile">
                                          <span className="si-chip si-green"><MapPin size={20} /></span>
                                          <strong>Client visits</strong><small>Saved with location</small>
                                    </div>
                                    <div className="si-tile">
                                          <span className="si-chip si-amber"><Mail size={20} /></span>
                                          <strong>Company mail</strong><small>Inside the dashboard</small>
                                    </div>
                              </div>
                        </aside>

                        <div className="si-main">
                              <header className="si-head">
                                    <img src={logo} alt="Bright Future Soft" className="si-logo si-logo-small" />
                                    <span className="si-eyebrow"><span /> Staff portal</span>
                                    <h1>Welcome back</h1>
                                    <p>Sign in with your work account</p>
                              </header>

                              <section className="si-form">
                                    {busy && <div className="si-progress" role="progressbar" aria-label="Signing in" />}
                                    <form onSubmit={withPassword}>
                                    <div className="si-field">
                                          <Mail size={20} className="si-lead-icon" aria-hidden="true" />
                                          <input id="signin-email" name="email" type="email" required autoComplete="username" placeholder=" " />
                                          <label htmlFor="signin-email">Email</label>
                                    </div>
                                    <div className="si-field">
                                          <Lock size={20} className="si-lead-icon" aria-hidden="true" />
                                          <input id="signin-password" name="password" type={showPassword ? 'text' : 'password'} required autoComplete="current-password" placeholder=" " />
                                          <label htmlFor="signin-password">Password</label>
                                          <button type="button" className="si-eye" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                          </button>
                                    </div>

                                    {error && <p role="alert" className="si-error">{error}</p>}

                                    <Link to="/forget-password" className="si-link si-forgot">Forgot password?</Link>

                                    <button type="submit" disabled={Boolean(busy)} className="si-btn si-filled">
                                          Sign in {busy === 'password' ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} />}
                                    </button>
                                    {passkeysSupported() && <div className="si-or"><span>or</span></div>}
                                    {passkeysSupported() && (
                                          <button type="button" onClick={withPasskey} disabled={Boolean(busy)} className="si-btn si-outlined">
                                                {busy === 'passkey' ? <Loader2 size={18} className="animate-spin" /> : <Fingerprint size={18} />} Sign in with a passkey
                                          </button>
                                    )}
                              </form>
                              <p className="si-help">No account? <a href="mailto:contact@brightfuturesoft.com" className="si-link">Ask your administrator</a></p>
                              </section>

                              <footer className="si-legal">
                                    <span><Lock size={13} aria-hidden="true" /> For staff only</span>
                                    <Link to="/terms" target="_blank">Terms</Link>
                                    <Link to="/policy" target="_blank">Privacy</Link>
                              </footer>
                        </div>
                  </div>
            </main>
      );
};

export default SignIn;
