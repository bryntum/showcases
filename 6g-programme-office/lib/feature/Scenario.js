import { GanttFeature } from '@bryntum/gantt-enterprise';

/**
 * What-if scenarios on the programme plan. Moving an external gate (by dragging it, by its date in the task editor
 * or by {@link #function-move}) opens a scenario: the plan as it stood becomes the tasks' baseline, so the Baselines
 * feature draws the plan of record under the bars, and the project's state tracking manager records every change the
 * engine makes from then on as one transaction. Undo takes the transaction back as a unit and puts the approved
 * baseline in place again, which restores the plan exactly.
 *
 * Only gates that have not passed can be moved: the rest of the plan follows from them.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/data/stm/StateTrackingManager
 * https://bryntum.com/docs/api/Gantt/data/TaskStore#function-setBaseline
 * https://bryntum.com/docs/api/Gantt/feature/TaskDrag#event-beforeTaskDrag
 * https://bryntum.com/docs/api/Gantt/feature/TaskEdit#event-beforeTaskSave
 */
export default class Scenario extends GanttFeature {
    static $name = 'Scenario';

    static type = 'scenario';

    construct(...args) {
        super.construct(...args);

        this.client.on({
            // A gate is about to move: what the engine does next is the scenario
            beforeTaskDrag         : ({ taskRecord }) => this.canMove(taskRecord) && this.beginSoon(),
            // The drop is the first thing that changes the plan: the scenario is open by then
            beforeTaskDropFinalize : 'beginNow',
            beforeTaskEdit         : ({ taskRecord }) => this.canMove(taskRecord),
            beforeTaskSave         : () => this.begin(),
            // Dropped where it was, or the editor closed with nothing changed: there is no scenario
            afterTaskDrop          : 'settle',
            // A drag given up (Escape) moved nothing either
            taskDragAbortFinalized : 'settle',
            afterTaskSave          : 'settle',
            taskEditCanceled       : 'settle',
            thisObj                : this
        });
    }

    /**
     * A scenario is open
     * @member {Boolean}
     * @readonly
     */
    isOpen = false;

    /**
     * An external gate that has not passed
     * @param {ProgrammeTask} task
     * @returns {Boolean}
     */
    canMove(task) {
        return Boolean(task.external) && task.percentDone < 100;
    }

    /**
     * The gates moved in the open scenario
     * @member {ProgrammeTask[]}
     * @readonly
     */
    get moves() {
        return this.client.taskStore.allRecords.filter(task => task.external && task.slipDays);
    }

    /**
     * Opens a scenario on the plan as it stands. Does nothing while one is open
     * @returns {Boolean} `true`, a listener of a preventable event returns it
     */
    begin() {
        const
            me                 = this,
            { client }         = me,
            { stm, taskStore } = client.project;

        if (!me.isOpen) {
            // The approved baseline, put back when the scenario closes
            me.approved = taskStore.allRecords.filter(task => task.baselines.first).map(task => ({
                baseline  : task.baselines.first,
                startDate : task.baselines.first.startDate,
                endDate   : task.baselines.first.endDate
            }));
            // The rows with no approved baseline (the groups) get one below, taken away again with the scenario
            me.unmeasured = taskStore.allRecords.filter(task => !task.baselines.first);
            // The plan of record becomes the baseline the scenario is measured against. Every task gets one, and
            // each would draw the plan again: it is drawn once, when they all have theirs
            client.suspendRefresh();
            taskStore.setBaseline(1);
            client.resumeRefresh(true);

            stm.enable();
            stm.startTransaction();

            me.isOpen = client.scenario = true;
            /**
             * A what-if scenario was opened, fired on the Gantt
             * @event scenarioOpen
             */
            client.trigger('scenarioOpen');
        }

        return true;
    }

    /**
     * Opens a scenario once the frame the drag starts in is drawn, so the bar follows the pointer at once. A drag
     * changes nothing in the plan before its drop
     * @returns {Boolean} `true`, a listener of a preventable event returns it
     */
    beginSoon() {
        const me = this;

        if (!me.isOpen && !me.beginning) {
            // Two frames: an animation frame requested from a pointer event still runs before that frame is drawn
            me.beginning = requestAnimationFrame(() => {
                me.beginning = requestAnimationFrame(() => me.beginNow());
            });
        }

        return true;
    }

    // Opens the scenario that waits to be opened, if one does
    beginNow() {
        const me = this;

        if (me.beginning) {
            cancelAnimationFrame(me.beginning);
            me.beginning = null;
            !me.isDestroyed && me.begin();
        }
    }

    /**
     * Moves a gate to a date, opening a scenario
     * @param {String} id The gate's id
     * @param {Date} date
     * @returns {Promise} Resolves when the engine has placed the plan
     */
    async move(id, date) {
        const task = this.client.taskStore.getById(id);

        this.begin();
        // As a drag does it: the gate starts no earlier than the date
        await task.setConstraint('startnoearlierthan', date);
        await this.client.project.commitAsync();
    }

    /**
     * Closes the scenario and restores the plan of record
     * @returns {Promise} Resolves when the engine has placed the plan
     */
    async undo() {
        const
            me          = this,
            { client }  = me,
            { project } = client,
            { stm }     = project;

        if (!me.isOpen) {
            return;
        }

        me.isOpen = false;
        await project.commitAsync();

        stm.isRecording && stm.stopTransaction();
        stm.canUndo && await stm.undo();
        stm.disable();
        stm.resetQueue();

        me.approved.forEach(({ baseline, startDate, endDate }) => baseline.set({ startDate, endDate }));
        me.unmeasured.forEach(task => task.baselines.removeAll());
        client.scenario = false;
        await project.commitAsync();
        /**
         * The scenario was closed and the plan of record restored, fired on the Gantt
         * @event scenarioClose
         */
        client.trigger('scenarioClose');
    }

    // After a drop or an edit: a scenario in which nothing moved is closed again
    async settle() {
        const { client } = this;

        // Given up before the scenario was opened: there is none
        cancelAnimationFrame(this.beginning);
        this.beginning = null;

        if (this.isOpen) {
            await client.project.commitAsync();

            if (!client.taskStore.allRecords.some(task => task.isLeaf && task.slipDays)) {
                await this.undo();
            }
        }
    }
}

// Registers the feature, enabled by `features : { scenario : true }`
Scenario.initClass();
