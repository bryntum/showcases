import { Container, DateHelper, Responsive, Store } from '@bryntum/core-enterprise';
import BayModel from './model/BayModel.js';
import JobModel from './model/JobModel.js';
import OrderModel from './model/OrderModel.js';
import PartModel from './model/PartModel.js';
import PartsLedger from './parts/PartsLedger.js';
import { blankKpis, kpis } from './parts/Kpis.js';
import { demands, partRows } from './parts/PartRows.js';
import { readinessByDay } from './parts/ReadinessByDay.js';
import { moveJob, resolveShortages } from './schedule/ShortageResolver.js';
import { readiness } from './util/Icons.js';
// Register the widget types used below
import './KpiBar.js';
import './panel/PlanCard.js';
import './panel/PartsCard.js';
import './panel/StockCard.js';

// The working days from one date up to another, each the ms of its start
const workingDays = (from, to) => {
    const
        end  = new Date(`${to}T00:00`),
        days = [];

    for (let day = new Date(`${from}T00:00`); day < end; day = DateHelper.add(day, 1, 'day')) {
        ![0, 6].includes(day.getDay()) && days.push(day.getTime());
    }

    return days;
};

/**
 * The app: the key figures, the repair plan, and under it the parts the jobs need and the projected stock of one of
 * them. The plan is the Scheduler's project. Whenever the engine has placed it (`dataReady`), the parts' stock is
 * worked out from the jobs' start dates (parts/PartsLedger.js) and every figure, row and bar colour follows from that.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Scheduler/model/ProjectModelEnterprise#event-dataReady
 * https://bryntum.com/docs/api/Core/data/stm/StateTrackingManager
 * https://bryntum.com/docs/api/Core/widget/Container
 * https://bryntum.com/docs/api/Core/widget/mixin/Responsive
 */
export default class RepairCentreApp extends Container.mixin(Responsive) {
    static $name = 'RepairCentreApp';

    static type = 'repaircentreapp';

    static configurable = {
        /**
         * The parsed data/centre.json
         * @config {Object}
         */
        data : null,

        /**
         * The part whose stock is shown and whose jobs are outlined in the plan: the worst part of the job picked,
         * or the part of the row picked in the grid. `null` shows the part the plan is shortest of
         * @prp {String|null}
         */
        pickedPart : null,

        /**
         * `desktop`, `tablet` or `phone`, set by the `responsive` states from the app's width. A tablet stacks the
         * cards in a page that scrolls, a phone shows one of them at a time
         * @prp {String}
         */
        size : null,

        /**
         * On a phone, the card shown: `plan`, `parts` or `stock`
         * @prp {String}
         */
        tab : 'plan',

        // The mixin's own state names, with this app's widths
        responsive : {
            small  : { when : 700, size : 'phone' },
            medium : { when : 1100, size : 'tablet' },
            large  : { size : 'desktop' }
        },

        cls    : 'rc-app',
        layout : 'vbox'
    };

    construct(config) {
        const
            me       = this,
            { data } = config;

        // The catalogue: a store, so a stock count changed in the grid is undone with the plan's own undo queue
        me.partStore = new Store({ modelClass : PartModel, data : data.parts });
        me.ledger = new PartsLedger({
            parts : me.partStore.records,
            days  : workingDays(data.plan.startDate, data.plan.endDate)
        });
        // The orders on the way: a store, so bringing one forward is undone with the plan's own undo queue
        me.orderStore = new Store({ modelClass : OrderModel, data : data.inbound });
        // The part lines of each job, for its tooltip
        me.linesByJob = new Map();

        super.construct({ ...config, items : me.itemsConfig(data) });

        me.cards = me.widgetMap;
        // The responsive state may have been set before the items existed
        me.updateSize(me.size ?? 'desktop');
    }

    itemsConfig(data) {
        const { plan } = data;

        return {
            // The tiles are there from the start, their figures follow when the engine has placed the plan
            kpis : { type : 'kpibar', figures : blankKpis() },
            // A phone shows one card at a time
            tabs : {
                type        : 'buttongroup',
                cls         : 'rc-segments rc-tabs',
                rendition   : 'padded',
                toggleGroup : true,
                hidden      : true,
                items       : {
                    planTab  : { text : 'Plan', tab : 'plan', pressed : true },
                    partsTab : { text : 'Parts', tab : 'parts' },
                    stockTab : { text : 'Stock', tab : 'stock' }
                },
                onToggle : 'up.onTabToggle'
            },
            plan : {
                type     : 'plancard',
                schedule : {
                    startDate : plan.startDate,
                    endDate   : plan.endDate,
                    partLines : job => this.linesByJob.get(job.id) ?? [],
                    project   : this.projectConfig(data)
                }
            },
            below : {
                type   : 'container',
                cls    : 'rc-below',
                layout : 'hbox',
                items  : {
                    parts : { type : 'partscard' },
                    stock : { type : 'stockcard' }
                }
            }
        };
    }

    // The plan's project: the bays, the jobs with what their work order says, and the steps' order
    projectConfig({ plan, bays, workOrders, jobs, dependencies, bayService }) {
        const orders = new Map(workOrders.map(order => [order.id, order]));

        return {
            eventModelClass    : JobModel,
            resourceModelClass : BayModel,
            // Monday to Friday: a job running into the weekend goes on after it
            calendar           : 'workweek',
            calendars          : [{
                id        : 'workweek',
                name      : 'Working week',
                intervals : [{
                    recurrentStartDate : 'on Sat at 0:00',
                    recurrentEndDate   : 'on Mon at 0:00',
                    isWorking          : false
                }]
            }],
            resources : bays,
            // A job starts no earlier than planned; the engine moves it later when the step before it ends later
            events    : jobs.map(({ bay, ...job }) => ({
                ...job,
                ...orders.get(job.workOrder),
                id             : job.id,
                name           : `${job.workOrder} ${job.step}`,
                resourceId     : bay,
                constraintType : 'startnoearlierthan',
                constraintDate : job.startDate
            })),
            dependencies       : dependencies.map(({ id, from, to }) => ({ id, fromEvent : from, toEvent : to })),
            resourceTimeRanges : bayService,
            timeRanges         : [{ id : 'now', name : 'Now', startDate : plan.now }]
        };
    }

    /**
     * The repair plan
     * @member {RepairSchedule}
     */
    get schedule() {
        return this.widgetMap.schedule;
    }

    /**
     * Has the engine place the plan, then shows what follows from it
     * @returns {Promise}
     */
    async start() {
        const
            me                     = this,
            { schedule }           = me,
            { plan, parts, stock } = me.cards;

        const { stm } = schedule.project;

        await schedule.project.commitAsync();
        me.started = true;
        me.reproject();
        // Both charts drawn
        await Promise.all([plan.drawn, stock.drawn]);

        // Several changes made together are worked out once (`buffer`)
        schedule.project.on({ dataReady : 'reproject', buffer : 1, thisObj : me });
        me.orderStore.on({ change : 'reproject', buffer : 1, thisObj : me });
        me.partStore.on({ change : 'reproject', buffer : 1, thisObj : me });
        // The parts a job needs are not the engine's to place: a changed quantity is told by the job's store
        schedule.eventStore.on({ update : 'onJobUpdate', buffer : 1, thisObj : me });

        // Every change from here on can be taken back: a moved job and an order brought forward alike
        stm.addStore(me.orderStore);
        stm.addStore(me.partStore);
        stm.autoRecord = true;
        stm.enable();
        stm.on({
            recordingStop : 'onUndoQueueChange',
            restoringStop : 'onUndoQueueChange',
            queueReset    : 'onUndoQueueChange',
            thisObj       : me
        });
        schedule.on({
            eventSelectionChange : 'onJobSelection',
            eventDrag            : 'onJobDrag',
            afterEventDrop       : 'onJobDragEnd',
            eventDragAbort       : 'onJobDragEnd',
            toParts              : ({ job }) => moveJob(job, job.availableFrom),
            thisObj              : me
        });
        plan.on({ resolve : 'onResolve', undo : 'onUndo', reset : 'onReset', thisObj : me });
        parts.on({
            partPick : ({ part }) => part && (me.pickedPart = part),
            jobClear : () => schedule.clearEventSelection(),
            lineEdit : 'onLineEdit',
            thisObj  : me
        });
        stock.on({ expedite : 'onExpedite', thisObj : me });
    }

    //region The plan's parts

    /**
     * Works the parts' stock out from the jobs' start dates and shows it: each job's readiness, the grid's rows, the
     * key figures and the stock chart
     */
    reproject() {
        const
            me         = this,
            { ledger } = me,
            jobs       = me.schedule.eventStore.allRecords,
            projection = me.projection = me.project(),
            rows       = me.rows = partRows({ jobs, parts : ledger.parts, projection });

        // Only what changed is written: a job whose readiness stays is not drawn again
        jobs.forEach(job => {
            const
                projected     = projection.jobs.get(job.id),
                status        = projected?.status ?? 'ready',
                availableFrom = status === 'short' && projected.availableFrom || null;

            if (job.readiness !== status || (job.availableFrom?.getTime() ?? null) !== availableFrom) {
                job.set({ readiness : status, availableFrom : availableFrom && new Date(availableFrom) });
            }
        });

        me.linesByJob = Map.groupBy(rows, row => row.jobId);
        me.cards.parts.rows = rows;
        me.cards.plan.resolvable = jobs.filter(job => job.readiness === 'short' && job.availableFrom).length;
        me.cards.kpis.figures = kpis({
            projection,
            rushFreight : me.orderStore.sum('rushCost', me.orderStore.query(order => order.expedited)),
            workOrders  : [...Map.groupBy(jobs, job => job.workOrder).values()].map(steps => ({
                end      : Math.max(...steps.map(job => job.endDate.getTime())),
                promised : steps[0].promised.getTime()
            }))
        });
        me.showCharts(projection);
    }

    // The stock of every part for the plan as it is, or with some jobs counted on another day (`moved`, by job id)
    project(moved) {
        const orders = this.orderStore.map(({ part, qty, eta }) => ({ part, qty, eta : eta.getTime() }));

        return this.ledger.project(demands(this.schedule.eventStore.allRecords, moved), orders);
    }

    // The jobs of each day and the stock of the part shown, for a projection
    showCharts(projection, moved) {
        const me = this;

        me.cards.plan.daily = readinessByDay(me.ledger.days, me.schedule.eventStore.allRecords.map(job => ({
            start     : job.startDate.getTime(),
            end       : job.endDate.getTime(),
            ...moved?.get(job.id),
            readiness : projection.jobs.get(job.id)?.status ?? 'ready'
        })));
        me.showStock(projection);
    }

    // While a job is dragged the charts show the plan with the job on the day it is over. Worked out when it reaches
    // another day, not on every move of the pointer. The steps after it are placed by the engine on the drop, so they
    // are counted where they are until then
    onJobDrag({ eventRecords : [job], startDate, endDate }) {
        const
            me    = this,
            start = startDate.getTime();

        if (start !== me.draggedTo) {
            const moved = new Map([[job.id, { start, end : endDate.getTime() }]]);

            me.draggedTo = start;
            me.showCharts(me.project(moved), moved);
        }
    }

    // Let go without a drop, or dropped where it may not be: the charts are the plan's again. After a drop they
    // already show the job where it now is, and stay so: what the engine moves with it follows when it has placed the
    // plan (`dataReady`). Drawing the plan as it was first would move the charts back and then forward again
    onJobDragEnd({ valid }) {
        this.draggedTo = null;
        valid || this.showCharts(this.projection);
    }

    // The stock of the part picked, else of the first part the plan is short of
    showStock(projection = this.projection) {
        const
            { ledger, rows } = this,
            partId = this.pickedPart ?? (rows.find(row => row.status === 'short') ?? rows[0]).part;

        this.cards.stock.shown = {
            part  : ledger.parts.get(partId),
            days  : projection.parts.get(partId).days,
            order : this.expeditable(partId)
        };
    }

    updatePickedPart(part) {
        const me = this;

        if (me.started) {
            // The jobs that need the part are outlined in the plan
            me.schedule.eventStore.forEach(job => {
                job.usesPickedPart = Boolean(part) && job.parts.some(line => line.part === part);
            });
            me.showStock();
        }
    }

    // A job picked in the plan narrows the grid to its parts and shows the stock of the worst of them
    onJobSelection({ selection }) {
        const
            me    = this,
            [job] = selection,
            lines = job ? me.linesByJob.get(job.id) ?? [] : [],
            worst = lines.toSorted((a, b) => readiness[b.status].rank - readiness[a.status].rank)[0];

        me.cards.parts.job = job ? { id : job.id, name : job.title } : null;
        // The part shown is the job's from here on, not that of a row picked before
        me.cards.parts.clearPick();
        me.pickedPart = worst?.part ?? null;
    }

    // A figure typed in the grid is written to where it lives: the stock on hand to the part, the quantity needed to
    // the job. Their stores tell of the change, and the stock is worked out again
    onLineEdit({ row, field, value }) {
        if (field === 'onHand') {
            this.partStore.getById(row.part).onHand = value;
        }
        else {
            const job = this.schedule.eventStore.getById(row.jobId);

            job.parts = job.parts.map(line => (line.part === row.part ? { ...line, qty : value } : line));
        }
    }

    onJobUpdate({ changes }) {
        'parts' in changes && this.reproject();
    }

    // The order of a part that can still be brought forward, if any
    expeditable(partId) {
        return this.orderStore.find(order => order.part === partId && order.expeditable);
    }

    // The orders' store tells of the change, and the stock is worked out again
    onExpedite({ part }) {
        this.expeditable(part)?.expedite();
    }

    // One at a time: a press while the plan is being placed, or while an undo is, does nothing. The jobs it moves are
    // one step of the undo queue, so the queue records by hand meanwhile
    async onResolve() {
        const
            me      = this,
            { stm } = me.schedule.project;

        if (me.resolving || stm.isRestoring) {
            return;
        }

        me.resolving = true;

        try {
            stm.isRecording && stm.stopTransaction();
            stm.autoRecord = false;
            stm.startTransaction('Resolve shortages');
            await resolveShortages({ eventStore : me.schedule.eventStore, reproject : () => me.reproject() });
        }
        finally {
            stm.isRecording && stm.stopTransaction();
            stm.autoRecord = true;
            me.resolving = false;
        }
    }

    onUndo() {
        return this.schedule.project.stm.undo();
    }

    onReset() {
        return this.schedule.project.stm.undoAll();
    }

    // Not `stm.canUndo`: that is false while the queue is still restoring, which is when it tells of an undo
    onUndoQueueChange({ source : stm }) {
        this.cards.plan.canUndo = stm.position > 0;
    }

    //endregion

    //region The responsive layout

    // Side by side, stacked in a page that scrolls, or one card at a time
    updateSize(size) {
        const
            me        = this,
            { cards } = me,
            phone     = size === 'phone';

        ['tablet', 'phone'].forEach(name => me.element?.classList.toggle(`rc-${name}`, size === name));

        if (cards) {
            me.scrollable = size === 'tablet' ? { overflowY : true } : false;
            cards.tabs.hidden = !phone;
            cards.below.layout = size === 'desktop' ? 'hbox' : 'vbox';
            cards.plan.size = size;
            cards.parts.phone = phone;
            cards.parts.tablet = size === 'tablet';
            me.showTab();
        }
    }

    updateTab() {
        this.cards && this.showTab();
    }

    showTab() {
        const
            { cards, tab } = this,
            phone          = this.size === 'phone';

        cards.plan.hidden = phone && tab !== 'plan';
        cards.below.hidden = phone && tab === 'plan';
        cards.parts.hidden = phone && tab !== 'parts';
        cards.stock.hidden = phone && tab !== 'stock';
    }

    onTabToggle({ source, pressed }) {
        if (pressed) {
            this.tab = source.tab;
        }
    }

    //endregion

    doDestroy() {
        this.orderStore.destroy();
        this.partStore.destroy();
        super.doDestroy();
    }
}

// Registers the widget type, used as `type : 'repaircentreapp'`
RepairCentreApp.initClass();
