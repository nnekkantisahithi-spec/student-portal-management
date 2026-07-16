const express = require('express');
const { run, get, all } = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('teacher'));

// GET /api/teacher/courses
router.get('/courses', async (req, res) => {
  const rows = await all('SELECT id, name, code FROM courses WHERE teacher_id = ?', [req.user.id]);
  res.json(rows);
});

// GET /api/teacher/courses/:courseId/students
router.get('/courses/:courseId/students', async (req, res) => {
  const course = await get('SELECT * FROM courses WHERE id = ? AND teacher_id = ?', [
    req.params.courseId,
    req.user.id,
  ]);
  if (!course) return res.status(403).json({ error: 'Not your course' });

  const rows = await all(
    `SELECT u.id, u.name, u.email FROM enrollments e
     JOIN users u ON u.id = e.student_id
     WHERE e.course_id = ?`,
    [req.params.courseId]
  );
  res.json(rows);
});

// POST /api/teacher/attendance  { courseId, date, records: [{studentId, status}] }
router.post('/attendance', async (req, res) => {
  const { courseId, date, records } = req.body;
  const course = await get('SELECT * FROM courses WHERE id = ? AND teacher_id = ?', [courseId, req.user.id]);
  if (!course) return res.status(403).json({ error: 'Not your course' });

  try {
    for (const r of records) {
      await run(
        'INSERT INTO attendance (student_id, course_id, date, status) VALUES (?, ?, ?, ?)',
        [r.studentId, courseId, date, r.status]
      );
    }
    res.status(201).json({ message: 'Attendance recorded' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/teacher/grades  { studentId, courseId, examName, marks, maxMarks }
router.post('/grades', async (req, res) => {
  const { studentId, courseId, examName, marks, maxMarks } = req.body;
  const course = await get('SELECT * FROM courses WHERE id = ? AND teacher_id = ?', [courseId, req.user.id]);
  if (!course) return res.status(403).json({ error: 'Not your course' });

  try {
    await run(
      'INSERT INTO grades (student_id, course_id, exam_name, marks, max_marks) VALUES (?, ?, ?, ?, ?)',
      [studentId, courseId, examName, marks, maxMarks || 100]
    );
    res.status(201).json({ message: 'Grade added' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/teacher/notifications  { title, message }
router.post('/notifications', async (req, res) => {
  const { title, message } = req.body;
  await run(
    "INSERT INTO notifications (title, message, audience, created_by) VALUES (?, ?, 'student', ?)",
    [title, message, req.user.id]
  );
  res.status(201).json({ message: 'Notification posted' });
});

// GET /api/teacher/timetable
router.get('/timetable', async (req, res) => {
  const rows = await all(
    `SELECT t.day_of_week, t.start_time, t.end_time, t.room, c.name AS course_name
     FROM timetable t JOIN courses c ON c.id = t.course_id
     WHERE c.teacher_id = ? ORDER BY t.day_of_week, t.start_time`,
    [req.user.id]
  );
  res.json(rows);
});

module.exports = router;
