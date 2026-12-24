require('dotenv').config({ quiet: true });
const { createClient } = require('@supabase/supabase-js');
require('express'); // penanda agar Vercel mengenali file ini sebagai entry Express
const createApp = require('./createApp');

const { SUPABASE_URL: url, SUPABASE_ANON_KEY: key, PORT = 3000 } = process.env;
if (!url || !key) {
  throw new Error('Isi SUPABASE_URL dan SUPABASE_ANON_KEY di file .env');
}

const db = (token) =>
  createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : {},
  });

const app = createApp(db);
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));

module.exports = app;