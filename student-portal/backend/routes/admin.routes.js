const express = require('express');
const bcrypt = require('bcryptjs');
const { run, get, all } = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('admin'));

// ---------- Users ----------
router.get('/users', async (req, res) => {
  const role = req.query.role;
  const rows = role
    ? await all('SELECT id, name, email, role, created_at FROM users WHERE role = ?', [role])
    : await all('SELECT id, name, email, role, created_at FROM users');
  res.json(rows);
});

router.post('/users', async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  try {
    const hashed = await bcrypt.hash(password, 10);
    const result = await run('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [
      name,
      email,
      hashed,
      role,
    ]);
    res.status(201).json({ id: result.id, message: 'User created' });
  } catch (err) {
    res.status(400).json({ error: 'Email already exists' });
  }
});

router.delete('/users/:id', async (req, res) => {
  await run('DELETE FROM users WHERE id = ?', [req.params.id]);
  res.json({ message: 'User deleted' });
});

// ---------- Courses ----------
router.get('/courses', async (req, res) => {
  const rows = await all(
    `SELECT c.id, c.name, c.code, c.teacher_id, u.name AS teacher_name
     FROM courses c LEFT JOIN users u ON u.id = c.teacher_id`
  );
  res.json(rows);
});

router.post('/courses', async (req, res) => {
  const { name, code, teacherId } = req.body;
  try {
    const result = await run('INSERT INTO courses (name, code, teacher_id) VALUES (?, ?, ?)', [
      name,
      code,
      teacherId || null,
    ]);
    res.status(201).json({ id: result.id, message: 'Course created' });
  } catch (err) {
    res.status(400).json({ error: 'Course code already exists' });
  }
});

router.put('/courses/:id/assign-teacher', async (req, res) => {
  const { teacherId } = req.body;
  await run('UPDATE courses SET teacher_id = ? WHERE id = ?', [teacherId, req.params.id]);
  res.json({ message: 'Teacher assigned' });
});

router.delete('/courses/:id', async (req, res) => {
  await run('DELETE FROM courses WHERE id = ?', [req.params.id]);
  res.json({ message: 'Course deleted' });
});

// ---------- Fees ----------
router.get('/fees', async (req, res) => {
  const rows = await all(
    `SELECT f.*, u.name AS student_name FROM fees f JOIN users u ON u.id = f.student_id ORDER BY f.due_date`
  );
  res.json(rows);
});

router.post('/fees', async (req, res) => {
  const { studentId, description, amount, dueDate } = req.body;
  const result = await run(
    'INSERT INTO fees (student_id, description, amount, due_date) VALUES (?, ?, ?, ?)',
    [studentId, description, amount, dueDate]
  );
  res.status(201).json({ id: result.id, message: 'Fee record created' });
});

// ---------- Notifications ----------
router.post('/notifications', async (req, res) => {
  const { title, message, audience } = req.body;
  await run(
    'INSERT INTO notifications (title, message, audience, created_by) VALUES (?, ?, ?, ?)',
    [title, message, audience || 'all', req.user.id]
  );
  res.status(201).json({ message: 'Notification posted' });
});

router.get('/notifications', async (req, res) => {
  const rows = await all('SELECT * FROM notifications ORDER BY created_at DESC');
  res.json(rows);
});

// ---------- Timetable ----------
router.post('/timetable', async (req, res) => {
  const { courseId, dayOfWeek, startTime, endTime, room } = req.body;
  const result = await run(
    'INSERT INTO timetable (course_id, day_of_week, start_time, end_time, room) VALUES (?, ?, ?, ?, ?)',
    [courseId, dayOfWeek, startTime, endTime, room]
  );
  res.status(201).json({ id: result.id, message: 'Timetable entry added' });
});

router.get('/timetable', async (req, res) => {
  const rows = await all(
    `SELECT t.*, c.name AS course_name FROM timetable t JOIN courses c ON c.id = t.course_id
     ORDER BY t.day_of_week, t.start_time`
  );
  res.json(rows);
});

// ---------- Dashboard summary ----------
router.get('/stats', async (req, res) => {
  const students = await get("SELECT COUNT(*) AS count FROM users WHERE role = 'student'");
  const teachers = await get("SELECT COUNT(*) AS count FROM users WHERE role = 'teacher'");
  const courses = await get('SELECT COUNT(*) AS count FROM courses');
  const unpaidFees = await get("SELECT COUNT(*) AS count FROM fees WHERE status = 'unpaid'");
  res.json({
    students: students.count,
    teachers: teachers.count,
    courses: courses.count,
    unpaidFees: unpaidFees.count,
  });
});

module.exports = router;
