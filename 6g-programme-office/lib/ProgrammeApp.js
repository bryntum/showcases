import { Panel, Responsive } from '@bryntum/core-enterprise';
import ProgrammeTask from './model/ProgrammeTask.js';
import { outcomeOf } from './model/Programme.js';
import { dayMs } from './model/Outcomes.js';
import { count, dayDate, money, monthYear, slip } from './util/Format.js';
// Also registers the widget types used below
import './KpiStrip.js';
import './plan/ProgrammeGantt.js';
import './panel/ReadinessPanel.js';
import './panel/SitePortfolio.js';
import { generateSites, preparedBy } from './model/Sites.js';

/**
 * The app: the top strip with the key figures, the programme plan and the side column. The plan is the Gantt's
 * project; every figure on the screen is worked out from its dates when the engine has placed them (`dataReady`),
 * never kept by hand.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Gantt/model/ProjectModel#event-dataReady
 * https://bryntum.com/docs/api/Core/widget/Panel
 */
export default class ProgrammeApp extends Panel.mixin(Responsive) {
    static $name = 'ProgrammeApp';

    static type = 'programmeapp';

    static configurable = {
        // The parsed data files, `{ programme, network, topology }`
        data : null,

        cls     : 'po-app',
        bodyCls : 'po-app-body',
        layout  : 'vbox'
    };

    construct(config) {
        const me = this;

        // The one set of sites every count on the screen is worked out from
        me.sites = generateSites(config.data.network);

        super.construct({ ...config, items : me.itemsConfig(config.data) });

        me.parts = me.widgetMap;

        const
            { gantt, readiness, portfolio } = me.parts,
            { project }                     = gantt,
            byWave                          = preparedBy(me.sites, 'wave');

        // The waves' rows name their sites
        project.taskStore.forEach(task => task.wave && task.set('sites', byWave[task.wave].sites));

        // Picking a wave in the plan narrows the grid to it and outlines its regions; a region on the map narrows
        // the grid to it
        gantt.on({ selectionChange : 'onTaskSelection', thisObj : me });
        readiness.on({ regionSelect : ({ region }) => me.narrow({ region }), thisObj : me });
        readiness.sites = portfolio.sites = me.sites;

        // Several changes made together redraw once (`buffer`)
        project.on({ dataReady : 'onPlanReady', buffer : 1, thisObj : me });
    }

    itemsConfig({ programme, network, topology }) {
        const
            me = this,
            { project, calendars, resources, tasks, assignments, dependencies } = programme;

        return {
            top : {
                type   : 'container',
                cls    : 'po-top',
                layout : 'hbox',
                items  : {
                    title : {
                        type : 'widget',
                        cls  : 'po-title',
                        html : `<h2>Nordvik 6G rollout</h2><p>Status ${dayDate(project.statusDate)}</p>`
                    },
                    views : {
                        type        : 'buttongroup',
                        cls         : 'po-segments',
                        rendition   : 'padded',
                        toggleGroup : true,
                        items       : [
                            { text : 'Programme', value : 'programme', pressed : true },
                            { text : 'Sites', value : 'sites' },
                            { text : 'Site view', value : 'site' }
                        ]
                    },
                    scenarios : {
                        type      : 'combo',
                        cls       : 'po-scenarios',
                        ariaLabel : 'Scenario',
                        editable  : false,
                        width     : '11.5em',
                        items     : [{ value : 'plan', text : 'Plan of record' }],
                        value     : 'plan'
                    },
                    kpis : { type : 'kpistrip', flex : 1 }
                }
            },
            main : {
                type   : 'container',
                cls    : 'po-main',
                flex   : 1,
                layout : 'hbox',
                items  : {
                    plan : {
                        type   : 'panel',
                        cls    : 'po-card po-plan',
                        flex   : 1,
                        title  : 'Programme plan',
                        layout : 'fit',
                        strips : {
                            actions : {
                                type  : 'toolbar',
                                dock  : 'header',
                                cls   : 'po-card-tools',
                                items : {
                                    whatIf : {
                                        type : 'button',
                                        cls  : 'po-chip',
                                        text : 'What if the licence award slips? Drag the gate'
                                    },
                                    zoom : {
                                        type        : 'buttongroup',
                                        cls         : 'po-segments',
                                        rendition   : 'padded',
                                        toggleGroup : true,
                                        items       : [
                                            { text : 'Quarters', value : 'quarters', pressed : true },
                                            { text : 'Years', value : 'years' }
                                        ],
                                        onAction : ({ source }) => me.parts.gantt.zoom = source.value
                                    }
                                }
                            }
                        },
                        bbar : {
                            cls   : 'po-legend',
                            items : {
                                keys : {
                                    type : 'widget',
                                    html : [
                                        ['work', 'Work and progress'], ['baseline', 'Baseline'],
                                        ['critical', 'Critical path'], ['gate', 'External gate'],
                                        ['frost', 'Ground frost']
                                    ].map(([key, text]) => `<span class="po-legend-key po-legend-${key}">${text}</span>`).join('')
                                },
                                credit : {
                                    type : 'widget',
                                    cls  : 'po-legend-credit',
                                    html : 'Plan: Bryntum Gantt · Curves: AG Charts'
                                }
                            }
                        },
                        items : {
                            gantt : {
                                type      : 'programmegantt',
                                startDate : project.timeAxis.startDate,
                                endDate   : project.timeAxis.endDate,
                                project   : {
                                    taskModelClass       : ProgrammeTask,
                                    calendar             : 'general',
                                    // A lag is calendar days, also into a task that stops for the frost
                                    dependenciesCalendar : 'Project',
                                    startDate            : project.startDate,
                                    statusDate           : project.statusDate,
                                    calendars,
                                    resources,
                                    tasks,
                                    assignments,
                                    dependencies
                                }
                            }
                        }
                    },
                    side : {
                        type   : 'container',
                        cls    : 'po-side',
                        layout : 'vbox',
                        width  : 416,
                        items  : {
                            readiness : { type : 'readinesspanel', network, topology, height : '21.5rem' },
                            portfolio : { type : 'siteportfolio', network, flex : 1 }
                        }
                    }
                }
            }
        };
    }

    // A wave selected in the plan: the grid and the map follow, any other row clears it
    onTaskSelection() {
        this.narrow({ wave : this.parts.gantt.selectedRecord?.wave ?? null });
    }

    /**
     * Narrows the site portfolio to a wave or a region, and outlines a wave's regions on the map
     * @param {Object} filter `{ wave, region }`, either or neither
     */
    narrow(filter) {
        const { readiness, portfolio } = this.parts;

        // The same region clicked again clears it
        if (filter.region && portfolio.filter?.region === filter.region) {
            filter = {};
        }

        portfolio.filter = filter;
        readiness.wave = filter.wave ?? null;
    }

    /**
     * Places the plan and draws its outcome
     * @returns {Promise}
     */
    async start() {
        await this.parts.gantt.project.commitAsync();
        await this.onPlanReady();
    }

    /**
     * The engine has placed the plan: the 50% milestone is put where the coverage model says, then every figure is
     * worked out from the dates
     */
    async onPlanReady() {
        const
            me                    = this,
            { gantt, kpis }       = me.parts,
            { project }           = gantt,
            tasks                 = project.taskStore.allRecords.filter(task => task.isLeaf),
            read                  = baseline => outcomeOf({
                tasks, baseline, from : gantt.startDate, to : gantt.endDate, statusDate : project.statusDate
            }),
            plan                  = read(false),
            measured              = read(true),
            fifty                 = project.taskStore.getById('g6');

        // The model's date goes into the plan; the engine tells again (`dataReady`) once it is there
        if (plan.fifty && fifty.startDate?.getTime() !== plan.fifty) {
            await fifty.setStartDate(new Date(plan.fifty));

            return;
        }

        gantt.outcomes = { plan, measured };
        kpis.figures = [
            { id : 'fifty', cls : 'po-kpi-answer', value : plan.fifty ? monthYear(plan.fifty) : 'After 2032', label : '50% coverage · 0% today' },
            { id : 'sites', value : `0 / ${count(me.sites.length)}`, label : 'Sites upgraded' },
            { id : 'launch', value : dayDate(plan.launch), label : 'Launch, capitals' },
            { id : 'capex', value : money(plan.spent), label : 'Capex to date' },
            { id : 'slip', cls : 'po-kpi-divided', value : slip(Math.round((plan.launch - measured.launch) / dayMs)), label : 'Slip vs baseline' }
        ];
    }
}

// Registers the widget type, used as `type : 'programmeapp'`
ProgrammeApp.initClass();
