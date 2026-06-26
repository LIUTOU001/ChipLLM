module blocking_bad(
  input wire clk,
  input wire b,
  output reg a,
  output reg c
);

always @(posedge clk) begin
  a = b;
  c = a;
end

endmodule
