'use client';

import { useState, useEffect, useRef, useCallback, useContext } from "react"
import { useRouter } from "next/navigation";

import { AuthContext } from "../../../../components/Providers/AuthProvider";
import { AuthenticationResult } from "@/types/authentication";

import styles from '../page.module.css';

async function handleLogin(e: React.SubmitEvent) : Promise<AuthenticationResult> {
  e.preventDefault();
  const formData = new FormData(e.target as HTMLFormElement);
  const email = formData.get('email');
  const password = formData.get('password');

  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new Error("Something went wrong on Login");
  }

  const response = await fetch("/api/login", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      email,
      password
    })
  });
  const data = await response.json();
  return data as AuthenticationResult;
}
export default function LoginPage(){
  const auth = useContext(AuthContext);
  const [message, setMessage] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  const [showPassword, setPassword] = useState<boolean>(false);

  const handleSubmit = useCallback(
    async (e: React.SubmitEvent) => {
      const result = await handleLogin(e);

      if (!result.success)
        setMessage(result.error);
      else{
        auth?.setUserID(result.userID)
        if (window.history.length > 1) {
          router.back();
        } else {
          router.replace("/home");
        }
      }
    }, [auth, router, setMessage])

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
      <h1>Login</h1>
      { message && <h2>{message}</h2> }
      <form 
        ref={formRef} 
        className={styles.account_change_form}
        onSubmit={handleSubmit}
      >
        <section>
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="text" placeholder="Email" />
        </section>
        <section>
          <label htmlFor="password">Password</label>
          
          <div className={styles.password_container}>
            <input 
              id="password" 
              name="password" 
              type={showPassword ? "text" : "password"} 
              placeholder="Password" 
            />
            <button type="button" onClick={()=>setPassword(!showPassword)}>
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </section>
        <button type="submit">Login</button>
      </form>

      <div className={styles.additional_info}>
        <p>Don&apos;t have an account? <a href="/accounts/register">Register here</a>.</p>
        <p>Forgot your password? <a href="/accounts/reset-password">Reset it here</a>.</p>
      </div>
    </div>
  )
}