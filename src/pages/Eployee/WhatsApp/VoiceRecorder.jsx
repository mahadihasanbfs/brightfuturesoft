import { useEffect, useRef, useState } from "react"
import { Mic, SendHorizontal, Trash2 } from "lucide-react"
import "./VoiceRecorder.css"

const MAX_SECONDS = 300
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`

// Mic button; while recording it covers the composer with cancel, timer and send.
const VoiceRecorder = ({ disabled, onSend, onError }) => {
      const recorder = useRef(null)
      const wanted = useRef(false) // false = discard what was recorded
      const gone = useRef(false)
      const [recording, setRecording] = useState(false)
      const [seconds, setSeconds] = useState(0)

      const stop = (send) => {
            wanted.current = send
            if (recorder.current?.state === "recording") recorder.current.stop()
      }
      // Leaving the chat throws the recording away and releases the microphone.
      useEffect(() => {
            gone.current = false
            return () => { gone.current = true; stop(false) }
      }, [])

      useEffect(() => {
            if (!recording) return undefined
            const tick = setInterval(() => setSeconds((s) => s + 1), 1000)
            return () => clearInterval(tick)
      }, [recording])
      useEffect(() => { if (seconds >= MAX_SECONDS) stop(true) }, [seconds])

      const start = async () => {
            onError("")
            if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return onError("Recording needs a modern browser over https.")
            let stream
            try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { return onError("Allow the microphone in your browser to record.") }
            if (gone.current) return stream.getTracks().forEach((t) => t.stop())
            const rec = new MediaRecorder(stream)
            const parts = []
            rec.ondataavailable = (e) => parts.push(e.data)
            rec.onstop = () => {
                  stream.getTracks().forEach((t) => t.stop())
                  setRecording(false)
                  if (wanted.current) onSend(new Blob(parts, { type: rec.mimeType }))
            }
            recorder.current = rec
            wanted.current = false
            setSeconds(0)
            rec.start()
            setRecording(true)
      }

      if (!recording) return <button type="button" className="wa-send" onClick={start} disabled={disabled} aria-label="Record voice message" title="Record voice message"><Mic size={20} /></button>
      return (
            <div className="vr" role="group" aria-label="Recording voice message">
                  <button type="button" className="vr-cancel" onClick={() => stop(false)} aria-label="Delete recording"><Trash2 size={20} /></button>
                  <span className="vr-dot" />
                  <span className="vr-time">{clock(seconds)}</span>
                  <span className="vr-hint">Recording…</span>
                  <button type="button" className="wa-send" onClick={() => stop(true)} aria-label="Send voice message"><SendHorizontal size={20} /></button>
            </div>
      )
}

export default VoiceRecorder
