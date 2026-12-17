import { Capacitor } from '@capacitor/core';

export const inApp = () => Capacitor.isNativePlatform();

// Draws the A4 sheet off screen at its true size, so phone zoom and the popup never cut it.
const toPdf = async (sheet) => {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas-pro'), import('jspdf')]);
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:-10000px;top:0;width:210mm;background:#fff';
      const copy = sheet.cloneNode(true);
      copy.style.boxShadow = 'none';
      host.appendChild(copy);
      document.body.appendChild(host);
      try {
            await document.fonts.ready;
            const canvas = await html2canvas(copy, { scale: 2, useCORS: true, backgroundColor: '#ffffff', windowWidth: 1200 });
            const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
            const image = canvas.toDataURL('image/jpeg', 0.95);
            const height = (canvas.height * 210) / canvas.width;
            if (height <= 297 * 1.2) {
                  // A little over one page: shrink to fit it.
                  const width = height > 297 ? (210 * 297) / height : 210;
                  pdf.addImage(image, 'JPEG', (210 - width) / 2, 0, width, Math.min(height, 297));
            } else {
                  for (let done = 0; done < height - 1; done += 297) {
                        if (done) pdf.addPage();
                        pdf.addImage(image, 'JPEG', 0, -done, 210, height);
                  }
            }
            return pdf;
      } finally {
            host.remove();
      }
};

// Browser: saves the file. Phone app: the web view cannot, so it opens the share sheet (save, send or print).
export const savePdf = async (sheet, name) => {
      const file = `${name.replace(/[^\w\- ]+/g, '').trim() || 'document'}.pdf`;
      const pdf = await toPdf(sheet);
      if (!inApp()) return pdf.save(file);
      const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
      const { uri } = await Filesystem.writeFile({ path: file, data: pdf.output('datauristring').split(',')[1], directory: Directory.Cache });
      try {
            await Share.share({ title: file, files: [uri] });
      } catch (err) {
            if (!/cancel/i.test(err.message)) throw err;
      }
};
