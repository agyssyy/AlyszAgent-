/* ===== Studio v11 — AlyszAgent on the OpenCode provider ===== */
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  /* Provider: OpenCode Free (public endpoint, no key) */
  const PROVIDER = {
    id: 'opencode',
    name: 'OpenCode Free',
    /* Relative /zen/* path: served by server.js or Vercel, both proxy to
       https://opencode.ai (same origin, so no CORS). Opened as a plain file
       it falls back to the public host for the model list only. */
    baseUrl: '',
    headers: { 'x-opencode-client': 'desktop' },
    modelsUrl: '/zen/v1/models'
  };
  const PUBLIC_MODELS_URL = 'https://opencode.ai/zen/v1/models';
  const ZEN_EMBEDDED = ["big-pickle","mimo-v2.6-flash-free","deepseek-v4.1-flash-free","claude-fable-5","jev-1.13","claude-fable-5-1","claude-haiku-4-5","claude-haiku-5-5","claude-opus-4-5","claude-opus-4-6","claude-opus-4-7","claude-opus-4-8","claude-opus-5","claude-opus-5-5","claude-sonnet-4-6","claude-sonnet-5","claude-sonnet-5-5","deepseek-v4.1-flash","deepseek-v4-pro","gemini-3.5-flash","gemini-3.5-flash-lite","gemini-3.6-flash","gemini-3.7-flash","gemini-3.8-flash","gemini-4-argon","glm-5.3","glm-5.3-flash","gpt-5","gpt-5-codex","gpt-5-nano","gpt-5.1","gpt-5.1-codex","gpt-5.1-codex-max","gpt-5.1-codex-mini","gpt-5.2","gpt-5.2-codex","gpt-5.3-codex","gpt-5.3-codex-spark","gpt-5.4","gpt-5.4-mini","gpt-5.4-nano","gpt-5.4-pro","gpt-5.5","gpt-5.5-pro","gpt-5.6-luna","gpt-5.6-sol","gpt-6-astra","gpt-6-sol","gpt-6.1-sol","gpt-6-luna","gpt-5.6-terra","gpt-image-2.5-sunburst","grok-4.5","grok-4.6","grok-4.7","grok-build-0.1","kimi-k3","minimax-m2.5","minimax-m2.7","minimax-m3","muse-spark-1.2","muse-spark-1.3","muse-wonder-1.0","mistral-large-4","qwen3.5-plus","qwen3.6-plus","qwen3.8-flash","qwen3.8-max","gpt-live-1","iceman-free","nemotron-3.5-super-vl-free","jev-1.13-free","nemotron-3.5-lightning-free","muse-ember-1.0","claude-fable-5-2","gemini-4-carbon","gemini-decision-1","gpt-6-luna-decision","gemini-4-hydrogen","gemini-nano-banana-2.1","hy4-flash-free","grok-imagine-image-2.0","gpt-6.2-sol","gpt-6.2-astra","gemini-4-neon","seedance-2.5","text-embedding-3-small","text-embedding-3-large","gemini-embedding-001","gemini-embedding-2","codestral-embed","mistral-embed","qwen3-embedding-8b","bge-m3","cohere-embed-v5-fast","cohere-embed-v5-pro","voyage-4","voyage-code-4","gemini-omni-1.2-flash","gpt-live-1.1","jev-1.14","grok-imagine-video-1.5","grok-imagine-video-1.5-lite","kimi-k3.1-pro","gpt-transcribe","grok-voice-transcribe-2.0","seaglass-alpha-free","subq-savant-1.4-free","deepseek-v4.1-flash-ultra-fast","amazon-ergo-1.0","qwen3.8-omni-flash","muse-ember-1.1-free","flint-v1.1-free","seedance-2.5-flash","veo-3.1","veo-3.1-fast","gemini-nano-banana-3"];
  const ZEN_FALLBACK = 'deepseek-v4.1-flash-free';
  let ZEN_MODELS = ZEN_EMBEDDED.slice();
  const state = { model: ZEN_FALLBACK };
  try {
    const saved = JSON.parse(sessionStorage.getItem('alysz:model') || 'null');
    if (saved && saved.model) state.model = saved.model;
  } catch (e) {}

  /* Model discovery: same public list the desktop client reads. */
  fetch(PROVIDER.modelsUrl, { cache: 'no-store' })
    .catch(() => fetch(PUBLIC_MODELS_URL, { cache: 'no-store' }))
    .then(r => r.ok ? r.json() : Promise.reject(new Error(r.status)))
    .then(d => {
      const list = (Array.isArray(d) ? d : (d && (d.data || d.models)) || [])
        .map(m => typeof m === 'string' ? m : m && (m.id || m.name))
        .filter(Boolean);
      if (list.length) {
        ZEN_MODELS = list;
        if (!ZEN_MODELS.includes(state.model)) state.model = ZEN_MODELS[0] || ZEN_FALLBACK;
        syncModelLabel();
      }
    })
    .catch(() => {});

  /* --- request shape: open-sse/executors/opencode.js --------------------- */
  function zenHeaders() {
    return {
      'Content-Type': 'application/json',
      ...PROVIDER.headers,
      'Authorization': 'Bearer public',
      'Accept': 'text/event-stream'
    };
  }
  function prepareZen(messages) {
    return {
      url: PROVIDER.baseUrl + '/zen/v1/chat/completions',
      headers: zenHeaders(),
      payload: { model: state.model, stream: true, messages: messages.slice() }
    };
  }

  /* --- chat ------------------------------------------------------------- */
  const msgs = $('stMsgs');
  const convo = [];
  let busy = false, ctrl = null;

  function addMsg(who) {
    const wrap = document.createElement('div');
    wrap.className = 'st-msg ' + who;
    wrap.innerHTML = `<div class="st-ava" aria-hidden="true">${who === 'user' ? 'A' : '✦'}</div>
      <div><div class="st-meta">${who === 'user' ? 'you' : esc(state.model + ' · OpenCode Free')}</div><div class="st-bub"></div></div>`;
    msgs.appendChild(wrap);
    msgs.scrollTop = msgs.scrollHeight;
    return { bubble: wrap.querySelector('.st-bub'), meta: wrap.querySelector('.st-meta') };
  }

  function renderLite(text) {
    const parts = String(text).split(/```/);
    let out = '';
    parts.forEach((part, i) => {
      if (i % 2 === 1) {
        const bodyPart = part.replace(/^[a-zA-Z0-9+.-]*\n/, '');
        out += '<pre>' + esc(bodyPart.replace(/\n$/, '')) + '</pre>';
      } else {
        out += esc(part)
          .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
          .replace(/`([^`]+)`/g, '<code>$1</code>')
          .replace(/\n/g, '<br>');
      }
    });
    return out;
  }

  async function send() {
    if (busy) { ctrl?.abort(); return; }
    const input = $('stInput');
    const message = input.value.trim();
    if (!message) return;
    input.value = ''; autosize();

    addMsg('user').bubble.textContent = message;
    convo.push({ role: 'user', content: message });
    const node = addMsg('bot');
    node.bubble.innerHTML = '<span class="typing" aria-label="typing"><i></i><i></i><i></i></span>';
    busy = true; $('stSend').textContent = 'Stop';
    ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 180000);

    let text = '';
    try {
      const live = prepareZen(convo);
      const bodyText = JSON.stringify(live.payload);
      let res, attempts = 0;
      for (;;) {
        try {
          res = await fetch(live.url, { method: 'POST', headers: live.headers, body: bodyText, signal: ctrl.signal });
        } catch (net) {
          if (net.name === 'AbortError' || attempts >= 2) throw net;
          attempts++;
          node.bubble.innerHTML = `<span class="typing" aria-label="retrying"><i></i><i></i><i></i></span><p style="font-size:11px;color:var(--muted);margin-top:8px">no reply yet, retrying ${attempts}/2…</p>`;
          await new Promise(r => setTimeout(r, 2500));
          live.headers = zenHeaders();
          continue;
        }
        if (res.status === 502 || res.status === 503 || res.status === 504) {
          if (attempts >= 2) break;
          attempts++;
          node.bubble.innerHTML = `<span class="typing" aria-label="retrying"><i></i><i></i><i></i></span><p style="font-size:11px;color:var(--muted);margin-top:8px">upstream busy, retrying ${attempts}/2…</p>`;
          await new Promise(r => setTimeout(r, 3000));
          live.headers = zenHeaders();
          continue;
        }
        break;
      }

      if (!res.ok) {
        const raw = await res.text().catch(() => '');
        let msg = 'HTTP ' + res.status + ': ' + raw.slice(0, 400);
        try { const j = JSON.parse(raw); if (j.error) msg = (typeof j.error === 'string' ? j.error : j.error.message) || msg; } catch (e) {}
        const up = (res.status === 502 || res.status === 503 || res.status === 504) ? '<p style="font-size:11px;line-height:1.6;color:var(--muted)">The endpoint answered but the upstream provider failed. Try again in a moment.</p>' : '';
        node.bubble.innerHTML = `<p><b>OpenCode returned ${res.status}.</b></p><pre style="white-space:pre-wrap">${esc(msg)}</pre>${up}`;
        convo.pop();
        return;
      }

      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let idx;
        while ((idx = buf.indexOf('\n')) !== -1) {
          const line = buf.slice(0, idx).trim();
          buf = buf.slice(idx + 1);
          if (!line.startsWith('data:')) continue;
          const payloadText = line.slice(5).trim();
          if (!payloadText || payloadText === '[DONE]') continue;
          let chunk;
          try { chunk = JSON.parse(payloadText); } catch (e) { continue; }
          if (chunk.error) throw new Error((chunk.error.message || JSON.stringify(chunk.error)).slice(0, 300));
          const ch = Array.isArray(chunk.choices) && chunk.choices[0];
          if (!ch) continue;
          const d = ch.delta || {};
          if (typeof d.content === 'string' && d.content) {
            text += d.content;
            node.bubble.textContent = text;
            msgs.scrollTop = msgs.scrollHeight;
          }
        }
      }
      node.bubble.innerHTML = renderLite(text.trim() || '(empty stream)');
      if (text.trim()) convo.push({ role: 'assistant', content: text.trim() }); else convo.pop();
    } catch (e) {
      if (e.name === 'AbortError') {
        node.bubble.innerHTML = renderLite(text.trim()) + '<p style="font-size:12px;color:var(--muted)">stopped.</p>';
        if (text.trim()) convo.push({ role: 'assistant', content: text.trim() }); else convo.pop();
      } else if (e instanceof TypeError || /fetch|load failed|network|blocked|refused/i.test(e.message || '')) {
        node.bubble.innerHTML = `<p><b>Request blocked by the browser.</b></p><p>opencode.ai answers without CORS headers, so a standalone file cannot read the reply. This build must be served with a proxy, or the provider must change.</p>`;
        convo.pop();
      } else {
        node.bubble.innerHTML = `<p><b>Request failed.</b></p><p>${esc(e.message)}</p>`;
        convo.pop();
      }
    } finally {
      clearTimeout(timer); ctrl = null; busy = false; $('stSend').textContent = 'Send'; input.focus();
    }
  }

  function autosize() {
    const t = $('stInput');
    t.style.height = 'auto';
    t.style.height = Math.min(120, t.scrollHeight) + 'px';
  }

  /* --- model picker ------------------------------------------------------ */
  const picker = $('stPicker');
  const modelBtn = $('stModelBtn');
  const modelName = $('stModelName');
  document.body.appendChild(picker);

  function renderPicker() {
    const row = (model, tag) => {
      const active = state.model === model;
      return `<button type="button" role="option" aria-selected="${active}" data-m="${model}" class="${active ? 'on' : ''}">
        <span>${esc(model)}</span><span class="tag">${tag}</span></button>`;
    };
    picker.innerHTML = `<p class="grp">OpenCode Free <span class="ok">no key</span></p>${ZEN_MODELS.map(m => row(m, 'free')).join('')}
      `;
  }
  function syncModelLabel() {
    modelName.textContent = state.model;
    modelBtn.title = 'Active model: ' + state.model + ' (OpenCode Free)';
    renderPicker();
  }
  function pick(model) {
    state.model = model || ZEN_MODELS[0] || ZEN_FALLBACK;
    try { sessionStorage.setItem('alysz:model', JSON.stringify(state)); } catch (e) {}
    syncModelLabel();
    closePicker();
  }
  function openPicker() {
    renderPicker();
    picker.hidden = false;
    modelBtn.setAttribute('aria-expanded', 'true');
    const r = modelBtn.getBoundingClientRect();
    const w = Math.min(340, window.innerWidth - 24);
    picker.style.width = w + 'px';
    picker.style.left = Math.max(12, Math.min(r.right - w, window.innerWidth - w - 12)) + 'px';
    picker.style.top = (r.bottom + 7) + 'px';
    const room = window.innerHeight - r.bottom - 19;
    picker.style.maxHeight = Math.max(180, Math.min(460, room)) + 'px';
    picker.style.display = 'block';
  }
  function closePicker() { picker.hidden = true; picker.style.display = ''; modelBtn.setAttribute('aria-expanded', 'false'); }
  modelBtn.addEventListener('click', e => { e.stopPropagation(); picker.hidden ? openPicker() : closePicker(); });
  picker.addEventListener('click', e => {
    const btn = e.target.closest('button[data-m]');
    if (!btn) return;
    const model = btn.dataset.m;
    pick(model);
  });
  document.addEventListener('click', e => { if (!picker.hidden && !e.target.closest('.st-modelwrap') && !e.target.closest('#stPicker')) closePicker(); });
  window.addEventListener('resize', () => { if (!picker.hidden) closePicker(); });

  /* --- status ------------------------------------------------------------ */
  $('stDemo').textContent = 'OpenCode Free · public endpoint';

  /* --- wired ------------------------------------------------------------- */
  $('stForm').addEventListener('submit', e => { e.preventDefault(); send(); });
  $('stInput').addEventListener('input', autosize);
  $('stInput').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  });

  const root = $('studio');
  let lastFocus = null;
  function open() {
    if (!root.hidden) return;
    lastFocus = document.activeElement;
    root.hidden = false;
    document.body.style.overflow = 'hidden';
    try { history.replaceState(null, '', '#studio'); } catch (err) { location.hash = 'studio'; }
    setTimeout(() => $('stInput').focus(), 80);
  }
  function close() {
    if (root.hidden) return;
    root.hidden = true;
    document.body.style.overflow = '';
    try { history.replaceState(null, '', '#top'); } catch (err) {}
    lastFocus?.focus?.();
  }
  document.querySelectorAll('[data-studio]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); e.stopImmediatePropagation(); open();
  }));
  document.querySelectorAll('[data-studio-close]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); close(); }));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || root.hidden) return;
    if (!picker.hidden) { closePicker(); return; }
    close();
  });

  syncModelLabel();
  addMsg('bot').bubble.innerHTML = `AlyszAgent runs on the <b>OpenCode Free</b> provider (no key needed). Pick a model with the button above the chat.`;
  addMsg('bot').bubble.innerHTML = `Say hi, ask for code, or ask for a plan.`;

  if (location.hash === '#studio') open();
  window.addEventListener('hashchange', () => {
    if (location.hash === '#studio') open(); else if (!root.hidden) close();
  });
})();
