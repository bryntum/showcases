import {
    AgCharts, AllCommunityModule, AnimationModule, FunnelSeriesModule, GradientLegendModule, LicenseManager,
    MapLineSeriesModule, MapMarkerSeriesModule, MapShapeSeriesModule, ModuleRegistry, RangeAreaSeriesModule
} from 'ag-charts-enterprise';
import { GlobalEvents } from '@bryntum/core-enterprise';

// AG Charts Enterprise is licensed separately. The key is read at build time from `VITE_AG_LICENSE_KEY` (a gitignored
// `.env.local` at the repository root); without it the charts show a watermark and log a licence notice
const licenseKey = import.meta.env.VITE_AG_LICENSE_KEY;

if (licenseKey) {
    LicenseManager.setLicenseKey(licenseKey);
}

ModuleRegistry.registerModules([
    AllCommunityModule,
    // Enterprise: the readiness map, the stages funnel and the scenario's band of coverage lost
    MapShapeSeriesModule, MapMarkerSeriesModule, MapLineSeriesModule, GradientLegendModule, FunnelSeriesModule,
    RangeAreaSeriesModule,
    // The charts draw themselves in, and move to a scenario's figures
    AnimationModule
]);

export const
    fontFamily = 'Montserrat Variable, Helvetica Neue, Arial, sans-serif',
    off        = { enabled : false },
    // An axis that only places the series: the plan's own header has the years and quarters
    bare       = { type : 'number', nice : false, thickness : 0, label : off, line : off, tick : off };

let pixel;

// The colours resolved so far, by custom property. Reading one makes the browser compute its styles, so each is read
// once per colour scheme: the cache is emptied when the page switches between light and dark, before any chart is
// drawn again (these listeners are the first ones registered)
const resolved = new Map();

GlobalEvents.on({ theme : () => resolved.clear() });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => resolved.clear());

/**
 * The resolved colours of CSS custom properties, as `rgba()`. The browser computes `light-dark()` and `color-mix()` to
 * `color(srgb …)`, which AG Charts does not read, so each colour is painted on a one pixel canvas and read back. The
 * showcase's colours are the same everywhere in the page, so a colour is resolved once per colour scheme, and those
 * not resolved yet are read together: the browser computes its styles once for all of them
 * @param {HTMLElement} element Where the properties are read
 * @param {String[]} names The custom properties
 * @returns {String[]}
 */
export function cssColors(element, names) {
    const probes = names.filter(name => !resolved.has(name)).map(name => {
        const probe = document.createElement('span');

        probe.style.color = `var(${name})`;
        probe.dataset.name = name;

        return probe;
    });

    if (probes.length) {
        element.append(...probes);

        // One style computation: every probe is in the page before the first is read
        const styles = probes.map(probe => getComputedStyle(probe).color);

        pixel ??= Object.assign(document.createElement('canvas'), { width : 1, height : 1 })
            .getContext('2d', { willReadFrequently : true });

        probes.forEach((probe, index) => {
            probe.remove();
            pixel.clearRect(0, 0, 1, 1);
            pixel.fillStyle = styles[index];
            pixel.fillRect(0, 0, 1, 1);

            const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data;

            resolved.set(probe.dataset.name, `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`);
        });
    }

    return names.map(name => resolved.get(name));
}

/**
 * The resolved colour of one CSS custom property, see cssColors
 * @param {HTMLElement} element Where the property is read
 * @param {String} name The custom property
 * @returns {String}
 */
export function cssColor(element, name) {
    return cssColors(element, [name])[0];
}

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
     * @returns {Promise} Resolves once drawn
     */
    show(shown) {
        this.shown = shown;

        return this.redraw();
    }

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
                element, ['--po-surface-2', '--po-text', '--po-border-strong']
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
                // Not for someone who asked the system for less motion, nor while what is shown follows a pointer
                // (`live`): every new value would start the animation again
                animation   : { enabled : !me.shown.live && !matchMedia('(prefers-reduced-motion: reduce)').matches },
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

    // The chart's colours, resolved from the page (once per colour scheme, see cssColor)
    colors() {
        const
            { palette } = this.constructor,
            colors      = cssColors(this.element, Object.values(palette));

        return Object.fromEntries(Object.keys(palette).map((key, index) => [key, colors[index]]));
    }

    destroy() {
        this.detachTheme();
        this.sized.disconnect();
        this.media.onchange = null;
        this.chart?.destroy();
    }
}

/**
 * The x axis of a chart drawn under the plan's time axis: the same time span in ms with no padding, so a date in the
 * chart sits over the same date of the task bars
 * @param {HTMLElement} element The chart's container
 * @param {Object} span `{ from, to }` in ms
 * @returns {Object}
 */
export function planAxis(element, { from, to }) {
    // Half a pixel later: AG Charts snaps its lines down to the pixel, Bryntum its tick lines to the nearest one, so
    // this puts them on the same pixels
    const nudge = (to - from) / element.clientWidth / 2;

    return { ...bare, position : 'bottom', min : from - nudge, max : to - nudge, gridLine : off };
}
