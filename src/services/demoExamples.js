export const generationExamples = [
  {
    label: '8 位计数器',
    requirement: '设计一个支持异步低电平复位的 8 位计数器，en 为 1 时每个时钟上升沿加 1。'
  },
  {
    label: '异步复位 D 触发器',
    requirement: '设计一个带异步高电平复位的 D 触发器，复位时 q 输出 0，正常工作时在时钟上升沿采样 d。'
  },
  {
    label: '两状态 FSM',
    requirement: '设计一个两状态 FSM，IDLE 状态检测 start 后进入 BUSY 状态，BUSY 状态检测 done 后回到 IDLE，并输出 busy 信号。'
  }
]

export const diagnosisExamples = [
  {
    label: '#delay 延时控制',
    code: `module delay_bad(
  input wire clk,
  input wire d,
  output reg q
);

always @(posedge clk) begin
  #10 q <= d;
end

endmodule`
  },
  {
    label: 'initial 初始化风险',
    code: `module initial_bad(
  input wire clk,
  input wire en,
  output reg [7:0] counter
);

initial begin
  counter = 8'd0;
end

always @(posedge clk) begin
  if (en)
    counter <= counter + 8'd1;
end

endmodule`
  },
  {
    label: 'latch 推断',
    code: `module latch_bad(
  input wire a,
  input wire b,
  input wire sel,
  output reg y
);

always @(*) begin
  if (sel)
    y = a;
end

endmodule`
  },
  {
    label: '时序阻塞赋值',
    code: `module blocking_bad(
  input wire clk,
  input wire b,
  output reg a,
  output reg c
);

always @(posedge clk) begin
  a = b;
  c = a;
end

endmodule`
  },
  {
    label: '多 always 驱动',
    code: `module multidrive_bad(
  input wire clk,
  input wire d1,
  input wire d2,
  output reg q
);

always @(posedge clk) begin
  q <= d1;
end

always @(posedge clk) begin
  q <= d2;
end

endmodule`
  }
]
