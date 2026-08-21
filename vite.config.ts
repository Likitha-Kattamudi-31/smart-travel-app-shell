import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { federation } from '@module-federation/vite';

export default defineConfig({
  plugins: [
    react(),

    federation({
      name: 'app_shell',

            remotes: {
         destination_mfe: {
           type: 'module',
           name: 'destination_mfe',
           entry: 'http://localhost:3002/remoteEntry.js',
         },
     weather_mfe: {
        type: 'module',
         name: 'weather_mfe',
         entry: 'http://localhost:3003/remoteEntry.js',
       },
       attractions_mfe: {
         type: 'module',
         name: 'attractions_mfe',
         entry: 'http://localhost:3004/remoteEntry.js',
       },
       navigation_mfe: {
         type: 'module',
         name: 'navigation_mfe',
         entry: 'http://localhost:3001/remoteEntry.js',
       },
       itinerary_mfe: {
         type: 'module',
         name: 'itinerary_mfe',
         entry: 'http://localhost:3005/remoteEntry.js',
       },
       profile_mfe: {
         type: 'module',
         name: 'profile_mfe',
         entry: 'http://localhost:3006/remoteEntry.js',
       },
       },

      shared: {
        react: {
          singleton: true,
        },
        'react-dom': {
          singleton: true,
        },
        '@smart-travel/shared-state': {
          singleton: true,
        },
        rxjs: {
          singleton: true,
        },
      },
    }),
  ],

  server: {
    port: 3000,
    strictPort: true,
    origin: 'http://localhost:3000',
  },

  preview: {
    port: 3000,
    strictPort: true,
  },
});