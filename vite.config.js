import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { applyStoredColorScheme, storageKey, themeColors } from './shared/color-scheme-head.js';
import { googleAnalyticsTags } from './shared/google-analytics.js';
import { postHogTags } from './shared/posthog.js';

const
    root           = dirname(fileURLToPath(import.meta.url)),
    // Every workspace except the shared shell is a showcase, built to dist/<name>/
    { workspaces } = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')),
    showcases      = workspaces.filter(name => name !== 'shared'),
    // The GA4 measurement ID, set only by the deploy build on main (.github/workflows/pages.yml). Unset in dev, local
    // builds and the tests, so they load no tracking
    ga4Id          = process.env.SHOWCASES_GA4_ID,
    // The PostHog project token, set the same way
    postHogToken   = process.env.SHOWCASES_POSTHOG_TOKEN,
    // Every page gets the theme colour and the head script applying the stored light / dark choice before the first
    // paint, see shared/color-scheme-head.js. Then, with a GA4 measurement ID, the GA4 gtag.js snippet with all consent
    // denied, see shared/google-analytics.js, and with a PostHog token, PostHog, see shared/posthog.js
    pageHead       = {
        name : 'page-head',
        transformIndexHtml() {
            return [
                { tag : 'meta', attrs : { name : 'theme-color', content : themeColors.light }, injectTo : 'head' },
                {
                    tag      : 'script',
                    children : `(${applyStoredColorScheme})(${JSON.stringify(storageKey)}, ${JSON.stringify(themeColors)});`,
                    injectTo : 'head'
                },
                ...(ga4Id ? googleAnalyticsTags(ga4Id) : []),
                ...(postHogToken ? postHogTags(postHogToken) : [])
            ];
        }
    };

// A page's own stylesheet goes after every other one: the Bryntum theme first, then the showcase's styles over it,
// the order app.js imports them in. Vite links a stylesheet shared between pages where its chunk falls in the page's
// imports, which can be after the page's own, and that changes as showcases are added
const ownCssLast = {
    name               : 'own-css-last',
    transformIndexHtml : {
        order : 'post',
        handler(html, { chunk }) {
            const
                links = html.match(/^[ \t]*<link rel="stylesheet"[^>]*>\n/gm) ?? [],
                own   = links.find(link => link.includes(`/${chunk?.name}-`)),
                last  = links.at(-1);

            return own && own !== last ? html.replace(own, '').replace(last, last + own) : html;
        }
    }
};

export default defineConfig({
    // Relative asset URLs, so one build runs at https://bryntum.com/showcase/, under /showcases/ (smoke tests) and at any local path
    base : './',

    plugins : [pageHead, ownCssLast],

    build : {
        outDir                : 'dist',
        emptyOutDir           : true,
        // ES2022 for the top level await in the showcases
        target                : 'es2022',
        // Browsers with native light-dark(). Lower targets make Lightning CSS rewrite it into variables that need a
        // static color-scheme, while the Bryntum themes and the shell set color-scheme at runtime
        cssTarget             : ['chrome123', 'edge123', 'firefox120', 'safari17.5', 'ios17.5'],
        // The Bryntum bundles are big by design, one per product
        chunkSizeWarningLimit : 4096,
        rollupOptions         : {
            input : {
                index : resolve(root, 'index.html'),
                ...Object.fromEntries(showcases.map(name => [name, resolve(root, name, 'index.html')]))
            }
        }
    },

    server : {
        open : '/'
    }
});
