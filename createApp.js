const express = require('express');
const helmet = require('helmet');
const path = require('path');
const { parseTodo, isUuid } = require('./validate');

const AUTH_ERRORS = {
  over_email_send_rate_limit: 'Batas pengiriman email Supabase tercapai. Matikan "Confirm email" untuk uji coba, atau tunggu 1 jam.',
  email_address_not_authorized: 'Supabase belum boleh mengirim email ke alamat ini. Matikan "Confirm email" atau pasang custom SMTP.',
  email_address_invalid: 'Alamat email ditolak. Gunakan email asli.',
  user_already_exists: 'Email sudah terdaftar. Silakan masuk.',
  weak_password: 'Password terlalu lemah.',
  signup_disabled: 'Pendaftaran dinonaktifkan di pengaturan Supabase.',
  email_not_confirmed: 'Email belum dikonfirmasi.',
  invalid_credentials: 'Email atau password salah.',
};

module.exports = (db) => {
  const app = express();
  app.use(helmet(), express.json({ limit: '10kb' }), express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
  const fail = (res, status, message) => res.status(status).json({ message });

  app.post('/api/auth/:action', async (req, res) => {
    const { action } = req.params;
    const { email, password } = req.body ?? {};
    if (!['login', 'register'].includes(action)) return fail(res, 404, 'Endpoint tidak ada');
    if (typeof email !== 'string' || typeof password !== 'string' || password.length < 8)
      return fail(res, 400, 'Isi email dan password minimal 8 karakter');
    const auth = db().auth;
    const { data, error } = action === 'login'
      ? await auth.signInWithPassword({ email, password })
      : await auth.signUp({ email, password });
    if (error) {
      console.error('Auth:', error.status, error.code, error.message);
      return fail(res, error.status === 429 ? 429 : 400,
        AUTH_ERRORS[error.code] ?? `${action === 'login' ? 'Login' : 'Pendaftaran'} gagal (${error.code ?? 'cek terminal server'})`);
    }
    res.json({ token: data.session?.access_token ?? null });
  });

  app.use('/api/todos', async (req, res, next) => {
    const [type, token] = (req.headers.authorization ?? '').split(' ');
    if (type !== 'Bearer' || !token) return fail(res, 401, 'Silakan login');
    const client = db(token);
    const { data, error } = await client.auth.getUser(token);
    if (error || !data.user) return fail(res, 401, 'Sesi berakhir, silakan login lagi');
    req.db = client;
    next();
  });

  const send = (res, { data, error }, status = 200) => {
    if (error) throw error;
    if (!data) return fail(res, 404, 'Tugas tidak ditemukan');
    res.status(status).json(data);
  };
  const checkId = (req, res, next) => (isUuid(req.params.id) ? next() : fail(res, 400, 'ID tidak valid'));
  const table = (req) => req.db.from('todos');

  app.get('/api/todos', async (req, res) =>
    send(res, await table(req).select().order('created_at', { ascending: false })));
  app.post('/api/todos', async (req, res) => {
    const { value, message } = parseTodo(req.body);
    if (message) return fail(res, 400, message);
    send(res, await table(req).insert(value).select().single(), 201);
  });
  app.patch('/api/todos/:id', checkId, async (req, res) => {
    const { value, message } = parseTodo(req.body, true);
    if (message) return fail(res, 400, message);
    send(res, await table(req).update(value).eq('id', req.params.id).select().maybeSingle());
  });
  app.delete('/api/todos/completed', async (req, res) =>
    send(res, await table(req).delete().eq('completed', true).select('id')));
  app.delete('/api/todos/:id', checkId, async (req, res) =>
    send(res, await table(req).delete().eq('id', req.params.id).select('id').maybeSingle()));

  app.use((req, res) => fail(res, 404, 'Endpoint tidak ada'));
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return fail(res, 400, 'JSON tidak valid');
    console.error(err);
    fail(res, 500, 'Terjadi kesalahan server');
  });
  return app;
};
