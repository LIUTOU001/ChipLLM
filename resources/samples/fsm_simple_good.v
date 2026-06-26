module simple_fsm (
  input  wire clk,
  input  wire rst_n,
  input  wire start,
  input  wire done,
  output reg  busy
);

localparam IDLE = 1'b0;
localparam BUSY = 1'b1;

reg state;
reg next_state;

always @(posedge clk or negedge rst_n) begin
  if (!rst_n)
    state <= IDLE;
  else
    state <= next_state;
end

always @(*) begin
  next_state = state;
  busy = 1'b0;
  case (state)
    IDLE: begin
      if (start)
        next_state = BUSY;
    end
    BUSY: begin
      busy = 1'b1;
      if (done)
        next_state = IDLE;
    end
    default: begin
      next_state = IDLE;
    end
  endcase
end

endmodule
