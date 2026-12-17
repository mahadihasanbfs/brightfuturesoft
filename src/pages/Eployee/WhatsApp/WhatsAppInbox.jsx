import { Fragment, useEffect, useRef, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { base_url } from "../../../layout/Title"
import { confirmDialog } from "../../../Hook/confirmDialog"
import { Reply, SmilePlus, AlertCircle, Check, CheckCheck, Clock, Archive, ArchiveRestore, ArrowLeft, Copy, Download, FileText, Paperclip, X, LogOut, MapPin, MessageCircle, Play, Search, SendHorizontal, Users } from "lucide-react"
import VideoPlayer from "./VideoPlayer"
import VoiceMessage from "./VoiceMessage"
import VoiceRecorder from "./VoiceRecorder"
import "./WhatsAppInbox.css"

const call = async (path, { method = "GET", body, blob } = {}) => {
      const form = body instanceof FormData
      const res = await fetch(`${base_url}/whatsapp${path}`, {
            method,
            headers: { ...(form ? {} : { "content-type": "application/json" }), Authorization: `Bearer ${localStorage.getItem("token")}` },
            body: form ? body : body && JSON.stringify(body),
      })
      if (blob && res.ok) return res.blob()
      const json = await res.json().catch(() => ({}))
      if (!res.ok || json.success === false) throw new Error(json.message || "Request failed")
      return json.data
}

const clock = (d) => new Date(d).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: true })
const dayLabel = (d) => {
      const day = new Date(d)
      const ago = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000)
      if (ago === 0) return "Today"
      if (ago === 1) return "Yesterday"
      return day.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
}
const listTime = (d) => (dayLabel(d) === "Today" ? clock(d) : dayLabel(d) === "Yesterday" ? "Yesterday" : new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "2-digit" }))
const title = (chat) => chat.name || (chat.phone ? `+${chat.phone}` : "Unknown contact")

const PREVIEWS = { "[image]": "📷 Photo", "[video]": "🎥 Video", "[audio]": "🎤 Voice message", "[document]": "📄 Document", "[sticker]": "Sticker", "[location]": "📍 Location", "[contact]": "👤 Contact", "[poll]": "📊 Poll", "[reaction]": "Reaction", "[other]": "Message" }
const COLORS = ["#0a65b4", "#0f766e", "#7c3aed", "#b45309", "#be123c", "#15803d"]
const usePhoto = (jid) => useQuery({ queryKey: ["wa-photo", jid], queryFn: () => call(`/chats/${encodeURIComponent(jid)}/photo`), staleTime: 3600000, retry: false }).data?.url

const Avatar = ({ chat, large }) => {
      const url = usePhoto(chat._id)
      const [broken, setBroken] = useState(null)
      const name = title(chat)
      const color = COLORS[[...chat._id].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length]
      return (
            <span className={large ? "wa-avatar wa-avatar-lg" : "wa-avatar"} style={{ background: color }} aria-hidden="true">
                  {url && broken !== url
                        ? <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(url)} />
                        : chat.isGroup ? <Users size={large ? 48 : 18} /> : chat.name ? name.trim().charAt(0).toUpperCase() : "#"}
            </span>
      )
}

// Full-screen viewer for photos, profile pictures included.
const Lightbox = ({ src, name, video, onClose }) => {
      useEffect(() => {
            const esc = (e) => { if (e.key === "Escape") onClose() }
            window.addEventListener("keydown", esc)
            return () => window.removeEventListener("keydown", esc)
      }, [onClose])
      return (
            <div className="wa-lightbox" role="dialog" aria-modal="true" aria-label={name} onClick={onClose}>
                  <div className="wa-lightbox-bar" onClick={(e) => e.stopPropagation()}>
                        <span className="wa-grow wa-clip">{name}</span>
                        <a href={src} download={name} target="_blank" rel="noreferrer" aria-label="Download"><Download size={20} /></a>
                        <button type="button" onClick={onClose} aria-label="Close"><X size={22} /></button>
                  </div>
                  {video
                        ? <VideoPlayer src={src} name={name} />
                        : <img src={src} alt={name} referrerPolicy="no-referrer" onClick={(e) => e.stopPropagation()} />}
            </div>
      )
}

const URL_SPLIT = /(https?:\/\/[^\s<>"']+)/gi
const Linked = ({ text }) => text.split(URL_SPLIT).map((part, i) => (i % 2 ? <a key={i} className="wa-url" href={part} target="_blank" rel="noopener noreferrer">{part}</a> : part))
const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, "") } catch { return url } }

// Social-style card for any link. Falls back to the preview WhatsApp sent, if the site gives nothing.
const LinkCard = ({ url, fallback }) => {
      const { data } = useQuery({ queryKey: ["wa-link", url], queryFn: () => call(`/link-preview?url=${encodeURIComponent(url)}`), staleTime: Infinity, retry: false })
      const [broken, setBroken] = useState(false)
      const thumb = fallback?.thumb ? `data:image/jpeg;base64,${fallback.thumb}` : ""
      const image = (!broken && data?.image) || thumb
      const heading = data?.title || fallback?.title
      const description = data?.description || fallback?.description
      if (!heading && !image) return null
      return (
            <a className="wa-preview" href={url} target="_blank" rel="noopener noreferrer">
                  {image && <img src={image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />}
                  <span>
                        <span className="wa-site">{data?.site || host(url)}</span>
                        {heading && <strong className="wa-two">{heading}</strong>}
                        {description && <span className="wa-muted wa-two">{description}</span>}
                  </span>
            </a>
      )
}

const ContactCard = ({ contact }) => {
      const [copied, setCopied] = useState("")
      const copy = async (phone) => { await navigator.clipboard.writeText(phone); setCopied(phone) }
      return (
            <div className="wa-contact">
                  <div className="wa-contact-head">
                        <span className="wa-avatar" aria-hidden="true">{contact.name.charAt(0).toUpperCase()}</span>
                        <strong>{contact.name}</strong>
                  </div>
                  {contact.phones.map((phone) => (
                        <div key={phone} className="wa-contact-row">
                              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a>
                              <button type="button" onClick={() => copy(phone)} aria-label={`Copy ${phone}`}>{copied === phone ? "Copied" : <Copy size={15} />}</button>
                        </div>
                  ))}
            </div>
      )
}

// Files are fetched only when asked for, with the sign-in token.
const length = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`

// Width and aspect from the file itself, kept within a comfortable height.
const shape = ({ width, height }) => {
      const ratio = width && height ? Math.min(Math.max(width / height, 0.56), 1.9) : 4 / 3
      return { aspectRatio: ratio, width: Math.round(Math.min(360, 420 * ratio)) }
}

// Photo or video tile: the poster shows at once, the full file is fetched only when opened.
const Visual = ({ m, onView }) => {
      const video = m.type === "video"
      const box = useRef(null)
      const [seen, setSeen] = useState(false)
      const [url, setUrl] = useState(null)
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState("")
      useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
      useEffect(() => {
            const watch = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { watch.disconnect(); setSeen(true) } }, { rootMargin: "200px" })
            watch.observe(box.current)
            return () => watch.disconnect()
      }, [])
      const made = useQuery({ queryKey: ["wa-thumb", m._id], queryFn: () => call(`/thumb/${m._id}`), enabled: seen && !m.poster, staleTime: 30000, retry: false, refetchInterval: (q) => (q.state.data && !q.state.data.poster && q.state.dataUpdateCount < 4 ? 8000 : false) })
      const poster = m.poster || made.data?.poster
      const image = poster || m.blur
      const name = video ? "video.mp4" : "photo.jpg"
      const open = async () => {
            if (url) return onView({ src: url, name, video })
            setBusy(true)
            setError("")
            try {
                  const href = URL.createObjectURL(await call(`/media/${m._id}`, { blob: true }))
                  setUrl(href)
                  onView({ src: href, name, video })
            } catch (e) { setError(e.message) }
            setBusy(false)
      }
      return (
            <>
                  <button ref={box} type="button" className="wa-video" style={shape(m)} onClick={open} disabled={busy} aria-label={video ? "Play video" : "Open photo"}>
                        {image && <img src={`data:image/jpeg;base64,${image}`} alt="" className={poster ? "" : "wa-blur"} />}
                        {!image && <span className="wa-noimg">{made.isFetching ? "Loading preview…" : video ? "Video" : "Photo"}</span>}
                        {(video || busy) && <span className="wa-play">{busy ? <span className="wa-spin" /> : <Play size={26} fill="currentColor" />}</span>}
                        {video && (
                              <span className="wa-video-info">
                                    {Math.min(m.width, m.height) >= 720 && <span className="wa-hd">HD</span>}
                                    {m.seconds > 0 && <span>{length(m.seconds)}</span>}
                              </span>
                        )}
                  </button>
                  {error && <p className="wa-error">{error}</p>}
            </>
      )
}

const Media = ({ m }) => {
      const [url, setUrl] = useState(null)
      const [error, setError] = useState("")
      const [busy, setBusy] = useState(false)
      const button = useRef(null)
      const picture = m.type === "sticker"
      useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
      const load = async () => {
            setBusy(true)
            setError("")
            try {
                  const blob = await call(`/media/${m._id}`, { blob: true })
                  const href = URL.createObjectURL(blob)
                  if (m.type === "document") {
                        const a = Object.assign(document.createElement("a"), { href, download: m.fileName })
                        a.click()
                        setTimeout(() => URL.revokeObjectURL(href), 1000)
                  } else setUrl(href)
            } catch (e) { setError(e.message) }
            setBusy(false)
      }
      // Photos and stickers load by themselves once they are on screen.
      useEffect(() => {
            if (!picture || !button.current) return undefined
            const seen = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { seen.disconnect(); load() } })
            seen.observe(button.current)
            return () => seen.disconnect()
            // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [])
      if (url && m.type === "sticker") return <img src={url} alt="Sticker" className="wa-media wa-sticker" />
      return (
            <>
                  <button ref={button} type="button" className={picture ? "wa-file wa-placeholder" : "wa-file"} onClick={load} disabled={busy}>
                        {m.type === "document" ? <Download size={18} /> : <Play size={18} />}
                        <span>{busy ? "Loading…" : m.type === "document" ? m.fileName : "Show sticker"}</span>
                  </button>
                  {error && <p className="wa-error">{error}</p>}
            </>
      )
}

const TICKS = [[AlertCircle, "Not sent"], [Clock, "Sending"], [Check, "Sent"], [CheckCheck, "Delivered"], [CheckCheck, "Seen"], [CheckCheck, "Played"]]
const Ticks = ({ m, group, self }) => {
      // Messages synced from the phone carry no status: they did reach WhatsApp, so they show as sent.
      // "Message yourself" never gets a read receipt; WhatsApp shows it as seen, so we do too.
      const status = self && m.status !== 0 && m.status !== 1 ? 4 : m.status ?? 2
      const [Icon, label] = TICKS[status] || TICKS[2]
      const readers = m.readBy?.length || 0
      const text = group && readers ? `Seen by ${readers}` : label
      return (
            <span className={`wa-ticks ${status >= 4 || readers ? "wa-seen" : ""} ${status === 0 ? "wa-failed" : ""}`} title={text}>
                  <Icon size={15} aria-label={text} />
            </span>
      )
}

const Body = ({ m, onView }) => {
      const url = m.link?.url || (m.type !== "contact" && m.text?.match(URL_SPLIT)?.[0])
      return (
      <>
            {(m.type === "image" || m.type === "video") && <Visual m={m} onView={onView} />}
            {["document", "sticker"].includes(m.type) && <Media m={m} />}
            {m.type === "audio" && <VoiceMessage m={m} fetchFile={() => call(`/media/${m._id}`, { blob: true })} />}
            {m.type === "location" && <a className="wa-link" href={`https://maps.google.com/?q=${m.lat},${m.lng}`} target="_blank" rel="noreferrer"><MapPin size={16} /> Open location</a>}
            {m.type === "contact" && (m.contacts
                  ? m.contacts.map((c, i) => <ContactCard key={i} contact={c} />)
                  : <ContactCard contact={{ name: m.text || "Contact", phones: [] }} />)}
            {m.type === "reaction" && <span className="wa-muted">Reacted </span>}
            {m.type === "other" && <span className="wa-muted">Unsupported message. Open it on the phone.</span>}
            {url && <LinkCard url={url} fallback={m.link} />}
            {m.text && !(m.type === "contact") && <p className="wa-text"><Linked text={m.text} /></p>}
      </>
      )
}

const Members = ({ jid }) => {
      const [search, setSearch] = useState("")
      const [all, setAll] = useState(false)
      const { data: list = [], isLoading, error } = useQuery({ queryKey: ["wa-members", jid], queryFn: () => call(`/chats/${encodeURIComponent(jid)}/members`), staleTime: 300000, retry: false })
      const found = list.filter((p) => `${p.name} ${p.phone || ""}`.toLowerCase().includes(search.toLowerCase()))
      return (
            <>
                  <p className="wa-section">Members{list.length ? ` · ${list.length}` : ""}</p>
                  {isLoading && <p className="wa-muted">Loading…</p>}
                  {error && <p className="wa-error">{error.message}</p>}
                  {list.length > 10 && <input className="wa-member-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search members" aria-label="Search members" />}
                  <ul>
                        {(all ? found : found.slice(0, 20)).map((p) => (
                              <li key={p.id} className="wa-member">
                                    <Avatar chat={{ _id: p.id, name: p.name, phone: p.phone }} />
                                    <span className="wa-grow">
                                          <strong className="wa-clip">{p.name || (p.phone ? `+${p.phone}` : "Unknown member")}</strong>
                                          {p.name && p.phone && <span className="wa-muted wa-clip">+{p.phone}</span>}
                                    </span>
                                    {p.admin && <span className="wa-admin">Admin</span>}
                              </li>
                        ))}
                  </ul>
                  {!all && found.length > 20 && <button type="button" className="wa-btn" onClick={() => setAll(true)}>Show all {found.length}</button>}
            </>
      )
}

const EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏"]
const LABELS = { image: "📷 Photo", video: "🎥 Video", audio: "🎤 Voice message", document: "📄 Document", sticker: "Sticker", location: "📍 Location", contact: "👤 Contact", poll: "📊 Poll" }
const snippet = (m) => m.text || LABELS[m.type] || "Message"

const Quoted = ({ quoted, messages }) => {
      const target = messages.find((m) => m.id === quoted.id)
      const who = target?.fromMe ? "You" : target?.sender || "Reply to"
      return (
            <button type="button" className="wa-quoted" onClick={() => document.getElementById(`wa-${quoted.id}`)?.scrollIntoView({ block: "center", behavior: "smooth" })}>
                  <strong>{who}</strong>
                  <span className="wa-clip">{snippet(quoted)}</span>
            </button>
      )
}

const Reactions = ({ list, onMine }) => {
      const counts = list.reduce((map, r) => map.set(r.emoji, (map.get(r.emoji) || 0) + 1), new Map())
      const mine = list.find((r) => r.by === "me")
      return (
            <button type="button" className={mine ? "wa-reactions wa-reacted" : "wa-reactions"} onClick={mine ? onMine : undefined} title={mine ? "Remove your reaction" : "Reactions"}>
                  {[...counts.keys()].join("")}{list.length > 1 && <span>{list.length}</span>}
            </button>
      )
}

// Reply and react buttons beside a bubble.
const Actions = ({ open, mine, onToggle, onReply, onReact }) => (
      <div className={open ? "wa-actions wa-actions-open" : "wa-actions"}>
            <button type="button" onClick={onReply} aria-label="Reply" title="Reply"><Reply size={16} /></button>
            <button type="button" onClick={onToggle} aria-label="React" aria-expanded={open} title="React"><SmilePlus size={16} /></button>
            {open && (
                  <div className="wa-emojis">
                        {EMOJIS.map((e) => <button key={e} type="button" className={mine === e ? "wa-picked" : ""} onClick={() => onReact(mine === e ? "" : e)} aria-label={`React ${e}`}>{e}</button>)}
                  </div>
            )}
      </div>
)

// A short piece of the message around the match, with the match highlighted.
const Excerpt = ({ text, query }) => {
      const at = text.toLowerCase().indexOf(query.toLowerCase())
      if (at < 0) return text
      const start = Math.max(0, at - 24)
      return <>{start > 0 && "…"}{text.slice(start, at)}<mark>{text.slice(at, at + query.length)}</mark>{text.slice(at + query.length, at + query.length + 60)}</>
}

// Right-hand panel: large profile photo, number, and what was shared in the chat.
const Profile = ({ chat, onClose, onView, onArchive }) => {
      const photo = usePhoto(chat._id)
      const { data: items = [] } = useQuery({ queryKey: ["wa-shared", chat._id], queryFn: () => call(`/chats/${encodeURIComponent(chat._id)}/shared`) })
      const media = items.filter((m) => m.type === "image" || m.type === "video")
      const docs = items.filter((m) => m.type === "document")
      const links = [...new Set(items.flatMap((m) => m.text?.match(URL_SPLIT) || []))]
      return (
            <aside className="wa-profile">
                  <div className="wa-profile-head"><strong>{chat.isGroup ? "Group info" : "Contact info"}</strong><button type="button" onClick={onClose} aria-label="Close profile"><X size={20} /></button></div>
                  <div className="wa-profile-body">
                        <div className="wa-profile-top">
                              {photo
                                    ? <button type="button" className="wa-zoom" onClick={() => onView({ src: photo, name: title(chat) })} aria-label="View profile photo"><Avatar chat={chat} large /></button>
                                    : <Avatar chat={chat} large />}
                              <h2>{title(chat)}</h2>
                              {chat.phone && <p className="wa-muted">+{chat.phone}</p>}
                              <button type="button" className="wa-btn" onClick={onArchive}>{chat.archived ? <><ArchiveRestore size={16} /> Unarchive</> : <><Archive size={16} /> Archive chat</>}</button>
                        </div>
                        {chat.isGroup && <Members jid={chat._id} />}
                        <p className="wa-section">Photos and videos · {media.length}</p>
                        {media.length ? <div className="wa-grid">{media.map((m) => <div key={m._id}><Visual m={m} onView={onView} /></div>)}</div> : <p className="wa-muted">None yet</p>}
                        <p className="wa-section">Documents · {docs.length}</p>
                        {docs.length ? docs.map((m) => <div key={m._id}><Media m={m} /></div>) : <p className="wa-muted">None yet</p>}
                        <p className="wa-section">Links · {links.length}</p>
                        {links.length ? links.map((u) => <a key={u} className="wa-url wa-clip" href={u} target="_blank" rel="noopener noreferrer">{u}</a>) : <p className="wa-muted">None yet</p>}
                  </div>
            </aside>
      )
}

const WhatsAppInbox = () => {
      const qc = useQueryClient()
      const [jid, setJid] = useState(null)
      const [search, setSearch] = useState("")
      const [filter, setFilter] = useState("all")
      const jump = useRef(null) // message to scroll to after opening a search result
      const [draft, setDraft] = useState("")
      const [error, setError] = useState("")
      const [busy, setBusy] = useState(false)
      const end = useRef(null)
      const picker = useRef(null)
      const [file, setFile] = useState(null)
      const [preview, setPreview] = useState("")
      const [viewing, setViewing] = useState(null)
      const [profile, setProfile] = useState(false)
      const [replying, setReplying] = useState(null)
      const [picking, setPicking] = useState(null)
      const input = useRef(null)
      const [limit, setLimit] = useState(200)
      const [loadingOlder, setLoadingOlder] = useState(false)

      const status = useQuery({ queryKey: ["wa-status"], queryFn: () => call("/status"), refetchInterval: 3000 })
      const { data: chats = [] } = useQuery({ queryKey: ["wa-chats"], queryFn: () => call("/chats"), refetchInterval: 5000 })
      const { data: messages = [] } = useQuery({ queryKey: ["wa-messages", jid, limit], queryFn: () => call(`/chats/${encodeURIComponent(jid)}/messages?limit=${limit}`), enabled: Boolean(jid), refetchInterval: 4000, placeholderData: (previous, query) => (query?.queryKey[1] === jid ? previous : undefined) })

      const term = search.trim()
      const found = useQuery({ queryKey: ["wa-search", term], queryFn: () => call(`/search?q=${encodeURIComponent(term)}`), enabled: term.length >= 2, staleTime: 5000, retry: false })

      // Once the chat is loaded, bring the searched message into view and flash it.
      useEffect(() => {
            if (!jump.current || !messages.some((m) => m.id === jump.current)) return
            const el = document.getElementById(`wa-${jump.current}`)
            if (!el) return
            el.scrollIntoView({ block: "center" })
            el.classList.add("wa-flash")
            setTimeout(() => el.classList.remove("wa-flash"), 2000)
            jump.current = null
      }, [messages])

      const last = messages.at(-1)?._id
      useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }) }, [last, jid])

      const run = async (fn) => {
            setError("")
            setBusy(true)
            try { await fn() } catch (e) { setError(e.message) }
            setBusy(false)
      }
      const connect = () => run(async () => { await call("/connect", { method: "POST" }); await status.refetch() })
      const logout = async () => {
            if (!(await confirmDialog({ title: "Disconnect WhatsApp?", message: "Everyone loses the inbox until the number is linked again. Chats shown here are cleared.", confirmText: "Disconnect", tone: "danger" }))) return
            run(async () => { await call("/logout", { method: "POST" }); await status.refetch() })
      }
      const choose = (next) => {
            if (preview) URL.revokeObjectURL(preview)
            if (next && next.size > 2000 * 1024 * 1024) { setError("File is larger than 2 GB, the WhatsApp limit"); next = null }
            else setError("")
            setFile(next || null)
            setPreview(next && /^(image|video)\//.test(next.type) ? URL.createObjectURL(next) : "")
            if (picker.current) picker.current.value = ""
      }
      const sendVoice = (blob) => run(async () => {
            const body = new FormData()
            body.append("voice", "1")
            if (replying) body.append("replyTo", replying._id)
            body.append("file", blob, "voice")
            await call(`/chats/${encodeURIComponent(jid)}/messages`, { method: "POST", body })
            setReplying(null)
            await qc.invalidateQueries({ queryKey: ["wa-messages", jid] })
      })
      const openChat = (id) => { choose(null); setJid(id); setDraft(""); setProfile(false); setReplying(null); setPicking(null); setLimit(200) }
      const older = async () => {
            setLoadingOlder(true)
            // Show what the server already holds first; when that runs out, ask the phone.
            if (messages.length < limit) {
                  await run(async () => {
                        await call(`/chats/${encodeURIComponent(jid)}/older`, { method: "POST" })
                        await new Promise((resolve) => setTimeout(resolve, 5000))
                  })
            }
            setLimit((n) => n + 200)
            await qc.invalidateQueries({ queryKey: ["wa-messages", jid] })
            setLoadingOlder(false)
      }
      const openResult = (r) => {
            openChat(r.jid)
            setLimit(5000)
            jump.current = r.id
      }
      const reply = (m) => { setReplying(m); setPicking(null); input.current?.focus() }
      const react = (m, emoji) => {
            setPicking(null)
            run(async () => {
                  await call(`/chats/${encodeURIComponent(jid)}/messages/${m._id}/reaction`, { method: "PUT", body: { emoji } })
                  await qc.invalidateQueries({ queryKey: ["wa-messages", jid] })
            })
      }
      const archive = (c) => run(async () => {
            await call(`/chats/${encodeURIComponent(c._id)}`, { method: "PATCH", body: { archived: !c.archived } })
            await qc.invalidateQueries({ queryKey: ["wa-chats"] })
      })
      const send = (e) => {
            e.preventDefault()
            if ((!draft.trim() && !file) || busy || !connected) return
            run(async () => {
                  let body = { text: draft, replyTo: replying?._id }
                  if (file) {
                        body = new FormData()
                        body.append("text", draft)
                        body.append("file", file)
                        if (replying) body.append("replyTo", replying._id)
                  }
                  await call(`/chats/${encodeURIComponent(jid)}/messages`, { method: "POST", body })
                  setDraft("")
                  setReplying(null)
                  choose(null)
                  await qc.invalidateQueries({ queryKey: ["wa-messages", jid] })
            })
      }

      if (status.isLoading) return <main className="wa"><p className="wa-empty">Loading…</p></main>
      if (status.error) return <main className="wa"><p className="wa-empty wa-error">{status.error.message}</p></main>

      const { enabled, state, number, admin, qr } = status.data
      const connected = state === "connected"
      const chat = chats.find((c) => c._id === jid)
      const isSelf = (c) => Boolean(number) && !c.isGroup && c.phone === number
      const active = chats.filter((c) => !c.archived)
      const unreadChats = active.filter((c) => c.unread > 0).length
      const archivedCount = chats.length - active.length
      const shown = chats
            .filter((c) => (filter === "archived" ? c.archived : !c.archived && (filter === "all" || (filter === "unread" ? c.unread > 0 : c.isGroup))))
            .filter((c) => `${title(c)} ${c.phone || ""}`.toLowerCase().includes(search.toLowerCase()))

      return (
            <main className="wa">
                  <header className="wa-bar">
                        <span className="wa-logo" aria-hidden="true"><MessageCircle size={22} /></span>
                        <div className="wa-grow">
                              <h1>WhatsApp</h1>
                              <p className="wa-muted"><span className={connected ? "wa-dot wa-on" : "wa-dot"} />{connected ? `Connected · +${number}` : state === "connecting" ? "Connecting…" : "Not connected"}</p>
                        </div>
                        {admin && enabled && connected && <button type="button" className="wa-btn wa-logout" onClick={logout} disabled={busy} aria-label="Disconnect"><LogOut size={16} /> <span>Disconnect</span></button>}
                  </header>

                  {error && <p className="wa-error" role="alert">{error}</p>}

                  {!connected && (
                        <section className="wa-card">
                              {!enabled ? <p>WhatsApp is not enabled on this server.</p>
                                    : !admin ? <p>Ask the CEO or a manager to link the company number.</p>
                                          : qr ? (
                                                <div className="wa-link-device">
                                                      <img src={qr} alt="WhatsApp QR code" width="240" height="240" />
                                                      <ol>
                                                            <li>Open WhatsApp on the company phone.</li>
                                                            <li>Go to <strong>Linked devices</strong>.</li>
                                                            <li>Tap <strong>Link a device</strong> and scan this code.</li>
                                                      </ol>
                                                </div>
                                          ) : <button type="button" className="wa-btn wa-primary" onClick={connect} disabled={busy || state === "connecting"}>{state === "connecting" ? "Connecting…" : "Connect WhatsApp"}</button>}
                        </section>
                  )}

                  {(connected || chats.length > 0) && (
                        <div className={`wa-panes ${jid ? "wa-open" : ""} ${chat && profile ? "wa-with-profile" : ""}`}>
                              <aside className="wa-list">
                                    <label className="wa-search">
                                          <Search size={16} aria-hidden="true" />
                                          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, number or message" aria-label="Search chats" />
                                    </label>
                                    <div className="wa-tabs">
                                          {[["all", "All"], ["unread", unreadChats ? `Unread ${unreadChats}` : "Unread"], ["groups", "Groups"], ["archived", archivedCount ? `Archived ${archivedCount}` : "Archived"]].map(([id, label]) => (
                                                <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>
                                          ))}
                                    </div>
                                    <ul>
                                          {term.length >= 2 && shown.length > 0 && <li className="wa-group-label">Chats</li>}
                                          {shown.map((c) => (
                                                <li key={c._id}>
                                                      <button type="button" className={c._id === jid ? "wa-chat wa-active" : "wa-chat"} onClick={() => openChat(c._id)}>
                                                            <Avatar chat={c} />
                                                            <span className="wa-grow">
                                                                  <span className="wa-row"><strong className="wa-clip">{title(c)}</strong>{c.lastAt && <span className={c.unread > 0 ? "wa-when wa-new" : "wa-when"}>{listTime(c.lastAt)}</span>}</span>
                                                                  <span className="wa-row"><span className="wa-muted wa-clip">{c.last?.fromMe && <Ticks m={c.last} group={c.isGroup} self={isSelf(c)} />} {PREVIEWS[c.preview] || c.preview}</span>{c.unread > 0 && <span className="wa-badge">{c.unread}</span>}</span>
                                                            </span>
                                                      </button>
                                                </li>
                                          ))}
                                          {term.length >= 2 && (
                                                <>
                                                      <li className="wa-group-label">Messages{found.data ? ` · ${found.data.length}` : ""}</li>
                                                      {found.data?.map((r) => {
                                                            const c = chats.find((x) => x._id === r.jid)
                                                            return (
                                                                  <li key={r._id}>
                                                                        <button type="button" className="wa-chat" onClick={() => openResult(r)}>
                                                                              <span className="wa-grow">
                                                                                    <span className="wa-row"><strong className="wa-clip">{c ? title(c) : "Chat"}</strong><span className="wa-when">{listTime(r.at)}</span></span>
                                                                                    <span className="wa-muted wa-two">{r.fromMe ? "You: " : r.sender ? `${r.sender}: ` : ""}<Excerpt text={r.text} query={term} /></span>
                                                                              </span>
                                                                        </button>
                                                                  </li>
                                                            )
                                                      })}
                                                      {found.data?.length === 0 && <li className="wa-empty">No messages found</li>}
                                                      {found.error && <li className="wa-empty">Message search starts after the server is restarted.</li>}
                                                </>
                                          )}
                                          {!shown.length && term.length < 2 && <li className="wa-empty">{chats.length ? "No matching chats" : "Messages appear here as they arrive. They are not saved."}</li>}
                                    </ul>
                              </aside>

                              <section className="wa-thread">
                                    {!chat ? (
                                          <div className="wa-placeholder-pane">
                                                <MessageCircle size={44} aria-hidden="true" />
                                                <p>Select a chat to read and reply</p>
                                          </div>
                                    ) : (
                                          <>
                                                <div className="wa-thread-head">
                                                      <button type="button" className="wa-back" onClick={() => setJid(null)} aria-label="Back to chats"><ArrowLeft size={20} /></button>
                                                      <button type="button" className="wa-who" onClick={() => setProfile((v) => !v)} aria-expanded={profile}>
                                                            <Avatar chat={chat} />
                                                            <span className="wa-grow">
                                                                  <strong className="wa-clip">{title(chat)}</strong>
                                                                  <span className="wa-muted wa-clip">{[chat.isGroup ? "Group" : chat.phone && `+${chat.phone}`, "view profile"].filter(Boolean).join(" · ")}</span>
                                                            </span>
                                                      </button>
                                                      <button type="button" className="wa-icon" onClick={() => archive(chat)} disabled={busy} aria-label={chat.archived ? "Unarchive chat" : "Archive chat"} title={chat.archived ? "Unarchive" : "Archive"}>{chat.archived ? <ArchiveRestore size={20} /> : <Archive size={20} />}</button>
                                                </div>
                                                <div className="wa-messages">
                                                      {messages.length > 0 && <button type="button" className="wa-older" onClick={older} disabled={loadingOlder}>{loadingOlder ? "Loading…" : "Load older messages"}</button>}
                                                      {messages.map((m, i) => {
                                                            const before = messages[i - 1]
                                                            const newDay = !before || dayLabel(before.at) !== dayLabel(m.at)
                                                            // A run of messages from one person shows the tail and name only once.
                                                            const first = newDay || before.fromMe !== m.fromMe || before.sender !== m.sender || before.participant !== m.participant
                                                            const visual = m.type === "image" || m.type === "video"
                                                            const classes = ["wa-msg", m.reactions?.length && "wa-has-reaction", m.fromMe && "wa-mine", first && "wa-first", visual && "wa-has-media", visual && !m.text && "wa-bare"].filter(Boolean).join(" ")
                                                            return (
                                                                  <Fragment key={m._id}>
                                                                        {newDay && <p className="wa-day">{dayLabel(m.at)}</p>}
                                                                        <div id={`wa-${m.id}`} tabIndex={-1} className={classes} onDoubleClick={() => reply(m)}>
                                                                              {chat.isGroup && !m.fromMe && first && m.sender && <p className="wa-sender">{m.sender}</p>}
                                                                              {m.quoted && <Quoted quoted={m.quoted} messages={messages} />}
                                                                              <Body m={m} onView={setViewing} />
                                                                              <span className="wa-time">{m.sentBy ? `${m.sentBy} · ` : ""}{clock(m.at)}{m.fromMe && <Ticks m={m} group={chat.isGroup} self={isSelf(chat)} />}</span>
                                                                              {m.reactions?.length > 0 && <Reactions list={m.reactions} onMine={() => react(m, "")} />}
                                                                              <Actions open={picking === m._id} mine={m.reactions?.find((r) => r.by === "me")?.emoji} onToggle={() => setPicking(picking === m._id ? null : m._id)} onReply={() => reply(m)} onReact={(e) => react(m, e)} />
                                                                        </div>
                                                                  </Fragment>
                                                            )
                                                      })}
                                                      <div ref={end} />
                                                </div>
                                                {replying && (
                                                      <div className="wa-replying">
                                                            <span className="wa-grow"><strong className="wa-clip">Replying to {replying.fromMe ? "yourself" : replying.sender || title(chat)}</strong><span className="wa-muted wa-clip">{snippet(replying)}</span></span>
                                                            <button type="button" className="wa-icon" onClick={() => setReplying(null)} aria-label="Cancel reply"><X size={18} /></button>
                                                      </div>
                                                )}
                                                {file && (
                                                      <div className="wa-attach">
                                                            {preview ? (file.type.startsWith("video/") ? <video src={preview} controls /> : <img src={preview} alt="" />) : <FileText size={36} />}
                                                            <span className="wa-grow"><span className="wa-clip">{file.name}</span><span className="wa-muted">{(file.size / 1048576).toFixed(2)} MB{busy ? " · Sending, please wait…" : ""}</span></span>
                                                            <button type="button" className="wa-icon" onClick={() => choose(null)} aria-label="Remove file"><X size={20} /></button>
                                                      </div>
                                                )}
                                                <form className="wa-compose" onSubmit={send}>
                                                      <input ref={picker} type="file" hidden accept="image/*,video/mp4,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.txt,.csv" onChange={(e) => choose(e.target.files[0])} />
                                                      <button type="button" className="wa-icon" onClick={() => picker.current.click()} aria-label="Attach photo, video or file" title="Attach"><Paperclip size={20} /></button>
                                                      <textarea
                                                            ref={input}
                                                            rows={1}
                                                            value={draft}
                                                            onChange={(e) => setDraft(e.target.value)}
                                                            onKeyDown={(e) => { if (e.key === "Escape") setReplying(null); if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) send(e) }}
                                                            placeholder="Type a message"
                                                            title="Shift + Enter for a new line"
                                                            aria-label="Message"
                                                            maxLength={4000}
                                                      />
                                                      {draft.trim() || file
                                                            ? <button type="submit" className="wa-send" aria-label="Send" disabled={busy || !connected}><SendHorizontal size={20} /></button>
                                                            : <VoiceRecorder key={jid} disabled={busy || !connected} onSend={sendVoice} onError={setError} />}
                                                </form>
                                          </>
                                    )}
                              </section>

                              {chat && profile && <Profile key={chat._id} chat={chat} onClose={() => setProfile(false)} onView={setViewing} onArchive={() => archive(chat)} />}
                        </div>
                  )}
                  {viewing && <Lightbox {...viewing} onClose={() => setViewing(null)} />}
            </main>
      )
}

export default WhatsAppInbox
