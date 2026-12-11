import type { Page } from '@playwright/test';
import { CLOUD, clusterCentres, generateClusters } from '../../src/lib/cloud';

/** Page coordinates of each cluster centre, computed exactly like the cloud script. */
export async function clusterCentresOnPage(page: Page) {
  const canvas = page.locator('canvas[data-cloud]');
  const topics: { topic: string }[] = JSON.parse((await canvas.getAttribute('data-topics')) ?? '[]');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('cloud canvas is not visible');
  const centres = clusterCentres(generateClusters(CLOUD.seed, topics.length, CLOUD.perCluster), topics.length);
  const map = (v: number, size: number) => (CLOUD.pad + v * (1 - 2 * CLOUD.pad)) * size;
  return centres.map((c, i) => ({
    topic: topics[i].topic,
    x: box.x + map(c.x, box.width),
    y: box.y + map(c.y, box.height),
  }));
}

export const canvasSnapshot = (page: Page) =>
  page.locator('canvas[data-cloud]').evaluate((c: HTMLCanvasElement) => c.toDataURL());
