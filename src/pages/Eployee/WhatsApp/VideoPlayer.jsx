import { useCallback, useEffect, useRef, useState } from "react"
import { Download, Maximize, Minimize, Pause, PictureInPicture2, Play, RotateCcw, RotateCw, Volume1, Volume2, VolumeX } from "lucide-react"
import "./VideoPlayer.css"

const SPEEDS = [1, 1.25, 1.5, 2, 0.5]
const clock = (s) => {
      if (!Number.isFinite(s)) return "0:00"
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = String(Math.floor(s % 60)).padStart(2, "0")
      return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`
}

const VideoPlayer = ({ src, name }) => {
      const box = useRef(null)
      const video = useRef(null)
      const timer = useRef(null)
      const [playing, setPlaying] = useState(false)
      const [time, setTime] = useState(0)
      const [duration, setDuration] = useState(0)
      const [buffered, setBuffered] = useState(0)
      const [volume, setVolume] = useState(1)
      const [muted, setMuted] = useState(false)
      const [speed, setSpeed] = useState(1)
      const [full, setFull] = useState(false)
      const [idle, setIdle] = useState(false)
      const [waiting, setWaiting] = useState(true)
      const [failed, setFailed] = useState(false)

      // Controls fade out while the video plays and the pointer rests.
      const wake = useCallback(() => {
            setIdle(false)
            clearTimeout(timer.current)
            timer.current = setTimeout(() => setIdle(true), 2500)
      }, [])
      useEffect(() => () => clearTimeout(timer.current), [])

      const toggle = useCallback(() => {
            const v = video.current
            if (v.paused) v.play().catch(() => {})
            else v.pause()
      }, [])
      const skip = useCallback((by) => { const v = video.current; v.currentTime = Math.min(Math.max(v.currentTime + by, 0), v.duration || 0) }, [])
      const mute = useCallback(() => { video.current.muted = !video.current.muted }, [])
      const loud = (value) => { video.current.volume = value; video.current.muted = value === 0 }
      const fullscreen = useCallback(() => {
            if (document.fullscreenElement) document.exitFullscreen()
            else if (box.current.requestFullscreen) box.current.requestFullscreen()
            else video.current.webkitEnterFullscreen?.() // iPhone
      }, [])
      const nextSpeed = () => {
            const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]
            video.current.playbackRate = next
            setSpeed(next)
      }
      const pip = () => (document.pictureInPictureElement ? document.exitPictureInPicture() : video.current.requestPictureInPicture()).catch(() => {})

      useEffect(() => {
            const onFull = () => setFull(Boolean(document.fullscreenElement))
            const onKey = (e) => {
                  if (e.target.tagName === "INPUT" || e.metaKey || e.ctrlKey || e.altKey) return
                  const act = { " ": toggle, k: toggle, ArrowLeft: () => skip(-5), ArrowRight: () => skip(5), j: () => skip(-10), l: () => skip(10), m: mute, f: fullscreen }[e.key]
                  if (!act) return
                  e.preventDefault()
                  act()
                  wake()
            }
            document.addEventListener("fullscreenchange", onFull)
            window.addEventListener("keydown", onKey)
            return () => {
                  document.removeEventListener("fullscreenchange", onFull)
                  window.removeEventListener("keydown", onKey)
            }
      }, [toggle, skip, mute, fullscreen, wake])

      const percent = duration ? (time / duration) * 100 : 0
      const loaded = duration ? (buffered / duration) * 100 : 0
      const Speaker = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2

      if (failed) return (
            <div className="vp vp-failed" onClick={(e) => e.stopPropagation()}>
                  <p>This video format cannot play in the browser.</p>
                  <a href={src} download={name}><Download size={18} /> Download video</a>
            </div>
      )

      return (
            <div ref={box} className={`vp ${playing && idle ? "vp-idle" : ""}`} onClick={(e) => e.stopPropagation()} onMouseMove={wake} onTouchStart={wake}>
                  <video
                        ref={video} src={src} autoPlay playsInline preload="metadata"
                        onClick={toggle} onDoubleClick={fullscreen}
                        onPlay={() => { setPlaying(true); wake() }} onPause={() => setPlaying(false)}
                        onTimeUpdate={(e) => setTime(e.target.currentTime)}
                        onDurationChange={(e) => setDuration(Number.isFinite(e.target.duration) ? e.target.duration : 0)}
                        onProgress={(e) => { const b = e.target.buffered; if (b.length) setBuffered(b.end(b.length - 1)) }}
                        onVolumeChange={(e) => { setVolume(e.target.volume); setMuted(e.target.muted) }}
                        onWaiting={() => setWaiting(true)} onPlaying={() => setWaiting(false)} onCanPlay={() => setWaiting(false)}
                        onError={() => setFailed(true)}
                  />

                  {waiting && <span className="vp-spin" aria-label="Loading" />}
                  {!playing && !waiting && <button type="button" className="vp-big" onClick={toggle} aria-label="Play"><Play size={34} fill="currentColor" /></button>}

                  <div className="vp-controls">
                        <input
                              type="range" className="vp-seek" min="0" max={duration || 0} step="0.01" value={time}
                              style={{ "--vp-done": `${percent}%`, "--vp-loaded": `${loaded}%` }}
                              onChange={(e) => { video.current.currentTime = Number(e.target.value); setTime(Number(e.target.value)) }}
                              aria-label="Seek" aria-valuetext={`${clock(time)} of ${clock(duration)}`}
                        />
                        <div className="vp-row">
                              <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} title="Play / pause (Space)">{playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}</button>
                              <button type="button" onClick={() => skip(-10)} aria-label="Back 10 seconds" title="Back 10s (J)"><RotateCcw size={19} /></button>
                              <button type="button" onClick={() => skip(10)} aria-label="Forward 10 seconds" title="Forward 10s (L)"><RotateCw size={19} /></button>
                              <button type="button" onClick={mute} aria-label={muted ? "Unmute" : "Mute"} title="Mute (M)"><Speaker size={20} /></button>
                              <input type="range" className="vp-volume" min="0" max="1" step="0.05" value={muted ? 0 : volume} style={{ "--vp-done": `${muted ? 0 : volume * 100}%` }} onChange={(e) => loud(Number(e.target.value))} aria-label="Volume" />
                              <span className="vp-time">{clock(time)} / {clock(duration)}</span>
                              <span className="vp-gap" />
                              <button type="button" className="vp-speed" onClick={nextSpeed} aria-label={`Speed ${speed}x`} title="Playback speed">{speed}×</button>
                              {document.pictureInPictureEnabled && <button type="button" onClick={pip} aria-label="Picture in picture" title="Picture in picture"><PictureInPicture2 size={19} /></button>}
                              <a href={src} download={name} aria-label="Download" title="Download"><Download size={19} /></a>
                              <button type="button" onClick={fullscreen} aria-label={full ? "Exit full screen" : "Full screen"} title="Full screen (F)">{full ? <Minimize size={20} /> : <Maximize size={20} />}</button>
                        </div>
                  </div>
            </div>
      )
}

export default VideoPlayer
