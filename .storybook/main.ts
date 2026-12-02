import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig } from 'vite';

const storybookConfig: StorybookConfig = {
  stories: ['../stories/**/*.stories.tsx'],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  // Playwright writes traces into the project; watching them triggers full page reloads mid-test.
  viteFinal: (config) =>
    mergeConfig(config, {
      server: { watch: { ignored: ['**/test-e2e-results/**', '**/test-e2e-report/**'] } },
    }),
};

// eslint-disable-next-line import-x/no-default-export
export default storybookConfig;
