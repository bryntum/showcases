import { Panel } from '@bryntum/core-enterprise';
import StockChart from '../chart/StockChart.js';
import { dayDate, money } from '../util/Format.js';

/**
 * The projected stock of the part picked: a Panel with an AG Charts chart (chart/StockChart.js) in it. Its header
 * names the part and, where an order of it can be brought forward, offers to.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/widget/Panel#config-strips
 */
export default class StockCard extends Panel {
    static $name = 'StockCard';

    static type = 'stockcard';

    static configurable = {
        /**
         * What is shown: `{ part, days, order }`, a part of the catalogue, its stock by working day and the order
         * of it that can be brought forward, if any
         * @prp {Object}
         */
        shown : null,

        title  : 'Projected stock',
        cls    : 'rc-card rc-stock',
        layout : 'fit',

        // AG Charts' own DOM goes in this widget's element
        items : {
            chart : { type : 'widget', cls : 'rc-stock-chart' }
        },

        strips : {
            tools : {
                type     : 'toolbar',
                dock     : 'header',
                cls      : 'rc-card-tools',
                // The tools wrap where they do not fit, rather than going into a menu
                overflow : null,
                items    : {
                    part     : { type : 'widget', cls : 'rc-card-note' },
                    fill     : '->',
                    expedite : {
                        type    : 'button',
                        cls     : 'rc-expedite',
                        text    : 'Expedite order',
                        hidden  : true,
                        onClick : 'up.onExpediteClick'
                    }
                }
            }
        }
    };

    updateShown(shown, was) {
        const
            me                 = this,
            { part, expedite } = me.widgetMap,
            { order }          = shown;

        part.element.textContent = `${shown.part.id} · ${shown.part.description}`;
        expedite.hidden = !order;
        order && (expedite.tooltip =
            `Bring ${order.id} forward to ${dayDate(order.expediteEta)} for ${money(order.rushCost)} of rush freight`);

        me.chart ??= new StockChart(me.widgetMap.chart.element);
        /**
         * Resolves when the chart has drawn what was last shown
         * @member {Promise} drawn
         */
        // Another part is another chart; the same part after a change to the plan moves to its new stock
        me.drawn = me.chart.show({ days : shown.days, safetyStock : shown.part.safetyStock }, {
            anew : shown.part.id !== was?.part.id
        });
    }

    doDestroy() {
        this.chart?.destroy();
        super.doDestroy();
    }

    onExpediteClick() {
        /**
         * The next order of the part shown is to be brought forward
         * @event expedite
         * @param {String} part The part's id
         */
        this.trigger('expedite', { part : this.shown.part.id });
    }
}

// Registers the widget type, used as `type : 'stockcard'`
StockCard.initClass();
