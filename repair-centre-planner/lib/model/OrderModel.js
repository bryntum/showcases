import { Model } from '@bryntum/core-enterprise';

/**
 * An order of a part on its way to the centre. Some can be brought forward, at the cost of rush freight. The orders
 * are in a store of the plan's undo queue, so bringing one forward is undone like a moved job.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/data/Model
 */
export default class OrderModel extends Model {
    static $name = 'OrderModel';

    static fields = [
        'part',
        { name : 'qty', type : 'number' },
        // The day it comes in
        { name : 'eta', type : 'date' },
        // The day it comes in when brought forward, for those that can be
        { name : 'expediteEta', type : 'date' },
        { name : 'rushCost', type : 'number', defaultValue : 0 },
        { name : 'expedited', type : 'boolean', defaultValue : false }
    ];

    /**
     * Whether the order can still be brought forward
     * @member {Boolean}
     */
    get expeditable() {
        return Boolean(this.expediteEta) && !this.expedited;
    }

    /**
     * Brings the order forward, at the cost of its rush freight
     */
    expedite() {
        this.set({ eta : this.expediteEta, expedited : true });
    }
}
