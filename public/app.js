const $ = (s) => document.querySelector(s);
const token = sessionStorage.getItem('token');
if (!token) location.replace('login.html');

let todos = [],
  filter = 'all';

async function api(path, method = 'GET', body) {
  const res = await fetch('/api/' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) logout();
  if (!res.ok) throw new Error(data.message || 'Permintaan gagal');
  return data;
}

async function run(task) {
  $('#msg').textContent = '';
  try {
    await task();
  } catch (e) {
    $('#msg').textContent = e.message;
  }
}

function logout() {
  sessionStorage.removeItem('token');
  location.replace('login.html');
}

const load = async () => {
  todos = await api('todos');
  render();
};

const el = (tag, text, props = {}) =>
  Object.assign(document.createElement(tag), { textContent: text, ...props });

const act = (path, method, body) =>
  run(async () => {
    await api(path, method, body);
    await load();
  });

let editing;

function daysOf(t) {
  const list = [];
  for (let d = Date.parse(t.start_date); d <= Date.parse(t.due_date); d += 864e5) {
    list.push(new Date(d).toISOString().slice(0, 10));
  }
  return list;
}

const checked = (t) => [...(t.done_dates ?? []), ...(t.late_dates ?? [])];
const countDone = (t) => daysOf(t).filter((d) => checked(t).includes(d)).length;
const isDone = (t) => (t.start_date ? countDone(t) === daysOf(t).length : t.completed);

// Hari ini masuk done_dates; hari yang sudah lewat masuk late_dates (susulan)
function toggleDay(t, date) {
  const on = !checked(t).includes(date);
  const next = {
    done_dates: (t.done_dates ?? []).filter((d) => d !== date),
    late_dates: (t.late_dates ?? []).filter((d) => d !== date),
  };
  if (on) next[date === day() ? 'done_dates' : 'late_dates'].push(date);
  const completed = countDone({ ...t, ...next }) === daysOf(t).length;
  act('todos/' + t.id, 'PATCH', { ...next, completed });
}

function dailyRow(t, li, check, text) {
  const today = day();
  const all = daysOf(t);
  const missed = all.filter((d) => d < today && !checked(t).includes(d)).length;
  const percent = Math.round((countDone(t) / all.length) * 100);

  check.checked = checked(t).includes(today);
  check.disabled = !all.includes(today);
  check.ariaLabel = 'Sudah dikerjakan hari ini: ' + t.title;
  check.onchange = () => toggleDay(t, today);

  text.append(
    el('span', `Progres ${percent}% (${countDone(t)} dari ${all.length} hari)`, {
      className: 'badge good',
    })
  );
  if (missed) {
    text.append(el('span', `${missed} hari terlewat`, { className: 'badge bad' }));
  }

  const bar = el('progress', '', {
    max: all.length,
    value: countDone(t),
    ariaLabel: 'Progres ' + t.title,
  });
  const boxes = el('p', '', { className: 'days' });

  boxes.append(
    ...all.map((d) => {
      const state = t.late_dates?.includes(d)
        ? 'susulan'
        : checked(t).includes(d)
          ? 'done'
          : d < today
            ? 'missed'
            : d === today
              ? 'now'
              : 'next';
      const mark = {
        done: ' ✓',
        susulan: ' susulan',
        missed: ' ✗',
        now: ' hari ini',
        next: '',
      }[state];
      const b = el('button', +d.slice(8) + mark, {
        type: 'button',
        className: state,
        disabled: d > today,
        title: d,
      });
      b.onclick = () => toggleDay(t, d);
      return b;
    })
  );

  text.append(bar, boxes);
}

const day = (d = new Date()) => new Date(d).toLocaleDateString('en-CA');
const doneOn = (t) => (t.completed && t.completed_at ? day(t.completed_at) : null);
const daysBetween = (from, to) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 864e5);

function row(t, late) {
  const li = el('li', '', {
    className: t.completed ? 'done' : late ? 'late' : '',
  });
  const check = el('input', '', {
    type: 'checkbox',
    checked: t.completed,
    ariaLabel: 'Selesai: ' + t.title,
  });
  check.onchange = () => act('todos/' + t.id, 'PATCH', { completed: check.checked });

  const due =
    t.due_date &&
    new Date(t.due_date + 'T00:00').toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const text = el('div', '');
  text.append(
    el('b', t.title),
    el('small', [t.description, due].filter(Boolean).join(', '))
  );

  const end = t.completed ? doneOn(t) : day();
  if (!t.start_date && t.due_date && end) {
    const lateDays = daysBetween(t.due_date, end);
    if (lateDays > 0) {
      text.append(
        el('span', `${t.completed ? 'Selesai t' : 'T'}erlambat ${lateDays} hari`, {
          className: 'badge bad',
        })
      );
    } else if (t.completed) {
      text.append(el('span', 'Tepat waktu', { className: 'badge good' }));
    }
  }

  const edit = el('button', 'Ubah', { className: 'ghost' });
  edit.onclick = () => {
    editing = t.id;
    const f = $('#edit');
    for (const k of ['title', 'description', 'due_date']) {
      f.elements[k].value = t[k] ?? '';
    }
    $('#editor').returnValue = '';
    $('#editor').showModal();
  };

  const del = el('button', 'Hapus', { className: 'ghost' });
  del.onclick = () => confirm('Hapus tugas ini?') && act('todos/' + t.id, 'DELETE');

  if (t.start_date) dailyRow(t, li, check, text);
  li.append(check, text);

  if (late && !t.start_date) {
    const move = el('button', 'Pindah ke hari ini', { className: 'ghost' });
    move.onclick = () => act('todos/' + t.id, 'PATCH', { due_date: day() });
    li.append(move);
  }

  li.append(edit, del);
  return li;
}

function render() {
  const today = day();
  const todays = todos.filter((t) =>
    t.start_date
      ? today >= t.start_date && (today <= t.due_date || !isDone(t))
      : doneOn(t) === today ||
        t.due_date === today ||
        (!t.completed && t.due_date && t.due_date < today)
  );
  const done = todays.filter((t) =>
    t.start_date ? checked(t).includes(today) || isDone(t) : t.completed
  ).length;
  const ratio = todays.length ? done / todays.length : 0;

  $('#percent').textContent = Math.round(ratio * 100) + '%';
  $('#summary').textContent = !todays.length
    ? 'Belum ada tugas untuk hari ini'
    : done === todays.length
      ? 'Semua tugas hari ini beres. Hebat!'
      : `${done} dari ${todays.length} tugas hari ini selesai`;

  $('#week').replaceChildren(
    ...[6, 5, 4, 3, 2, 1, 0].map((ago) => {
      const d = new Date();
      d.setDate(d.getDate() - ago);
      const count = todos.filter((t) =>
        t.start_date ? t.done_dates?.includes(day(d)) : doneOn(t) === day(d)
      ).length;
      const li = el('li', '', { className: count ? 'active' : '' });
      li.append(
        el('small', ago ? d.toLocaleDateString('id-ID', { weekday: 'short' }) : 'Hari ini'),
        el('b', count)
      );
      return li;
    })
  );

  $('#today').textContent = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const bands = [...document.querySelectorAll('.tower i')];
  bands.forEach((band, i) =>
    band.classList.toggle('lit', bands.length - i <= Math.floor(ratio * bands.length))
  );

  document.querySelectorAll('[data-f]').forEach((b) =>
    b.setAttribute('aria-pressed', b.dataset.f === filter)
  );

  const q = $('#search').value.toLowerCase();
  const shown = todos.filter(
    (t) =>
      (filter === 'all' || isDone(t) === (filter === 'done')) &&
      t.title.toLowerCase().includes(q)
  );

  const group = (t) =>
    isDone(t)
      ? 'Selesai'
      : t.start_date && today >= t.start_date && today <= t.due_date
        ? 'Hari ini'
        : !t.due_date
          ? 'Tanpa tenggat'
          : t.due_date < today
            ? 'Terlambat'
            : t.due_date === today
              ? 'Hari ini'
              : 'Mendatang';

  const sections = ['Terlambat', 'Hari ini', 'Mendatang', 'Tanpa tenggat', 'Selesai'].flatMap(
    (name) => {
      const items = shown.filter((t) => group(t) === name);
      if (!items.length) return [];
      const ul = el('ul', '');
      ul.append(...items.map((t) => row(t, name === 'Terlambat')));
      return [el('h2', name), ul];
    }
  );

  $('#list').replaceChildren(...sections);
  if (!sections.length) {
    $('#list').append(
      el(
        'p',
        todos.length
          ? 'Tidak ada tugas yang cocok.'
          : 'Belum ada tugas. Tambahkan tugas pertamamu.',
        { className: 'card' }
      )
    );
  }
}

const dueInput = $('#add').elements.due_date;
dueInput.defaultValue = day();

document.addEventListener('visibilitychange', () => !document.hidden && render());

$('#editor').onclose = () => {
  if ($('#editor').returnValue === 'save') {
    act('todos/' + editing, 'PATCH', Object.fromEntries(new FormData($('#edit'))));
  }
};

$('#add').onsubmit = (e) => {
  e.preventDefault();
  const { daily, ...task } = Object.fromEntries(new FormData(e.target));
  run(async () => {
    if (daily) {
      if (!task.due_date || task.due_date < day()) {
        throw new Error('Tugas harian butuh tenggat hari ini atau sesudahnya');
      }
      task.start_date = day();
    }
    await api('todos', 'POST', task);
    e.target.reset();
    await load();
  });
};

document.querySelectorAll('[data-f]').forEach(
  (b) =>
    (b.onclick = () => {
      filter = b.dataset.f;
      render();
    })
);

$('#search').oninput = render;
$('#logout').onclick = logout;
$('#clear').onclick = () =>
  confirm('Hapus semua tugas yang selesai?') &&
  run(async () => {
    await api('todos/completed', 'DELETE');
    await load();
  });

if (token) run(load);