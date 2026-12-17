import { useState } from "react"
import { FiArrowLeft, FiFilm, FiPlus, FiUploadCloud, FiX } from "react-icons/fi"
import { clock } from "./clock"

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]
const VIDEO_TYPES = ["video/mp4", "video/quicktime"]
const MB = 1024 * 1024
const MAX_MEDIA = 10

const duration = (file) => new Promise((resolve) => {
      const video = document.createElement("video")
      const done = (seconds) => { URL.revokeObjectURL(video.src); resolve(seconds) }
      video.preload = "metadata"
      video.onloadedmetadata = () => done(video.duration)
      video.onerror = () => done(null)
      video.src = URL.createObjectURL(file)
})

// XMLHttpRequest, because fetch cannot report how much has been sent.
const send = (url, form, onProgress) => new Promise((resolve, reject) => {
      const request = new XMLHttpRequest()
      request.open("POST", url)
      request.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100))
      request.onload = () => {
            let data = {}
            try { data = JSON.parse(request.responseText) } catch { /* reported below */ }
            if (request.status < 300 && data.secure_url) resolve(data.secure_url)
            else reject(new Error(data.error?.message || "Upload failed. Try again."))
      }
      request.onerror = () => reject(new Error("Upload failed. Check your connection and try again."))
      request.send(form)
})

const overlay = { background: "rgba(0,0,0,.65)", color: "#fff" }
const corner = "absolute top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"

const MediaPicker = ({ media, setMedia, api, onError, busy, setBusy }) => {
      const [over, setOver] = useState(false)
      const [status, setStatus] = useState({ name: "", done: 0, total: 0, percent: 0 })
      const uploading = busy === "upload"
      const setPercent = (percent) => setStatus((s) => ({ ...s, percent }))

      const upload = async (file) => {
            const video = VIDEO_TYPES.includes(file.type)
            if (!video && !IMAGE_TYPES.includes(file.type)) throw new Error(`${file.name}: use a JPG, PNG or WebP photo, or an MP4 or MOV video.`)
            const limit = video ? 100 : 8
            if (file.size > limit * MB) throw new Error(`${file.name}: ${video ? "videos" : "photos"} can be ${limit} MB at most.`)

            const form = new FormData()
            const info = { name: file.name, size: file.size }
            if (!video) {
                  form.append("image", file)
                  return { ...info, type: "image", url: (await api("/upload", { method: "POST", form })).imageUrl }
            }
            const seconds = await duration(file)
            const { url, fields } = await api("/video-signature")
            Object.entries(fields).forEach(([key, value]) => form.append(key, value))
            form.append("file", file)
            return { ...info, type: "video", seconds, url: await send(url, form, setPercent) }
      }

      const add = async (list) => {
            if (busy || !list?.length) return
            const room = MAX_MEDIA - media.length
            const files = [...list].slice(0, room)
            const problems = list.length > room ? [`Add ${MAX_MEDIA} files at most.`] : []
            setBusy("upload")
            onError("")
            for (const [index, file] of files.entries()) {
                  setStatus({ name: file.name, done: index, total: files.length, percent: 0 })
                  try {
                        const item = await upload(file)
                        setMedia((items) => [...items, item])
                  } catch (e) { problems.push(e.message) }
            }
            setBusy("")
            if (problems.length) onError(problems.join(" "))
      }

      const remove = (index) => setMedia((items) => items.filter((_, i) => i !== index))
      const earlier = (index) => setMedia((items) => items.map((item, i) => (i === index - 1 ? items[index] : i === index ? items[index - 1] : item)))

      const input = <input type="file" multiple accept={[...IMAGE_TYPES, ...VIDEO_TYPES].join(",")} onChange={(e) => { add([...e.target.files]); e.target.value = "" }} disabled={Boolean(busy)} className="sr-only" />
      const drop = {
            onDragOver: (e) => { e.preventDefault(); setOver(true) },
            onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false) },
            onDrop: (e) => { e.preventDefault(); setOver(false); add([...e.dataTransfer.files]) },
      }
      const zone = `cursor-pointer rounded-xl border-2 border-dashed focus-within:ring-2 focus-within:ring-blue-500 ${over ? "border-blue-500 bg-blue-500/10" : "border-gray-700 hover:bg-gray-700"}`

      return (
            <div className="space-y-3 px-4 pb-4 sm:px-5" {...drop}>
                  {!media.length && !uploading && (
                        <label className={`flex items-center gap-4 p-4 ${zone}`}>
                              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-500/10"><FiUploadCloud aria-hidden="true" className="h-6 w-6 text-blue-400" /></span>
                              <span>
                                    <span className="block text-sm font-medium text-white">Add photos or videos</span>
                                    <span className="block text-xs text-gray-400">Drop files here or choose them. Up to {MAX_MEDIA}: photos 8 MB, videos 100 MB.</span>
                              </span>
                              {input}
                        </label>
                  )}

                  {(media.length > 0 || uploading) && (
                        <>
                              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-5">
                                    {media.map((item, index) => (
                                          <li key={item.url + index} className="relative aspect-square overflow-hidden rounded-xl" style={{ background: "#000" }}>
                                                {item.type === "video"
                                                      ? <video src={item.url} muted preload="metadata" className="h-full w-full object-cover" />
                                                      : <img src={item.url} alt={item.name} className="h-full w-full object-cover" />}
                                                {index > 0 && <button type="button" onClick={() => earlier(index)} aria-label={`Move ${item.name} earlier`} title="Move earlier" className={`${corner} left-1.5`} style={overlay}><FiArrowLeft /></button>}
                                                <button type="button" onClick={() => remove(index)} aria-label={`Remove ${item.name}`} title="Remove" className={`${corner} right-1.5`} style={overlay}><FiX /></button>
                                                <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs tabular-nums" style={overlay}>
                                                      {item.type === "video" ? <><FiFilm aria-hidden="true" />{item.seconds ? clock(item.seconds) : "Video"}</> : index + 1}
                                                </span>
                                          </li>
                                    ))}
                                    {!uploading && media.length < MAX_MEDIA && (
                                          <li className="aspect-square">
                                                <label className={`flex h-full flex-col items-center justify-center gap-1 text-xs text-gray-400 ${zone}`}>
                                                      <FiPlus aria-hidden="true" className="h-6 w-6" />
                                                      Add more
                                                      {input}
                                                </label>
                                          </li>
                                    )}
                              </ul>
                              {uploading && (
                                    <div role="status">
                                          <div className="flex justify-between gap-3 text-xs">
                                                <span className="truncate text-gray-200">Uploading {status.done + 1} of {status.total}: {status.name}</span>
                                                {status.percent > 0 && <span className="tabular-nums text-gray-400">{status.percent}%</span>}
                                          </div>
                                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-700">
                                                <div className={`h-full rounded-full bg-blue-500 ${status.percent ? "" : "animate-pulse"}`} style={{ width: `${status.percent || 100}%` }} />
                                          </div>
                                    </div>
                              )}
                        </>
                  )}
            </div>
      )
}

export default MediaPicker
