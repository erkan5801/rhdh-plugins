import {
  createPlugin,
  createRoutableExtension,
} from '@backstage/core-plugin-api';
import { rootRouteRef } from './routes';

export const plugin = createPlugin({
  id: 'support-assistant',
  routes: {
    root: rootRouteRef,
  },
});

export const SupportAssistantPage = plugin.provide(
  createRoutableExtension({
    name: 'SupportAssistantPage',
    component: () =>
      import('./components/SupportAssistantPage').then(m => m.SupportAssistantPage),
    mountPoint: rootRouteRef,
  }),
);

