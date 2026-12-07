import { Panel, StringHelper } from '@bryntum/core-enterprise';
import ProgrammeTask from '../model/ProgrammeTask.js';
import { icon } from '../util/Icons.js';
// Registers the widget type used below
import './ProgrammeGantt.js';

const
    // The call to action, a Button's text as DomConfigs
    whatIfText = [{ tag : 'span', text : 'What if the licence award slips?' }, { tag : 'b', text : 'Drag the gate' }],
    legend     = [
        ['work', 'Work and progress'], ['critical', 'Critical path'],
        ['gate', 'External gate'], ['frost', 'Ground frost']
    ];

/**
 * The programme plan's card: a Panel with the plan (plan/ProgrammeGantt.js) in it, the what-if chip in its header
 * and the key to the bars under it. While a scenario is open the header says so and how much of the plan moves.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/widget/Panel#config-strips
 * https://bryntum.com/docs/api/Core/widget/Panel#config-bbar
 */
export default class PlanCard extends Panel {
    static $name = 'PlanCard';

    static type = 'plancard';

    static configurable = {
        /**
         * The parsed data/programme.json, set once: the Gantt's project is made from it
         * @config {Object}
         */
        programme : null,

        /**
         * A what-if scenario is open: the header names it in place of the plan's own notes
         * @prp {Boolean}
         */
        scenarioOpen : false,

        /**
         * While a scenario is open, what it moves: `{ moved, of, path }`, tasks moved of all, and what became of the
         * critical path
         * @prp {Object}
         */
        moves : null,

        /**
         * On a phone: a short call to action
         * @prp {Boolean}
         */
        compact : false,

        title  : 'Programme plan',
        cls    : 'po-card po-plan',
        layout : 'fit',

        strips : {
            actions : {
                type     : 'toolbar',
                dock     : 'header',
                cls      : 'po-card-tools',
                // The tools wrap where they do not fit (responsive.css), rather than going into a menu
                overflow : null,
                items    : {
                    // The tools are at the far end of the header
                    fill   : '->',
                    whatIf : {
                        type      : 'button',
                        cls       : 'po-chip',
                        text      : whatIfText,
                        // Named by what it does; without it the tooltip would be its name
                        ariaLabel : 'What if the licence award slips? Move the gate six months',
                        tooltip   : 'Or press here to move it six months',
                        onClick   : 'up.onWhatIfClick'
                    },
                    // In a scenario: what the baselines are, and how much of the plan moves
                    record    : { type : 'widget', cls : 'po-card-note', hidden : true, html : 'Baselines: plan of record' },
                    movesNote : { type : 'widget', cls : 'po-late-note', hidden : true }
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
                    html : legend.map(([key, text]) => `<span class="po-legend-key po-legend-${key}">${text}</span>`).join('')
                }
            }
        }
    };

    construct(config) {
        const { project, calendars, resources, tasks, assignments, dependencies } = config.programme;

        super.construct({
            ...config,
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
        });
    }

    /**
     * The plan
     * @member {ProgrammeGantt}
     */
    get gantt() {
        return this.widgetMap.gantt;
    }

    updateScenarioOpen(open) {
        const { whatIf, movesNote } = this.widgetMap;

        this.title = `Programme plan${open ? '<span class="po-tag">Scenario</span>' : ''}`;
        whatIf.hidden = open;
        // EXPERIMENT: the baselines are off (ProgrammeGantt), so their note stays hidden
        movesNote.hidden = !open;
    }

    updateMoves(moves) {
        this.widgetMap.movesNote.html = moves ? icon('clock') +
            StringHelper.xss`${moves.moved} of ${moves.of} tasks move<span class="po-note-more"> · ${moves.path}</span>` : '';
    }

    updateCompact(compact) {
        this.widgetMap.whatIf.text = compact ? 'Try a what-if' : whatIfText;
    }
}

// Registers the widget type, used as `type : 'plancard'`
PlanCard.initClass();
