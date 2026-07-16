const user = requireRole('student');
if (user) document.getElementById('userName').textContent = user.name;

function switchView(view) {
  document.querySelectorAll('.main > section').forEach((s) => (s.style.display = 'none'));
  document.getElementById(`view-${view}`).style.display = 'block';
  document.querySelectorAll('.nav-item').forEach((btn) => btn.classList.toggle('active', btn.dataset.view === view));

  if (view === 'courses') loadCourses();
  if (view === 'attendance') loadAttendance();
  if (view === 'grades') loadGrades();
  if (view === 'fees') loadFees();
  if (view === 'timetable') loadTimetable();
  if (view === 'notifications') loadNotifications();
}

async function loadProfile() {
  try {
    const p = await apiRequest('/student/profile');
    document.getElementById('profileCard').innerHTML = `
      <h3>Profile</h3>
      <p><strong>Name:</strong> ${p.name}</p>
      <p><strong>Email:</strong> ${p.email}</p>
      <p><strong>Role:</strong> ${p.role}</p>
    `;
  } catch (err) {
    console.error(err);
  }
}

async function loadCourses() {
  const enrolled = await apiRequest('/student/courses');
  const tbody = document.querySelector('#coursesTable tbody');
  tbody.innerHTML = enrolled.length
    ? enrolled.map((c) => `<tr><td>${c.name}</td><td>${c.code}</td><td>${c.teacher_name || '—'}</td></tr>`).join('')
    : '<tr><td colspan="3" class="empty-state">Not enrolled in any courses yet.</td></tr>';

  const available = await apiRequest('/student/courses/available');
  const availBody = document.querySelector('#availableTable tbody');
  availBody.innerHTML = available.length
    ? available
        .map(
          (c) => `<tr><td>${c.name}</td><td>${c.code}</td>
        <td><button class="btn secondary" onclick="enroll(${c.id})">Enroll</button></td></tr>`
        )
        .join('')
    : '<tr><td colspan="3" class="empty-state">No new courses available.</td></tr>';
}

async function enroll(courseId) {
  try {
    await apiRequest(`/student/courses/${courseId}/enroll`, { method: 'POST' });
    loadCourses();
  } catch (err) {
    alert(err.message);
  }
}

async function loadAttendance() {
  const rows = await apiRequest('/student/attendance');
  const tbody = document.querySelector('#attendanceTable tbody');
  tbody.innerHTML = rows.length
    ? rows
        .map(
          (a) =>
            `<tr><td>${a.date}</td><td>${a.course_name}</td><td><span class="badge ${a.status}">${a.status}</span></td></tr>`
        )
        .join('')
    : '<tr><td colspan="3" class="empty-state">No attendance records yet.</td></tr>';
}

async function loadGrades() {
  const rows = await apiRequest('/student/grades');
  const tbody = document.querySelector('#gradesTable tbody');
  tbody.innerHTML = rows.length
    ? rows.map((g) => `<tr><td>${g.course_name}</td><td>${g.exam_name}</td><td>${g.marks} / ${g.max_marks}</td></tr>`).join('')
    : '<tr><td colspan="3" class="empty-state">No grades recorded yet.</td></tr>';
}

async function loadFees() {
  const rows = await apiRequest('/student/fees');
  const tbody = document.querySelector('#feesTable tbody');
  tbody.innerHTML = rows.length
    ? rows
        .map(
          (f) => `<tr>
        <td>${f.description}</td>
        <td>$${f.amount.toFixed(2)}</td>
        <td>${f.due_date || '—'}</td>
        <td><span class="badge ${f.status}">${f.status}</span></td>
        <td>${f.status === 'unpaid' ? `<button class="btn" onclick="payFee(${f.id})">Pay Now</button>` : ''}</td>
      </tr>`
        )
        .join('')
    : '<tr><td colspan="5" class="empty-state">No fee records.</td></tr>';
}

async function payFee(feeId) {
  try {
    await apiRequest(`/student/fees/${feeId}/pay`, { method: 'POST' });
    loadFees();
  } catch (err) {
    alert(err.message);
  }
}

async function loadTimetable() {
  const rows = await apiRequest('/student/timetable');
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

async function loadNotifications() {
  const rows = await apiRequest('/student/notifications');
  const list = document.getElementById('notificationsList');
  list.innerHTML = rows.length
    ? rows
        .map(
          (n) => `<div class="card">
        <h3>${n.title}</h3>
        <p>${n.message}</p>
        <p class="page-subtitle" style="margin:0">${new Date(n.created_at).toLocaleString()}</p>
      </div>`
        )
        .join('')
    : '<p class="empty-state">No notifications yet.</p>';
}

loadProfile();
