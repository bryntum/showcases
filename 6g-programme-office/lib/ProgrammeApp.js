import { Container, DateHelper, Responsive, StringHelper, Toast } from '@bryntum/core-enterprise';
import ProgrammeTask from './model/ProgrammeTask.js';
import { costOf, outcomeOf } from './model/Programme.js';
import { dayMs } from './model/Outcomes.js';
import { count, dayDate, dayMonth, money, monthYear, slip } from './util/Format.js';
// Also registers the widget types used below
import './KpiStrip.js';
import './ScenarioBar.js';
import { icon } from './util/Icons.js';
import './plan/ProgrammeGantt.js';
import './panel/ReadinessPanel.js';
import './panel/SitePortfolio.js';
import './site/SiteView.js';
import { generateSites, preparedBy } from './model/Sites.js';

// The site selected in the grids and shown in the site view from the start, the one of the design
const
    firstSite  = 'SE-STO-0142',
    // The plan's call to action, a Button's text as DomConfigs
    whatIfText = [{ tag : 'span', text : 'What if the licence award slips?' }, { tag : 'b', text : 'Drag the gate' }];

/**
 * The app: the top strip with the key figures, the programme plan and the side column. The plan is the Gantt's
 * project; every figure on the screen is worked out from its dates when the engine has placed them (`dataReady`),
 * never kept by hand.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Gantt/model/ProjectModel#event-dataReady
 * https://bryntum.com/docs/api/Core/widget/Container
 * https://bryntum.com/docs/api/Core/widget/mixin/Responsive
 */
export default class ProgrammeApp extends Container.mixin(Responsive) {
    static $name = 'ProgrammeApp';

    static type = 'programmeapp';

    static configurable = {
        // The parsed data files, `{ programme, network, topology }`
        data : null,

        /**
         * `programme`, `sites` or `site`: the plan with its side column, every site in a grid, or one site
         * @prp {String}
         */
        view : 'programme',

        /**
         * A what-if scenario is open: the top strip, the cards' headers, the grid and the map say so
         * @prp {Boolean}
         */
        scenarioOpen : false,

        /**
         * `desktop`, `tablet` or `phone`, set by the `responsive` states from the app's width. A tablet and a phone
         * stack the cards and scroll the page; a phone shows the least of each
         * @prp {String}
         */
        size : null,

        // The mixin's own state names, with this app's widths
        responsive : {
            small  : { when : 700, size : 'phone' },
            medium : { when : 1160, size : 'tablet' },
            large  : { size : 'desktop' },
            '*'    : { size : 'desktop' }
        },

        cls    : 'po-app',
        layout : 'vbox'
    };

    construct(config) {
        const me = this;

        // The one set of sites every count on the screen is worked out from
        me.sites = generateSites(config.data.network);

        super.construct({ ...config, items : me.itemsConfig(config.data) });

        me.parts = me.widgetMap;

        const
            { gantt, readiness, portfolio, siteView } = me.parts,
            { project }                     = gantt,
            byWave                          = preparedBy(me.sites, 'wave');

        // The waves' rows name their sites
        project.taskStore.forEach(task => task.wave && task.set('sites', byWave[task.wave].sites));
        // "6 gates · 5 workstreams · 4 waves": the groups by the last word of their names
        me.parts.summary.html = project.taskStore.rootNode.children
            .map(group => `${group.children.length} ${group.name.split(' ').pop().toLowerCase()}`).join(' · ');

        // Picking a wave in the plan narrows the grid to it and outlines its regions; a region on the map narrows
        // the grid to it
        gantt.on({
            selectionChange : 'onTaskSelection',
            scenarioOpen    : () => me.scenarioOpen = true,
            scenarioClose   : () => me.scenarioOpen = false,
            thisObj         : me
        });
        readiness.on({ regionSelect : ({ region }) => me.narrow({ region }), thisObj : me });
        // The grid of every site is made when its view is first shown (updateView)
        readiness.sites = portfolio.sites = siteView.sites = me.sites;

        // Several changes made together redraw once (`buffer`)
        project.on({ dataReady : 'onPlanReady', buffer : 1, thisObj : me });
        // The responsive state may have been set before the items existed
        me.updateSize(me.size ?? 'desktop');
    }

    //region The responsive layout

    // Side by side, or stacked in a page that scrolls. The cards stay where they are; their sizes, the rows' height
    // and the columns shown change (resources/responsive.css has the rest)
    updateSize(size) {
        const
            me        = this,
            { parts } = me,
            phone     = size === 'phone',
            stacked   = size !== 'desktop';

        ['tablet', 'phone'].forEach(name => me.element?.classList.toggle(`po-${name}`, size === name));
        me.element?.classList.toggle('po-stacked', stacked);

        if (parts) {
            const { gantt, side, readiness, portfolio, sitesView, siteView, whatIf, zoom } = parts;

            me.scrollable = stacked ? { overflowY : true } : false;
            // The plan's time axis is there once the plan is placed (start)
            me.started && (gantt.size = size);
            siteView.size = size;
            // A tablet has the map and the grid side by side under the plan, a phone one under the other
            side.width = stacked ? null : 416;
            side.height = size === 'tablet' ? '25rem' : null;
            readiness.height = stacked ? null : '21.5rem';
            portfolio.height = phone ? '34rem' : null;
            portfolio.columnSet = phone ? 'phone' : 'compact';
            sitesView.columnSet = phone ? 'phone' : size === 'tablet' ? 'tablet' : 'full';
            // Rows a finger can hit
            portfolio.rowHeight = sitesView.rowHeight = stacked ? 44 : null;
            whatIf.text = phone ? 'Try a what-if' : whatIfText;
            zoom.hidden = phone;
        }
    }

    //endregion

    itemsConfig({ programme, network, topology }) {
        const
            me = this,
            { project } = programme;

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
                        ],
                        onAction : ({ source }) => me.view = source.value
                    },
                    scenarios : {
                        type      : 'combo',
                        cls       : 'po-scenarios',
                        ariaLabel : 'Scenario',
                        editable  : false,
                        // With the plan of record alone there is nothing to pick: shown once a scenario is kept
                        hidden    : true,
                        items     : [{ value : 'plan', text : 'Plan of record' }],
                        value     : 'plan',
                        onSelect  : 'up.onScenarioPick'
                    },
                    kpis : { type : 'kpistrip' }
                }
            },
            // Takes the top strip's place while a scenario is open
            scenarioBar : {
                type      : 'scenariobar',
                hidden    : true,
                listeners : { undo : 'up.onScenarioUndo', keep : 'up.onScenarioKeep' }
            },
            main : {
                type   : 'container',
                cls    : 'po-main',
                // A view takes the other's place at once
                layout : { type : 'card', animateCardChange : false },
                items  : {
                    programmeView : me.programmeConfig(programme, network, topology),
                    // Every site with every column
                    // A card layout hides the header of a panel that is its card, so the grid's panel is in one
                    sitesCard     : {
                        type   : 'container',
                        cls    : 'po-sites',
                        layout : 'fit',
                        items  : {
                            sitesView : {
                                type      : 'siteportfolio',
                                columnSet : 'full',
                                everySite : true,
                                firstSite,
                                network,
                                listeners : { openSite : 'up.onOpenSite' }
                            }
                        }
                    },
                    siteView : {
                        type      : 'siteview',
                        network,
                        listeners : { figures : 'up.onSiteFigures', siteChange : 'up.onSiteChange' }
                    }
                }
            }
        };
    }

    // The programme view: the plan card and the side column
    programmeConfig({ project, calendars, resources, tasks, assignments, dependencies }, network, topology) {
        const me = this;

        return {
            type   : 'container',
            cls    : 'po-programme',
            layout : 'hbox',
            items  : {
                plan : {
                    type   : 'panel',
                    cls    : 'po-card po-plan',
                    title  : 'Programme plan',
                    layout : 'fit',
                    strips : {
                        actions : {
                            type     : 'toolbar',
                            dock     : 'header',
                            cls      : 'po-card-tools',
                            // The tools wrap where they do not fit (responsive.css), rather than going into a menu
                            overflow : null,
                            items    : {
                                // What the plan is made of; it takes the room, so the tools are at the far end
                                summary : { type : 'widget', cls : 'po-card-note' },
                                whatIf  : {
                                    type      : 'button',
                                    cls       : 'po-chip',
                                    text      : whatIfText,
                                    // Named by what it does; without it the tooltip would be its name
                                    ariaLabel : 'What if the licence award slips? Move the gate six months',
                                    tooltip   : 'Or press here to move it six months',
                                    onClick   : 'up.onWhatIfClick'
                                },
                                // In a scenario: what the baselines are, and how much of the plan moves
                                record : {
                                    type   : 'widget',
                                    cls    : 'po-card-note',
                                    hidden : true,
                                    html   : 'Baselines: plan of record'
                                },
                                moves : { type : 'widget', cls : 'po-late-note', hidden : true },
                                zoom  : {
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
                        cls      : 'po-legend',
                        // The key wraps where it does not fit, rather than going into a menu
                        overflow : null,
                        items    : {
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
                        portfolio : {
                            type      : 'siteportfolio',
                            firstSite,
                            network,
                            listeners : { openSite : 'up.onOpenSite' }
                        }
                    }
                }
            }
        };
    }

    updateView(view) {
        const
            me                               = this,
            { main, views, kpis, siteView } = me.parts ?? {};

        if (main) {
            main.layout.activeItem = me.parts[{ programme : 'programmeView', sites : 'sitesCard', site : 'siteView' }[view]];
            views.items.forEach(button => button.pressed = button.value === view);
            // The grid of every site: 4,012 rows grouped, made the first time it is asked for
            view === 'sites' && (me.parts.sitesView.sites ??= me.sites);
            // The top strip's figures are the programme's, or the site's
            kpis.figures = view === 'site' ? me.siteFigures : me.programmeFigures;
            siteView.site ??= me.sites.find(site => site.id === firstSite) ?? me.sites[0];
        }
    }

    // "Open site" of a grid: the site view, on that site
    onOpenSite({ site }) {
        this.parts.siteView.site = site;
        this.view = 'site';
    }

    onSiteFigures({ figures }) {
        this.siteFigures = figures;

        if (this.view === 'site') {
            this.parts.kpis.figures = figures;
        }
    }

    // A site's row changed in the site view: the grids show it
    onSiteChange({ site }) {
        const { portfolio, sitesView } = this.parts;

        [portfolio, sitesView].forEach(grid => grid.refreshSite(site));
    }

    updateScenarioOpen(open) {
        // Nothing to say before the app is built
        if (!this.parts) {
            return;
        }

        const
            me                                      = this,
            { top, scenarioBar, plan, readiness, portfolio, scenarios } = me.parts,
            { whatIf, summary, record, moves }      = plan.widgetMap,
            tag                                     = open ? '<span class="po-tag">Scenario</span>' : '';

        top.hidden = open;
        scenarioBar.hidden = !open;
        me.element.classList.toggle('po-scenario-open', open);

        // Every card says it
        plan.title = `Programme plan${tag}`;
        readiness.title = `Regional readiness${tag}`;
        portfolio.title = `Site portfolio${tag}`;
        whatIf.hidden = summary.hidden = open;
        record.hidden = moves.hidden = !open;

        if (!open) {
            readiness.lost = portfolio.slips = null;
            scenarios.value = 'plan';
        }
    }

    // The chip of the plan's header: the licence award six months later, as a drag of the gate would do it
    onWhatIfClick() {
        const
            { gantt } = this.parts,
            gate      = gantt.taskStore.getById('g2');

        return gantt.features.scenario.move(gate.id, DateHelper.add(gate.startDate, 6, 'month'));
    }

    onScenarioUndo() {
        return this.parts.gantt.features.scenario.undo();
    }

    // Keeps the scenario beside the plan of record: its moves are saved under a name, the plan is restored
    async onScenarioKeep() {
        const
            { gantt, scenarios } = this.parts,
            { scenario }         = gantt.features,
            moves                = scenario.moves.map(({ id, startDate }) => ({ id, date : startDate })),
            text                 = scenario.moves.map(gate => `${gate.name} ${slip(gate.slipDays)}`).join(', ');

        await scenario.undo();

        // The kept scenarios by their combo value: each the gates it moved and where to
        const value = `kept-${scenarios.store.count}`;

        (this.kept ??= new Map()).set(value, moves);
        scenarios.store.add({ value, text });
        scenarios.hidden = false;
        Toast.show(`Saved as “${text}”. The plan of record is unchanged.`);
    }

    // The scenario combo: the plan of record, or a kept scenario opened again
    async onScenarioPick({ record }) {
        const
            { scenario } = this.parts.gantt.features,
            moves        = this.kept?.get(record?.value);

        for (const { id, date } of moves ?? []) {
            await scenario.move(id, date);
        }
    }

    /**
     * The scenario's cost in the bar, the plan's header, the grid and the map
     * @param {Object} plan The outcome of the plan as it stands
     * @param {Object} measured The outcome of the plan of record
     * @param {ProgrammeTask[]} tasks The leaf tasks
     */
    showScenario(plan, measured, tasks) {
        const
            me     = this,
            { gantt, scenarioBar, plan : planCard, readiness, portfolio } = me.parts,
            cost   = costOf(plan, measured),
            gates  = gantt.features.scenario.moves,
            moved  = tasks.filter(task => task.slipDays),
            waves  = tasks.filter(task => task.wave),
            // The waves that stop for the frost and now start a year later
            lost   = waves.filter(wave => wave.frost &&
                wave.startDate.getFullYear() > wave.measured.startDate.getFullYear()),
            [gate] = gates;

        scenarioBar.summary = {
            moved : gates.length === 1 ?
                `${gate.name} moved ${dayMonth(gate.measured.startDate)} → ${dayDate(gate.startDate)}` :
                `${gates.length} gates moved`,
            figures : [
                { id : 'launch', value : dayDate(plan.launch), delta : slip(cost.launchSlip), label : 'Launch, capitals' },
                {
                    id    : 'fifty',
                    value : plan.fifty ? monthYear(plan.fifty) : 'After 2032',
                    delta : cost.fiftySlip == null ? '' : slip(cost.fiftySlip),
                    label : 'Reaches 50% coverage'
                },
                { id : 'total', value : money(plan.total), delta : `+${money(cost.extra)}`, label : 'Programme capex' },
                { id : 'later', value : money(cost.later), label : `Moves into ${cost.laterFrom}–${cost.laterTo % 100}` }
            ]
        };
        // The engine's critical path in the scenario, against the plan of record's: where it ends now, if it changed
        const
            { recordCritical } = me,
            critical  = tasks.filter(task => task.critical),
            unchanged = critical.length === recordCritical.size && critical.every(task => recordCritical.has(task.id)),
            path      = unchanged ? 'critical path unchanged' :
                `critical path now ${critical.at(-1)?.name.split(' · ')[0] ?? 'gone'}`;

        planCard.widgetMap.moves.html = icon('clock') +
            StringHelper.xss`${moved.length} of ${tasks.length} tasks move<span class="po-note-more"> · ${path}</span>`;
        readiness.lost = {
            waves : lost.map(wave => wave.wave),
            sites : lost.reduce((sum, wave) => sum + wave.sites, 0)
        };
        portfolio.slips = Object.fromEntries(waves.map(wave => [wave.wave, wave.slipDays]));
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
        const me = this;

        await me.parts.gantt.project.commitAsync();
        await me.onPlanReady();
        // The time axis is there now: the plan takes the size the app has (updateSize)
        // The plan of record's critical path, to tell whether a scenario changes it
        me.recordCritical = new Set(me.parts.gantt.taskStore.allRecords.filter(task => task.isLeaf && task.critical)
            .map(task => task.id));
        me.started = true;
        me.parts.gantt.size = me.size ?? 'desktop';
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
        // What a site's own plan hangs on: the licence award and its rollout wave
        me.parts.siteView.programme = {
            statusDate : project.statusDate.getTime(),
            gateDate   : project.taskStore.getById('g2').startDate.getTime(),
            waves      : Object.fromEntries(tasks.filter(task => task.wave)
                .map(wave => [wave.wave, { start : wave.startDate.getTime(), end : wave.endDate.getTime() }]))
        };

        if (gantt.features.scenario.isOpen) {
            me.showScenario(plan, measured, tasks);

            return;
        }

        me.programmeFigures = [
            { id : 'fifty', cls : 'po-kpi-answer', value : plan.fifty ? monthYear(plan.fifty) : 'After 2032', label : '50% coverage · 0% today' },
            { id : 'sites', value : `0 / ${count(me.sites.length)}`, label : 'Sites upgraded' },
            { id : 'launch', value : dayDate(plan.launch), label : 'Launch, capitals' },
            { id : 'capex', value : money(plan.spent), label : 'Capex to date' },
            { id : 'slip', cls : 'po-kpi-divided', value : slip(Math.round((plan.launch - measured.launch) / dayMs)), label : 'Slip vs baseline' }
        ];

        if (me.view !== 'site') {
            kpis.figures = me.programmeFigures;
        }
    }
}

// Registers the widget type, used as `type : 'programmeapp'`
ProgrammeApp.initClass();
