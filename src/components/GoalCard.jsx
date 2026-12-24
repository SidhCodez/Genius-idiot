import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Moon, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDay } from '../lib/dates';
import { durationInDays } from '../lib/multiday';
import { gsap, useGSAP } from '../lib/motion';
import GoalTimer from './GoalTimer';
import MinutesInput from './MinutesInput';
import StreakBadge from './StreakBadge';
import TaskNote from './TaskNote';

// One goal's card on Today. A rest day pauses the queue, so `projection[0]`
// only counts as today's task when its projected date is actually today.
export default function GoalCard({ goal, projection, streak, progress, restToday, doneToday, sessionDoneToday }) {
  const { today, completeTask, undoTask, updateTask, markRestDay, unmarkRestDay } = useApp();
  const [timerStarted, setTimerStarted] = useState(false);
  const doneRef = useRef(null);
  const task = projection[0];
  const todayTask = task?.projected === today ? task : null;

  useGSAP(() => {
    if (!doneToday || !doneRef.current) return undefined;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(doneRef.current, {
        opacity: 0,
        y: 8,
        duration: 0.3,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    });
    return () => mm.revert();
  }, { dependencies: [doneToday?.id], revertOnUpdate: true });

  return (
    <section
      aria-label={goal.name}
      className={`goal-card surface-card surface-card--interactive flex flex-col rounded-2xl p-5 sm:p-6 ${
        todayTask ? 'border-sand' : 'border-sage/30 bg-sage/5'
      }`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-sand bg-ivory font-mono text-[10px] font-semibold uppercase text-champagne"
          >
            {goal.name.slice(0, 2)}
          </span>
          <div className="min-w-0">
            <Link
              to={`/goal/${goal.id}`}
              className="block break-words font-sans text-sm font-semibold leading-snug text-slate hover:text-champagne"
            >
              {goal.name}
            </Link>
            <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-mist tabular-nums">
              {goal.daily_minutes} min/day
            </p>
          </div>
        </div>
        <div className="shrink-0">
          <StreakBadge days={streak.current} />
        </div>
      </header>

      <div className="mt-4 flex-1">
        {restToday ? (
          <>
            <p className="font-display text-2xl leading-tight text-ink">Rest day today</p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate">
              {task
                ? `Next up ${formatDay(task.projected)}: ${task.title}`
                : 'Nothing queued after today.'}
            </p>
          </>
        ) : task && task.projected > today ? (
          <>
            {sessionDoneToday && (
              <p className="mb-2 text-sm font-medium text-sage">Today's session complete.</p>
            )}
            <p className="font-display text-2xl leading-tight text-ink">
              Starts {formatDay(task.projected)}
            </p>
            <p className="mt-1.5 break-words text-sm text-slate">{task.title}</p>
            {task.total_est_minutes != null && (
              <p className="mt-1 text-xs text-mist tabular-nums">
                {task.total_est_minutes} min ·{' '}
                {durationInDays(task, goal.daily_minutes)} day
                {durationInDays(task, goal.daily_minutes) === 1 ? '' : 's'} planned
              </p>
            )}
          </>
        ) : todayTask ? (
          <>
            <p className="break-words font-display text-2xl leading-tight text-ink">
              {todayTask.title}
            </p>
            {todayTask.total_est_minutes != null && (
              <p className="mt-1 text-xs text-mist tabular-nums">
                {todayTask.minutes_completed ?? 0} / {todayTask.total_est_minutes} min ·{' '}
                {durationInDays(todayTask, goal.daily_minutes)} day
                {durationInDays(todayTask, goal.daily_minutes) === 1 ? '' : 's'} left
              </p>
            )}
            {todayTask.link && (
              <div className="mt-1">
                <a
                  href={todayTask.link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-slate hover:text-champagne"
                >
                  Open resource <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            )}
            {todayTask.shift > 0 && (
              <p className="mt-2 text-xs text-terracotta tabular-nums">
                {todayTask.shift} day{todayTask.shift === 1 ? '' : 's'} later · was planned{' '}
                {formatDay(todayTask.planned_date)}
              </p>
            )}
            <TaskNote
              value={todayTask.notes}
              compact
              onSave={(notes) => updateTask(todayTask.id, { notes })}
            />
            <div className="mt-4" data-tour="timer">
              <GoalTimer
                goal={goal}
                task={todayTask}
                onSessionStateChange={setTimerStarted}
                onFinish={(minutes) => completeTask(todayTask.id, minutes)}
              />
            </div>
          </>
        ) : (
          <p className="font-display text-2xl leading-tight text-ink">
            Everything done for today. <span className="font-sans text-sm text-slate">Rest well.</span>
          </p>
        )}

        {(todayTask || restToday) && (
          <button
            type="button"
            onClick={() =>
              restToday ? unmarkRestDay(goal.id, today) : markRestDay(goal.id, today)
            }
            aria-pressed={restToday}
            disabled={!restToday && timerStarted}
            className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-xl border border-transparent px-3 py-2 text-xs text-slate hover:border-sand hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Moon className="w-3.5 h-3.5" aria-hidden="true" />
            {restToday ? 'Reset rest day' : 'Mark rest day'}
          </button>
        )}
      </div>

      {doneToday && (
        <div
          ref={doneRef}
          className="mt-4 rounded-xl border border-sage/25 bg-sage/5 px-4 py-3"
          role="status"
        >
          <p className="text-sm font-medium text-ink">Day {streak.current} complete.</p>
          <p className="mt-1 text-xs leading-relaxed text-slate">Your queue is on track. See you tomorrow.</p>
          <p className="text-xs text-slate break-words">
            Completed · {doneToday.title}
            {doneToday.minutes_spent != null && (
              <span className="text-mist tabular-nums"> · {doneToday.minutes_spent} min</span>
            )}
          </p>
          {doneToday.minutes_spent == null && (
            <MinutesInput
              value=""
              onSave={(minutes) => updateTask(doneToday.id, { minutes_spent: minutes })}
            />
          )}
          <button
            type="button"
            onClick={() => undoTask(doneToday.id)}
            className="mt-1 inline-flex items-center gap-1 text-xs text-slate hover:text-ink underline underline-offset-4"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Undo
          </button>
        </div>
      )}

      {!doneToday && sessionDoneToday && (
        <div className="mt-4 rounded-xl border border-sage/25 bg-sage/5 px-4 py-3" role="status">
          <p className="text-sm font-medium text-ink">Today's session complete.</p>
          <p className="mt-1 text-xs leading-relaxed text-slate">
            Session {sessionDoneToday.sessions_completed ?? 1} complete · Next session{' '}
            {(sessionDoneToday.sessions_completed ?? 1) + 1} of {
              (sessionDoneToday.sessions_completed ?? 1) + (task?.duration_in_days ?? 0)
            }. {sessionDoneToday.title} · {sessionDoneToday.minutes_completed} / {sessionDoneToday.total_est_minutes} min logged.
            {task?.projected > today ? ` Starts ${formatDay(task.projected)}.` : ''}
          </p>
        </div>
      )}

      <footer className="mt-4 border-t border-sand pt-3">
        {progress.total > 0 && progress.done === progress.total ? (
          <p className="text-xs text-sage tabular-nums">Roadmap complete · {progress.total} tasks</p>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs text-mist tabular-nums">
              <span>
                {progress.done} / {progress.total} tasks
              </span>
              <span>est. finish {formatDay(progress.eta)}</span>
            </div>
            <div
              className="mt-2 h-1 overflow-hidden rounded-full bg-sand/70"
              role="progressbar"
              aria-valuenow={progress.pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${goal.name} roadmap progress`}
            >
              <div className="h-full rounded-full bg-champagne" style={{ width: `${progress.pct}%` }} />
            </div>
          </>
        )}
      </footer>
    </section>
  );
}
