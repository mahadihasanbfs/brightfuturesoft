import { useEffect, useState } from "react"
import { canAskPush, enablePush, pushBlocked } from "./push"

// Notifications are meant to be on for everyone, so the banner stays until this device allows them.
// The browser itself still needs one click from each person; a website cannot switch them on for them.
export default function PushPrompt({ userId }) {
      const [state, setState] = useState(() => (canAskPush() ? "ask" : pushBlocked() ? "blocked" : "ok"))
      useEffect(() => { enablePush().catch(() => {}) }, [userId])
      if (state === "ok") return null
      const turnOn = () => enablePush(true).catch(() => {}).finally(() => setState(canAskPush() ? "ask" : pushBlocked() ? "blocked" : "ok"))
      return (
            <div className="flex flex-wrap items-center gap-3 border-b border-gray-700 bg-gray-800 px-4 py-2 text-sm text-gray-200" role="status">
                  <span className="flex-1">
                        {state === "ask"
                              ? "Company notifications are off on this device. Turn them on so you do not miss announcements."
                              : "Notifications are blocked. Click the icon beside the web address, allow Notifications, then reload."}
                  </span>
                  {state === "ask" && <button type="button" className="rounded-md bg-blue-600 px-3 py-1.5 font-semibold text-white" onClick={turnOn}>Turn on</button>}
            </div>
      )
}
