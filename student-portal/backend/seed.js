// Run with: npm run seed
// Creates sample admin, teacher, and student accounts plus demo data.
const bcrypt = require('bcryptjs');
const { run, get, init } = require('./config/db');

async function seed() {
  init();
  // Give SQLite a moment to finish creating tables (init uses db.serialize)
  await new Promise((r) => setTimeout(r, 500));

  const password = await bcrypt.hash('password123', 10);

  async function upsertUser(name, email, role) {
    const existing = await get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) return existing.id;
    const result = await run('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [
      name,
      email,
      password,
      role,
    ]);
    return result.id;
  }

  const adminId = await upsertUser('Alice Admin', 'admin@portal.com', 'admin');
  const teacherId = await upsertUser('Tariq Teacher', 'teacher@portal.com', 'teacher');
  const student1Id = await upsertUser('Sam Student', 'student@portal.com', 'student');
  const student2Id = await upsertUser('Priya Student', 'priya@portal.com', 'student');

  let course = await get('SELECT id FROM courses WHERE code = ?', ['CS101']);
  let courseId;
  if (!course) {
    const result = await run('INSERT INTO courses (name, code, teacher_id) VALUES (?, ?, ?)', [
      'Introduction to Computer Science',
      'CS101',
      teacherId,
    ]);
    courseId = result.id;
  } else {
    courseId = course.id;
  }

  await run('INSERT OR IGNORE INTO enrollments (student_id, course_id) VALUES (?, ?)', [student1Id, courseId]);
  await run('INSERT OR IGNORE INTO enrollments (student_id, course_id) VALUES (?, ?)', [student2Id, courseId]);

  await run('INSERT INTO grades (student_id, course_id, exam_name, marks, max_marks) VALUES (?, ?, ?, ?, ?)', [
    student1Id,
    courseId,
    'Midterm',
    78,
    100,
  ]);

  await run('INSERT INTO attendance (student_id, course_id, date, status) VALUES (?, ?, ?, ?)', [
    student1Id,
    courseId,
    '2026-07-01',
    'present',
  ]);

  await run('INSERT INTO fees (student_id, description, amount, due_date, status) VALUES (?, ?, ?, ?, ?)', [
    student1Id,
    'Semester Tuition Fee',
    1500,
    '2026-08-15',
    'unpaid',
  ]);

  await run('INSERT INTO notifications (title, message, audience, created_by) VALUES (?, ?, ?, ?)', [
    'Welcome to the new semester',
    'Classes begin on August 1st. Please check your timetable.',
    'all',
    adminId,
  ]);

  await run('INSERT INTO timetable (course_id, day_of_week, start_time, end_time, room) VALUES (?, ?, ?, ?, ?)', [
    courseId,
    'Monday',
    '09:00',
    '10:30',
    'Room 204',
  ]);

  console.log('Seed complete. Login with:');
  console.log('  admin@portal.com / password123');
  console.log('  teacher@portal.com / password123');
  console.log('  student@portal.com / password123');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
