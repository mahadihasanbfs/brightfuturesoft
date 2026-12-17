import { useEffect, useRef, useState } from "react"
import { FiBold, FiHash, FiItalic, FiList, FiRotateCcw, FiRotateCw, FiSmile } from "react-icons/fi"
import { toggleBullets, toggleStyle } from "./textStyle"

// ponytail: a short company-post set; the system emoji keyboard covers the rest.
const EMOJI = ["😀", "😊", "😍", "🤩", "😎", "🤝", "👏", "🙌", "👍", "💪", "🙏", "👇", "👉", "✅", "❌", "⭐", "✨", "🔥", "🎉", "🎊", "🚀", "💡", "🎯", "📢", "📌", "📈", "💻", "📱", "🛠️", "⚙️", "🔒", "🌐", "📅", "⏰", "📍", "📞", "✉️", "💼", "🏆", "❤️", "💙", "🇧🇩"]

const tool = "inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-400 hover:bg-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"

const PostEditor = ({ value, onChange }) => {
      const box = useRef(null)
      const [emoji, setEmoji] = useState(false)

      // Grow with the text instead of scrolling inside a small box.
      useEffect(() => {
            const el = box.current
            el.style.height = "auto"
            el.style.height = `${Math.min(el.scrollHeight, 560)}px`
      }, [value])

      // insertText keeps the browser's own undo history, which setting the value would wipe.
      const insert = (next, start = box.current.selectionStart, end = box.current.selectionEnd) => {
            const el = box.current
            el.focus()
            el.setSelectionRange(start, end)
            if (!document.execCommand("insertText", false, next)) onChange(value.slice(0, start) + next + value.slice(end))
      }

      const style = (name) => {
            const { selectionStart: start, selectionEnd: end } = box.current
            if (start === end) return box.current.focus()
            const next = toggleStyle(name, value.slice(start, end))
            insert(next)
            box.current.setSelectionRange(start, start + next.length)
      }

      const bullets = () => {
            const { selectionStart, selectionEnd } = box.current
            const start = value.lastIndexOf("\n", selectionStart - 1) + 1
            const newline = value.indexOf("\n", selectionEnd)
            const end = newline === -1 ? value.length : newline
            insert(toggleBullets(value.slice(start, end)), start, end)
      }

      const history = (command) => {
            box.current.focus()
            document.execCommand(command)
      }

      const onKeyDown = (event) => {
            if (event.key === "Escape") return setEmoji(false)
            const key = event.key.toLowerCase()
            if (!(event.metaKey || event.ctrlKey) || (key !== "b" && key !== "i")) return
            event.preventDefault()
            style(key === "b" ? "bold" : "italic")
      }

      const tools = [
            ["Bold (select text first)", FiBold, () => style("bold")],
            ["Italic (select text first)", FiItalic, () => style("italic")],
            ["Bullet list", FiList, bullets],
            ["Hashtag", FiHash, () => insert(/(^|\s)$/.test(value.slice(0, box.current.selectionStart)) ? "#" : " #")],
            ["Emoji", FiSmile, () => setEmoji((open) => !open)],
            ["Undo", FiRotateCcw, () => history("undo")],
            ["Redo", FiRotateCw, () => history("redo")],
      ]

      const words = value.trim() ? value.trim().split(/\s+/).length : 0
      const hashtags = (value.match(/#[\p{L}\p{M}\p{N}_]+/gu) || []).length
      const fancy = /[\u{1D400}-\u{1D7FF}]/u.test(value)

      return (
            <div onKeyDown={onKeyDown}>
                  <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-1 border-b border-gray-700 px-3 py-2">
                        {tools.map(([label, Icon, action]) => (
                              // Keep the text selection: a normal mouse press would move focus to the button.
                              <button key={label} type="button" title={label} aria-label={label} aria-expanded={Icon === FiSmile ? emoji : undefined} onMouseDown={(e) => e.preventDefault()} onClick={action} className={tool}>
                                    <Icon aria-hidden="true" />
                              </button>
                        ))}
                  </div>

                  {emoji && (
                        <div className="flex flex-wrap gap-1 border-b border-gray-700 px-3 py-2">
                              {EMOJI.map((e) => (
                                    <button key={e} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => insert(e)} className={`${tool} text-lg`}>{e}</button>
                              ))}
                        </div>
                  )}

                  <textarea ref={box} value={value} onChange={(e) => onChange(e.target.value)} rows={5} aria-label="Post text" placeholder="What do you want to share?" className="block w-full resize-none border-0 bg-transparent p-5 text-base leading-7 text-white outline-none" />

                  <p className="flex flex-wrap gap-x-4 px-5 py-3 text-xs tabular-nums text-gray-500">
                        <span>{words} {words === 1 ? "word" : "words"}</span>
                        <span className={hashtags > 30 ? "text-red-400" : ""}>{hashtags} {hashtags === 1 ? "hashtag" : "hashtags"}{hashtags > 30 && ", Instagram allows 30"}</span>
                        {value && <span>Draft saved on this device</span>}
                        {fancy && <span className="text-amber-400">Styled letters are not searchable or read well by screen readers. Use them for short highlights.</span>}
                  </p>
            </div>
      )
}

export default PostEditor
