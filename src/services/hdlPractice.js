const STORAGE_KEY = 'chipllm_hdl_practice_progress'

export const practiceProblems = [
  {
    id: 'not_gate',
    title: '入门：非门',
    level: '入门',
    category: '组合逻辑',
    source: 'ChipLLM 原创演示题',
    description: '实现一个一位非门，输出 out 等于输入 in 的取反。',
    moduleName: 'top_module',
    ports: 'input wire in, output wire out',
    starter: `module top_module(
    input wire in,
    output wire out
);

    // 在这里补全逻辑

endmodule`,
    solutionHint: '组合逻辑建议使用 assign out = ~in;',
    checks: [
      { label: '包含 top_module 模块', test: code => hasModule(code, 'top_module') },
      { label: '声明输入 in 和输出 out', test: code => /\binput\b[\s\S]*\bin\b/.test(code) && /\boutput\b[\s\S]*\bout\b/.test(code) },
      { label: '使用取反逻辑', test: code => /assign\s+out\s*=\s*~\s*in\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, in: 0, out: 1 },
      { t: 10, in: 1, out: 0 },
      { t: 20, in: 0, out: 1 },
      { t: 30, in: 1, out: 0 }
    ]
  },
  {
    id: 'and_gate',
    title: '基础：二输入与门',
    level: '基础',
    category: '组合逻辑',
    source: 'ChipLLM 原创演示题',
    description: '实现二输入与门，只有 a 和 b 同时为 1 时，out 输出 1。',
    moduleName: 'top_module',
    ports: 'input wire a, input wire b, output wire out',
    starter: `module top_module(
    input wire a,
    input wire b,
    output wire out
);

    // 在这里补全逻辑

endmodule`,
    solutionHint: '可以写 assign out = a & b;',
    checks: [
      { label: '包含 top_module 模块', test: code => hasModule(code, 'top_module') },
      { label: '声明 a、b、out 端口', test: code => /\ba\b/.test(code) && /\bb\b/.test(code) && /\bout\b/.test(code) },
      { label: '实现与逻辑', test: code => /assign\s+out\s*=\s*a\s*&\s*b\s*;/.test(normalize(code)) || /assign\s+out\s*=\s*b\s*&\s*a\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, a: 0, b: 0, out: 0 },
      { t: 10, a: 0, b: 1, out: 0 },
      { t: 20, a: 1, b: 0, out: 0 },
      { t: 30, a: 1, b: 1, out: 1 }
    ]
  },
  {
    id: 'mux2',
    title: '基础：二选一 MUX',
    level: '基础',
    category: '组合逻辑',
    source: 'ChipLLM 原创演示题',
    description: '实现 2:1 多路选择器。sel 为 0 时输出 a，sel 为 1 时输出 b。',
    moduleName: 'top_module',
    ports: 'input wire a, input wire b, input wire sel, output wire out',
    starter: `module top_module(
    input wire a,
    input wire b,
    input wire sel,
    output wire out
);

    // 在这里补全逻辑

endmodule`,
    solutionHint: '可以使用三目运算符：assign out = sel ? b : a;',
    checks: [
      { label: '包含 top_module 模块', test: code => hasModule(code, 'top_module') },
      { label: '声明 sel 选择信号', test: code => /\bsel\b/.test(code) },
      { label: '根据 sel 选择 a 或 b', test: code => /assign\s+out\s*=\s*sel\s*\?\s*b\s*:\s*a\s*;/.test(normalize(code)) || /if\s*\(\s*sel\s*\)/.test(code) }
    ],
    waves: [
      { t: 0, sel: 0, a: 0, b: 1, out: 0 },
      { t: 10, sel: 0, a: 1, b: 0, out: 1 },
      { t: 20, sel: 1, a: 1, b: 0, out: 0 },
      { t: 30, sel: 1, a: 0, b: 1, out: 1 }
    ]
  },
  {
    id: 'dff_async',
    title: '时序：异步复位 D 触发器',
    level: '进阶',
    category: '时序逻辑',
    source: 'ChipLLM 原创演示题',
    description: '实现一个带低有效异步复位的 D 触发器。rst_n 为 0 时 q 立即清零，否则在时钟上升沿采样 d。',
    moduleName: 'top_module',
    ports: 'input wire clk, input wire rst_n, input wire d, output reg q',
    starter: `module top_module(
    input wire clk,
    input wire rst_n,
    input wire d,
    output reg q
);

    // 在这里补全逻辑

endmodule`,
    solutionHint: '敏感列表应包含 posedge clk or negedge rst_n，时序赋值使用 <=。',
    checks: [
      { label: '包含时钟上升沿触发', test: code => /posedge\s+clk/.test(code) },
      { label: '包含低有效异步复位', test: code => /negedge\s+rst_n/.test(code) && /if\s*\(\s*!\s*rst_n\s*\)/.test(code) },
      { label: '使用非阻塞赋值', test: code => /q\s*<=/.test(code) },
      { label: '没有在设计模块里使用 # 延时', test: code => !/#\s*\d+/.test(stripComments(code)) }
    ],
    waves: [
      { t: 0, clk: 0, rst_n: 0, d: 1, q: 0 },
      { t: 10, clk: 1, rst_n: 1, d: 1, q: 1 },
      { t: 20, clk: 0, rst_n: 1, d: 0, q: 1 },
      { t: 30, clk: 1, rst_n: 1, d: 0, q: 0 }
    ]
  },
  {
    id: 'counter4',
    title: '综合：4 位计数器',
    level: '进阶',
    category: '时序逻辑',
    source: 'ChipLLM 原创演示题',
    description: '实现带低有效异步复位和使能信号 en 的 4 位计数器。en 为 1 时每个时钟上升沿加 1。',
    moduleName: 'top_module',
    ports: 'input wire clk, input wire rst_n, input wire en, output reg [3:0] count',
    starter: `module top_module(
    input wire clk,
    input wire rst_n,
    input wire en,
    output reg [3:0] count
);

    // 在这里补全逻辑

endmodule`,
    solutionHint: `always @(posedge clk or negedge rst_n)，复位 count <= 4'd0，使能时 count <= count + 1'b1。`,
    checks: [
      { label: '声明 4 位 count', test: code => /output\s+reg\s*\[\s*3\s*:\s*0\s*\]\s*count/.test(normalize(code)) },
      { label: '包含异步复位时序块', test: code => /posedge\s+clk/.test(code) && /negedge\s+rst_n/.test(code) },
      { label: '包含 en 使能判断', test: code => /if\s*\(\s*en\s*\)/.test(code) },
      { label: '计数器执行加一', test: code => /count\s*<=\s*count\s*\+\s*(1'b1|4'd1|1)/.test(normalize(code)) },
      { label: '没有不可综合延时', test: code => !/#\s*\d+/.test(stripComments(code)) }
    ],
    waves: [
      { t: 0, clk: 0, rst_n: 0, en: 1, count: 0 },
      { t: 10, clk: 1, rst_n: 1, en: 1, count: 1 },
      { t: 20, clk: 1, rst_n: 1, en: 1, count: 2 },
      { t: 30, clk: 1, rst_n: 1, en: 0, count: 2 },
      { t: 40, clk: 1, rst_n: 1, en: 1, count: 3 }
    ]
  },
  {
    id: 've_zero',
    title: 'VerilogEval：常量 0 输出',
    level: '入门',
    category: '组合逻辑',
    source: 'VerilogEval / HDLBits 风格精选',
    description: '实现一个没有输入、输出恒为 0 的模块。',
    moduleName: 'top_module',
    ports: 'output wire zero',
    starter: `module top_module(
    output wire zero
);

    // 输出恒为 0

endmodule`,
    solutionHint: "使用 assign zero = 1'b0;",
    checks: [
      { label: '包含 top_module 模块', test: code => hasModule(code, 'top_module') },
      { label: '声明输出 zero', test: code => /\boutput\b[\s\S]*\bzero\b/.test(code) },
      { label: '输出常量 0', test: code => /assign\s+zero\s*=\s*(1'b0|0)\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, zero: 0 },
      { t: 10, zero: 0 },
      { t: 20, zero: 0 }
    ]
  },
  {
    id: 've_wire',
    title: 'VerilogEval：连线赋值',
    level: '入门',
    category: '组合逻辑',
    source: 'VerilogEval / HDLBits 风格精选',
    description: '把输入 in 直接连接到输出 out，理解 wire 和 assign 的基础用法。',
    moduleName: 'top_module',
    ports: 'input wire in, output wire out',
    starter: `module top_module(
    input wire in,
    output wire out
);

    // 把输入连接到输出

endmodule`,
    solutionHint: '使用 assign out = in;',
    checks: [
      { label: '包含 top_module 模块', test: code => hasModule(code, 'top_module') },
      { label: '声明 in 和 out', test: code => /\bin\b/.test(code) && /\bout\b/.test(code) },
      { label: '直接连线赋值', test: code => /assign\s+out\s*=\s*in\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, in: 0, out: 0 },
      { t: 10, in: 1, out: 1 },
      { t: 20, in: 0, out: 0 }
    ]
  },
  {
    id: 've_vector_reverse',
    title: 'VerilogEval：8 位向量反转',
    level: '基础',
    category: '向量操作',
    source: 'VerilogEval / HDLBits 风格精选',
    description: '输入 8 位向量 in，输出 out 为位序反转后的结果。',
    moduleName: 'top_module',
    ports: 'input wire [7:0] in, output wire [7:0] out',
    starter: `module top_module(
    input wire [7:0] in,
    output wire [7:0] out
);

    // 反转位序

endmodule`,
    solutionHint: '可以使用拼接：assign out = {in[0], in[1], ..., in[7]};',
    checks: [
      { label: '声明 8 位输入输出', test: code => /\[\s*7\s*:\s*0\s*\]\s*in/.test(normalize(code)) && /\[\s*7\s*:\s*0\s*\]\s*out/.test(normalize(code)) },
      { label: '使用拼接操作', test: code => /\{[\s\S]*in\s*\[\s*0\s*\][\s\S]*in\s*\[\s*7\s*\][\s\S]*\}/.test(code) },
      { label: '输出赋值给 out', test: code => /assign\s+out\s*=/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, in: '8b00010010', out: '8b01001000' },
      { t: 10, in: '8b10100000', out: '8b00000101' }
    ]
  },
  {
    id: 've_nor',
    title: 'VerilogEval：NOR 门',
    level: '入门',
    category: '组合逻辑',
    source: 'VerilogEval / HDLBits 风格精选',
    description: '实现二输入或非门，out = ~(a | b)。',
    moduleName: 'top_module',
    ports: 'input wire a, input wire b, output wire out',
    starter: `module top_module(
    input wire a,
    input wire b,
    output wire out
);

    // 实现 NOR

endmodule`,
    solutionHint: '使用 assign out = ~(a | b);',
    checks: [
      { label: '声明 a、b、out', test: code => /\ba\b/.test(code) && /\bb\b/.test(code) && /\bout\b/.test(code) },
      { label: '实现或非逻辑', test: code => /assign\s+out\s*=\s*~\s*\(\s*a\s*\|\s*b\s*\)\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, a: 0, b: 0, out: 1 },
      { t: 10, a: 1, b: 0, out: 0 },
      { t: 20, a: 0, b: 1, out: 0 },
      { t: 30, a: 1, b: 1, out: 0 }
    ]
  },
  {
    id: 've_xnor',
    title: 'VerilogEval：XNOR 门',
    level: '入门',
    category: '组合逻辑',
    source: 'VerilogEval / HDLBits 风格精选',
    description: '实现二输入同或门，a 与 b 相同时 out 为 1。',
    moduleName: 'top_module',
    ports: 'input wire a, input wire b, output wire out',
    starter: `module top_module(
    input wire a,
    input wire b,
    output wire out
);

    // 实现 XNOR

endmodule`,
    solutionHint: '可以使用 assign out = ~(a ^ b); 或 assign out = a ~^ b;',
    checks: [
      { label: '声明 a、b、out', test: code => /\ba\b/.test(code) && /\bb\b/.test(code) && /\bout\b/.test(code) },
      { label: '实现同或逻辑', test: code => /assign\s+out\s*=\s*~\s*\(\s*a\s*\^\s*b\s*\)\s*;/.test(normalize(code)) || /assign\s+out\s*=\s*a\s*~\^\s*b\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, a: 0, b: 0, out: 1 },
      { t: 10, a: 1, b: 0, out: 0 },
      { t: 20, a: 0, b: 1, out: 0 },
      { t: 30, a: 1, b: 1, out: 1 }
    ]
  },
  {
    id: 've_popcount3',
    title: 'VerilogEval：3 位计数 1',
    level: '进阶',
    category: '组合逻辑',
    source: 'VerilogEval / HDLBits 风格精选',
    description: '输入 3 位向量 in，输出其中为 1 的 bit 个数。',
    moduleName: 'top_module',
    ports: 'input wire [2:0] in, output wire [1:0] out',
    starter: `module top_module(
    input wire [2:0] in,
    output wire [1:0] out
);

    // 统计 in 中 1 的个数

endmodule`,
    solutionHint: '组合逻辑可写 assign out = in[0] + in[1] + in[2];',
    checks: [
      { label: '声明 3 位输入和 2 位输出', test: code => /\[\s*2\s*:\s*0\s*\]\s*in/.test(normalize(code)) && /\[\s*1\s*:\s*0\s*\]\s*out/.test(normalize(code)) },
      { label: '使用三个 bit 求和', test: code => /in\s*\[\s*0\s*\]\s*\+\s*in\s*\[\s*1\s*\]\s*\+\s*in\s*\[\s*2\s*\]/.test(normalize(code)) },
      { label: '组合赋值给 out', test: code => /assign\s+out\s*=/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, in: '3b000', out: 0 },
      { t: 10, in: '3b101', out: 2 },
      { t: 20, in: '3b111', out: 3 }
    ]
  },
  {
    id: 've_half_adder',
    title: 'VerilogEval：半加器',
    level: '基础',
    category: '算术电路',
    source: 'VerilogEval / HDLBits 风格精选',
    description: '实现一位半加器，输入 a、b，输出 sum 和 cout。',
    moduleName: 'top_module',
    ports: 'input wire a, input wire b, output wire sum, output wire cout',
    starter: `module top_module(
    input wire a,
    input wire b,
    output wire sum,
    output wire cout
);

    // 实现半加器

endmodule`,
    solutionHint: 'sum 使用异或，cout 使用与：assign sum = a ^ b; assign cout = a & b;',
    checks: [
      { label: '声明 sum 和 cout', test: code => /\bsum\b/.test(code) && /\bcout\b/.test(code) },
      { label: 'sum 使用异或', test: code => /assign\s+sum\s*=\s*a\s*\^\s*b\s*;/.test(normalize(code)) || /assign\s+sum\s*=\s*b\s*\^\s*a\s*;/.test(normalize(code)) },
      { label: 'cout 使用与', test: code => /assign\s+cout\s*=\s*a\s*&\s*b\s*;/.test(normalize(code)) || /assign\s+cout\s*=\s*b\s*&\s*a\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, a: 0, b: 0, sum: 0, cout: 0 },
      { t: 10, a: 1, b: 0, sum: 1, cout: 0 },
      { t: 20, a: 1, b: 1, sum: 0, cout: 1 }
    ]
  },
  {
    id: 've_full_adder',
    title: 'VerilogEval：全加器',
    level: '进阶',
    category: '算术电路',
    source: 'VerilogEval / HDLBits 风格精选',
    description: '实现一位全加器，输入 a、b、cin，输出 sum 和 cout。',
    moduleName: 'top_module',
    ports: 'input wire a, input wire b, input wire cin, output wire sum, output wire cout',
    starter: `module top_module(
    input wire a,
    input wire b,
    input wire cin,
    output wire sum,
    output wire cout
);

    // 实现全加器

endmodule`,
    solutionHint: '常见写法：assign {cout, sum} = a + b + cin;',
    checks: [
      { label: '声明 cin、sum、cout', test: code => /\bcin\b/.test(code) && /\bsum\b/.test(code) && /\bcout\b/.test(code) },
      { label: '输出包含和与进位', test: code => /\{\s*cout\s*,\s*sum\s*\}/.test(code) || (/assign\s+sum\s*=/.test(normalize(code)) && /assign\s+cout\s*=/.test(normalize(code))) },
      { label: '使用 a、b、cin 三个输入', test: code => /\ba\b/.test(code) && /\bb\b/.test(code) && /\bcin\b/.test(code) }
    ],
    waves: [
      { t: 0, a: 0, b: 0, cin: 0, sum: 0, cout: 0 },
      { t: 10, a: 1, b: 0, cin: 1, sum: 0, cout: 1 },
      { t: 20, a: 1, b: 1, cin: 1, sum: 1, cout: 1 }
    ]
  },
  {
    id: 've_reduction',
    title: 'VerilogEval：归约运算',
    level: '基础',
    category: '向量操作',
    source: 'VerilogEval / HDLBits 风格精选',
    description: '输入 8 位向量 in，输出 and_out、or_out、xor_out 三种归约结果。',
    moduleName: 'top_module',
    ports: 'input wire [7:0] in, output wire and_out, output wire or_out, output wire xor_out',
    starter: `module top_module(
    input wire [7:0] in,
    output wire and_out,
    output wire or_out,
    output wire xor_out
);

    // 使用归约运算符

endmodule`,
    solutionHint: '归约写法：assign and_out = &in; assign or_out = |in; assign xor_out = ^in;',
    checks: [
      { label: '声明三个输出', test: code => /\band_out\b/.test(code) && /\bor_out\b/.test(code) && /\bxor_out\b/.test(code) },
      { label: '使用归约与', test: code => /assign\s+and_out\s*=\s*&\s*in\s*;/.test(normalize(code)) },
      { label: '使用归约或', test: code => /assign\s+or_out\s*=\s*\|\s*in\s*;/.test(normalize(code)) },
      { label: '使用归约异或', test: code => /assign\s+xor_out\s*=\s*\^\s*in\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, in: '8b11111111', and_out: 1, or_out: 1, xor_out: 0 },
      { t: 10, in: '8b00000001', and_out: 0, or_out: 1, xor_out: 1 }
    ]
  },
  {
    id: 've_dff',
    title: 'VerilogEval：D 触发器',
    level: '基础',
    category: '时序逻辑',
    source: 'VerilogEval / HDLBits 风格精选',
    description: '实现一个在 clk 上升沿采样 d 的 D 触发器。',
    moduleName: 'top_module',
    ports: 'input wire clk, input wire d, output reg q',
    starter: `module top_module(
    input wire clk,
    input wire d,
    output reg q
);

    // 实现 D 触发器

endmodule`,
    solutionHint: 'always @(posedge clk) q <= d;',
    checks: [
      { label: '包含 posedge clk', test: code => /posedge\s+clk/.test(code) },
      { label: 'q 使用非阻塞赋值采样 d', test: code => /q\s*<=\s*d\s*;/.test(normalize(code)) },
      { label: '没有 # 延时', test: code => !/#\s*\d+/.test(stripComments(code)) }
    ],
    waves: [
      { t: 0, clk: 0, d: 0, q: 'x' },
      { t: 10, clk: 1, d: 1, q: 1 },
      { t: 20, clk: 1, d: 0, q: 0 }
    ]
  },
  {
    id: 'or_gate',
    title: '入门：二输入或门',
    level: '入门',
    category: '组合逻辑',
    source: 'ChipLLM 原创扩展题',
    description: '实现二输入或门，只要 a、b 中任意一个为 1，out 就输出 1。',
    moduleName: 'top_module',
    ports: 'input wire a, input wire b, output wire out',
    starter: `module top_module(
    input wire a,
    input wire b,
    output wire out
);

    // 在这里补全或门逻辑

endmodule`,
    solutionHint: '使用 assign out = a | b;',
    checks: [
      { label: '包含 top_module 模块', test: code => hasModule(code, 'top_module') },
      { label: '声明 a、b、out 端口', test: code => /\ba\b/.test(code) && /\bb\b/.test(code) && /\bout\b/.test(code) },
      { label: '实现或逻辑', test: code => /assign\s+out\s*=\s*(a\s*\|\s*b|b\s*\|\s*a)\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, a: 0, b: 0, out: 0 },
      { t: 10, a: 0, b: 1, out: 1 },
      { t: 20, a: 1, b: 0, out: 1 },
      { t: 30, a: 1, b: 1, out: 1 }
    ]
  },
  {
    id: 'xor_gate',
    title: '入门：二输入异或门',
    level: '入门',
    category: '组合逻辑',
    source: 'ChipLLM 原创扩展题',
    description: '实现二输入异或门，a 与 b 不同时 out 输出 1。',
    moduleName: 'top_module',
    ports: 'input wire a, input wire b, output wire out',
    starter: `module top_module(
    input wire a,
    input wire b,
    output wire out
);

    // 在这里补全异或逻辑

endmodule`,
    solutionHint: '使用 assign out = a ^ b;',
    checks: [
      { label: '包含 top_module 模块', test: code => hasModule(code, 'top_module') },
      { label: '声明 a、b、out 端口', test: code => /\ba\b/.test(code) && /\bb\b/.test(code) && /\bout\b/.test(code) },
      { label: '实现异或逻辑', test: code => /assign\s+out\s*=\s*(a\s*\^\s*b|b\s*\^\s*a)\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, a: 0, b: 0, out: 0 },
      { t: 10, a: 0, b: 1, out: 1 },
      { t: 20, a: 1, b: 0, out: 1 },
      { t: 30, a: 1, b: 1, out: 0 }
    ]
  },
  {
    id: 'vector_copy4',
    title: '入门：4 位向量直连',
    level: '入门',
    category: '向量操作',
    source: '参考 HDLBits 风格，ChipLLM 重编',
    description: '把 4 位输入向量 in 原样连接到 4 位输出向量 out。',
    moduleName: 'top_module',
    ports: 'input wire [3:0] in, output wire [3:0] out',
    starter: `module top_module(
    input wire [3:0] in,
    output wire [3:0] out
);

    // 连接整个向量

endmodule`,
    solutionHint: '向量也可以直接 assign：assign out = in;',
    checks: [
      { label: '声明 4 位输入输出', test: code => /\[\s*3\s*:\s*0\s*\]\s*in/.test(normalize(code)) && /\[\s*3\s*:\s*0\s*\]\s*out/.test(normalize(code)) },
      { label: '直接连接输入输出向量', test: code => /assign\s+out\s*=\s*in\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, in: '4b0000', out: '4b0000' },
      { t: 10, in: '4b1010', out: '4b1010' },
      { t: 20, in: '4b1111', out: '4b1111' }
    ]
  },
  {
    id: 'bus_mux4',
    title: '基础：4 位二选一 MUX',
    level: '基础',
    category: '组合逻辑',
    source: '参考 HDLBits 风格，ChipLLM 重编',
    description: '在两组 4 位输入 a、b 之间选择。sel 为 0 时输出 a，否则输出 b。',
    moduleName: 'top_module',
    ports: 'input wire [3:0] a, input wire [3:0] b, input wire sel, output wire [3:0] out',
    starter: `module top_module(
    input wire [3:0] a,
    input wire [3:0] b,
    input wire sel,
    output wire [3:0] out
);

    // 根据 sel 选择一组向量

endmodule`,
    solutionHint: '三目运算符可以直接选择整个向量：assign out = sel ? b : a;',
    checks: [
      { label: '声明 4 位 a、b、out', test: code => /\[\s*3\s*:\s*0\s*\]\s*a/.test(normalize(code)) && /\[\s*3\s*:\s*0\s*\]\s*b/.test(normalize(code)) && /\[\s*3\s*:\s*0\s*\]\s*out/.test(normalize(code)) },
      { label: '使用 sel 选择 a 或 b', test: code => /assign\s+out\s*=\s*sel\s*\?\s*b\s*:\s*a\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, sel: 0, a: '4b0011', b: '4b1100', out: '4b0011' },
      { t: 10, sel: 1, a: '4b0011', b: '4b1100', out: '4b1100' },
      { t: 20, sel: 0, a: '4b1010', b: '4b0101', out: '4b1010' }
    ]
  },
  {
    id: 'equal4',
    title: '基础：4 位相等比较器',
    level: '基础',
    category: '比较电路',
    source: 'ChipLLM 原创扩展题',
    description: '比较两个 4 位无符号数 a、b；二者相等时 eq 输出 1。',
    moduleName: 'top_module',
    ports: 'input wire [3:0] a, input wire [3:0] b, output wire eq',
    starter: `module top_module(
    input wire [3:0] a,
    input wire [3:0] b,
    output wire eq
);

    // 比较 a 和 b

endmodule`,
    solutionHint: '可以使用相等运算符：assign eq = (a == b);',
    checks: [
      { label: '声明 4 位比较输入', test: code => /\[\s*3\s*:\s*0\s*\]\s*a/.test(normalize(code)) && /\[\s*3\s*:\s*0\s*\]\s*b/.test(normalize(code)) },
      { label: '把相等比较结果赋给 eq', test: code => /assign\s+eq\s*=\s*\(?\s*a\s*==\s*b\s*\)?\s*;/.test(normalize(code)) || /assign\s+eq\s*=\s*~\s*\^\s*\(\s*a\s*\^\s*b\s*\)\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, a: '4b0000', b: '4b0000', eq: 1 },
      { t: 10, a: '4b1010', b: '4b1011', eq: 0 },
      { t: 20, a: '4b1111', b: '4b1111', eq: 1 }
    ]
  },
  {
    id: 'concat8',
    title: '基础：向量拼接',
    level: '基础',
    category: '向量操作',
    source: '参考 HDLBits 风格，ChipLLM 重编',
    description: '把两个 4 位输入 high、low 拼成 8 位输出 out，其中 high 放在高 4 位。',
    moduleName: 'top_module',
    ports: 'input wire [3:0] high, input wire [3:0] low, output wire [7:0] out',
    starter: `module top_module(
    input wire [3:0] high,
    input wire [3:0] low,
    output wire [7:0] out
);

    // 使用拼接运算符组成 8 位向量

endmodule`,
    solutionHint: '使用花括号拼接：assign out = {high, low};',
    checks: [
      { label: '声明两个 4 位输入和 8 位输出', test: code => /\[\s*3\s*:\s*0\s*\]\s*high/.test(normalize(code)) && /\[\s*3\s*:\s*0\s*\]\s*low/.test(normalize(code)) && /\[\s*7\s*:\s*0\s*\]\s*out/.test(normalize(code)) },
      { label: '按 high、low 顺序拼接', test: code => /assign\s+out\s*=\s*\{\s*high\s*,\s*low\s*\}\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, high: '4b1010', low: '4b0101', out: '8b10100101' },
      { t: 10, high: '4b0001', low: '4b1110', out: '8b00011110' }
    ]
  },
  {
    id: 'dff_enable',
    title: '进阶：带使能 D 触发器',
    level: '进阶',
    category: '时序逻辑',
    source: 'ChipLLM 原创扩展题',
    description: '在时钟上升沿，当 en 为 1 时 q 采样 d；en 为 0 时 q 保持不变。',
    moduleName: 'top_module',
    ports: 'input wire clk, input wire en, input wire d, output reg q',
    starter: `module top_module(
    input wire clk,
    input wire en,
    input wire d,
    output reg q
);

    // 实现带使能的寄存器

endmodule`,
    solutionHint: '在 always @(posedge clk) 中判断 en，时序赋值使用 <=。',
    checks: [
      { label: '使用时钟上升沿', test: code => /always\s*@\s*\(\s*posedge\s+clk\s*\)/.test(normalize(code)) },
      { label: '包含 en 使能判断', test: code => /if\s*\(\s*en\s*\)/.test(normalize(code)) },
      { label: 'q 使用非阻塞赋值采样 d', test: code => /q\s*<=\s*d\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, clk: 0, en: 0, d: 0, q: 'x' },
      { t: 10, clk: 1, en: 1, d: 1, q: 1 },
      { t: 20, clk: 1, en: 0, d: 0, q: 1 },
      { t: 30, clk: 1, en: 1, d: 0, q: 0 }
    ]
  },
  {
    id: 'shift_register4',
    title: '进阶：4 位移位寄存器',
    level: '进阶',
    category: '时序逻辑',
    source: '参考 HDLBits 风格，ChipLLM 重编',
    description: '实现带低有效异步复位的 4 位右移寄存器。每个时钟上升沿把串行输入 din 移入 q[3]。',
    moduleName: 'top_module',
    ports: 'input wire clk, input wire rst_n, input wire din, output reg [3:0] q',
    starter: `module top_module(
    input wire clk,
    input wire rst_n,
    input wire din,
    output reg [3:0] q
);

    // 实现右移寄存器

endmodule`,
    solutionHint: '复位时 q 清零；移位时使用 q <= {din, q[3:1]};',
    checks: [
      { label: '声明 4 位寄存器 q', test: code => /output\s+reg\s*\[\s*3\s*:\s*0\s*\]\s*q/.test(normalize(code)) },
      { label: '包含低有效异步复位', test: code => /posedge\s+clk/.test(code) && /negedge\s+rst_n/.test(code) },
      { label: '使用拼接完成右移', test: code => /q\s*<=\s*\{\s*din\s*,\s*q\s*\[\s*3\s*:\s*1\s*\]\s*\}\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, clk: 0, rst_n: 0, din: 0, q: '4b0000' },
      { t: 10, clk: 1, rst_n: 1, din: 1, q: '4b1000' },
      { t: 20, clk: 1, rst_n: 1, din: 0, q: '4b0100' },
      { t: 30, clk: 1, rst_n: 1, din: 1, q: '4b1010' },
      { t: 40, clk: 1, rst_n: 1, din: 1, q: '4b1101' }
    ]
  },
  {
    id: 'decade_counter',
    title: '进阶：十进制计数器',
    level: '进阶',
    category: '计数器',
    source: '参考 HDLBits 风格，ChipLLM 重编',
    description: '实现带低有效异步复位的模 10 计数器，从 0 计数到 9 后回到 0。',
    moduleName: 'top_module',
    ports: 'input wire clk, input wire rst_n, output reg [3:0] count',
    starter: `module top_module(
    input wire clk,
    input wire rst_n,
    output reg [3:0] count
);

    // 实现 0 到 9 循环计数

endmodule`,
    solutionHint: '当 count == 4\'d9 时清零，否则 count 加一。',
    checks: [
      { label: '声明 4 位 count', test: code => /output\s+reg\s*\[\s*3\s*:\s*0\s*\]\s*count/.test(normalize(code)) },
      { label: '包含异步复位时序块', test: code => /posedge\s+clk/.test(code) && /negedge\s+rst_n/.test(code) },
      { label: '检测计数值 9', test: code => /count\s*==\s*(4'd9|9)/.test(normalize(code)) },
      { label: '包含清零和加一逻辑', test: code => /count\s*<=\s*(4'd0|0)\s*;/.test(normalize(code)) && /count\s*<=\s*count\s*\+\s*(1'b1|4'd1|1)\s*;/.test(normalize(code)) }
    ],
    waves: [
      { t: 0, clk: 0, rst_n: 0, count: 0 },
      { t: 10, clk: 1, rst_n: 1, count: 1 },
      { t: 20, clk: 1, rst_n: 1, count: 2 },
      { t: 30, clk: 1, rst_n: 1, count: 3 },
      { t: 40, clk: 1, rst_n: 1, count: 4 },
      { t: 50, clk: 1, rst_n: 1, count: 5 },
      { t: 60, clk: 1, rst_n: 1, count: 6 },
      { t: 70, clk: 1, rst_n: 1, count: 7 },
      { t: 80, clk: 1, rst_n: 1, count: 8 },
      { t: 90, clk: 1, rst_n: 1, count: 9 },
      { t: 100, clk: 1, rst_n: 1, count: 0 }
    ]
  }
]

export function evaluatePractice(code, problem) {
  const syntaxIssues = basicSyntaxChecks(code)
  const checkResults = problem.checks.map(check => ({
    label: check.label,
    pass: check.test(code)
  }))
  const allPassed = syntaxIssues.length === 0 && checkResults.every(item => item.pass)

  return {
    passed: allPassed,
    score: Math.round((checkResults.filter(item => item.pass).length / checkResults.length) * 100),
    checkResults,
    syntaxIssues,
    message: allPassed ? '通过本地题目检查，可以进入下一题。' : '还没有通过，建议根据失败项修改代码。'
  }
}

export function buildSimulation(problem, passed) {
  const lines = [
    passed ? 'Simulation finished: PASS' : 'Simulation finished: NOT READY',
    passed ? '所有参考输入序列的输出均符合预期。' : '当前代码未通过结构检查，先修正后再查看有效模拟结果。',
    '',
    'time | ' + Object.keys(problem.waves[0]).join(' | ')
  ]

  for (const row of problem.waves) {
    lines.push(Object.values(row).join(' | '))
  }

  return lines.join('\n')
}

export function buildPracticeTestbench(problem) {
  const ports = parsePorts(problem.ports)
  const inputs = ports.filter(port => port.direction === 'input')
  const outputs = ports.filter(port => port.direction === 'output' || port.direction === 'inout')
  const clockPort = inputs.find(port => port.name === 'clk')
  const portNames = ports.map(port => port.name)
  const declarations = [
    ...inputs.map(port => `reg ${port.width || ''} ${port.name};`.replace(/\s+/g, ' ').trim()),
    ...outputs.map(port => `wire ${port.width || ''} ${port.name};`.replace(/\s+/g, ' ').trim())
  ].join('\n')
  const connections = portNames.map(name => `.${name}(${name})`).join(', ')
  const initialInputs = inputs.map(port => `    ${port.name} = ${toVerilogValue(problem.waves[0]?.[port.name] ?? 0, port.width)};`).join('\n')
  const steps = problem.waves.map((row, index) => {
    const rowInputs = inputs
      .filter(port => Object.prototype.hasOwnProperty.call(row, port.name))
    const checks = outputs
      .filter(port => Object.prototype.hasOwnProperty.call(row, port.name))
      .map(port => `    if (${port.name} !== ${toVerilogValue(row[port.name], port.width)}) begin $display("MISMATCH t=%0t ${port.name}: expected ${row[port.name]} got %b", $time, ${port.name}); errors = errors + 1; end`)
      .join('\n')
    if (index === 0) return `    #1;\n${checks}`

    const clockRises = clockPort
      && Object.prototype.hasOwnProperty.call(row, clockPort.name)
      && isHighWaveValue(row[clockPort.name])
    const assignedInputs = clockRises
      ? rowInputs.filter(port => port.name !== clockPort.name)
      : rowInputs
    const assigns = assignedInputs
      .map(port => `    ${port.name} = ${toVerilogValue(row[port.name], port.width)};`)
      .join('\n')
    const clockPulse = clockRises
      ? `    ${clockPort.name} = ${toVerilogValue(0, clockPort.width)};\n    #5;\n    ${clockPort.name} = ${toVerilogValue(1, clockPort.width)};\n`
      : ''
    return `    #10;\n${assigns}${assigns ? '\n' : ''}${clockPulse}    #1;\n${checks}`
  }).join('\n')

  return `\`timescale 1ns / 1ps
module tb;
${declarations}
integer errors = 0;

top_module dut (${connections});

initial begin
  $dumpfile("wave.vcd");
  $dumpvars(0, tb);
${initialInputs}
${steps}
  #10;
  if (errors == 0) $display("SIM_PASS");
  else $display("SIM_FAIL errors=%0d", errors);
  $finish;
end
endmodule
`
}

export function getPracticeProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
  } catch {
    return {}
  }
}

export function savePracticeResult(problemId, result) {
  const progress = getPracticeProgress()
  progress[problemId] = {
    passed: result.passed,
    score: result.score,
    updatedAt: new Date().toISOString()
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  return progress
}

function normalize(code) {
  return stripComments(code).replace(/\s+/g, ' ').trim()
}

function stripComments(code) {
  return code.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')
}

function hasModule(code, moduleName) {
  return new RegExp(`\\bmodule\\s+${moduleName}\\b`).test(code) && /\bendmodule\b/.test(code)
}

function parsePorts(portText) {
  return portText.split(',').map(raw => {
    const text = raw.trim()
    const direction = text.startsWith('input') ? 'input' : text.startsWith('inout') ? 'inout' : 'output'
    const widthMatch = text.match(/\[[^\]]+\]/)
    const name = text.split(/\s+/).at(-1)
    return {
      direction,
      width: widthMatch?.[0] || '',
      bits: widthToBits(widthMatch?.[0] || ''),
      name
    }
  })
}

function widthToBits(width) {
  const match = width.match(/\[\s*(\d+)\s*:\s*(\d+)\s*\]/)
  if (!match) return 1
  return Math.abs(Number(match[1]) - Number(match[2])) + 1
}

function toVerilogValue(value, widthText) {
  const bits = widthToBits(widthText || '')
  if (typeof value === 'string') {
    const vector = value.match(/^(\d+)b([01xzXZ]+)$/)
    if (vector) return `${vector[1]}'b${vector[2]}`
    if (/^[01xzXZ]$/.test(value)) return `${bits}'b${value}`
    if (/^[01xzXZ]+$/.test(value) && value.length > 1) return `${value.length}'b${value}`
  }
  return `${bits}'d${Number(value) || 0}`
}

function isHighWaveValue(value) {
  if (value === 1 || value === true) return true
  return /^(?:1|1'b1|1'd1)$/i.test(String(value).trim())
}

function basicSyntaxChecks(code) {
  const issues = []
  if (!/\bmodule\b/.test(code)) issues.push('缺少 module 声明。')
  if (!/\bendmodule\b/.test(code)) issues.push('缺少 endmodule。')
  if ((code.match(/\bbegin\b/g) || []).length !== (code.match(/\bend\b/g) || []).length) {
    issues.push('begin/end 数量不匹配。')
  }
  if (/\binitial\b/.test(stripComments(code))) {
    issues.push('设计模块中出现 initial，练习题默认要求可综合写法。')
  }
  return issues
}

function buildReferenceSolution(problem) {
  const body = referenceBodies[problem.id] || problem.solutionHint.replace(/^.*?assign /, 'assign ')
  return `module ${problem.moduleName}(
    ${problem.ports.replace(/,\s*/g, ',\n    ')}
);

    ${body}

endmodule`
}

const referenceBodies = {
  not_gate: 'assign out = ~in;',
  and_gate: 'assign out = a & b;',
  mux2: 'assign out = sel ? b : a;',
  dff_async: `always @(posedge clk or negedge rst_n) begin
        if (!rst_n)
            q <= 1'b0;
        else
            q <= d;
    end`,
  counter4: `always @(posedge clk or negedge rst_n) begin
        if (!rst_n)
            count <= 4'd0;
        else if (en)
            count <= count + 1'b1;
    end`,
  ve_zero: "assign zero = 1'b0;",
  ve_wire: 'assign out = in;',
  ve_vector_reverse: 'assign out = {in[0], in[1], in[2], in[3], in[4], in[5], in[6], in[7]};',
  ve_nor: 'assign out = ~(a | b);',
  ve_xnor: 'assign out = ~(a ^ b);',
  ve_popcount3: 'assign out = in[0] + in[1] + in[2];',
  ve_half_adder: `assign sum = a ^ b;
    assign cout = a & b;`,
  ve_full_adder: 'assign {cout, sum} = a + b + cin;',
  ve_reduction: `assign and_out = &in;
    assign or_out = |in;
    assign xor_out = ^in;`,
  ve_dff: `always @(posedge clk) begin
        q <= d;
    end`,
  or_gate: 'assign out = a | b;',
  xor_gate: 'assign out = a ^ b;',
  vector_copy4: 'assign out = in;',
  bus_mux4: 'assign out = sel ? b : a;',
  equal4: 'assign eq = (a == b);',
  concat8: 'assign out = {high, low};',
  dff_enable: `always @(posedge clk) begin
        if (en)
            q <= d;
    end`,
  shift_register4: `always @(posedge clk or negedge rst_n) begin
        if (!rst_n)
            q <= 4'b0000;
        else
            q <= {din, q[3:1]};
    end`,
  decade_counter: `always @(posedge clk or negedge rst_n) begin
        if (!rst_n)
            count <= 4'd0;
        else if (count == 4'd9)
            count <= 4'd0;
        else
            count <= count + 1'b1;
    end`
}

for (const problem of practiceProblems) {
  problem.solution = buildReferenceSolution(problem)
}
