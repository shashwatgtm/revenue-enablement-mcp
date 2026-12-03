// Exact logic for the public read. Same pages read, same rows. No model here.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', ndash: '-', mdash: '-', hellip: '...', middot: '.', bull: '.', reg: '', trade: '', copy: '' };

export function decodeEntities(s) {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : ' ';
    }
    const v = ENTITIES[e.toLowerCase()];
    return v === undefined ? m : v;
  });
}

// Visible text only: drop scripts, styles, svg, templates, hidden blocks and comments.
export function extractText(html) {
  let h = String(html || '');
  h = h.replace(/<!--[\s\S]*?-->/g, ' ');
  h = h.replace(/<(script|style|noscript|svg|template|iframe|head|canvas|select)\b[\s\S]*?<\/\1>/gi, ' ');
  h = h.replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/td|\/th|\/section|\/article|\/header|\/footer|\/button|\/a|\/span|\/label|\/dd|\/dt)\b[^>]*>/gi, '$&\n');
  h = h.replace(/<[^>]+>/g, ' ');
  h = decodeEntities(h);
  return normalizeSpace(h, true);
}

export function normalizeSpace(s, keepLines = false) {
  let t = String(s).replace(/[‘’‛′]/g, "'").replace(/[“”″]/g, '"')
    .replace(/[‐-―−]/g, '-').replace(/ /g, ' ').replace(/[​-‍﻿]/g, '');
  if (keepLines) return t.split('\n').map(l => l.replace(/[ \t\r\f\v]+/g, ' ').trim()).filter(Boolean).join('\n');
  return t.replace(/\s+/g, ' ').trim();
}

export function sentences(text) {
  const out = [];
  for (const line of String(text).split('\n')) {
    const parts = line.split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/);
    for (const p of parts) {
      const s = p.trim();
      if (s.length >= 3 && s.length <= 420) out.push(s);
    }
  }
  return out;
}

// Phrase lists. Each entry: [class, regex]. Regex runs on the lower-cased sentence.
export function verbatimOnPage(sentence, pageText) {
  const s = normalizeSpace(sentence);
  if (s.length < 20) return false;
  return normalizeSpace(pageText).includes(s);
}
