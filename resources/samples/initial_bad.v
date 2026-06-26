module initial_bad(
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

endmodule
