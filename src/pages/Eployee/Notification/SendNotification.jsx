import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { AlarmClock, BellOff, BellRing, CalendarDays, Check, CircleAlert, CircleCheck, ClipboardList, House, Megaphone, Palmtree, RotateCcw, Search, Send, Users, UsersRound } from "lucide-react"
import { pushApi } from "../../../layout/push"
import { confirmDialog } from "../../../Hook/confirmDialog"
import "./SendNotification.css"

const PAGES = [["/dashboard/home", "Dashboard", <House key="i" size={16} />], ["/dashboard/notice", "Notice", <Megaphone key="i" size={16} />], ["/dashboard/your-task", "Tasks", <ClipboardList key="i" size={16} />], ["/dashboard/meeting_management", "Meetings", <UsersRound key="i" size={16} />], ["/dashboard/attendance", "Attendance", <CalendarDays key="i" size={16} />]]

const TEMPLATES = [
      ["Meeting", "Meeting today", "Please join the meeting at ", "blue", <UsersRound key="i" size={20} />],
      ["Holiday", "Office closed", "The office will be closed on ", "teal", <Palmtree key="i" size={20} />],
      ["Reminder", "Daily report reminder", "Please submit your task report before you leave.", "violet", <AlarmClock key="i" size={20} />],
      ["Urgent", "Urgent: please read", "", "red", <CircleAlert key="i" size={20} />],
]
const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?"

const SendNotification = () => {
      const [title, setTitle] = useState("")
      const [body, setBody] = useState("")
      const [url, setUrl] = useState(PAGES[0][0])
      const [everyone, setEveryone] = useState(true)
      const [picked, setPicked] = useState([])
      const [search, setSearch] = useState("")
      const [sending, setSending] = useState(false)
      const [result, setResult] = useState(null) // { ok, text }

      const config = useQuery({ queryKey: ["push-config"], queryFn: () => pushApi("/config"), retry: false })
      const { data: people = [] } = useQuery({ queryKey: ["push-people"], queryFn: () => pushApi("/people"), enabled: Boolean(config.data?.ceo) })
      const history = useQuery({ queryKey: ["push-history"], queryFn: () => pushApi("/history"), enabled: Boolean(config.data?.ceo) })

      const submit = async (e) => {
            e.preventDefault()
            const count = everyone ? people.length : picked.length
            if (!count) return setResult({ ok: false, text: "Choose at least one person." })
            if (!(await confirmDialog({ title: `Send to ${count} ${count === 1 ? "person" : "people"}?`, message: `"${title}" cannot be taken back after sending.`, confirmText: "Send" }))) return
            setSending(true)
            setResult(null)
            try {
                  const r = await pushApi("/send", { method: "POST", body: { title, body, url, ...(everyone ? {} : { userIds: picked }) } })
                  setResult({ ok: r.delivered > 0, text: r.devices ? `Delivered to ${r.delivered} of ${r.devices} devices.` : "Nobody selected has turned notifications on yet." })
                  setTitle("")
                  setBody("")
                  history.refetch()
            } catch (err) { setResult({ ok: false, text: err.message }) }
            setSending(false)
      }

      const toggle = (id) => setPicked((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))
      const found = people.filter((p) => `${p.name} ${p.designation}`.toLowerCase().includes(search.trim().toLowerCase()))
      const ready = people.filter((p) => p.enabled).length
      const count = everyone ? people.length : picked.length

      if (config.isLoading) return <div className="pn"><p className="pn-muted">Loading…</p></div>
      if (config.error) return <div className="pn"><p className="pn-bad">Notifications start after the server is restarted. ({config.error.message})</p></div>
      if (!config.data.ceo) return <div className="pn"><p className="pn-muted">Only the CEO can send notifications.</p></div>

      return (
            <div className="pn">
                  <header className="pn-top">
                        <div>
                              <h1>Send Notification</h1>
                              <p className="pn-muted">Reaches phones and browsers, even when the app is closed.</p>
                        </div>
                        <div className="pn-reach">
                              <span style={{ "--on": people.length ? ready / people.length : 0 }} aria-hidden="true"><BellRing size={18} /></span>
                              <p><strong>{ready} / {people.length}</strong><small>have notifications on</small></p>
                        </div>
                  </header>

                  <div className="pn-templates" role="group" aria-label="Start from a template">
                        {TEMPLATES.map(([label, t, m, color, icon]) => (
                              <button key={label} type="button" aria-pressed={title === t} onClick={() => { setTitle(t); setBody(m); setResult(null) }}>
                                    <i className={color}>{icon}</i>
                                    <span><strong>{label}</strong><small>{t}</small></span>
                              </button>
                        ))}
                  </div>

                  <form className="pn-form" onSubmit={submit}>
                        <div className="pn-grid">
                              <section className="pn-card pn-compose">
                                    <h2>Message</h2>
                                    <label className="pn-field">
                                          <span>Title <em>{title.length}/80</em></span>
                                          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} required placeholder="Office closed tomorrow" />
                                    </label>
                                    <label className="pn-field pn-grow">
                                          <span>Message <em>{body.length}/500</em></span>
                                          <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} required rows={6} placeholder="Write your announcement…" />
                                    </label>
                                    <h3>Opens when tapped</h3>
                                    <div className="pn-chips">
                                          {PAGES.map(([v, l, icon]) => <button key={v} type="button" aria-pressed={url === v} onClick={() => setUrl(v)}>{icon}{l}</button>)}
                                    </div>
                              </section>

                              <section className="pn-card">
                                    <h2>Send to</h2>
                                    <div className="pn-switch">
                                          <button type="button" aria-pressed={everyone} onClick={() => setEveryone(true)}><Users size={16} /> Everyone</button>
                                          <button type="button" aria-pressed={!everyone} onClick={() => setEveryone(false)}><Check size={16} /> Choose</button>
                                    </div>
                                    <div className="pn-search">
                                          <Search size={17} aria-hidden="true" />
                                          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or role" aria-label="Search people" />
                                          {!everyone && picked.length > 0 && <button type="button" onClick={() => setPicked([])}>Clear {picked.length}</button>}
                                    </div>
                                    <ul className="pn-people">
                                          {found.map((p) => {
                                                const on = everyone || picked.includes(p.id)
                                                return (
                                                      <li key={p.id}>
                                                            {/* Tapping a name while "Everyone" is on starts a hand-picked list. */}
                                                            <button type="button" role="checkbox" aria-checked={on} onClick={() => { if (everyone) { setEveryone(false); setPicked([p.id]) } else toggle(p.id) }}>
                                                                  <span className="pn-avatar" aria-hidden="true">{initials(p.name)}</span>
                                                                  <span className="pn-who"><strong>{p.name}</strong><small>{p.designation || "Staff"}</small></span>
                                                                  {p.enabled ? <BellRing size={15} className="pn-on" aria-label="Notifications on" /> : <BellOff size={15} className="pn-off" aria-label="Notifications off" />}
                                                                  <b className="pn-tick">{on && <Check size={14} />}</b>
                                                            </button>
                                                      </li>
                                                )
                                          })}
                                          {!found.length && <li className="pn-muted">No one matches.</li>}
                                    </ul>
                              </section>

                              <div className="pn-side">
                                    <section className="pn-card">
                                          <h2>Preview</h2>
                                          <div className="pn-screen">
                                                <time>{new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</time>
                                                <div className="pn-preview">
                                                      <img src="/logo.png" alt="" />
                                                      <div>
                                                            <p><b>Bright Future Soft</b><small>now</small></p>
                                                            <strong>{title || "Notification title"}</strong>
                                                            <span>{body || "Your message appears here."}</span>
                                                      </div>
                                                </div>
                                          </div>
                                    </section>

                                    <section className="pn-card pn-sent">
                                          <h2>Sent</h2>
                                          <ul className="pn-history">
                                                {history.data?.map((h) => (
                                                      <li key={h._id}>
                                                            <div>
                                                                  <strong>{h.title}</strong>
                                                                  <p>{h.body}</p>
                                                                  <small>{new Date(h.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} · {h.everyone ? "Everyone" : `${h.recipients} selected`} · {h.delivered}/{h.devices} devices</small>
                                                            </div>
                                                            <button type="button" title="Use again" aria-label={`Use "${h.title}" again`} onClick={() => { setTitle(h.title); setBody(h.body); setUrl(h.url); setResult(null) }}><RotateCcw size={17} /></button>
                                                      </li>
                                                ))}
                                                {history.data?.length === 0 && <li className="pn-muted">Nothing sent yet.</li>}
                                          </ul>
                                    </section>
                              </div>
                        </div>

                        <div className="pn-bar">
                              {result ? (
                                    <p className={result.ok ? "pn-good" : "pn-bad"} role="status">{result.ok ? <CircleCheck size={18} /> : <CircleAlert size={18} />}{result.text}</p>
                              ) : (
                                    <p className="pn-muted">To {everyone ? "everyone" : "chosen people"} · {count} {count === 1 ? "person" : "people"}</p>
                              )}
                              <button type="submit" className="pn-send" disabled={sending || !title.trim() || !body.trim() || !count}>
                                    <Send size={18} /> {sending ? "Sending…" : `Send to ${count} ${count === 1 ? "person" : "people"}`}
                              </button>
                        </div>
                  </form>
            </div>
      )
}

export default SendNotification
