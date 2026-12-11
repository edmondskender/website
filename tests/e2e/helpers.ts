import { expect, type Page } from '@playwright/test';
import { CLOUD, INITIAL_VIEW, generateClusters, labelPosition, projectedCentres } from '../../src/lib/cloud';

/** The cloud's current view, published by the script whenever its rotation rests. */
export async function cloudView(page: Page) {
  const canvas = page.locator('canvas[data-cloud]');
  await expect(canvas).toHaveAttribute('data-view', /\S/);
  const [yaw, pitch] = ((await canvas.getAttribute('data-view')) ?? '').split(' ').map(Number);
  return { yaw, pitch };
}

/** Page coordinates of each cluster centre at the cloud's resting view, computed like the cloud script. */
export async function clusterCentresOnPage(page: Page) {
  const canvas = page.locator('canvas[data-cloud]');
  const topics: { topic: string }[] = JSON.parse((await canvas.getAttribute('data-topics')) ?? '[]');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('cloud canvas is not visible');
  const view = await cloudView(page);
  const centres = projectedCentres(generateClusters(CLOUD.seed, topics.length, CLOUD.perCluster), topics.length, view);
  const map = (v: number, size: number) => (CLOUD.pad + v * (1 - 2 * CLOUD.pad)) * size;
  return centres.map((c, i) => ({
    topic: topics[i].topic,
    x: box.x + map(c.x, box.width),
    y: box.y + map(c.y, box.height),
  }));
}

/** Middle of the cloud canvas in page coordinates. */
export async function canvasMiddle(page: Page) {
  const box = await page.locator('canvas[data-cloud]').boundingBox();
  if (!box) throw new Error('cloud canvas is not visible');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

export const canvasSnapshot = (page: Page) =>
  page.locator('canvas[data-cloud]').evaluate((c: HTMLCanvasElement) => c.toDataURL());

/**
 * Drawn (non-transparent) canvas pixels in a text-sized box around each resting
 * topic label position — the same positions the static SVG uses.
 */
export async function inkAtLabels(page: Page) {
  const canvas = page.locator('canvas[data-cloud]');
  const topics: { topic: string }[] = JSON.parse((await canvas.getAttribute('data-topics')) ?? '[]');
  const centres = projectedCentres(
    generateClusters(CLOUD.seed, topics.length, CLOUD.perCluster),
    topics.length,
    INITIAL_VIEW,
  );
  const spots = centres.map((c) => labelPosition(c));
  return canvas.evaluate(
    (c: HTMLCanvasElement, { spots, pad }) => {
      const ctx = c.getContext('2d')!;
      const map = (v: number, size: number) => (pad + v * (1 - 2 * pad)) * size;
      return spots.map((s) => {
        const w = 60 * (c.width / c.clientWidth);
        const h = 6 * (c.height / c.clientHeight);
        const x = map(s.x, c.width);
        const y = map(s.y, c.height);
        const data = ctx.getImageData(Math.round(x - w / 2), Math.round(y - h), Math.round(w), Math.round(h * 2)).data;
        let ink = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] > 40) ink++;
        return ink;
      });
    },
    { spots, pad: CLOUD.pad },
  );
}

type TouchPoint = { x: number; y: number; id?: number };

/**
 * Real touch input through the Chrome DevTools Protocol; unlike Playwright's
 * tap, this lets the browser decide between a pan and pointer events.
 */
export async function touch(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: TouchPoint[]) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map((p, i) => ({ x: p.x, y: p.y, id: p.id ?? i })),
    });
  return {
    start: (...points: TouchPoint[]) => send('touchStart', points),
    move: (...points: TouchPoint[]) => send('touchMove', points),
    end: () => send('touchEnd', []),
  };
}
