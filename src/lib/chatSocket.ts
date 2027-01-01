import type { UserID, LobbyID, MessageID } from "../types/brand";
//CONFIG
const REQUEST_TIMEOUT_DURATION = 1500;
const SERVER_ADDRESS = "ws://localhost:3001"

import { ClientRequestType, ClientSendType, ServerSendType, BroadCastType, RequestResponse } from "@/types/chatSocket";

type RequestID =  string;
type RequestFullFillment = {
  requestType: ClientRequestType["type"],
  resolve: (arg0: RequestResponse) => void
}
const requests: Map<RequestID, RequestFullFillment> = new Map();

export class ChatSocket {
  userID: UserID;
  private ready: Promise<void>;
  private socket: WebSocket;
  private updateMessageListener: (message: BroadCastType) => void;

  constructor (userID: UserID, updateMessageListener: (message: BroadCastType) => void){
    const url = new URL(SERVER_ADDRESS);
    url.searchParams.set("userID", userID.toString());

    this.userID = userID;
    this.socket = new WebSocket(url)
    this.socket.onmessage = (message)=>this.handleMessage(message);

    this.updateMessageListener = updateMessageListener;
    this.ready = new Promise((resolve, reject) => {
      this.socket.onopen = () => resolve();
      this.socket.onclose = () => reject(new Error("Server not Connected"))
    });
    this.ready.catch(() => {});
  }
  private handleMessage(message: MessageEvent<any>){
    const response = JSON.parse(message.data) as ServerSendType;

    if (response.type === "request_response"){
      const pending = requests.get(response.requestID);
      if (pending && pending.requestType === response.requestType)
        pending.resolve(response);
    }
    else
      this.handleBroadCastMessage(response)
  }
  private handleBroadCastMessage(message: BroadCastType){
    this.updateMessageListener(message)
  }
  private async sendAndWaitResponse<R extends ClientRequestType>(data: R): Promise<RequestResponse<R["type"]>>{
    await this.ready;

    if (!this.socket || this.socket.readyState !== WebSocket.OPEN){
      return Promise.reject(new Error("Server not Connected"))
    }

    const requestID = crypto.randomUUID();
    const sendString = JSON.stringify({
      requestID,
      userID: this.userID,
      request: data
    } satisfies ClientSendType);

    const response = await new Promise<RequestResponse>((resolve, reject) => {
      //Set what happens if request times out
      setTimeout(()=>{
        requests.delete(requestID);
        reject(new Error(`Request Timed out at ${REQUEST_TIMEOUT_DURATION/1000}s`))
      }, REQUEST_TIMEOUT_DURATION);

      //Add to Requests Map and send
      requests.set(requestID, { resolve, requestType: data.type })
      this.socket.send(sendString);
    });
    return response as RequestResponse<R["type"]>;
  }

  async setActiveLobby(lobbyID: LobbyID){
    const response = await this.sendAndWaitResponse({
      type: "set_active_lobby",
      lobbyID
    } satisfies ClientRequestType)
    return response;
  }
  async createMessagesRequest(message: string){
    return await this.sendAndWaitResponse({
      type: "new_message",
      text: message
    } satisfies ClientRequestType)
  }
  
  async editMessageRequest(messageID: MessageID, newText: string){
    return await this.sendAndWaitResponse({
      type: "edit_message",
      messageID,
      text: newText
    } satisfies ClientRequestType)
  }

  async deleteMessageRequest(messageID: MessageID){
    return await this.sendAndWaitResponse({
      type: "delete_message",
      messageID
    } satisfies ClientRequestType)
  }
  async getNextMessages(messageID: MessageID){
    return await this.sendAndWaitResponse({
      type: "request_next_messages",
      messageID,
    } satisfies ClientRequestType)
  }
  async getPrevMessages(messageID: MessageID){
    return this.sendAndWaitResponse({
      type: "request_prev_messages",
      messageID,
    } satisfies ClientRequestType)
  }
  async getRecentMessage(){
    return this.sendAndWaitResponse({
      type: "request_recent_messages",
    } satisfies ClientRequestType)
  }

  close() {
    this.socket.close();
  }
}