//CONFIG
const REQUEST_TIMEOUT_DURATION = 1500;
const SERVER_ADDRESS = "ws://localhost:3001"

import { ClientRequestType, ClientSendType, ServerSendType, BroadCastType, RequestResponse, LobbyResponse } from "@/types/chatSocket";

type RequestID =  string;
type RequestFullFillment = {
  resolve: (arg0: ServerSendType) => void 
}
const requests: Map<RequestID, RequestFullFillment> = new Map();

export class ChatSocket {
  private userID: number;
  private ready: Promise<void>;
  private socket: WebSocket;
  private updateMessageListener: (message: BroadCastType) => void;

  constructor (userID: number, updateMessageListener: (message: BroadCastType) => void){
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

    if (response.type.substring(0, 10) === "broadcast"){
      requests.get((response as RequestResponse).requestID)?.resolve(response);
    }
    else
      this.handleBroadCastMessage(response as BroadCastType)
  }
  private handleBroadCastMessage(message: BroadCastType){
    this.updateMessageListener(message)
  }
  private async sendAndWaitResponse(data: ClientRequestType)
    : Promise<ServerSendType>{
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
  async getLobbyList(){
    return await this.sendAndWaitResponse({
      type: "request_lobby_list"
    } satisfies ClientRequestType)
  }
  async setActiveLobby(lobbyID: number){
    return await this.sendAndWaitResponse({
      type: "set_active_lobby",
      lobbyID
    } satisfies ClientRequestType)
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
  async getNextMessages(messageID: number){
    return await this.sendAndWaitResponse({
      type: "request_next_messages",
      messageID,
    } satisfies ClientRequestType)
  }
  async getPrevMessages(messageID: number){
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