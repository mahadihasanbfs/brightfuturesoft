import { useEffect, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useSearchParams } from "react-router-dom"
import { FaFacebook, FaInstagram, FaLinkedin } from "react-icons/fa"
import { FiCheck, FiCopy, FiClock, FiExternalLink, FiSend } from "react-icons/fi"
import { FaThreads, FaXTwitter } from "react-icons/fa6"
import { base_url } from "../../../layout/Title"
import { confirmDialog } from "../../../Hook/confirmDialog"
import PostEditor from "./PostEditor"
import SchedulePicker from "./SchedulePicker"
import MediaPicker from "./MediaPicker"
import { clock } from "./clock"

const ICONS = { facebook: FaFacebook, instagram: FaInstagram, threads: FaThreads, linkedin: FaLinkedin, x: FaXTwitter }

const api = async (path, { method = "GET", body, form } = {}) => {
      const res = await fetch(`${base_url}/social${path}`, {
            method,
            headers: { ...(form ? {} : { "content-type": "application/json" }), Authorization: `Bearer ${localStorage.getItem("token")}` },
            body: form || (body === undefined ? undefined : JSON.stringify(body)),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || json.success === false) throw new Error(json.message || "Request failed")
      return json.data
}

// Same counting as the server (Modules/social_helpers.js).
// X counts every link as 23, and an emoji or a Chinese, Japanese or Korean character as 2.
const x_length = (text) => {
      let total = 0;
      for (const { segment } of new Intl.Segmenter().segment(text.replace(/https?:\/\/\S+/g, "x".repeat(23)))) {
            if (/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(segment)) total += 2;
            // eslint-disable-next-line no-control-regex
            else for (const c of segment) total += /[\u0000-\u10FF\u2000-\u200D\u2010-\u201F\u2032-\u2037]/.test(c) ? 1 : 2;
      }
      return total;
};
const lengthFor = (platform, text) => (platform === "x" ? x_length(text) : [...text].length)

// One block per developer app, with where to create it.
// First file of a sent post, with a count of the rest. Older posts stored one imageUrl or videoUrl.
const Thumb = ({ post }) => {
      const list = post.media || (post.videoUrl ? [{ type: "video", url: post.videoUrl }] : post.imageUrl ? [{ type: "image", url: post.imageUrl }] : [])
      if (!list.length) return null
      return (
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg">
                  {list[0].type === "video" ? <video src={list[0].url} muted preload="metadata" className="h-full w-full object-cover" /> : <img src={list[0].url} alt="" className="h-full w-full object-cover" />}
                  {list.length > 1 && <span className="absolute bottom-0 right-0 rounded-tl-md px-1.5 text-xs" style={{ background: "rgba(0,0,0,.65)", color: "#fff" }}>+{list.length - 1}</span>}
            </div>
      )
}

// Longest video each page accepts, in seconds.
const VIDEO_SECONDS = { x: 140, threads: 300, instagram: 900, linkedin: 1800 }

const APPS = [
      { provider: "meta", title: "Facebook + Instagram", site: "https://developers.facebook.com/apps", keys: [["META_APP_ID", "App ID"], ["META_APP_SECRET", "App secret"], ["FACEBOOK_PAGE_ID", "Page ID (only if you manage several pages)"]] },
      { provider: "threads", title: "Threads", site: "https://developers.facebook.com/apps", keys: [["THREADS_APP_ID", "Threads app ID"], ["THREADS_APP_SECRET", "Threads app secret"]] },
      { provider: "linkedin", title: "LinkedIn", site: "https://www.linkedin.com/developers/apps", keys: [["LINKEDIN_CLIENT_ID", "Client ID"], ["LINKEDIN_CLIENT_SECRET", "Client secret"], ["LINKEDIN_ORG_ID", "Company page ID (only if you manage several)"]] },
      { provider: "x", title: "X", site: "https://console.x.com", keys: [["X_CLIENT_ID", "OAuth 2.0 client ID"], ["X_CLIENT_SECRET", "OAuth 2.0 client secret"]] },
]

const panel = "rounded-2xl border border-gray-700 bg-gray-800"
const field = "w-full rounded-lg border border-gray-700 bg-gray-900 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30"
const focus = "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
const primary = `inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40 ${focus}`
const secondary = `inline-flex items-center justify-center gap-2 rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 ${focus}`

const BRAND = {
      facebook: "#1877F2",
      instagram: "linear-gradient(45deg, #F9A03F, #DD2A7B 50%, #6A3CC9)",
      threads: "#000000",
      linkedin: "#0A66C2",
      x: "#000000",
}

// Inline white: the light theme repaints the text-white class, which would hide the icon on a brand colour.
const Mark = ({ platform, size = 36, muted }) => {
      const Icon = ICONS[platform]
      return (
            <span aria-hidden="true" className="inline-flex shrink-0 items-center justify-center rounded-full" style={{ width: size, height: size, background: BRAND[platform], color: "#fff", opacity: muted ? 0.35 : 1 }}>
                  <Icon style={{ width: size * 0.5, height: size * 0.5 }} />
            </span>
      )
}

// The post as each selected page will show it, so cut-offs are visible before publishing.
const Preview = ({ channels, text, media }) => {
      const [picked, setPicked] = useState("")
      const current = channels.find((a) => a.platform === picked) || channels[0]

      if (!current) {
            return (
                  <div className={`${panel} flex min-h-[18rem] flex-col items-center justify-center p-8 text-center`}>
                        <p className="text-sm font-medium text-gray-200">No preview yet</p>
                        <p className="mt-1 text-sm text-gray-400">Choose a page above to see your post the way it will appear.</p>
                  </div>
            )
      }

      const characters = [...text.trim()]
      const length = lengthFor(current.platform, text.trim())
      const over = length > current.limit
      // ponytail: the split counts raw characters, so on X the red part is approximate when the text holds links.
      const cut = over ? Math.max(0, characters.length - (length - current.limit)) : characters.length
      const imageFirst = current.platform === "instagram"
      const view = (m, className) => (m.type === "video"
            ? <video key={m.url} src={m.url} controls preload="metadata" className={className} style={{ background: "#000" }} />
            : <img key={m.url} src={m.url} alt="" className={className} />)
      const picture = media.length > 1
            ? <div className="grid grid-cols-2 gap-1 overflow-hidden rounded-xl">{media.map((m, i) => <div key={m.url + i} className="aspect-square">{view(m, "h-full w-full object-cover")}</div>)}</div>
            : media.length === 1
                  ? view(media[0], "max-h-96 w-full rounded-xl object-cover")
                  : imageFirst && <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-gray-700 text-sm text-gray-400">Instagram needs a photo or video</div>

      return (
            <div className={`${panel} overflow-hidden`}>
                  <div className="flex gap-1 overflow-x-auto border-b border-gray-700 p-2">
                        {channels.map((a) => (
                              <button key={a.platform} type="button" onClick={() => setPicked(a.platform)} aria-pressed={a.platform === current.platform} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm ${focus} ${a.platform === current.platform ? "bg-gray-700 text-white" : "text-gray-400 hover:bg-gray-700"}`}>
                                    <Mark platform={a.platform} size={18} />
                                    {a.label}
                              </button>
                        ))}
                  </div>
                  <div className="space-y-3 p-5">
                        <div className="flex items-center gap-3">
                              <Mark platform={current.platform} size={40} />
                              <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-white">{current.name}</p>
                                    <p className="text-xs text-gray-400">Just now</p>
                              </div>
                        </div>
                        {imageFirst && picture}
                        <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-200">
                              {characters.length ? characters.slice(0, cut).join("") : <span className="text-gray-500">Your text appears here.</span>}
                              {over && <mark className="bg-red-500/20 text-red-400">{characters.slice(cut).join("")}</mark>}
                        </p>
                        {!imageFirst && picture}
                  </div>
                  <div className="border-t border-gray-700 px-5 py-3">
                        <div className="h-1 overflow-hidden rounded-full bg-gray-700">
                              <div className={`h-full ${over ? "bg-red-500" : "bg-blue-500"}`} style={{ width: `${Math.min(100, (length / current.limit) * 100)}%` }} />
                        </div>
                        <p className={`mt-2 text-xs tabular-nums ${over ? "text-red-400" : "text-gray-400"}`}>
                              {over ? `${(length - current.limit).toLocaleString()} over the ${current.label} limit` : `${(current.limit - length).toLocaleString()} characters left`}
                        </p>
                  </div>
            </div>
      )
}

// CEO only: save app keys, then link each account.
const Settings = ({ accounts, onConnect, onDisconnect, onSaved, onError }) => {
      const { data: saved = [] } = useQuery({ queryKey: ["social-settings"], queryFn: () => api("/settings") })
      const [values, setValues] = useState({})
      const [saving, setSaving] = useState(false)
      const [open, setOpen] = useState("meta")
      const [copied, setCopied] = useState(false)

      const available = APPS.filter((app) => accounts.some((a) => a.provider === app.provider))
      const app = available.find((item) => item.provider === open) || available[0]
      if (!app) return null
      const linked = accounts.filter((a) => a.provider === app.provider)
      const dirty = app.keys.some(([key]) => values[key] !== undefined)

      const save = async (event) => {
            event.preventDefault()
            setSaving(true)
            try {
                  await api("/settings", { method: "PUT", body: { values: Object.fromEntries(app.keys.filter(([k]) => values[k] !== undefined).map(([k]) => [k, values[k]])) } })
                  setValues({})
                  onSaved(`${app.title} keys saved. Now press Connect.`)
            } catch (e) { onError(e.message) } finally { setSaving(false) }
      }

      const copy = async () => {
            try {
                  await navigator.clipboard.writeText(linked[0].redirectUri)
                  setCopied(true)
                  setTimeout(() => setCopied(false), 1500)
            } catch { onError("Could not copy. Select the address and copy it yourself.") }
      }

      return (
            <div className="grid items-start gap-5 lg:grid-cols-[17rem_1fr]">
                  <nav aria-label="Platforms" className={`${panel} space-y-1 p-2`}>
                        {available.map((item) => {
                              const group = accounts.filter((a) => a.provider === item.provider)
                              const count = group.filter((a) => a.connected).length
                              const status = count === group.length ? "Connected" : count ? `${count} of ${group.length} connected` : group[0].missing.length ? "Keys needed" : "Ready to connect"
                              return (
                                    <button key={item.provider} type="button" onClick={() => { setOpen(item.provider); setCopied(false) }} aria-current={item.provider === app.provider} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left ${focus} ${item.provider === app.provider ? "bg-gray-700" : "hover:bg-gray-700"}`}>
                                          <Mark platform={group[0].platform} size={32} />
                                          <span className="min-w-0">
                                                <span className="block truncate text-sm font-medium text-white">{item.title}</span>
                                                <span className={`block text-xs ${count === group.length ? "text-emerald-400" : "text-gray-400"}`}>{status}</span>
                                          </span>
                                    </button>
                              )
                        })}
                  </nav>

                  <div className="space-y-5">
                        <div className={`${panel} divide-y divide-gray-700`}>
                              {linked.map((a) => (
                                    <div key={a.platform} className="flex flex-wrap items-center gap-3 p-4">
                                          <Mark platform={a.platform} size={36} muted={!a.connected} />
                                          <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium text-white">{a.connected ? a.name : a.label}</p>
                                                <p className="truncate text-xs text-gray-400">{a.connected ? `Connected by ${a.connectedBy}` : a.missing.length ? "Save the keys below first" : "Not connected"}</p>
                                          </div>
                                          {a.connected && <button type="button" onClick={() => onDisconnect(a)} className={secondary}>Disconnect</button>}
                                          <button type="button" onClick={() => onConnect(a)} disabled={a.missing.length > 0} className={a.connected ? secondary : primary}>{a.connected ? "Reconnect" : "Connect"}</button>
                                    </div>
                              ))}
                        </div>

                        <form onSubmit={save} className={`${panel} space-y-5 p-5`}>
                              <div>
                                    <h2 className="text-base font-semibold text-white">{app.title} keys</h2>
                                    <p className="mt-1 text-sm text-gray-400">
                                          Create an app at <a href={app.site} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-400 underline">{new URL(app.site).hostname}<FiExternalLink aria-hidden="true" /></a>, add the redirect URL below to it, then paste its keys here.
                                    </p>
                              </div>
                              <div>
                                    <p className="mb-1.5 text-sm text-gray-300">Redirect URL</p>
                                    <div className="flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-900 py-1 pl-3 pr-1">
                                          <code className="min-w-0 flex-1 break-all text-xs text-gray-200">{linked[0].redirectUri}</code>
                                          <button type="button" onClick={copy} className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs text-gray-300 hover:bg-gray-700 ${focus}`}>
                                                {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
                                                {copied ? "Copied" : "Copy"}
                                          </button>
                                    </div>
                              </div>
                              <div className="grid gap-4 sm:grid-cols-2">
                                    {app.keys.map(([key, label]) => {
                                          const stored = saved.find((s) => s.key === key)
                                          return (
                                                <label key={key} className="text-sm text-gray-300">
                                                      <span className="flex items-center justify-between gap-2">
                                                            {label}
                                                            {stored?.saved && <span className="inline-flex items-center gap-1 text-xs text-emerald-400"><FiCheck aria-hidden="true" />Saved</span>}
                                                      </span>
                                                      <input type={stored?.secret ? "password" : "text"} autoComplete="new-password" value={values[key] ?? stored?.value ?? ""} placeholder={stored?.secret && stored.saved ? "Type to replace" : ""} onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} className={`${field} mt-1.5`} />
                                                </label>
                                          )
                                    })}
                              </div>
                              <button type="submit" disabled={saving || !dirty} className={primary}>{saving ? "Saving..." : "Save keys"}</button>
                        </form>
                  </div>
            </div>
      )
}

const SocialHandle = () => {
      const [params, setParams] = useSearchParams()
      const queryClient = useQueryClient()
      const [notice, setNotice] = useState(null) // { ok, text }
      const [text, setText] = useState(() => localStorage.getItem("social-draft") || "")
      useEffect(() => { localStorage.setItem("social-draft", text) }, [text])
      const [media, setMedia] = useState([]) // [{ type, url, name, size, seconds }]
      const [chosen, setChosen] = useState([])
      const [busy, setBusy] = useState("") // "upload" | "publish"
      const [results, setResults] = useState([])
      const [later, setLater] = useState(false)
      const [when, setWhen] = useState("") // datetime-local value, in this device's time zone
      const [tab, setTab] = useState("post")

      const { data: overview, isLoading, error } = useQuery({ queryKey: ["social-accounts"], queryFn: () => api("/accounts") })
      const { data: posts = [] } = useQuery({ queryKey: ["social-posts"], queryFn: () => api("/posts") })

      const accounts = overview?.accounts || []
      const ceo = Boolean(overview?.ceo)

      // The platform sends the browser back here with the outcome in the address bar.
      useEffect(() => {
            const failed = params.get("error")
            const connected = params.get("connected")
            if (!failed && !connected) return
            setTab("settings")
            setNotice(failed ? { ok: false, text: failed } : { ok: true, text: "Account connected." })
            setParams({}, { replace: true })
      }, [params, setParams])

      const run = async (task) => {
            setNotice(null)
            try { await task() } catch (e) { setNotice({ ok: false, text: e.message }) } finally { setBusy("") }
      }

      const connect = (account) => run(async () => {
            const { url } = await api(`/auth-url/${account.provider}`)
            window.location.assign(url)
      })

      const disconnect = async (account) => {
            if (!(await confirmDialog({ title: `Disconnect ${account.label}?`, message: "Posting to it stops until you connect again.", confirmText: "Disconnect", tone: "danger" }))) return
            run(async () => {
                  await api(`/accounts/${account.platform}`, { method: "DELETE" })
                  setChosen((list) => list.filter((p) => p !== account.platform))
                  queryClient.invalidateQueries({ queryKey: ["social-accounts"] })
            })
      }

      const selected = accounts.filter((a) => a.connected && chosen.includes(a.platform))
      const videos = media.filter((m) => m.type === "video")
      // Same media rules as the server (check_post in Modules/social_helpers.js).
      const problem = selected.map((a) => {
            if (a.platform === "instagram" && !media.length) return "Instagram needs a photo or video"
            if (["facebook", "linkedin", "x"].includes(a.platform) && videos.length && media.length > 1) return `${a.label} takes one video on its own, or photos only`
            if (a.platform === "x" && media.length > 4) return "X takes 4 photos at most"
            const longest = VIDEO_SECONDS[a.platform]
            if (longest && videos.some((v) => v.seconds > longest)) return `${a.label} takes videos up to ${clock(longest)}`
            if (lengthFor(a.platform, text.trim()) > a.limit) return `${a.label} allows ${a.limit} characters`
            return null
      }).find(Boolean)
      const canPublish = selected.length > 0 && (text.trim() || media.length) && !problem && !busy && (!later || new Date(when) > new Date())
      const waiting = posts.filter((p) => p.status === "scheduled")
      const sent = posts.filter((p) => p.status !== "scheduled")
      const cancel = async (post) => {
            if (!(await confirmDialog({ title: "Cancel this scheduled post?", message: "It is deleted and will not be published.", confirmText: "Cancel post", tone: "danger" }))) return
            run(async () => {
                  await api(`/posts/${post._id}`, { method: "DELETE" })
                  queryClient.invalidateQueries({ queryKey: ["social-posts"] })
            })
      }

      const publish = async () => {
            const names = selected.map((a) => a.label).join(", ")
            const at = later ? new Date(when) : null
            if (at && !(at.getTime() > Date.now())) return setNotice({ ok: false, text: "Choose a time in the future." })
            if (!(await confirmDialog({ title: at ? "Schedule this post?" : "Publish this post?", message: at ? `It goes public on ${names} at ${at.toLocaleString()}.` : `It goes public on ${names}.`, confirmText: at ? "Schedule" : "Publish" }))) return
            setBusy("publish")
            setResults([])
            run(async () => {
                  const data = await api("/publish", { method: "POST", body: { text, media: media.map(({ type, url }) => ({ type, url })), platforms: selected.map((a) => a.platform), scheduledAt: at?.toISOString() } })
                  setResults(data.results)
                  const failed = data.results.filter((r) => !r.ok).map((r) => r.platform)
                  // Keep the draft and only the failed platforms selected, so a retry cannot post twice.
                  setChosen(failed)
                  if (!failed.length) { setText(""); setMedia([]); setWhen("") }
                  if (at) setNotice({ ok: true, text: `Scheduled for ${at.toLocaleString()}.` })
                  queryClient.invalidateQueries({ queryKey: ["social-posts"] })
            })
      }

      if (isLoading) return <div className="flex h-64 items-center justify-center"><div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-blue-500" /></div>

      const connected = accounts.filter((a) => a.connected)
      const toggle = (platform) => setChosen((list) => (list.includes(platform) ? list.filter((p) => p !== platform) : [...list, platform]))

      return (
            <div className="space-y-5 p-3 sm:p-4">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                              <h1 className="text-2xl font-bold tracking-tight text-white">Social Handle</h1>
                              <p className="mt-1 text-sm text-gray-400">Write once, publish to every company page. {connected.length} of {accounts.length} connected.</p>
                        </div>
                        {ceo && (
                              <div className="inline-flex rounded-xl border border-gray-700 bg-gray-800 p-1">
                                    {[["post", "Posts"], ["settings", "Settings"]].map(([key, label]) => (
                                          <button key={key} type="button" onClick={() => setTab(key)} aria-pressed={tab === key} className={`rounded-lg px-4 py-1.5 text-sm font-medium ${focus} ${tab === key ? "bg-blue-600 text-white" : "text-gray-400 hover:bg-gray-700"}`}>{label}</button>
                                    ))}
                              </div>
                        )}
                  </div>

                  {(notice || error) && (
                        <p role="alert" className={`rounded-xl border p-3 text-sm ${notice?.ok ? "border-emerald-500/40 text-emerald-400" : "border-red-500/40 text-red-400"}`}>
                              {notice?.text || error.message}
                        </p>
                  )}

                  {ceo && tab === "settings" ? (
                        <Settings
                              accounts={accounts}
                              onConnect={connect}
                              onDisconnect={disconnect}
                              onSaved={(message) => {
                                    setNotice({ ok: true, text: message })
                                    queryClient.invalidateQueries({ queryKey: ["social-settings"] })
                                    queryClient.invalidateQueries({ queryKey: ["social-accounts"] })
                              }}
                              onError={(message) => setNotice({ ok: false, text: message })}
                        />
                  ) : (<>
                  <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
                        <section className={panel} aria-label="New post">
                              <div className="border-b border-gray-700 p-4 sm:p-5">
                                    {connected.length ? (<>
                                          <div className="mb-3 flex items-center justify-between gap-3">
                                                <h2 className="text-sm font-semibold text-white">Post to</h2>
                                                {connected.length > 1 && (
                                                      <button type="button" onClick={() => setChosen(selected.length === connected.length ? [] : connected.map((a) => a.platform))} className={`rounded text-xs text-blue-400 ${focus}`}>
                                                            {selected.length === connected.length ? "Clear all" : "Select all"}
                                                      </button>
                                                )}
                                          </div>
                                          <div className="grid grid-cols-5 gap-2">
                                                {accounts.map((a) => {
                                                      const on = a.connected && chosen.includes(a.platform)
                                                      const length = lengthFor(a.platform, text.trim())
                                                      return (
                                                            <button key={a.platform} type="button" onClick={() => toggle(a.platform)} disabled={!a.connected} aria-pressed={on} title={a.connected ? a.name : `${a.label} is not connected`} className={`relative flex min-w-0 flex-col items-center gap-1.5 rounded-xl border-2 px-1 py-3 disabled:cursor-not-allowed ${focus} ${on ? "border-blue-500 bg-blue-500/10" : "border-gray-700 enabled:hover:bg-gray-700"}`}>
                                                                  <Mark platform={a.platform} size={36} muted={!a.connected} />
                                                                  <span className={`w-full truncate text-center text-xs font-medium ${a.connected ? "text-white" : "text-gray-500"}`}>{a.label}</span>
                                                                  <span className={`text-[11px] tabular-nums ${a.connected && length > a.limit ? "text-red-400" : "text-gray-500"}`}>{a.connected ? (a.limit - length).toLocaleString("en", { notation: "compact" }) + " left" : "Off"}</span>
                                                                  {on && <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white"><FiCheck aria-hidden="true" className="h-3 w-3" /></span>}
                                                            </button>
                                                      )
                                                })}
                                          </div>
                                    </>) : (
                                          <div className="flex flex-col items-center gap-3 py-2 text-center">
                                                <div className="flex -space-x-2">{accounts.map((a) => <Mark key={a.platform} platform={a.platform} size={40} />)}</div>
                                                <div>
                                                      <h2 className="text-sm font-semibold text-white">Connect your first page</h2>
                                                      <p className="mt-1 text-sm text-gray-400">{ceo ? "You can write a draft now and publish after connecting." : "Ask the CEO to connect one. You can write a draft meanwhile."}</p>
                                                </div>
                                                {ceo && <button type="button" onClick={() => setTab("settings")} className={primary}>Connect accounts</button>}
                                          </div>
                                    )}
                              </div>

                              <PostEditor value={text} onChange={setText} />

                              <MediaPicker media={media} setMedia={setMedia} api={api} busy={busy} setBusy={setBusy} onError={(message) => setNotice(message ? { ok: false, text: message } : null)} />

                              <div className="space-y-4 border-t border-gray-700 p-4 sm:p-5">
                                    <div className="grid grid-cols-2 gap-1 rounded-xl border border-gray-700 p-1">
                                          {[[false, "Post now", <FiSend key="now" aria-hidden="true" />], [true, "Schedule", <FiClock key="later" aria-hidden="true" />]].map(([value, label, icon]) => (
                                                <button key={label} type="button" onClick={() => setLater(value)} aria-pressed={later === value} className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium ${focus} ${later === value ? "bg-blue-600 text-white" : "text-gray-400 hover:bg-gray-700"}`}>{icon}{label}</button>
                                          ))}
                                    </div>
                                    {later && <SchedulePicker value={when} onChange={setWhen} />}
                                    {problem && <p className="text-sm text-amber-400">{problem}</p>}
                                    <button type="button" onClick={publish} disabled={!canPublish} className={`${primary} w-full py-3`}>
                                          {later ? <FiClock aria-hidden="true" /> : <FiSend aria-hidden="true" />}
                                          {busy === "publish" ? (later ? "Scheduling..." : "Publishing...") : later ? (new Date(when) > new Date() ? `Schedule for ${new Date(when).toLocaleString("en", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}` : "Schedule post") : selected.length > 1 ? `Publish to ${selected.length} pages` : "Publish"}
                                    </button>
                                    {!canPublish && !busy && !problem && (
                                          <p className="text-center text-xs text-gray-500">{!selected.length ? "Choose a page to post to." : !text.trim() && !media.length ? "Write something or add a file." : "Pick a day and time."}</p>
                                    )}
                              </div>

                              {results.length > 0 && (
                                    <ul className="space-y-2 border-t border-gray-700 p-4">
                                          {results.map((r) => (
                                                <li key={r.platform} className={`flex items-center gap-2 text-sm ${r.ok ? "text-emerald-400" : "text-red-400"}`}>
                                                      <Mark platform={r.platform} size={20} />
                                                      {r.ok ? "Published" : r.error}
                                                </li>
                                          ))}
                                    </ul>
                              )}
                        </section>

                        <aside className="lg:sticky lg:top-4" aria-label="Preview">
                              <Preview channels={selected} text={text} media={media} />
                        </aside>
                  </div>

                  {waiting.length > 0 && (
                        <section className={panel}>
                              <h2 className="border-b border-gray-700 px-5 py-4 text-sm font-semibold text-white">Scheduled ({waiting.length})</h2>
                              <ul className="divide-y divide-gray-700">
                                    {waiting.map((post) => (
                                          <li key={post._id} className="flex flex-wrap items-center gap-4 p-5">
                                                <div className="min-w-0 flex-1">
                                                      <p className="flex items-center gap-2 text-sm font-medium text-white"><FiClock aria-hidden="true" />{new Date(post.scheduledAt).toLocaleString()}</p>
                                                      <p className="mt-1 line-clamp-2 break-words text-sm text-gray-400">{post.text || "Files only"}</p>
                                                </div>
                                                <div className="flex gap-1">{post.platforms.map((p) => <span key={p} title={p}><Mark platform={p} size={24} /><span className="sr-only">{p}</span></span>)}</div>
                                                <button type="button" onClick={() => cancel(post)} className={secondary}>Cancel</button>
                                          </li>
                                    ))}
                              </ul>
                        </section>
                  )}

                  <section className={panel}>
                        <h2 className="border-b border-gray-700 px-5 py-4 text-sm font-semibold text-white">Recent posts</h2>
                        {!sent.length && <p className="p-5 text-sm text-gray-400">Nothing published yet. Your posts and their results are listed here.</p>}
                        <ul className="divide-y divide-gray-700">
                              {sent.map((post) => (
                                    <li key={post._id} className="flex gap-4 p-5">
                                          <Thumb post={post} />
                                          <div className="min-w-0 flex-1">
                                                <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm text-gray-200">{post.text || "Files only"}</p>
                                                <p className="mt-1.5 text-xs text-gray-500">{post.by}, {new Date(post.publishedAt || post.createdAt).toLocaleString()}{post.status === "publishing" && ", publishing now"}</p>
                                                {post.results.filter((r) => !r.ok).map((r) => <p key={r.platform} className="mt-1 text-xs text-red-400">{r.platform}: {r.error || "failed"}</p>)}
                                          </div>
                                          <div className="flex shrink-0 gap-1">
                                                {post.results.map((r) => (
                                                      <span key={r.platform} title={`${r.platform}: ${r.ok ? "published" : "failed"}`} className="relative">
                                                            <Mark platform={r.platform} size={24} muted={!r.ok} />
                                                            <span className="sr-only">{r.platform}: {r.ok ? "published" : "failed"}</span>
                                                      </span>
                                                ))}
                                          </div>
                                    </li>
                              ))}
                        </ul>
                  </section>
                  </>)}
            </div>
      )
}

export default SocialHandle
