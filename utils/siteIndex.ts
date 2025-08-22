import type { Post, SiteIndex, SiteChunk, ContentType } from '../types';

const CHUNK_SIZE = 800;

function chunkText(text: string, size = CHUNK_SIZE): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += size) {
    chunks.push(text.slice(i, i + size));
  }
  return chunks;
}

function detectContentType(post: Post): ContentType {
  if (post.videoId) return 'vlog';
  if (post.blogPost) return 'blog';
  return 'project';
}

export function buildSiteIndexFromPosts(posts: Post[], resolveUrl: (p: Post) => string): SiteIndex {
  const chunks: SiteChunk[] = [];
  const postsMeta: SiteIndex['posts'] = [];

  for (const post of posts) {
    const url = resolveUrl(post);
    const contentType = detectContentType(post);
    postsMeta.push({ slug: post.slug, title: post.title, url, contentType, categories: (post as any).categories });

    chunks.push({ postSlug: post.slug, postTitle: post.title, contentType, section: 'title', text: post.title, url });
    if (post.excerpt) {
      chunks.push({ postSlug: post.slug, postTitle: post.title, contentType, section: 'excerpt', text: post.excerpt, url });
    }

    if (post.summary) {
      chunkText(post.summary).forEach(text =>
        chunks.push({ postSlug: post.slug, postTitle: post.title, contentType, section: 'summary', text, url: `${url}#summary` })
      );
    }
    if (post.blogPost) {
      const plain = post.blogPost.replace(/<[^>]+>/g, ' ');
      chunkText(plain).forEach(text =>
        chunks.push({ postSlug: post.slug, postTitle: post.title, contentType, section: 'blogPost', text, url: `${url}#blogPost` })
      );
    }
    if (post.content) {
      chunkText(post.content).forEach(text =>
        chunks.push({ postSlug: post.slug, postTitle: post.title, contentType, section: 'content', text, url })
      );
    }
    if (post.transcript) {
      chunkText(post.transcript).forEach(text =>
        chunks.push({ postSlug: post.slug, postTitle: post.title, contentType: 'vlog', section: 'transcript', text, url: `${url}#transcript` })
      );
    }
  }

  return { chunks, posts: postsMeta };
}


