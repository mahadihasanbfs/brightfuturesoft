import { useEffect, useRef, useState } from "react"
import { FileAudio, Mic, Pause, Play } from "lucide-react"
import "./VoiceMessage.css"

const BARS = 48
const SPEEDS = [1, 1.5, 2]
const clock = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00")

// WhatsApp sends 64 loudness values (0-100). Audio without them gets an even, quiet line.
const bars = (wave) => {
      let values = []
      try { values = wave ? [...atob(wave)].map((c) => c.charCodeAt(0)) : [] } catch { /* unreadable */ }
      return Array.from({ length: BARS }, (_, i) => (values.length ? Math.max(12, Math.min(100, values[Math.floor((i * values.length) / BARS)])) : 30))
}

// fetchFile resolves to the audio Blob; it is only called when the message is first played.
const VoiceMessage = ({ m, fetchFile }) => {
      const audio = useRef(null)
      const [url, setUrl] = useState(null)
      const [busy, setBusy] = useState(false)
      const [playing, setPlaying] = useState(false)
      const [time, setTime] = useState(0)
      const [duration, setDuration] = useState(m.seconds || 0)
      const [speed, setSpeed] = useState(1)
      const [error, setError] = useState("")
      const wantPlay = useRef(false)
      const seekTo = useRef(null)
      useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

      const load = async () => {
            wantPlay.current = true
            setBusy(true)
            setError("")
            try { setUrl(URL.createObjectURL(await fetchFile())) } catch (e) { setError(e.message) }
            setBusy(false)
      }
      const toggle = () => {
            if (!url) return load()
            const a = audio.current
            if (a.paused) a.play().catch(() => {})
            else a.pause()
      }
      const seek = (value) => {
            setTime(value)
            if (url) audio.current.currentTime = value
            else { seekTo.current = value; load() }
      }
      const nextSpeed = () => {
            const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]
            setSpeed(next)
            if (audio.current) audio.current.playbackRate = next
      }
      const ready = (e) => {
            const a = e.target
            a.playbackRate = speed
            if (seekTo.current != null) { a.currentTime = seekTo.current; seekTo.current = null }
            if (wantPlay.current) { wantPlay.current = false; a.play().catch(() => {}) }
      }
      const done = duration ? time / duration : 0

      return (
            <div className="vm">
                  <span className="vm-icon" aria-hidden="true">{m.voice === false ? <FileAudio size={20} /> : <Mic size={20} />}</span>
                  <button type="button" className="vm-play" onClick={toggle} disabled={busy} aria-label={playing ? "Pause voice message" : "Play voice message"}>
                        {busy ? <span className="vm-spin" /> : playing ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}
                  </button>
                  <div className="vm-main">
                        <div className="vm-wave">
                              {bars(m.wave).map((height, i) => <i key={i} className={i / BARS < done ? "vm-done" : ""} style={{ height: `${height}%` }} />)}
                              <input type="range" min="0" max={duration || 1} step="0.1" value={time} onChange={(e) => seek(Number(e.target.value))} aria-label="Seek voice message" aria-valuetext={`${clock(time)} of ${clock(duration)}`} />
                        </div>
                        <span className="vm-time">{clock(playing || time ? time : duration)}</span>
                  </div>
                  <button type="button" className="vm-speed" onClick={nextSpeed} aria-label={`Speed ${speed}x`}>{speed}×</button>
                  {url && (
                        <audio
                              ref={audio} src={url} preload="auto" data-wa-voice
                              onLoadedMetadata={(e) => { if (Number.isFinite(e.target.duration)) setDuration(e.target.duration); ready(e) }}
                              onPlay={(e) => { document.querySelectorAll("audio[data-wa-voice]").forEach((a) => { if (a !== e.target) a.pause() }); setPlaying(true) }}
                              onPause={() => setPlaying(false)}
                              onTimeUpdate={(e) => setTime(e.target.currentTime)}
                              onEnded={() => { setPlaying(false); setTime(0) }}
                              onError={() => setError("This browser cannot play this audio.")}
                        />
                  )}
                  {error && <p className="vm-error">{error}</p>}
            </div>
      )
}

export default VoiceMessage
