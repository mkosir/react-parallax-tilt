import { test, expect } from '@playwright/test';

import { gotoStory } from './utils';

test.beforeEach(async ({ page }) => {
  await gotoStory(page, 'react-parallax-tilt--event-params');
});

test("should trigger 'onMove' event with 'mousemove' event type when mouse hovers tilt element", async ({ page }) => {
  await page.getByTestId('topMidLeft').hover({ position: { x: 10, y: 10 } });
  await expect(page.getByTestId('evenDescription')).toHaveText("Event 'onMove' triggered by 'mousemove' event type.");
});

test("should trigger 'onMove' event with 'autoreset' event type when mouse leaves tilt element", async ({ page }) => {
  await page.getByTestId('topMidLeft').hover({ position: { x: 10, y: 10 } });
  await page.getByText('Track events:').hover();
  await expect(page.getByTestId('evenDescription')).toHaveText("Event 'onMove' triggered by 'autoreset' event type.");
});

test("should trigger 'onEnter' event with 'mouseenter' event type when mouse enters tilt element", async ({ page }) => {
  await page.getByLabel('onMove').uncheck();
  await page.getByTestId('topMidLeft').hover({ position: { x: 10, y: 10 } });
  await expect(page.getByTestId('evenDescription')).toHaveText("Event 'onEnter' triggered by 'mouseenter' event type.");
});

test("should trigger 'onLeave' event with 'mouseleave' event type when mouse enters tilt element", async ({ page }) => {
  await page.getByLabel('onMove').uncheck();
  await page.getByTestId('topMidLeft').hover({ position: { x: 10, y: 10 } });
  await page.getByText('Track events:').hover();
  await expect(page.getByTestId('evenDescription')).toHaveText("Event 'onLeave' triggered by 'mouseleave' event type.");
});
