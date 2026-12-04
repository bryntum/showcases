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
    // A stable reference, AG Charts caches the styler's results
    styleStage = ({ datum }) => ({ fillOpacity : 0.85 - this.stages.indexOf(datum) * 0.14 });

    static palette = { fill : '--po-brand', ink : '--po-text', muted : '--po-text-3', onFill : '--po-on-accent' };

    /**
     * @param {Object} shown
     * @param {Object[]} shown.stages `{ stage, sites, note }` (model/Sites.js)
     * @param {Object} c The resolved palette
     * @returns {Object} AG Charts options
     */
    options({ stages }, c) {
        this.stages = stages;

        return {
            minWidth  : 0,
            minHeight : 0,
            padding   : { top : 14, right : 20, bottom : 14, left : 8 },
            data      : stages,
            legend    : off,
            series    : [{
                type         : 'funnel',
                stageKey     : 'stage',
                valueKey     : 'sites',
                direction    : 'vertical',
                fills        : [c.fill],
                cornerRadius : 3,
                // Each stage a step lighter than the one before it
                itemStyler   : this.styleStage,
                dropOff      : { enabled : true, fill : c.fill, fillOpacity : 0.08 },
                label        : {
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
