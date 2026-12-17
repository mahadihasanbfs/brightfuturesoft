// Draws a PDF as pictures. Phone browsers and app web views cannot (or refuse to) show one in a frame.
import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

export default function PdfPages({ url, title }) {
      const box = useRef(null);
      const [state, setState] = useState('loading'); // loading | ready | error

      useEffect(() => {
            let stopped = false;
            let task;
            const host = box.current;
            (async () => {
                  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs'); // loaded only when a resume is opened
                  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
                  task = pdfjs.getDocument({ url });
                  const pdf = await task.promise;
                  host.replaceChildren();
                  for (let n = 1; n <= pdf.numPages && !stopped; n += 1) {
                        const page = await pdf.getPage(n);
                        const fit = Math.min(host.clientWidth - 24, 900) / page.getViewport({ scale: 1 }).width;
                        const view = page.getViewport({ scale: fit * Math.min(window.devicePixelRatio || 1, 2) });
                        const canvas = document.createElement('canvas');
                        canvas.width = view.width;
                        canvas.height = view.height;
                        canvas.setAttribute('role', 'img');
                        canvas.setAttribute('aria-label', `${title}, page ${n} of ${pdf.numPages}`);
                        await page.render({ canvasContext: canvas.getContext('2d'), viewport: view }).promise;
                        if (stopped) return;
                        host.append(canvas);
                        setState('ready');
                  }
            })().catch(() => !stopped && setState('error'));
            return () => { stopped = true; task?.destroy(); };
      }, [url, title]);

      return (
            <div className="rv-pdf">
                  {state === 'loading' && <p><Loader2 size={24} className="animate-spin" /> Opening pages…</p>}
                  {state === 'error' && <p>This PDF could not be shown. Use Download or Open.</p>}
                  <div ref={box} />
            </div>
      );
}
