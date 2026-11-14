import type { Reference, Resource, SummaryPoint } from './types';

function cleanInline(text: string) {
  return text.replace(/^\s{0,3}#{1,6}\s*/, '').replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1').replace(/^\*{1,3}|\*{1,3}$/g, '').replace(/^_{1,3}|_{1,3}$/g, '').replace(/`/g, '').replace(/\s+/g, ' ').trim();
}

function slugify(text: string) {
  return text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'new-article';
}

function cleanBullet(line: string) {
  return line.replace(/^\s*(?:[-*+]\s+|\d+[.)]\s+)/, '').trim();
}

function parseList(lines: string[]) {
  return lines.map(cleanBullet).filter(Boolean);
}

function extractUrl(text: string) {
  const markdownLink = text.match(/\]\((https?:\/\/[^)]+)\)/i)?.[1];
  const plainUrl = text.match(/https?:\/\/[^\s)\]]+/i)?.[0];
  return (markdownLink || plainUrl || '').replace(/[),.]+$/, '');
}

function stripLinks(text: string) {
  return text
    .replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g, '$1')
    .replace(/https?:\/\/[^\s)\]]+/g, '')
    .trim();
}

function parseSummaryPoint(entry: string): SummaryPoint {
  const boldLead = entry.match(/^\*\*(.+?)\*\*\s*(?:[:—–-]\s*)?(.*)$/);
  if (boldLead) {
    return {
      title: boldLead[1].replace(/[:：]$/, '').trim().slice(0, 120),
      explanation: boldLead[2].replace(/^[:：—–-]\s*/, '').trim() || boldLead[1].replace(/[:：]$/, '').trim(),
    };
  }
  const lead = entry.match(/^(.{3,90}?)\s*[:—–]\s*(.+)$/);
  if (lead) return { title: lead[1].trim(), explanation: lead[2].trim() };
  const clean = entry.replace(/\*\*/g, '').trim();
  return { title: clean.slice(0, 100), explanation: clean };
}

function parseResourceItem(item: string, kind: Resource['kind']): Resource | null {
  const url = extractUrl(item);
  const withoutUrl = stripLinks(item).replace(/^\*\*(.+?)\*\*/, '$1').trim();
  const titleMatch = withoutUrl.match(/^(.{2,140}?)(?:\s+[—–-]\s+|\s+by\s+)(.+)$/i);
  const title = (titleMatch?.[1] ?? withoutUrl).replace(/^[-*\s]+|[*\s]+$/g, '').trim();
  const detail = titleMatch?.[2]?.trim() ?? '';
  if (title.length < 3) return null;
  const authorMatch = detail.match(/^(?:by\s+)?([^.(]+?)(?:\.|,\s*(?:why|because)|\s+—|$)/i);
  return {
    title,
    kind,
    author: authorMatch?.[1]?.trim() || undefined,
    description: detail || undefined,
    why_read: detail || undefined,
    url: url || undefined,
    status: 'unread',
  };
}


const CATEGORY_RULES: Array<[string, string[]]> = [
  ['Evolution & Life', ['evolution', 'biology', 'gene', 'natural selection', 'darwin', 'species', 'animal', 'life']],
  ['Civilisation & History', ['history', 'civilisation', 'civilization', 'rome', 'roman', 'empire', 'ancient', 'medieval', 'archaeology']],
  ['Geopolitics & Power', ['geopolitics', 'power', 'nation', 'state', 'international relations', 'politics', 'border', 'war']],
  ['Human Nature', ['consciousness', 'psychology', 'human nature', 'mind', 'behaviour', 'behavior', 'choice', 'belief', 'cognition']],
  ['Economics', ['econom', 'market', 'incentive', 'capitalism', 'trade', 'money', 'price', 'oil', 'wealth']],
  ['Technology & Future', ['technology', 'artificial intelligence', 'computer', 'internet', 'innovation', 'machine learning', 'future']],
  ['Religion & Belief', ['religion', 'god', 'theology', 'faith', 'mythology', 'ritual', 'spirituality']],
  ['Science & Cosmos', ['science', 'physics', 'universe', 'cosmos', 'space', 'astronomy', 'quantum', 'cosmology']],
  ['Geography & Earth', ['geography', 'climate', 'earth', 'geology', 'river', 'mountain', 'continent', 'tectonic', 'environment']],
  ['Language & Culture', ['language', 'linguistic', 'culture', 'communication', 'writing', 'words']],
];

export function inferArticleCategory(title: string, subtitle: string, content: string, explicit = '') {
  const normalExplicit = cleanInline(explicit).replace(/^(uncategorised|uncategorized)$/i, '');
  if (normalExplicit) return normalExplicit.slice(0, 60);
  const haystack = `${title} ${subtitle} ${content.slice(0, 5000)}`.toLowerCase();
  const ranked = CATEGORY_RULES.map(([category, terms]) => ({ category, score: terms.reduce((score, term) => score + (title.toLowerCase().includes(term) ? 100 : haystack.includes(term) ? 1 : 0), 0) })).sort((a, b) => b.score - a.score);
  return ranked[0]?.score ? ranked[0].category : 'Ideas & Philosophy';
}

export function parseArticleMarkdown(raw: string) {
  const text = raw.replace(/\r\n/g, '\n').trim();
  const lines = text.split('\n');
  const titleLine = lines.find((line) => /^\s*#\s+/.test(line));
  const title = titleLine
    ? cleanInline(titleLine.replace(/^\s*#\s+/, '')).slice(0, 140)
    : cleanInline(lines.find((line) => line.trim()) ?? 'Untitled article').slice(0, 140);
  const firstIndex = titleLine ? lines.indexOf(titleLine) : -1;

  let subtitle = '';
  if (firstIndex >= 0) {
    for (let i = firstIndex + 1; i < lines.length; i++) {
      const candidate = lines[i].trim();
      if (!candidate) continue;
      if (/^#{1,6}\s/.test(candidate)) break;
      if (/^\*.*\*$/.test(candidate) || /^>/.test(candidate)) {
        subtitle = cleanInline(candidate.replace(/^>\s?/, ''));
        break;
      }
      if (/^\*\*(Category|Topics):\*\*/i.test(candidate)) continue;
      if (candidate.length > 20) { subtitle = cleanInline(candidate); break; }
    }
  }

  const sections: { heading: string; lines: string[] }[] = [];
  let current = { heading: '', lines: [] as string[] };
  for (const line of lines) {
    const heading = line.match(/^#{2,3}\s+(.+)/);
    if (heading) {
      sections.push(current);
      current = { heading: heading[1].trim(), lines: [] };
    } else {
      current.lines.push(line);
    }
  }
  sections.push(current);

  const summarySection = sections.find((section) => /summary|key takeaways|10.?point|ten.?point|main ideas|in brief/i.test(section.heading));
  const summary = (summarySection ? parseList(summarySection.lines) : []).slice(0, 10).map(parseSummaryPoint);

  const resourceSections = sections.filter((section) =>
    /further reading|reading list|recommended (books|reading|resources)|books|articles to read|external articles|essays to read/i.test(section.heading)
  );
  const resources: Resource[] = [];
  for (const section of resourceSections) {
    const isBook = /book/i.test(section.heading);
    const kind: Resource['kind'] = isBook ? 'book' : /paper|research/i.test(section.heading) ? 'paper' : 'article';
    for (const item of parseList(section.lines)) {
      const resource = parseResourceItem(item, kind);
      if (resource) resources.push(resource);
    }
  }

  const referenceSection = sections.find((section) => /references|sources|bibliography|citations|works cited/i.test(section.heading));
  const references: Reference[] = referenceSection ? parseList(referenceSection.lines).map((item) => ({
    title: stripLinks(item).replace(/\*\*/g, '').trim(),
    url: extractUrl(item) || undefined,
  })).filter((reference) => reference.title || reference.url) : [];

  const excluded = /summary|key takeaways|10.?point|ten.?point|main ideas|in brief|further reading|reading list|recommended (books|reading|resources)|books|articles to read|external articles|essays to read|references|sources|bibliography|citations|works cited/i;
  const bodySections = sections.filter((section) => !excluded.test(section.heading));
  let content = bodySections.map((section) => `${section.heading ? `## ${section.heading}\n` : ''}${section.lines.join('\n').trim()}`).filter(Boolean).join('\n\n').trim();
  content = content
    .replace(/^\s*#\s+.*(?:\n|$)/, '')
    .replace(/^\s*\*\*(?:Category|Topics):\*\*[^\n]*(?:\n|$)/gim, '')
    .replace(/^\s*\*[^*\n]+\*\s*(?:\n|$)/, '')
    .replace(/^\s*>\s*[^\n]+(?:\n|$)/, '')
    .trim();
  if (!content) content = text;

  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const coverMatch = raw.match(/!\[[^\]]*\]\((https?:\/\/[^)]+)\)/i);
  return {
    title,
    subtitle: subtitle || null,
    slug: slugify(title),
    content,
    summary,
    resources,
    references,
    cover_image: coverMatch?.[1] ?? null,
    reading_minutes: Math.max(1, Math.ceil(wordCount / 190)),
  };
}
