
import './App.css';
import { RouterProvider } from 'react-router-dom';
import { route } from './Routers/Route/Route';
import { appRoute } from './Routers/Route/appRoute';
import { handleBackButton, isNativeApp, setupNativeShell } from './nativeApp';
import { useEffect } from 'react';

import { Analytics } from "@vercel/analytics/react"

function App() {
      useEffect(() => {
            let theme = 'dark';
            try { theme = localStorage.getItem('dash-theme') === 'light' ? 'light' : 'dark'; } catch { /* default */ }
            setupNativeShell(theme);
            if (window.__bfsSplashDone) window.__bfsSplashDone();
            const off = handleBackButton();
            return () => { off.then((fn) => fn()); };
      }, []);

      return (
            <div>

                  <Analytics />

                  <RouterProvider router={isNativeApp ? appRoute : route}></RouterProvider>

            </div>

      );
}

export default App;
