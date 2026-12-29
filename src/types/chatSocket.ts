import { Message } from "./lobby"

export type ClientSendType = {
  requestID: string,
  userID: number,
  request: ClientRequestType
}
export type ClientRequestType = 
{ type: "new_message" } & ClientNewMessageQuery | 
{ type: "request_next_messages" } & ClientRequestNextMessagesQuery |
{ type: "request_prev_messages" } & ClientRequestPrevMessagesQuery | 
{ type: "request_recent_messages" } | 
{ type: "edit_message" } & ClientEditMessageQuery | 
{ type: "delete_message" } & ClientDeleteMessageQuery |
{ type: "set_active_lobby" } & ClientSetActiveLobbyQuery | 
{ type: "request_lobby_list" };

export type ClientNewMessageQuery = {
  text: string,
}
export type ClientRequestNextMessagesQuery = {
  messageID: number,
}
export type ClientRequestPrevMessagesQuery = {
  messageID: number,
}
export type ClientEditMessageQuery = {
  messageID: number,
  text: string
}
export type ClientDeleteMessageQuery = {
  messageID: number
}
export type ClientSetActiveLobbyQuery = {
  lobbyID: number
}

export type ServerSendType = RequestResponse | BroadCastType;
export type RequestResponse = ClientSendType & (MessageResponse | LobbyResponse)
export type MessageResponse = {
  type: "message_response"
} & ({
  result: "success"
  data: Message[] | null
} | {
  result: "failure"
  data: null
})
export type LobbyResponse = {
  type: "lobby_response"
} & ({
  result: "success"
  data: number[] | null
} | {
  result: "failure"
  data: null
})
export type BroadCastType = 
{ type: "broadcast_new_message", data: Message } | 
{ type: "broadcast_altered_message", data: Message } | 
{ type: "broadcast_deleted_message", data: Message };
