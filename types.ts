import type { Content } from '@google/generative-ai';

export interface Post {
  slug: string;
  title: string;
  date?: string;
  excerpt: string;
  content?: string;
  imageUrl?: string;
  transcript?: string;
  blogPost?: string;
  videoId?: string;
}

export type ContentType = 'blog' | 'project' | 'vlog';
export type SectionType = 'summary' | 'blogPost' | 'transcript' | 'comments' | 'content' | 'excerpt' | 'title';

export interface SiteChunk {
  postSlug: string;
  postTitle: string;
  contentType: ContentType;
  section: SectionType;
  text: string;
  url: string;
  timecode?: string;
}

export interface SiteIndex {
  chunks: SiteChunk[];
  posts: Array<{ slug: string; title: string; url: string; contentType: ContentType; categories?: string }>; 
}

export interface SearchFilters {
  contentType?: ContentType[];
  sections?: SectionType[];
}

export interface SearchHit extends SiteChunk {
  score: number;
}

export type ChatMessage = Content;

export interface AssistantAdapters {
  getSiteIndex?: () => Promise<SiteIndex> | SiteIndex;
  siteSearch?: (index: SiteIndex, query: string, limit?: number) => SearchHit[];
  navigate?: (path: string) => void;
  getPageContent?: () => string;
  modelConfig?: { apiKey?: string; model?: string };
}


