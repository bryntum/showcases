import { Container, DomSync } from '@bryntum/core-enterprise';
import { icon } from './util/Icons.js';
import './KpiStrip.js';

/**
 * The top strip while a what-if scenario is open, in reversed ink so it cannot be taken for the plan: what was moved,
 * what it costs as figures with their difference to the plan of record, then Undo.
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
            kpis  : { type : 'kpistrip' },
            undo  : {
                type      : 'button',
                cls       : 'po-scenario-undo',
                icon      : 'b-icon-undo',
                text      : 'Undo',
                // Named by its text; without it the tooltip would be its name
                ariaLabel : 'Undo',
                tooltip   : 'Back to the plan of record',
                onClick   : 'up.onUndoClick'
            }
        }
    };

    updateSummary(summary) {
        const { title, kpis } = this.widgetMap;

        // Synced, as the figures are (KpiStrip): the sentence changes with every date a dragged gate passes
        DomSync.sync({
            targetElement : title.contentElement,
            // The widget's own classes and attributes are left as they are
            strict        : true,
            domConfig     : {
                children : [
                    { tag : 'h2', text : 'Scenario, not the plan of record' },
                    { tag : 'p', text : summary?.moved ?? '' }
                ]
            }
        });
        kpis.figures = summary?.figures;
    }

    onUndoClick() {
        /**
         * Undo was pressed
         * @event undo
         */
        this.trigger('undo');
    }
}

// Registers the widget type, used as `type : 'scenariobar'`
ScenarioBar.initClass();
