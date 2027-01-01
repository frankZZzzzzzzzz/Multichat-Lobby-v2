
"use client"
import { brandCast } from "@/types/brand";
import type { UserID, LobbyID } from "../../../types/brand";

import { Dispatch, memo, MouseEventHandler, SetStateAction, useContext, createContext, useEffect, useMemo, useRef, useState } from "react";
import { QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";

import { AuthContext } from "@/components/Providers/AuthProvider";

import styles from "./page.module.css"
import type { LobbySummary, Member, Message } from "@/types/lobby";
import { MessageStore, useErrors, useMessages } from "@/hooks/Messages";
import { addMemberAction, createNewLobbyAction, getLobbyList, getMemberListAction } from "@/actions/lobbies";

const MessageStoreContext = createContext<MessageStore | null>(null);

export default function ChatPage(){
  const { userID } = useContext(AuthContext)!;

  const messageStore = useMemo(() => new MessageStore(), [userID]);

  useEffect(() => {
    if (!userID)
      return;
    messageStore.connect(userID);
    return () => messageStore.closeConnection();
  }, [messageStore, userID]);

  const [currentLobby, setCurrentLobby] = useState<LobbySummary | null>(null);
  //const 
  return(
  <MessageStoreContext.Provider value={messageStore}>
    <div className={styles.page}>
      <LobbyList setCurrentLobby={setCurrentLobby}/>
      <LobbySection currentLobby={currentLobby} />
    </div>
  </MessageStoreContext.Provider>
  );
}

function LobbyList( { setCurrentLobby } : { setCurrentLobby: Dispatch<SetStateAction<LobbySummary | null>> }){
  const userID = useContext(AuthContext)!.userID!;
  const queryClient = useQueryClient();

  const { data: lobbyList = [], isLoading, error } = useQuery<LobbySummary[]>({
    queryKey: ["lobbies", userID],
    queryFn: () => {
      if (userID)
        return getLobbyList(userID)
      else
        return [];
    },
    refetchOnMount: "always"
  })

  async function handleCreateLobbyButton(){
    try{
      const newLobbyID = await createNewLobbyAction(userID);
      if (!newLobbyID){
        alert("Unable to create new Lobby")
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["lobbies", userID] })
    } catch (e){
      alert("Unable to create new Lobby")
    }
  }
  
  return (
    <div className={styles.lobby_list}>
      <div className={styles.lobby_list_header}>
        <h1>Lobbies:</h1>
        <button 
          className={styles.lobby_list_add_button}
          onClick={handleCreateLobbyButton}
          >+</button>
      </div>
      {
        isLoading ?
        "Loading..." 
        :
        error ?
        "Unexpected Error Occurred"
        :
        lobbyList!.length === 0 ?
        "No Current Lobbies" 
        :
        lobbyList.map( (lobby) => {
          return <LobbyItem 
            key={lobby.lobbyID}
            lobby={lobby}
            onClick={()=>setCurrentLobby(lobby)}
          />
        })
      }
    </div>
  );
}
function LobbyItem ( { lobby, onClick } : { lobby: LobbySummary, onClick: MouseEventHandler<HTMLButtonElement> }){
  return (
    <button className={styles.lobby_list_item} onClick={onClick}>
      <span className={styles.lobby_name}>{lobby.name || "Unnamed lobby"}</span>
      <small className={styles.lobby_id}>(#{lobby.lobbyID})</small>
    </button>
  );
}
function LobbySection( { currentLobby } : { currentLobby: LobbySummary | null }){
  const currentLobbyID = currentLobby?.lobbyID ?? null;
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  return (
    <div className={styles.lobby_section}>
      <div className={styles.lobby_interactive}>
        <LobbyHeader 
          onClick={()=>setSettingsOpen(!settingsOpen)}
        />
        <LobbyMessages currentLobbyID={currentLobbyID}/>
        <LobbyInput currentLobbyID={currentLobbyID}/>
      </div>
      {settingsOpen && <LobbySettings currentLobbyID={currentLobbyID}/>}
    </div>
  )
}
function LobbyHeader( { onClick } : { onClick: () => void }){
  return (
    <div className={styles.lobby_header}>
      <button onClick={onClick}>
        Settings
      </button>
    </div>
  )
}
function LobbyMessages( { currentLobbyID }: { currentLobbyID: LobbyID | null} ){
  const messageStore = useContext(MessageStoreContext)!;
  const messages = useMessages(messageStore);

  useEffect(() => {
    if (currentLobbyID !== null)
      messageStore.setActiveLobby(currentLobbyID);
  }, [messageStore, currentLobbyID])

  return(
    <div className={styles.lobby_messages}>
      {currentLobbyID && <PrevMessageButton />}
      {messages.map(message => <MessageItem key={message.messageID} message={message}/>)}
    </div>
  )
}
function PrevMessageButton(){
  const messageStore = useContext(MessageStoreContext);
  return (
    <button 
      className={styles.message_button}
      onClick={()=>messageStore!.loadPrevMesages()}
    >
      getPrev
    </button>
  )
}
const MessageItem = memo(function MessageItem( { message } : {message: Message}){
  return(
    <div className={styles.message_item}>
      <div className={styles.message_icon}>Icon</div>
      <div>
        <small>{message.userID}</small>
        <p>{message.text}</p>
      </div>
    </div>
  )
})
function LobbyInput( { currentLobbyID } : { currentLobbyID: LobbyID | null } ){
  const messageStore = useContext(MessageStoreContext);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  const placeholder = currentLobbyID ? 
    "Type Here and press Enter to Send Message" : 
    "No Lobby Selected";


  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>){
    const textarea = e.target;

    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>){
    if (e.key != "Enter" || e.shiftKey || e.nativeEvent.isComposing)
      return;
    e.preventDefault();

    const text = e.currentTarget.value.trim();
    if (!text || currentLobbyID === null) 
      return;
    messageStore!.addMessage(text);
    e.currentTarget.value = "";
    e.currentTarget.style.height = "auto";
  }
  return(
    <div className={styles.input_container}>
      <textarea
        ref={textAreaRef}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        disabled={!currentLobbyID}
        className={styles.lobby_input}
        placeholder={placeholder}
      />
    </div>
  )
}
function LobbySettings( { currentLobbyID } : { currentLobbyID : LobbyID | null }){
  return(
  <div className={styles.lobby_settings}>
    { !currentLobbyID ?
      "No Lobby Selected" :
      <LobbyMembers currentLobbyID={currentLobbyID}/>
    }
  </div>
  )
}
function LobbyMembers( { currentLobbyID } : { currentLobbyID: LobbyID } ){
  const userID = useContext(AuthContext)!.userID!;
  const queryClient = useQueryClient();

  const { data: memberList = [], isLoading, error } = useQuery<Member[]>({
    queryKey: ["members", currentLobbyID],
    queryFn: () => {
      if (currentLobbyID && userID)
        return getMemberListAction(currentLobbyID, userID)
      else
        return [] as Member[];
    },
    refetchOnMount: "always",
  })
  useEffect(()=>{
    return ()=>{
      queryClient.invalidateQueries({ 
        queryKey: ["lobbies", currentLobbyID],
        refetchType: "all"
      })
    }
  }, [currentLobbyID])

  if (isLoading)
    return <h3>Loading...</h3>
  if (error)
    return <h3>${error.message}</h3>
  
  return (
    <div className={styles.member_list}>
      <div style={{
        display: "grid",
        gridTemplateColumns: "auto auto"
      }}>
        <h3>Lobby Members</h3>
        <InviteUserModal currentLobbyID={currentLobbyID}/> 
        {//<button className={styles.member_options}>â‹®Invite</button>
        }
      </div>
      {
        memberList.map((value)=>{
          return (
          <div 
            className={styles.member_item}
            key={value.userID}
            >
            <div>
              {`${value.role}: `}
            </div>
            <div>
              {value.userID}
            </div>
          </div>
          )
        })
      }
    </div>
  )
}
function InviteUserModal( { currentLobbyID } : { currentLobbyID : LobbyID}){
  const userID = useContext(AuthContext)!.userID;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const queryClient = useQueryClient();
  
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    const inviteeNumber = Number(formData.get("userID"));
    if (!Number.isSafeInteger(inviteeNumber) || inviteeNumber <= 0) return;
    const inviteeID = brandCast<UserID>(inviteeNumber);
    addMemberAction(currentLobbyID, userID!, inviteeID)
      .then((message)=>{
        queryClient.invalidateQueries({ 
          queryKey: ["members", currentLobbyID],
          refetchType: "all"
        })
        alert(message)
        form.reset()
        dialogRef.current?.close();
      })
      .catch((error)=>alert(error))
  }
  return(
    <>
      <button
        onClick={() => dialogRef.current?.showModal()}>
        Invite
      </button>
      <dialog 
        className={styles.invite_user_modal}
        ref={dialogRef}>
        <form
          onSubmit={handleSubmit}>
          <label htmlFor="userIDInput">Add User</label>
          <input 
            name="userID"
            style={{display: "block"}}
            id="userIDInput" 
            placeholder="Invitee ID" />
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "auto auto"
            }}>
            <button 
              style={{marginRight: "auto"}} 
              onClick={() => dialogRef.current?.close()}>
              Close
            </button>
            <button
              style={{marginLeft: "auto"}} 
              type="submit">
              Add
            </button>
          </div>
        </form>
      </dialog>
    </>
  )
}