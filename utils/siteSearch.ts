import type { SiteIndex, SearchHit, SectionType } from '../types';

const STOP = new Set(['the','a','an','and','or','but','if','then','than','that','this','those','these','to','of','in','on','for','with','about','at','from','by','as','it','is','are','was','were','be','been','being','you','your','yours','me','my','we','our','ours','can','could','would','should','what','when','where','why','how']);

function tokenize(q: string): string[] {
  return q
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .split(/\s+/)
    .filter(t => t && t.length > 1 && !STOP.has(t));
}

export function defaultSiteSearch(index: SiteIndex, query: string, limit = 10): SearchHit[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];

  const sectionWeight: Record<SectionType, number> = {
    title: 8, excerpt: 4, summary: 5, blogPost: 3, transcript: 3, comments: 1, content: 2,
  } as any;

  const hits: SearchHit[] = [];
  outer: for (const c of index.chunks) {
    const lc = c.text.toLowerCase();
    let score = 0;
    for (const t of tokens) {
      if (!lc.includes(t)) continue outer; // require all tokens for precision
    }
    for (const t of tokens) {
      const occurrences = lc.split(t).length - 1;
      score += occurrences * (sectionWeight[c.section] || 1);
    }
    hits.push({ ...c, score });
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit);
}


