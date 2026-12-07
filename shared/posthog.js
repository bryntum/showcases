/**
 * PostHog: the Vite tag descriptor vite.config.js injects into every page when the SHOWCASES_POSTHOG_TOKEN environment
 * variable holds a PostHog project token. Production deploys only, like GA4 (see google-analytics.js). Build time code,
 * not part of the shared package's exports.
 *
 * The showcases are served at bryntum.com/showcase/, so they follow bryntum.com's cookie consent (Cookiebot): with
 * statistics consent PostHog uses its cookie, which bryntum.com and its trial onboarding share, so a visitor is one
 * person across them. Without consent, or anywhere Cookiebot never ran, PostHog runs cookieless: nothing is stored on
 * the device and visits are counted against a daily hash on PostHog's servers. No session recordings either way
 */

// A PostHog project token, e.g. phc_r3EN…. Checked, as it is written into an inline script
const tokenRe = /^phc_[A-Za-z0-9]+$/;

// PostHog's standard loader, which defines window.posthog.init and loads array.js from the EU assets host
const loader = '!function(t,e){var o,n,p,r;e.__SV||(window.posthog&&window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once unregister identify alias set_config reset opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing get_distinct_id setPersonProperties startSessionRecording stopSessionRecording onFeatureFlags getFeatureFlag isFeatureEnabled reloadFeatureFlags group".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);';

/**
 * Runs in the page. Statistics consent comes from Cookiebot's CookieConsent cookie, which bryntum.com sets for the
 * whole site. Hosts without the banner (localhost, Bryntum's sandbox) count as consented unless bryntum.com's test
 * switch (?consent=declined on any of its pages) is set
 * @param {String} token The PostHog project token
 */
function startPostHog(token) {
    const
        consentKey = 'bryntum-onboarding.analytics-consent',
        testHost   = /(^|\.)localhost$|^127\.0\.0\.1$|sandbox/.test(location.hostname);

    let declined = false;
    try {
        declined = localStorage.getItem(consentKey) === 'declined';
    }
    catch {
        // Storage blocked: no test switch
    }

    // Cookiebot writes CookieConsent=-1 where no consent is required (Cookiebot.consent.statistics is then true on
    // bryntum.com), otherwise an encoded object such as {stamp:'…',necessary:true,…,statistics:true,…}. Read raw, as a
    // malformed value would make decodeURIComponent throw
    const
        cookie    = document.cookie.split('; ').find(part => part.startsWith('CookieConsent='))?.slice(14) ?? '',
        consented = testHost ? !declined : cookie === '-1' || /statistics(:|%3A)true/i.test(cookie),
        // Set on each event rather than registered: registered properties persist in the PostHog cookie and storage
        // that bryntum.com and its onboarding share, and would end up on their events
        properties = {
            site           : 'showcase',
            environment    : location.hostname,
            analytics_mode : consented ? 'full' : 'anonymous',
            // The showcase's folder, e.g. 6g-programme-office, or the gallery
            showcase       : location.pathname.match(/\/showcases?\/([^/]+)(?:\/|$)/)?.[1] ?? 'gallery'
        };

    window.posthog.init(token, {
        api_host                  : 'https://eu.i.posthog.com',
        defaults                  : '2026-08-30',
        person_profiles           : 'always',
        persistence               : 'localStorage+cookie',
        disable_session_recording : true,
        ...(consented ? {} : { cookieless_mode : 'always' }),
        before_send(event) {
            if (event) {
                Object.assign(event.properties, properties);
            }
            return event;
        }
    });
}

/**
 * The tag loading PostHog for the project `token`: the loader and the init, in one inline script
 * @param {String} token The PostHog project token
 * @returns {Object[]} Vite `HtmlTagDescriptor`s
 */
export function postHogTags(token) {
    if (!tokenRe.test(token)) {
        throw new Error(`SHOWCASES_POSTHOG_TOKEN must be a PostHog project token like phc_XXXX, got "${token}"`);
    }

    return [
        {
            tag      : 'script',
            children : `${loader}\n(${startPostHog})(${JSON.stringify(token)});`,
            injectTo : 'head'
        }
    ];
}
