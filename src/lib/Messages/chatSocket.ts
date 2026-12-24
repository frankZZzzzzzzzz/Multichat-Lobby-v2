//CONFIG
const REQUEST_TIMEOUT_DURATION = 1500;
const SERVER_ADDRESS = "ws://localhost:3001"

import crypto from "node:crypto";

import { ClientRequestType, ClientSendType, ServerSendType, BroadCastType, RequestResponse } from "@/types/chatSocket";
import { Message } from "@/types/lobby";

type RequestID =  string;
type RequestFullFillment = {
  resolve: (arg0: ServerSendType) => void 
}
const requests: Map<RequestID, RequestFullFillment> = new Map();

export class ChatSocket {
  userID: number;
  private socket: WebSocket;
  private updateMessageListener: (message: Message) => void;

  constructor (userID: number, updateMessageListener: (message: Message) => void){
    const url = new URL(SERVER_ADDRESS);

    this.userID = userID;
    this.socket = new WebSocket(url)
    this.socket.onmessage = (message)=>this.handleMessage(message);

    this.updateMessageListener = updateMessageListener;
  }
  private handleMessage(message: MessageEvent<any>){
    const response = JSON.parse(message.data) as ServerSendType;

    if (response.type === "request_response"){
      requests.get(response.requestID)?.resolve(response);
    }
    else
      this.handleBroadCastMessage(response)
  }
  private handleBroadCastMessage(message: BroadCastType){
    switch (message.type){
      case "new_message": break;
      case "altered_message": break;
      case "deleted_message": break;
    }
  }
  private sendAndWaitResponse(data: ClientRequestType)
    : Promise<ServerSendType>{
    if (this.socket.readyState !== WebSocket.OPEN){
      return Promise.reject(new Error("Server not Connected"))
    }

    const requestID = crypto.randomUUID();
    const sendString = JSON.stringify({
      requestID,
      userID: this.userID,
      request: data
    } satisfies ClientSendType);

    return (new Promise((resolve, reject) => {
      //Set what happens if request times out
      setTimeout(()=>{
        requests.delete(requestID);
        reject(new Error(`Request Timed out at ${REQUEST_TIMEOUT_DURATION/1000}s`))
      }, REQUEST_TIMEOUT_DURATION);

      //Add to Requests Map and send
      requests.set(requestID, { resolve })
      this.socket.send(sendString);
    }));
  }

  async setActiveLobby(lobbyID: number){
    const response = await this.sendAndWaitResponse({
      type: "set_active_lobby",
      lobbyID
    } satisfies ClientRequestType)
    return (response as RequestResponse);
  }
  async createMessagesRequest(message: string){
    return await this.sendAndWaitResponse({
      type: "new_message",
      text: message
    } satisfies ClientRequestType)
  }
  
  async editMessageRequest(messageID: number, newText: string){
    return await this.sendAndWaitResponse({
      type: "edit_message",
      messageID,
      text: newText
    } satisfies ClientRequestType)
  }

  async deleteMessageRequest(messageID: number){
    return await this.sendAndWaitResponse({
      type: "delete_message",
      messageID
    } satisfies ClientRequestType)
  }
  async getNextMessages(messageID: number, amount: number){
    return await this.sendAndWaitResponse({
      type: "request_next_messages",
      messageID,
      messageAmount: amount
    } satisfies ClientRequestType)
  }
  async getPrevMessages(messageID: number, amount: number){
    return this.sendAndWaitResponse({
      type: "request_prev_messages",
      messageID,
      messageAmount: amount
    } satisfies ClientRequestType)
  }
  async getNewestMessage(amount: number){
    return this.sendAndWaitResponse({
      type: "request_new_messages",
      messageAmount: amount
    } satisfies ClientRequestType)
  }

  close() {
    this.socket.close();
  }
}