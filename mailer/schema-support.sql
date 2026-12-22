CREATE TABLE IF NOT EXISTS tickets (id TEXT PRIMARY KEY, key TEXT NOT NULL, uid TEXT, name TEXT, email TEXT, subject TEXT, status TEXT DEFAULT 'open', created INTEGER, updated INTEGER, last_from TEXT, unread_admin INTEGER DEFAULT 0, unread_user INTEGER DEFAULT 0, ip TEXT);
CREATE INDEX IF NOT EXISTS t_uid ON tickets(uid);
CREATE INDEX IF NOT EXISTS t_upd ON tickets(updated);
CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, ticket TEXT NOT NULL, sender TEXT, text TEXT, file TEXT, created INTEGER);
CREATE INDEX IF NOT EXISTS m_t ON messages(ticket, id);
CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY, ticket TEXT, mime TEXT, kind TEXT, size INTEGER, name TEXT, used INTEGER DEFAULT 0, created INTEGER);
-- which automatic emails were already sent (so each goes out once)
CREATE TABLE IF NOT EXISTS sent (k TEXT PRIMARY KEY, uid TEXT, at INTEGER);
CREATE INDEX IF NOT EXISTS s_u ON sent(uid, at);
CREATE INDEX IF NOT EXISTS f_c ON files(created);
CREATE INDEX IF NOT EXISTS t_ip ON tickets(ip, created);
