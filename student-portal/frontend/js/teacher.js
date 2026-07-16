const user = requireRole('teacher');
if (user) document.getElementById('userName').textContent = user.name;

let myCourses = [];

function switchView(view) {
  document.querySelectorAll('.main > section').forEach((s) => (s.style.display = 'none'));
  document.getElementById(`view-${view}`).style.display = 'block';
  document.querySelectorAll('.nav-item').forEach((btn) => btn.classList.toggle('active', btn.dataset.view === view));

  if (view === 'courses') loadCourses();
  if (view === 'attendance') populateCourseSelect('attCourse');
  if (view === 'grades') populateCourseSelect('gradeCourse');
  if (view === 'timetable') loadTimetable();
}

async function loadCourses() {
  myCourses = await apiRequest('/teacher/courses');
  const tbody = document.querySelector('#coursesTable tbody');
  if (!myCourses.length) {
    tbody.innerHTML = '<tr><td colspan="3" class="empty-state">No courses assigned yet. Ask an admin to assign you a course.</td></tr>';
    return;
  }
  const rows = await Promise.all(
    myCourses.map(async (c) => {
      const students = await apiRequest(`/teacher/courses/${c.id}/students`);
      return `<tr><td>${c.name}</td><td>${c.code}</td><td>${students.length}</td></tr>`;
    })
  );
  tbody.innerHTML = rows.join('');
}

async function populateCourseSelect(selectId) {
  if (!myCourses.length) myCourses = await apiRequest('/teacher/courses');
  const select = document.getElementById(selectId);
  select.innerHTML = myCourses.map((c) => `<option value="${c.id}">${c.name} (${c.code})</option>`).join('');
  if (selectId === 'attCourse') loadAttendanceRoster();
  if (selectId === 'gradeCourse') loadGradeRoster();
}

async function loadAttendanceRoster() {
  const courseId = document.getElementById('attCourse').value;
  if (!courseId) return;
  const students = await apiRequest(`/teacher/courses/${courseId}/students`);
  const container = document.getElementById('attendanceRoster');
  container.innerHTML = students.length
    ? students
        .map(
          (s) => `<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border)">
        <span>${s.name}</span>
        <select id="att-status-${s.id}">
          <option value="present">Present</option>
          <option value="absent">Absent</option>
        </select>
      </div>`
        )
        .join('')
    : '<p class="empty-state">No students enrolled in this course yet.</p>';
}

async function submitAttendance() {
  const courseId = document.getElementById('attCourse').value;
  const date = document.getElementById('attDate').value;
  const msgBox = document.getElementById('attMsg');
  if (!courseId || !date) {
    msgBox.innerHTML = '<div class="error-msg">Please select a course and date.</div>';
    return;
  }
  const students = await apiRequest(`/teacher/courses/${courseId}/students`);
  const records = students.map((s) => ({
    studentId: s.id,
    status: document.getElementById(`att-status-${s.id}`).value,
  }));

  try {
    await apiRequest('/teacher/attendance', { method: 'POST', body: { courseId, date, records } });
    msgBox.innerHTML = '<div class="success-msg">Attendance saved successfully.</div>';
  } catch (err) {
    msgBox.innerHTML = `<div class="error-msg">${err.message}</div>`;
  }
}

async function loadGradeRoster() {
  const courseId = document.getElementById('gradeCourse').value;
  if (!courseId) return;
  const students = await apiRequest(`/teacher/courses/${courseId}/students`);
  const select = document.getElementById('gradeStudent');
  select.innerHTML = students.length
    ? students.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')
    : '<option value="">No students enrolled</option>';
}

async function submitGrade() {
  const courseId = document.getElementById('gradeCourse').value;
  const studentId = document.getElementById('gradeStudent').value;
  const examName = document.getElementById('examName').value.trim();
  const marks = parseFloat(document.getElementById('marks').value);
  const maxMarks = parseFloat(document.getElementById('maxMarks').value) || 100;
  const msgBox = document.getElementById('gradeMsg');

  if (!courseId || !studentId || !examName || isNaN(marks)) {
    msgBox.innerHTML = '<div class="error-msg">Please fill in all fields.</div>';
    return;
  }

  try {
    await apiRequest('/teacher/grades', { method: 'POST', body: { courseId, studentId, examName, marks, maxMarks } });
    msgBox.innerHTML = '<div class="success-msg">Grade saved successfully.</div>';
    document.getElementById('examName').value = '';
    document.getElementById('marks').value = '';
  } catch (err) {
    msgBox.innerHTML = `<div class="error-msg">${err.message}</div>`;
  }
}

async function loadTimetable() {
  const rows = await apiRequest('/teacher/timetable');
  const tbody = document.querySelector('#timetableTable tbody');
  tbody.innerHTML = rows.length
    ? rows
        .map(
          (t) =>
            `<tr><td>${t.day_of_week}</td><td>${t.start_time} - ${t.end_time}</td><td>${t.course_name}</td><td>${t.room || '—'}</td></tr>`
        )
        .join('')
    : '<tr><td colspan="4" class="empty-state">No timetable entries yet.</td></tr>';
}

async function postNotification() {
  const title = document.getElementById('notifTitle').value.trim();
  const message = document.getElementById('notifMessage').value.trim();
  const msgBox = document.getElementById('notifMsg');

  if (!title || !message) {
    msgBox.innerHTML = '<div class="error-msg">Please fill in both fields.</div>';
    return;
  }

  try {
    await apiRequest('/teacher/notifications', { method: 'POST', body: { title, message } });
    msgBox.innerHTML = '<div class="success-msg">Notification posted to your students.</div>';
    document.getElementById('notifTitle').value = '';
    document.getElementById('notifMessage').value = '';
  } catch (err) {
    msgBox.innerHTML = `<div class="error-msg">${err.message}</div>`;
  }
}

loadCourses();
