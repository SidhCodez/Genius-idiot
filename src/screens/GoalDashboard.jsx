import { useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowLeft, ArrowUpRight, CalendarDays, ExternalLink, EyeOff, Flame, Moon, RotateCcw, Share2, Target } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fromDay, formatDay, dayOf } from '../lib/dates';
import { durationInDays } from '../lib/multiday';
import { usePageReveal } from '../lib/motion';
import { Badge, Button, Card, EmptyState } from '../components/ui';
import ShiftNotice from '../components/ShiftNotice';
import SmartCalendar from '../components/SmartCalendar';
import ShiftGraph from '../components/ShiftGraph';
import HeatMap from '../components/HeatMap';
import RoadmapList from '../components/RoadmapList';
import HealthWarning from '../components/HealthWarning';
import GoalTimer from '../components/GoalTimer';

function MiniStat({ icon: Icon, label, value, hint }) {
  return (
    <div data-reveal className="surface-card min-w-0 rounded-2xl p-4">
      <div className="flex items-center gap-2 text-mist">
        <Icon className="h-3.5 w-3.5 shrink-0 text-champagne" aria-hidden="true" />
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em]">{label}</span>
      </div>
      <p className="mt-2 break-words font-display text-2xl leading-none tabular-nums text-ink">
        {value}
      </p>
      {hint && <p className="mt-1 text-[11px] text-mist">{hint}</p>}
    </div>
  );
}

export default function GoalDashboard() {
  const { goalId } = useParams();
  const [searchParams] = useSearchParams();
  const {
    goals,
    today,
    tasksByGoal,
    restDaysByGoal,
    projectionByGoal,
    streaksByGoal,
    progressByGoal,
    heatmapByGoal,
    shiftHistoryByGoal,
    maxShiftByGoal,
    markRestDay,
    unmarkRestDay,
    completeTask,
    pullTaskIntoToday,
    undoPullTask,
    trimLast,
    toggleGoalVisibility,
    notify,
  } = useApp();

  const [accepted, setAccepted] = useState(false);
  const [sharingBusy, setSharingBusy] = useState(false);
  const [timerStarted, setTimerStarted] = useState(false);
  const rootRef = useRef(null);
  const goal = goals.find((row) => row.id === goalId);

  usePageReveal(rootRef, [goal?.id]);

  if (!goal) {
    return (
      <EmptyState
        headline="Goal not found"
        helper="It may have been deleted."
        action={
          <Link to="/">
            <Button variant="secondary">Back to today</Button>
          </Link>
        }
      />
    );
  }

  const tasks = tasksByGoal[goal.id] ?? [];
  const projection = projectionByGoal[goal.id] ?? [];
  const streak = streaksByGoal[goal.id] ?? { current: 0, longest: 0 };
  const progress = progressByGoal[goal.id] ?? { done: 0, total: 0, pct: 0, eta: today };
  const restToday = (restDaysByGoal[goal.id] ?? []).some((restDay) => restDay.date === today);
  const shift = maxShiftByGoal[goal.id] ?? 0;
  // Same rule as the dashboard card: only a task projected for today can be timed.
  const todayTask = projection[0]?.projected === today ? projection[0] : null;
  const sessionDoneToday = dayOf(projection[0]?.last_session_at) === today;
  const completedTaskToday = tasks.find((task) => dayOf(task.completed_at) === today);
  const sessionsCompleted = projection[0]?.sessions_completed ?? 0;
  const sessionsTotal = sessionsCompleted + (projection[0]?.duration_in_days ?? 0);
  const pullCandidate = projection[sessionDoneToday ? 1 : 0];
  const pullOrder = sessionDoneToday ? projection[0]?.order : pullCandidate?.order;
  const showPullNext = !todayTask && !restToday && Boolean(completedTaskToday || sessionDoneToday) && Boolean(pullCandidate);
  const canUndoPull = (task) => task?.pulled_from_order != null && !task.completed_at &&
    (task.sessions_completed ?? 0) === 0 && (task.minutes_completed ?? 0) === 0;

  const copyPublicLink = async (publicId) => {
    const url = `${window.location.origin}/p/${publicId}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const field = document.createElement('textarea');
        field.value = url;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand('copy');
        field.remove();
        if (!copied) throw new Error('Clipboard access is unavailable.');
      }
      notify('Public link copied to clipboard!', 'success');
    } catch {
      notify('Sharing is on, but this browser could not copy the link.', 'error');
    }
  };

  const shareGoal = async () => {
    if (sharingBusy) return;
    if (goal.is_public && goal.public_id) {
      await copyPublicLink(goal.public_id);
      return;
    }
    setSharingBusy(true);
    const result = await toggleGoalVisibility(goal.id, true);
    setSharingBusy(false);
    if (result?.ok && result.data?.public_id) await copyPublicLink(result.data.public_id);
  };

  const stopSharing = async () => {
    setSharingBusy(true);
    const result = await toggleGoalVisibility(goal.id, false);
    setSharingBusy(false);
    if (result?.ok) notify('Public sharing turned off.', 'success');
  };

  return (
    <div ref={rootRef} className="grid min-w-0 gap-6">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-sm text-slate transition hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Today
        </Link>

        <div data-reveal className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-champagne">
              Goal · {goal.daily_minutes} min/day
            </p>
            <h1 className="mt-2 break-words font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
              {goal.name}
            </h1>
            <p className="mt-2 text-sm text-slate tabular-nums">
              {progress.done} / {progress.total} tasks · est. finish{' '}
              {format(fromDay(progress.eta), 'MMM d, yyyy')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {shift > 0 && <Badge tone="terracotta">+{shift} days behind</Badge>}
            <Button variant="secondary" disabled={sharingBusy} onClick={shareGoal}>
              <Share2 className="h-4 w-4" aria-hidden="true" />
              {sharingBusy ? 'Updating…' : goal.is_public ? 'Copy public link' : 'Share roadmap'}
            </Button>
            {goal.is_public && (
              <Button variant="ghost" disabled={sharingBusy} onClick={stopSharing}>
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                Stop sharing
              </Button>
            )}
            <Button
              variant="secondary"
              disabled={!restToday && (!todayTask || timerStarted)}
              onClick={() =>
                restToday ? unmarkRestDay(goal.id, today) : markRestDay(goal.id, today)
              }
              aria-pressed={restToday}
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
              {restToday ? 'Reset rest day' : 'Mark rest day'}
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <MiniStat
          icon={Flame}
          label="Streak"
          value={`${streak.current} day${streak.current === 1 ? '' : 's'}`}
          hint={`Best ${streak.longest} days`}
        />
        <MiniStat
          icon={Target}
          label="Progress"
          value={`${progress.pct}%`}
          hint={`${progress.done} of ${progress.total} tasks`}
        />
        <MiniStat
          icon={Target}
          label="Shift"
          value={shift > 0 ? `+${shift} days` : 'On track'}
          hint="Against the plan"
        />
        <MiniStat
          icon={CalendarDays}
          label="Finish"
          value={format(fromDay(progress.eta), 'MMM d')}
          hint="Estimated date"
        />
      </div>

      {restToday && (
        <div data-reveal className="flex items-center gap-2 rounded-xl border border-champagne/30 bg-champagne/10 px-4 py-3">
          <Moon className="h-4 w-4 text-champagne" aria-hidden="true" />
          <p className="text-sm text-ink">
            Rest day today. Nothing is due — the queue resumes tomorrow.
          </p>
        </div>
      )}

      {todayTask && !restToday && (
        <Card data-reveal className="task-spotlight">
          <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-champagne">
            Today's task
          </h2>
          <p className="mt-2 break-words font-display text-3xl leading-tight text-ink">{todayTask.title}</p>
          {todayTask.total_est_minutes != null && (
            <p className="mt-1 text-xs text-mist tabular-nums">
              {todayTask.minutes_completed ?? 0} / {todayTask.total_est_minutes} min ·{' '}
              {durationInDays(todayTask, goal.daily_minutes)} day
              {durationInDays(todayTask, goal.daily_minutes) === 1 ? '' : 's'} left at{' '}
              {goal.daily_minutes} min/day
            </p>
          )}
          {todayTask.link && (
            <a
              href={todayTask.link}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex max-w-full items-center gap-1 text-sm text-slate hover:text-champagne"
            >
              <span className="min-w-0 break-words">Open resource</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          )}
          <div className="mt-4">
            <GoalTimer
              goal={goal}
              task={todayTask}
              onSessionStateChange={setTimerStarted}
              autoStart={searchParams.get('focus') === 'start'}
              onFinish={(minutes) => completeTask(todayTask.id, minutes)}
            />
          </div>
          {canUndoPull(todayTask) && (
            <Button
              className="mt-3"
              variant="secondary"
              disabled={timerStarted}
              onClick={async () => {
                const result = await undoPullTask(todayTask.id);
                if (result?.ok) notify('Pull undone. The task is back in its original queue position.', 'success');
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Undo pull
            </Button>
          )}
        </Card>
      )}

      {!todayTask && !restToday && projection[0]?.projected > today && (
        <Card data-reveal>
          <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-champagne">
            {sessionDoneToday ? "Today's session complete" : 'Upcoming task'}
          </h2>
          <p className="mt-2 break-words font-display text-3xl leading-tight text-ink">{projection[0].title}</p>
          {sessionDoneToday && (
            <p className="mt-1 text-sm text-sage">
              Session {sessionsCompleted} complete · Next session {sessionsCompleted + 1} of {sessionsTotal}
            </p>
          )}
          <p className="mt-1 text-sm text-slate">
            Starts {formatDay(projection[0].projected)}
            {projection[0].total_est_minutes != null && (
              <span className="tabular-nums">
                {' '}· {durationInDays(projection[0], goal.daily_minutes)} day
                {durationInDays(projection[0], goal.daily_minutes) === 1 ? '' : 's'} at{' '}
                {goal.daily_minutes} min/day
              </span>
            )}
          </p>
          {projection[0].link && (
            <a
              href={projection[0].link}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex max-w-full items-center gap-1 text-sm text-slate hover:text-champagne"
            >
              <span className="min-w-0 break-words">Open resource</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          )}
          {showPullNext && (
            <Button
              className="mt-4"
              variant="secondary"
              onClick={async () => {
                const result = await pullTaskIntoToday(pullCandidate.id, pullOrder);
                if (result?.ok) notify('Next task pulled into today. You can start it now.', 'success');
              }}
            >
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              Pull next task into today
            </Button>
          )}
        </Card>
      )}

      {shift > 14 && !accepted && (
        <HealthWarning
          goalId={goal.id}
          shift={shift}
          pendingTasks={projection}
          onTrim={(count) => trimLast(goal.id, count)}
          onAccept={() => {
            setAccepted(true);
            notify('Finish date accepted. The queue keeps moving one day at a time.', 'info');
          }}
        />
      )}

      <div className="grid min-w-0 gap-6 lg:grid-cols-3">
        <div className="grid min-w-0 content-start gap-6 lg:col-span-2">
          <Card data-reveal>
            <h2 className="font-display text-xl text-ink">Next 7 days</h2>
            <p className="mt-1 mb-4 text-sm text-slate">
              Each daily task or long-form session on its scheduled day.
            </p>
            <SmartCalendar projection={projection} today={today} />
          </Card>

          <Card data-reveal>
            <h2 className="font-display text-xl text-ink">Roadmap</h2>
            <p className="mt-1 mb-4 text-sm text-slate">
              One task per day. Tasks complete when their timer finishes; reordering changes what
              comes next, not the daily load.
            </p>
            {tasks.length ? (
              <RoadmapList
                goalId={goal.id}
                tasks={tasks}
                projection={projection}
                onUndoPull={undoPullTask}
                startedTaskId={timerStarted ? todayTask?.id : null}
              />
            ) : (
              <p className="text-sm text-slate">No tasks yet. Add the first one below.</p>
            )}
          </Card>
        </div>

        <div className="grid min-w-0 content-start gap-6">
          <Card data-reveal>
            <h2 className="font-display text-xl text-ink">Shift over time</h2>
            <p className="mt-1 mb-4 text-sm text-slate">How far the queue had slipped, day by day.</p>
            <ShiftGraph history={shiftHistoryByGoal[goal.id] ?? []} />
          </Card>

          <Card data-reveal>
            <h2 className="font-display text-xl text-ink">Completed days</h2>
            <p className="mt-1 mb-4 text-sm text-slate">
              One square per day, from completed tasks.
            </p>
            <HeatMap counts={heatmapByGoal[goal.id] ?? new Map()} today={today} />
          </Card>
        </div>
      </div>

      <ShiftNotice projection={projection} />
    </div>
  );
}
