import { useEffect, useRef, useState } from 'react';
import { useReactToPrint } from 'react-to-print';
import { Download, Printer, Share2, ZoomIn, ZoomOut } from 'lucide-react';
import { Modal, toastError } from '../ui';
import { A4_PAGE_STYLE } from './Documents';
import { inApp, savePdf } from './pdf';
import './doc.css';

const SHEET = 794; // 210mm in CSS pixels

// The sheet shrunk to the space available; tap the zoom button to read it at full size.
function Paper({ children }) {
      const box = useRef(null);
      const [fit, setFit] = useState(1);
      const [full, setFull] = useState(false);

      useEffect(() => {
            const watch = new ResizeObserver(([entry]) => setFit(Math.min(1, entry.contentRect.width / SHEET)));
            watch.observe(box.current);
            return () => watch.disconnect();
      }, []);

      return (
            <div className="doc-stage">
                  <div ref={box} className="doc-scroll">
                        <div className="doc-paper" style={{ zoom: full ? 1 : fit }}>{children}</div>
                  </div>
                  {fit < 1 && (
                        <button type="button" className="doc-zoom" onClick={() => setFull(!full)}>
                              {full ? <ZoomOut size={18} /> : <ZoomIn size={18} />} {full ? 'Fit page' : 'Zoom in'}
                        </button>
                  )}
            </div>
      );
}

// Popup shared by payslips and invoices: summary, page preview, download and print.
export default function DocModal({ title, name, onClose, summary, actions, children, renderDoc }) {
      const ref = useRef(null);
      const [busy, setBusy] = useState(false);
      const print = useReactToPrint({ contentRef: ref, documentTitle: name, pageStyle: A4_PAGE_STYLE });
      const app = inApp();

      const download = async () => {
            setBusy(true);
            try {
                  await savePdf(ref.current, name);
            } catch (err) {
                  toastError(err);
            } finally {
                  setBusy(false);
            }
      };

      return (
            <Modal title={title} onClose={onClose} wide className="doc-modal">
                  <div className="doc-content">
                        {summary}
                        <Paper>{renderDoc(ref)}</Paper>
                        {children}
                  </div>
                  <div className="doc-actions">
                        {actions && <div className="doc-more">{actions}</div>}
                        {!app && <button type="button" className="doc-btn tonal" onClick={print}><Printer size={18} /> Print</button>}
                        <button type="button" className="doc-btn filled" onClick={download} disabled={busy}>
                              {app ? <Share2 size={18} /> : <Download size={18} />}
                              {busy ? 'Preparing…' : app ? 'Save or print' : 'Download PDF'}
                        </button>
                  </div>
            </Modal>
      );
}

export const Figures = ({ items }) => (
      <div className="doc-figures">
            {items.map(([label, value, tone, hint]) => (
                  <div key={label} data-tone={tone}>
                        <span>{label}</span>
                        <b>{value}</b>
                        {hint && <small>{hint}</small>}
                  </div>
            ))}
      </div>
);
