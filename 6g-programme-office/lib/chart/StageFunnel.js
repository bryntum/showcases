import HostedChart, { off } from './HostedChart.js';
import { count } from '../util/Format.js';

/**
 * The sites per stage of the upgrade, an AG Charts Enterprise funnel. The last three stages are empty until the
 * rollout waves start; they stay in the funnel, named with when they begin.
 *
 * Learn more:
 * https://www.ag-grid.com/charts/javascript/funnel-series/
 */
export default class StageFunnel extends HostedChart {
    static palette = { fill : '--po-brand', ink : '--po-text', muted : '--po-text-3', onFill : '--po-on-accent' };

    /**
     * @param {Object} shown
     * @param {Object[]} shown.stages `{ stage, sites, note }` (model/Sites.js)
     * @param {Object} c The resolved palette
     * @returns {Object} AG Charts options
     */
    options({ stages }, c) {
        return {
            padding : { top : 12, right : 16, bottom : 12, left : 16 },
            data    : stages,
            legend  : off,
            series  : [{
                type        : 'funnel',
                stageKey    : 'stage',
                valueKey    : 'sites',
                direction   : 'horizontal',
                fills       : [c.fill],
                fillOpacity : 0.85,
                dropOff     : { enabled : true, fill : c.fill, fillOpacity : 0.14 },
                label       : {
                    color      : c.ink,
                    fontSize   : 11,
                    fontWeight : 600,
                    formatter  : ({ datum }) => (datum.sites ? count(datum.sites) : datum.note)
                },
                stageLabel : { color : c.muted, fontSize : 11 },
                tooltip    : {
                    renderer : ({ datum }) => ({
                        heading : datum.stage,
                        data    : [{ label : 'Sites', value : datum.sites ? count(datum.sites) : datum.note }]
                    })
                }
            }]
        };
    }
}
