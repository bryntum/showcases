import HostedChart, { off } from './HostedChart.js';

const keys = ['today', 'sixG', 'sleep'];

/**
 * The energy a site uses per day, today and with 6G, an AG Charts horizontal bar chart: grouped by site type for the
 * programme, and for one site its own type alone, a bar per case.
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
     * @param {String} [shown.type] The one site type shown, of a site's own card
     * @param {Object} c The resolved palette
     * @returns {Object} AG Charts options
     */
    options({ energy, type }, c) {
        return type ? this.ofType(energy, type, c) : this.byType(energy, c);
    }

    // One site type: a bar per case, named at its start, so a change of site is new values the bars move to
    ofType(energy, type, c) {
        return {
            padding : { top : 4, right : 16, bottom : 4, left : 12 },
            data    : keys.map((key, index) => ({ key, name : energy.series[index], value : energy[type][index] })),
            series  : [{
                type         : 'bar',
                direction    : 'horizontal',
                xKey         : 'name',
                yKey         : 'value',
                cornerRadius : 4,
                itemStyler   : ({ datum }) => ({ fill : c[datum.key] }),
                label        : { placement : 'outside-end', color : c.ink, fontSize : 11, fontWeight : 600 },
                highlight    : off,
                tooltip      : off
            }],
            axes : {
                x : {
                    type         : 'category',
                    position     : 'left',
                    line         : off,
                    label        : { color : c.muted, fontSize : 11 },
                    paddingInner : 0.5,
                    paddingOuter : 0.25
                },
                // From nought to the largest of any type, so the bars compare from one site to the next
                y : {
                    type     : 'number',
                    position : 'bottom',
                    min      : 0,
                    max      : Math.max(...['Rooftop', 'Tower', 'Mast'].flatMap(siteType => energy[siteType])) * 1.12,
                    label    : off,
                    line     : off,
                    gridLine : off
                }
            },
            legend   : off,
            footnote : {
                text      : `kWh per day for a ${type.toLowerCase()} site · forecast from vendor lab figures`,
                color     : c.muted,
                fontSize  : 10,
                textAlign : 'left'
            }
        };
    }

    // Every site type, its three cases as a group
    byType(energy, c) {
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
                cornerRadius : 3,
                label        : { placement : 'outside-end', color : c.muted, fontSize : 10 },
                highlight    : off
            })),
            axes : {
                x : {
                    type              : 'category',
                    position          : 'left',
                    line              : off,
                    label             : { color : c.ink, fontSize : 11, fontWeight : 600 },
                    paddingInner      : 0.3,
                    paddingOuter      : 0.1,
                    groupPaddingInner : 0.2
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
