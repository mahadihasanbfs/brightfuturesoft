import { createElement } from 'react';
import { AppWindow, Bug, CheckCircle2, Clock3, KeyRound, MonitorSmartphone, XCircle } from 'lucide-react';

export const STATUS = {
      pending: { label: 'Pending', tone: 'warn', icon: createElement(Clock3, { size: 14 }) },
      approved: { label: 'Approved', tone: 'good', icon: createElement(CheckCircle2, { size: 14 }) },
      rejected: { label: 'Rejected', tone: 'bad', icon: createElement(XCircle, { size: 14 }) },
};

const TYPE = {
      Bug: { color: 'red', icon: createElement(Bug, { size: 20 }) },
      Access: { color: 'violet', icon: createElement(KeyRound, { size: 20 }) },
      Device: { color: 'teal', icon: createElement(MonitorSmartphone, { size: 20 }) },
};
// Older issues have no type.
export const typeOf = (type) => TYPE[type] || { color: 'blue', icon: createElement(AppWindow, { size: 20 }) };

export const shortDate = (time) => (time ? new Date(time).toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short' }) : '');

export const fullDate = (time) => (time ? new Date(time).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }) : '-');

// Own issues can be withdrawn; other people's can be accepted or rejected. Closed ones can be deleted.
export const actionsFor = (issue, userName) => {
      const open = issue.status !== 'approved';
      const own = userName === issue.author_name;
      const review = open && !own && issue.status !== 'rejected';
      return { accept: review, reject: review, remove: !review };
};

// Splits a stored description into the form's type/urgency line, the text and the screenshots.
export const readIssue = (body = '') => {
      const doc = new DOMParser().parseFromString(body, 'text/html');
      const meta = doc.body.firstElementChild?.textContent.match(/^Type: (.+?) · Urgency: (.+)$/);
      if (meta) doc.body.firstElementChild.remove();
      const shots = [...doc.querySelectorAll('img')].map((img) => img.getAttribute('src') || '').filter((src) => /^(data:image\/|https:\/\/)/i.test(src));
      doc.querySelectorAll('img').forEach((img) => (img.parentElement.tagName === 'P' && !img.parentElement.textContent.trim() ? img.parentElement : img).remove());
      const html = doc.body.innerHTML;
      doc.body.querySelectorAll('br, p, li, div').forEach((el) => el.after(' '));
      return { type: meta?.[1], urgency: meta?.[2], html, text: doc.body.textContent.replace(/\s+/g, ' ').trim(), shots };
};

const ALLOWED = new Set(['P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'UL', 'OL', 'LI', 'A', 'SPAN', 'DIV', 'H1', 'H2', 'H3', 'H4', 'BLOCKQUOTE', 'PRE', 'CODE']);
const DROPPED = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'MATH']);

// Descriptions are written by other people: rebuild them from allowed tags only, with no attributes except safe links.
export const safeHtml = (html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const copy = (from, into) => from.childNodes.forEach((node) => {
            if (node.nodeType === 3) return into.append(node.textContent);
            const tag = node.nodeName.toUpperCase();
            if (node.nodeType !== 1 || DROPPED.has(tag)) return;
            if (!ALLOWED.has(tag)) return copy(node, into);
            const el = doc.createElement(tag);
            const href = node.getAttribute('href') || '';
            if (tag === 'A' && /^(https?:|mailto:)/i.test(href)) Object.entries({ href, target: '_blank', rel: 'noopener noreferrer' }).forEach(([k, v]) => el.setAttribute(k, v));
            copy(node, el);
            into.append(el);
      });
      const out = doc.createElement('div');
      copy(doc.body, out);
      return out.innerHTML;
};
