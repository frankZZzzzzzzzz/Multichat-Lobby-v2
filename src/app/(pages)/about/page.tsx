import styles from './page.module.css';

export default function AboutPage() {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>About</h1>
      <p className={styles.description}>
        Welcome to Multichat Lobby! This platform allows users to connect and chat across multiple rooms and channels.
      </p>
    </div>
  );
}
