import { useEffect, useRef } from 'react';
import { format, getDay } from 'date-fns';
import { CheckCircle2, ChevronRight, Flame, ListChecks, Play, Plus, ArrowUpRight, Timer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { addDay, dayOf, fromDay, formatDay } from '../lib/dates';
import { missedYesterdayCount } from '../lib/missedDay';
import { gsap, useGSAP } from '../lib/motion';
import { Button, Card, EmptyState, Skeleton } from '../components/ui';
import GoalCard from '../components/GoalCard';
import ProgressRing from '../components/ProgressRing';
import TemplateGallery from '../components/TemplateGallery';
import { DashboardTour } from '../components/OnboardingTour';

const shortDay = (day) => format(fromDay(day), 'EEEEE');

function Stat({ icon: Icon, label, value, suffix, hint }) {
  return (
    <div data-reveal className="min-w-0 bg-parchment px-4 py-4 sm:px-5 sm:py-5">
      <div className="flex items-start justify-between gap-3">
        <p className="min-h-[2.2em] text-[10px] font-medium uppercase leading-tight tracking-[0.08em] text-mist sm:min-h-0 sm:text-[11px] sm:tracking-[0.1em]">
          {label}
        </p>
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-champagne/10 text-champagne">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl leading-none tabular-nums text-ink sm:text-[2rem]">
        <span data-stat-value={value}>{value}</span>
        {suffix && <span className="ml-1 font-sans text-xs text-mist">{suffix}</span>}
      </p>
      {hint && <p className="mt-2 text-xs leading-relaxed text-mist">{hint}</p>}
    </div>
  );
}

export default function Today() {
  const checkedMissedDayRef = useRef(null);
  const rootRef = useRef(null);
  const {
    loading,
    today,
    authUser,
    goals,
    totals,
    overallStreak,
    tasksByGoal,
    restDaysByGoal,
    projectionByGoal,
    streaksByGoal,
    progressByGoal,
    shiftHistoryByGoal,
    notify,
  } = useApp();

  useEffect(() => {
    if (loading) return;
    const visitKey = `gi:missed-day:${authUser?.id ?? 'signed-out'}`;
    if (checkedMissedDayRef.current === today) return;
    checkedMissedDayRef.current = today;

    try {
      if (localStorage.getItem(visitKey) === today) return;
      localStorage.setItem(visitKey, today);
    } catch {
      // Keep the reassurance usable when browser storage is disabled.
    }

    const missed = missedYesterdayCount(goals, tasksByGoal, restDaysByGoal, addDay(today, -1));
    if (missed > 0) {
      notify(
        'You missed yesterday. We slid your queue forward by 1 day. No overdue debt, just a new finish date.',
        'info',
      );
    }
  }, [loading, today, authUser?.id, goals, tasksByGoal, restDaysByGoal, notify]);

  useGSAP(() => {
    if (loading || !rootRef.current) return undefined;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const root = rootRef.current;
      const hero = gsap.utils.toArray('[data-hero-item]', root);
      const reveals = gsap.utils.toArray('[data-reveal]', root);
      const goalCards = gsap.utils.toArray('.goal-card', root);
      const bars = gsap.utils.toArray('[data-week-bar]', root);
      const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });

      if (hero.length) {
        tl.from(hero, { opacity: 0, y: 16, duration: 0.55, stagger: 0.07, clearProps: 'transform,opacity' }, 0);
      }
      if (reveals.length) {
        tl.from(reveals, { opacity: 0, y: 14, duration: 0.5, stagger: 0.05, clearProps: 'transform,opacity' }, 0.12);
      }
      if (goalCards.length) {
        tl.from(goalCards, { opacity: 0, y: 16, duration: 0.5, stagger: 0.07, clearProps: 'transform,opacity' }, 0.18);
      }
      if (bars.length) {
        tl.from(bars, { scaleY: 0, transformOrigin: 'bottom', duration: 0.5, stagger: 0.04, clearProps: 'transform' }, 0.3);
      }

      gsap.utils.toArray('[data-stat-value]', root).forEach((el) => {
        const target = Number(el.dataset.statValue);
        if (!Number.isFinite(target) || target === 0) return;
        const counter = { value: 0 };
        tl.to(counter, {
          value: target,
          duration: 0.8,
          snap: { value: 1 },
          onUpdate: () => {
            el.textContent = String(Math.round(counter.value));
          },
        }, 0.15);
      });

      const ring = root.querySelector('[data-progress-ring]');
      if (ring) {
        const total = Number(ring.getAttribute('stroke-dasharray'));
        const target = Number(ring.getAttribute('stroke-dashoffset'));
        if (Number.isFinite(total) && Number.isFinite(target)) {
          tl.fromTo(
            ring,
            { attr: { 'stroke-dashoffset': total } },
            { attr: { 'stroke-dashoffset': target }, duration: 1, ease: 'power3.out' },
            0.15,
          );
        }
      }
    });
    return () => mm.revert();
  }, { scope: rootRef, dependencies: [loading, goals.length], revertOnUpdate: true });

  const doneToday = (goalId) =>
    (tasksByGoal[goalId] ?? []).find((task) => dayOf(task.completed_at) === today) ?? null;

  const allTasks = Object.values(tasksByGoal).flat();
  const doneTotal = allTasks.filter((task) => task.completed_at).length;
  const pendingTotal = allTasks.length - doneTotal;
  const loggedMinutes = allTasks.reduce((sum, task) => sum + (task.minutes_spent ?? 0), 0);

  const week = Array.from({ length: 7 }, (_, index) => {
    const day = addDay(today, index - 6);
    return { day, count: allTasks.filter((task) => dayOf(task.completed_at) === day).length };
  });
  const weekMax = Math.max(1, ...week.map((entry) => entry.count));
  const weekDone = week.reduce((sum, entry) => sum + entry.count, 0);

  const nextUp = goals
    .map((goal) => ({
      goal,
      task: projectionByGoal[goal.id]?.[0] ?? null,
      restToday: (restDaysByGoal[goal.id] ?? []).some((restDay) => restDay.date === today),
    }))
    .filter((row) => row.task);

  const focus = nextUp.find((row) => !row.restToday && row.task.projected === today);

  const allDone = goals.length > 0 && totals.goalsTotal > 0 && totals.goalsDone === totals.goalsTotal;
  const hour = new Date().getHours();
  const greeting = hour >= 5 && hour < 12
    ? 'Good morning'
    : hour >= 12 && hour < 17
      ? 'Good afternoon'
      : hour >= 17 && hour < 21
        ? 'Good evening'
        : 'Late night session?';
  const weekStart = addDay(today, -getDay(fromDay(today)));
  const sundayReview = getDay(fromDay(today)) === 0;
  const completedThisWeek = allTasks.filter((task) => {
    const completedDay = dayOf(task.completed_at);
    return completedDay && completedDay >= weekStart && completedDay <= today;
  }).length;
  const shiftedThisWeek = goals.reduce((total, goal) => {
    const history = shiftHistoryByGoal[goal.id] ?? [];
    const points = history.filter(
      (point) => point.date >= addDay(weekStart, -1) && point.date <= today,
    );
    return total + points.slice(1).filter(
      (point, index) => point.date >= weekStart && point.shift > points[index].shift,
    ).length;
  }, 0);
  const nextMilestone = [...nextUp].sort((a, b) => a.task.projected.localeCompare(b.task.projected))[0];

  if (loading) {
    return (
      <div className="grid gap-4">
        <Skeleton className="h-20" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div ref={rootRef}>
      <DashboardTour enabled={goals.length > 0} />
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p
            data-hero-item
            className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-champagne"
          >
            {format(fromDay(today), 'EEEE, MMMM d')} <span aria-hidden="true">·</span> Today
          </p>
          <h1
            data-hero-item
            className="mt-2 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl"
          >
            {greeting}
          </h1>
          <p data-hero-item className="mt-2 max-w-xl text-sm leading-relaxed text-slate">
            {focus
              ? `Here’s your ${focus.goal.daily_minutes}-minute task: ${focus.task.title}.`
              : 'A little progress goes a long way.'}
          </p>
        </div>
        <div data-hero-item className="flex flex-wrap items-center gap-2">
          {focus && (
            <Link to={`/goal/${focus.goal.id}?focus=start`}>
              <Button>
                <Play className="h-4 w-4" aria-hidden="true" />
                Start focus session
              </Button>
            </Link>
          )}
          <Link to="/setup">
            <Button variant={focus ? 'secondary' : 'primary'}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New goal
            </Button>
          </Link>
        </div>
      </header>

      <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-sand bg-sand shadow-card lg:grid-cols-4">
        <Stat
          icon={Timer}
          label="Time invested"
          value={Math.round(loggedMinutes / 60)}
          suffix="hours"
          hint={`${loggedMinutes} minutes logged`}
        />
        <Stat
          icon={CheckCircle2}
          label="Tasks completed"
          value={doneTotal}
          suffix={`/ ${allTasks.length}`}
          hint={`Across ${goals.length} goal${goals.length === 1 ? '' : 's'}`}
        />
        <Stat
          icon={Flame}
          label="Current streak"
          value={overallStreak.current}
          suffix={`day${overallStreak.current === 1 ? '' : 's'}`}
          hint={`Best run ${overallStreak.longest} days`}
        />
        <Stat
          icon={ListChecks}
          label="Still queued"
          value={pendingTotal}
          suffix={`task${pendingTotal === 1 ? '' : 's'}`}
          hint="One task per working day"
        />
      </div>

      {goals.length === 0 ? (
        <div className="mt-8">
          <div
            data-reveal
            className="rounded-2xl border border-dashed border-sand bg-parchment shadow-card"
          >
            <EmptyState
              headline="No goals yet"
              helper="Create a goal and import its roadmap to see today's task."
              action={
                <Link to="/setup">
                  <Button>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Set up a goal
                  </Button>
                </Link>
              }
            />
          </div>
          <TemplateGallery className="mt-8" />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_336px]">
          <section data-tour="today-queue" className="min-w-0">
            <div data-reveal className="flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-3xl leading-none text-ink">Today's queue</h2>
                <p className="mt-2 text-sm text-slate">
                  One task per goal. Finish it and the next one moves up.
                </p>
              </div>
              <span className="hidden shrink-0 rounded-full border border-sand bg-parchment px-3 py-1 text-xs text-slate sm:block">
                {goals.length} goal{goals.length === 1 ? '' : 's'}
              </span>
            </div>

            {allDone && (
              <div
                data-reveal
                className="mt-4 flex items-center gap-2 rounded-xl border border-sage/30 bg-sage/5 px-4 py-3"
              >
                <CheckCircle2 className="h-4 w-4 text-sage" aria-hidden="true" />
                <p className="text-sm text-ink">
                  Everything for today is done. Rest is part of the plan.
                </p>
              </div>
            )}

            <div className="mt-4 grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,19rem),1fr))]">
              {goals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  projection={projectionByGoal[goal.id] ?? []}
                  streak={streaksByGoal[goal.id] ?? { current: 0, longest: 0 }}
                  progress={progressByGoal[goal.id] ?? { done: 0, total: 0, pct: 0, eta: today }}
                  restToday={(restDaysByGoal[goal.id] ?? []).some(
                    (restDay) => restDay.date === today,
                  )}
                  doneToday={doneToday(goal.id)}
                  sessionDoneToday={(tasksByGoal[goal.id] ?? []).find(
                    (task) => task.total_est_minutes != null && dayOf(task.last_session_at) === today,
                  ) ?? null}
                />
              ))}
            </div>
          </section>

          <aside className="grid min-w-0 grid-cols-1 content-start gap-4">
            <div
              data-reveal
              className="focus-card min-w-0 rounded-2xl border border-linen/10 p-5 shadow-card"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-linen/55">
                    Today's focus
                  </p>
                  <p className="mt-3 font-display text-4xl leading-none tabular-nums text-linen">
                    {totals.minutesDone}
                    <span className="ml-1 font-sans text-sm text-linen/50">
                      / {totals.minutesTotal} min
                    </span>
                  </p>
                  <p className="mt-2 text-xs text-linen/55">
                    {totals.goalsTotal === 0
                      ? 'Rest day — nothing due.'
                      : `${totals.goalsDone} of ${totals.goalsTotal} goals complete`}
                  </p>
                </div>
                <div className="shrink-0">
                  <ProgressRing
                    value={totals.minutesDone}
                    max={totals.minutesTotal || 1}
                    size={76}
                    tone="dark"
                    label="Today's minutes"
                  />
                </div>
              </div>
              {focus && (
                <Link
                  to={`/goal/${focus.goal.id}`}
                  className="mt-5 inline-flex max-w-full items-center gap-2 rounded-xl border border-linen/15 bg-linen/5 px-3 py-2 text-xs font-medium text-linen transition hover:bg-linen/10 max-lg:min-h-[44px]"
                >
                  <span className="min-w-0 break-words">Continue {focus.goal.name}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </Link>
              )}
            </div>

            <div data-tour="next-up" data-reveal>
              <Card>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-xl text-ink">Up next</h2>
                  <span className="text-xs text-mist">{nextUp.length}</span>
                </div>
                {nextUp.length === 0 ? (
                  <p className="mt-4 text-sm text-slate">Nothing queued. Add a task from a goal.</p>
                ) : (
                  <ul className="mt-4 space-y-2">
                    {nextUp.slice(0, 4).map(({ goal, task, restToday }) => (
                      <li key={goal.id}>
                        <Link
                          to={`/goal/${goal.id}`}
                          className="group flex items-center gap-3 rounded-xl border border-sand bg-ivory/60 px-3 py-2.5 transition hover:border-champagne/50 hover:bg-parchment"
                        >
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-sand bg-parchment font-mono text-[9px] font-semibold uppercase text-champagne">
                            {goal.name.slice(0, 2)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block break-words text-sm font-medium leading-snug text-ink">
                              {task.title}
                            </span>
                            <span className="block truncate text-[11px] text-mist">
                              {goal.name} · {restToday ? 'rest today' : formatDay(task.projected)}
                            </span>
                          </span>
                          <ChevronRight
                            className="h-4 w-4 shrink-0 text-mist transition group-hover:translate-x-0.5 group-hover:text-champagne"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>

            {sundayReview && (
              <Card data-reveal>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-champagne">
                  Sunday review
                </p>
                <h2 className="mt-2 font-display text-xl text-ink">A week of showing up</h2>
                <p className="mt-3 text-sm leading-relaxed text-slate">
                  You completed {completedThisWeek} task{completedThisWeek === 1 ? '' : 's'} this week.
                  {' '}Your queue shifted {shiftedThisWeek} time{shiftedThisWeek === 1 ? '' : 's'}.
                </p>
                <p className="mt-3 rounded-xl bg-ivory px-3 py-2.5 text-sm text-ink">
                  {nextMilestone
                    ? <>Next milestone: <span className="font-medium">{nextMilestone.task.title}</span> · {format(fromDay(nextMilestone.task.projected), 'EEEE')}.</>
                    : 'All roadmap tasks are complete. Enjoy the pause.'}
                </p>
              </Card>
            )}

            <Card data-reveal>
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl text-ink">Last 7 days</h2>
                  <p className="mt-1 text-xs text-mist">Tasks completed per day.</p>
                </div>
                <span className="font-display text-2xl tabular-nums text-ink">{weekDone}</span>
              </div>
              <div className="mt-5 flex h-24 items-end gap-2">
                {week.map(({ day, count }) => (
                  <div key={day} className="flex h-full flex-1 flex-col justify-end gap-2">
                    <div
                      data-week-bar
                      className={`w-full rounded-md ${
                        day === today ? 'bg-champagne' : count > 0 ? 'bg-sage' : 'bg-sand'
                      }`}
                      style={{ height: `${count === 0 ? 6 : 18 + (count / weekMax) * 76}%`, transformOrigin: 'bottom' }}
                      title={`${formatDay(day)}: ${count} task${count === 1 ? '' : 's'}`}
                    />
                    <span className="text-center text-[10px] font-medium uppercase text-mist">
                      {shortDay(day)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
