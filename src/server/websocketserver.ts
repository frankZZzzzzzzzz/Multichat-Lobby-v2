//Config
const SERVER_ADDRESS = "ws://localhost:3001";

import "server-only"
import { BroadCastType, ClientDeleteMessageQuery, ClientEditMessageQuery, ClientNewMessageQuery, ClientRequestNextMessagesQuery, ClientRequestPrevMessagesQuery, ClientSendType, ClientSetActiveLobbyQuery, LobbyResponse, MessageResponse, RequestResponse, ServerSendType } from "@/types/chatSocket";
import { WebSocketServer, WebSocket } from "ws"
import { parseCookie, Cookies } from "cookie"

import { sessionCookieNameFromUserID } from "@/lib/sessionCookie";
import { validateSessionToken } from "@/services/sessions";
import { Message } from "@/types/lobby";
import { addMessage, deleteMessage, editMessage } from "@/services/messages";
import { getDBNextMessages, getDBPrevMessages, getDBRecentMessages } from "@/database/queries/messages";
import { getMemberRole } from "@/database/queries/lobbies";

const wss = new WebSocketServer({ port: 3001 });
const ActiveLobbyMapper = new Map<WebSocket, number>();

wss.on("connection", (socket, request) => {
  const userID = Number(new URL(request.url!, SERVER_ADDRESS).searchParams.get("userID"));
  const cookies = parseCookie(request.headers.cookie || "");

  if (!validateSession(cookies, userID)){
    closeSocketAuthFailure(socket);
    return;
  }

  const validate = (userID: number) => validateSession(cookies, userID);

  console.log("Client Connected:");
  wss.clients
  console.log(request.headers.origin);
  console.log(request.headers.cookie);

  socket.on("close", ()=>{
    console.log("Client Disconnected");
    ActiveLobbyMapper.delete(socket);
  })
  socket.on("message", (raw) => {
    let data: ClientSendType;
    try { data = JSON.parse(raw.toString()); } catch { return; }
    if (!data?.request)
      return;

    //Check if session still valid
    if (userID !== data.userID || !validate(data.userID)){
      closeSocketAuthFailure(socket);
      return;
    }
    //Checks if active lobby set
    if (!ActiveLobbyMapper.get(socket) && data.request.type !== "set_active_lobby"){
      writeRequestResponse(socket, data.valueOf() as ClientSendType, "failure");
      return;
    }
    handleMessage(socket, data.valueOf() as ClientSendType);
  })
});

function handleMessage(socket: WebSocket, data: ClientSendType){
  switch (data.request.type){
    case "request_next_messages":   handleGetNextMessages(socket, data); break;
    case "request_prev_messages":   handleGetPrevMessages(socket, data); break;
    case "request_recent_messages": handleGetRecentMessages(socket, data); break;
    case "new_message":             handleNewMessage(socket, data); break;
    case "edit_message":            handleEditMessage(socket, data); break;
    case "delete_message":          handleDeleteMessage(socket, data); break;
    case "set_active_lobby":        handleSetActiveLobby(socket, data); break;
  }
}
function validateSession(cookie: Cookies, userID: number | null){
  if (!userID)
    return false;

  const sessionToken = cookie[sessionCookieNameFromUserID(userID)];
  if (!sessionToken)
    return false;

  const returnedUserID = validateSessionToken(sessionToken);
  if (returnedUserID !== userID)
    return false;

  return true;
}
function handleGetNextMessages(socket: WebSocket, data: ClientSendType){
  const lobbyID = ActiveLobbyMapper.get(socket)!;
  const request = data.request as ClientRequestNextMessagesQuery;
  const returnedMessage = getDBNextMessages(lobbyID, request.messageID, 20);
  if (!returnedMessage){
    writeRequestResponse(socket, data, "failure")
    return;
  }
  writeRequestResponse(socket, data, "success", returnedMessage);
}
function handleGetPrevMessages(socket: WebSocket, data: ClientSendType){
  const lobbyID = ActiveLobbyMapper.get(socket)!;
  const request = data.request as ClientRequestPrevMessagesQuery;
  const returnedMessage = getDBPrevMessages(lobbyID, request.messageID, 20);
  if (!returnedMessage){
    writeRequestResponse(socket, data, "failure")
    return;
  }
  writeRequestResponse(socket, data, "success", returnedMessage);
}
function handleGetRecentMessages(socket: WebSocket, data: ClientSendType){
  const lobbyID = ActiveLobbyMapper.get(socket)!;
  const returnedMessage = getDBRecentMessages(lobbyID, 20);
  if (!returnedMessage){
    writeRequestResponse(socket, data, "failure")
    return;
  }
  writeRequestResponse(socket, data, "success", returnedMessage);
}
function handleNewMessage(socket: WebSocket, data: ClientSendType){
  const lobbyID = ActiveLobbyMapper.get(socket)!;
  const returnedMessage = addMessage(lobbyID, data.userID, (data.request as ClientNewMessageQuery).text);
  if (!returnedMessage){
    writeRequestResponse(socket, data, "failure")
    return;
  }
  writeRequestResponse(socket, data, "success", [returnedMessage]);
  broadcast(wss, lobbyID, {
    type: "new_message",
    data: returnedMessage
  } satisfies BroadCastType, socket)
}
function handleEditMessage(socket: WebSocket, data: ClientSendType){
  const lobbyID = ActiveLobbyMapper.get(socket)!;
  const request = data.request as ClientEditMessageQuery;
  const returnedMessage = editMessage(lobbyID, data.userID, request.messageID, request.text);
  if (!returnedMessage){
    writeRequestResponse(socket, data, "failure")
    return;
  }
  writeRequestResponse(socket, data, "success", [returnedMessage]);
  broadcast(wss, lobbyID, {
    type: "altered_message",
    data: returnedMessage
  } satisfies BroadCastType, socket)
}
function handleDeleteMessage(socket: WebSocket, data: ClientSendType){
  const lobbyID = ActiveLobbyMapper.get(socket)!;
  const request = data.request as ClientDeleteMessageQuery;
  const deletedMessage = deleteMessage(lobbyID, data.userID, request.messageID);
  if (!deletedMessage){
    writeRequestResponse(socket, data, "failure")
    return;
  }
  writeRequestResponse(socket, data, "success", []);
  broadcast(wss, lobbyID, {
    type: "deleted_message",
    data: deletedMessage
  } satisfies BroadCastType, socket)
}
function handleSetActiveLobby(socket: WebSocket, data: ClientSendType){
  const request = data.request as ClientSetActiveLobbyQuery;
  if (!getMemberRole(request.lobbyID, data.userID)){
    writeRequestResponse(socket, data, "failure");
    return;
  }
  ActiveLobbyMapper.set(socket, request.lobbyID);
  writeRequestResponse(socket, data, "success", [])
}
function writeMessageResponse(socket: WebSocket, data: ClientSendType, result: "success", sendMessages: Message[]) : void; 
function writeMessageResponse(socket: WebSocket, data: ClientSendType, result: "failure", sendMessages?: null) : void; 
function writeMessageResponse(socket: WebSocket, data: ClientSendType, result: "success" | "failure", sendMessages: Message[] | null = null){
  const response: MessageResponse = result == "success"
  ? { type: "message_response", result: "success", data: sendMessages! }
  : { type: "message_response", result: "failure", data: null };
  
  writeToSocket(socket, { ...data, ...response });
}
function writeLobbyResponse(socket: WebSocket, data: ClientSendType, result: "success", sendLobbies: number[]) : void; 
function writeLobbyResponse(socket: WebSocket, data: ClientSendType, result: "failure", sendLobbies?: null) : void; 
function writeLobbyResponse(socket: WebSocket, data: ClientSendType, result: string, sendLobbies: number[] | null = null){
  const response: LobbyResponse = result == "success"
  ? { type: "lobby_response", result: "success", data: sendLobbies! }
  : { type: "lobby_response", result: "failure", data: null };

  writeToSocket(socket, { ...data, ...response});
}

function writeToSocket(socket: WebSocket, data: ServerSendType){
  if (socket.readyState === WebSocket.OPEN)
    socket.send(JSON.stringify(data));
}
function broadcast(wss: WebSocketServer, lobbyID: number, data: BroadCastType, exception: WebSocket | null = null){
  for (const webSocket of wss.clients)
    if (webSocket !== exception && webSocket.readyState === WebSocket.OPEN && ActiveLobbyMapper.get(webSocket) === lobbyID)
      webSocket.send(JSON.stringify(data));
}
function closeSocketAuthFailure(socket: WebSocket){
  socket.close(1008, "Authentication Failure");
}