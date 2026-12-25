# 硬件闯关 · Circuit Quest

[打开 GitHub Pages](https://oakley-gif.github.io/hardware-quest/) · [进入 FPGA 专区](https://oakley-gif.github.io/hardware-quest/#fpga)

交互式中文硬件学习游戏。每关先在实验台上操作并观察变化，达到目标后验证实验，再回答一道挑战题。首次通关获得 100 XP，并解锁同阶段的下一关。各阶段都可以从第 1 关开始，学习 FPGA 无需先完成硬件基础关卡。

| 阶段 | 三个关卡 |
| --- | --- |
| 电路初探 | LED 限流、万用表测量、分压 |
| 模拟信号 | RC 延时、同相放大、ADC 量化 |
| 数字逻辑 | 二进制移位、逻辑门、建立时间 |
| 接口与电路板 | I²C 上拉、SPI 模式、PCB 去耦 |
| FPGA 起步 | MUX、LUT、D 触发器 |
| FPGA 实战 | 计数器、PWM、带复位的调光模块 |

在首页可以试玩 LED 回路。在关卡中可直接切换元件、拨动逻辑输入、拖动曲线探针，或逐拍查看 PWM 和 SPI 波形。FPGA 关卡展示由当前设置生成的 Verilog 片段。仿真、测试向量和波形由浏览器里的教学模型生成。Verilog 片段供对照学习，上板需要补充完整模块、目标器件约束与测试。

## 本地运行

保留目录结构，使用现代浏览器打开 `index.html`，或在仓库根目录执行 `python -m http.server 8000` 后访问 <http://localhost:8000>。无需安装依赖或构建。

进度保存在当前浏览器。可从「闯关档案」导出 JSON，并在其他浏览器导入以合并进度。

## 维护与发布

- `missions.js` 定义关卡、实验模型、挑战题和 Verilog 片段。
- `visuals.js` 绘制可操作的电路、曲线和波形。
- `app.js` 处理界面、路由和通关进度。
- GitHub Pages 从 `main` 分支的根目录发布。

学习地图、实验与经验值的玩法受到 [硬件工坊](https://melody-ly.github.io/hardware-workshop/) 启发。
