const fs = require('fs')
const path = require('path')
const vm = require('vm')

function loadRules() {
  const rulesPath = path.join(__dirname, '..', '..', 'src', 'services', 'verilogRules.js')
  const source = fs.readFileSync(rulesPath, 'utf-8')
    .replace(/export\s+function\s+/g, 'function ')
  const context = {}
  vm.createContext(context)
  vm.runInContext(`${source}\nthis.diagnoseVerilog = diagnoseVerilog;`, context)
  return context.diagnoseVerilog
}

const diagnoseVerilog = loadRules()

const examples = [
  {
    label: '#delay 延时控制',
    expected: '不可综合延时',
    code: `module delay_bad(input wire clk, input wire d, output reg q);
always @(posedge clk) begin
  #10 q <= d;
end
endmodule`
  },
  {
    label: 'initial 初始化风险',
    expected: 'initial 初始化风险',
    code: `module initial_bad(input wire clk, output reg q);
initial begin
  q = 1'b0;
end
always @(posedge clk) begin
  q <= 1'b1;
end
endmodule`
  },
  {
    label: 'latch 推断',
    expected: '可能推断 latch',
    code: `module latch_bad(input wire a, input wire sel, output reg y);
always @(*) begin
  if (sel)
    y = a;
end
endmodule`
  },
  {
    label: '时序阻塞赋值',
    expected: '时序逻辑阻塞赋值',
    code: `module blocking_bad(input wire clk, input wire b, output reg a);
always @(posedge clk) begin
  a = b;
end
endmodule`
  },
  {
    label: '多 always 驱动',
    expected: '潜在多驱动',
    code: `module multidrive_bad(input wire clk, input wire d1, input wire d2, output reg q);
always @(posedge clk) begin
  q <= d1;
end
always @(posedge clk) begin
  q <= d2;
end
endmodule`
  },
  {
    label: 'case 缺少 default',
    expected: 'case 缺少 default',
    code: `module case_bad(input wire [1:0] sel, output reg y);
always @(*) begin
  case (sel)
    2'b00: y = 1'b0;
    2'b01: y = 1'b1;
  endcase
end
endmodule`
  },
  {
    label: '过程块赋值给 wire',
    expected: '过程块赋值给 wire',
    code: `module wire_assign_bad(input wire a, output wire y);
always @(*) begin
  y = a;
end
endmodule`
  },
  {
    label: 'assign 驱动 reg',
    expected: 'assign 驱动 reg 风险',
    code: `module assign_reg_bad(input wire a, output reg y);
assign y = a;
endmodule`
  },
  {
    label: '位宽截断',
    expected: '位宽截断风险',
    code: `module width_bad(output reg [3:0] y);
always @(*) begin
  y = 8'hff;
end
endmodule`
  },
  {
    label: '组合敏感列表',
    expected: '组合逻辑敏感列表不完整风险',
    code: `module sens_bad(input wire a, input wire b, output reg y);
always @(a or b) begin
  y = a & b;
end
endmodule`
  }
]

let failed = 0

for (const example of examples) {
  const issues = diagnoseVerilog(example.code)
  const passed = issues.some(issue => issue.type === example.expected)
  if (passed) {
    console.log(`[PASS] ${example.label}`)
  } else {
    failed += 1
    console.error(`[FAIL] ${example.label}: expected ${example.expected}, got ${issues.map(i => i.type).join(', ') || 'none'}`)
  }
}

if (failed > 0) process.exit(1)
