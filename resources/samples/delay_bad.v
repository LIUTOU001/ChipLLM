module delay_bad(
  input wire clk,
  input wire d,
  output reg q
);

always @(posedge clk) begin
  #10 q <= d;
end

endmodule
