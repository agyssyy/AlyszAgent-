(() => {
'use strict';
const $ = id => document.getElementById(id);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const wait = ms => new Promise(r => setTimeout(r, ms));

/* smooth scroll */
let lenis = null;
if (!reduceMotion && window.Lenis) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}
const scrollTo = el => lenis ? lenis.scrollTo(el, { offset: -70 }) : el.scrollIntoView({ behavior: 'smooth' });

/* reveals */
const revealIO = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); }
}), { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => revealIO.observe(el));

/* nav */
const nav = $('nav');
const onScroll = () => nav.classList.toggle('scrolled', scrollY > 30);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* typing headline */
const phrases = ['AlyszAgent codes while you ship ideas.', 'Plan. Write. Test. Ship.', 'Your codebase, on autopilot.'];
const typedEl = $('typed');
let typeTimer = null;
if (reduceMotion) {
  typedEl.textContent = phrases[0];
} else {
  let pi = 0, ci = 0, del = false;
  function typeLoop() {
    const t = phrases[pi];
    if (!del) {
      ci++;
      typedEl.textContent = t.slice(0, ci);
      if (ci === t.length) { del = true; typeTimer = setTimeout(typeLoop, 2600); return; }
      typeTimer = setTimeout(typeLoop, 55);
      return;
    }
    ci--;
    typedEl.textContent = t.slice(0, ci);
    if (ci === 0) {
      del = false;
      pi = (pi + 1) % phrases.length;
      typeTimer = setTimeout(typeLoop, 500);
      return;
    }
    typeTimer = setTimeout(typeLoop, 26);
  }
  typeTimer = setTimeout(typeLoop, 400);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { clearTimeout(typeTimer); typeTimer = null; }
    else if (!typeTimer) typeLoop();
  });
}

/* agent loop */
const CODE = [
  ['com','# Token-bucket rate limiter with Redis backing.\n'],
  ['kw','import'],['',' time\n'],['kw','import'],['',' redis\n\n'],
  ['kw','class'],['',' '],['fn','RateLimiter'],['',':\n    '],
  ['kw','def'],['',' '],['fn','__init__'],['','(self, r, rate=100, burst=10):\n        self.redis = r\n        self.rate = rate\n        self.burst = burst\n\n    '],
  ['kw','def'],['',' '],['fn','allow'],['','(self, key):\n        now = time.monotonic()\n        tokens, ts = self._state(key)\n        tokens = '],
  ['kw','min'],['','(self.burst, tokens + (now - ts) * self.rate)\n        '],
  ['kw','if'],['',' tokens < '],['num','1'],['',':\n            '],
  ['kw','return False'],['','\n        self._save(key, tokens - 1, now)\n        '],
  ['kw','return True'],['','\n']
];

const DEMOS = {
  python: {
    file: 'limiter.py', testFile: 'test_limiter.py', test: 'pytest -q', code: CODE,
    tests: '<span class="com"># Unit tests for RateLimiter</span>\n<span class="kw">def</span> <span class="fn">test_burst</span>():\n    <span class="kw">assert</span> rl.allow(<span class="str">"ip:1"</span>)\n\n<span class="kw">def</span> <span class="fn">test_refill</span>():\n    <span class="kw">assert not</span> rl.allow(<span class="str">"ip:2"</span>)\n'
  },
  javascript: {
    file: 'limiter.js', testFile: 'limiter.test.js', test: 'npm test',
    code: [
      ['com','// Token-bucket rate limiter with Redis backing.\n'],
      ['kw','export class'],['',' '],['fn','RateLimiter'],['',' {\n  '],
      ['fn','constructor'],['','(redis, rate = 100, burst = 10) {\n    this.redis = redis\n    this.rate = rate\n    this.burst = burst\n  }\n\n  '],
      ['kw','async'],['',' '],['fn','allow'],['','(key) {\n    const { tokens, ts } = '],['kw','await'],['',' this.state(key)\n    const refilled = '],
      ['kw','Math.min'],['','(this.burst, tokens + (Date.now() - ts) / 1000 * this.rate)\n    '],
      ['kw','if'],['',' (refilled < '],['num','1'],['',') '],['kw','return false'],['','\n    '],['kw','await'],['',' this.save(key, refilled - 1)\n    '],['kw','return true'],['','\n  }\n}\n']
    ],
    tests: '<span class="com">// limiter.test.js</span>\n<span class="kw">test</span>(<span class="str">"burst"</span>, <span class="kw">async</span> () => {\n  <span class="kw">expect</span>(<span class="kw">await</span> rl.allow(<span class="str">"ip:1"</span>)).toBe(<span class="kw">true</span>)\n})\n'
  },
  typescript: {
    file: 'limiter.ts', testFile: 'limiter.test.ts', test: 'npx vitest run',
    code: [
      ['com','// Token-bucket rate limiter with Redis backing.\n'],
      ['kw','export class'],['',' '],['fn','RateLimiter'],['',' {\n  '],
      ['kw','constructor'],['','(private redis: Redis, private rate = 100, private burst = 10) {}\n\n  '],
      ['kw','async'],['',' '],['fn','allow'],[''],['','(key: string): Promise<boolean> {\n    const { tokens, ts } = '],['kw','await'],['',' this.state(key)\n    const refilled = '],
      ['kw','Math.min'],['','(this.burst, tokens + (Date.now() - ts) / 1000 * this.rate)\n    '],
      ['kw','if'],['',' (refilled < '],['num','1'],['',') '],['kw','return false'],['','\n    '],['kw','await'],['',' this.save(key, refilled - 1)\n    '],['kw','return true'],['','\n  }\n}\n']
    ],
    tests: '<span class="com">// limiter.test.ts</span>\n<span class="kw">it</span>(<span class="str">"allows a burst"</span>, <span class="kw">async</span> () => {\n  <span class="kw">expect</span>(<span class="kw">await</span> rl.allow(<span class="str">"ip:1"</span>)).toBe(<span class="kw">true</span>)\n})\n'
  },
  go: {
    file: 'limiter.go', testFile: 'limiter_test.go', test: 'go test ./...',
    code: [
      ['com','// Token-bucket rate limiter with Redis backing.\n'],
      ['kw','package'],['',' limiter\n\n'],
      ['kw','type'],['',' '],['fn','RateLimiter'],['',' '],['kw','struct'],['',' {\n    redis *redis.Client\n    rate  float64\n    burst float64\n}\n\n'],
      ['kw','func'],['',' (r *'],['fn','RateLimiter'],['',').'],['fn','Allow'],['','(ctx context.Context, key string) (bool, error) {\n    tokens, ts, err := r.state(ctx, key)\n    '],
      ['kw','if'],['',' err != '],['kw','nil'],['',' { '],['kw','return false'],['',', err }\n    refilled := '],
      ['fn','math.Min'],['','(r.burst, tokens+time.Since(ts).Seconds()*r.rate)\n    '],
      ['kw','if'],['',' refilled < '],['num','1'],['',' { '],['kw','return false'],['',', '],['kw','nil'],['',' }\n    '],['kw','return true'],['',' , r.save(ctx, key, refilled-1)\n}\n']
    ],
    tests: '<span class="com">// limiter_test.go</span>\n<span class="kw">func</span> <span class="fn">TestBurst</span>(t *testing.T) {\n    ok, _ := rl.Allow(ctx, <span class="str">"ip:1"</span>)\n    <span class="kw">if</span> !ok { t.Fatal(<span class="str">"expected allow"</span>) }\n}\n'
  },
  rust: {
    file: 'limiter.rs', testFile: 'limiter_test.rs', test: 'cargo test',
    code: [
      ['com','// Token-bucket rate limiter with Redis backing.\n'],
      ['kw','pub struct'],['',' '],['fn','RateLimiter'],['',' {\n    redis: Client,\n    rate: f64,\n    burst: f64,\n}\n\n'],
      ['kw','impl'],['',' '],['fn','RateLimiter'],['',' {\n    '],['kw','pub async fn'],['',' '],['fn','allow'],['','(&self, key: &str) -> Result<bool> {\n        let (tokens, ts) = self.state(key).await?;\n        let refilled = '],
      ['fn','self.burst.min'],['','(tokens + (now() - ts) * self.rate);\n        '],
      ['kw','if'],['',' refilled < '],['num','1.0'],['',' { '],['kw','return Ok(false)'],['','; }\n        self.save(key, refilled - '],['num','1.0'],['',').await?;\n        '],['kw','Ok(true)'],['','\n    }\n}\n']
    ],
    tests: '<span class="com">// tests/limiter.rs</span>\n<span class="kw">#[tokio::test]</span>\n<span class="kw">async fn</span> <span class="fn">burst</span>() {\n    <span class="kw">assert!</span>(rl.allow(<span class="str">"ip:1"</span>).await.unwrap());\n}\n'
  },
  sql: {
    file: 'rate_limit.sql', testFile: 'rate_limit_test.sql', test: 'psql -f test.sql',
    code: [
      ['com','-- Token-bucket rate limiter in Postgres\n'],
      ['kw','CREATE TABLE'],['',' rate_limits (\n  key        TEXT '],['kw','PRIMARY KEY'],['',' ,\n  tokens     NUMERIC '],['kw','NOT NULL'],['',' ,\n  updated_at TIMESTAMPTZ '],['kw','NOT NULL'],['',' '],['kw','DEFAULT'],['',' now()\n);\n\n'],
      ['kw','CREATE OR REPLACE FUNCTION'],['',' '],['fn','allow_request'],['','(k TEXT, rate NUMERIC, burst NUMERIC) '],['kw','RETURNS'],['',' BOOLEAN '],['kw','AS'],['',' $$\n  '],['kw','UPDATE'],['',' rate_limits\n  '],['kw','SET'],['',' tokens = LEAST(burst, tokens + rate), updated_at = now()\n  '],['kw','WHERE'],['',' key = k\n  '],['kw','RETURNING'],['',' tokens >= '],['num','1'],['',';\n$$ '],['kw','LANGUAGE'],['',' sql;\n']
    ],
    tests: '<span class="com">-- rate_limit_test.sql</span>\n<span class="kw">SELECT</span> allow_request(<span class="str">\'ip:1\'</span>, 100, 10);\n<span class="kw">SELECT</span> count(*) <span class="kw">FROM</span> rate_limits;\n'
  }
};

let lang = 'python';
const demo = () => DEMOS[lang] || DEMOS.python;

const PLAN = ['Inspect repo structure and existing tests','Add token-bucket limiter in src/limiter.py','Write unit tests for burst and refill','Run pytest and fix failures','Summarize diff for review'];
const TERM = [
  ['cmd','$ alysz run "add a token-bucket rate limiter"'],
  ['dim','Reading repository… 14 files, 3 test suites found.'],
  ['cmd','Writing src/limiter.py (+38 lines)'],
  ['cmd','Writing tests/test_limiter.py (+24 lines)'],
  ['dim','$ pytest -q'],
  ['ok','6 passed in 0.42s — all green'],
  ['ok','✓ Commit staged: "feat: token-bucket rate limiter"']
];
const codeEl = document.querySelector('#codePane code');
const codePane = $('codePane'), termEl = $('termOut'), planEl = $('planList');
const badge = $('agentBadge'), tabName = $('editorTabName');
const ftLimiter = $('ftLimiter'), ftTest = $('ftTest');
let running = false, stopped = false;

function buildPlan() {
  planEl.innerHTML = '';
  PLAN.forEach(p => { const li = document.createElement('li'); li.textContent = p; planEl.appendChild(li); });
}
function switchFile(name, active) {
  ftLimiter.classList.toggle('active', active === ftLimiter);
  ftTest.classList.toggle('active', active === ftTest);
  tabName.textContent = name;
}
function term(cls, s) {
  termEl.insertAdjacentHTML('beforeend', '<span class="' + cls + '">' + esc(s) + '</span>\n');
  termEl.scrollTop = termEl.scrollHeight;
}
async function typeCode() {
  for (const [cls, txt = ''] of demo().code) {
    codeEl.insertAdjacentHTML('beforeend', cls ? '<span class="' + cls + '">' + esc(txt) + '</span>' : esc(txt));
    codePane.scrollTop = codePane.scrollHeight;
    await wait(cls === 'com' ? 220 : 28);
    if (stopped) return;
  }
}
async function agentLoop() {
  if (running) return;
  running = true;
  while (!stopped) {
    codeEl.innerHTML = ''; termEl.innerHTML = '';
    badge.textContent = 'working…'; badge.classList.add('live');
    buildPlan(); switchFile(demo().file, ftLimiter);
    await wait(800); if (stopped) break;

    const items = [...planEl.children];
    for (let i = 0; i < items.length; i++) {
      items[i].classList.add('current');
      await wait(i === 0 ? 1000 : 700); if (stopped) break;
      items[i].classList.remove('current');
      items[i].classList.add('done');
    }
    if (stopped) break;

    term(...TERM[0]); await wait(700); if (stopped) break;
    term(...TERM[1]); await wait(450); if (stopped) break;
    await typeCode(); if (stopped) break;
    term('cmd', 'Writing ' + demo().file + ' (+38 lines)'); await wait(400); if (stopped) break;

    switchFile(demo().testFile, ftTest);
    codeEl.innerHTML = demo().tests;
    codePane.scrollTop = codePane.scrollHeight;
    term('cmd', 'Writing ' + demo().testFile + ' (+24 lines)'); await wait(1000); if (stopped) break;

    switchFile(demo().file, ftLimiter);
    term('dim', '$ ' + demo().test); await wait(800); if (stopped) break;
    term(...TERM[5]); await wait(600); if (stopped) break;
    term(...TERM[6]);
    badge.textContent = 'done ✓'; badge.classList.remove('live');
    await wait(4200);
  }
  running = false;
}
const demoEl = $('demo');
const demoIO = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { stopped = false; if (!running) agentLoop(); }
  else stopped = true;
}), { threshold: 0.15 });
demoIO.observe(demoEl);

/* language picker */
const langPick = $('langPick');
langPick.addEventListener('change', () => {
  lang = langPick.value;
  stopped = true;
  const restart = () => {
    if (running) return setTimeout(restart, 150);
    stopped = false;
    agentLoop();
  };
  setTimeout(restart, 150);
});
document.addEventListener('visibilitychange', () => {
  stopped = document.hidden;
  if (!document.hidden && !running) agentLoop();
});

/* marquee */
const langs = ['Python','TypeScript','Go','Rust','Ruby','Java','C#','PHP','Shell','Dart','Kotlin','Elixir'];
const track = $('marqueeTrack');
const groupHtml = '<div class="m-group">' + langs.map(l => '<span>' + l + '</span>').join('') + '</div>';
track.innerHTML = groupHtml + groupHtml;
if (reduceMotion) track.style.animation = 'none';

/* waitlist */
const form = $('waitlistForm'), email = $('waitlistEmail'), formMsg = $('formMsg');
form.addEventListener('submit', e => {
  e.preventDefault();
  const v = email.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
    formMsg.style.color = '#FFB4AE';
    formMsg.textContent = 'Please enter a valid email address.';
    email.focus();
    return;
  }
  formMsg.style.color = '';
  formMsg.textContent = '✓ You are on the list (demo — nothing was sent).';
  form.reset();
});

/* docs */
const DOCS = [
  { t:'Introduction', b:'<p>AlyszAgent is an autonomous coding agent in a single workspace: plan on the left, editor in the middle, terminal on the right. You describe an outcome; the agent produces a reviewed diff.</p><h2>What it is</h2><p>A task runner for your repository. It reads context, writes code, runs your tests, and iterates until they pass.</p><h2>What it is not</h2><p>Not autocomplete, not a chatbot wrapper. It never merges anything without your review.</p>' },
  { t:'Quick Start', b:'<p>Three steps to your first agent run:</p><h2>1. Connect a repo</h2><p>Point AlyszAgent at a Git URL, or install the CLI with <code>npm i alysz-cli</code>.</p><h2>2. Describe a task</h2><p>Plain language works: "add pagination to the users endpoint and cover it with tests".</p><h2>3. Review the diff</h2><p>Approve, request changes, or ask follow-ups. Context is kept across turns.</p>' },
  { t:'Core Concepts', b:'<h2>Task</h2><p>The unit of work: a description plus the repo it runs against.</p><h2>Plan</h2><p>Every task expands into an explicit checklist before any file is touched. Edit or reject plans freely.</p><h2>Loop</h2><p>Write → run tests → fix. Repeats until the suite is green or the step budget is hit.</p><h2>Diff</h2><p>The deliverable: a line-by-line change set with a plain-English summary.</p>' },
  { t:'Configuration', b:'<h2>Project file</h2><p>Drop an <code>alysz.json</code> in the repo root:</p><p><code>{ "test": "npm test", "maxSteps": 40 }</code></p><h2>Key options</h2><p><code>test</code> — the verify command.<br/><code>maxSteps</code> — loop budget (default 40).<br/><code>protected</code> — read-only globs.</p>' },
  { t:'FAQ', b:'<h2>Does it push to main?</h2><p>Never by default. It stages commits and waits for review.</p><h2>Which model powers it?</h2><p>Configurable. The demo on this page is a simulation — no model is involved.</p><h2>Is my code sent anywhere?</h2><p>Only to your configured backend, over TLS, per task. Protected globs are excluded.</p><h2>Can I interrupt a run?</h2><p>Yes — any keystroke in the terminal pauses the loop.</p>' }
];
const docs = $('docs'), backdrop = $('docsBackdrop'), sidebar = $('docsSidebar'), page = $('docsPage'), search = $('docsSearch');
let di = 0, lastFocus = null;

function renderDocs() {
  page.innerHTML = '<h1>' + DOCS[di].t + '</h1>' + DOCS[di].b;
  page.scrollTop = 0;
  const f = search.value.trim().toLowerCase();
  sidebar.innerHTML = '';
  let shown = 0;
  DOCS.forEach((d, i) => {
    if (f && !(d.t + ' ' + d.b).toLowerCase().includes(f)) return;
    shown++;
    const b = document.createElement('button');
    b.className = 'docs-nav-item' + (i === di ? ' active' : '');
    b.type = 'button';
    b.textContent = d.t;
    b.onclick = () => { di = i; renderDocs(); };
    sidebar.appendChild(b);
  });
  if (!shown) {
    const n = document.createElement('p');
    n.className = 'empty-note';
    n.textContent = 'No pages match.';
    sidebar.appendChild(n);
  }
}
function openDocs() {
  lastFocus = document.activeElement;
  docs.hidden = false; backdrop.hidden = false;
  search.value = ''; renderDocs(); search.focus();
}
function closeDocs() {
  docs.hidden = true; backdrop.hidden = true;
  if (lastFocus) lastFocus.focus();
}
$('docsLink').addEventListener('click', e => { e.preventDefault(); openDocs(); });
$('docsClose').addEventListener('click', closeDocs);
backdrop.addEventListener('click', closeDocs);
addEventListener('keydown', e => { if (e.key === 'Escape' && !docs.hidden) closeDocs(); });
search.addEventListener('input', renderDocs);
$('docsPrev').addEventListener('click', () => { di = (di - 1 + DOCS.length) % DOCS.length; renderDocs(); });
$('docsNext').addEventListener('click', () => { di = (di + 1) % DOCS.length; renderDocs(); });

/* anchor scroll */
document.querySelectorAll('a[href^="#"]:not(#docsLink):not([data-studio])').forEach(a => {
  a.addEventListener('click', e => {
    const t = document.querySelector(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault(); scrollTo(t);
  });
});

/* gsap entrance for the window only (cards use their own reveal) */
if (window.gsap && !reduceMotion) {
  gsap.from('.macos', { opacity: 0, y: 50, rotateX: 7, transformOrigin: '50% 100%', duration: 1, ease: 'power3.out', delay: .15 });
}
})();
