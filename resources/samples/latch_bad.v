module latch_bad (
  input  wire a,
  input  wire b,
  input  wire sel,
  output reg  y
);

always @(*) begin
  if (sel)
    y = a;
end

endmodule
