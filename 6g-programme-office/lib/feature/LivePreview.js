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
            afterTaskDrop          : 'onDrop',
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

    // The copy is made once the scenario is open, a frame after it: the frame a drag starts in only starts the drag.
    // What a drag works with (its copy, the date asked for, its runner) is kept on the drag, so a drag that has ended
    // can neither be mistaken for the next one nor reach its state
    onDragStart({ taskRecords : [task] }) {
        const
            me    = this,
            drag  = { taskId : task.id, from : task.startDate?.getTime() },
            frame = () => new Promise(requestAnimationFrame);

        me.end();
        me.drag = drag;
        drag.ready = frame().then(frame).then(frame).then(() => {
            if (me.owns(drag)) {
                me.client.features.scenario.beginNow();

                return me.copyPlan(drag);
            }
        });
    }

    // The drag is the one being followed, and there is still a Gantt to follow it in
    owns(drag) {
        return this.drag === drag && !this.isDestroyed;
    }

    // A copy of the plan as it stands, its baselines the plan of record (Scenario has just taken them)
    async copyPlan(drag) {
        const
            { project }                                                     = this.client,
            { tasksData, dependenciesData, calendarsData, resourcesData, assignmentsData } = project.inlineData,
            copy                                                            = new ProjectModel({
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
        project.taskStore.forEach(real => real.sites && copy.taskStore.getById(real.id).set('sites', real.sites));
        await copy.commitAsync();

        // The drag ended while the copy was scheduled: it is not kept
        if (this.owns(drag)) {
            drag.copy = copy;
        }
        else {
            copy.destroy();
        }
    }

    // Every date the pointer passes is asked for; the last one asked for is the one worked out next. The gate's own
    // date too (`changed` is false there), once another has been shown: back on it, the plan is as it was
    onDrag({ startDate, changed }) {
        const { drag } = this;

        if (drag && startDate && (changed || drag.asked != null) && startDate.getTime() !== drag.asked) {
            drag.asked = startDate.getTime();
            drag.running ??= this.run(drag);
        }
    }

    // After each step that waits, the drag may have ended: then nothing more is asked of its copy, which is destroyed
    // here, by the one that was using it, not under it
    async run(drag) {
        const
            me    = this,
            ended = () => {
                if (!me.owns(drag)) {
                    drag.copy?.destroy();
                    drag.copy = null;
                }

                return !drag.copy;
            };

        await drag.ready;

        while (!ended() && drag.asked !== drag.placed) {
            const
                { copy } = drag,
                date     = drag.asked;

            await copy.taskStore.getById(drag.taskId).setConstraint('startnoearlierthan', new Date(date));

            if (ended()) {
                break;
            }

            await copy.commitAsync();

            if (ended()) {
                break;
            }

            drag.placed = date;
            // One preview a frame at most, drawn before the next is worked out
            await new Promise(requestAnimationFrame);

            if (ended()) {
                break;
            }

            /**
             * The plan as it would be with the dragged gate where the pointer is, fired on the Gantt
             * @event livePreview
             * @param {ProgrammeTask[]} tasks The leaf tasks of the copy
             */
            me.client.trigger('livePreview', { tasks : copy.taskStore.allRecords.filter(task => task.isLeaf) });
        }

        drag.running = null;
    }

    // Dropped. A drop that moved the gate has the engine place the plan, and the app draws it. One that left the gate
    // where it was changes nothing, so whoever followed the drag is told to go back to the plan as it stands
    async onDrop() {
        const
            me       = this,
            { drag } = me;

        me.end();

        if (drag) {
            await me.client.project.commitAsync();

            const date = !me.isDestroyed && me.client.taskStore.getById(drag.taskId)?.startDate?.getTime();

            // Not when another drag has begun meanwhile: it draws its own
            if (date === drag.from && !me.drag) {
                me.client.trigger('livePreviewEnd');
            }
        }
    }

    // The drag was given up: whoever followed it goes back to the plan
    onAbort() {
        this.end();
        /**
         * A drag that was followed ended without a change to the plan, fired on the Gantt
         * @event livePreviewEnd
         */
        this.client.trigger('livePreviewEnd');
    }

    // The drag is no longer followed. Its copy is destroyed now, or by its runner if that is in the middle of a step
    end() {
        const { drag } = this;

        this.drag = null;

        if (drag && !drag.running) {
            drag.copy?.destroy();
            drag.copy = null;
        }
    }

    doDestroy() {
        this.end();
        super.doDestroy();
    }
}

// Registers the feature, enabled by `features : { livePreview : true }`
LivePreview.initClass();
