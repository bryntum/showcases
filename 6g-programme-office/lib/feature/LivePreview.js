import { GanttFeature, ProjectModel } from '@bryntum/gantt-enterprise';

/**
 * Works out what a gate's new date would do to the plan while the gate is
 * still being dragged, so the charts, the figures and the grid can follow the pointer.
 *
 * The Gantt's own project is left alone during a drag (TaskDrag only writes to it on drop). A second project with no
 * view, a copy of the plan made when the drag starts, takes the date instead: the engine schedules it, and the copy's
 * tasks are handed to whoever listens. Public API only: ProjectModel, its `inlineData`, `setConstraint`,
 * `commitAsync` and the Gantt's drag events.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Gantt/model/ProjectModel#property-inlineData
 * https://bryntum.com/docs/api/Gantt/view/Gantt#event-taskDrag
 */
export default class LivePreview extends GanttFeature {
    static $name = 'LivePreview';

    static type = 'livePreview';

    construct(...args) {
        super.construct(...args);

        this.client.on({
            taskDragStart          : 'onDragStart',
            taskDrag               : 'onDrag',
            afterTaskDrop          : 'end',
            taskDragAbortFinalized : 'onAbort',
            thisObj                : this
        });
    }

    /**
     * A drag is being followed
     * @member {Boolean}
     * @readonly
     */
    get isLive() {
        return Boolean(this.drag);
    }

    // The copy is made once the scenario is open, a frame after it: the frame a drag starts in only starts the drag
    onDragStart({ taskRecords : [task] }) {
        const
            me    = this,
            drag  = {},
            frame = () => new Promise(requestAnimationFrame);

        me.end();
        me.taskId = task.id;
        me.drag = drag;
        me.ready = frame().then(frame).then(frame).then(() => {
            if (me.drag === drag) {
                me.client.features.scenario.beginNow();

                return me.copyPlan();
            }
        });
    }

    // A copy of the plan as it stands, its baselines the plan of record (Scenario has just taken them)
    copyPlan() {
        const
            me                                                              = this,
            { project }                                                     = me.client,
            { tasksData, dependenciesData, calendarsData, resourcesData, assignmentsData } = project.inlineData;

        me.copy = new ProjectModel({
            taskModelClass       : project.taskStore.modelClass,
            calendar             : project.calendar.id,
            dependenciesCalendar : project.dependenciesCalendar,
            startDate            : project.startDate,
            statusDate           : project.statusDate,
            calendarsData,
            tasksData,
            dependenciesData,
            resourcesData,
            assignmentsData
        });
        // What is not kept with the data: the waves' number of sites
        project.taskStore.forEach(real => real.sites && me.copy.taskStore.getById(real.id).set('sites', real.sites));

        return me.copy.commitAsync();
    }

    // Every date the pointer passes is asked for; the last one asked for is the one worked out next
    onDrag({ startDate, changed }) {
        const me = this;

        if (me.drag && changed && startDate?.getTime() !== me.asked) {
            me.asked = startDate.getTime();
            me.running ??= me.run();
        }
    }

    async run() {
        const me = this;

        await me.ready;

        while (me.copy && me.asked !== me.placed) {
            const
                { copy } = me,
                date     = me.asked;

            await copy.taskStore.getById(me.taskId).setConstraint('startnoearlierthan', new Date(date));
            await copy.commitAsync();

            if (me.copy !== copy) {
                break;
            }

            me.placed = date;
            // One preview a frame at most, drawn before the next is worked out
            await new Promise(requestAnimationFrame);

            if (me.copy !== copy) {
                break;
            }

            /**
             * The plan as it would be with the dragged gate where the pointer is, fired on the Gantt
             * @event livePreview
             * @param {ProgrammeTask[]} tasks The leaf tasks of the copy
             */
            me.client.trigger('livePreview', { tasks : copy.taskStore.allRecords.filter(task => task.isLeaf) });
        }

        me.running = null;
    }

    // The drag was given up: whoever followed it goes back to the plan
    onAbort() {
        this.end();
        /**
         * A drag that was followed ended without a drop, fired on the Gantt
         * @event livePreviewEnd
         */
        this.client.trigger('livePreviewEnd');
    }

    end() {
        this.copy?.destroy();
        this.copy = this.drag = this.asked = this.placed = this.running = null;
    }

    doDestroy() {
        this.end();
        super.doDestroy();
    }
}

// Registers the feature, enabled by `features : { livePreview : true }`
LivePreview.initClass();
