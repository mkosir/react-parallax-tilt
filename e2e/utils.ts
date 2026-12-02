import type { Page } from '@playwright/test';

// Open a story's isolated preview, bypassing the Storybook UI.
export const gotoStory = async (page: Page, storyId: string) => {
  await page.goto(`/iframe.html?id=${storyId}&viewMode=story`);
};
