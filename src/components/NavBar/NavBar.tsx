'use client'
import type { UserID, Email } from "../../types/brand";


import Image from "next/image"
import Link from "next/link"
import { Dispatch, SetStateAction, useCallback, useContext, useEffect, useRef, useState } from "react"

import { AuthContext } from "../Providers/AuthProvider";

import styles from "./page.module.css"
import { getAllSessions } from "@/actions/auth";

type sessionType = {
  userID: UserID,
  email: Email
};
export default function NavBar(){
  const [showList, setShowList] = useState<boolean>(false);
  const [sessionList, setSessionList] = useState<sessionType[]>([]);
  const accountContainerRef = useRef<HTMLDivElement>(null);

  const logoURL = "/globe.svg";
  const accountsURL = "/window.svg"

  //Get a list of the current valid cookie sessions 
  useEffect(() => {
    let cancel = false;
    async function run(){
      const allSessions = await getAllSessions();
      if (!cancel)
        setSessionList(allSessions);
    }
    run()
    return ()=>{
      cancel = true;
    }
  }, [setSessionList])

  //Removes popup if clicked off
  useEffect(() => {
    function handleClick(event: Event){
      if (!accountContainerRef.current)
        return;

      if (!accountContainerRef.current.contains(event.target as Node))
        setShowList(false);
      else if (!showList)
        setShowList(true);
    }
    document.addEventListener("mouseup", handleClick);
    return ()=>{
      document.removeEventListener("mouseup", handleClick);
    }
  }, [])

  return (
    <nav className={styles.navigation_bar}>
      <Link href="/about">
        <Image 
          src={logoURL} 
          loading="eager"
          alt="Logo" 
          width={100}
          height={100}
        />
      </Link>
      <MenuItems/>
      <div 
        className={styles.account_icon_container}
        ref={accountContainerRef}
        >
        <Image className={styles.account_icon}
            onClick={()=>{
              if (!showList)
                setShowList(!showList)
            }}
            src={accountsURL} 
            loading="eager"
            alt="Logo" 
            width={100}
            height={100}
          />
        {showList && <AccountList sessions={sessionList} />}
      </div>
    </nav>
  );
}
function MenuItems(){
  const auth = useContext(AuthContext);
  return(
    <div className={styles.menu}>
      <div>
        <Link href="/home">
          {auth?.userID 
          ? <p>home</p>
          : <></>}
        </Link>
      </div>
      <div>
        <Link href="/chat">
          {auth?.userID 
          ? <p>chat</p>
          : <></>}
        </Link>
      </div>
    </div>
  )
}
function AccountList({ sessions } : { sessions: sessionType[]}){
  return(
  <div className={styles.account_list_container}>
    {
      sessions.length === 0 ?
      <li key={-1}>No logged in Accounts</li> :
      sessions.map((session) => 
        <AccountListItem 
          key={session.userID} 
          userID={session.userID} 
          email={session.email}
        />
      )
    }
  </div>
  )
}
function AccountListItem( { userID, email } : { userID: UserID,email: Email}){
  const auth = useContext(AuthContext);
  return(
    <button
      className={styles.account_list_item}
      onClick={()=>auth?.setUserID(userID)}
    >
      <h3>{`User ID: ${userID}`}</h3>
      <h4>{email}</h4>
    </button>
  )
}