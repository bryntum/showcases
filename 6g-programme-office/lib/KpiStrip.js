import { DomSync, Widget } from '@bryntum/core-enterprise';

/**
 * The programme's key figures, plain numbers in a row: each a value over a label. The first is the answer the screen
 * exists for, when the coverage reaches its target.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/helper/DomSync#function-sync-static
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

    // Synced, not written as HTML: a figure that changes is a changed text in the elements that are there. Elements
    // made again would have the page work out its styles again, for every date a dragged gate passes
    updateFigures(figures) {
        DomSync.sync({
            targetElement : this.contentElement,
            // The widget's own classes and attributes are left as they are
            strict        : true,
            domConfig     : {
                children : (figures ?? []).map(({ id, value, label, cls = '', delta = '' }) => ({
                    class    : `po-kpi ${cls}`,
                    dataset  : { kpi : id, syncId : id },
                    children : [
                        {
                            tag      : 'span',
                            class    : 'po-kpi-value',
                            children : [
                                { tag : 'span', text : value },
                                { tag : 'small', class : 'po-kpi-delta', text : delta }
                            ]
                        },
                        { tag : 'span', class : 'po-kpi-label', text : label }
                    ]
                }))
            }
        });
    }
}

// Registers the widget type, used as `type : 'kpistrip'`
KpiStrip.initClass();
