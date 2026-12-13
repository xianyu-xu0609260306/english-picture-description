/* PictureSpeak English — 英语看图说话
 * 纯前端实现：离线句型模板 + 可选 AI 视觉 API
 * 所有图片与 API Key 均只保存在用户浏览器本地。
 */

(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const STORE_KEY = 'picturespeak.settings.v1';
  const HISTORY_KEY = 'picturespeak.history.v1';

  /* ---------------- 示例场景数据 ---------------- */
  const SAMPLES = {
    park: {
      title: 'In the park',
      src: 'assets/sample-park.svg',
      data: {
        people: 'two children and a dog',
        place: 'a green park',
        actions: 'running on the grass and throwing a red ball',
        objects: 'a red ball, a wooden bench and tall trees',
        weather: 'sunny and warm',
        time: 'on a Saturday morning'
      },
      words: [
        { word: 'grass', pos: 'n.', meaning: '草地' },
        { word: 'throw', pos: 'v.', meaning: '扔，投掷' },
        { word: 'bench', pos: 'n.', meaning: '长椅' },
        { word: 'sunny', pos: 'adj.', meaning: '晴朗的' },
        { word: 'child (children)', pos: 'n.', meaning: '孩子（复数 children）' }
      ],
      qa: [
        { q: 'Where are the children?', a: 'They are in a green park.' },
        { q: 'What are they doing?', a: 'They are running and throwing a ball.' },
        { q: 'How is the weather?', a: 'It is sunny and warm.' }
      ]
    },
    kitchen: {
      title: 'In the kitchen',
      src: 'assets/sample-kitchen.svg',
      data: {
        people: 'a mother and her little son',
        place: 'a bright kitchen',
        actions: 'making breakfast and pouring milk into a glass',
        objects: 'bread, a glass of milk, a blue bowl and a small table',
        weather: 'warm and bright',
        time: 'at seven o’clock in the morning'
      },
      words: [
        { word: 'breakfast', pos: 'n.', meaning: '早餐' },
        { word: 'pour', pos: 'v.', meaning: '倒（液体）' },
        { word: 'bowl', pos: 'n.', meaning: '碗' },
        { word: 'bright', pos: 'adj.', meaning: '明亮的' },
        { word: 'together', pos: 'adv.', meaning: '一起' }
      ],
      qa: [
        { q: 'Who is in the kitchen?', a: 'A mother and her little son are in the kitchen.' },
        { q: 'What are they making?', a: 'They are making breakfast.' },
        { q: 'What can you see on the table?', a: 'I can see bread and a glass of milk.' }
      ]
    },
    classroom: {
      title: 'In class',
      src: 'assets/sample-classroom.svg',
      data: {
        people: 'a teacher and four students',
        place: 'a classroom',
        actions: 'writing on the board and listening carefully',
        objects: 'books, pencils, desks and a whiteboard',
        weather: 'cloudy outside',
        time: 'during an English lesson'
      },
      words: [
        { word: 'student', pos: 'n.', meaning: '学生' },
        { word: 'whiteboard', pos: 'n.', meaning: '白板' },
        { word: 'carefully', pos: 'adv.', meaning: '认真地' },
        { word: 'lesson', pos: 'n.', meaning: '课程' },
        { word: 'answer', pos: 'v./n.', meaning: '回答；答案' }
      ],
      qa: [
        { q: 'How many students can you see?', a: 'I can see four students.' },
        { q: 'What is the teacher doing?', a: 'She is writing on the board.' },
        { q: 'What are the students doing?', a: 'They are listening carefully.' }
      ]
    }
  };

  /* ---------------- 状态 ---------------- */
  let current = {
    src: SAMPLES.park.src,
    title: SAMPLES.park.title,
    sampleId: 'park',
    dataUrl: null
  };
  let result = null;

  /* ---------------- 工具函数 ---------------- */
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function stripPlace(text) {
    return String(text || '').replace(/^\s*(in|at|on|inside)\s+(a|an|the)?\s*/i, '').trim();
  }

  function toGerund(text) {
    const s = String(text || '').trim();
    if (!s) return '';
    if (/\bing\b/i.test(s)) return s;
    const first = s.split(/\s+/)[0];
    let g = first;
    if (/e$/i.test(first)) g = first.slice(0, -1) + 'ing';
    else if (/[^aeiou]y$/i.test(first)) g = first + 'ing';
    else g = first + 'ing';
    return g + s.slice(first.length);
  }

  function firstItem(text) {
    return String(text || '').split(/,| and /)[0].trim();
  }

  function focusOn() {
    return $$('input[name="focus"]:checked').map((el) => el.value);
  }

  function levelText(level) {
    return { A1: 'A1 Beginner', A2: 'A2 Elementary', B1: 'B1 Intermediate', B2: 'B2 Upper-Intermediate' }[level] || level;
  }

  /* ---------------- 离线句型生成 ---------------- */
  function buildOffline(level, d) {
    const f = focusOn();
    const place = stripPlace(d.place) || 'a nice place';
    const people = d.people || 'some people';
    const actions = toGerund(d.actions) || 'enjoying the moment';
    const objects = d.objects || 'many interesting things';
    const weather = d.weather || 'nice';
    const time = d.time || 'a lovely day';
    const S = [];

    if (level === 'A1') {
      S.push('This is a picture of ' + place + '.');
      if (f.includes('people')) S.push('I can see ' + people + '.');
      if (f.includes('actions')) S.push('They are ' + actions + '.');
      if (f.includes('objects')) S.push('I can see ' + objects + '.');
      if (f.includes('weather')) S.push('It is ' + weather + '.');
      if (f.includes('time')) S.push('It is ' + time + '.');
      S.push('I like this picture very much.');
    } else if (level === 'A2') {
      S.push('In this picture, I can see ' + people + ' in ' + place + '.');
      if (f.includes('actions')) S.push('They are ' + actions + ', and they look very happy.');
      if (f.includes('objects')) S.push('There are many things here, such as ' + objects + '.');
      if (f.includes('weather')) S.push('The weather is ' + weather + ', so it is a good day to go out.');
      if (f.includes('time')) S.push('It is ' + time + '.');
      S.push('I think this is a happy and warm moment.');
    } else if (level === 'B1') {
      S.push('The picture shows ' + people + ' in ' + place + '.');
      if (f.includes('time')) S.push('It was probably ' + time + ' when the photo was taken.');
      if (f.includes('actions')) S.push('At the moment, they are ' + actions + '.');
      if (f.includes('objects')) S.push('We can also notice ' + objects + ', which make the scene feel real.');
      if (f.includes('weather')) S.push('Because it is ' + weather + ', everyone seems relaxed and comfortable.');
      S.push('In my opinion, this is a pleasant moment because people are spending time together.');
    } else {
      S.push('The image captures ' + people + ' in ' + place + ', probably ' + time + '.');
      if (f.includes('actions')) {
        S.push('What stands out first is the way they are ' + actions + ', which gives the picture a strong sense of movement.');
      }
      if (f.includes('objects')) {
        S.push('In the foreground, we can see ' + objects + ', which add detail and colour to the scene.');
      }
      if (f.includes('weather')) {
        S.push('Although the setting is simple, the ' + weather + ' atmosphere makes the moment feel calm and natural.');
      }
      S.push('From my point of view, the picture is not just a record of an activity; it shows the small ordinary moments that make daily life worth remembering.');
    }
    return S.join(' ');
  }

  function fallbackWords(d) {
    const raw = [d.people, d.actions, d.objects, d.weather].filter(Boolean).join(', ');
    const words = raw.split(/,| and /).map((w) => w.trim()).filter((w) => w.length > 2).slice(0, 6);
    return words.map((w) => ({ word: w, pos: 'phrase', meaning: '来自你填写的画面关键词' }));
  }

  function patternsFor(level) {
    const map = {
      A1: [
        { title: '基本信息', example: 'This is a picture of ...' },
        { title: '所见人物', example: 'I can see ...' },
        { title: '正在发生', example: 'They are ...-ing.' }
      ],
      A2: [
        { title: 'there be 句型', example: 'There are many things here, such as ...' },
        { title: '并列连接', example: 'They are ..., and they look ...' },
        { title: '原因表达', example: 'The weather is ..., so ...' }
      ],
      B1: [
        { title: '定语从句', example: '..., which make the scene feel real.' },
        { title: '原因状语', example: 'Because it is ..., everyone seems ...' },
        { title: '观点表达', example: 'In my opinion, ...' }
      ],
      B2: [
        { title: '强调结构', example: 'What stands out first is the way ...' },
        { title: '让步状语', example: 'Although the setting is simple, ...' },
        { title: '升华主题', example: 'From my point of view, the picture is not just ...; it shows ...' }
      ]
    };
    return map[level] || map.A2;
  }

  function qaFor(d) {
    return [
      { q: 'Who is in the picture?', a: 'I can see ' + (d.people || 'some people') + '.' },
      { q: 'Where is the scene?', a: 'It is in ' + stripPlace(d.place || 'a nice place') + '.' },
      { q: 'What are they doing?', a: 'They are ' + toGerund(d.actions || 'enjoying the moment') + '.' }
    ];
  }

  /* ---------------- 渲染 ---------------- */
  function renderResult(r) {
    result = r;
    $('#description').textContent = r.description;
    const words = r.description.trim().split(/\s+/).length;
    $('#meta').innerHTML = '<span>等级：' + levelText(r.level) + '</span><span>词数：' + words + '</span><span>来源：' + (r.mode === 'ai' ? 'AI 视觉模型' : '离线句型模板') + '</span>';

    $('#wordList').innerHTML = r.words.length
      ? r.words.map((w) => '<div class="word-item"><b>' + esc(w.word) + '</b><span class="pos">' + esc(w.pos || '') + '</span><span>' + esc(w.meaning || '') + '</span></div>').join('')
      : '<p class="muted">暂无词汇</p>';

    $('#patternList').innerHTML = r.patterns.length
      ? r.patterns.map((p) => '<div class="pattern-item"><b>' + esc(p.title || 'Pattern') + '</b>' + esc(p.example || '') + '</div>').join('')
      : '<p class="muted">暂无句型</p>';

    $('#qaList').innerHTML = r.qa.length
      ? r.qa.map((q) => '<div class="qa-item"><b>Q</b><p>' + esc(q.q) + '</p><b>A</b><p>' + esc(q.a) + '</p></div>').join('')
      : '<p class="muted">暂无问答</p>';

    const badge = $('#statusBadge');
    badge.textContent = r.mode === 'ai' ? 'AI 生成' : '模板生成';
    badge.className = 'badge ' + (r.mode === 'ai' ? 'ai' : 'ready');
    addHistory(r);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------------- 历史记录 ---------------- */
  function loadHistory() {
    let list = [];
    try { list = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch (e) { list = []; }
    const box = $('#historyList');
    if (!list.length) { box.innerHTML = '<span class="muted">暂无记录</span>'; return; }
    box.innerHTML = list.slice(0, 8).map((h, i) => '<button class="history-chip" data-i="' + i + '" type="button">' + esc(h.level + ' · ' + h.title) + '</button>').join('');
    box._data = list;
  }

  function addHistory(r) {
    let list = [];
    try { list = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch (e) { list = []; }
    list.unshift({ level: r.level, title: current.title, description: r.description, time: new Date().toLocaleString('zh-CN') });
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 8)));
    loadHistory();
  }

  /* ---------------- 设置 ---------------- */
  function loadSettings() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch (e) { s = {}; }
    $('#apiBase').value = s.base || 'https://api.openai.com/v1';
    $('#apiModel').value = s.model || 'gpt-4o-mini';
    $('#apiKey').value = s.key || '';
  }

  function saveSettings() {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      base: $('#apiBase').value.trim(), model: $('#apiModel').value.trim(), key: $('#apiKey').value.trim()
    }));
    toast('设置已保存在本机浏览器');
  }

  /* ---------------- 图片处理 ---------------- */
  function imageDataUrl() {
    if (current.dataUrl) return Promise.resolve(current.dataUrl);
    return fetch(current.src).then((r) => r.blob()).then((blob) => new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = reject;
      fr.readAsDataURL(blob);
    }));
  }

  function selectSample(id) {
    const s = SAMPLES[id];
    current = { src: s.src, title: s.title, sampleId: id, dataUrl: null };
    $('#preview').src = s.src;
    $('#previewCaption').textContent = '示例：' + s.title;
    $('#inPeople').value = s.data.people;
    $('#inPlace').value = s.data.place;
    $('#inActions').value = s.data.actions;
    $('#inObjects').value = s.data.objects;
    $('#inWeather').value = s.data.weather;
    $('#inTime').value = s.data.time;
    $$('.sample-card').forEach((b) => b.classList.toggle('selected', b.dataset.sample === id));
  }

  function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) { toast('请选择图片文件'); return; }
    const fr = new FileReader();
    fr.onload = () => {
      current = { src: fr.result, title: file.name, sampleId: null, dataUrl: fr.result };
      $('#preview').src = fr.result;
      $('#previewCaption').textContent = file.name;
      $$('.sample-card').forEach((b) => b.classList.remove('selected'));
      ['inPeople', 'inPlace', 'inActions', 'inObjects', 'inWeather', 'inTime'].forEach((id) => { $('#' + id).value = ''; });
      toast('图片已载入，请填写画面关键词或使用 AI 描述');
    };
    fr.readAsDataURL(file);
  }

  /* ---------------- AI 描述 ---------------- */
  async function aiDescribe() {
    const key = $('#apiKey').value.trim();
    if (!key) { toast('请先在“AI 视觉 API 设置”中填写 API Key'); return; }
    const level = $('#levelSelect').value;
    const f = focusOn();
    const base = $('#apiBase').value.trim().replace(/\/$/, '') || 'https://api.openai.com/v1';
    const model = $('#apiModel').value.trim() || 'gpt-4o-mini';

    $('#statusBadge').textContent = '生成中…';
    $('#aiBtn').disabled = true;
    try {
      const dataUrl = await imageDataUrl();
      const prompt = 'You are an expert English teacher. Look at the picture and describe it at CEFR level ' + level + '. ' +
        'Focus on: ' + (f.join(', ') || 'the whole scene') + '. ' +
        'Return ONLY a JSON object with this exact structure: ' +
        '{"description":"English paragraph","words":[{"word":"","pos":"","meaning":"Chinese meaning"}],"patterns":[{"title":"","example":""}],"qa":[{"q":"","a":""}]}. ' +
        'Use simple, natural English. Keep 4-8 sentences for A1/A2 and 1 paragraph for B1/B2. Meanings must be in Chinese.';

      const resp = await fetch(base + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
        body: JSON.stringify({
          model: model,
          temperature: 0.7,
          messages: [
            { role: 'system', content: 'You are a helpful English teacher and strict JSON generator. Output valid JSON only.' },
            { role: 'user', content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: dataUrl } }
            ] }
          ]
        })
      });
      if (!resp.ok) throw new Error('HTTP ' + resp.status + ' ' + (await resp.text()).slice(0, 160));
      const json = await resp.json();
      let content = json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
      if (!content) throw new Error('接口未返回内容');
      content = String(content).replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
      let parsed;
      try {
        parsed = JSON.parse(content);
      } catch (e) {
        parsed = { description: content };
      }
      const description = parsed.description || content;
      renderResult({
        description: description,
        words: Array.isArray(parsed.words) ? parsed.words : [],
        patterns: Array.isArray(parsed.patterns) ? parsed.patterns : [],
        qa: Array.isArray(parsed.qa) ? parsed.qa : [],
        level: level,
        mode: 'ai'
      });
      toast('AI 描述已生成');
    } catch (err) {
      $('#statusBadge').textContent = '等待生成';
      toast('AI 请求失败：' + (err.message || err) + '（可改用离线句型模式）');
    } finally {
      $('#aiBtn').disabled = false;
    }
  }

  /* ---------------- 事件绑定 ---------------- */
  function bind() {
    $('#dropZone').addEventListener('click', () => $('#fileInput').click());
    $('#dropZone').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') $('#fileInput').click(); });
    $('#fileInput').addEventListener('change', (e) => handleFile(e.target.files[0]));
    ['dragenter', 'dragover'].forEach((ev) => $('#dropZone').addEventListener(ev, (e) => { e.preventDefault(); $('#dropZone').classList.add('dragover'); }));
    ['dragleave', 'drop'].forEach((ev) => $('#dropZone').addEventListener(ev, (e) => { e.preventDefault(); $('#dropZone').classList.remove('dragover'); }));
    $('#dropZone').addEventListener('drop', (e) => handleFile(e.dataTransfer.files[0]));

    $$('.sample-card').forEach((b) => b.addEventListener('click', () => selectSample(b.dataset.sample)));

    $$('.tab').forEach((t) => t.addEventListener('click', () => {
      $$('.tab').forEach((x) => x.classList.toggle('active', x === t));
      $$('.tab-content').forEach((c) => c.classList.toggle('active', c.id === 'tab-' + t.dataset.tab));
    }));

    $('#buildBtn').addEventListener('click', () => {
      const level = $('#levelSelect').value;
      const d = {
        people: $('#inPeople').value.trim(), place: $('#inPlace').value.trim(),
        actions: $('#inActions').value.trim(), objects: $('#inObjects').value.trim(),
        weather: $('#inWeather').value.trim(), time: $('#inTime').value.trim()
      };
      const sample = current.sampleId ? SAMPLES[current.sampleId] : null;
      renderResult({
        description: buildOffline(level, d),
        words: sample ? sample.words : fallbackWords(d),
        patterns: patternsFor(level),
        qa: sample ? sample.qa : qaFor(d),
        level: level,
        mode: 'offline'
      });
      toast('已生成 ' + level + ' 级描述');
    });

    $('#aiBtn').addEventListener('click', aiDescribe);
    $('#saveKey').addEventListener('click', saveSettings);

    $('#speakBtn').addEventListener('click', () => speak(0.95));
    $('#slowBtn').addEventListener('click', () => speak(0.65));
    $('#copyBtn').addEventListener('click', () => {
      if (!result) { toast('请先生成描述'); return; }
      navigator.clipboard.writeText(result.description).then(() => toast('已复制描述文本')).catch(() => toast('复制失败，请手动选择文本'));
    });
    $('#downloadBtn').addEventListener('click', () => {
      if (!result) { toast('请先生成描述'); return; }
      const blob = new Blob([result.description + '\n\nKey words:\n' + result.words.map((w) => w.word + ' ' + w.meaning).join('\n')], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'picture-description-' + result.level + '.txt';
      a.click();
      URL.revokeObjectURL(a.href);
    });

    $('#historyList').addEventListener('click', (e) => {
      const chip = e.target.closest('.history-chip');
      if (!chip) return;
      const list = $('#historyList')._data || [];
      const h = list[Number(chip.dataset.i)];
      if (!h) return;
      $('#description').textContent = h.description;
      $('#meta').innerHTML = '<span>等级：' + esc(h.level) + '</span><span>保存时间：' + esc(h.time) + '</span>';
      $('#statusBadge').textContent = '历史记录';
    });
  }

  function speak(rate) {
    if (!result) { toast('请先生成描述'); return; }
    if (!('speechSynthesis' in window)) { toast('当前浏览器不支持语音朗读'); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(result.description);
    u.lang = 'en-US';
    u.rate = rate;
    window.speechSynthesis.speak(u);
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    loadSettings();
    loadHistory();
    bind();
    selectSample('park');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
