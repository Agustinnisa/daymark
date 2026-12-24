const form = document.querySelector('#auth');
const msg = document.querySelector('#msg');

if (sessionStorage.getItem('token')) {
  location.replace('index.html');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = form.querySelector('button:not([type])');
  button.disabled = true;
  msg.textContent = 'Memproses...';

  try {
    const res = await fetch('/api/auth/' + form.dataset.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const data = await res.json();

    if (!res.ok) throw new Error(data.message);

    if (data.token) {
      sessionStorage.setItem('token', data.token);
      location.replace('index.html');
    } else {
      msg.textContent =
        'Cek email untuk konfirmasi, lalu masuk. Kalau sudah punya akun, langsung masuk saja.';
    }
  } catch (err) {
    msg.textContent = err.message || 'Server tidak bisa dihubungi';
  } finally {
    button.disabled = false;
  }
});

// Tombol lihat/sembunyikan password
const password = form.querySelector('input[name="password"]');
const wrap = document.createElement('span');
wrap.className = 'pw';
password.replaceWith(wrap);

const eye = document.createElement('button');
eye.type = 'button';
eye.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
  <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/>
  <circle cx="12" cy="12" r="3"/>
  <path class="slash" d="M4 4l16 16"/>
</svg>`;
eye.setAttribute('aria-label', 'Tampilkan password');

eye.addEventListener('click', () => {
  const show = password.type === 'password';
  password.type = show ? 'text' : 'password';
  eye.classList.toggle('show', show);
  eye.setAttribute(
    'aria-label',
    show ? 'Sembunyikan password' : 'Tampilkan password'
  );
});

wrap.append(password, eye);