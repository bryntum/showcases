import { AgCharts, AllCommunityModule, AnimationModule, LicenseManager, ModuleRegistry } from 'ag-charts-enterprise';
import { GlobalEvents } from '@bryntum/core-enterprise';
import { cssColors } from '../util/CssColors.js';

// AG Charts Enterprise is licensed separately. The key is read at build time from `VITE_AG_LICENSE_KEY` (a gitignored
// `.env.local` at the repository root); without it the charts show a watermark and log a licence notice
const licenseKey = import.meta.env.VITE_AG_LICENSE_KEY;

if (licenseKey) {
    LicenseManager.setLicenseKey(licenseKey);
}

ModuleRegistry.registerModules([
    AllCommunityModule,
    // The chart moves to the stock of the part picked, and to a changed plan
    AnimationModule
]);

const
    // Of a chart drawn anew. A change to what is shown takes half of it, after a quarter of it (see show())
    animationMs = 450,
    fontFamily  = 'Montserrat Variable, Helvetica Neue, Arial, sans-serif';

/**
 * An AG Charts chart in an element it is given. Not a widget: whoever owns the element places it. A subclass names
 * the CSS custom properties it draws with (`palette`) and builds the chart's options from the data shown and the
 * resolved colours (`options`). The chart is drawn again when the page switches between light and dark and when its
 * element gets a size.
 *
 * Learn more:
 * https://www.ag-grid.com/charts/javascript/api-create-update/
 * https://www.ag-grid.com/charts/javascript/themes/
 */
export default class HostedChart {
    // `{ key : '--css-custom-property' }`, resolved to `rgba()` for options()
    static palette = {};

    /**
     * @param {HTMLElement} element The chart's container
     */
    constructor(element) {
        const me = this;

        me.element = element;
        me.shown   = null;

        // Bryntum's `theme` event fires when the shell's toggle pins a mode (DomHelper.colorScheme). Bryntum reports a
        // change of the system setting only once a widget has asked for the mode, so that one is watched here too
        me.detachTheme = GlobalEvents.on({ theme : () => me.redraw() });
        me.media = matchMedia('(prefers-color-scheme: dark)');
        me.media.onchange = () => me.redraw();
        // AG Charts sizes itself to its container. A chart created while the container had no size stays empty, so it
        // is drawn again once the container has one
        me.sized = new ResizeObserver(([entry]) => entry.contentRect.width && entry.contentRect.height && me.redraw());
        me.sized.observe(element);
    }

    /**
     * Shows new data
     * @param {Object} shown What options() reads
     * @param {Object} [options]
     * @param {Boolean} [options.anew] `true` when this is another thing than was shown, not the same thing changed.
     * AG Charts starts the animation of a change a quarter into its duration, the time it keeps for what leaves the
     * chart, which reads as a delay after a click. Drawn anew the chart grows from its axis at once
     * @returns {Promise} Resolves once drawn
     */
    show(shown, { anew = false } = {}) {
        this.shown = shown;
        anew && this.chart?.resetAnimations();

        return this.redraw();
    }

    /**
     * The chart's options for what is shown, in the colours given. A subclass implements it
     * @param {Object} shown What show() was given
     * @param {Object} colors The palette's keys, each resolved to `rgba()`
     * @returns {Object} AG Charts options, without the container and the theme
     */
    options() {
        return {};
    }

    /**
     * Draws the chart again from what is shown and the page's colours as they are now
     * @returns {Promise} Resolves once drawn
     */
    redraw() {
        const
            me          = this,
            { element } = me;

        // Not in the page or not sized yet: the ResizeObserver draws it once it is
        if (!me.shown || !element.isConnected || !element.clientWidth || !element.clientHeight) {
            return Promise.resolve();
        }

        const
            // The tooltip is the cards' surface in either colour scheme
            [tooltipBackgroundColor, tooltipTextColor, tooltipLine] = cssColors(
                element, ['--rc-surface-2', '--rc-text', '--rc-border-strong']
            ),
            options = {
                container : element,
                theme     : {
                    baseTheme : 'ag-default',
                    params    : {
                        fontFamily,
                        tooltipBackgroundColor,
                        tooltipTextColor,
                        tooltipBorder : { color : tooltipLine }
                    }
                },
                background  : { visible : false },
                // Not for someone who asked the system for less motion
                animation   : { enabled : !matchMedia('(prefers-reduced-motion: reduce)').matches, duration : animationMs },
                // In development a wrong option throws instead of quietly falling back
                validations : import.meta.env.DEV ? { throwOn : ['error', 'warning', 'deprecation'] } : undefined,
                ...me.options(me.shown, me.colors())
            };

        if (me.chart) {
            me.chart.update(options);
        }
        else {
            me.chart = AgCharts.create(options);
        }

        return me.chart.waitForUpdate();
    }

    // The chart's colours, resolved from the page (once per colour scheme, util/CssColors.js)
    colors() {
        const
            { palette } = this.constructor,
            colors      = cssColors(this.element, Object.values(palette));

        return Object.fromEntries(Object.keys(palette).map((key, index) => [key, colors[index]]));
    }

    /**
     * Destroys the chart and stops watching the page
     */
    destroy() {
        this.detachTheme();
        this.sized.disconnect();
        this.media.onchange = null;
        this.chart?.destroy();
    }
}
