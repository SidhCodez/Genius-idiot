// P1 unit tests for derived progress and today's totals.
import { describe, expect, it } from 'vitest';
import { computeProgress, computeTodayTotals } from '../lib/progress';

const today = '2026-11-13';

describe('computeProgress', () => {
  it('counts done, total, pct and the finish date', () => {
    const tasks = [
      { completed_at: '2026-11-01T10:00:00' },
      { completed_at: null },
      { completed_at: null },
    ];
    expect(computeProgress(tasks, today)).toEqual({
      done: 1,
      total: 3,
      pct: 33,
      eta: '2026-11-15',
    });
    expect(computeProgress([], today)).toMatchObject({ done: 0, total: 0, pct: 0, eta: today });
  });

  it('skips rest days when estimating the finish date', () => {
    const tasks = [{ completed_at: null }, { completed_at: null }];
    expect(computeProgress(tasks, today, ['2026-11-14']).eta).toBe('2026-11-16');
  });

  it('gives a multi-day task its remaining slots in the finish date', () => {
    const tasks = [
      { completed_at: null, total_est_minutes: 900, minutes_completed: 0 },
      { completed_at: null },
    ];
    expect(computeProgress(tasks, today, [], 60).eta).toBe('2026-11-29');
  });

  it('waits for a long-form task start date before counting its slots', () => {
    const tasks = [
      {
        completed_at: null,
        total_est_minutes: 900,
        minutes_completed: 0,
        planned_date: '2026-12-05',
      },
    ];
    expect(computeProgress(tasks, today, [], 60).eta).toBe('2026-12-20');
  });

  it('waits for a future start date on regular tasks too', () => {
    const tasks = [
      { completed_at: null, planned_date: '2026-12-01' },
      { completed_at: null, planned_date: '2026-12-02' },
    ];
    expect(computeProgress(tasks, today).eta).toBe('2026-12-03');
  });

  it('moves the finish estimate forward after a long-form session today', () => {
    const tasks = [{
      completed_at: null,
      total_est_minutes: 900,
      minutes_completed: 60,
      planned_date: today,
      last_session_at: `${today}T10:00:00`,
    }];
    expect(computeProgress(tasks, today, [], 60).eta).toBe('2026-11-28');
  });
});

describe('computeTodayTotals', () => {
  it('counts completed goals; a rest day pauses a goal instead of marking it done', () => {
    const goals = [
      { id: 'a', daily_minutes: 60 },
      { id: 'b', daily_minutes: 40 },
      { id: 'c', daily_minutes: 30 },
    ];
    const tasks = [{ goal_id: 'a', completed_at: `${today}T09:00:00` }];
    const restDays = [{ goal_id: 'b', date: today }];
    expect(computeTodayTotals(goals, tasks, restDays, today)).toEqual({
      minutesDone: 60,
      minutesTotal: 90,
      goalsDone: 1,
      goalsTotal: 2,
    });
  });

  it('counts a completed long-form session as today\'s goal work', () => {
    const goals = [{ id: 'a', daily_minutes: 60 }];
    const tasks = [{
      goal_id: 'a',
      completed_at: null,
      last_session_at: `${today}T10:00:00`,
    }];
    expect(computeTodayTotals(goals, tasks, [], today)).toMatchObject({
      minutesDone: 60,
      goalsDone: 1,
    });
  });
});
