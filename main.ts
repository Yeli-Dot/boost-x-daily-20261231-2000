// make.fun boost-posts entry: the four X posts live in POSTS.json at the repo root; this program
// verifies their shape and hands the file to the grader at OUTPUT_DIR/POSTS.json.
//
// Local dry run:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const EXPECTED_POSTS = 4;
const STATUS_URL = /^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]+)\/status\/\d+$/;

type PostsFile = { posts?: unknown };

function loadPosts(source: string): string[] {
  const raw = readFileSync(join(BOT_DIR, source), 'utf8');
  const parsed = JSON.parse(raw) as PostsFile;
  if (!Array.isArray(parsed.posts)) {
    throw new Error(`${source}: missing "posts" array`);
  }
  return parsed.posts.map((entry, index) => {
    if (typeof entry !== 'string' || !STATUS_URL.test(entry)) {
      throw new Error(`${source}: posts[${index}] is not a status URL`);
    }
    return entry;
  });
}

function checkPosts(posts: string[]): string | null {
  if (posts.length !== EXPECTED_POSTS) {
    return `expected ${EXPECTED_POSTS} posts, found ${posts.length}`;
  }
  const unique = new Set(posts);
  if (unique.size !== posts.length) {
    return 'posts must point at different statuses';
  }
  const authors = new Set(posts.map((url) => STATUS_URL.exec(url)?.[1] ?? ''));
  if (authors.size !== 1) {
    return 'every post must come from the same X account';
  }
  return null;
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  const posts = loadPosts('POSTS.json');
  const problem = checkPosts(posts);
  if (problem) {
    console.error(`POSTS.json rejected: ${problem}`);
    process.exit(1);
  }
  copyFileSync(join(BOT_DIR, 'POSTS.json'), join(OUTPUT_DIR, 'POSTS.json'));
  console.log(`wrote ${posts.length} post URLs to ${join(OUTPUT_DIR, 'POSTS.json')}`);
} catch (err) {
  console.error(`POSTS.json could not be handed over from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}
