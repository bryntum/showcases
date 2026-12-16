import { EventModelEnterprise } from '@bryntum/scheduler-enterprise';

/**
 * A repair job: one step of a work order, done in a bay. It names the parts it needs when it starts. Whether those
 * parts are there is worked out from the plan (parts/PartsLedger.js) and kept on the job, so the event renderer and
 * the tooltip read it from the record.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Scheduler/model/EventModelEnterprise
 */
export default class JobModel extends EventModelEnterprise {
    static $name = 'JobModel';

    static fields = [
        'workOrder',
        'step',
        'component',
        'machine',
        'customer',
        // The day the customer was promised the component back, the last step's end is measured against it
        { name : 'promised', type : 'date' },
        // `[{ part, qty }]`, needed at the start of the job
        { name : 'parts', defaultValue : [] },

        // Worked out from the plan, not part of it: not saved, and left alone by undo
        // `ready`, `arriving` or `short`
        { name : 'readiness', defaultValue : 'ready', persist : false },
        // For a short job, the first date all its parts are in stock; `null` when no order on the way covers them
        { name : 'availableFrom', type : 'date', persist : false },
        // The job uses the part picked in the parts grid
        { name : 'usesPickedPart', type : 'boolean', defaultValue : false, persist : false }
    ];

    /**
     * What the job is called in the grid, the tooltip and the chip: its work order, the component and the step
     * @member {String}
     */
    get title() {
        return `${this.workOrder} · ${this.component}, ${this.step.toLowerCase()}`;
    }
}
