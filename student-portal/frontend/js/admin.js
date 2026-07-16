const user = requireRole('admin');
if (user) document.getElementById('userName').textContent = user.name;

function switchView(view) {
  document.querySelectorAll('.main > section').forEach((s) => (s.style.display = 'none'));
  document.getElementById(`view-${view}`).style.display = 'block';
  document.querySelectorAll('.nav-item').forEach((btn) => btn.classList.toggle('active', btn.dataset.view === view));

  if (view === 'overview') loadStats();
  if (view === 'users') loadUsers();
  if (view === 'courses') loadCoursesView();
  if (view === 'fees') loadFeesView();
  if (view === 'timetable') loadTimetableView();
  if (view === 'notifications') loadNotifications();
}

async function loadStats() {
  const stats = await apiRequest('/admin/stats');
  document.getElementById('statGrid').innerHTML = `
    <div class="stat-card"><div class="value">${stats.students}</div><div class="label">Students</div></div>
    <div class="stat-card"><div class="value">${stats.teachers}</div><div class="label">Teachers</div></div>
    <div class="stat-card"><div class="value">${stats.courses}</div><div class="label">Courses</div></div>
    <div class="stat-card"><div class="value">${stats.unpaidFees}</div><div class="label">Unpaid Fees</div></div>
  `;
}

// ---------- Users ----------
async function loadUsers() {
  const role = document.getElementById('userFilter').value;
  const rows = await apiRequest(`/admin/users${role ? `?role=${role}` : ''}`);
  const tbody = document.querySelector('#usersTable tbody');
  tbody.innerHTML = rows.length
    ? rows
        .map(
          (u) => `<tr><td>${u.name}</td><td>${u.email}</td><td>${u.role}</td>
        <td><button class="btn danger" onclick="deleteUser(${u.id})">Delete</button></td></tr>`
        )
        .join('')
    : '<tr><td colspan="4" class="empty-state">No users found.</td></tr>';
}

async function createUser() {
  const name = document.getElementById('newUserName').value.trim();
  const email = document.getElementById('newUserEmail').value.trim();
  const password = document.getElementById('newUserPassword').value;
  const role = document.getElementById('newUserRole').value;
  const msgBox = document.getElementById('userMsg');

  if (!name || !email || !password) {
    msgBox.innerHTML = '<div class="error-msg">Please fill in all fields.</div>';
    return;
  }

  try {
    await apiRequest('/admin/users', { method: 'POST', body: { name, email, password, role } });
    msgBox.innerHTML = '<div class="success-msg">User created.</div>';
    document.getElementById('newUserName').value = '';
    document.getElementById('newUserEmail').value = '';
    document.getElementById('newUserPassword').value = '';
    loadUsers();
  } catch (err) {
    msgBox.innerHTML = `<div class="error-msg">${err.message}</div>`;
  }
}

async function deleteUser(id) {
  if (!confirm('Delete this user?')) return;
  await apiRequest(`/admin/users/${id}`, { method: 'DELETE' });
  loadUsers();
}

// ---------- Courses ----------
async function loadCoursesView() {
  const teachers = await apiRequest('/admin/users?role=teacher');
  const teacherSelect = document.getElementById('newCourseTeacher');
  teacherSelect.innerHTML =
    '<option value="">Unassigned</option>' + teachers.map((t) => `<option value="${t.id}">${t.name}</option>`).join('');

  const courses = await apiRequest('/admin/courses');
  const tbody = document.querySelector('#coursesTable tbody');
  tbody.innerHTML = courses.length
    ? courses
        .map(
          (c) => `<tr><td>${c.name}</td><td>${c.code}</td><td>${c.teacher_name || '—'}</td>
        <td><button class="btn danger" onclick="deleteCourse(${c.id})">Delete</button></td></tr>`
        )
        .join('')
    : '<tr><td colspan="4" class="empty-state">No courses yet.</td></tr>';
}

async function createCourse() {
  const name = document.getElementById('newCourseName').value.trim();
  const code = document.getElementById('newCourseCode').value.trim();
  const teacherId = document.getElementById('newCourseTeacher').value || null;
  const msgBox = document.getElementById('courseMsg');

  if (!name || !code) {
    msgBox.innerHTML = '<div class="error-msg">Please fill in course name and code.</div>';
    return;
  }

  try {
    await apiRequest('/admin/courses', { method: 'POST', body: { name, code, teacherId } });
    msgBox.innerHTML = '<div class="success-msg">Course created.</div>';
    document.getElementById('newCourseName').value = '';
    document.getElementById('newCourseCode').value = '';
    loadCoursesView();
  } catch (err) {
    msgBox.innerHTML = `<div class="error-msg">${err.message}</div>`;
  }
}

async function deleteCourse(id) {
  if (!confirm('Delete this course?')) return;
  await apiRequest(`/admin/courses/${id}`, { method: 'DELETE' });
  loadCoursesView();
}

// ---------- Fees ----------
async function loadFeesView() {
  const students = await apiRequest('/admin/users?role=student');
  const select = document.getElementById('feeStudent');
  select.innerHTML = students.map((s) => `<option value="${s.id}">${s.name}</option>`).join('');

  const fees = await apiRequest('/admin/fees');
  const tbody = document.querySelector('#feesTable tbody');
  tbody.innerHTML = fees.length
    ? fees
        .map(
          (f) => `<tr><td>${f.student_name}</td><td>${f.description}</td><td>$${f.amount.toFixed(2)}</td>
        <td>${f.due_date || '—'}</td><td><span class="badge ${f.status}">${f.status}</span></td></tr>`
        )
        .join('')
    : '<tr><td colspan="5" class="empty-state">No fee records yet.</td></tr>';
}

async function createFee() {
  const studentId = document.getElementById('feeStudent').value;
  const description = document.getElementById('feeDescription').value.trim();
  const amount = parseFloat(document.getElementById('feeAmount').value);
  const dueDate = document.getElementById('feeDueDate').value;
  const msgBox = document.getElementById('feeMsg');

  if (!studentId || !description || isNaN(amount)) {
    msgBox.innerHTML = '<div class="error-msg">Please fill in all fields.</div>';
    return;
  }

  try {
    await apiRequest('/admin/fees', { method: 'POST', body: { studentId, description, amount, dueDate } });
    msgBox.innerHTML = '<div class="success-msg">Fee record added.</div>';
    document.getElementById('feeDescription').value = '';
    document.getElementById('feeAmount').value = '';
    loadFeesView();
  } catch (err) {
    msgBox.innerHTML = `<div class="error-msg">${err.message}</div>`;
  }
}

// ---------- Timetable ----------
async function loadTimetableView() {
  const courses = await apiRequest('/admin/courses');
  const select = document.getElementById('ttCourse');
  select.innerHTML = courses.map((c) => `<option value="${c.id}">${c.name} (${c.code})</option>`).join('');

  const rows = await apiRequest('/admin/timetable');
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

async function createTimetableEntry() {
  const courseId = document.getElementById('ttCourse').value;
  const dayOfWeek = document.getElementById('ttDay').value;
  const startTime = document.getElementById('ttStart').value;
  const endTime = document.getElementById('ttEnd').value;
  const room = document.getElementById('ttRoom').value.trim();
  const msgBox = document.getElementById('ttMsg');

  if (!courseId || !startTime || !endTime) {
    msgBox.innerHTML = '<div class="error-msg">Please fill in course, start time, and end time.</div>';
    return;
  }

  try {
    await apiRequest('/admin/timetable', { method: 'POST', body: { courseId, dayOfWeek, startTime, endTime, room } });
    msgBox.innerHTML = '<div class="success-msg">Timetable entry added.</div>';
    loadTimetableView();
  } catch (err) {
    msgBox.innerHTML = `<div class="error-msg">${err.message}</div>`;
  }
}

// ---------- Notifications ----------
async function loadNotifications() {
  const rows = await apiRequest('/admin/notifications');
  const list = document.getElementById('notificationsList');
  list.innerHTML = rows.length
    ? rows
        .map(
          (n) => `<div class="card">
        <h3>${n.title} <span class="badge" style="background:#eef1f8;color:var(--muted)">${n.audience}</span></h3>
        <p>${n.message}</p>
        <p class="page-subtitle" style="margin:0">${new Date(n.created_at).toLocaleString()}</p>
      </div>`
        )
        .join('')
    : '<p class="empty-state">No notifications yet.</p>';
}

async function postNotification() {
  const title = document.getElementById('notifTitle').value.trim();
  const message = document.getElementById('notifMessage').value.trim();
  const audience = document.getElementById('notifAudience').value;
  const msgBox = document.getElementById('notifMsg');

  if (!title || !message) {
    msgBox.innerHTML = '<div class="error-msg">Please fill in both fields.</div>';
    return;
  }

  try {
    await apiRequest('/admin/notifications', { method: 'POST', body: { title, message, audience } });
    msgBox.innerHTML = '<div class="success-msg">Notification posted.</div>';
    document.getElementById('notifTitle').value = '';
    document.getElementById('notifMessage').value = '';
    loadNotifications();
  } catch (err) {
    msgBox.innerHTML = `<div class="error-msg">${err.message}</div>`;
  }
}

loadStats();
