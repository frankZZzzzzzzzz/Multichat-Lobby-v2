import React from 'react'

import styles from "./page.module.css"

export default function Layout({ children } : LayoutProps<"/accounts">){
  return(
    <div className={styles.account_change_page}>
      {children}
    </div>
  );
}