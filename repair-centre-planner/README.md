# Repair Centre Planner

The remanufacturing centre of a heavy equipment maker plans its repair jobs against the parts they need. Every job
on the plan says whether its parts are there when it starts: in stock, arriving in time, or short. Move a job and
the parts, the projected stock and the key figures follow.

## What it shows

- **Repair plan** (Bryntum Scheduler): twelve bays grouped by shop, two working weeks of jobs, the steps of a work
  order chained with dependencies. Drag a job, or use its menu to move it to the first date its parts are in. A
  dragged job goes from day to day, and both charts show the plan with the job on the day it is over.
- **Jobs per day**: under the plan, a bar for each day of its time axis with the jobs under way by readiness (AG
  Charts), so the days a shortage bites stand out.
- **Resolve shortages**: moves every job that starts before its parts arrive to the first date they are there. The
  steps after it follow, and the days a machine comes back late are counted.
- **Parts** (AG Grid): a row for each part of each job, grouped by job or by part, the jobs short of a part first,
  with its status and the part's projected stock as a sparkline. Picking a job in the plan narrows the grid to its
  parts. **Needed** and **On hand** are typed in their cells: the plan, the charts and the figures follow.
- **Projected stock** (AG Charts): a column for each day, as tall as the stock at the end of it and under zero where
  the jobs need more than there is, against the safety stock. A day's tooltip says what came in and what was taken. **Expedite order** brings the next order forward, at the cost of rush freight.

- **Undo** takes back the last change, **Reset** all of them: moved jobs, expedited orders and counts typed in the grid alike, on the
  Scheduler's own undo queue.

The two ways out of a shortage are the point: wait for the parts and return the machine late, or pay to bring them
in.

## How it works

The plan is the Scheduler's project. Whenever the engine has placed it, `lib/parts/PartsLedger.js` works the stock
of every part out from the jobs' start dates, first come first served. It is plain logic with no widget in it; the
bars' colours, the grid's rows, the chart and the figures are all drawn from what it returns.

Resolve shortages looks at parts only: it does not check that the bay is free on the new dates.

The data is hand-written and fictional: `data/centre.json`. The demand and the orders on the way are given, nothing
is forecast.

## Run it

```
npm install
npm run dev
```

Then open `/repair-centre-planner/`. AG Grid Enterprise and AG Charts Enterprise are licensed separately: with a key
in `VITE_AG_LICENSE_KEY` (`.env.local` at the repository root) they run without their watermark.
