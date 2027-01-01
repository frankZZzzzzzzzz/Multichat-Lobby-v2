'use client';
import type { UserID } from "../../types/brand";


import { ReactNode, useState, useEffect, createContext, useCallback } from "react";

import { AuthContextType } from "../../types/authentication";
import { validateRandomAvailableSession, logoutSession, validateSession } from "@/actions/auth"

export const AuthContext = createContext<AuthContextType | null>(null);

export default function AuthProvider( { children } : { children: ReactNode} ){
  const [userID, setUserID] = useState<UserID | null>(null);

  const refreshUser = useCallback(async () => {
    if (userID === null)
      return;

    const returnedUserID = await validateSession(userID);
    if (returnedUserID)
      setUserID(returnedUserID);
    else
      setUserID(returnedUserID);
  }, [setUserID, userID]);

  const logout = useCallback(async () =>{
    if (!userID)
      return;

    await logoutSession(userID);
    setUserID(null);
  }, [setUserID, userID]);

  useEffect(() => {
    let cancel = false;
    async function run(){
      const returnedUserID = await validateRandomAvailableSession();

      if (!returnedUserID)
        return;
      
      if (!cancel)
        setUserID(returnedUserID)
    }
    run();
    return (() => {
      cancel = false
    });
  }, [setUserID])
  return (
    <AuthContext.Provider value={{
      userID,
      setUserID,
      refreshUser,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  )
}