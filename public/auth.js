const form = document.querySelector('#auth');
const msg = document.querySelector('#msg');
if (sessionStorage.getItem('token')) location.replace('index.html');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = form.querySelector('button');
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
      msg.textContent = 'Cek email untuk konfirmasi, lalu masuk. Kalau sudah punya akun, langsung masuk saja.';
    }
  } catch (err) {
    msg.textContent = err.message || 'Server tidak bisa dihubungi';
  } finally {
    button.disabled = false;
  }
});
