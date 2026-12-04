import { TaskModel } from '@bryntum/gantt-enterprise';

/**
 * A step of a site's plan (model/SitePlan.js): its note is the label beside its bar, its health the icon before its
 * name, and an external step is the programme's gate the site waits for.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Gantt/model/TaskModel
 */
export default class SiteTask extends TaskModel {
    static $name = 'SiteTask';

    static fields = ['note', { name : 'health', defaultValue : 'pending' }, { name : 'external', type : 'boolean' }];
}
