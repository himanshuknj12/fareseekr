// Turns the plain-text files in /content into pages. Format: @@slug|H or C|City|keyword, T: title, D: description, ## heading, - list, 1. list, Q: / A:
import fs from 'node:fs';
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const strip = s => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
export const inline = s => esc(s).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${u}"${/^http/.test(u) ? ' rel="noopener"' : ''}>${t}</a>`);
export function parse(file, vars = {}) {
  let src = fs.readFileSync(file, 'utf8'); for (const k in vars) src = src.replaceAll(`{{${k}}}`, vars[k]);
  return src.split(/^@@/m).slice(1).map(block => {
    const [head, ...lines] = block.trim().split('\n'), [slug, type, city, keyword] = head.split('|');
    const p = { slug, type, city: city || '', keyword: keyword || '', faq: [], words: 0, lead: '' }; let html = '', list = '', q = '';
    const close = () => { if (list) { html += `</${list}>`; list = ''; } };
    for (const l of lines.filter(Boolean)) {
      if (l.startsWith('T: ')) { p.title = l.slice(3); continue; }
      if (l.startsWith('D: ')) { p.desc = l.slice(3); continue; }
      p.words += strip(l).split(/\s+/).length;
      if (l.startsWith('Q: ')) { q = l.slice(3); continue; }
      if (l.startsWith('A: ')) { p.faq.push([q, l.slice(3)]); continue; }
      const m = l.match(/^(-|\d+\.) (.*)/), want = m ? (m[1] === '-' ? 'ul' : 'ol') : '';
      if (want !== list) { close(); if (want) html += `<${want}>`; list = want; }
      if (m) html += `<li>${inline(m[2])}</li>`;
      else if (l.startsWith('## ')) html += `<h2>${inline(l.slice(3))}</h2>`;
      else { p.lead ||= l; html += `<p>${inline(l)}</p>`; }
    }
    close(); p.html = html;
    p.faqHtml = p.faq.length ? p.faq.map(([a, b]) => `<h3>${inline(a)}</h3><p>${inline(b)}</p>`).join('') : '';
    return p;
  });
}
