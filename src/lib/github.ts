export interface Post {
  slug: string;
  title: string;
  publishedAt: string;
  body: string;
  heroImage?: string;
}

const BASE = 'https://api.github.com';

function headers() {
  return {
    Authorization: `Bearer ${import.meta.env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
}

function repoPath(path: string) {
  const { GITHUB_OWNER, GITHUB_REPO } = import.meta.env;
  return `${BASE}/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${path}`;
}

async function getFileSha(path: string): Promise<string | null> {
  const branch = import.meta.env.GITHUB_BRANCH ?? 'main';
  const res = await fetch(`${repoPath(path)}?ref=${branch}`, { headers: headers() });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub GET failed: ${res.status}`);
  const data = await res.json();
  return data.sha ?? null;
}

export async function savePost(post: Post): Promise<void> {
  const path = `content/posts/${post.slug}.json`;
  const sha = await getFileSha(path);
  const content = btoa(unescape(encodeURIComponent(JSON.stringify(post, null, 2))));
  const body: Record<string, unknown> = {
    message: sha ? `Update post: ${post.slug}` : `Add post: ${post.slug}`,
    content,
    branch: import.meta.env.GITHUB_BRANCH ?? 'main',
  };
  if (sha) body.sha = sha;

  const res = await fetch(repoPath(path), {
    method: 'PUT',
    headers: headers(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`GitHub PUT failed: ${res.status} ${err}`);
  }
}

export async function uploadImage(
  slug: string,
  filename: string,
  base64DataUrl: string,
): Promise<string> {
  // Strip data:image/...;base64, prefix
  const base64 = base64DataUrl.replace(/^data:image\/[^;]+;base64,/, '');
  const path = `images/${slug}/${filename}`;
  const sha = await getFileSha(path);
  const body: Record<string, unknown> = {
    message: `Upload image: ${path}`,
    content: base64,
    branch: import.meta.env.GITHUB_BRANCH ?? 'main',
  };
  if (sha) body.sha = sha;

  const res = await fetch(repoPath(path), {
    method: 'PUT',
    headers: headers(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`GitHub image upload failed: ${res.status} ${err}`);
  }

  const { GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH } = import.meta.env;
  return `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${GITHUB_BRANCH ?? 'main'}/${path}`;
}

export async function listPosts(): Promise<Post[]> {
  const branch = import.meta.env.GITHUB_BRANCH ?? 'main';
  const res = await fetch(`${repoPath('content/posts')}?ref=${branch}`, { headers: headers() });
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`GitHub list failed: ${res.status}`);
  const files: Array<{ name: string; download_url: string }> = await res.json();
  const jsonFiles = files.filter((f) => f.name.endsWith('.json'));
  const posts = await Promise.all(
    jsonFiles.map(async (f) => {
      const r = await fetch(f.download_url);
      return r.json() as Promise<Post>;
    }),
  );
  return posts.sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));
}

export async function getPost(slug: string): Promise<Post | null> {
  const path = `content/posts/${slug}.json`;
  const branch = import.meta.env.GITHUB_BRANCH ?? 'main';
  const res = await fetch(`${repoPath(path)}?ref=${branch}`, { headers: headers() });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub GET post failed: ${res.status}`);
  const data = await res.json();
  const decoded = atob(data.content.replace(/\n/g, ''));
  return JSON.parse(decodeURIComponent(escape(decoded))) as Post;
}
