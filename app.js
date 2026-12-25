(() => {
  const { chapters, quests } = globalThis.QUEST_DATA;
  const visuals = globalThis.QUEST_VISUALS;
  const byId = id => document.getElementById(id);
  const main = byId('main');
  const key = 'circuit-quest-progress-v1';
  const questIds = new Set(quests.map(quest => quest.id));
  const pad = number => String(number).padStart(2, '0');
  const icon = name => '<span class="icon" data-icon="' + name + '" aria-hidden="true"></span>';
  const escapeHTML = value => String(value).replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const cleanSave = value => ({
    version: 1,
    cleared: [...new Set(value.cleared.filter(id => questIds.has(id)))],
    last: questIds.has(value.last) ? value.last : null,
  });

  function load() {
    try {
      return cleanSave(JSON.parse(localStorage.getItem(key)));
    } catch {
      return { version: 1, cleared: [], last: null };
    }
  }

  let progress = load();
  let active = null;
  let toastTimer;

  function announce(message) {
    const toast = byId('toast');
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 3600);
  }

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(progress));
    } catch {
      announce('当前浏览器无法保存进度，可以在闯关档案中导出备份。');
      return false;
    }
    return true;
  }

  const cleared = id => progress.cleared.includes(id);
  const count = chapter => chapter.missions.filter(quest => cleared(quest.id)).length;
  const unlock = (chapter, index) => index === 0 || cleared(chapter.missions[index - 1].id) || cleared(chapter.missions[index].id);
  const questLink = quest => '#mission/' + quest.id;
  const chapterLink = chapter => '#stage/' + chapter.id;
  const resume = chapter => chapter.missions.find(quest => !cleared(quest.id)) ?? chapter.missions[0];
  const isFpga = chapter => chapter.id.startsWith('fpga');
  const button = (label, url, type = 'primary', symbol = 'arrow') =>
    '<a class="button ' + type + '" href="' + url + '">' + label + icon(symbol) + '</a>';

  function currentQuest() {
    const last = quests.find(quest => quest.id === progress.last);
    if (last && !cleared(last.id)) return last;
    if (last) {
      const chapter = chapters.find(item => item.missions.includes(last));
      const next = chapter.missions.find(quest => !cleared(quest.id));
      if (next) return next;
    }
    return quests.find(quest => !cleared(quest.id)) ?? quests[0];
  }

  function updateChrome(section, title) {
    const total = progress.cleared.length;
    byId('xp').textContent = total * 100 + ' XP';
    byId('breadcrumb').textContent = title;
    document.querySelectorAll('[data-nav]').forEach(link => {
      const selected = link.dataset.nav === section;
      link.classList.toggle('selected', selected);
      if (selected) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function card(chapter) {
    const n = chapters.indexOf(chapter) + 1;
    const done = count(chapter);
    return '<a href="' + chapterLink(chapter) + '" class="chapter-card theme-' + chapter.color + '">' +
      '<div class="card-top"><span class="stage-icon">' + icon(chapter.icon) + '</span>' +
      '<span class="stage-index">STAGE ' + pad(n) + '</span></div>' +
      '<div class="card-title"><h3>' + chapter.title + '</h3><span class="tag">' + chapter.difficulty + '</span></div>' +
      '<p>' + chapter.summary + '</p>' +
      '<div class="card-foot"><span class="card-levels" aria-label="' + done + ' / ' + chapter.missions.length + ' 关">' +
      Array.from({ length: chapter.missions.length }, (_, i) => '<i class="' + (i < done ? 'done' : '') + '"></i>').join('') +
      '<small>' + done + ' / ' + chapter.missions.length + ' 关</small></span>' +
      '<span class="card-arrow">' + icon('arrow') + '</span></div></a>';
  }

  function mapPage(filter = 'all') {
    const fpga = filter === 'fpga';
    const visible = chapters.filter(chapter => filter === 'all' || isFpga(chapter) === fpga);
    const start = fpga ? resume(chapters.find(chapter => isFpga(chapter) && count(chapter) < chapter.missions.length) ?? chapters[4]) : currentQuest();
    const startLabel = cleared(start.id) ? '重玩关卡' : progress.cleared.length || progress.last ? '继续闯关' : '开始闯关';
    const demo = fpga ? { quest: chapters[4].missions[0], values: ['a', 'b'] } : { quest: quests[0], values: [0, 1, 330] };
    const tabs = [['all', '全部关卡', '#map'], ['basics', '硬件基础', '#basics'], ['fpga', 'FPGA', '#fpga']];
    updateChrome(fpga ? 'fpga' : 'map', fpga ? 'FPGA 专区' : '学习地图');
    main.innerHTML =
      '<div class="map-hero"><section class="hero"><div class="hero-art" aria-hidden="true"></div><div class="hero-copy">' +
      '<div class="hero-label"><i></i>' + (fpga ? 'FPGA 专区 · 6 个关卡' : '电路到 FPGA · 18 个关卡') + '</div>' +
      '<h1>' + (fpga ? 'FPGA<br><em>实战训练</em>' : '硬件<br><span>通关计划</span>') + '</h1>' +
      '<p>' + (fpga ? '拨动输入、单步推进时钟，<br>对照波形和 Verilog 检查你的设计。' :
        '点亮 LED，观察波形，<br>一步步做出自己的 FPGA 调光控制器。') + '</p>' +
      '<div class="hero-actions">' + button(startLabel, questLink(start)) +
      (fpga ? button('返回学习地图', '#map', 'secondary', 'map') : button('直达 FPGA', '#fpga', 'secondary', 'cpu')) + '</div></div></section>' +
      '<section class="hero-preview" aria-label="互动电路试玩"><div class="preview-head"><div><h2>' + (fpga ? '切换 MUX' : '点亮 LED') + '</h2>' +
      '<p>' + (fpga ? '拨动 A、B 或 S，观察输出 Y。' : '拨动开关，观察回路变化。') +
      '</p></div><span class="preview-tag">试玩</span></div>' +
      '<div id="map-demo" class="map-demo"></div><a href="' + questLink(demo.quest) + '" class="preview-link">' +
      (fpga ? '进入 MUX 实验' : '进入 LED 实验') + icon('arrow') + '</a></section></div>' +
      '<section class="map-section" aria-labelledby="map-title"><div class="section-head"><div><h2 id="map-title">' +
      (fpga ? 'FPGA 任务' : '选择你的关卡') + '</h2><p>' +
      (fpga ? '两个阶段均可直接进入，阶段内逐关解锁。' : '任选阶段进入。通过实验和挑战题，即可解锁该阶段下一关。') +
      '</p></div><nav class="filters" aria-label="筛选关卡">' +
      tabs.map(([id, label, href]) => '<a href="' + href + '"' + (id === filter ? ' aria-current="true"' : '') + '>' + label + '</a>').join('') +
      '</nav></div><div class="chapter-grid">' + visible.map(card).join('') + '</div></section>';
    const preview = byId('map-demo');
    const draw = () => visuals.paint(preview, demo, { preview: true, setValue: (index, value) => {
      demo.values[index] = value;
      draw();
    } });
    draw();
  }

  function stagePage(chapter) {
    const section = isFpga(chapter) ? 'fpga' : 'map';
    updateChrome(section, chapter.title);
    main.innerHTML = '<div class="inner theme-' + chapter.color + '">' +
      '<a class="back-link" href="#' + section + '">' + icon('back') + (section === 'fpga' ? 'FPGA 专区' : '学习地图') + '</a>' +
      '<section class="stage-banner"><span class="stage-icon">' + icon(chapter.icon) + '</span><div>' +
      '<div class="mono subtle">STAGE ' + pad(chapters.indexOf(chapter) + 1) + '</div><h1>' + chapter.title + '</h1><p>' +
      chapter.summary + '</p></div><span class="tag">' + count(chapter) + ' / ' + chapter.missions.length + ' 关完成</span></section>' +
      '<section class="level-section"><h2>关卡任务</h2><ol class="level-list">' +
      chapter.missions.map((quest, i) => {
        const ready = unlock(chapter, i);
        const row = '<span class="level-no mono">' + pad(i + 1) + '</span><div><h3>' + quest.title +
          '</h3><p>' + quest.brief + '</p></div><span class="level-status">' +
          (cleared(quest.id) ? icon('check') + '已通关' : ready ? icon('play') + '进入' : icon('lock') + '待解锁') + '</span>';
        return '<li>' + (ready ? '<a href="' + questLink(quest) + '">' + row + '</a>' :
          '<div class="locked" aria-disabled="true">' + row + '</div>') + '</li>';
      }).join('') + '</ol></section></div>';
  }

  function radioOptions(options, value, name) {
    return '<div class="option-row">' + options.map(([option, label], i) =>
      '<label class="option"><input type="radio" name="' + name + '" value="' + i + '"' + (option === value ? ' checked' : '') +
      '><span>' + escapeHTML(label) + '</span></label>').join('') + '</div>';
  }

  function showMission(chapter, quest) {
    const index = chapter.missions.indexOf(quest);
    if (!unlock(chapter, index)) {
      stagePage(chapter);
      announce('先完成上一关，即可解锁「' + quest.title + '」。');
      return;
    }

    active = { chapter, quest, values: quest.controls.map(control => control.values[control.initial][0]), solved: false, won: false };
    progress.last = quest.id;
    save();
    updateChrome(isFpga(chapter) ? 'fpga' : 'map', chapter.title + ' / 第 ' + (index + 1) + ' 关');
    main.innerHTML =
      '<div class="inner theme-' + chapter.color + '"><a class="back-link" href="' + chapterLink(chapter) + '">' + icon('back') + chapter.title + '</a>' +
      '<section class="mission-heading"><div class="mission-meta"><span class="tag">关卡 ' + pad(index + 1) + ' / ' + pad(chapter.missions.length) +
      '</span><span class="xp-reward">' + icon(cleared(quest.id) ? 'check' : 'bolt') + (cleared(quest.id) ? '已通关' : '+100 XP') +
      '</span></div><h1>' + quest.title + '</h1><p>' + quest.brief + '</p></section>' +
      '<div class="lab-grid"><div class="lab-instructions">' +
      '<section class="panel objective"><h2>' + icon('map') + '通关目标</h2><p>' + quest.target + '</p></section>' +
      '<section class="panel notes"><h2>' + icon('book') + '操作手册</h2><ul>' +
      quest.guide.map(text => '<li>' + escapeHTML(text) + '</li>').join('') + '</ul></section></div>' +
      '<section class="panel simulator"><div class="panel-head"><h2>' + icon(chapter.icon) + '互动实验</h2><span class="sim-status">' +
      '<i></i> 实时预览</span></div><div id="lab-visual"></div><form id="lab-form">' + quest.controls.map((control, i) =>
        '<fieldset><legend>' + escapeHTML(control.label) + '</legend>' +
        radioOptions(control.values, active.values[i], 'control-' + i) + '</fieldset>').join('') +
      '<button class="button primary run-button" type="submit">' + icon('play') + '验证实验</button></form>' +
      '<div id="sim-result" class="sim-result" role="status" aria-live="polite"></div>' +
      (quest.code ? '<details class="code-panel"><summary>查看 Verilog 片段</summary><pre><code id="verilog"></code></pre></details>' : '') +
      '</section></div><section id="challenge" class="panel challenge"></section></div>';
    refreshExperiment();
    paintLab();
  }

  function paintLab() {
    visuals.paint(byId('lab-visual'), active, { setValue: (index, value) => {
      const field = active.quest.controls[index];
      const choice = field.values.findIndex(([option]) => option === value);
      const radio = byId('lab-form').querySelector('[name="control-' + index + '"][value="' + choice + '"]');
      radio.checked = true;
      changeControl(index, value);
    } });
  }

  function changeControl(index, value) {
    active.values[index] = value;
    active.solved = false;
    active.won = false;
    active.result = null;
    refreshExperiment();
    paintLab();
  }

  function refreshExperiment() {
    const { result, quest, values } = active;
    byId('sim-result').innerHTML = result ?
      '<div class="result-heading"><strong class="reading">' + escapeHTML(result.reading) + '</strong>' +
      '<span class="result-state ' + (result.pass ? 'passed' : 'retry') + '">' + (result.pass ? '实验通过' : '待调整') + '</span></div>' +
      '<p>' + escapeHTML(result.detail) + '</p>' + (result.traces.length ?
        '<details class="code-panel"><summary>查看验证波形</summary>' + visuals.waveforms(result.traces) + '</details>' : '') :
      '<p class="sim-wait">调整电路后，点击「验证实验」检查是否达到目标。</p>';
    const code = byId('verilog');
    if (code) code.textContent = quest.code(values);
    refreshChallenge();
  }

  function refreshChallenge() {
    const { solved, won, quest, chapter } = active;
    const heading = '<h2>' + icon(won ? 'check' : 'trophy') + '通关挑战</h2>';
    const target = byId('challenge');
    if (!solved) {
      target.innerHTML = heading + '<p class="subtle">通过仿真实验后解锁挑战题。</p>';
      return;
    }
    if (won) {
      const next = chapter.missions[chapter.missions.indexOf(quest) + 1];
      target.innerHTML = heading + '<p class="success-message" tabindex="-1" id="pass-message">通关成功！' + escapeHTML(quest.quiz.why) +
        '</p><div class="challenge-actions">' + (next ? button('进入下一关', questLink(next)) : button('回到学习地图', '#map')) +
        button('查看闯关档案', '#record', 'secondary', 'trophy') + '</div>';
      return;
    }
    target.innerHTML = heading + '<form id="quiz-form"><fieldset><legend>' + escapeHTML(quest.quiz.question) + '</legend>' +
      radioOptions(quest.quiz.choices.map((choice, i) => [i, choice]), null, 'quiz') + '</fieldset>' +
      '<button class="button secondary" type="submit">提交答案' + icon('arrow') + '</button>' +
      '<p class="quiz-feedback" id="quiz-feedback" role="status"></p></form>';
  }

  const achievements = [
    ['bolt', '初次通关', '通过任意 1 关', () => progress.cleared.length >= 1],
    ['board', '硬件打底', '完成 12 个硬件基础关卡', () => chapters.slice(0, 4).every(chapter => count(chapter) === chapter.missions.length)],
    ['cpu', '逻辑构建者', '完成 6 个 FPGA 关卡', () => chapters.slice(4).every(chapter => count(chapter) === chapter.missions.length)],
    ['trophy', '全图通关', '完成全部 18 关', () => progress.cleared.length === quests.length],
  ];

  function recordPage() {
    updateChrome('record', '闯关档案');
    main.innerHTML = '<div class="inner theme-green"><div class="mission-heading"><h1>闯关档案</h1>' +
      '<p>查看本机浏览器里的通关进度、经验值和徽章。</p></div><div class="record-stats">' +
      [['已通关', progress.cleared.length + ' / ' + quests.length], ['累计经验值', progress.cleared.length * 100 + ' XP'],
       ['已解锁徽章', achievements.filter(award => award[3]()).length + ' / ' + achievements.length]]
        .map(([label, value]) => '<div class="panel record-stat"><span>' + label + '</span><strong>' + value + '</strong></div>').join('') +
      '</div><section class="level-section"><h2>徽章</h2><div class="awards">' +
      achievements.map(([symbol, title, goal, awarded]) =>
        '<article class="panel award ' + (awarded() ? 'earned' : '') + '"><span class="stage-icon">' + icon(symbol) + '</span><div><h3>' +
        title + '</h3><p>' + goal + '</p></div><span class="award-status">' + (awarded() ? icon('check') + '已解锁' : icon('lock') + '未解锁') + '</span></article>').join('') +
      '</div></section><section class="panel backup"><div><h2>进度备份</h2><p>导入会合并已通关的关卡。</p></div><div class="backup-actions">' +
      '<button class="button secondary" type="button" data-action="export">' + icon('download') + '导出进度</button>' +
      '<button class="button secondary" type="button" data-action="import">' + icon('upload') + '导入进度</button>' +
      '<input id="backup-file" type="file" accept="application/json,.json" hidden></div></section></div>';
  }

  function render(moveFocus = false) {
    const [page, id] = (location.hash.slice(1) || 'map').split('/');
    visuals.stop(active);
    clearTimeout(toastTimer);
    byId('toast').classList.remove('visible');
    active = null;
    if (page === 'record') {
      recordPage();
    } else if (page === 'stage' && chapters.some(chapter => chapter.id === id)) {
      stagePage(chapters.find(chapter => chapter.id === id));
    } else if (page === 'mission' && questIds.has(id)) {
      const chapter = chapters.find(item => item.missions.some(quest => quest.id === id));
      showMission(chapter, chapter.missions.find(quest => quest.id === id));
    } else {
      mapPage(page === 'fpga' || page === 'basics' ? page : 'all');
    }
    document.title = byId('breadcrumb').textContent + ' · 硬件闯关';
    if (moveFocus) {
      main.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  main.addEventListener('submit', event => {
    if (!active) return;
    if (event.target.id === 'lab-form') {
      event.preventDefault();
      active.result = active.quest.simulate(active.values);
      active.solved = Boolean(active.result.pass);
      refreshExperiment();
    }
    if (event.target.id === 'quiz-form' && active.solved && !active.won) {
      event.preventDefault();
      const answer = new FormData(event.target).get('quiz');
      const feedback = byId('quiz-feedback');
      if (answer === null) {
        feedback.textContent = '请选择一个答案。';
        return;
      }
      if (Number(answer) !== active.quest.quiz.answer) {
        feedback.textContent = '这次还没答对，可以对照操作手册和实验结果再试。';
        return;
      }
      const first = !cleared(active.quest.id);
      if (first) progress.cleared.push(active.quest.id);
      active.won = true;
      if (save() && first) announce('＋100 XP · 已完成「' + active.quest.title + '」');
      updateChrome(isFpga(active.chapter) ? 'fpga' : 'map', byId('breadcrumb').textContent);
      refreshChallenge();
      byId('pass-message').focus();
    }
  });

  main.addEventListener('change', async event => {
    if (active && event.target.name?.startsWith('control-')) {
      const index = Number(event.target.name.split('-')[1]);
      changeControl(index, active.quest.controls[index].values[Number(event.target.value)][0]);
    } else if (event.target.id === 'backup-file') {
      const file = event.target.files[0];
      if (!file) return;
      try {
        if (file.size > 65536) throw new Error('Invalid file size');
        const data = JSON.parse(await file.text());
        if (data?.version !== 1 || !Array.isArray(data.cleared) || data.cleared.some(id => !questIds.has(id))) {
          throw new Error('Invalid backup');
        }
        const imported = cleanSave(data);
        progress.cleared = [...new Set([...progress.cleared, ...imported.cleared])];
        progress.last ??= imported.last;
        const saved = save();
        if (location.hash === '#record') {
          recordPage();
          main.querySelector('[data-action="import"]').focus();
        }
        if (saved) announce('已合并进度。');
      } catch {
        announce('无法导入。请选择有效的硬件闯关进度文件。');
      } finally {
        event.target.value = '';
      }
    }
  });

  main.addEventListener('click', event => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'import') byId('backup-file').click();
    if (action === 'export') {
      const url = URL.createObjectURL(new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'circuit-quest-progress.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    }
  });
  document.querySelector('.skip').addEventListener('click', event => {
    event.preventDefault();
    main.focus();
  });
  window.addEventListener('hashchange', () => render(true));
  render();
})();
