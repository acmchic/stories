import { getCollection, type CollectionEntry } from 'astro:content';

export type Story = CollectionEntry<'stories'>;
export type Part = CollectionEntry<'parts'>;

export async function getStories(): Promise<Story[]> {
  const all = await getCollection('stories');
  return all.sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
}

export async function getParts(storyId: string): Promise<Part[]> {
  const all = await getCollection('parts', (p) => p.data.story === storyId);
  return all.sort((a, b) => a.data.part - b.data.part);
}

export const storyUrl = (id: string) => `/stories/${id}/`;
export const partUrl = (id: string, n: number) => `/stories/${id}/part-${n}/`;
export const readMinutes = (words: number) => Math.max(1, Math.round(words / 230));
