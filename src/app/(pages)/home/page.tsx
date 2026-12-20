'use client';

import { useContext } from "react";
import { useRouter } from "next/navigation";

import { AuthContext } from "../../../components/Providers/AuthProvider";

export default function Page() {
  const auth = useContext(AuthContext);
  const router = useRouter();
  return (
    <>
      <h1>UserID: {auth && auth.userID ?
            auth.userID : 
            "NOT LOGGED IN"}</h1>
      <button onClick={()=>router.push("/accounts/login")}>LOGIN</button>
    </>
  )
}