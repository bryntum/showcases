import { Panel, StringHelper } from '@bryntum/core-enterprise';
import ReadinessMap, { rampTop } from '../chart/ReadinessMap.js';
import StageFunnel from '../chart/StageFunnel.js';
import EnergyChart from '../chart/EnergyChart.js';
import { preparedBy, stagesOf } from '../model/Sites.js';
import { flag } from '../util/Flags.js';
import { count } from '../util/Format.js';

/**
 * The readiness card: the Nordic map of prepared sites with the four countries listed beside it, or the stages
 * funnel, or the energy per site, picked with a ButtonGroup in the header. Each chart is an AG Charts chart in the
 * element of a widget of the card; the countries are a store-backed List. All three read the same sites.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/widget/Panel#config-strips
 * https://bryntum.com/docs/api/Core/widget/layout/Card
 * https://bryntum.com/docs/api/Core/widget/List
 */
export default class ReadinessPanel extends Panel {
    static $name = 'ReadinessPanel';

    static type = 'readinesspanel';

    static configurable = {
        /**
         * The sites (model/Sites.js), set once
         * @config {Object[]}
         */
        sites : null,

        // The parsed data/network.json and data/nordic-regions.json
        network  : null,
        topology : null,

        /**
         * The wave picked in the plan, its regions are outlined
         * @prp {Number|null}
         */
        wave : null,

        /**
         * While a what-if scenario is open, the waves that lose a season and their sites, `{ waves, sites }`: their
         * regions are hatched on the map and the header says how many sites slip; `null` otherwise
         * @prp {Object|null}
         */
        lost : null,

        title  : 'Regional readiness',
        cls    : 'po-card po-readiness-card',
        layout : 'card',

        strips : {
            tools : {
                type     : 'toolbar',
                dock     : 'header',
                cls      : 'po-card-tools',
                // The tools wrap where they do not fit (responsive.css), rather than going into a menu
                overflow : null,
                items    : {
                    slips : { type : 'widget', cls : 'po-late-note', hidden : true },
                    view  : {
                        type        : 'buttongroup',
                        cls         : 'po-segments',
                        rendition   : 'padded',
                        toggleGroup : true,
                        items       : [
                            { text : 'Map', value : 'map', pressed : true },
                            { text : 'Stages', value : 'stages' },
                            { text : 'Energy', value : 'energy' }
                        ],
                        onAction : 'up.onViewAction'
                    }
                }
            }
        },

        items : {
            map : {
                type   : 'container',
                cls    : 'po-map-view',
                layout : 'hbox',
                items  : {
                    mapChart : { type : 'widget', cls : 'po-chart po-map-chart' },
                    key      : {
                        type   : 'container',
                        cls    : 'po-map-key',
                        layout : 'vbox',
                        width  : '13.5em',
                        items  : {
                            // The key of the map's colours, the scale of the countries' bars under it too
                            ramp : {
                                type : 'widget',
                                cls  : 'po-ramp',
                                html : `<b>Sites prepared</b><i></i><span>0%</span><span>${rampTop / 2}%</span><span>${rampTop}%</span>`
                            },
                            countries : {
                                type       : 'list',
                                cls        : 'po-countries',
                                selectable : false,
                                itemTpl    : record => `
                                    <span class="po-country-name">${flag(record.id)}${StringHelper.encodeHtml(record.name)}</span>
                                    <b>${record.share}%</b>
                                    <span class="po-country-bar" style="--po-share : ${Math.min(100, record.share / rampTop * 100)}%"></span>
                                    <small>${count(record.sites)} sites</small>`
                            },
                            note : {
                                type : 'widget',
                                cls  : 'po-map-note',
                                html : 'Prepared means power and fibre are ready for the 6G radio.'
                            }
                        }
                    }
                }
            },
            stages : { type : 'widget', cls : 'po-chart po-stages-chart' },
            energy : { type : 'widget', cls : 'po-chart po-energy-chart' }
        }
    };

    updateSites(sites) {
        const
            me                    = this,
            { network }           = me,
            { mapChart, countries, stages, energy } = me.widgetMap,
            byRegion              = preparedBy(sites, 'region'),
            byCountry             = preparedBy(sites, 'country');

        me.regions = Object.entries(byRegion).map(([name, region]) => ({
            name,
            ...region,
            // A region can be in two waves (Jylland og Fyn)
            waves : network.regions.filter(candidate => candidate.name === name).map(candidate => candidate.wave)
        }));

        me.map = new ReadinessMap(mapChart.element, {
            /**
             * A region was clicked on the map
             * @event regionSelect
             * @param {String} region Its name
             */
            onRegion : region => me.trigger('regionSelect', { region })
        });
        me.funnel = new StageFunnel(stages.element);
        me.energyChart = new EnergyChart(energy.element);

        countries.store.data = network.countries.map(country => ({ ...country, ...byCountry[country.id] }));
        me.showMap();
        me.funnel.show({ stages : stagesOf(sites) });
        me.energyChart.show({ energy : network.energy });
    }

    showMap() {
        const { map, regions, network, topology, wave, lost } = this;

        map?.show({ topology, regions, capitals : network.countries, wave, lost : lost?.waves });
    }

    updateWave() {
        this.showMap();
    }

    updateLost(lost) {
        const
            me                        = this,
            { slips, view, note, map } = me.widgetMap,
            sites                     = lost?.sites;

        // The header and the key say what the hatch is; the map is what is shown
        slips.html = sites ? `${count(sites)} sites slip a season` : '';
        slips.hidden = !sites;
        view.hidden = Boolean(lost);
        note.html = sites ?
            '<span class="po-hatch-key"></span>North misses the frost window and slips a full season' :
            'Prepared means power and fibre are ready for the 6G radio.';
        note.cls.toggle?.('po-late-text', Boolean(sites));

        if (lost) {
            me.layout.activeItem = map;
        }

        me.showMap();
    }

    onViewAction({ source }) {
        this.layout.activeItem = this.widgetMap[source.value];
    }

    doDestroy() {
        [this.map, this.funnel, this.energyChart].forEach(chart => chart?.destroy());
        super.doDestroy();
    }
}

// Registers the widget type, used as `type : 'readinesspanel'`
ReadinessPanel.initClass();
