import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Bars, Disclaimer, ScreenHeader } from '../components/ui'
import { addDays, berlinToday, formatShort, weekdayLetter, weekStartFrom } from '../lib/dates'
import { fmt } from '../lib/nutrition'
import { activeMembers, summarizeWeek, type WeekReport } from '../lib/score'
import { useStore } from '../lib/store'
import { cx } from '../lib/format'

export function SummaryScreen() {
  const store = useStore()
  const week = store.weeks.find((item) => item.id === store.weekStart)
  const members = activeMembers(store.members)
  const [personId, setPersonId] = useState(members[0]?.id ?? 'malik')
  const [mode, setMode] = useState<'plan' | 'logged'>('plan')
  const [chosen, setChosen] = useState(false)
  const hasLogs = week
    ? store.logs.some((log) => log.deletedAt == null && week.days.some((day) => day.date === log.date))
    : false

  useEffect(() => {
    if (chosen || !week) return
    setMode(hasLogs ? 'logged' : 'plan')
    setChosen(true)
  }, [chosen, hasLogs, week])

  if (!week) return null
  const report = summarizeWeek({
    plan: week,
    members,
    recipes: store.recipes,
    logs: store.logs,
    sugar: store.preferences.chaiSugar,
    mode,
  })
  const person = members.find((member) => member.id === personId) ?? members[0]

  return (
    <div>
      <ScreenHeader eyebrow="How the week is going" title="Score">
        <p className="mt-2 text-sm text-white/80">
          {formatShort(week.days[0]?.date ?? week.id)} – {formatShort(week.days[6]?.date ?? week.id)}
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <button type="button" className="min-h-11 rounded-full bg-white/15 font-bold" onClick={() => store.setWeekStart(addDays(store.weekStart, -7))}>
            Previous
          </button>
          <button type="button" className="min-h-11 rounded-full bg-white/15 font-bold" onClick={() => store.setWeekStart(weekStartFrom(berlinToday()))}>
            Now
          </button>
          <button type="button" className="min-h-11 rounded-full bg-white/15 font-bold" onClick={() => store.setWeekStart(addDays(store.weekStart, 7))}>
            Next
          </button>
        </div>
      </ScreenHeader>

      <div className="mx-4 mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-pressed={mode === 'plan'}
          onClick={() => {
            setChosen(true)
            setMode('plan')
          }}
          className={cx('min-h-11 rounded-2xl font-extrabold', mode === 'plan' ? 'bg-leaf text-white' : 'bg-card')}
        >
          If we follow it
        </button>
        <button
          type="button"
          aria-pressed={mode === 'logged'}
          onClick={() => {
            setChosen(true)
            setMode('logged')
          }}
          className={cx('min-h-11 rounded-2xl font-extrabold', mode === 'logged' ? 'bg-leaf text-white' : 'bg-card')}
        >
          What we logged
        </button>
      </div>

      <ScoreHero report={report} />

      {mode === 'logged' && report.scoredDays === 0 ? (
        <p className="mx-4 mt-4 rounded-3xl bg-card p-4 text-sm leading-relaxed">
          Nothing is ticked yet. On Today, mark breakfast, lunch, and dinner, and the score will use that instead of the plan.
        </p>
      ) : null}

      <ul className="mt-4 space-y-2 px-4">
        {report.days.map((day) => (
          <li key={day.date} className="rounded-3xl bg-card px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-extrabold">{formatShort(day.date)}</p>
                <p className="text-sm text-muted">{day.reason}</p>
              </div>
              {day.label === 'empty' ? (
                <span className="text-sm font-bold text-muted">No log</span>
              ) : (
                <span className="text-right">
                  <Badge badge={day.label} />
                  <span className="mt-1 block text-sm font-bold tabular-nums">{day.average}</span>
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex gap-2 overflow-x-auto px-4 pb-1">
        {members.map((member) => (
          <button
            key={member.id}
            type="button"
            aria-pressed={member.id === person?.id}
            onClick={() => setPersonId(member.id)}
            className={cx(
              'min-h-11 shrink-0 rounded-full px-4 font-extrabold',
              member.id === person?.id ? 'bg-ink text-white' : 'bg-card',
            )}
          >
            {member.name}
          </button>
        ))}
      </div>
      {person ? <PersonCharts report={report} personId={person.id} /> : null}

      <p className="px-4 pt-4 text-sm">
        <Link to="/" className="font-extrabold text-leaf">
          Tick meals on Today
        </Link>
      </p>
      <div className="px-4 py-6">
        <Disclaimer />
      </div>
    </div>
  )
}

function ScoreHero({ report }: { report: WeekReport }) {
  return (
    <section className="mx-4 mt-4 rounded-[1.75rem] bg-card p-5 text-center">
      <p className="text-xs font-extrabold uppercase tracking-wide text-muted">
        {report.mode === 'plan' ? 'If the family follows this plan' : 'From the meals you ticked'}
      </p>
      <p className="mt-1 font-serif text-7xl leading-none tabular-nums text-leaf">{report.weekScore ?? '–'}</p>
      <p className="mt-2 font-extrabold">
        {report.healthyDays} of {report.mode === 'plan' ? 7 : Math.max(report.scoredDays, 1)} days healthy
      </p>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        A day is healthy when every person is close to their calories, Malik’s protein stays up, and sugars stay under the line. Fruit and milk count as sugar.
      </p>
    </section>
  )
}

function PersonCharts({ report, personId }: { report: WeekReport; personId: string }) {
  const rows = report.days.map((day) => day.members.find((member) => member.member.id === personId))
  const person = rows.find((row) => row)?.member
  if (!person) return null
  const protein = rows.map((row, index) => ({
    key: report.days[index]?.date ?? String(index),
    label: weekdayLetter(report.days[index]?.date ?? ''),
    value: row?.total.protein ?? 0,
  }))
  const sugar = rows.map((row, index) => ({
    key: report.days[index]?.date ?? String(index),
    label: weekdayLetter(report.days[index]?.date ?? ''),
    value: row?.total.sugar ?? 0,
    tone: 'saffron' as const,
  }))
  const proteinAvg = average(protein.map((point) => point.value))
  const sugarAvg = average(sugar.map((point) => point.value))
  return (
    <div className="mt-4 space-y-4 px-4">
      <section className="rounded-3xl bg-card p-4">
        <h2 className="font-serif text-2xl">Protein</h2>
        <p className="text-sm text-muted">
          {person.name} averages {fmt(proteinAvg)}g a day. Target {person.proteinTarget}g.
          {person.weightLoss ? ' This target is the weight-loss one.' : ''}
        </p>
        <div className="mt-3">
          <Bars points={protein} max={person.proteinTarget} label={`${person.name} protein grams by day`} />
        </div>
      </section>
      <section className="rounded-3xl bg-card p-4">
        <h2 className="font-serif text-2xl">Sugars</h2>
        <p className="text-sm text-muted">
          Average {fmt(sugarAvg)}g. Limit {person.sugarLimit}g, including fruit and the milk in chai.
        </p>
        <div className="mt-3">
          <Bars points={sugar} max={person.sugarLimit} label={`${person.name} sugar grams by day`} />
        </div>
      </section>
    </div>
  )
}

function average(values: number[]): number {
  if (values.length === 0) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}
