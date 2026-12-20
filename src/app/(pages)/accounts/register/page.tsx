"use client"

import { useState, useEffect, useRef, useCallback, useContext } from "react"
import { useRouter } from "next/navigation"

import { AuthContext } from "@/components/Providers/AuthProvider";
import { AuthenticationResult } from "@/types/authentication";

import styles from '../page.module.css';

async function handleRegister(e: React.SubmitEvent){
  e.preventDefault();
  const formData = new FormData(e.target);

  const email = formData.get('email');
  const password = formData.get('password');

  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new Error("Something went wrong on Login");
  }

  const response = await fetch("/api/createUser", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      email,
      password
    })
  })
  const data = await response.json()
  return data as AuthenticationResult;
}
export default function RegisterPage(){
  const auth = useContext(AuthContext);
  const [message, setMessage] = useState<string | null>(null);
  const [requirements, setRequirements] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false
  })
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  const isValidPassword = Object.values(requirements).every((value) => {return value == true});

  const handleSubmit = useCallback(
    async (e: React.SubmitEvent)=>{
      const result = await handleRegister(e);

      if (!result.success)
        setMessage(result.error)
      else{
        auth?.setUserID(result.userID);
        router.replace("/home");
      }
    }
  ,[auth, router]);
  
  const updateCriteria = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const password = e.target.value;

      setRequirements({
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[^A-Za-z0-9]/.test(password)
      });
    }
  ,[])
  //Resets the page because page is cached
  useEffect(()=>{
    const form = formRef.current;
    return (()=>{
      setMessage(null);
      form?.reset();
    });
  }, []);

  return (
    <div className={styles.account_change_card}>

      <h1>Register</h1>
      { message && <h2>{message}</h2> }

      <form 
        onSubmit={handleSubmit}
        className={styles.account_change_form}
      >
        <label htmlFor="email">Email</label>
        <input 
          id="email" 
          name="email" 
          type="email" 
          placeholder="Email" 
        />
        <label htmlFor="password">Password</label>
        <input 
          id="password" 
          name="password" 
          type="text" 
          autoComplete="new-password" 
          onChange={updateCriteria} 
          placeholder="Password" 
        />
        <ul className={styles.requirements_list}>
            <li>{requirements.length ? "✓" : "✗"} At least 8 characters</li>
            <li>{requirements.uppercase ? "✓" : "✗"} Uppercase letter</li>
            <li>{requirements.lowercase ? "✓" : "✗"} Lowercase letter</li>
            <li>{requirements.number ? "✓" : "✗"} Number</li>
            <li>{requirements.special ? "✓" : "✗"} Special character</li>
        </ul>
        <button disabled={!isValidPassword}type="submit">Create User</button>
      </form>

    </div>
  );
}