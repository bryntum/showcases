/**
 * The jobs under way on each working day, counted by their readiness
 * @param {Number[]} days The working days, each the ms of its start
 * @param {Object[]} jobs `{ start, end, readiness }` with the dates in ms
 * @returns {Object[]} `{ time, ready, arriving, short }` for each day
 */
export function readinessByDay(days, jobs) {
    return days.map(time => {
        const day = { time, ready : 0, arriving : 0, short : 0 };

        jobs.forEach(({ start, end, readiness }) => {
            if (start <= time && time < end) {
                day[readiness]++;
            }
        });

        return day;
    });
}
