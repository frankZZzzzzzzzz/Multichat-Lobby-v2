import "server-only"

import Database from "better-sqlite3"

const db = new Database('data/database.db');
db.pragma("foreign_keys = ON");

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      password TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      user_id INTEGER NOT NULL,
      token TEXT NOT NULL UNIQUE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lobbies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT(unixepoch())
    );

    CREATE TRIGGER IF NOT EXISTS lobbies_default_name
    AFTER INSERT ON lobbies
    WHEN New.name IS NULL
    BEGIN
      UPDATE lobbies
      SET
        name = CAST(New.id AS TEXT)
      WHERE
        id = New.id;
    END;

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lobby_id INTEGER,
      user_id INTEGER,
      message TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT(unixepoch()),

      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (lobby_id) REFERENCES lobbies(id) ON DELETE CASCADE
    );
    
    CREATE INDEX IF NOT EXISTS idx_messages_lobby
    ON messages(lobby_id);
    
    CREATE TABLE IF NOT EXISTS lobby_members (
      lobby_id INT,
      user_id INT,
      role TEXT NOT NULL DEFAULT('member'),
      joined_at TIMESTAMP NOT NULL DEFAULT(unixepoch()),

      FOREIGN KEY (lobby_id) REFERENCES lobbies(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id),

      PRIMARY KEY (lobby_id, user_id)
    );
`);

export default db;