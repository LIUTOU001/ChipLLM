module multidrive_bad(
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

endmodule
