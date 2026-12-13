export function parseHeading(line: string) {
  const match = line.match(/^(#{1,6})\s+(.+)$/);
  if (!match) return;
  return { level: match[1].length, text: match[2].replace(/\s*\{[^}]*\}\s*$/, '').trim() };
}

// Include nested headings, but never treat comments inside a code sample as headings.
export function bookSection(markdown: string, title: string) {
  const lines = markdown.split(/\r?\n/);
  let start = -1;
  let level = 0;
  let fence = '';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (fence) {
      const closing = line.trim();
      if (closing.startsWith(fence) && /^(`+|~+)$/.test(closing)) fence = '';
      continue;
    }
    const opening = line.match(/^\s*(`{3,}|~{3,})/);
    if (opening) {
      fence = opening[1];
      continue;
    }
    const heading = parseHeading(line);
    if (!heading) continue;
    if (start !== -1 && heading.level <= level) return lines.slice(start, i).join('\n').trim();
    if (start === -1 && heading.text === title) {
      start = i;
      level = heading.level;
    }
  }
  return start === -1 ? '' : lines.slice(start).join('\n').trim();
}
