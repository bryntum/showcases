import HostedChart, { off } from './HostedChart.js';
import { count } from '../util/Format.js';

const
    // The Arctic Circle, a line over the map: the north of it has the polar night
    arcticCircle = {
        type     : 'FeatureCollection',
        features : [{
            type       : 'Feature',
            properties : { name : 'Arctic Circle' },
            geometry   : { type : 'LineString', coordinates : [[4.5, 66.56], [31.5, 66.56]] }
        }]
    },
    // Stands in for the series' own gradient legend, drawn beside the map with the countries (ReadinessPanel.js)
    noLegend = { enabled : false };

// The top of the colour ramp: a region with this share of its sites prepared is the brand colour
export const rampTop = 70;

/**
 * The Nordic regions coloured by their share of prepared sites, an AG Charts Enterprise map: the regions are a map
 * shape series over real boundaries (data/nordic-regions.json, from Natural Earth), coloured on a single hue by a
 * colour scale with its gradient legend; the capitals are a map marker series and the Arctic Circle a map line. The
 * regions of a picked wave stand out as the others step back, and while a scenario is open the regions that lose a
 * season are hatched with a pattern fill, both by the series' `itemStyler`.
 *
 * Learn more:
 * https://www.ag-grid.com/charts/javascript/map-shapes/
 * https://www.ag-grid.com/charts/javascript/map-markers/
 * https://www.ag-grid.com/charts/javascript/map-lines/
 * https://www.ag-grid.com/charts/javascript/fills/
 */
export default class ReadinessMap extends HostedChart {
    static palette = {
        low     : '--po-surface-3',
        high    : '--po-brand',
        coast   : '--po-surface',
        ink     : '--po-text',
        pick    : '--po-brand-text',
        muted   : '--po-text-3',
        late    : '--po-late',
        surface : '--po-surface'
    };

    /**
     * @param {HTMLElement} element The chart's container
     * @param {Object} options
     * @param {Function} options.onRegion Called with a region's name when it is clicked
     */
    constructor(element, { onRegion }) {
        super(element);

        this.onRegion = onRegion;
        // A stable reference, AG Charts caches the styler's results; it reads what is shown now
        this.styleRegion = ({ datum, fill }) => this.regionStyle(datum, fill);
    }

    regionStyle(datum, fill) {
        const { c, shown } = this;

        // A season lost: hatched in the late colour over the region's own fill
        if (shown.lost?.some(wave => datum.waves.includes(wave))) {
            return {
                fill : {
                    type           : 'pattern',
                    pattern        : 'forward-slanted-lines',
                    width          : 6,
                    height         : 6,
                    stroke         : c.late,
                    strokeWidth    : 1.2,
                    backgroundFill : fill
                }
            };
        }

        // A wave is picked in the plan: its regions keep their colour inside a fine line of the brand's, the others
        // step back. No heavy outline, which the coastlines turn into a scribble
        if (shown.wave) {
            return datum.waves.includes(shown.wave) ? { stroke : c.pick, strokeWidth : 1.25 } : { fillOpacity : 0.35 };
        }

        return {};
    }

    /**
     * @param {Object} shown
     * @param {Object} shown.topology The regions' GeoJSON
     * @param {Object[]} shown.regions `{ name, share, sites, north, waves }`
     * @param {Object[]} shown.capitals `{ capital, lat, lon }`
     * @param {Number} [shown.wave] The wave picked in the plan
     * @param {Number[]} [shown.lost] The waves that lose a season in the open what-if scenario
     * @param {Object} c The resolved palette
     * @returns {Object} AG Charts options
     */
    options({ topology, regions, capitals }, c) {
        const me = this;

        me.c = c;

        return {
            // The card is smaller than a chart's least size by default
            minWidth  : 0,
            minHeight : 0,
            padding   : { top : 8, right : 0, bottom : 8, left : 8 },
            topology,
            series    : [
                {
                    type          : 'map-shape',
                    data          : regions,
                    idKey         : 'name',
                    topologyIdKey : 'name',
                    colorKey      : 'share',
                    colorName     : 'Sites prepared',
                    colorScale    : { fills : [{ color : c.low }, { color : c.high }], domain : [0, rampTop] },
                    stroke        : c.coast,
                    strokeWidth   : 1,
                    itemStyler    : me.styleRegion,
                    tooltip       : {
                        renderer : ({ datum }) => ({
                            heading : datum.name,
                            data    : [
                                { label : 'Sites prepared', value : `${datum.share}%` },
                                { label : 'Sites', value : count(datum.sites) },
                                { label : 'Wave', value : datum.waves.join(' and ') }
                            ]
                        })
                    },
                    listeners : { seriesNodeClick : ({ datum }) => me.onRegion(datum.name) }
                },
                {
                    type          : 'map-line',
                    topology      : arcticCircle,
                    data          : [{ name : 'Arctic Circle' }],
                    idKey         : 'name',
                    topologyIdKey : 'name',
                    stroke        : c.muted,
                    strokeWidth   : 1,
                    lineDash      : [3, 3],
                    tooltip       : off,
                    showInLegend  : false
                },
                // The line's name, over its western end and clear of the land: an unseen marker carrying a label
                {
                    type         : 'map-marker',
                    data         : [{ name : 'Arctic Circle', lat : 66.56, lon : 9.5 }],
                    latitudeKey  : 'lat',
                    longitudeKey : 'lon',
                    labelKey     : 'name',
                    size         : 1,
                    fillOpacity  : 0,
                    strokeWidth  : 0,
                    label        : { color : c.muted, fontSize : 10, placement : 'top', spacing : 1 },
                    tooltip      : off,
                    showInLegend : false
                },
                {
                    type         : 'map-marker',
                    data         : capitals,
                    latitudeKey  : 'lat',
                    longitudeKey : 'lon',
                    labelKey     : 'capital',
                    size         : 6,
                    fill         : c.surface,
                    stroke       : c.ink,
                    strokeWidth  : 1.5,
                    // Beside its marker where there is room, as a name under Denmark would leave the map
                    label        : { color : c.ink, fontSize : 11, fontWeight : 600, placement : ['right', 'top', 'left'], spacing : 3 },
                    tooltip      : off,
                    showInLegend : false
                }
            ],
            legend         : off,
            gradientLegend : noLegend
        };
    }
}
