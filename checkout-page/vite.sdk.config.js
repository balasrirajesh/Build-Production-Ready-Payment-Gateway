// vite.sdk.config.js
import { defineConfig } from 'vite';
import cssInjectedByJsPlugin from 'vite-plugin-css-injected-by-js';

export default defineConfig({
    plugins: [
        cssInjectedByJsPlugin(), // Inlines CSS into JS so we have a single file
    ],
    build: {
        lib: {
            entry: 'src/sdk/PaymentGateway.js',
            name: 'PaymentGateway',
            fileName: (format) => `checkout.js`,
            formats: ['umd']
        },
        outDir: 'public', // Output directly to public so it's served by dev server
        emptyOutDir: false, // Don't wipe other public assets
        rollupOptions: {
            output: {
                // Ensure the global variable is set correctly
                extend: true
            }
        }
    }
});
