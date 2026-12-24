const isUuid = (s) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const isDate = (s) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  !isNaN(Date.parse(s)) &&
  new Date(s).toISOString().startsWith(s);

function parseTodo(body = {}, partial = false) {
  const value = {};
  const { title, description, due_date, completed } = body;

  if (!partial || title !== undefined) {
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 120) {
      return { message: 'Judul wajib diisi, maksimal 120 karakter' };
    }
    value.title = title.trim();
  }

  if (description !== undefined) {
    if (typeof description !== 'string' || description.length > 500) {
      return { message: 'Catatan maksimal 500 karakter' };
    }
    value.description = description.trim();
  }

  if (due_date !== undefined) {
    if (due_date && !isDate(due_date)) {
      return { message: 'Tanggal tidak valid' };
    }
    value.due_date = due_date || null;
  }

  if (body.start_date !== undefined) {
    if (!isDate(body.start_date)) {
      return { message: 'Tanggal mulai tidak valid' };
    }
    value.start_date = body.start_date;
  }

  for (const key of ['done_dates', 'late_dates']) {
    const list = body[key];
    if (list === undefined) continue;
    if (
      !Array.isArray(list) ||
      list.length > 366 ||
      !list.every((d) => typeof d === 'string' && isDate(d))
    ) {
      return { message: 'Daftar tanggal tidak valid' };
    }
    value[key] = [...new Set(list)];
  }

  if (completed !== undefined) {
    if (typeof completed !== 'boolean') {
      return { message: 'Status harus true atau false' };
    }
    value.completed = completed;
  }

  return Object.keys(value).length
    ? { value }
    : { message: 'Tidak ada data yang diubah' };
}

module.exports = { parseTodo, isUuid };