// Scheduled times are kept as local "YYYY-MM-DDTHH:mm", the same shape a datetime input uses.
const two = (n) => String(n).padStart(2, "0")
export const dayKey = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
export const toValue = (d) => `${dayKey(d)}T${two(d.getHours())}:${two(d.getMinutes())}`

const at = (now, days, hour, minute = 0) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour, minute)

export const presets = (now) => [
      ["In 1 hour", new Date(Math.ceil((now.getTime() + 3600000) / 300000) * 300000)],
      ["Tonight", at(now, 0, 20)],
      ["Tomorrow", at(now, 1, 9)],
      ["Next Sunday", at(now, 7 - now.getDay(), 9)],
].filter(([, date]) => date > now)

// Weeks start on Sunday. Blank cells before the 1st are null.
export const monthCells = (year, month) => [
      ...Array(new Date(year, month, 1).getDay()).fill(null),
      ...Array.from({ length: new Date(year, month + 1, 0).getDate() }, (_, i) => new Date(year, month, i + 1)),
]

// Every half hour of the day, as "HH:mm".
export const TIMES = Array.from({ length: 48 }, (_, i) => `${two(Math.floor(i / 2))}:${i % 2 ? "30" : "00"}`)
