import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Disclaimer } from '../components/ui'
import { useStore } from '../lib/store'

export function SettingsScreen() {
  const store = useStore()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  return (
    <div className="px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-8">
      <button type="button" onClick={() => navigate(-1)} className="min-h-11 font-bold text-leaf">
        Back
      </button>
      <h1 className="font-serif text-4xl">Settings</h1>

      <section className="mt-5 rounded-3xl bg-card p-4">
        <h2 className="font-serif text-2xl">9:00 menu</h2>
        <p className="mt-2 text-sm leading-relaxed">
          A buzz at 9:00 would need Web Push. iPhone only delivers that for an app added to the Home Screen, and only if a
          server sends it (iOS 16.4 or newer). Kya Pakaein keeps the menu on the phone and does not run a push server, so
          it will not buzz at 9:00. Add it to the Home Screen, then open it with chai — Today is the reminder.
        </p>
      </section>

      <section className="mt-4 rounded-3xl bg-card p-4">
        <h2 className="font-serif text-2xl">Add to iPhone</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed">
          <li>Open this page in Safari.</li>
          <li>Tap Share.</li>
          <li>Tap Add to Home Screen.</li>
          <li>Open Kya Pakaein from the icon. It works after that with no signal.</li>
        </ol>
      </section>

      <section className="mt-4 rounded-3xl bg-card p-4">
        <h2 className="font-serif text-2xl">Family sync</h2>
        {store.sync.configured ? (
          <div className="mt-2">
            {store.sync.email ? (
              <>
                <p className="text-sm">
                  Signed in as <strong>{store.sync.email}</strong>. The other phone should use this same email.
                </p>
                <p className="mt-2 text-sm text-muted">
                  {store.sync.syncing ? 'Syncing…' : store.sync.lastSync ? `Last sync ${new Date(store.sync.lastSync).toLocaleString()}` : 'Not synced yet.'}
                </p>
                {store.sync.error ? <p className="mt-2 text-sm font-bold text-limit">{store.sync.error}</p> : null}
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => void store.syncNow()} className="min-h-11 flex-1 rounded-2xl bg-leaf font-extrabold text-white">
                    Sync now
                  </button>
                  <button type="button" onClick={() => void store.signOut()} className="min-h-11 flex-1 rounded-2xl bg-cream font-bold">
                    Sign out
                  </button>
                </div>
              </>
            ) : (
              <form
                className="mt-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  setError(null)
                  void store
                    .signIn(email)
                    .then(() => setNotice('Check that inbox for the sign-in link. Open it on this phone.'))
                    .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Could not send the link'))
                }}
              >
                <label className="block text-sm font-bold" htmlFor="sync-email">
                  Shared family email
                </label>
                <input
                  id="sync-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-1 w-full rounded-2xl border border-line px-3 py-3"
                />
                <button type="submit" className="mt-3 min-h-12 w-full rounded-2xl bg-leaf font-extrabold text-white">
                  Email me a link
                </button>
                {notice || store.sync.notice ? <p className="mt-2 text-sm">{notice || store.sync.notice}</p> : null}
                {error ? <p className="mt-2 text-sm font-bold text-limit">{error}</p> : null}
              </form>
            )}
          </div>
        ) : (
          <p className="mt-2 text-sm leading-relaxed">
            No Supabase keys are set, so this phone keeps everything itself. That is a complete way to use the app. To
            share with a second phone, add the URL and anon key, then redeploy. Both phones sign in with the same magic-link
            email.
          </p>
        )}
      </section>

      <section className="mt-4 rounded-3xl bg-card p-4">
        <h2 className="font-serif text-2xl">Backup</h2>
        <p className="mt-2 text-sm text-muted">A file you can keep in Files or email to yourself. It includes the family, logs, and your dishes.</p>
        <button
          type="button"
          onClick={() => {
            const blob = new Blob([store.exportData()], { type: 'application/json' })
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = 'kya-pakaein-backup.json'
            link.click()
            URL.revokeObjectURL(url)
          }}
          className="mt-3 min-h-12 w-full rounded-2xl bg-ink font-extrabold text-white"
        >
          Download backup
        </button>
        <label className="mt-3 flex min-h-12 items-center justify-center rounded-2xl bg-cream font-extrabold">
          Restore a backup
          <input
            type="file"
            accept="application/json"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (!file) return
              void file.text().then((raw) => {
                const message = store.importData(raw)
                setError(message)
                setNotice(message ? null : 'Backup restored on this phone.')
              })
            }}
          />
        </label>
        {notice && !store.sync.configured ? <p className="mt-2 text-sm">{notice}</p> : null}
      </section>

      <div className="mt-6">
        <Disclaimer />
      </div>
    </div>
  )
}
