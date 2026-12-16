import { ResourceModelEnterprise } from '@bryntum/scheduler-enterprise';

/**
 * A repair bay, bench or cell of the centre, in one of its shops.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Scheduler/model/ResourceModelEnterprise
 */
export default class BayModel extends ResourceModelEnterprise {
    static $name = 'BayModel';

    static fields = ['shop'];
}
