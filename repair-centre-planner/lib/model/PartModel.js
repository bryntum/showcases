import { Model } from '@bryntum/core-enterprise';

/**
 * A part of the catalogue: what the centre has of it. The parts are in a store of the plan's undo queue, so a stock
 * count changed in the grid is undone like a moved job.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/data/Model
 */
export default class PartModel extends Model {
    static $name = 'PartModel';

    static fields = [
        'description',
        'supplier',
        // How many are in the centre's stock at the start of the plan
        { name : 'onHand', type : 'number' },
        // The stock it should not go under
        { name : 'safetyStock', type : 'number', defaultValue : 0 }
    ];
}
