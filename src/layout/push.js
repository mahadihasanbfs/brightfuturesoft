import { base_url } from "./Title"
import { Capacitor, registerPlugin } from "@capacitor/core"
import { isNativeApp } from "../nativeApp"

export const pushApi = async (path, { method = "GET", body } = {}) => {
      const res = await fetch(`${base_url}/push${path}`, {
            method,
            headers: { "content-type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
            body: body && JSON.stringify(body),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || json.success === false) throw new Error(json.message || "Request failed")
      return json.data
}

// Android app: our own background service checks the server (no Firebase).
const androidApp = Capacitor.getPlatform() === "android"
const Notify = registerPlugin("Notify")
let listening = false
const webReady = !isNativeApp && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window
let device = null

const toBytes = (key) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))

// True when the website can still ask for permission (it must be asked from a button click).
export const canAskPush = () => webReady && Notification.permission === "default"

export const pushBlocked = () => webReady && Notification.permission === "denied"

// Registers this browser or phone for the signed-in person. ask = show the permission prompt if needed.
export async function enablePush(ask = false) {
      if (androidApp) {
            if (!listening) {
                  listening = true
                  Notify.addListener("open", async ({ url }) => {
                        if (!url?.startsWith("/dashboard/")) return
                        await pushApi("/read", { method: "POST", body: { url } }).catch(() => {})
                        if (window.location.pathname !== url) window.location.assign(url)
                  })
            }
            let token = localStorage.getItem("push-device-token")
            if (!token) {
                  token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("")
                  localStorage.setItem("push-device-token", token)
            }
            device = { kind: "android", token }
            await pushApi("/devices", { method: "POST", body: device })
            await Notify.start({ url: `${base_url}/push/inbox`, token })
            return
      }
      if (!webReady) return
      if (ask && Notification.permission === "default") await Notification.requestPermission()
      if (Notification.permission !== "granted") return
      const { publicKey } = await pushApi("/config")
      if (!publicKey) return
      const registration = await navigator.serviceWorker.register("/push-sw.js")
      await navigator.serviceWorker.ready
      const subscription = (await registration.pushManager.getSubscription()) || (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(publicKey) }))
      device = { kind: "web", subscription: subscription.toJSON() }
      await pushApi("/devices", { method: "POST", body: device })
}

// Android only: opens the phone's settings for the permanent "running" notice so it can be switched off.
export const canHideNotice = androidApp
export const hideNotice = () => Notify.hideNotice().catch(() => {})

// Signing out: this device stops receiving that person's notifications. The token is read before it is cleared.
export function disablePush() {
      if (device) pushApi("/devices", { method: "DELETE", body: device }).catch(() => {})
      device = null
      if (androidApp) {
            localStorage.removeItem("push-device-token")
            Notify.stop().catch(() => {})
      }
}
