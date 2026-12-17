import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { ArchiveX, Check, Inbox, Mail, MessageCircle, Phone, RotateCcw, Search, Trash2, X } from "lucide-react"
import { base_url } from "../../../layout/Title"
import { confirmDialog } from "../../../Hook/confirmDialog";
import { safeHtml } from "../../../layout/safeHtml";
import { CONTACT_REASONS, reasonLabel } from "../../../component/Contact/contactReasons";
import "./Contact_management.css";

const api = async (path, options = {}) => {
      const res = await fetch(`${base_url}/contact/${path}`, {
            ...options,
            headers: { "content-type": "application/json", author: "bright_future_soft", Authorization: `Bearer ${localStorage.getItem("token")}` },
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data.success === false) throw new Error(data.message || "Request failed")
      return data.data
}

const formatDate = (value) => new Date(value).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true })
const ago = (value) => {
      const minutes = Math.max(0, Math.floor((Date.now() - new Date(value)) / 60000))
      if (minutes < 60) return minutes < 1 ? "Just now" : `${minutes} min ago`
      if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`
      if (minutes < 10080) return `${Math.floor(minutes / 1440)} d ago`
      return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
}
const plainText = (html) => new DOMParser().parseFromString(safeHtml(html || ""), "text/html").body.textContent.replace(/\s+/g, " ").trim()

// Everything a row or the dialog needs to know about one contact.
const describe = (c) => {
      const value = (c.email_or_phone || "").trim()
      const isEmail = value.includes("@")
      const digits = value.replace(/\D/g, "")
      return {
            value, isEmail,
            // Bangladeshi local numbers (01…) need the country code for WhatsApp.
            whatsapp: !isEmail && digits.length >= 10 ? `https://wa.me/${/^01\d{9}$/.test(digits) ? `88${digits}` : digits}` : null,
            done: c.status === "contacted",
            spam: c.status === "junk",
            reason: c.reason ? (c.reason_label || reasonLabel(c.reason)) : null,
            initial: c.full_name?.trim().charAt(0).toUpperCase() || "?",
            text: plainText(c.message),
      }
}

// Why an entry looks like it can be cleaned up, or null. Only a hint: nothing is removed by itself.
const junkReason = (info, repeats) => {
      if (/\b(test|testing|asdf|qwerty)\b/i.test(info.text)) return "Test entry"
      if (info.text.length < 10) return "Almost empty"
      if ((info.text.match(/https?:\/\//g) || []).length > 2) return "Many links"
      if (repeats) return "Sent again"
      return null
}

// Marks the searched words inside a piece of text.
const Mark = ({ text, query }) => {
      if (!query) return text
      const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig"))
      return parts.map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))
}

const Contact_management = () => {
      const [error, setError] = useState("")
      const [selectedId, setSelectedId] = useState(null)
      const [status, setStatus] = useState("all")
      const [reason, setReason] = useState("all")
      const [search, setSearch] = useState("")
      const navigate = useNavigate()
      const [checked, setChecked] = useState([])
      const searchBox = useRef(null)

      // "/" jumps to the search box from anywhere on the page.
      useEffect(() => {
            const slash = (e) => {
                  if (e.key !== "/" || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return
                  e.preventDefault()
                  searchBox.current?.focus()
            }
            window.addEventListener("keydown", slash)
            return () => window.removeEventListener("keydown", slash)
      }, [])

      useEffect(() => {
            const esc = (e) => { if (e.key === "Escape") setSelectedId(null) }
            window.addEventListener("keydown", esc)
            return () => window.removeEventListener("keydown", esc)
      }, [])

      const { data: contacts = [], refetch, isLoading, error: loadError } = useQuery({
            queryKey: ["contacts"],
            queryFn: async () => (await api("get-contacts")) || [],
      })

      // Open the dashboard mailbox with a reply to this contact already filled in.
      const replyByMail = (c) => {
            const quoted = plainText(c.message)
            navigate("/dashboard/mail", {
                  state: {
                        compose: {
                              to: c.email_or_phone,
                              subject: "Re: Your message to Bright Future Soft",
                              text: `\n\nOn ${formatDate(c.time_stamp)}, ${c.full_name} wrote:\n> ${quoted}`,
                        },
                  },
            })
      }

      const act = async (fn) => {
            setError("")
            try { await fn(); await refetch() } catch (e) { setError(e.message) }
      }
      const setContactStatus = (id, value) => api(`update-contact?contact_id=${id}`, { method: "PUT", body: JSON.stringify({ status: value }) })
      const toggleJunk = (c) => { setSelectedId(null); act(() => setContactStatus(c._id, c.info.spam ? "pending" : "junk")) }
      const toggleStatus = (c) => act(() => api(`update-contact?contact_id=${c._id}`, { method: "PUT", body: JSON.stringify({ status: c.status === "contacted" ? "pending" : "contacted" }) }))
      const remove = async (c) => {
            if (!(await confirmDialog({ title: "Delete this contact?", message: "The message and details are removed permanently.", confirmText: "Delete", tone: "danger" }))) return
            setSelectedId(null)
            act(() => api(`delete-contact?contact_id=${c._id}`, { method: "DELETE" }))
      }

      // Newest first; an older message from the same email or phone with the same text counts as a repeat.
      const seen = new Set()
      const rows = contacts
            .map((c) => ({ ...c, info: describe(c) }))
            .sort((a, b) => new Date(b.time_stamp) - new Date(a.time_stamp))
            .map((c) => {
                  const key = `${c.info.value.toLowerCase()}|${c.info.text.toLowerCase()}`
                  const repeats = seen.has(key)
                  seen.add(key)
                  return { ...c, junk: c.info.spam ? null : junkReason(c.info, repeats) }
            })
      // Junk is kept out of every other view.
      const inTab = (c, tab) => (tab === "junk" ? c.info.spam : !c.info.spam && (tab === "all" || (tab === "suggested" ? Boolean(c.junk) : (tab === "contacted") === c.info.done)))
      const q = search.trim().toLowerCase()
      const shown = rows.filter((c) =>
            inTab(c, status) &&
            (reason === "all" || c.reason === reason) &&
            (!q || `${c.full_name} ${c.info.value} ${c.info.text} ${c.info.reason || ""}`.toLowerCase().includes(q)))
      const selected = rows.find((c) => c._id === selectedId)
      const tabs = [["all", "All"], ["pending", "Waiting"], ["contacted", "Contacted"], ["suggested", "Suggested junk"], ["junk", "Junk"]].map(([id, label]) => [id, label, rows.filter((c) => inTab(c, id)).length])

      // Only rows that are on screen can be ticked, so a bulk delete never removes something out of sight.
      const picked = shown.filter((c) => checked.includes(c._id)).map((c) => c._id)
      const allPicked = shown.length > 0 && picked.length === shown.length
      const pick = (id) => setChecked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]))
      const removePicked = async () => {
            if (!(await confirmDialog({ title: `Delete ${picked.length} contact${picked.length > 1 ? "s" : ""}?`, message: "Their messages and details are removed permanently.", confirmText: `Delete ${picked.length}`, tone: "danger" }))) return
            await act(async () => { for (const id of picked) await api(`delete-contact?contact_id=${id}`, { method: "DELETE" }) })
            setChecked([])
      }

      const junkPicked = async () => {
            await act(async () => { for (const id of picked) await setContactStatus(id, status === "junk" ? "pending" : "junk") })
            setChecked([])
      }

      const actions = (c, labels) => (
            <>
                  {c.info.isEmail && <button type="button" className="cm-act cm-act-primary" onClick={() => replyByMail(c)} title="Reply by email" aria-label="Reply by email"><Mail size={15} />{labels && "Reply by email"}</button>}
                  {!c.info.isEmail && c.info.value && <a className="cm-act cm-act-primary" href={`tel:${c.info.value}`} title="Call" aria-label="Call"><Phone size={15} />{labels && "Call"}</a>}
                  {c.info.whatsapp && <a className="cm-act" href={c.info.whatsapp} target="_blank" rel="noopener noreferrer" title="Open in WhatsApp" aria-label="Open in WhatsApp"><MessageCircle size={15} />{labels && "WhatsApp"}</a>}
                  {labels && <button type="button" className="cm-act" onClick={() => toggleStatus(c)}>{c.info.done ? <RotateCcw size={15} /> : <Check size={15} />}{c.info.done ? "Move to waiting" : "Mark contacted"}</button>}
                  <button type="button" className="cm-act" onClick={() => toggleJunk(c)} title={c.info.spam ? "Not junk" : "Move to junk"} aria-label={c.info.spam ? "Not junk" : "Move to junk"}>{c.info.spam ? <RotateCcw size={15} /> : <ArchiveX size={15} />}{labels && (c.info.spam ? "Not junk" : "Move to junk")}</button>
                  <button type="button" className="cm-act cm-act-danger" onClick={() => remove(c)} title="Delete" aria-label="Delete"><Trash2 size={15} />{labels && "Delete"}</button>
            </>
      )

      return (
            <div className="cm">
                  <h1>Contact Messages</h1>

                  <div className="cm-tools">
                        <div className="cm-search">
                              <Search size={20} aria-hidden="true" />
                              <input ref={searchBox} value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setSearch("") }} placeholder="Search name, email, phone or message…" aria-label="Search contacts" />
                              {search ? (
                                    <>
                                          <span className="cm-count" role="status">{shown.length} found</span>
                                          <button type="button" onClick={() => { setSearch(""); searchBox.current.focus() }} aria-label="Clear search"><X size={16} /></button>
                                    </>
                              ) : <kbd>/</kbd>}
                        </div>
                        <select value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Filter by reason">
                              <option value="all">All reasons</option>
                              {CONTACT_REASONS.map((r) => <option key={r.id} value={r.id}>{r.label} ({contacts.filter((c) => c.reason === r.id).length})</option>)}
                        </select>
                  </div>

                  <div className="cm-bar">
                        <div className="cm-tabs">
                              {tabs.map(([id, label, count]) => <button key={id} type="button" aria-pressed={status === id} onClick={() => { setStatus(id); setChecked([]) }}>{label} <span>{count}</span></button>)}
                        </div>
                        {picked.length > 0 && (
                              <div className="cm-bulk">
                                    <button type="button" className="cm-act" onClick={junkPicked}>{status === "junk" ? <RotateCcw size={15} /> : <ArchiveX size={15} />}{status === "junk" ? "Not junk" : "Move to junk"} ({picked.length})</button>
                                    <button type="button" className="cm-act cm-act-danger" onClick={removePicked}><Trash2 size={15} />Delete ({picked.length})</button>
                              </div>
                        )}
                  </div>

                  {(error || loadError) && <p className="cm-error" role="alert">{error || loadError.message}</p>}

                  <div className="cm-table-wrap">
                        <table className="cm-table">
                              <thead>
                                    <tr>
                                          <th><input type="checkbox" checked={allPicked} onChange={() => setChecked(allPicked ? [] : shown.map((c) => c._id))} aria-label="Select all" /></th>
                                          <th>Name</th><th>Email / Phone</th><th>Reason</th><th>Message</th><th>Date</th><th>Status</th><th>Actions</th>
                                    </tr>
                              </thead>
                              <tbody>
                                    {shown.map((c) => (
                                          <tr key={c._id} className={checked.includes(c._id) ? "cm-picked" : ""}>
                                                <td><input type="checkbox" checked={checked.includes(c._id)} onChange={() => pick(c._id)} aria-label={`Select ${c.full_name}`} /></td>
                                                <td>
                                                      <button type="button" className="cm-name-btn" onClick={() => setSelectedId(c._id)}><Mark text={c.full_name || ""} query={q} /></button>
                                                      {c.junk && <span className="cm-junk">{c.junk}</span>}
                                                </td>
                                                <td className="cm-nowrap"><Mark text={c.info.value} query={q} /></td>
                                                <td className="cm-nowrap">{c.info.reason || <span className="cm-muted">—</span>}</td>
                                                <td><button type="button" className="cm-preview" onClick={() => setSelectedId(c._id)}><Mark text={c.info.text || "No message"} query={q} /></button></td>
                                                <td className="cm-nowrap cm-muted" title={formatDate(c.time_stamp)}>{ago(c.time_stamp)}</td>
                                                <td>
                                                      <select className={c.info.done ? "cm-status cm-status-ok" : "cm-status"} value={c.info.spam ? "junk" : c.info.done ? "contacted" : "pending"} onChange={(e) => act(() => setContactStatus(c._id, e.target.value))} aria-label={`Status of ${c.full_name}`}>
                                                            <option value="pending">Waiting</option>
                                                            <option value="contacted">Contacted</option>
                                                            <option value="junk">Junk</option>
                                                      </select>
                                                </td>
                                                <td><div className="cm-row-actions">{actions(c)}</div></td>
                                          </tr>
                                    ))}
                              </tbody>
                        </table>
                        {!shown.length && <div className="cm-empty"><Inbox size={32} aria-hidden="true" /><p>{isLoading ? "Loading…" : rows.length ? "Nothing matches." : "No messages yet."}</p></div>}
                  </div>

                  {selected && (
                        <div className="cm-overlay" onClick={() => setSelectedId(null)}>
                              <div className="cm-dialog" role="dialog" aria-modal="true" aria-labelledby="cm-title" onClick={(e) => e.stopPropagation()}>
                                    <header className="cm-head">
                                          <div className="cm-main">
                                                <h2 id="cm-title" className="cm-name">{selected.full_name}</h2>
                                                <p className="cm-muted">{selected.info.value} · {formatDate(selected.time_stamp)}{selected.info.reason ? ` · ${selected.info.reason}` : ""}</p>
                                          </div>
                                          <button type="button" className="cm-close" aria-label="Close" onClick={() => setSelectedId(null)}><X size={20} /></button>
                                    </header>
                                    <div className="cm-body">
                                          <div className="cm-message" dangerouslySetInnerHTML={{ __html: safeHtml(selected.message) }} />
                                    </div>
                                    <footer className="cm-foot">{actions(selected, true)}</footer>
                              </div>
                        </div>
                  )}
            </div>
      )
}

export default Contact_management
