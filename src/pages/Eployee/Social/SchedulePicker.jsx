import { useEffect, useRef, useState } from "react"
import { FiCalendar, FiChevronDown, FiChevronLeft, FiChevronRight, FiClock } from "react-icons/fi"
import { TIMES, dayKey, monthCells, presets, toValue } from "./schedule"

const focus = "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
const popover = "absolute bottom-full z-30 mb-2 rounded-2xl border border-gray-700 bg-gray-800 shadow-2xl"
const timeLabel = (time) => new Date(`2000-01-01T${time}`).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })

const Trigger = ({ icon, open, onClick, children, disabled }) => (
      <button type="button" onClick={onClick} disabled={disabled} aria-expanded={open} className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-sm disabled:opacity-50 ${focus} ${open ? "border-blue-500" : "border-gray-700 enabled:hover:bg-gray-700"}`}>
            <span className="text-blue-400">{icon}</span>
            <span className="min-w-0 flex-1 truncate text-left text-gray-200">{children}</span>
            <FiChevronDown aria-hidden="true" className={`text-gray-500 ${open ? "rotate-180" : ""}`} />
      </button>
)

export const Calendar = ({ day, onPick, days = 89 }) => {
      const now = new Date()
      const last = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)
      const start = day ? new Date(`${day}T00:00`) : now
      const [view, setView] = useState(new Date(start.getFullYear(), start.getMonth(), 1))
      const move = (step) => setView(new Date(view.getFullYear(), view.getMonth() + step, 1))
      const arrow = `inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-300 enabled:hover:bg-gray-700 disabled:opacity-30 ${focus}`

      return (
            <div className={`${popover} left-0 w-72 p-3`}>
                  <div className="mb-2 flex items-center justify-between">
                        <button type="button" onClick={() => move(-1)} disabled={view <= now} aria-label="Previous month" className={arrow}><FiChevronLeft /></button>
                        <p className="text-sm font-semibold text-white" aria-live="polite">{view.toLocaleDateString("en", { month: "long", year: "numeric" })}</p>
                        <button type="button" onClick={() => move(1)} disabled={new Date(view.getFullYear(), view.getMonth() + 1, 1) > last} aria-label="Next month" className={arrow}><FiChevronRight /></button>
                  </div>
                  <div className="grid grid-cols-7 justify-items-center gap-y-1">
                        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => <span key={d} className="py-1 text-xs text-gray-500">{d}</span>)}
                        {monthCells(view.getFullYear(), view.getMonth()).map((date, i) => {
                              if (!date) return <span key={`blank${i}`} />
                              const key = dayKey(date)
                              return (
                                    <button key={key} type="button" onClick={() => onPick(key)} disabled={key < dayKey(now) || date > last} aria-pressed={key === day} aria-label={date.toDateString()} className={`h-9 w-9 rounded-full text-sm tabular-nums disabled:cursor-not-allowed disabled:opacity-30 ${focus} ${key === day ? "bg-blue-600 font-semibold text-white" : key === dayKey(now) ? "border border-blue-500 text-blue-400" : "text-gray-200 enabled:hover:bg-gray-700"}`}>
                                          {date.getDate()}
                                    </button>
                              )
                        })}
                  </div>
            </div>
      )
}

const Times = ({ day, time, onPick }) => {
      const list = useRef(null)
      const now = new Date()
      const open = TIMES.filter((t) => new Date(`${day}T${t}`) > now)

      // Start the list at the chosen time, or at the start of the working day.
      useEffect(() => {
            const el = list.current.querySelector('[aria-pressed="true"]') || list.current.querySelector('[data-time="09:00"]')
            if (el) list.current.scrollTop = el.offsetTop - 4
      }, [])

      return (
            <div ref={list} className={`${popover} right-0 max-h-64 w-full min-w-[9rem] overflow-y-auto p-1`}>
                  {open.map((t) => (
                        <button key={t} type="button" data-time={t} onClick={() => onPick(t)} aria-pressed={t === time} className={`block w-full rounded-lg px-3 py-2 text-left text-sm tabular-nums ${focus} ${t === time ? "bg-blue-600 text-white" : "text-gray-200 hover:bg-gray-700"}`}>{timeLabel(t)}</button>
                  ))}
                  {!open.length && <p className="px-3 py-2 text-sm text-gray-400">No times left today.</p>}
            </div>
      )
}

const SchedulePicker = ({ value, onChange }) => {
      const [open, setOpen] = useState("") // "date" | "time"
      const root = useRef(null)
      const now = new Date()
      const [day = "", time = ""] = value.split("T")

      useEffect(() => {
            if (!open) return
            const close = (e) => { if (e.type === "keydown" ? e.key === "Escape" : !root.current.contains(e.target)) setOpen("") }
            document.addEventListener("pointerdown", close)
            document.addEventListener("keydown", close)
            return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close) }
      }, [open])

      // Choosing a day moves straight on to the time.
      const pickDay = (next) => {
            const keep = time || "09:00"
            const fallback = TIMES.find((t) => new Date(`${next}T${t}`) > now) || keep
            onChange(`${next}T${new Date(`${next}T${keep}`) > now ? keep : fallback}`)
            setOpen("time")
      }

      return (
            <div ref={root} className="space-y-2">
                  <div className="grid grid-cols-[1.4fr_1fr] gap-2">
                        <div className="relative">
                              <Trigger icon={<FiCalendar aria-hidden="true" />} open={open === "date"} onClick={() => setOpen(open === "date" ? "" : "date")}>
                                    {day ? new Date(`${day}T00:00`).toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" }) : "Pick a date"}
                              </Trigger>
                              {open === "date" && <Calendar day={day} onPick={pickDay} />}
                        </div>
                        <div className="relative">
                              <Trigger icon={<FiClock aria-hidden="true" />} open={open === "time"} disabled={!day} onClick={() => setOpen(open === "time" ? "" : "time")}>
                                    {time ? timeLabel(time) : "Time"}
                              </Trigger>
                              {open === "time" && <Times day={day} time={time} onPick={(t) => { onChange(`${day}T${t}`); setOpen("") }} />}
                        </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                        {presets(now).map(([label, date]) => (
                              <button key={label} type="button" onClick={() => { onChange(toValue(date)); setOpen("") }} aria-pressed={value === toValue(date)} className={`rounded-full border px-3 py-1 text-xs ${focus} ${value === toValue(date) ? "border-blue-500 bg-blue-500/10 text-blue-400" : "border-gray-700 text-gray-400 hover:bg-gray-700"}`}>{label}</button>
                        ))}
                  </div>
                  {value && new Date(value) <= now && <p className="text-xs text-red-400">That time has passed. Pick a later one.</p>}
            </div>
      )
}

export default SchedulePicker
