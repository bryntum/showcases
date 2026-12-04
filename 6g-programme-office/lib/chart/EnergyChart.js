import HostedChart, { off } from './HostedChart.js';

const keys = ['today', 'sixG', 'sleep'];

/**
 * The energy a site uses per day by site type, today and with 6G, an AG Charts grouped horizontal bar chart. A site
 * view names its own type, whose bars keep their colour while the others step back.
 *
 * Learn more:
 * https://www.ag-grid.com/charts/javascript/bar-series/
 */
export default class EnergyChart extends HostedChart {
    static palette = {
        today : '--po-border-strong',
        sixG  : '--po-capex-forecast',
        sleep : '--po-brand',
        ink   : '--po-text',
        muted : '--po-text-3',
        line  : '--po-line'
    };

    /**
     * @param {Object} shown
     * @param {Object} shown.energy `{ series, Rooftop, Tower, Mast }` of data/network.json, kWh per site per day
     * @param {String} [shown.type] The site type emphasised
     * @param {Object} c The resolved palette
     * @returns {Object} AG Charts options
     */
    options({ energy, type }, c) {
        const data = ['Rooftop', 'Tower', 'Mast'].map(siteType => ({
            type : siteType, ...Object.fromEntries(keys.map((key, index) => [key, energy[siteType][index]]))
        }));

        return {
            padding : { top : 4, right : 16, bottom : 4, left : 12 },
            data,
            series  : keys.map((key, index) => ({
                type         : 'bar',
                direction    : 'horizontal',
                xKey         : 'type',
                yKey         : key,
                yName        : energy.series[index],
                fill         : c[key],
                cornerRadius : 2,
                // The other site types step back
                itemStyler   : type ? ({ datum }) => ({ fillOpacity : datum.type === type ? 1 : 0.5 }) : undefined,
                label        : { placement : 'outside-end', color : c.muted, fontSize : 10 },
                highlight    : off
            })),
            axes : {
                x : {
                    type              : 'category',
                    position          : 'left',
                    line              : off,
                    label             : { color : c.ink, fontSize : 11, fontWeight : 600 },
                    paddingInner      : 0.12,
                    paddingOuter      : 0.05,
                    groupPaddingInner : 0.06
                },
                y : { type : 'number', position : 'bottom', label : off, line : off, gridLine : off }
            },
            legend : {
                position : 'top-left',
                item     : { label : { color : c.muted, fontSize : 11 }, marker : { size : 8 } }
            },
            footnote : {
                text      : 'kWh per site per day · forecast from vendor lab figures',
                color     : c.muted,
                fontSize  : 10,
                textAlign : 'left'
            }
        };
    }
}
