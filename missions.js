(() => {
  const select = (label, values, initial = 0) => ({ label, values, initial });
  const unit = (values, suffix) => values.map(value => [value, value + ' ' + suffix]);
  const mission = (id, title, brief, target, guide, controls, simulate, quiz, code) =>
    ({ id, title, brief, target, guide, controls, simulate, quiz, code });
  const quiz = (question, choices, answer, why) => ({ question, choices, answer, why });
  const run = (pass, reading, detail, traces = []) => ({ pass, reading, detail, traces });
  const bool = value => Number(Boolean(value));
  const fixed = (value, precision = 2) => Number(value.toFixed(precision));
  const bits = value => value.toString(2).padStart(4, '0');
  const snippet = lines => lines.join('\n');
  const vectors = [[0, 0], [0, 1], [1, 0], [1, 1]];
  const models = {
    rcVoltage: (resistance, capacitance, time) => 3.3 * (1 - Math.exp(-time / (resistance * capacitance))),
    i2cVoltage: (resistance, time) => 3.3 * (1 - Math.exp(-time / (100 * resistance))),
    amplifier: (feedback, input) => Math.min(input * (1 + feedback / 10), 3.3),
    captureD: (trigger, previous, next) => {
      if (trigger === 'level') return Boolean(next);
      return trigger === 'rise' ? next > previous : next < previous;
    },
  };

  const chapters = [
    {
      id: 'circuit', title: '电路初探', difficulty: '入门', icon: 'bolt', color: 'green',
      summary: '点亮第一颗 LED，用电压和电流解开基础电路谜题。',
      missions: [
        mission('led', '点亮第一颗 LED', '工位指示灯还没亮。把电源、限流电阻和 LED 接成一条可工作的回路。',
          '让 5 V 电源驱动正向压降约 2 V 的 LED，电流保持在 8–12 mA。',
          ['LED 导通需要电流从阳极流向阴极，同时回路闭合。', '串联限流电阻近似满足 I = (V电源 − V正向) / R。'],
          [select('回路开关', [[0, '断开'], [1, '闭合']]), select('LED 极性', [[0, '反向'], [1, '正向']]), select('限流电阻', unit([100, 220, 330, 1000], 'Ω'))],
          ([closed, forward, resistance]) => {
            const current = closed && forward ? 3000 / resistance : 0;
            return run(current >= 8 && current <= 12, fixed(current) + ' mA',
              !closed ? '开关断开，回路没有电流。' : !forward ? 'LED 反向接入，教学模型中不导通。' :
              current > 12 ? '电流超过目标范围，试着增大电阻。' : current < 8 ? '电流低于目标范围，试着减小电阻。' : 'LED 已点亮，电流满足规格。');
          },
          quiz('保持 5 V 供电和正向接法，增大限流电阻后，电流会怎样？', ['增大', '减小', '保持不变'], 1, '压差近似不变时，电流与电阻成反比。')),
        mission('ohm', '找到正确的测量档', '电阻支路已经装好，使用虚拟万用表核对电流。',
          '测出 3.3 V 电源接在 1 kΩ 电阻两端时的支路电流。',
          ['理想电阻遵循 I = V / R。', '测电流时断开支路，把电流表串入回路。'],
          [select('万用表档位', [['V', '直流电压'], ['A', '直流电流'], ['R', '电阻']]), select('表笔连接', [[0, '并联'], [1, '串联']])],
          ([mode, series]) => {
            if (mode === 'A' && series) return run(true, '3.30 mA', '已成功读取支路电流。');
            if (mode === 'V' && !series) return run(false, '3.30 V', '已测到支路电压，任务要求直接测电流。');
            return run(false, '连接不匹配', '用直流电流档，并把表串入待测支路。');
          },
          quiz('这项实验中，电阻两端的电压升到 6.6 V，电流会变为多少？', ['1.65 mA', '3.30 mA', '6.60 mA'], 2, '6.6 V ÷ 1 kΩ = 6.6 mA。')),
        mission('divider', '搭出 1.65 V 分压点', '传感器要用半电源电压作参考点，挑一对合适的电阻。',
          '在 3.3 V 输入下得到 1.65 V ± 0.05 V，静态分压电流不超过 0.2 mA。',
          ['空载 Vout = Vin × R下 / (R上 + R下)。', '分压器一直消耗 Vin / (R上 + R下) 的电流。'],
          [select('上臂电阻', unit([1, 4.7, 10], 'kΩ')), select('下臂电阻', unit([1, 4.7, 10], 'kΩ'), 1)],
          ([top, bottom]) => {
            const voltage = 3.3 * bottom / (top + bottom);
            const current = 3.3 / (top + bottom);
            return run(Math.abs(voltage - 1.65) <= 0.05 && current <= 0.2, fixed(voltage) + ' V',
              '静态电流 ' + fixed(current, 3) + ' mA。需要同时满足电压和电流规格。');
          },
          quiz('接上有限输入电阻的负载后，下臂等效电阻通常会怎样？', ['变小', '变大', '保持不变'], 0, '负载和下臂电阻并联，等效电阻减小。')),
      ],
    },
    {
      id: 'analog', title: '模拟信号', difficulty: '进阶', icon: 'wave', color: 'violet',
      summary: '调出合适的充电时间、信号增益和 ADC 读数。',
      missions: [
        mission('rc', '调出 RC 延时', '电源接通后，电容电压需要一段时间才能上升。',
          '使 3.3 V 阶跃输入后 10 ms 的电容电压落在 1.9–2.2 V。',
          ['时间常数 τ = R × C。以 kΩ 和 µF 为单位相乘，结果是 ms。', '电容从 0 V 开始充电时，V(t) = Vin × (1 − e^(−t/τ))。在一个 τ 时约达到终值的 63%。'],
          [select('串联电阻', unit([1, 4.7, 10], 'kΩ')), select('电容', unit([0.1, 1, 10], 'µF'))],
          ([resistance, capacitance]) => {
            const tau = resistance * capacitance;
            const voltage = models.rcVoltage(resistance, capacitance, 10);
            return run(voltage >= 1.9 && voltage <= 2.2, fixed(voltage) + ' V', 'τ = ' + fixed(tau) + ' ms，读数取自 t = 10 ms。');
          },
          quiz('选择更大的电容后，达到同一目标电压需要的时间会怎样？', ['变短', '变长', '保持不变'], 1, '电容增大会增大时间常数，电压上升更慢。')),
        mission('amp', '放大微弱信号', '把 0.4 V 传感器信号送进同相放大器，目标电平稍高一些。',
          '把 0.4 V 放大到 1.9–2.1 V，输出不得触及 3.3 V 上限。',
          ['同相放大器的理想增益 A = 1 + Rf / Rg。', '本关固定 Rg = 10 kΩ，并用 0–3.3 V 理想输出范围教学。'],
          [select('反馈电阻 Rf', unit([10, 20, 40, 100], 'kΩ'))],
          ([feedback]) => {
            const gain = 1 + feedback / 10;
            const ideal = 0.4 * gain;
            return run(ideal >= 1.9 && ideal <= 2.1, fixed(models.amplifier(feedback, 0.4)) + ' V',
              '增益为 ' + gain + ' 倍。' + (ideal >= 3.3 ? '输出触及电源上限，发生削顶。' : '当前输出位于模型的线性区。'));
          },
          quiz('相同输入下，Rf 从 40 kΩ 提高到 100 kΩ，仿真中的 3.3 V 读数表示什么？', ['理想放大到 4.4 V', '输出触及上限', '输入电压也升到 3.3 V'], 1, '理想输出要求 4.4 V，模型的输出被限制在 3.3 V。')),
        mission('adc', '把电压读成数字', '将输入电压量化为数字码，再核对采样结果。',
          '将 1.8 V 输入映射成 4 位 ADC 的数字码 9。',
          ['这个理想 ADC 有 16 个量化区间，最低码为 0，最高码为 15。', '本关采用向下取整：code = floor(16 × Vin / Vref)，并在 0–15 之间限幅。'],
          [select('ADC 参考电压', unit([1.8, 2.5, 3, 3.3], 'V'))],
          ([reference]) => {
            const code = Math.min(15, Math.floor(16 * 1.8 / reference));
            return run(code === 9, bits(code) + '₂', '十进制码 ' + code + '，每个量化区间宽 ' + fixed(reference * 1000 / 16, 1) + ' mV。');
          },
          quiz('参考电压固定时，从 4 位升级到 5 位，理想量化区间宽度怎么变？', ['加倍', '减半', '不变'], 1, '量化区间增加为 32 个，单个区间宽度减半。')),
      ],
    },
    {
      id: 'digital', title: '数字逻辑', difficulty: '入门', icon: 'logic', color: 'blue',
      summary: '用二进制、逻辑门和时序约束控制数字信号。',
      missions: [
        mission('binary', '解开二进制门锁', '用移位后的 4 位数为工位面板解锁。',
          '选择一个 4 位输入，经逻辑左移一位后，让输出在 4 位内等于 1010₂。',
          ['逻辑左移一位，低位补 0，高位超出 4 位的部分丢弃。', '例如 0011₂ 左移一位得到 0110₂。'],
          [select('4 位输入', [3, 4, 5, 6].map(value => [value, bits(value)]))],
          ([value]) => {
            const shifted = (value * 2) % 16;
            return run(shifted === 10, bits(shifted) + '₂', bits(value) + ' 左移一位得到 ' + bits(shifted) + '。');
          },
          quiz('1001₂ 逻辑左移一位后，只保留低 4 位，结果是什么？', ['0010₂', '0011₂', '1100₂'], 0, '最高位的 1 丢弃，最低位补 0。')),
        mission('gate', '组合两个开关', '给双按钮面板选一个逻辑门，两个输入分别是 A 和 B。',
          '只有一个开关打开时输出 1。两个开关状态相同时输出 0。',
          ['AND 在两个输入都为 1 时输出 1。OR 在至少一个输入为 1 时输出 1。', 'XOR 在两个输入不同时输出 1。XNOR 是 XOR 的反相。'],
          [select('逻辑门', [['and', 'AND'], ['or', 'OR'], ['xor', 'XOR'], ['xnor', 'XNOR']])],
          ([gate]) => {
            const operations = { and: (a, b) => a & b, or: (a, b) => a | b, xor: (a, b) => a ^ b, xnor: (a, b) => 1 ^ a ^ b };
            const output = vectors.map(([a, b]) => operations[gate](a, b));
            return run(gate === 'xor', 'Y = ' + output.join(' '), '测试顺序：AB = 00、01、10、11。',
              [['A', vectors.map(pair => pair[0])], ['B', vectors.map(pair => pair[1])], ['Y', output]]);
          },
          quiz('XOR 的一个输入固定为 0 时，输出是什么？', ['始终为 0', '等于另一个输入', '等于另一个输入的反相'], 1, '0 XOR 0 = 0，1 XOR 0 = 1。')),
        mission('setup', '给数据留够建立时间', '两个寄存器通过一段组合逻辑连接。选一个合适的系统时钟。',
          '数据到达路径为 7 ns，接收端建立时间为 2 ns。选择能满足建立时间的最高可选频率。',
          ['简化约束：周期 ≥ 数据到达时间 + 建立时间。本关忽略时钟偏斜、不确定性和保持时间。', '时钟周期用 ns 表示时，T = 1000 / f(MHz)。'],
          [select('时钟频率', unit([50, 100, 125, 200], 'MHz'), 2)],
          ([frequency]) => {
            const margin = 1000 / frequency - 9;
            return run(frequency === 100, fixed(margin) + ' ns', margin < 0 ? '建立时间余量为负。' : '建立时间余量合格。还需验证所选频率是否是满足要求的最高选项。');
          },
          quiz('如果组合逻辑路径变长，建立时间余量怎么变？', ['增大', '减小', '保持不变'], 1, '数据更晚到达，留给建立时间的余量减小。')),
      ],
    },
    {
      id: 'board', title: '接口与电路板', difficulty: '进阶', icon: 'board', color: 'orange',
      summary: '配置 I²C 和 SPI，给板上的 IC 选好去耦位置。',
      missions: [
        mission('i2c', '给 I²C 总线加上拉', '总线走线和器件形成了 100 pF 等效电容，选择一组上拉电阻。',
          '在 3.3 V 总线上，使上升时间 ≤ 300 ns、低电平灌电流 ≤ 3 mA。',
          ['开漏输出主动拉低总线，上拉电阻把释放后的总线拉高。', '本关用 tr ≈ 0.8473 × R × C 估算 30% 到 70% 的上升时间，并用 3.3 V / R 近似灌电流。'],
          [select('SDA 与 SCL 上拉电阻', unit([1, 2.2, 4.7, 10], 'kΩ'), 2)],
          ([resistance]) => {
            const rise = 84.73 * resistance;
            const current = 3.3 / resistance;
            return run(rise <= 300 && current <= 3, fixed(rise, 1) + ' ns', '低电平灌电流约 ' + fixed(current) + ' mA。');
          },
          quiz('减小上拉电阻会带来什么变化？', ['上升更快，灌电流更大', '上升更快，灌电流更小', '上升更慢，灌电流更大'], 0, '较小电阻缩短 RC 充电时间，同时增加低电平时的电流。')),
        mission('spi', '和 SPI 外设对齐', '外设要求时钟空闲为高，数据在第二个时钟边沿采样。',
          '选择正确的 CPOL 和 CPHA，读回外设发送的 1010。',
          ['CPOL 决定空闲电平：0 为低、1 为高。', 'CPHA = 0 在每位的第一个边沿采样，CPHA = 1 在第二个边沿采样。'],
          [select('CPOL', [[0, '0 · 空闲低'], [1, '1 · 空闲高']]), select('CPHA', [[0, '0 · 第一个边沿'], [1, '1 · 第二个边沿']])],
          ([polarity, phase]) => {
            const pass = polarity === 1 && phase === 1;
            const clock = Array.from({ length: 9 }, (_, index) => index % 2 ? 1 - polarity : polarity);
            const sample = clock.map((_, index) => bool(index > 0 && index % 2 === (phase ? 0 : 1)));
            return run(pass, pass ? '1010₂' : '采样配置错误', '当前 SPI 模式为 Mode ' + (polarity * 2 + phase) + '。',
              [['SCLK', clock], ['SAMPLE', sample]]);
          },
          quiz('当 CPOL = 1 时，第一个有效时钟边沿是哪一种？', ['上升沿', '下降沿', '由数据值决定'], 1, '时钟空闲为高，第一个跳变从高到低。')),
        mission('decoupling', '把去耦电容放对位置', '板上 IC 已预留一个 100 nF 去耦位。检查 VDD 到地的瞬态回路。',
          '选出使电容、VDD 引脚和地回路最紧凑的布局。',
          ['去耦电容为瞬态电流提供局部路径。短连线和邻近的地过孔能减小回路面积与寄生电感。', '本关使用示意布局，实际设计还要考虑封装、叠层与芯片数据手册。'],
          [select('电容与引脚距离', [[0, '10 mm'], [1, '1 mm']]), select('地回流路径', [[0, '绕行到远处过孔'], [1, '焊盘旁直下地平面']])],
          ([near, via]) => run(near && via, near && via ? '紧凑回路' : '回路仍偏长',
            !near ? '尝试靠近 VDD 引脚放置。' : !via ? '供电走线已很短，缩短地回流路径还能改善布局。' : '供电与地回流都走短路径。'),
          quiz('为什么旁边有 VDD 引脚，地过孔也仍然要靠近电容？', ['让焊盘更大', '减小整个瞬态电流回路', '改变电容标称容量'], 1, '供电和地都属于同一回路，一侧绕长仍会增大寄生电感。')),
      ],
    },
    {
      id: 'fpga-core', title: 'FPGA 起步', difficulty: 'FPGA', icon: 'cpu', color: 'green',
      summary: '配置 MUX、LUT 与 D 触发器，读懂第一段 Verilog。',
      missions: [
        mission('mux', '接通第一个 MUX', '用选择信号切换两路数据，观察仿真输出。',
          'S = 0 时选择 A，S = 1 时选择 B。测试台覆盖 A、B、S 的全部 8 种组合。',
          ['二选一多路选择器（MUX）是组合逻辑。输出随输入和选择信号改变。', 'Verilog 的 condition ? x : y 表示条件为真时选 x，否则选 y。'],
          [select('S = 0 时输出', [['b', 'B'], ['a', 'A']]), select('S = 1 时输出', [['a', 'A'], ['b', 'B']])],
          ([zero, one]) => {
            const a = [0, 0, 0, 0, 1, 1, 1, 1];
            const b = [0, 0, 1, 1, 0, 0, 1, 1];
            const s = [0, 1, 0, 1, 0, 1, 0, 1];
            const out = s.map((bit, i) => (bit ? one : zero) === 'a' ? a[i] : b[i]);
            const correct = out.filter((bit, i) => bit === (s[i] ? b[i] : a[i])).length;
            return run(correct === 8, correct + ' / 8 向量', '逐列核对 S、A、B 与 Y 的对应关系。', [['A', a], ['B', b], ['S', s], ['Y', out]]);
          },
          quiz('这段 MUX 是什么类型的逻辑？', ['组合逻辑', '需要时钟的时序逻辑', '模拟放大电路'], 0, '它直接由当前输入决定，无需时钟与状态。'),
          ([zero, one]) => 'assign y = s ? ' + one + ' : ' + zero + ';'),
        mission('lut', '写入一张 LUT 真值表', '给一张 2 输入查找表写入 4 位配置，让它判断数据的奇偶性。',
          '当 A、B 中恰好有一个 1 时输出 1，其他情况输出 0。这里计算的是输入数据的奇偶性，输出 1 代表数据中 1 的数量为奇数。',
          ['LUT 可以理解为用输入作地址的小型查找表。本关输入 {A,B} 为 00、01、10、11，分别访问 LUT[0] 到 LUT[3]。', 'Verilog 位向量字面量按高位到低位书写，例如 4\'b1000 的 bit 3 是 1。'],
          vectors.map(([a, b]) => select('地址 ' + a + b, [[0, '0'], [1, '1']])),
          config => {
            const correct = config.filter((bit, i) => bit === (vectors[i][0] ^ vectors[i][1])).length;
            return run(correct === 4, correct + ' / 4 向量', '地址顺序：00、01、10、11。',
              [['A', [0, 0, 1, 1]], ['B', [0, 1, 0, 1]], ['Y', config]]);
          },
          quiz('采用 {A,B} 作索引，当 A=1、B=0 时读哪一位？', ['LUT[1]', 'LUT[2]', 'LUT[3]'], 1, '{1,0} 是二进制 10，即十进制 2。'),
          config => snippet(["localparam [3:0] LUT = 4'b" + [...config].reverse().join('') + ';', 'assign y = LUT[{a, b}];'])),
        mission('dff', '在上升沿锁存数据', '有一串不断变化的 D 信号。用触发器存住边沿到来时的数据。',
          '让 Q 仅在 CLK 上升沿采样 D，在其他采样点保持此前值。测试台从 Q=0 开始。',
          ['D 触发器只在指定时钟边沿存入 D，并保持到下一次有效边沿。', '在 Verilog 时钟块中，通常用非阻塞赋值 <= 更新寄存器。'],
          [select('更新条件', [['level', '时钟为高'], ['fall', '下降沿'], ['rise', '上升沿']])],
          ([trigger]) => {
            const clock = [0, 1, 1, 0, 0, 1, 1, 0];
            const data = [0, 1, 0, 0, 1, 0, 1, 1];
            let q = 0;
            const output = clock.map((bit, i) => {
              const previous = clock[i - 1] ?? 0;
              if (models.captureD(trigger, previous, bit)) q = data[i];
              return q;
            });
            return run(trigger === 'rise', 'Q = ' + output.join(' '), '高电平中途 D 有变化，这些变化应在波形上和边沿采样区分开。',
              [['CLK', clock], ['D', data], ['Q', output]]);
          },
          quiz('CLK 保持高电平时，D 在两个上升沿之间变化，Q 会怎样？', ['立即跟随 D', '保持上一次采样值', '每次切换为 0'], 1, '边沿触发器在下一次有效边沿到来前保持原值。'),
          ([trigger]) => trigger === 'level' ? 'always @* if (clk) q = d;' :
            'always @(' + (trigger === 'rise' ? 'posedge' : 'negedge') + ' clk) q <= d;'),
      ],
    },
    {
      id: 'fpga-build', title: 'FPGA 实战', difficulty: 'FPGA', icon: 'pulse', color: 'pink',
      summary: '让计数器和 PWM 跑起来，完成带复位的调光模块。',
      missions: [
        mission('counter', '打出四拍节奏', '调好计数器回卷点，生成周期性的单拍使能信号。',
          '计数器以 0 起步，每 4 个时钟周期产生一次 tick。tick 仅维持一拍。',
          ['计数器从 0 数到终值，再回到 0。总周期是终值 + 1。', '本关的 tick 是一个时钟使能脉冲，可在同一时钟域中使用。'],
          [select('计数器回卷终值', [[2, '2'], [3, '3'], [4, '4'], [7, '7']])],
          ([last]) => {
            const tick = Array.from({ length: 12 }, (_, i) => bool(i % (last + 1) === last));
            return run(last === 3, last + 1 + ' 拍 / 次', '从计数值 0 开始观察 12 拍。', [['TICK', tick]]);
          },
          quiz('要每 8 拍产生 1 次 tick，从 0 起数的终值是多少？', ['6', '7', '8'], 1, '0 到 7 一共有 8 个计数状态。'),
          ([last]) => snippet(['assign tick = (count == ' + last + ');', 'always @(posedge clk) begin', '    if (rst || tick) count <= 0;', '    else count <= count + 1;', 'end'])),
        mission('pwm', '把 LED 调到 25%', '用计数器和一个比较器控制 PWM 的高电平宽度。',
          'PWM 周期固定为 8 拍，输出每个周期保持 2 拍高电平。',
          ['占空比 = 高电平拍数 / 每周期拍数。', '计数器遍历 0–7。用 count < high_count 比较，等于阈值时输出低电平。'],
          [select('高电平拍数 high_count', [[1, '1 拍'], [2, '2 拍'], [4, '4 拍'], [6, '6 拍']])],
          ([high]) => {
            const wave = Array.from({ length: 16 }, (_, i) => bool(i % 8 < high));
            return run(high === 2, high * 12.5 + '%', '示波窗口包含两个周期，每周期 ' + high + ' 拍高电平。', [['PWM', wave]]);
          },
          quiz('周期固定 8 拍，想要 75% 占空比，应选多少拍高电平？', ['2 拍', '4 拍', '6 拍'], 2, '8 × 75% = 6 拍。'),
          ([high]) => snippet(['// count：3 位计数器，按 0 到 7 循环', 'assign pwm = (count < ' + high + ');'])),
        mission('capstone', '终局挑战：调光控制器', '整合计数器、PWM 与同步复位。让控制器在复位窗口内可靠熄灯。',
          '采用 4 拍周期、50% 占空比。RST = 1 时 PWM 强制为 0，且在时钟上升沿把计数器清零。',
          ['周期由回卷终值决定，高电平拍数由 PWM 比较阈值决定。', '同步复位在上升沿清零计数器。PWM 输出另用 rst 组合屏蔽，在复位有效时立即置低。'],
          [select('回卷终值', [[1, '1'], [3, '3'], [7, '7']], 2), select('高电平拍数', [[1, '1 拍'], [2, '2 拍'], [4, '4 拍']], 2), select('复位处理', [['none', '不启用'], ['reset', '只清零'], ['mask', '清零并关闭 PWM']])],
          ([last, high, reset]) => {
            const rst = [0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0];
            let count = 0;
            const pwm = rst.map(active => {
              const output = bool(count < high && !(active && reset === 'mask'));
              count = (active && reset !== 'none') || count === last ? 0 : count + 1;
              return output;
            });
            const checks = [last === 3, Math.min(last + 1, high) * 2 === last + 1, reset === 'mask'];
            return run(checks.every(Boolean), checks.filter(Boolean).length + ' / 3 检查',
              ['周期', '占空比', '复位'].map((label, i) => label + (checks[i] ? '通过' : '待调整')).join(' · ') + '。波形每列表示一个周期起点的输入与输出，计数器在该列末尾的上升沿更新。',
              [['RST', rst], ['PWM', pwm]]);
          },
          quiz('如果只在复位时把计数器清零，且 high_count = 2，为什么 PWM 仍可能为高？', ['0 小于 2，PWM 比较器输出 1', '清零会把 high_count 也清零', '复位会自动反相 PWM'], 0, '清零后比较条件依然成立。复位期间熄灯还需要屏蔽 PWM。'),
          ([last, high, reset]) => snippet(['reg [2:0] count;', 'always @(posedge clk) begin',
            '    if (' + (reset === 'none' ? '' : 'rst || ') + 'count == ' + last + ') count <= 0;',
            '    else count <= count + 1;', 'end',
            'assign pwm = ' + (reset === 'mask' ? '!rst && ' : '') + '(count < ' + high + ');'])),
      ],
    },
  ];

  const quests = chapters.flatMap(chapter => chapter.missions);
  if (typeof module !== 'undefined') module.exports = { chapters, quests, models };
  else globalThis.QUEST_DATA = { chapters, quests, models };
})();
