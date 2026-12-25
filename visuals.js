(() => {
  const escape = value => String(value).replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const fmt = (number, places = 2) => Number(number).toFixed(places);
  const chip = (label, value) => '<span class="instrument-chip"><span>' + escape(label) + '</span><strong>' + escape(value) + '</strong></span>';
  const action = (id, label, classes = '', pressed) =>
    '<button type="button" class="instrument-button ' + classes + '" data-lab-action="' + id + '"' +
    (pressed === undefined ? '' : ' aria-pressed="' + pressed + '"') + '>' + label + '</button>';
  const optionLabel = (state, index) => state.quest.controls[index].values.find(([value]) => state.values[index] === value)[1];

  function component(state, index, label, className = '') {
    const name = label || state.quest.controls[index].label;
    return '<button type="button" class="component ' + className + '" data-lab-cycle="' + index + '" aria-label="' +
      escape(name + '：' + optionLabel(state, index) + '，点击切换') + '"><small>' + escape(name) + '</small><strong>' +
      escape(optionLabel(state, index)) + '</strong></button>';
  }

  function led(state, preview) {
    const [closed, forward] = state.values;
    const { reading } = state.quest.simulate(state.values);
    const current = Number.parseFloat(reading);
    const light = current > 0 ? (current > 12 ? 'hot' : 'on') : 'off';
    const lamp = '<span class="lamp" aria-hidden="true"><i></i></span><span>LED</span>';
    return '<div class="live-circuit ' + light + '" aria-label="5 V LED 回路" style="--lamp-intensity:' +
      Math.min(100, Math.round(current / 10 * 100)) + '%">' +
      '<div class="circuit-wire" aria-hidden="true"></div><div class="supply circuit-piece"><i></i><strong>5 V</strong></div>' +
      '<button type="button" class="schematic-switch circuit-piece" data-lab-cycle="0" aria-pressed="' + Boolean(closed) +
      '" aria-label="回路开关：' + (closed ? '闭合' : '断开') + '"><span class="switch-contact"><i></i></span><strong>' +
      (closed ? '闭合' : '断开') + '</strong></button>' +
      (preview ? '<span class="circuit-piece resistor static"><i></i><strong>330 Ω</strong></span>' :
        '<button type="button" class="circuit-piece resistor" data-lab-cycle="2" aria-label="限流电阻 ' +
        escape(optionLabel(state, 2)) + '，点击切换"><i></i><strong>' + escape(optionLabel(state, 2)) + '</strong></button>') +
      (preview ? '<span class="circuit-piece diode">' + lamp + '</span>' :
        '<button type="button" class="circuit-piece diode" data-lab-cycle="1" aria-label="LED ' +
        (forward ? '正向' : '反向') + '，点击反转">' + lamp + '<small>' + (forward ? '正向' : '反向') + '</small></button>') +
      '<div class="circuit-meter" role="status"><small>支路电流</small><strong>' + escape(reading) + '</strong></div></div>';
  }

  function bench(state) {
    const { reading } = state.quest.simulate(state.values);
    const routes = {
      ohm: ['电阻支路', ['万用表', '表笔接法'], '万用表读数'],
      divider: ['3.3 V 电源', ['上臂 R₁', '下臂 R₂'], 'VOUT'],
      adc: ['输入 1.8 V', ['参考电压'], '4 位 ADC 输出'],
    };
    const [input, controls, output] = routes[state.quest.id];
    return '<div class="bench-flow"><div class="bench-source">' + escape(input) + '</div><div class="bench-components">' +
      controls.map((label, index) => component(state, index, label)).join('<i aria-hidden="true"></i>') +
      '</div><div class="bench-readout" role="status">' + chip(output, reading) + '</div></div>';
  }

  function pcb(state) {
    const [near, direct] = state.values;
    const { reading } = state.quest.simulate(state.values);
    return '<div class="pcb-demo"><div class="pcb-layout ' + (near ? 'near' : 'far') + ' ' + (direct ? 'direct' : 'detour') +
      '"><div class="pcb-traces" aria-hidden="true"><i class="vdd-track"></i><i class="gnd-track"></i></div>' +
      '<div class="pcb-ic"><span>IC</span><small>VDD</small></div>' +
      '<button class="pcb-cap" type="button" data-lab-cycle="0" aria-label="去耦电容距离 ' + escape(optionLabel(state, 0)) +
      '，点击移动"><strong>100 nF</strong><small>' + escape(optionLabel(state, 0)) + '</small></button>' +
      '<button class="pcb-via" type="button" data-lab-cycle="1" aria-label="' + escape(optionLabel(state, 1)) +
      '，点击切换"><i aria-hidden="true"></i><strong>GND</strong></button></div><div class="instrument-metrics" role="status">' +
      chip('VDD 回路', reading) + chip('接地方式', optionLabel(state, 1)) + '</div></div>';
  }

  function binary(state) {
    const input = state.values[0].toString(2).padStart(4, '0');
    const output = (state.values[0] * 2 % 16).toString(2).padStart(4, '0');
    const cells = bits => Array.from(bits, bit => '<i class="' + (bit === '1' ? 'bit-on' : '') + '">' + bit + '</i>').join('');
    return '<div class="binary-demo"><div><span>4 位输入 · 点击切换</span><button type="button" data-lab-cycle="0" class="bit-cells" aria-label="输入 ' +
      input + '，点击切换">' + cells(input) + '</button></div><div class="binary-operation">← 左移一位</div>' +
      '<div><span>4 位输出</span><div class="bit-cells" role="status">' + cells(output) + '</div></div></div>';
  }

  function signalPad(name, value) {
    return action('input-' + name.toLowerCase(), '<span>' + name + '</span><strong>' + Number(value) + '</strong>',
      'signal-pad', Boolean(value));
  }

  function logic(state, view) {
    const { quest } = state;
    const { a, b, s } = view;
    const mux = quest.id === 'mux';
    const lut = quest.id === 'lut';
    const signals = quest.simulate(state.values).traces;
    const address = a * 2 + b;
    const sample = mux ? address * 2 + s : address;
    const y = signals.find(([name]) => name === 'Y')[1][sample];
    const name = mux ? '2:1 MUX' : lut ? 'LUT[AB]' : optionLabel(state, 0);
    const rows = lut ? '<div class="lut-bits">' + state.values.map((value, index) =>
      '<button type="button" class="lut-bit ' + (index === address ? 'addressed' : '') + '" data-lab-cycle="' + index +
      '" aria-label="地址 ' + index.toString(2).padStart(2, '0') + '，值 ' + value + '，点击取反"><small>' +
      index.toString(2).padStart(2, '0') + '</small><strong>' + value + '</strong></button>').join('') + '</div>' : '';
    const config = mux ? '<div class="mux-routes">' +
      component(state, 0, 'S = 0', s ? '' : 'route-active') + component(state, 1, 'S = 1', s ? 'route-active' : '') + '</div>' : '';
    return '<div class="logic-demo"><div class="logic-inputs">' + signalPad('A', a) + signalPad('B', b) +
      (mux ? signalPad('S', s) : '') + '</div><div class="logic-chip"><span>' + (mux || lut ? '组合逻辑' : '点击切换逻辑门') +
      '</span>' + (!mux && !lut ? component(state, 0, '逻辑门') : '<strong>' + name + '</strong>') + rows + config +
      '</div><div class="logic-output ' + (y ? 'high' : '') + '" role="status"><small>Y</small><strong>' + y +
      '</strong></div></div>';
  }

  function waveforms(traces, sample) {
    return '<div class="instrument-waveforms" aria-label="数字示波器">' + traces.map(([name, points]) =>
      '<div class="instrument-trace"><strong>' + escape(name) + '</strong><div class="trace-track" style="--steps:' + points.length + '"' +
      ' aria-label="' + escape(name + '：' + points.join(' ')) + '">' + points.map((point, i) =>
        '<i aria-hidden="true" class="' + (point ? 'high' : 'low') + (i && point !== points[i - 1] ? ' toggle' : '') +
        (i === sample ? ' cursor' : '') + '"></i>').join('') + '</div><span>' + (points[sample] ?? '') + '</span></div>').join('') +
      '</div>';
  }

  function dff(state, view) {
    const signals = [
      ['CLK', view.history.map(item => item.clk)],
      ['D', view.history.map(item => item.d)],
      ['Q', view.history.map(item => item.q)],
    ];
    return '<div class="timing-demo"><div class="timing-head"><div class="instrument-controls">' +
      signalPad('D', view.d) + action('clock', '步进 CLK <strong>' + view.clk + '</strong>', 'clock-step') +
      action('reset', '清零') + '</div><div class="instrument-metrics" role="status">' + chip('Q', view.q) +
      chip('触发方式', optionLabel(state, 0)) + '</div></div>' + waveforms(signals, view.history.length - 1) +
      '<p class="instrument-caption">逐次点击 CLK 产生上升沿和下降沿，改变 D 后观察 Q。</p></div>';
  }

  function timeline(state, view) {
    const { traces, reading } = state.quest.simulate(state.values);
    const count = traces[0][1].length;
    const step = view.step % count;
    const pwm = traces.find(([name]) => name === 'PWM')?.[1][step];
    return '<div class="timing-demo"><div class="timing-head"><div class="instrument-metrics" role="status">' +
      chip('采样点', step + 1 + ' / ' + count) + chip('当前配置', reading) +
      (pwm === undefined ? '' : '<span class="pwm-indicator ' + (pwm ? 'high' : '') + '" aria-label="LED ' +
        (pwm ? '点亮' : '熄灭') + '">LED</span>') + '</div><div class="instrument-controls">' +
      action('step', '向前一拍') + action('play', view.timer ? '暂停' : '播放', 'player', Boolean(view.timer)) +
      action('reset', '重置') + '</div></div>' + waveforms(traces, step) +
      '<input type="range" class="probe-range" data-lab-probe aria-label="波形采样点" min="0" max="' + (count - 1) +
      '" value="' + step + '"></div>';
  }

  function plotSpec(state) {
    const model = globalThis.QUEST_DATA.models;
    const args = state.values;
    switch (state.quest.id) {
      case 'rc': return { xmax: 20, ymax: 3.3, x: '时间 / ms', y: '电压 / V', color: '#aaf78c', step: 0.5, initial: 10,
        calculate: t => model.rcVoltage(...args, t), guideX: 10, guide: '测量点 10 ms', measure: 'V', time: 'ms' };
      case 'i2c': return { xmax: 2000, ymax: 3.3, x: '时间 / ns', y: 'SDA / V', color: '#8ddaf6', step: 50, initial: 300,
        calculate: t => model.i2cVoltage(...args, t), guideX: 300, guide: '参照线 300 ns', measure: 'V', time: 'ns' };
      case 'amp': return { xmax: 1.2, ymax: 3.6, x: '输入 / V', y: '输出 / V', color: '#c9b9ff', step: 0.025, initial: 0.4,
        calculate: t => model.amplifier(...args, t), guideX: 0.4, guide: '传感器输入 0.4 V', measure: 'V', time: 'V' };
      case 'setup': return { xmax: 22, ymax: 1, x: '时间 / ns', y: '逻辑电平', color: '#aaf78c', step: 0.5, initial: 9,
        calculate: t => Number(t >= 7), guideX: 1000 / args[0], guide: '采样沿 ' + Number(fmt(1000 / args[0])) + ' ns',
        measure: '', time: 'ns' };
    }
  }

  function chart(state, view) {
    const spec = plotSpec(state);
    view.probe ??= spec.initial;
    const read = fmt(spec.calculate(view.probe), state.quest.id === 'setup' ? 0 : 2);
    return '<div class="plot-demo"><div class="instrument-metrics" role="status">' +
      chip(state.quest.id === 'amp' ? '探针输入' : '探针时间', Number(fmt(view.probe, 3)) + ' ' + spec.time) +
      chip('探针读数', read + ' ' + spec.measure) + component(state, 0) + '<span class="plot-guide">' + spec.guide + '</span></div>' +
      '<canvas class="signal-plot" role="img" aria-label="' + escape(spec.y + ' 随 ' + spec.x + ' 的实时曲线。当前读数 ' + read) +
      '"></canvas><label class="probe-label">拖动探针<input type="range" class="probe-range" data-lab-probe min="0" max="' +
      spec.xmax + '" step="' + spec.step + '" value="' + view.probe + '"></label></div>';
  }

  function drawPlot(canvas, spec, probe) {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const left = 35;
    const right = width - 11;
    const top = 12;
    const bottom = height - 29;
    const x = value => left + value / spec.xmax * (right - left);
    const y = value => bottom - value / spec.ymax * (bottom - top);
    const line = (x1, y1, x2, y2, color) => {
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };
    ctx.font = '10px Consolas, monospace';
    ctx.fillStyle = '#b5c4d6';
    for (let tick = 0; tick <= 4; tick++) {
      const frac = tick / 4;
      const xv = x(spec.xmax * frac);
      const yv = y(spec.ymax * frac);
      line(xv, top, xv, bottom, '#344453');
      line(left, yv, right, yv, '#344453');
      ctx.textAlign = 'right';
      ctx.fillText(Number(fmt(spec.ymax * frac, 2)), left - 7, yv + 3);
      ctx.textAlign = tick === 4 ? 'right' : 'center';
      ctx.fillText(Number(fmt(spec.xmax * frac, 2)), xv, bottom + 12);
    }
    ctx.textAlign = 'left';
    ctx.fillText(spec.y, left + 6, top + 15);
    ctx.textAlign = 'right';
    ctx.fillText(spec.x, right, height - 3);
    ctx.setLineDash([4, 3]);
    line(x(spec.guideX), top, x(spec.guideX), bottom, '#dcac67');
    ctx.setLineDash([]);
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let pixel = 0; pixel <= 240; pixel++) {
      const value = pixel / 240 * spec.xmax;
      ctx.lineTo(x(value), y(spec.calculate(value)));
    }
    ctx.stroke();
    ctx.lineWidth = 1;
    line(x(probe), top, x(probe), bottom, '#e2ebfa');
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.arc(x(probe), y(spec.calculate(probe)), 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const designs = {
    led, ohm: bench, divider: bench, adc: bench, decoupling: pcb, binary,
    gate: logic, mux: logic, lut: logic, dff,
    spi: timeline, counter: timeline, pwm: timeline, capstone: timeline,
    rc: chart, amp: chart, i2c: chart, setup: chart,
  };

  function stop(state) {
    if (!state?.visual) return;
    clearInterval(state.visual.timer);
    state.visual.timer = null;
    state.visual.observer?.disconnect();
  }

  function paint(host, state, options) {
    const view = state.visual ??= { a: 0, b: 0, s: 0, d: 0, clk: 0, q: 0, step: 0, history: [{ d: 0, clk: 0, q: 0 }] };
    const quest = state.quest;
    const focused = document.activeElement;
    const selector = host.contains(focused) ?
      ['data-lab-action', 'data-lab-cycle', 'data-lab-probe'].find(name => focused.hasAttribute(name)) : null;
    const focusValue = selector ? focused.getAttribute(selector) : null;
    view.observer?.disconnect();
    const contents = quest.id === 'led' ? led(state, options.preview) : designs[quest.id](state, view);
    host.innerHTML = '<div class="instrument ' + (options.preview ? 'instrument-preview' : '') + '">' + contents + '</div>';

    const canvas = host.querySelector('canvas');
    const refresh = () => paint(host, state, options);
    if (canvas) {
      const spec = plotSpec(state);
      const render = () => drawPlot(canvas, spec, view.probe);
      view.observer = new ResizeObserver(render);
      view.observer.observe(canvas);
      render();
    }

    if (selector) host.querySelector('[' + selector + '="' + focusValue + '"]')?.focus({ preventScroll: true });

    function stepClock(nextClock, nextData) {
      if (globalThis.QUEST_DATA.models.captureD(state.values[0], view.clk, nextClock)) view.q = nextData;
      view.clk = nextClock;
      view.d = nextData;
      view.history = [...view.history, { d: view.d, clk: view.clk, q: view.q }].slice(-12);
    }

    host.onclick = event => {
      const cycle = event.target.closest('[data-lab-cycle]');
      if (cycle) {
        const index = Number(cycle.dataset.labCycle);
        const optionsForControl = quest.controls[index].values;
        const current = optionsForControl.findIndex(([value]) => value === state.values[index]);
        options.setValue(index, optionsForControl[(current + 1) % optionsForControl.length][0]);
        return;
      }
      const name = event.target.closest('[data-lab-action]')?.dataset.labAction;
      if (!name) return;
      if (name === 'play') {
        if (view.timer) stop(state);
        else view.timer = setInterval(() => { view.step++; refresh(); }, 440);
      } else if (name === 'clock') {
        stepClock(1 - view.clk, view.d);
      } else if (name === 'input-d') {
        stepClock(view.clk, 1 - view.d);
      } else if (name.startsWith('input-')) {
        const input = name.slice(6);
        view[input] = 1 - view[input];
      } else if (name === 'step') {
        stop(state);
        view.step++;
      } else if (name === 'reset') {
        stop(state);
        Object.assign(view, { d: 0, clk: 0, q: 0, step: 0, history: [{ d: 0, clk: 0, q: 0 }] });
      }
      refresh();
    };

    function scrub(event) {
      if (!event.target.hasAttribute('data-lab-probe')) return;
      if (canvas) {
        view.probe = Number(event.target.value);
        const spec = plotSpec(state);
        const labels = host.querySelectorAll('.instrument-chip strong');
        labels[0].textContent = Number(fmt(view.probe, 3)) + ' ' + spec.time;
        labels[1].textContent = fmt(spec.calculate(view.probe), spec.ymax === 1 ? 0 : 2) + ' ' + spec.measure;
        canvas.setAttribute('aria-label', spec.y + ' 随 ' + spec.x + ' 的实时曲线。当前读数 ' + labels[1].textContent);
        drawPlot(canvas, spec, view.probe);
      } else {
        stop(state);
        view.step = Number(event.target.value);
        const { traces } = quest.simulate(state.values);
        host.querySelector('.instrument-chip strong').textContent = (view.step + 1) + ' / ' + traces[0][1].length;
        host.querySelector('.instrument-waveforms').outerHTML = waveforms(traces, view.step);
        const output = host.querySelector('.pwm-indicator');
        const pwm = traces.find(([name]) => name === 'PWM')?.[1][view.step];
        if (output) {
          output.classList.toggle('high', Boolean(pwm));
          output.setAttribute('aria-label', pwm ? 'LED 点亮' : 'LED 熄灭');
        }
        const player = host.querySelector('[data-lab-action="play"]');
        player.textContent = '播放';
        player.setAttribute('aria-pressed', 'false');
      }
    }
    host.oninput = scrub;
  }

  globalThis.QUEST_VISUALS = { paint, stop, waveforms };
})();
