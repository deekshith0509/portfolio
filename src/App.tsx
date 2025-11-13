// src/App.tsx
import { useEffect, useMemo, useState } from 'react';
import './index.css'
/* -------------------------
   Types
   ------------------------- */
type Project = {
  title?: string;
  tech_stack?: string[];
  github?: string;
  demo?: string;
  overview?: string;
  highlights?: string[];
};

type Experience = {
  role?: string;
  company?: string;
  location?: string;
  period?: string;
  type?: string;
  responsibilities?: string[];
};

type Education = {
  institution?: string;
  degree?: string;
  period?: string;
  gpa?: string | number;
};

type Contact = {
  emails?: string[];
  email?: string;
  phone?: string;
  github?: string;
  linkedin?: string;
  portfolio?: string;
};

type SkillsSection = string[] | Record<string, string | number | string[]>;

type CodingProfileEntry = Record<string, string | number | boolean>;

export type Profile = {
  name?: string;
  title?: string;
  role?: string;
  location?: string;
  summary?: string;
  current_focus?: string[];
  projects?: Project[];
  experience?: Experience[];
  education?: Education[];
  contact?: Contact;
  skills?: Record<string, SkillsSection>;
  coding_profiles?: Record<string, CodingProfileEntry> | Array<{ name?: string; url?: string }>;
  quotes?: string[];
  open_to?: string;
  resume?: string;
  blog?: string;
  portfolio?: string;
};

/* -------------------------
   App
   ------------------------- */
export default function PortfolioApp() {
  const GIST_ID = '59dde995eb386530344d7997cca2c929';
  const GIST_API = `https://api.github.com/gists/${GIST_ID}`;

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState<string>('');
  const [filterTech, setFilterTech] = useState<string>('All');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [contactOpen, setContactOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  useEffect(() => {
    // Check system preference for dark mode
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    setTheme(prefersDark ? 'dark' : 'light');
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadGist() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(GIST_API);
        if (!res.ok) throw new Error(`Gist fetch failed: ${res.status}`);
        const gist = await res.json();
        let parsed: Profile | null = null;
        const files = gist.files || {};
        for (const fname in files) {
          const file = files[fname];
          let text: string | undefined = file.content;
          if (!text && file.raw_url) {
            const rawRes = await fetch(file.raw_url);
            text = await rawRes.text();
          }
          if (!text) continue;
          try {
            parsed = JSON.parse(text) as Profile;
            break;
          } catch {
            // not JSON — continue
          }
        }
        if (!parsed) {
          // fallback: try raw_url for each file
          for (const fname in files) {
            const file = files[fname];
            if (!file.raw_url) continue;
            const rawRes = await fetch(file.raw_url);
            const text = await rawRes.text();
            try {
              parsed = JSON.parse(text) as Profile;
              break;
            } catch {}
          }
        }
        if (!parsed) throw new Error('Could not find a JSON file in the gist.');
        if (!cancelled) {
          setProfile(parsed);
          setLoading(false);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          if (err instanceof Error) setError(err.message);
          else setError(String(err));
          setLoading(false);
        }
      }
    }
    loadGist();
    return () => {
      cancelled = true;
    };
  }, [GIST_API]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  }, [theme]);

  const allTech = useMemo<string[]>(() => {
    if (!profile?.projects) return ['All'];
    const s = new Set<string>();
    profile.projects.forEach((p) => (p.tech_stack || []).forEach((t) => {
      if (typeof t === 'string') s.add(t);
    }));
    return ['All', ...Array.from(s).sort((a, b) => a.localeCompare(b))];
  }, [profile]);

  const filteredProjects = useMemo<Project[]>(() => {
    if (!profile?.projects) return [];
    return profile.projects.filter((p) => {
      if (filterTech !== 'All' && !(p.tech_stack || []).includes(filterTech)) return false;
      if (query && !(`${p.title ?? ''} ${p.overview ?? ''} ${(p.tech_stack || []).join(' ')}`.toLowerCase().includes(query.toLowerCase()))) return false;
      return true;
    });
  }, [profile, filterTech, query]);

  if (loading) return <LoadingShell />;
  if (error) return <ErrorCard message={error} />;
  if (!profile) return <ErrorCard message={'Profile data missing'} />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 text-slate-900 dark:text-slate-100 px-4 py-6 safe-area-inset">
      <div className="max-w-7xl mx-auto">
        <Header 
          profile={profile} 
          theme={theme} 
          setTheme={setTheme} 
          onContact={() => setContactOpen(true)}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
        />

        {mobileMenuOpen && (
          <MobileMenu 
            profile={profile}
            onContact={() => {
              setContactOpen(true);
              setMobileMenuOpen(false);
            }}
            onClose={() => setMobileMenuOpen(false)}
          />
        )}

        <main className="mt-6 lg:mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          <section className="lg:col-span-2 space-y-6">
            <Hero profile={profile} />
            <AboutCard summary={profile.summary} current_focus={profile.current_focus ?? []} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ExperienceList experience={profile.experience ?? []} />
              <EducationList education={profile.education ?? []} />
            </div>

            <ProjectsPanel
              projects={filteredProjects}
              query={query}
              setQuery={setQuery}
              techOptions={allTech}
              filterTech={filterTech}
              setFilterTech={setFilterTech}
            />
          </section>

          <aside className="space-y-6">
            <ContactCardCompact contact={profile.contact ?? {}} location={profile.location} onOpen={() => setContactOpen(true)} />
            <SkillsCard skills={profile.skills ?? {}} />
            <CodingProfiles profiles={profile.coding_profiles ?? {}} />
            <QuickLinks profile={profile} />
          </aside>
        </main>

        <Footer quotes={profile.quotes ?? []} />
      </div>

      {contactOpen && (
        <ContactModal contact={profile.contact ?? {}} onClose={() => setContactOpen(false)} />
      )}

      {/* Mobile floating action button */}
      <div className="lg:hidden fixed bottom-6 right-6 z-30">
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="w-14 h-14 rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500 text-white shadow-lg flex items-center justify-center"
        >
          <IconMenu className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}

/* -------------------------
   Subcomponents (typed)
   ------------------------- */

function Header({
  profile,
  theme,
  setTheme,
  onContact,
  mobileMenuOpen,
  setMobileMenuOpen,
}: {
  profile: Profile;
  theme: 'dark' | 'light';
  setTheme: (t: 'dark' | 'light') => void;
  onContact: () => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}) {
  return (
    <header className="flex items-center gap-4 justify-between">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 lg:w-14 lg:h-14 rounded-full bg-gradient-to-br from-indigo-500 to-emerald-400 flex items-center justify-center text-white font-extrabold text-base lg:text-lg shadow-lg ring-2 ring-white/20 dark:ring-white/10">
          {initials(profile.name)}
        </div>
        <div>
          <div className="text-xs lg:text-sm opacity-80">{profile.role || profile.title}</div>
          <div className="text-xl lg:text-2xl font-bold leading-tight">{profile.name}</div>
        </div>
      </div>

      {/* Desktop Navigation */}
      <div className="hidden lg:flex items-center gap-3">
        <a href={profile.contact?.github} target="_blank" rel="noreferrer" aria-label="GitHub profile" className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors">
          <IconGitHub className="w-4 h-4" /> <span className="text-sm">GitHub</span>
        </a>
        <a href={profile.contact?.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn profile" className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors">
          <IconLinkedIn className="w-4 h-4" /> <span className="text-sm">LinkedIn</span>
        </a>

        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          aria-label="Toggle theme"
          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
        >
          {theme === 'dark' ? <IconSun className="w-4 h-4" /> : <IconMoon className="w-4 h-4" />}
        </button>

        <button onClick={onContact} className="px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-600 to-emerald-500 text-white text-sm font-medium hover:shadow-lg transition-all">
          Contact
        </button>
      </div>

      {/* Mobile menu button */}
      <button 
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        className="lg:hidden p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
        aria-label="Menu"
      >
        <IconMenu className="w-5 h-5" />
      </button>
    </header>
  );
}
function MobileMenu({
  profile,
  onContact,
  onClose,
}: {
  profile: Profile;
  onContact: () => void;
  onClose: () => void;
}) {
  return (
    <div
      className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm pt-12"
      onClick={onClose}     
    >
      <div
        className="absolute top-0 right-0 h-full w-4/5 max-w-sm bg-white dark:bg-slate-900 shadow-xl transform transition-transform pt-12" 
        onClick={(e) => e.stopPropagation()}    // 🛑 Prevent closing when clicking inside
      >

        <div className="p-6 h-full flex flex-col">

          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-emerald-400 flex items-center justify-center text-white font-bold">
                {initials(profile.name)}
              </div>
              <div className="text-sm font-semibold">{profile.name}</div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800"
            >
              <IconClose className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 space-y-4">
            <a
              href={profile.contact?.github}
              className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800"
            >
              <IconGitHub className="w-5 h-5" />
              <span>GitHub</span>
            </a>

            <a
              href={profile.contact?.linkedin}
              className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800"
            >
              <IconLinkedIn className="w-5 h-5" />
              <span>LinkedIn</span>
            </a>

            {profile.contact?.portfolio && (
              <a
                href={profile.contact.portfolio}
                className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800"
              >
                <IconExternal className="w-5 h-5" />
                <span>Portfolio</span>
              </a>
            )}

            {profile.resume && (
              <a
                href={profile.resume}
                className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800"
              >
                <IconDocument className="w-5 h-5" />
                <span>Resume</span>
              </a>
            )}
          </nav>

          <div className="pt-6 border-t border-slate-200 dark:border-slate-700">
            <button
              onClick={onContact}
              className="w-full py-3 rounded-lg bg-gradient-to-r from-indigo-600 to-emerald-500 text-white font-medium text-center"
            >
              Contact Me
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}


function Hero({ profile }: { profile: Profile }) {
  return (
    <section className="p-5 lg:p-6 rounded-2xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 shadow-sm transition-all">
      <div className="flex flex-col lg:flex-row items-start gap-6">
        <div className="w-full lg:w-2/3">
          <h1 className="text-2xl lg:text-3xl font-extrabold leading-tight">{profile.title || profile.role}</h1>
          <p className="mt-3 text-sm lg:text-base leading-relaxed opacity-90">{profile.summary}</p>

          <div className="mt-4 flex flex-wrap gap-2">
            {(profile.current_focus || []).slice(0, 6).map((f, i) => (
              <span key={i} className="text-xs px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                {f}
              </span>
            ))}
          </div>
        </div>

        <div className="w-full lg:w-1/3 lg:ml-auto">
          <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-50 to-emerald-50 dark:from-slate-800 dark:to-slate-700 border border-slate-200 dark:border-slate-600">
            <div className="text-xs opacity-80">Location</div>
            <div className="font-medium mt-1 text-sm">{profile.location}</div>
            <div className="mt-3 text-xs opacity-80">Open to: <span className="font-medium">{profile.open_to ?? 'Opportunities'}</span></div>
            <div className="mt-4 flex gap-2 flex-wrap">
              {profile.contact?.github && (
                <a href={profile.contact.github} target="_blank" rel="noreferrer" className="text-xs px-3 py-1.5 rounded bg-white/80 dark:bg-slate-600/50 border border-slate-200 dark:border-slate-600">
                  GitHub
                </a>
              )}
              {profile.contact?.linkedin && (
                <a href={profile.contact.linkedin} target="_blank" rel="noreferrer" className="text-xs px-3 py-1.5 rounded bg-white/80 dark:bg-slate-600/50 border border-slate-200 dark:border-slate-600">
                  LinkedIn
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function LoadingShell() {
  return (
    <div className="min-h-screen flex items-center justify-center safe-area-inset">
      <div className="animate-pulse text-center text-slate-400">
        <div className="mb-4 text-xl lg:text-2xl">Loading portfolio…</div>
        <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-64 mx-auto mb-2"></div>
        <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-48 mx-auto"></div>
      </div>
    </div>
  );
}

function ErrorCard({ message }: { message: string }) {
  return (
    <div className="p-6 rounded-xl bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 max-w-2xl mx-auto text-red-900 dark:text-red-200 m-4 safe-area-inset">
      <h3 className="text-lg font-semibold">Failed to load portfolio</h3>
      <p className="mt-2 text-sm">{message}</p>
      <p className="mt-4 text-xs opacity-80">Tip: make sure the gist is public and contains a JSON file.</p>
    </div>
  );
}

function AboutCard({ summary, current_focus = [] }: { summary?: string; current_focus?: string[] }) {
  return (
    <section className="p-5 lg:p-6 rounded-xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
      <h2 className="text-xl font-semibold mb-3">About</h2>
      <p className="text-sm lg:text-base leading-relaxed opacity-90">{summary}</p>

      <h3 className="mt-4 font-medium text-sm">Current focus</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        {current_focus.map((f, i) => (
          <span key={i} className="text-xs px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            {f}
          </span>
        ))}
      </div>
    </section>
  );
}

function ExperienceList({ experience = [] }: { experience?: Experience[] }) {
  return (
    <section className="p-4 lg:p-5 rounded-xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
      <h2 className="text-lg lg:text-xl font-semibold mb-4">Experience</h2>
      <div className="space-y-4">
        {experience.map((exp, i) => (
          <article key={i} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700 transition-all hover:shadow-sm">
            <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-2">
              <div className="flex-1">
                <h3 className="font-semibold text-sm lg:text-base">
                  {exp.role} <span className="text-xs lg:text-sm opacity-70">@ {exp.company}</span>
                </h3>
                <div className="text-xs opacity-80 mt-1">{exp.location} • {exp.period}</div>
              </div>
              <div className="text-xs opacity-70 bg-slate-200 dark:bg-slate-700 px-2 py-1 rounded self-start">
                {exp.type || ''}
              </div>
            </div>
            <ul className="mt-3 text-xs lg:text-sm list-disc ml-4 lg:ml-5 opacity-90 space-y-1">
              {(exp.responsibilities || []).map((r, j) => <li key={j}>{r}</li>)}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}

function EducationList({ education = [] }: { education?: Education[] }) {
  return (
    <div className="p-4 lg:p-5 rounded-xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
      <h3 className="font-semibold text-lg lg:text-xl mb-4">Education</h3>
      <div className="space-y-4">
        {education.map((ed, i) => (
          <div key={i} className="bg-slate-50 dark:bg-slate-800/30 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
            <div className="font-medium text-sm lg:text-base">{ed.institution}</div>
            <div className="text-xs lg:text-sm opacity-80 mt-1">{ed.degree} • {ed.period} • GPA: {ed.gpa}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProjectsPanel({
  projects = [],
  query,
  setQuery,
  techOptions = [],
  filterTech,
  setFilterTech,
}: {
  projects?: Project[];
  query: string;
  setQuery: (s: string) => void;
  techOptions?: string[];
  filterTech: string;
  setFilterTech: (t: string) => void;
}) {
  return (
    <section className="p-4 lg:p-5 rounded-xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
        <h3 className="font-semibold text-lg lg:text-xl">Projects</h3>
        <div className="flex items-center gap-2">
          <select 
            value={filterTech} 
            onChange={(e) => setFilterTech(e.target.value)} 
            className="text-sm rounded-lg px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 w-full lg:w-auto"
          >
            {techOptions.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      <div className="mb-4">
        <input 
          aria-label="Search projects" 
          value={query} 
          onChange={(e) => setQuery(e.target.value)} 
          placeholder="Search projects, features or tech" 
          className="w-full text-sm rounded-lg px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" 
        />
      </div>

      <div className="grid grid-cols-1 gap-4">
        {projects.map((p, i) => (
          <div key={i} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700 transition-all hover:shadow-sm">
            <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-3">
              <div className="flex-1">
                <h4 className="font-semibold text-base lg:text-lg">{p.title}</h4>
                <div className="text-xs opacity-80 mt-1">{(p.tech_stack || []).join(' • ')}</div>
              </div>
              <div className="flex items-center gap-2 self-start">
                {p.github && (
                  <a href={p.github} target="_blank" rel="noreferrer" className="text-xs px-3 py-1.5 rounded bg-white/80 dark:bg-slate-700 border border-slate-200 dark:border-slate-600">
                    Repo
                  </a>
                )}
                {p.demo && (
                  <a href={p.demo} target="_blank" rel="noreferrer" className="text-xs px-3 py-1.5 rounded bg-white/80 dark:bg-slate-700 border border-slate-200 dark:border-slate-600">
                    Live
                  </a>
                )}
              </div>
            </div>
            <p className="mt-3 text-sm opacity-90 leading-relaxed">{p.overview}</p>
            <ul className="mt-3 text-xs lg:text-sm list-disc ml-4 lg:ml-5 opacity-80 space-y-1">
              {(p.highlights || []).map((h, j) => <li key={j}>{h}</li>)}
            </ul>
          </div>
        ))}

        {projects.length === 0 && (
          <div className="text-sm opacity-80 p-4 rounded-lg bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700 text-center">
            No projects match your filters.
          </div>
        )}
      </div>
    </section>
  );
}

function SkillsCard({ skills = {} }: { skills?: Record<string, SkillsSection> }) {
  return (
    <div className="p-4 lg:p-5 rounded-xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
      <h3 className="font-semibold text-lg lg:text-xl mb-4">Skills</h3>
      <div className="space-y-4">
        {Object.entries(skills).map(([k, v]) => (
          <div key={k}>
            <div className="text-sm font-medium opacity-80 mb-2">{k}</div>
            <div className="flex flex-wrap gap-2">
              {Array.isArray(v)
                ? v.map((s, idx) => (
                    <span key={idx} className="text-xs px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      {s}
                    </span>
                  ))
                : Object.entries(v).map(([skill, level], idx) => (
                    <div key={idx} className="w-full bg-slate-100 dark:bg-slate-800/30 rounded-lg p-3 border border-slate-200 dark:border-slate-700">
                      <div className="flex justify-between items-center text-sm">
                        <div>{skill}</div>
                        <div className="text-xs opacity-70 bg-slate-200 dark:bg-slate-700 px-2 py-1 rounded">
                          {String(level)}
                        </div>
                      </div>
                    </div>
                  ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CodingProfiles({ profiles = {} }: { profiles?: Record<string, CodingProfileEntry> | Array<{ name?: string; url?: string }> }) {
  const entries = Array.isArray(profiles) 
    ? profiles.map((p) => ({ title: p.name ?? 'profile', meta: p.url ?? '' })) 
    : Object.entries(profiles).map(([k, v]) => ({ title: k, meta: v }));
  
  return (
    <div className="p-4 lg:p-5 rounded-xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
      <h3 className="font-semibold text-lg lg:text-xl mb-4">Coding Profiles</h3>
      <div className="space-y-3">
        {entries.map((item, idx) => (
          <div key={idx} className="bg-slate-50 dark:bg-slate-800/30 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
            <div className="font-medium text-sm">{String((item as any).title)}</div>
            <div className="opacity-80 text-xs mt-1">
              {typeof (item as any).meta === 'string' 
                ? (item as any).meta 
                : Object.entries((item as any).meta).map(([kk, vv]) => `${kk}: ${vv}`).join(' • ')
              }
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ContactCardCompact({ contact = {}, location, onOpen }: { contact?: Contact; location?: string; onOpen: () => void }) {
  return (
    <div className="p-4 lg:p-5 rounded-xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
      <h3 className="font-semibold text-lg lg:text-xl mb-3">Contact</h3>
      <div className="text-sm">
        <div className="text-xs opacity-80">{location}</div>
        <div className="mt-2 text-sm truncate">{contact.emails?.[0] || contact.email || '—'}</div>
      </div>
      <div className="mt-4 flex gap-2">
        <button 
          onClick={onOpen} 
          className="flex-1 text-sm px-4 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-emerald-500 text-white font-medium hover:shadow-lg transition-all"
        >
          Open
        </button>
        {contact.github && (
          <a href={contact.github} target="_blank" rel="noreferrer" className="px-3 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
            GitHub
          </a>
        )}
      </div>
    </div>
  );
}

function QuickLinks({ profile }: { profile: Profile }) {
  return (
    <div className="p-4 lg:p-5 rounded-xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 text-sm">
      <h3 className="font-semibold text-lg lg:text-xl mb-3">Quick Links</h3>
      <div className="space-y-2">
        {profile.contact?.portfolio && (
          <a href={profile.contact.portfolio} className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700 hover:shadow-sm transition-all">
            <IconExternal className="w-4 h-4" />
            <span>Portfolio</span>
          </a>
        )}
        {profile.resume && (
          <a href={profile.resume} className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700 hover:shadow-sm transition-all">
            <IconDocument className="w-4 h-4" />
            <span>Resume (PDF)</span>
          </a>
        )}
        {profile.blog && (
          <a href={profile.blog} className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700 hover:shadow-sm transition-all">
            <IconBlog className="w-4 h-4" />
            <span>Blog</span>
          </a>
        )}
      </div>
    </div>
  );
}

function Footer({ quotes = [] }: { quotes?: string[] }) {
  return (
    <footer className="mt-8 lg:mt-10 p-6 rounded-xl bg-transparent text-center text-sm opacity-80">
      <div className="space-y-3">
        {quotes && quotes.length > 0 ? (
          quotes.map((q, i) => (
            <blockquote key={i} className="italic text-base leading-relaxed">"{q}"</blockquote>
          ))
        ) : (
          <div className="opacity-60">Made with care — React + Tailwind</div>
        )}
      </div>
      <div className="mt-4 text-xs opacity-60">Auto-rendered from Gist • Optimized for mobile</div>
    </footer>
  );
}

function ContactModal({ contact = {}, onClose }: { contact?: Contact; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 safe-area-inset">
      <div className="w-full max-w-md p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="font-semibold text-lg">Contact</h3>
            <p className="text-xs opacity-80 mt-1">Reach out via email or connect on LinkedIn / GitHub</p>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            <IconClose className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div className="text-xs opacity-80 mb-1">Email</div>
            <div>{contact.emails?.join(', ') || contact.email || '—'}</div>
          </div>
          
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div className="text-xs opacity-80 mb-1">Phone</div>
            <div>{contact.phone || '—'}</div>
          </div>
          
          <div className="flex gap-2 mt-4">
            {contact.github && (
              <a href={contact.github} target="_blank" rel="noreferrer" className="flex-1 text-center px-4 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:shadow-sm transition-all">
                GitHub
              </a>
            )}
            {contact.linkedin && (
              <a href={contact.linkedin} target="_blank" rel="noreferrer" className="flex-1 text-center px-4 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:shadow-sm transition-all">
                LinkedIn
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------
   Icons + Utils
   ------------------------- */

function IconSun({ className = '' }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="5"/>
      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
    </svg>
  );
}

function IconMoon({ className = '' }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  );
}

function IconGitHub({ className = '' }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
    </svg>
  );
}

function IconLinkedIn({ className = '' }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  );
}

function IconMenu({ className = '' }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="3" y1="6" x2="21" y2="6"/>
      <line x1="3" y1="12" x2="21" y2="12"/>
      <line x1="3" y1="18" x2="21" y2="18"/>
    </svg>
  );
}

function IconClose({ className = '' }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/>
      <line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  );
}

function IconExternal({ className = '' }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/>
      <line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  );
}

function IconDocument({ className = '' }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
      <polyline points="10 9 9 9 8 9"/>
    </svg>
  );
}

function IconBlog({ className = '' }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
    </svg>
  );
}

function initials(name = '') {
  return (name || '')
    .split(' ')
    .map((n) => n[0] ?? '')
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}