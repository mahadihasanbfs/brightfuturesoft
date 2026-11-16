import { Capacitor } from "@capacitor/core"

// True inside the Android / iOS app shell. The app shows only the staff dashboard (and sign-in).
export const isNativeApp = Capacitor.isNativePlatform()

// Called once the first screen is on its way: hides the splash and colours the system bars to match the theme.
export async function setupNativeShell(theme) {
      if (!isNativeApp) return
      try {
            const [{ SplashScreen }, { StatusBar, Style }] = await Promise.all([
                  import("@capacitor/splash-screen"),
                  import("@capacitor/status-bar"),
            ])
            await StatusBar.setStyle({ style: theme === "light" ? Style.Light : Style.Dark })
            if (Capacitor.getPlatform() === "android") await StatusBar.setBackgroundColor({ color: theme === "light" ? "#FFFFFF" : "#111827" })
            await SplashScreen.hide({ fadeOutDuration: 250 })
      } catch { /* plugin missing in a browser: nothing to do */ }
}

// Android back button: go back inside the app, close it only from the first screen.
export async function handleBackButton() {
      if (!isNativeApp) return () => {}
      try {
            const { App } = await import("@capacitor/app")
            const sub = await App.addListener("backButton", ({ canGoBack }) => {
                  if (canGoBack && window.location.pathname !== "/dashboard/home") window.history.back()
                  else App.exitApp()
            })
            return () => sub.remove()
      } catch { return () => {} }
}
