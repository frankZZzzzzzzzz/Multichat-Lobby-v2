'use client'

import Image from "next/image"
import Link from "next/link"
import { useContext } from "react"

import { AuthContext } from "../AuthProvider";

import styles from "./page.module.css"

export default function NavBar(){
  const auth = useContext(AuthContext);

  const imageURL = "/globe.svg";
  return (
    <nav className={styles.navigation_bar}>
      <Link href="/home">
        <Image 
          src={imageURL} 
          loading="eager"
          alt="Logo" 
          width={100}
          height={100}
        />
        {auth?.userID 
         ? <p>home</p>
         : <></>}
      </Link>
    </nav>
  );
}