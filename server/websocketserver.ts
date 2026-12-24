import { WebSocketServer } from "ws"

const webSocketServer = new WebSocketServer({ port: 3001 });

webSocketServer.on("connection", (socket, request) => {
  console.log("Client Connected:");
  console.log(request.headers.origin);
  console.log(request.headers.cookie);

  socket.on("close", ()=>{
    console.log("Client Disconnected");
  })
  socket.on("message", (data) => {
    console.log(data);
  })
});