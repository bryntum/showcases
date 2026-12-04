import { AvatarRendering, DateHelper, DomHelper, StringHelper } from '@bryntum/core-enterprise';
import { dayMs } from '../model/Outcomes.js';
import { costOf } from '../model/Programme.js';
import { statusIcon, statusLabel } from '../util/Icons.js';
import { count, dayDate, dayMonth, money, monthYear, slip } from '../util/Format.js';

const
    // An average month
    monthDays = 30.44,
    // "in 15 weeks" up to four months ahead, months from there; a date behind the status date has passed
    ahead   = (date, statusDate) => {
        const days = Math.round((date - statusDate) / dayMs);

        return days < 0 ? `${plural(Math.round(-days / monthDays), 'month')} ago` :
            days < 120 ? `in ${plural(Math.round(days / 7), 'week')}` : `in ${plural(Math.round(days / monthDays), 'month')}`;
    },
    plural  = (value, unit) => `${value} ${unit}${value === 1 ? '' : 's'}`,
    // Slack in the unit it is read in: months from two of them, weeks from two, else days
    slack   = days => (days >= 60 ? plural(Math.round(days / monthDays), 'month') :
        days >= 14 ? plural(Math.round(days / 7), 'week') : plural(Math.round(days), 'day')),
    // "1 May – 31 Oct 2031", the first year too where it is another
    span    = (from, to) => `${from.getFullYear() === to.getFullYear() ? dayMonth(from) : dayDate(from)} – ${dayDate(to)}`,
    row     = (label, value) => StringHelper.xss`<dt>${label}</dt><dd>${value}</dd>`;

/**
 * What the plan's tooltips say: not only when a task is, but why it matters. Everything is read from the scheduling
 * engine when the tooltip opens, so it is as true in a what-if scenario as in the plan of record.
 *
 * - A gate or task with slack: how much, as a line from its date to the date it would start to move the programme
 * - One on the critical path: what it holds up, the critical tasks after it up to the next gate
 * - A task on a seasonal calendar: the months it can work in
 * - What a scenario moved: by how much, and on the gate that was moved, what that costs
 * - While a gate is dragged: how far from the plan of record it is
 *
 * The tooltips themselves are the Gantt's TaskTooltip and TaskDrag features; this class is their content.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Gantt/feature/TaskTooltip#config-template
 * https://bryntum.com/docs/api/Gantt/feature/TaskDrag#config-tooltipTemplate
 * https://bryntum.com/docs/api/Gantt/model/TaskModel#field-totalSlack
 * https://bryntum.com/docs/api/Gantt/model/TaskModel#field-critical
 */
export default class TaskTip {
    /**
     * @param {ProgrammeGantt} gantt
     */
    constructor(gantt) {
        this.gantt = gantt;
    }

    /**
     * The tooltip of a task
     * @param {ProgrammeTask} task
     * @returns {String} HTML
     */
    html(task) {
        const
            me    = this,
            moved = me.gantt.scenario && Boolean(task.slipDays);

        return me.wrap(task, moved ? 'Scenario, not the plan of record' : me.kind(task),
            (moved ? me.movedParts(task) : me.planParts(task)).join(''));
    }

    /**
     * The tooltip of a gate while it is dragged: how far from the plan of record it is
     * @param {Object} data The data of TaskDrag's `tooltipTemplate`
     * @param {ProgrammeTask} data.taskRecord
     * @param {Date} data.startDate Where it would be dropped
     * @returns {String} HTML
     */
    dragHtml({ taskRecord : task, startDate }) {
        const
            from = task.measured.startDate,
            days = Math.round((startDate - from) / dayMs);

        return this.wrap(task, 'Scenario, not the plan of record', (days ?
            this.slipHeadline(days, from, startDate) :
            StringHelper.xss`<div class="po-tip-when"><strong>${dayDate(startDate)}</strong><span>as planned</span></div>`) +
            '<p>Drop it to see what the plan makes of the new date.</p>', days > 0 ? 'late' : task.status);
    }

    // The frame every tooltip has: the status and what the row is, its name, the content, then its owner
    wrap(task, kind, content, status = task.status) {
        const
            { gantt }  = this,
            [owner]    = task.resources,
            canDrag    = !gantt.scenario && gantt.features.scenario.canMove(task),
            hint       = canDrag ? '<span class="po-tip-hint">Drag to test a slip</span>' : '';

        return `<div class="po-tip po-tip-${status}">` +
            `<div class="po-tip-status">${statusIcon(status)}<b>${statusLabel(status)}</b>` + StringHelper.xss`<span>${kind}</span></div>` +
            StringHelper.xss`<div class="po-tip-name">${task.name}</div>` + content +
            (owner ? `<div class="po-tip-owner">${this.avatar(owner)}${StringHelper.xss`<b>${owner.name}</b>`}${hint}</div>` : '') +
            '</div>';
    }

    // What the row is, after its status
    kind(task) {
        return task.external ? 'Gate outside our control' :
            task.derived ? 'From the coverage model' :
                task.milestone ? 'Milestone of the plan' :
                    task.wave ? `Rollout wave, ${count(task.sites ?? 0)} sites` : 'Workstream';
    }

    // In the plan: when, then why it matters
    planParts(task) {
        const
            me             = this,
            { statusDate } = me.gantt.project,
            done           = task.percentDone >= 100,
            when           = task.milestone ?
                StringHelper.xss`<strong>${dayDate(task.startDate)}</strong><span>${ahead(task.startDate, statusDate)}</span>` :
                StringHelper.xss`<strong>${span(task.startDate, task.endDate)}</strong>`,
            parts          = [`<div class="po-tip-when">${when}</div>`];

        if (!task.milestone) {
            parts.push(`<div class="po-tip-done">${Math.round(task.percentDone)}% done</div>`);
        }

        if (task.derived) {
            parts.push('<p>The day the sites on air cover half the population. It moves with the rollout waves.</p>');
        }
        else if (task.frost) {
            parts.push(...me.seasonParts(task));
        }
        else if (!done && task.critical) {
            parts.push(...me.criticalParts(task));
        }
        else if (!done && task.totalSlack > 0) {
            parts.push(...me.slackParts(task));
        }

        return parts;
    }

    // Slack: a line from the task's end to the day it would start to move what comes after it
    slackParts(task) {
        const
            limit  = new Date(task.endDate.getTime() + task.totalSlack * dayMs),
            [next] = task.successors.map(dependency => dependency.toEvent);

        return [
            '<div class="po-tip-slack"><i></i>' +
                StringHelper.xss`<span>${monthYear(task.endDate)}</span><b>${slack(task.totalSlack)} of slack</b><span>${monthYear(limit)}</span></div>`,
            next ?
                StringHelper.xss`<p>Leads to ${next.name}, which only moves if this slips past ${DateHelper.format(limit, 'MMMM YYYY')}.</p>` :
                StringHelper.xss`<p>Nothing waits for it: the programme only ends later if it slips past ${DateHelper.format(limit, 'MMMM YYYY')}.</p>`
        ];
    }

    // The critical path: the critical tasks after this one up to the next gate, and what a day's delay does
    criticalParts(task) {
        const
            chain = [],
            after = this.after(task);
        let next  = task;

        while ((next = next.successors.map(dependency => dependency.toEvent).find(to => to.critical))) {
            chain.push(next);

            if (next.milestone) {
                break;
            }
        }

        const
            end   = chain.at(-1),
            frost = after.find(to => to.frost);

        return [
            chain.length ? `<ol class="po-tip-chain">${chain.map(to => StringHelper.xss`<li><span>${to.short ?? to.name}</span></li>`).join('')}</ol>` : '',
            '<p>On the critical path with no slack. ' + (end ?
                StringHelper.xss`Each day late moves ${end.name} a day` + (frost ? StringHelper.xss`, and ${frost.name} can lose a season.` : '.') :
                'The programme ends with it: each day late is a day on the end date.') + '</p>'
        ];
    }

    // A seasonal calendar: the months of the year the task can work in
    seasonParts(task) {
        const
            year    = task.startDate.getFullYear(),
            months  = Array.from({ length : 12 }, (_, month) => ({
                letter  : DateHelper.format(new Date(year, month, 1), 'MMM')[0],
                working : task.calendar.isWorkingTime(new Date(year, month, 14), new Date(year, month, 15))
            })),
            name    = month => DateHelper.format(new Date(year, month, 1), 'MMMM'),
            first   = months.findIndex(month => month.working),
            last    = months.findLastIndex(month => month.working);

        return [
            `<div class="po-tip-months">${months.map(({ letter, working }) =>
                `<i class="${working ? 'po-tip-works' : ''}">${letter}</i>`).join('')}</div>`,
            `<p>Works ${name(first)} to ${name(last)} only: ground frost stops civil works. Miss the window and it waits ` +
                `for ${name(first)} ${year + 1}.</p>`
        ];
    }

    // Moved by a scenario: how far, and on a gate that was moved itself what that costs the programme
    movedParts(task) {
        const
            me              = this,
            { gantt }       = me,
            { measured }    = task,
            gates           = gantt.features.scenario.moves,
            parts           = [me.slipHeadline(task.slipDays, measured.startDate, task.startDate)];

        if (gates.includes(task)) {
            const
                leaves = gantt.taskStore.allRecords.filter(leaf => leaf.isLeaf),
                { launchSlip, fiftySlip, extra } = costOf(gantt.outcomes.plan, gantt.outcomes.measured),
                // The waves that stop for the frost and now start a year later
                lost   = leaves.filter(wave => wave.frost &&
                    wave.startDate.getFullYear() > wave.measured.startDate.getFullYear());

            parts.push('<dl class="po-tip-effects">' +
                row(gantt.taskStore.getById('g5').name, slip(launchSlip)) +
                row(gantt.taskStore.getById('g6').name, fiftySlip == null ? 'after 2032' : slip(fiftySlip)) +
                lost.map(wave => row(wave.name, '+1 season')).join('') +
                row('Programme capex', `+${money(extra)}`) + '</dl>',
            `<p>${leaves.filter(leaf => leaf.slipDays).length} of ${leaves.length} tasks move with it.</p>`);
        }
        else {
            parts.push(StringHelper.xss`<p>Follows ${gates.map(gate => gate.name).join(' and ')}.</p>`);
        }

        return parts;
    }

    // "+183 days", then the date in the plan of record and the date now
    slipHeadline(days, from, to) {
        return '<div class="po-tip-when po-tip-slip">' +
            StringHelper.xss`<strong>${days < 0 ? '−' : '+'}${plural(Math.abs(days), 'day')}</strong>` +
            StringHelper.xss`<span>${span(from, to).replace('–', '→')}</span></div>`;
    }

    // Every task that follows from a task, directly or not
    after(task, found = new Set()) {
        task.successors.forEach(({ toEvent }) => {
            if (!found.has(toEvent)) {
                found.add(toEvent);
                this.after(toEvent, found);
            }
        });

        return [...found];
    }

    // The owner as in the Owner column: Bryntum's avatar, the initials in the person's colour
    avatar(resource) {
        this.avatars ??= new AvatarRendering({ element : this.gantt.element });

        return DomHelper.createElement(this.avatars.getResourceAvatar({
            initials : resource.id,
            color    : resource.eventColor,
            alt      : resource.name
        })).outerHTML;
    }

    destroy() {
        this.avatars?.destroy();
    }
}
