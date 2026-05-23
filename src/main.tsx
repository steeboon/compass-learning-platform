import React, { createContext, useContext, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  BookOpen,
  Check,
  ChevronRight,
  CircleUserRound,
  ClipboardList,
  Download,
  Gauge,
  HeartHandshake,
  Lock,
  LogOut,
  Mail,
  Play,
  Plus,
  Save,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { Document, Page, PDFDownloadLink, StyleSheet, Text, View } from '@react-pdf/renderer';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart as RechartsRadarChart,
  ResponsiveContainer,
} from 'recharts';
import './styles.css';

type User = { id: string; email: string; name: string };
type CourseId = 'wellness' | 'decoder' | 'studio';
type LessonType = 'story' | 'diagnostic' | 'calculator' | 'library' | 'protocol' | 'voice';
type SavedState = {
  responses: Record<string, unknown>;
  completedLessons: string[];
  lastVisited: string;
  assessmentResults: Record<string, unknown>;
  savedArtifacts: Record<string, unknown>;
};

type Lesson = {
  id: string;
  title: string;
  minutes: number;
  type: LessonType;
  intro: string;
  prompt: string;
};

type Module = {
  id: string;
  title: string;
  eyebrow: string;
  lessons: Lesson[];
};

const queryClient = new QueryClient();
const STORAGE_KEY = 'compass-learning-platform';

const wellnessModules: Module[] = [
  {
    id: 'burnout-curve',
    title: 'The Burnout Curve',
    eyebrow: 'Module 1',
    lessons: [
      {
        id: 'burnout-curve',
        title: 'Name the Curve Before It Names You',
        minutes: 18,
        type: 'story',
        intro:
          'Burnout rarely arrives as a single dramatic moment. It starts as skipped recovery, emotional residue after hard shifts, and a quiet narrowing of what feels possible.',
        prompt: 'Where do you notice your team sitting on the curve today, and what is one early signal you tend to miss?',
      },
    ],
  },
  {
    id: 'care-index-diagnostic',
    title: 'The Care Index Diagnostic',
    eyebrow: 'Module 2',
    lessons: [
      {
        id: 'diagnostic',
        title: 'Twenty Questions, Five Dimensions',
        minutes: 22,
        type: 'diagnostic',
        intro:
          'The Care Index measures energy, support, repair, load, and voice. It is a starting point for reflection and planning, not clinical advice.',
        prompt: 'What score feels most accurate, and which one feels like it needs more context?',
      },
    ],
  },
  {
    id: 'one-hour-cost',
    title: "What's One Hour Costing You?",
    eyebrow: 'Module 3',
    lessons: [
      {
        id: 'cost-calculator',
        title: 'Turnover Cost Calculator',
        minutes: 16,
        type: 'calculator',
        intro:
          'A single hour of unprotected care time can echo through absences, replacement coverage, onboarding, and institutional memory.',
        prompt: 'What cost surprised you, and where could one protected hour prevent downstream strain?',
      },
    ],
  },
  {
    id: 'daily-practices',
    title: 'Daily Practices Library',
    eyebrow: 'Module 4',
    lessons: [
      {
        id: 'practice-library',
        title: 'Twelve Micro-Practices',
        minutes: 20,
        type: 'library',
        intro:
          'Daily care practices work when they are small enough to survive busy days and specific enough to change how people recover.',
        prompt: 'Which three practices fit your team as it actually works, not as you wish the calendar worked?',
      },
    ],
  },
  {
    id: 'repair-protocol',
    title: 'The Repair Protocol',
    eyebrow: 'Module 5',
    lessons: [
      {
        id: 'repair-protocol',
        title: 'After the Hard Moment',
        minutes: 24,
        type: 'protocol',
        intro:
          'Repair is the difference between a hard day becoming a shared learning moment or becoming a silent weight people carry alone.',
        prompt: 'Which step would be hardest to normalize on your team, and what could make it easier?',
      },
    ],
  },
  {
    id: 'anonymous-staff-voice',
    title: 'Anonymous Staff Voice',
    eyebrow: 'Module 6',
    lessons: [
      {
        id: 'staff-voice',
        title: 'Gather and Visualize Team Signals',
        minutes: 18,
        type: 'voice',
        intro:
          'Anonymous staff voice helps leaders see patterns without making one person carry the risk of saying the hard thing first.',
        prompt: 'What is one question you want to keep asking every month?',
      },
    ],
  },
];

const diagnosticQuestions = [
  ['energy', 'I finish most days with enough energy to be present at home.'],
  ['energy', 'My body gives me recovery signals that I am able to honor.'],
  ['energy', 'I can take breaks without guilt or apology.'],
  ['energy', 'My work pace feels sustainable over a full month.'],
  ['support', 'I have someone at work who notices when I am carrying too much.'],
  ['support', 'Leaders respond to strain with practical help.'],
  ['support', 'The team shares hard moments instead of isolating around them.'],
  ['support', 'I know who to ask when a situation is beyond my capacity.'],
  ['repair', 'After difficult incidents, we make time to process and repair.'],
  ['repair', 'Mistakes become learning conversations rather than blame rituals.'],
  ['repair', 'Families and staff receive follow-up after moments of rupture.'],
  ['repair', 'We have language for naming harm without shame.'],
  ['load', 'My responsibilities are clear enough to prioritize.'],
  ['load', 'Coverage gaps do not routinely become personal emergencies.'],
  ['load', 'Administrative tasks leave enough room for human care.'],
  ['load', 'Urgent needs are triaged instead of simply stacked.'],
  ['voice', 'Staff can raise concerns without fear of punishment.'],
  ['voice', 'Feedback from frontline staff changes decisions.'],
  ['voice', 'Anonymous input is treated as useful data, not complaint.'],
  ['voice', 'I can name what would make care safer and more sustainable.'],
] as const;

const practices = [
  'Two-minute arrival breath',
  'Shift-start load scan',
  'Protected hydration cue',
  'One-line gratitude handoff',
  'After-incident reset',
  'Five-minute outdoor light',
  'End-of-day boundary phrase',
  'Peer check-in pair',
  'Sensory decompression kit',
  'No-meeting recovery block',
  'Values-based yes/no filter',
  'Weekly repair round',
];

const defaultState: SavedState = {
  responses: {},
  completedLessons: [],
  lastVisited: 'burnout-curve',
  assessmentResults: {},
  savedArtifacts: {},
};

const AuthContext = createContext<{
  user: User | null;
  signIn: (email: string, name?: string) => void;
  signOut: () => void;
} | null>(null);

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStored<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => readStored<User | null>('compass-user', null));
  const value = useMemo(
    () => ({
      user,
      signIn: (email: string, name = 'Compass Learner') => {
        const next = { id: crypto.randomUUID(), email, name };
        writeStored('compass-user', next);
        setUser(next);
        window.location.hash = '#/account';
      },
      signOut: () => {
        localStorage.removeItem('compass-user');
        setUser(null);
        window.location.hash = '#/';
      },
    }),
    [user],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('AuthProvider missing');
  return ctx;
}

function useCompassState() {
  const [state, setState] = useState<SavedState>(() => readStored(STORAGE_KEY, defaultState));
  const save = (patch: Partial<SavedState>) => {
    setState((current) => {
      const next = { ...current, ...patch };
      writeStored(STORAGE_KEY, next);
      return next;
    });
  };
  const saveResponse = (key: string, value: unknown) => {
    save({ responses: { ...state.responses, [key]: value } });
  };
  return { state, save, saveResponse };
}

function App() {
  const [route, setRoute] = useState(() => window.location.hash.replace('#', '') || '/');
  React.useEffect(() => {
    const onHash = () => setRoute(window.location.hash.replace('#', '') || '/');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Shell route={route} />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function Shell({ route }: { route: string }) {
  const { user } = useAuth();
  if (route.startsWith('/login')) return <Login />;
  if (route.startsWith('/wellness/course') && !user) return <Login locked />;
  if (route.startsWith('/account') && !user) return <Login locked />;
  if (route.startsWith('/account')) return <AccountHub />;
  if (route.startsWith('/wellness/course')) return <WellnessCourse />;
  if (route.startsWith('/wellness')) return <WellnessLanding />;
  return <Landing />;
}

function TopNav() {
  const { user, signOut } = useAuth();
  return (
    <header className="top-nav">
      <a className="brand" href="#/">
        <CompassMark />
        <span>Compass</span>
      </a>
      <nav>
        <a href="#/wellness">Care Index</a>
        {user ? <a href="#/account">My Compass</a> : <a href="#/login">Sign in</a>}
        {user && (
          <button className="icon-button" onClick={signOut} title="Sign out">
            <LogOut size={18} />
          </button>
        )}
      </nav>
    </header>
  );
}

function Landing() {
  return (
    <main>
      <TopNav />
      <section className="hero">
        <div className="hero-media" />
        <div className="hero-copy">
          <p className="eyebrow">My Compass</p>
          <h1>Learning experiences for care teams that need more than another checklist.</h1>
          <p>
            Three guided mini-courses with diagnostics, simulations, reflections, artifacts, and progress tracking under one account.
          </p>
          <div className="button-row">
            <a className="button primary" href="#/wellness">
              <Play size={18} /> Start Care Index
            </a>
            <a className="button subtle" href="#/account">
              <CircleUserRound size={18} /> My Compass
            </a>
          </div>
        </div>
      </section>
      <CourseCards />
    </main>
  );
}

function CourseCards() {
  return (
    <section className="course-grid">
      <CourseCard title="The Care Index" tag="Wellness" status="Open now" icon={<HeartHandshake />} href="#/wellness" />
      <CourseCard title="The Behavior Decoder" tag="Consultation" status="Coming soon - start free" icon={<ClipboardList />} />
      <CourseCard title="The Training Studio" tag="Staff training" status="Coming soon - start free" icon={<Users />} />
    </section>
  );
}

function CourseCard({
  title,
  tag,
  status,
  icon,
  href,
}: {
  title: string;
  tag: string;
  status: string;
  icon: React.ReactNode;
  href?: string;
}) {
  const inner = (
    <>
      <div className="course-icon">{icon}</div>
      <p className="eyebrow">{tag}</p>
      <h2>{title}</h2>
      <p>{status}</p>
      <ChevronRight className="card-arrow" />
    </>
  );
  return href ? (
    <a className="course-card" href={href}>
      {inner}
    </a>
  ) : (
    <div className="course-card muted">{inner}</div>
  );
}

function Login({ locked = false }: { locked?: boolean }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  return (
    <main>
      <TopNav />
      <section className="auth-wrap">
        <div className="auth-panel">
          <Lock size={24} />
          <h1>{locked ? 'Sign in to keep your place' : 'Welcome to My Compass'}</h1>
          <p>Email/password and Google sign-in are ready for Lovable auth. This local build uses the same account flow with browser storage.</p>
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          </label>
          <label>
            Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" type="email" />
          </label>
          <button className="button primary full" onClick={() => signIn(email || 'learner@compass.local', name || undefined)}>
            <Mail size={18} /> Continue with email
          </button>
          <button className="button subtle full" onClick={() => signIn('google-user@compass.local', name || 'Google Learner')}>
            <Sparkles size={18} /> Continue with Google
          </button>
        </div>
      </section>
    </main>
  );
}

function AccountHub() {
  const { user } = useAuth();
  const { state } = useCompassState();
  const wellnessPercent = completionPercent(state.completedLessons);
  return (
    <main>
      <TopNav />
      <section className="account-head">
        <div>
          <p className="eyebrow">My Compass</p>
          <h1>{user?.name || 'Compass Learner'}</h1>
          <p>{user?.email}</p>
        </div>
        <ProgressRing value={wellnessPercent} label="Care Index" />
      </section>
      <section className="account-grid">
        <AccountCourse title="The Care Index" href="#/wellness/course" value={wellnessPercent} icon={<HeartHandshake />} />
        <AccountCourse title="The Behavior Decoder" value={0} icon={<ClipboardList />} comingSoon />
        <AccountCourse title="The Training Studio" value={0} icon={<Users />} comingSoon />
      </section>
    </main>
  );
}

function AccountCourse({
  title,
  value,
  icon,
  href,
  comingSoon,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  href?: string;
  comingSoon?: boolean;
}) {
  return (
    <article className="account-course">
      <div className="course-icon">{icon}</div>
      <h2>{title}</h2>
      <div className="meter">
        <span style={{ width: `${value}%` }} />
      </div>
      <p>{comingSoon ? 'Coming soon - start free' : `${value}% complete`}</p>
      {href && (
        <a className="button primary" href={href}>
          Continue <ChevronRight size={18} />
        </a>
      )}
    </article>
  );
}

function WellnessLanding() {
  return (
    <main>
      <TopNav />
      <section className="wellness-hero">
        <div>
          <p className="eyebrow">The Care Index</p>
          <h1>A practical burnout-prevention course for care teams.</h1>
          <p>
            Six guided modules move from awareness to diagnostic insight, cost modeling, daily practices, repair, and staff voice.
          </p>
          <a className="button primary" href="#/wellness/course">
            <Play size={18} /> Begin course
          </a>
        </div>
        <div className="module-preview">
          {wellnessModules.map((module) => (
            <div key={module.id}>
              <span>{module.eyebrow}</span>
              <strong>{module.title}</strong>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

function WellnessCourse() {
  const { state, save, saveResponse } = useCompassState();
  const allLessons = wellnessModules.flatMap((module) => module.lessons.map((lesson) => ({ ...lesson, module })));
  const currentId = window.location.hash.split('lesson=')[1] || state.lastVisited || allLessons[0].id;
  const current = allLessons.find((lesson) => lesson.id === currentId) || allLessons[0];
  const percent = completionPercent(state.completedLessons);
  const complete = () => {
    const completedLessons = Array.from(new Set([...state.completedLessons, current.id]));
    save({ completedLessons, lastVisited: current.id });
  };
  React.useEffect(() => {
    save({ lastVisited: current.id });
  }, [current.id]);
  return (
    <main className="course-layout">
      <aside className="course-rail">
        <a className="brand rail-brand" href="#/account">
          <CompassMark />
          <span>My Compass</span>
        </a>
        <div className="progress-block">
          <ProgressRing value={percent} label="Complete" />
        </div>
        {wellnessModules.map((module) => (
          <div className="rail-module" key={module.id}>
            <p>{module.eyebrow}</p>
            <h3>{module.title}</h3>
            {module.lessons.map((lesson) => (
              <a
                key={lesson.id}
                className={lesson.id === current.id ? 'active' : ''}
                href={`#/wellness/course?lesson=${lesson.id}`}
              >
                {state.completedLessons.includes(lesson.id) ? <Check size={16} /> : <BookOpen size={16} />}
                {lesson.title}
              </a>
            ))}
          </div>
        ))}
      </aside>
      <section className="lesson-stage">
        <div className="top-progress">
          <span style={{ width: `${percent}%` }} />
        </div>
        <LessonCard lesson={current} state={state} saveResponse={saveResponse} />
        <Reflection
          lessonId={current.id}
          prompt={current.prompt}
          value={(state.responses[`${current.id}:reflection`] as string) || ''}
          onChange={(value) => saveResponse(`${current.id}:reflection`, value)}
        />
        <div className="lesson-actions">
          <button className="button primary" onClick={complete}>
            <Check size={18} /> Mark complete
          </button>
          {percent === 100 && <ReportDownload state={state} />}
        </div>
      </section>
    </main>
  );
}

function LessonCard({
  lesson,
  state,
  saveResponse,
}: {
  lesson: Lesson & { module: Module };
  state: SavedState;
  saveResponse: (key: string, value: unknown) => void;
}) {
  return (
    <article className="lesson-card">
      <p className="eyebrow">{lesson.module.eyebrow} / {lesson.minutes} min</p>
      <h1>{lesson.title}</h1>
      <p className="intro">{lesson.intro}</p>
      {lesson.type === 'story' && <BurnoutCurve state={state} saveResponse={saveResponse} />}
      {lesson.type === 'diagnostic' && <Diagnostic state={state} saveResponse={saveResponse} />}
      {lesson.type === 'calculator' && <CostCalculator state={state} saveResponse={saveResponse} />}
      {lesson.type === 'library' && <PracticeLibrary state={state} saveResponse={saveResponse} />}
      {lesson.type === 'protocol' && <RepairProtocol state={state} saveResponse={saveResponse} />}
      {lesson.type === 'voice' && <StaffVoice state={state} saveResponse={saveResponse} />}
    </article>
  );
}

function BurnoutCurve({ state, saveResponse }: { state: SavedState; saveResponse: (key: string, value: unknown) => void }) {
  const selected = (state.responses['curve:stage'] as string) || 'strain';
  const stages = [
    ['capacity', 'Capacity', 'Energy is renewable and the team can adapt.'],
    ['strain', 'Strain', 'The work still gets done, but recovery is slipping.'],
    ['depletion', 'Depletion', 'Small disruptions feel large and patience narrows.'],
    ['rupture', 'Rupture', 'Absence, conflict, or turnover begins to carry the message.'],
  ];
  return (
    <div className="curve">
      {stages.map(([id, title, copy]) => (
        <button key={id} className={selected === id ? 'selected' : ''} onClick={() => saveResponse('curve:stage', id)}>
          <span>{title}</span>
          <small>{copy}</small>
        </button>
      ))}
    </div>
  );
}

function Diagnostic({ state, saveResponse }: { state: SavedState; saveResponse: (key: string, value: unknown) => void }) {
  const answers = (state.responses['diagnostic:answers'] as Record<number, number>) || {};
  const setAnswer = (index: number, value: number) => saveResponse('diagnostic:answers', { ...answers, [index]: value });
  const scores = getCareScores(answers);
  return (
    <div className="diagnostic-grid">
      <div className="question-list">
        {diagnosticQuestions.map(([, text], index) => (
          <LikertScale key={text} label={text} value={answers[index] || 3} onChange={(value) => setAnswer(index, value)} />
        ))}
      </div>
      <div className="chart-panel">
        <h2>Care Index</h2>
        <RadarChart scores={scores} />
        <p className="disclaimer">Starting point, not clinical advice.</p>
      </div>
    </div>
  );
}

function CostCalculator({ state, saveResponse }: { state: SavedState; saveResponse: (key: string, value: unknown) => void }) {
  const data = (state.responses['cost:data'] as Record<string, number>) || { staff: 24, wage: 28, turnover: 18, onboarding: 42 };
  const set = (key: string, value: number) => saveResponse('cost:data', { ...data, [key]: value });
  const annual = Math.round(data.staff * (data.turnover / 100) * data.wage * data.onboarding);
  const oneHour = Math.round(data.staff * data.wage * 52);
  return (
    <div className="calculator">
      {[
        ['staff', 'Team members', 1, 150],
        ['wage', 'Avg hourly wage', 15, 90],
        ['turnover', 'Annual turnover %', 0, 80],
        ['onboarding', 'Onboarding hours', 5, 120],
      ].map(([key, label, min, max]) => (
        <label key={key}>
          {label}
          <input type="range" min={min} max={max} value={data[key as string]} onChange={(e) => set(key as string, Number(e.target.value))} />
          <strong>{key === 'turnover' ? `${data[key as string]}%` : data[key as string]}</strong>
        </label>
      ))}
      <div className="cost-results">
        <span>Estimated turnover exposure</span>
        <strong>${annual.toLocaleString()}</strong>
        <span>One protected hour per person weekly</span>
        <strong>${oneHour.toLocaleString()}</strong>
      </div>
    </div>
  );
}

function PracticeLibrary({ state, saveResponse }: { state: SavedState; saveResponse: (key: string, value: unknown) => void }) {
  const saved = (state.responses['practices:saved'] as string[]) || [];
  const toggle = (practice: string) =>
    saveResponse('practices:saved', saved.includes(practice) ? saved.filter((item) => item !== practice) : [...saved, practice]);
  return (
    <div className="practice-grid">
      {practices.map((practice, index) => (
        <button key={practice} className={saved.includes(practice) ? 'saved' : ''} onClick={() => toggle(practice)}>
          <Star size={18} />
          <span>{practice}</span>
          <small>{index % 3 === 0 ? 'Before shift' : index % 3 === 1 ? 'During shift' : 'After shift'}</small>
        </button>
      ))}
    </div>
  );
}

function RepairProtocol({ state, saveResponse }: { state: SavedState; saveResponse: (key: string, value: unknown) => void }) {
  const branch = (state.responses['repair:branch'] as string) || 'pause';
  const branches: Record<string, string[]> = {
    pause: ['Pause', 'Name what happened without blame', 'Choose: stabilize, clarify, or apologize'],
    stabilize: ['Stabilize', 'Reduce immediate load', 'Assign one person to follow up'],
    clarify: ['Clarify', 'Separate impact from intent', 'Document the care need'],
    apologize: ['Apologize', 'Acknowledge harm', 'Offer a concrete repair and timeline'],
  };
  return (
    <div className="protocol">
      <div className="branch-buttons">
        {Object.keys(branches).map((key) => (
          <button key={key} className={branch === key ? 'selected' : ''} onClick={() => saveResponse('repair:branch', key)}>
            {branches[key][0]}
          </button>
        ))}
      </div>
      <ol>
        {branches[branch].map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </div>
  );
}

function StaffVoice({ state, saveResponse }: { state: SavedState; saveResponse: (key: string, value: unknown) => void }) {
  const rows = (state.responses['voice:rows'] as { topic: string; score: number }[]) || [
    { topic: 'Schedule load', score: 3 },
    { topic: 'Incident repair', score: 2 },
    { topic: 'Leadership support', score: 4 },
  ];
  const add = () => saveResponse('voice:rows', [...rows, { topic: 'New signal', score: 3 }]);
  return (
    <div className="voice">
      {rows.map((row, index) => (
        <label key={`${row.topic}-${index}`}>
          <input
            value={row.topic}
            onChange={(e) => {
              const next = [...rows];
              next[index] = { ...row, topic: e.target.value };
              saveResponse('voice:rows', next);
            }}
          />
          <input
            type="range"
            min="1"
            max="5"
            value={row.score}
            onChange={(e) => {
              const next = [...rows];
              next[index] = { ...row, score: Number(e.target.value) };
              saveResponse('voice:rows', next);
            }}
          />
          <span style={{ width: `${row.score * 20}%` }}>{row.score}/5</span>
        </label>
      ))}
      <button className="button subtle" onClick={add}>
        <Plus size={18} /> Add signal
      </button>
    </div>
  );
}

function Reflection({ lessonId, prompt, value, onChange }: { lessonId: string; prompt: string; value: string; onChange: (value: string) => void }) {
  return (
    <section className="reflection">
      <div>
        <Save size={18} />
        <h2>Reflection</h2>
      </div>
      <p>{prompt}</p>
      <textarea id={`${lessonId}-reflection`} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Write a few honest lines. Autosaved." />
    </section>
  );
}

function LikertScale({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <div className="likert">
      <span>{label}</span>
      <div>
        {[1, 2, 3, 4, 5].map((score) => (
          <button key={score} className={value === score ? 'selected' : ''} onClick={() => onChange(score)}>
            {score}
          </button>
        ))}
      </div>
    </div>
  );
}

function RadarChart({ scores }: { scores: Record<string, number> }) {
  const data = Object.entries(scores).map(([dimension, score]) => ({ dimension, score }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <RechartsRadarChart data={data}>
        <PolarGrid />
        <PolarAngleAxis dataKey="dimension" />
        <PolarRadiusAxis domain={[0, 5]} />
        <Radar dataKey="score" stroke="#8a5f3d" fill="#c98d55" fillOpacity={0.45} />
      </RechartsRadarChart>
    </ResponsiveContainer>
  );
}

function ProgressRing({ value, label }: { value: number; label: string }) {
  return (
    <div className="progress-ring" style={{ background: `conic-gradient(#8a5f3d ${value * 3.6}deg, #eadfd2 0deg)` }}>
      <div>
        <strong>{value}%</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

function ReportDownload({ state }: { state: SavedState }) {
  return (
    <PDFDownloadLink className="button subtle" document={<CareReportDocument state={state} />} fileName="compass-care-index-report.pdf">
      <Download size={18} /> Download report PDF
    </PDFDownloadLink>
  );
}

const pdfStyles = StyleSheet.create({
  page: { padding: 42, fontFamily: 'Helvetica', color: '#2e241c' },
  title: { fontSize: 28, marginBottom: 10 },
  section: { marginTop: 20 },
  label: { fontSize: 11, color: '#8a5f3d', marginBottom: 6, textTransform: 'uppercase' },
  text: { fontSize: 12, lineHeight: 1.5, marginBottom: 5 },
  score: { fontSize: 14, marginBottom: 7 },
  disclaimer: { fontSize: 10, color: '#485641', marginTop: 20 },
});

function CareReportDocument({ state }: { state: SavedState }) {
  const scores = getCareScores((state.responses['diagnostic:answers'] as Record<number, number>) || {});
  const reflections = Object.entries(state.responses).filter(([key]) => key.endsWith(':reflection'));
  return (
    <Document>
      <Page size="LETTER" style={pdfStyles.page}>
        <Text style={pdfStyles.label}>Compass Learning Platform</Text>
        <Text style={pdfStyles.title}>Care Index Report</Text>
        <Text style={pdfStyles.text}>Completion: {completionPercent(state.completedLessons)}%</Text>
        <View style={pdfStyles.section}>
          <Text style={pdfStyles.label}>Care Index scores</Text>
          {Object.entries(scores).map(([dimension, value]) => (
            <Text key={dimension} style={pdfStyles.score}>
              {dimension}: {value}/5
            </Text>
          ))}
        </View>
        <View style={pdfStyles.section}>
          <Text style={pdfStyles.label}>Reflection highlights</Text>
          {reflections.map(([key, value]) => (
            <Text key={key} style={pdfStyles.text}>
              {String(value || 'No response yet')}
            </Text>
          ))}
        </View>
        <Text style={pdfStyles.disclaimer}>Starting point, not clinical advice.</Text>
      </Page>
    </Document>
  );
}

function getCareScores(answers: Record<number, number>) {
  const scores: Record<string, number[]> = { energy: [], support: [], repair: [], load: [], voice: [] };
  diagnosticQuestions.forEach(([dimension], index) => scores[dimension].push(answers[index] || 3));
  return Object.fromEntries(
    Object.entries(scores).map(([dimension, values]) => [
      dimension,
      Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)),
    ]),
  );
}

function completionPercent(completedLessons: string[]) {
  const total = wellnessModules.flatMap((module) => module.lessons).length;
  return Math.round((completedLessons.length / total) * 100);
}

function CompassMark() {
  return (
    <span className="compass-mark">
      <Gauge size={20} />
    </span>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
