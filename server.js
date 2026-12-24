require('dotenv').config({ quiet: true });
const { createClient } = require('@supabase/supabase-js');
const createApp = require('./app');
const { SUPABASE_URL: url, SUPABASE_ANON_KEY: key, PORT = 3000 } = process.env;
if (!url || !key) throw new Error('Isi SUPABASE_URL dan SUPABASE_ANON_KEY di file .env');
const db = (token) => createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: token ? { headers: { Authorization: `Bearer ${token}` } } : {},
});
createApp(db).listen(PORT, () => console.log(`http://localhost:${PORT}`));
