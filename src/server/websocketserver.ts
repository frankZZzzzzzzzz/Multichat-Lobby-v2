import { brandCast } from "@/types/brand";
import type { UserID, LobbyID } from "../types/brand";
//Config
const SERVER_ADDRESS = "ws://localhost:3001";

import "server-only"
import { BroadCastType, ClientDeleteMessageQuery, ClientEditMessageQuery, ClientNewMessageQuery, ClientRequestNextMessagesQuery, ClientRequestPrevMessagesQuery, ClientSendType, ClientSetActiveLobbyQuery, RequestResponse, ServerSendType } from "@/types/chatSocket";
import { WebSocketServer, WebSocket } from "ws"
import { parseCookie, Cookies } from "cookie"

import { sessionCookieNameFromUserID } from "@/lib/sessionCookie";
import { validateSessionToken } from "@/services/sessions";
import { Message } from "@/types/lobby";
import { addMessage, deleteMessage, editMessage } from "@/services/messages";
import { getDBNextMessages, getDBPrevMessages, getDBRecentMessages } from "@/database/queries/messages";
import { getMemberRole } from "@/database/queries/lobbies";

const wss = new WebSocketServer({ port: 3001 });
const ActiveLobbyMapper = new Map<WebSocket, LobbyID>();

wss.on("connection", (socket, request) => {
  const userID = brandCast<UserID>(Number(new URL(request.url!, SERVER_ADDRESS).searchParams.get("userID")));
  const cookies = parseCookie(request.headers.cookie || "");

  if (!validateSession(cookies, userID)){
    closeSocketAuthFailure(socket);
    return;
  }

  const validate = (userID: UserID) => validateSession(cookies, userID);

  socket.on("close", ()=>{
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
function validateSession(cookie: Cookies, userID: UserID | null){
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
  writeRequestResponse(socket, data, "success", returnedMessage);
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
  writeRequestResponse(socket, data, "success", returnedMessage);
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
  writeRequestResponse(socket, data, "success", null);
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
  writeRequestResponse(socket, data, "success", null)
}
function writeRequestResponse(socket: WebSocket, data: ClientSendType, result: "success", payload: Message | Message[] | null): void;
function writeRequestResponse(socket: WebSocket, data: ClientSendType, result: "failure"): void;
function writeRequestResponse(socket: WebSocket, data: ClientSendType, result: "success" | "failure", payload: Message | Message[] | null = null){
  const base = { type: "request_response" as const, requestID: data.requestID };
  const requestType = data.request.type;
  let response: RequestResponse;
  if (result === "failure"){
    response = { ...base, requestType, result, data: null };
  } else {
    switch (requestType){
      case "new_message":
      case "edit_message":
        if (!payload || Array.isArray(payload)) throw new Error("Expected a message");
        response = { ...base, requestType, result, data: payload };
        break;
      case "request_next_messages":
      case "request_prev_messages":
      case "request_recent_messages":
        if (!Array.isArray(payload)) throw new Error("Expected messages");
        response = { ...base, requestType, result, data: payload };
        break;
      case "delete_message":
      case "set_active_lobby":
        response = { ...base, requestType, result, data: null };
        break;
    }
  }
  writeToSocket(socket, response);
}

function writeToSocket(socket: WebSocket, data: ServerSendType){
  if (socket.readyState === WebSocket.OPEN)
    socket.send(JSON.stringify(data));
}
function broadcast(wss: WebSocketServer, lobbyID: LobbyID, data: BroadCastType, exception: WebSocket | null = null){
  for (const webSocket of wss.clients)
    if (webSocket !== exception && webSocket.readyState === WebSocket.OPEN && ActiveLobbyMapper.get(webSocket) === lobbyID)
      webSocket.send(JSON.stringify(data));
}
function closeSocketAuthFailure(socket: WebSocket){
  socket.close(1008, "Authentication Failure");
}