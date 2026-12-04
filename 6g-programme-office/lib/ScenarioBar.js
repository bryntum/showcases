import { Container, StringHelper } from '@bryntum/core-enterprise';
import { icon } from './util/Icons.js';
import './KpiStrip.js';

/**
 * The top strip while a what-if scenario is open, in reversed ink so it cannot be taken for the plan: what was moved,
 * what it costs as figures with their difference to the plan of record, then Undo and Keep scenario.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/widget/Container
 * https://bryntum.com/docs/api/Core/widget/Button
 */
export default class ScenarioBar extends Container {
    static $name = 'ScenarioBar';

    static type = 'scenariobar';

    static configurable = {
        /**
         * What the scenario is and costs: `{ moved, figures }`, a sentence and the figures of a {@link KpiStrip}
         * @prp {Object}
         */
        summary : null,

        cls    : 'po-scenario-bar',
        layout : 'hbox',
        role   : 'status',

        items : {
            mark  : { type : 'widget', cls : 'po-scenario-mark', html : icon('flask') },
            title : { type : 'widget', cls : 'po-title' },
            kpis  : { type : 'kpistrip', flex : 1 },
            undo  : {
                type      : 'button',
                cls       : 'po-scenario-undo',
                icon      : 'b-icon-undo',
                text      : 'Undo',
                // Named by its text; without it the tooltip would be its name
                ariaLabel : 'Undo',
                tooltip   : 'Back to the plan of record',
                onClick   : 'up.onUndoClick'
            },
            keep : {
                type      : 'button',
                cls       : 'po-scenario-keep',
                icon      : 'b-icon-check',
                text      : 'Keep scenario',
                ariaLabel : 'Keep scenario',
                tooltip   : 'Save it beside the plan of record, which stays as it is',
                onClick   : 'up.onKeepClick'
            }
        }
    };

    updateSummary(summary) {
        const { title, kpis } = this.widgetMap;

        title.html = StringHelper.xss`<h2>Scenario, not the plan of record</h2><p>${summary?.moved ?? ''}</p>`;
        kpis.figures = summary?.figures;
    }

    onUndoClick() {
        /**
         * Undo was pressed
         * @event undo
         */
        this.trigger('undo');
    }

    onKeepClick() {
        /**
         * Keep scenario was pressed
         * @event keep
         */
        this.trigger('keep');
    }
}

// Registers the widget type, used as `type : 'scenariobar'`
ScenarioBar.initClass();
