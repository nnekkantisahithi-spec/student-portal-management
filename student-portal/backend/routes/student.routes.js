const express = require('express');
const { run, get, all } = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('student'));

// GET /api/student/profile
router.get('/profile', async (req, res) => {
  const user = await get('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [req.user.id]);
  res.json(user);
});

// GET /api/student/courses  (enrolled courses)
router.get('/courses', async (req, res) => {
  const rows = await all(
    `SELECT c.id, c.name, c.code, u.name AS teacher_name
     FROM enrollments e
     JOIN courses c ON c.id = e.course_id
     LEFT JOIN users u ON u.id = c.teacher_id
     WHERE e.student_id = ?`,
    [req.user.id]
  );
  res.json(rows);
});

// GET /api/student/courses/available (not yet enrolled)
router.get('/courses/available', async (req, res) => {
  const rows = await all(
    `SELECT c.id, c.name, c.code FROM courses c
     WHERE c.id NOT IN (SELECT course_id FROM enrollments WHERE student_id = ?)`,
    [req.user.id]
  );
  res.json(rows);
});

// POST /api/student/courses/:courseId/enroll
router.post('/courses/:courseId/enroll', async (req, res) => {
  try {
    await run('INSERT INTO enrollments (student_id, course_id) VALUES (?, ?)', [
      req.user.id,
      req.params.courseId,
    ]);
    res.status(201).json({ message: 'Enrolled successfully' });
  } catch (err) {
    res.status(400).json({ error: 'Could not enroll (already enrolled?)' });
  }
});

// GET /api/student/attendance
router.get('/attendance', async (req, res) => {
  const rows = await all(
    `SELECT a.date, a.status, c.name AS course_name
     FROM attendance a JOIN courses c ON c.id = a.course_id
     WHERE a.student_id = ? ORDER BY a.date DESC`,
    [req.user.id]
  );
  res.json(rows);
});

// GET /api/student/grades
router.get('/grades', async (req, res) => {
  const rows = await all(
    `SELECT g.exam_name, g.marks, g.max_marks, c.name AS course_name
     FROM grades g JOIN courses c ON c.id = g.course_id
     WHERE g.student_id = ? ORDER BY g.id DESC`,
    [req.user.id]
  );
  res.json(rows);
});

// GET /api/student/fees
router.get('/fees', async (req, res) => {
  const rows = await all('SELECT * FROM fees WHERE student_id = ? ORDER BY due_date', [req.user.id]);
  res.json(rows);
});

// POST /api/student/fees/:feeId/pay  (simulated payment)
router.post('/fees/:feeId/pay', async (req, res) => {
  const fee = await get('SELECT * FROM fees WHERE id = ? AND student_id = ?', [req.params.feeId, req.user.id]);
  if (!fee) return res.status(404).json({ error: 'Fee record not found' });
  if (fee.status === 'paid') return res.status(400).json({ error: 'Already paid' });

  await run("UPDATE fees SET status = 'paid', paid_at = CURRENT_TIMESTAMP WHERE id = ?", [req.params.feeId]);
  res.json({ message: 'Payment successful (simulated)' });
});

// GET /api/student/notifications
router.get('/notifications', async (req, res) => {
  const rows = await all(
    "SELECT * FROM notifications WHERE audience IN ('all','student') ORDER BY created_at DESC"
  );
  res.json(rows);
});

// GET /api/student/timetable
router.get('/timetable', async (req, res) => {
  const rows = await all(
    `SELECT t.day_of_week, t.start_time, t.end_time, t.room, c.name AS course_name
     FROM timetable t
     JOIN courses c ON c.id = t.course_id
     JOIN enrollments e ON e.course_id = c.id
     WHERE e.student_id = ?
     ORDER BY t.day_of_week, t.start_time`,
    [req.user.id]
  );
  res.json(rows);
});

module.exports = router;
