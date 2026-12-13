import { useEffect, useState } from 'react';
import AdminNav from '../../components/admin/AdminNav.jsx';
import useAdminEventSettings from '../../hooks/useAdminEventSettings.js';
import { getAdminRegistrations, getAdminSubmissions } from '../../api/admin.js';

const field = 'mt-1 w-full rounded-lg border border-white/20 bg-night px-3 py-2 text-base text-white focus:border-neon-cyan focus:outline-none';
const button = 'rounded-lg border border-neon-cyan/40 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-neon-cyan hover:bg-neon-cyan/10 transition disabled:opacity-40';

export default function FinalistsPage() {
  const { settings, setSettings, loading, saving, error, notice, save, reload } = useAdminEventSettings();
  const [registeredTeams, setRegisteredTeams] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      getAdminRegistrations({ status: 'approved' }).catch(() => null),
      getAdminSubmissions().catch(() => null),
    ]).then(([regRes, subRes]) => {
      if (!active) return;
      const regs = regRes?.data?.data?.registrations || regRes?.data?.data || [];
      const subs = subRes?.data?.data || [];
      const titleByTeamId = new Map(
        (Array.isArray(subs) ? subs : []).map((s) => [String(s.teamId || s.team?.id || ''), s.title || ''])
      );
      const list = (Array.isArray(regs) ? regs : []).map((r) => {
        const team = r.team || r;
        const id = String(team.id || team._id || r.teamId || '');
        return {
          id,
          teamName: team.name || r.teamName || '',
          university: team.university || r.university || '',
          projectTitle: titleByTeamId.get(id) || '',
        };
      }).filter((t) => t.teamName);
      setRegisteredTeams(list);
    });
    return () => { active = false; };
  }, []);

  const finalists = settings?.finalists || [];
  const update = (id, patch) => setSettings((current) => ({
    ...current,
    finalists: (current.finalists || []).map((item) => item.id === id ? { ...item, ...patch } : item),
  }));

  function move(index, delta) {
    const next = [...finalists];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    setSettings({ ...settings, finalists: next });
  }

  function addFinalist(prefill = {}) {
    if (finalists.length >= 6) return;
    setSettings({
      ...settings,
      finalists: [
        ...finalists,
        {
          id: crypto.randomUUID(),
          teamName: prefill.teamName || '',
          university: prefill.university || '',
          projectTitle: prefill.projectTitle || '',
          published: true,
        },
      ],
    });
  }

  function setAllPublished(published) {
    setSettings({
      ...settings,
      finalists: finalists.map((item) => ({ ...item, published })),
    });
  }

  return (
    <div className="pb-16 font-body text-white">
      <AdminNav activeTab="finalists" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl">Finale 6 Teams</h2>
          <p className="mt-2 text-base text-slate-300">
            Select or enter up to 6 finalist teams and their universities. Published finalists appear in the Finale Teams section on the homepage; when none are published, the section stays hidden.
          </p>
        </div>
        <span className="rounded-full border border-neon-cyan/40 bg-neon-cyan/10 px-3.5 py-1 font-display text-xs font-bold text-neon-cyan">
          {finalists.length} / 6 Slots
        </span>
      </div>

      {error && (
        <p role="alert" className="my-4 text-red-300">
          {error}{' '}
          {!settings && <button type="button" className={button} onClick={reload}>Retry</button>}
        </p>
      )}
      {notice && <p role="status" className="my-4 text-neon-cyan">{notice}</p>}

      {loading ? (
        <p className="py-8">Loading finalists…</p>
      ) : settings && (
        <form
          className="mt-6"
          onSubmit={async (event) => {
            event.preventDefault();
            await save({ finalists });
          }}
        >
          <fieldset disabled={saving} className="space-y-5 disabled:opacity-60">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className={button}
                disabled={finalists.length >= 6}
                onClick={() => addFinalist()}
              >
                + Add Finale Team ({finalists.length}/6)
              </button>

              {registeredTeams.length > 0 && finalists.length < 6 && (
                <select
                  aria-label="Add from registered teams"
                  value=""
                  onChange={(e) => {
                    const picked = registeredTeams.find((t) => t.id === e.target.value);
                    if (picked) addFinalist(picked);
                  }}
                  className="rounded-lg border border-white/20 bg-night px-3 py-2 text-xs text-slate-200 focus:border-neon-cyan focus:outline-none"
                >
                  <option value="">+ Pick from registered teams…</option>
                  {registeredTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.teamName}{t.university ? ` — ${t.university}` : ''}
                    </option>
                  ))}
                </select>
              )}

              {finalists.length > 0 && (
                <>
                  <button type="button" className={button} onClick={() => setAllPublished(true)}>
                    Publish all
                  </button>
                  <button type="button" className={button} onClick={() => setAllPublished(false)}>
                    Unpublish all
                  </button>
                </>
              )}
            </div>

            {!finalists.length && (
              <p className="rounded-xl border border-white/20 p-6 text-slate-300">
                No finale teams added yet. The public Finale Teams section is hidden on the homepage.
              </p>
            )}

            {finalists.map((finalist, index) => (
              <section
                aria-label={`Finale Team ${index + 1}`}
                key={finalist.id}
                className="rounded-xl border border-neon-purple/40 bg-night-card p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-display text-sm font-bold text-neon-pink">
                    FINALIST #{String(index + 1).padStart(2, '0')}
                  </span>

                  {registeredTeams.length > 0 && (
                    <select
                      aria-label={`Auto-fill Finalist ${index + 1} from registered teams`}
                      value=""
                      onChange={(e) => {
                        const picked = registeredTeams.find((t) => t.id === e.target.value);
                        if (picked) {
                          update(finalist.id, {
                            teamName: picked.teamName,
                            university: picked.university || finalist.university,
                            projectTitle: picked.projectTitle || finalist.projectTitle,
                          });
                        }
                      }}
                      className="rounded-lg border border-white/15 bg-night px-2.5 py-1.5 text-xs text-slate-300 focus:border-neon-cyan focus:outline-none"
                    >
                      <option value="">Auto-fill from registered team…</option>
                      {registeredTeams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.teamName}{t.university ? ` — ${t.university}` : ''}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <label className="text-sm text-slate-300">
                    Team Name
                    <input
                      required
                      maxLength={120}
                      placeholder="e.g. Cyber Vanguard"
                      className={field}
                      value={finalist.teamName}
                      onChange={(e) => update(finalist.id, { teamName: e.target.value })}
                    />
                  </label>

                  <label className="text-sm text-slate-300">
                    University
                    <input
                      required
                      maxLength={160}
                      placeholder="e.g. University of Kelaniya"
                      className={field}
                      value={finalist.university}
                      onChange={(e) => update(finalist.id, { university: e.target.value })}
                    />
                  </label>

                  <label className="text-sm text-slate-300">
                    Game / Project Title (Optional)
                    <input
                      maxLength={160}
                      placeholder="e.g. Neon Odyssey"
                      className={field}
                      value={finalist.projectTitle || ''}
                      onChange={(e) => update(finalist.id, { projectTitle: e.target.value })}
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="flex items-center gap-2.5 text-sm font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(finalist.published)}
                      onChange={(e) => update(finalist.id, { published: e.target.checked })}
                      className="h-4 w-4 accent-[#00e5ff]"
                    />
                    Published on homepage
                  </label>

                  <div className="flex flex-wrap gap-2">
                    <button
                      className={button}
                      type="button"
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                    >
                      Move up
                    </button>
                    <button
                      className={button}
                      type="button"
                      disabled={index === finalists.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      Move down
                    </button>
                    <button
                      className={button}
                      type="button"
                      onClick={() => {
                        if (window.confirm('Remove this team from the finale list?')) {
                          setSettings({
                            ...settings,
                            finalists: finalists.filter((item) => item.id !== finalist.id),
                          });
                        }
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </section>
            ))}

            <button
              type="submit"
              className="rounded-lg bg-neon-cyan px-6 py-3 font-bold text-black hover:brightness-110 transition"
            >
              {saving ? 'Saving…' : 'Save Finale Teams'}
            </button>
          </fieldset>
        </form>
      )}
    </div>
  );
}
