import { StringHelper, Widget } from '@bryntum/core-enterprise';

/**
 * The programme's key figures, plain numbers in a row: each a value over a label. The first is the answer the screen
 * exists for, when the coverage reaches its target.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/widget/Widget#config-html
 */
export default class KpiStrip extends Widget {
    static $name = 'KpiStrip';

    static type = 'kpistrip';

    static configurable = {
        /**
         * The figures, `{ id, value, label, cls, delta }`; a delta is what a scenario adds to the plan's figure
         * @prp {Object[]}
         */
        figures : null,

        cls  : 'po-kpis',
        role : 'group'
    };

    updateFigures(figures) {
        this.html = (figures ?? []).map(({ id, value, label, cls = '', delta = '' }) => StringHelper.xss`
            <div class="po-kpi ${cls}" data-kpi="${id}">
                <span class="po-kpi-value">${value}<small class="po-kpi-delta">${delta}</small></span>
                <span class="po-kpi-label">${label}</span>
            </div>`).join('');
    }
}

// Registers the widget type, used as `type : 'kpistrip'`
KpiStrip.initClass();
