// Queue progress and today's minutes. All derived, nothing stored.
import { addDay, dayOf } from './dates';
import { durationInDays } from './multiday';

const restSet = (restDays) =>
  new Set(restDays.map((restDay) => (typeof restDay === 'string' ? restDay : restDay.date)));

export function computeProgress(tasks, today, restDays = [], dailyMinutes = null) {
  const total = tasks.length;
  const done = tasks.filter((task) => task.completed_at).length;

  // Finish date = today plus the slots every pending task still needs, with
  // rest days skipped and multi-day tasks holding more than one slot.
  const rest = restSet(restDays);
  let eta = today;
  tasks
    .filter((task) => !task.completed_at)
    .forEach((task) => {
      const scheduledStart = task.pulled_date === today ? today : task.planned_date;
      if (scheduledStart > eta) eta = scheduledStart;
      if (task.total_est_minutes != null && dayOf(task.last_session_at) === today && eta <= today) {
        eta = addDay(today, 1);
      }
      while (rest.has(eta)) eta = addDay(eta, 1);
      const duration = durationInDays(task, dailyMinutes);
      for (let slot = 0; slot < duration; slot += 1) {
        eta = addDay(eta, 1);
        while (rest.has(eta)) eta = addDay(eta, 1);
      }
    });

  return {
    done,
    total,
    pct: total ? Math.round((done / total) * 100) : 0,
    eta,
  };
}

// A goal is due today unless it is a rest day. Rest pauses it: no minutes due,
// not counted as done — but still not counted as a miss (the streak handles that).
export function computeTodayTotals(goals, tasks, restDays, today) {
  let minutesDone = 0;
  let minutesTotal = 0;
  let goalsDone = 0;
  let goalsTotal = 0;

  goals.forEach((goal) => {
    const restToday = restDays.some(
      (restDay) => restDay.goal_id === goal.id && restDay.date === today,
    );
    if (restToday) return;

    goalsTotal += 1;
    minutesTotal += goal.daily_minutes;
    const completedToday = tasks.some((task) => task.goal_id === goal.id && (
      dayOf(task.completed_at) === today || dayOf(task.last_session_at) === today
    ));
    if (completedToday) {
      minutesDone += goal.daily_minutes;
      goalsDone += 1;
    }
  });

  return { minutesDone, minutesTotal, goalsDone, goalsTotal };
}
