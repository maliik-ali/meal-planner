import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ScreenHeader } from '../components/ui'
import { ROLE_DEFAULTS } from '../data/family'
import { berlinToday } from '../lib/dates'
import { medicineStreak } from '../lib/habits'
import { roleLabel } from '../lib/nutrition'
import { activeMembers } from '../lib/score'
import { useStore } from '../lib/store'
import type { Member, MemberRole } from '../lib/types'

export function FamilyScreen() {
  const store = useStore()
  const members = activeMembers(store.members)
  const today = berlinToday()
  const [confirmId, setConfirmId] = useState<string | null>(null)

  return (
    <div>
      <ScreenHeader eyebrow="Six people, one kitchen" title="Family">
        <p className="mt-2 text-sm text-white/80">Names, plates, water, and vitamins. Targets are a starting point.</p>
      </ScreenHeader>
      <div className="space-y-4 px-4 pt-4">
        {members.map((member) => (
          <MemberCard
            key={member.id}
            member={member}
            confirm={confirmId === member.id}
            onAskRemove={() => setConfirmId(member.id)}
            onCancelRemove={() => setConfirmId(null)}
          />
        ))}
        <div className="grid grid-cols-2 gap-2">
          {(['man', 'woman', 'child_7_8', 'child_2_3'] as const).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => store.addMember(role)}
              className="min-h-11 rounded-2xl bg-card font-bold"
            >
              Add {roleLabel(role).toLowerCase()}
            </button>
          ))}
        </div>

        <section className="rounded-[1.6rem] bg-card p-4">
          <h2 className="font-serif text-2xl">Water today</h2>
          <ul className="mt-2 space-y-3">
            {members.map((member) => {
              const glasses = store.water.find((log) => log.id === `${today}|${member.id}`)?.glasses ?? 0
              return (
                <li key={member.id} className="flex items-center justify-between gap-3">
                  <span>
                    <span className="block font-extrabold">{member.name}</span>
                    <span className="text-sm tabular-nums text-muted">
                      {glasses} / {member.waterGoal} glasses
                    </span>
                  </span>
                  <span className="flex gap-2">
                    <button
                      type="button"
                      aria-label={`Remove a glass for ${member.name}`}
                      onClick={() => store.setWater(member.id, today, glasses - 1)}
                      className="grid h-11 w-11 place-items-center rounded-full bg-cream font-extrabold"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      aria-label={`Add a glass for ${member.name}`}
                      onClick={() => store.setWater(member.id, today, glasses + 1)}
                      className="grid h-11 w-11 place-items-center rounded-full bg-leaf font-extrabold text-white"
                    >
                      +
                    </button>
                  </span>
                </li>
              )
            })}
          </ul>
        </section>

        <MedicineSection today={today} />
        <Link to="/settings" className="block py-2 text-center font-extrabold text-leaf">
          Backup, sync, and the 9am note
        </Link>
      </div>
    </div>
  )
}

function MemberCard({
  member,
  confirm,
  onAskRemove,
  onCancelRemove,
}: {
  member: Member
  confirm: boolean
  onAskRemove: () => void
  onCancelRemove: () => void
}) {
  const store = useStore()
  const [draft, setDraft] = useState(member)
  const [editing, setEditing] = useState(false)
  const shown = editing ? draft : member

  function commit(next: Member) {
    setDraft(next)
    store.updateMember(next)
  }

  return (
    <section className="rounded-[1.6rem] bg-card p-4">
      <p className="text-xs font-extrabold uppercase tracking-wide text-muted">{roleLabel(shown.role)}</p>
      <label className="mt-1 block">
        <span className="sr-only">Name</span>
        <input
          value={shown.name}
          onFocus={() => {
            setDraft(member)
            setEditing(true)
          }}
          onChange={(event) => setDraft({ ...shown, name: event.target.value })}
          onBlur={(event) => {
            setEditing(false)
            const name = event.currentTarget.value.trim()
            if (name) store.updateMember({ ...member, name })
          }}
          className="w-full bg-transparent font-serif text-3xl outline-none"
        />
      </label>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <NumberField label="Calories" value={shown.calorieTarget} onCommit={(value) => commit({ ...shown, calorieTarget: value })} />
        <NumberField label="Protein g" value={shown.proteinTarget} onCommit={(value) => commit({ ...shown, proteinTarget: value })} />
        <NumberField label="Sugar limit g" value={shown.sugarLimit} onCommit={(value) => commit({ ...shown, sugarLimit: value })} />
        <NumberField label="Water glasses" value={shown.waterGoal} onCommit={(value) => commit({ ...shown, waterGoal: value })} />
        <NumberField label="Rotis per meal" value={shown.rotisPerMeal} step="0.5" onCommit={(value) => commit({ ...shown, rotisPerMeal: value })} />
        <NumberField label="Chai, cups" value={shown.chaiCups} step="0.25" onCommit={(value) => commit({ ...shown, chaiCups: value })} />
      </div>
      <label className="mt-3 flex min-h-11 items-center gap-3 text-sm font-bold">
        <input
          type="checkbox"
          checked={shown.schoolLunchWeekdays}
          onChange={(event) => commit({ ...shown, schoolLunchWeekdays: event.target.checked })}
        />
        School or Kita lunch on weekdays
      </label>
      <label className="flex min-h-11 items-center gap-3 text-sm font-bold">
        <input
          type="checkbox"
          checked={shown.weightLoss}
          onChange={(event) => commit({ ...shown, weightLoss: event.target.checked })}
        />
        Weight-loss target (stricter calories and protein)
      </label>
      <label className="mt-2 block text-sm font-bold">
        Age group
        <select
          value={shown.role}
          onChange={(event) => commit({ ...shown, role: event.target.value as MemberRole })}
          className="mt-1 w-full rounded-2xl border border-line bg-cream px-3 py-3"
        >
          {(Object.keys(ROLE_DEFAULTS) as MemberRole[]).map((role) => (
            <option key={role} value={role}>
              {roleLabel(role)}
            </option>
          ))}
        </select>
      </label>
      <button type="button" onClick={() => store.resetMember(member.id)} className="mt-2 min-h-11 font-bold text-leaf">
        Reset plates and targets for this age
      </button>
      {confirm ? (
        <div className="mt-2 flex gap-2">
          <button type="button" className="min-h-11 flex-1 rounded-2xl bg-limit font-bold text-white" onClick={() => store.removeMember(member.id)}>
            Remove
          </button>
          <button type="button" className="min-h-11 flex-1 rounded-2xl bg-cream font-bold" onClick={onCancelRemove}>
            Keep
          </button>
        </div>
      ) : (
        <button type="button" onClick={onAskRemove} className="min-h-11 text-sm font-bold text-muted">
          Remove from family
        </button>
      )}
    </section>
  )
}

function NumberField({
  label,
  value,
  onCommit,
  step = '1',
}: {
  label: string
  value: number
  onCommit: (value: number) => void
  step?: string
}) {
  const [text, setText] = useState(String(value))
  const [focused, setFocused] = useState(false)
  return (
    <label className="block text-sm font-bold">
      {label}
      <input
        inputMode="decimal"
        step={step}
        value={focused ? text : String(value)}
        onFocus={() => {
          setText(String(value))
          setFocused(true)
        }}
        onChange={(event) => setText(event.target.value)}
        onBlur={() => {
          setFocused(false)
          const next = Number(text)
          if (Number.isFinite(next) && next >= 0) onCommit(next)
        }}
        className="mt-1 w-full rounded-2xl border border-line bg-cream px-3 py-3 tabular-nums"
      />
    </label>
  )
}

function MedicineSection({ today }: { today: string }) {
  const store = useStore()
  const members = activeMembers(store.members)
  const meds = store.medicines.filter((medicine) => medicine.deletedAt == null)
  const [memberId, setMemberId] = useState(members[0]?.id ?? '')
  const [name, setName] = useState('')
  const [dose, setDose] = useState('')
  const [time, setTime] = useState('08:00')

  return (
    <section className="rounded-[1.6rem] bg-card p-4">
      <h2 className="font-serif text-2xl">Medicine and vitamins</h2>
      <p className="mt-1 text-sm text-muted">Add vitamin D, iron, or a prescription. Tick it each day. The streak counts days in a row.</p>
      <ul className="mt-3 space-y-3">
        {meds.map((medicine) => {
          const member = members.find((item) => item.id === medicine.memberId)
          const log = store.medicineLogs.find((item) => item.id === `${today}|${medicine.id}`)
          const streak = medicineStreak(medicine.id, store.medicineLogs, today)
          return (
            <li key={medicine.id} className="rounded-2xl bg-cream px-3 py-2">
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  checked={Boolean(log?.taken)}
                  onChange={(event) => store.toggleMedicine(medicine.id, today, event.target.checked)}
                />
                <span className="flex-1">
                  <span className="block font-extrabold">
                    {member?.name ?? 'Family'} · {medicine.name}
                  </span>
                  <span className="text-sm text-muted">
                    {medicine.dose} · {medicine.time}
                    {streak > 0 ? ` · ${streak} day streak` : ''}
                  </span>
                </span>
              </label>
              <button type="button" onClick={() => store.removeMedicine(medicine.id)} className="min-h-11 text-sm font-bold text-muted">
                Remove
              </button>
            </li>
          )
        })}
      </ul>
      <form
        className="mt-4 space-y-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (!name.trim() || !memberId) return
          store.saveMedicine({ memberId, name, dose, time })
          setName('')
          setDose('')
        }}
      >
        <label className="block text-sm font-bold">
          Who
          <select value={memberId} onChange={(event) => setMemberId(event.target.value)} className="mt-1 w-full rounded-2xl border border-line px-3 py-3">
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-bold">
          Name
          <input value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full rounded-2xl border border-line px-3 py-3" />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-sm font-bold">
            Dose
            <input value={dose} onChange={(event) => setDose(event.target.value)} className="mt-1 w-full rounded-2xl border border-line px-3 py-3" />
          </label>
          <label className="block text-sm font-bold">
            Time
            <input type="time" value={time} onChange={(event) => setTime(event.target.value)} className="mt-1 w-full rounded-2xl border border-line px-3 py-3" />
          </label>
        </div>
        <button type="submit" className="min-h-12 w-full rounded-2xl bg-leaf font-extrabold text-white">
          Add to the list
        </button>
      </form>
    </section>
  )
}
