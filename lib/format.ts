export function cleanDisplayText(value: string | null | undefined) {
  return (value ?? '')
    .replace(/^\s{0,3}#{1,6}\s*/, '')
    .replace(/^\*{1,3}|\*{1,3}$/g, '')
    .replace(/^_{1,3}|_{1,3}$/g, '')
    .replace(/\*\*/g, '')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/`/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function displayCategory(category: string | null | undefined, title = '', subtitle = '') {
  const current = (category ?? '').trim();
  if (current && !/^(uncategorised|uncategorized)$/i.test(current)) return current;
  const value = `${title} ${subtitle}`.toLowerCase();
  const rules: Array<[string, string[]]> = [
    ['Religion & Belief', ['religion', 'god', 'faith', 'theology', 'mythology']],
    ['Human Nature', ['consciousness', 'psychology', 'human nature', 'free will', 'choice', 'mind']],
    ['Economics', ['econom', 'market', 'incentive', 'oil', 'trade', 'money', 'wealth']],
    ['Evolution & Life', ['evolution', 'biology', 'gene', 'darwin', 'species']],
    ['Civilisation & History', ['rome', 'roman', 'civilisation', 'civilization', 'empire', 'history']],
    ['Language & Culture', ['language', 'linguistic', 'words', 'culture']],
    ['Geopolitics & Power', ['geopolitic', 'nation', 'power', 'international relations']],
    ['Technology & Future', ['technology', 'artificial intelligence', 'computer', 'internet']],
    ['Geography & Earth', ['geography', 'climate', 'geology', 'earth', 'river']],
    ['Science & Cosmos', ['science', 'physics', 'universe', 'cosmos', 'astronomy', 'space']],
  ];
  return rules.find(([, terms]) => terms.some((term) => value.includes(term)))?.[0] ?? 'Ideas & Philosophy';
}
