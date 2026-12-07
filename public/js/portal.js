"use strict";

(function () {
  const $ = function (selector, root) { return (root || document).querySelector(selector); };
  const content = $("#portalContent");
  const modal = bootstrap.Modal.getOrCreateInstance($("#actionModal"));
  const passwordModal = bootstrap.Modal.getOrCreateInstance($("#passwordModal"));
  const toast = bootstrap.Toast.getOrCreateInstance($("#portalToast"), { delay: 4000 });
  const state = { user: null, csrf: "", page: "", mustChangePassword: false, classes: [], teachers: [], courses: [], subjects: [], students: [], applications: [], finance: {}, chart: null };
  const pageLabels = { dashboard: "Overview", applications: "Applications", students: "Students", teachers: "Teachers", classes: "Classes & subjects", finance: "Finance", announcements: "Announcements", "my-classes": "My classes", attendance: "Attendance", assessments: "Assessments", homework: "Homework", academics: "My learning", "my-announcements": "Announcements" };
  pageLabels.messages = "Contact messages";

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function money(value) {
    const currency = document.documentElement.dataset.currency || "USD";
    return new Intl.NumberFormat(undefined, { style: "currency", currency: currency, maximumFractionDigits: 2 }).format(Number(value) || 0);
  }

  function number(value) { return Number(value || 0).toLocaleString(); }

  function today() { return new Date().toISOString().slice(0, 10); }

  async function request(url, options) {
    const config = Object.assign({ credentials: "same-origin" }, options || {});
    config.headers = new Headers(config.headers || {});
    if (config.method && !["GET", "HEAD"].includes(config.method.toUpperCase())) {
      if (!state.csrf) {
        const csrfResponse = await fetch("/api/csrf", { credentials: "same-origin" });
        const csrf = await csrfResponse.json();
        if (!csrfResponse.ok) throw new Error(csrf.error || "Could not start a secure session.");
        state.csrf = csrf.token;
      }
      config.headers.set("X-CSRF-Token", state.csrf);
    }
    const response = await fetch(url, config);
    const data = response.status === 204 ? {} : await response.json().catch(function () { return {}; });
    if (!response.ok) {
      if (response.status === 401) window.location.assign("/login");
      if (response.status === 403 && data.error && data.error.includes("session")) state.csrf = "";
      throw new Error(data.error || "Request could not be completed.");
    }
    return data;
  }

  function toastMessage(message, kind) {
    const body = $("#portalToast .toast-body");
    body.textContent = message;
    body.className = "toast-body" + (kind === "error" ? " text-danger" : "");
    toast.show();
  }

  function message(message, type) {
    return '<div class="status-message ' + (type || "info") + '">' + esc(message) + "</div>";
  }

  function pageIntro(title, subtitle, actions) {
    return '<div class="page-intro"><div><h2>' + title + '</h2><p>' + subtitle + '</p></div><div class="page-actions">' + (actions || "") + "</div></div>";
  }

  function metric(label, value, icon, foot) {
    return '<article class="metric-card"><div class="metric-label"><span>' + esc(label) + '</span><span class="metric-icon"><i class="bi ' + icon + '"></i></span></div><strong>' + esc(value) + '</strong><small>' + esc(foot || "") + "</small></article>";
  }

  function badge(status) {
    const key = String(status || "").toLowerCase();
    return '<span class="badge-status badge-' + esc(key) + '">' + esc(key.replace(/_/g, " ")) + "</span>";
  }

  function table(headers, rows, empty) {
    return '<div class="table-responsive"><table class="table table-hover align-middle"><thead><tr>' + headers.map(function (header) { return "<th>" + header + "</th>"; }).join("") + "</tr></thead><tbody>" +
      (rows || '<tr><td class="empty-row" colspan="' + headers.length + '">' + esc(empty || "No records to display.") + "</td></tr>") +
      "</tbody></table></div>";
  }

  function openModal(title, action, fields, submitLabel) {
    $("#actionModalTitle").textContent = title;
    $("#actionForm").dataset.action = action;
    $("#actionModalBody").innerHTML = fields;
    $("#actionModalFooter").innerHTML = '<button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button type="submit" class="btn btn-primary">' + esc(submitLabel || "Save") + "</button>";
    modal.show();
  }

  function selectOptions(items, valueKey, labelFn, selected) {
    return items.map(function (item) {
      return '<option value="' + esc(item[valueKey]) + '" ' + (String(item[valueKey]) === String(selected) ? "selected" : "") + ">" + esc(labelFn(item)) + "</option>";
    }).join("");
  }

  function navConfig() {
    if (state.user.role === "admin") return [
      ["dashboard", "bi-grid-1x2", "Overview"], ["applications", "bi-inbox", "Applications"], ["students", "bi-people", "Students"],
      ["teachers", "bi-person-video3", "Teachers"], ["classes", "bi-easel", "Classes & subjects"], ["finance", "bi-cash-stack", "Finance"], ["announcements", "bi-megaphone", "Announcements"], ["messages", "bi-envelope", "Contact messages"]
    ];
    if (state.user.role === "teacher") return [
      ["dashboard", "bi-grid-1x2", "Overview"], ["my-classes", "bi-easel", "My classes"], ["attendance", "bi-calendar2-check", "Attendance"],
      ["assessments", "bi-journal-check", "Assessments"], ["homework", "bi-journal-text", "Homework"], ["my-announcements", "bi-megaphone", "Announcements"]
    ];
    return [["dashboard", "bi-grid-1x2", "My overview"], ["academics", "bi-journal-bookmark", "My learning"], ["my-announcements", "bi-megaphone", "Announcements"]];
  }

  function renderShell() {
    const name = state.user.name || state.user.email;
    const role = state.user.role;
    $("#userName").textContent = name;
    $("#userRole").textContent = role;
    $("#userAvatar").textContent = name.split(/\s+/).slice(0, 2).map(function (part) { return part.charAt(0); }).join("").toUpperCase();
    $("#portalSchoolName").textContent = document.documentElement.dataset.school || "Northstar Academy";
    $("#todayLabel").textContent = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" }).format(new Date());
    $("#portalNav").innerHTML = navConfig().map(function (item) {
      return '<button type="button" data-page="' + item[0] + '" class="' + (item[0] === state.page ? "active" : "") + '"><i class="bi ' + item[1] + '"></i>' + item[2] + "</button>";
    }).join("");
    $("#loadingState").classList.add("d-none");
    $("#portalApp").classList.remove("d-none");
  }

  async function go(page) {
    if (!pageLabels[page]) return;
    state.page = page;
    renderShell();
    $("#pageTitle").textContent = pageLabels[page];
    $("#pageHeading").textContent = pageLabels[page];
    content.innerHTML = '<div class="py-5 text-center text-secondary"><span class="spinner-border spinner-border-sm me-2"></span>Loading…</div>';
    try {
      if (state.user.role === "admin") {
        if (page === "dashboard") await adminDashboard();
        else if (page === "applications") await adminApplications();
        else if (page === "students") await adminStudents();
        else if (page === "teachers") await adminTeachers();
        else if (page === "classes") await adminClasses();
        else if (page === "finance") await adminFinance();
        else if (page === "announcements") await adminAnnouncements();
        else if (page === "messages") await adminMessages();
      } else if (state.user.role === "teacher") {
        if (page === "dashboard") await teacherDashboard();
        else if (page === "my-classes") await teacherClasses();
        else if (page === "attendance") await teacherAttendance();
        else if (page === "assessments") await teacherAssessments();
        else if (page === "homework") await teacherHomework();
        else await userAnnouncements();
      } else {
        if (page === "dashboard") await studentDashboard();
        else if (page === "academics") await studentAcademics();
        else await userAnnouncements();
      }
      renderShell();
    } catch (error) {
      content.innerHTML = '<div class="alert alert-danger">' + esc(error.message) + "</div>";
    }
  }

  async function adminDashboard() {
    const data = await request("/api/admin/dashboard");
    const stats = [
      metric("Total students", number(data.students), "bi-people", number(data.activeStudents) + " active"),
      metric("Total teachers", number(data.teachers), "bi-person-video3", "Teaching staff"),
      metric("Total classes", number(data.classes), "bi-easel", "Active classes"),
      metric("New registrations", number(data.recentApplications), "bi-person-plus", number(data.pendingApplications) + " pending review"),
      metric("Approved students", number(data.approvedApplications), "bi-patch-check", "Applications approved"),
      metric("Pending applications", number(data.pendingApplications), "bi-hourglass-split", "Awaiting a decision"),
      metric("Total school income", money(data.income), "bi-graph-up-arrow", "All recorded income"),
      metric("Total school expenses", money(data.expenses), "bi-graph-down-arrow", "All recorded expenses")
    ].join("");
    content.innerHTML = pageIntro("School at a glance", "A live overview of admissions, enrollment, and school finances.", '<button class="btn btn-primary btn-sm" data-page="applications"><i class="bi bi-inbox me-1"></i>Review applications</button>') +
      '<section class="metric-grid">' + stats + metric("Remaining balance", money(data.balance), "bi-wallet2", "Income minus expenses") + '</section><section class="panel-grid"><article class="panel"><div class="panel-heading"><div><h2>Financial position</h2><p>Recorded income and expenses</p></div></div><div class="panel-body"><div class="chart-box"><canvas id="financeChart" aria-label="Income and expenses"></canvas></div></div></article><article class="panel"><div class="panel-heading"><div><h2>Admission activity</h2><p>Application pipeline</p></div></div><div class="panel-body">' +
      metric("Pending", number(data.pendingApplications), "bi-hourglass", "Need review") + metric("Approved", number(data.approvedApplications), "bi-check2-circle", "Students onboarded") + metric("New this month", number(data.recentApplications), "bi-calendar-event", "Applications received") + "</div></article></section>";
    const canvas = $("#financeChart");
    if (canvas && window.Chart) {
      if (state.chart) state.chart.destroy();
      state.chart = new Chart(canvas, { type: "bar", data: { labels: ["School finances"], datasets: [{ label: "Income", data: [data.income], backgroundColor: "#4669e8", borderRadius: 8 }, { label: "Expenses", data: [data.expenses], backgroundColor: "#7dcbb0", borderRadius: 8 }] }, options: { maintainAspectRatio: false, plugins: { legend: { position: "bottom" } }, scales: { y: { beginAtZero: true } } } });
    }
  }

  async function adminApplications() {
    const search = $("#applicationSearch") ? $("#applicationSearch").value.trim() : "";
    const status = $("#applicationStatus") ? $("#applicationStatus").value : "pending";
    const params = new URLSearchParams({ status: status, search: search });
    const [data, classes] = await Promise.all([request("/api/admin/applications?" + params), request("/api/admin/classes")]);
    state.applications = data.applications;
    state.classes = classes.classes;
    const rows = data.applications.map(function (application) {
      return "<tr><td>" + esc(application.registration_no) + "</td><td>" + esc(application.full_name) + '</td><td>' + esc(application.course_name) + " · " + esc(application.grade_level) + "</td><td>" + esc(application.email) + "</td><td>" + esc(new Date(application.submitted_at).toLocaleDateString()) + "</td><td>" + badge(application.status) + '</td><td><button class="btn btn-outline-primary btn-sm" data-action="view-application" data-id="' + application.id + '">Review</button></td></tr>';
    }).join("");
    content.innerHTML = pageIntro("Registration applications", "Review family applications and enroll approved students in a class.") +
      '<div class="filter-bar"><input id="applicationSearch" class="form-control search-control" type="search" placeholder="Search name, reference, or email" value="' + esc(search) + '"><select id="applicationStatus" class="form-select"><option value="pending" ' + (status === "pending" ? "selected" : "") + '>Pending</option><option value="approved" ' + (status === "approved" ? "selected" : "") + '>Approved</option><option value="rejected" ' + (status === "rejected" ? "selected" : "") + '>Rejected</option><option value="" ' + (status === "" ? "selected" : "") + '>All</option></select><button class="btn btn-outline-secondary" data-action="refresh-applications"><i class="bi bi-arrow-clockwise"></i></button></div><section class="panel">' + table(["Registration #", "Student", "Course", "Email", "Submitted", "Status", "Action"], rows, "No applications match this filter.") + "</section>";
  }

  async function viewApplication(applicationId) {
    const [data, classData] = await Promise.all([request("/api/admin/applications/" + applicationId), request("/api/admin/classes")]);
    const app = data.application;
    const classes = classData.classes.filter(function (item) { return Number(item.course_id) === Number(app.course_id) && Number(item.student_count) < Number(item.capacity); });
    const history = data.history.map(function (item) { return '<li><strong>' + esc(item.new_status) + '</strong> · ' + esc(item.note || "") + " · " + esc(new Date(item.created_at).toLocaleString()) + "</li>"; }).join("") || "<li>Submitted online</li>";
    const reviewActions = app.status === "pending" ? '<div class="mb-3"><label class="form-label" for="decisionClass">Assign class when approving *</label><select class="form-select" id="decisionClass" name="classId"><option value="">Select class</option>' + selectOptions(classes, "id", function (item) { return item.name + " · " + item.academic_year + " · " + item.student_count + "/" + item.capacity; }) + '</select></div><div class="mb-3"><label class="form-label" for="decisionNote">Review note</label><textarea class="form-control" id="decisionNote" name="note" maxlength="500"></textarea></div><div class="d-flex gap-2"><button type="button" class="btn btn-success" data-action="decision" data-decision="approved" data-id="' + app.id + '">Approve &amp; create student account</button><button type="button" class="btn btn-outline-danger" data-action="decision" data-decision="rejected" data-id="' + app.id + '">Reject application</button></div>' : "<p>Application has already been reviewed.</p>";
    openModal("Application · " + app.registration_no, "application-review", '<div class="row g-3"><div class="col-md-6"><strong>' + esc(app.full_name) + "</strong><br>" + esc(app.gender) + " · born " + esc(app.date_of_birth) + "<br>" + esc(app.phone) + "<br>" + esc(app.email) + "</div><div class=\"col-md-6\"><strong>Parent / guardian</strong><br>" + esc(app.guardian_name) + "<br>" + esc(app.guardian_phone) + "<br><strong>Course</strong><br>" + esc(app.course_name) + " · " + esc(app.grade_level) + "</div><div class=\"col-12\"><strong>Home address</strong><p>" + esc(app.address) + "</p><strong>Previous education</strong><p>" + esc(app.previous_education || "Not provided") + "</p>" + (app.photo_key ? '<img class="img-thumbnail mb-3" style="max-width:180px" alt="Applicant photo" src="/api/admin/applications/' + app.id + '/photo">' : "") + '</div><div class="col-12"><strong>Review history</strong><ul class="small mt-2">' + history + "</ul></div><div class=\"col-12\">" + reviewActions + "</div></div>");
  }

  async function decideApplication(button) {
    const decision = button.dataset.decision;
    const classId = $("#decisionClass").value;
    if (decision === "approved" && !classId) return toastMessage("Choose an available class before approval.", "error");
    const data = await request("/api/admin/applications/" + button.dataset.id + "/decision", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision: decision, classId: classId, note: $("#actionForm [name=note]").value })
    });
    modal.hide();
    if (data.temporaryPassword) {
      openModal("Student account created", "credential-copy", '<div class="alert alert-warning">Copy the temporary password now. The student will be required to change it at first sign-in.</div><p>Temporary password</p><input class="form-control" id="temporaryPassword" readonly value="' + esc(data.temporaryPassword) + '"><p class="small text-secondary mt-2">Share this privately with the family. It is not stored in plain text and cannot be shown again.</p>', "Done");
      $("#actionModalFooter").innerHTML = '<button type="button" class="btn btn-primary" data-action="copy-password">Copy password</button><button type="button" class="btn btn-light" data-bs-dismiss="modal">Done</button>';
    } else toastMessage(data.message, "success");
    await adminApplications();
  }

  async function adminStudents() {
    const search = $("#studentSearch") ? $("#studentSearch").value.trim() : "";
    const classId = $("#studentClassFilter") ? $("#studentClassFilter").value : "";
    const status = $("#studentStatusFilter") ? $("#studentStatusFilter").value : "active";
    const params = new URLSearchParams({ search: search, classId: classId, status: status });
    const [data, classData] = await Promise.all([request("/api/admin/students?" + params), request("/api/admin/classes")]);
    state.students = data.students;
    state.classes = classData.classes;
    const rows = data.students.map(function (student) {
      return "<tr><td>" + esc(student.full_name) + "</td><td>" + esc(student.student_code) + "</td><td>" + esc(student.class_name || "Not assigned") + "</td><td>" + esc(student.grade_level) + "</td><td>" + esc(student.guardian_name || "—") + "</td><td>" + esc(student.email) + "</td><td>" + badge(student.status) + '</td><td><button class="btn btn-outline-primary btn-sm" data-action="view-student" data-id="' + student.id + '">View</button></td></tr>';
    }).join("");
    const classOptions = '<option value="">All classes</option>' + selectOptions(state.classes, "id", function (item) { return item.name + " · " + item.grade_level; }, classId);
    content.innerHTML = pageIntro("Student records", "Search and manage enrolled students. Deactivation preserves academic and financial history.", '<button class="btn btn-primary btn-sm" data-action="add-student"><i class="bi bi-person-plus me-1"></i>Add student</button><button class="btn btn-outline-secondary btn-sm" data-action="export-students"><i class="bi bi-download me-1"></i>Export CSV</button>') +
      '<div class="filter-bar"><input id="studentSearch" class="form-control search-control" type="search" placeholder="Search student name, code, or email" value="' + esc(search) + '"><select id="studentClassFilter" class="form-select">' + classOptions + '</select><select id="studentStatusFilter" class="form-select"><option value="active" ' + (status === "active" ? "selected" : "") + '>Active</option><option value="inactive" ' + (status === "inactive" ? "selected" : "") + '>Inactive</option><option value="" ' + (status === "" ? "selected" : "") + '>All</option></select></div><section class="panel">' + table(["Student", "Student ID", "Class", "Grade", "Guardian", "Email", "Status", "Profile"], rows, "No students found.") + "</section>";
  }

  function studentModal(student) {
    const editing = Boolean(student);
    const title = editing ? "Edit student details" : "Add student & account";
    const fields = editing
      ? '<input type="hidden" name="studentId" value="' + student.id + '"><div class="row g-3"><div class="col-md-6"><label class="form-label">Full name</label><input class="form-control" name="fullName" required value="' + esc(student.full_name) + '"></div><div class="col-md-6"><label class="form-label">Email</label><input class="form-control" name="email" type="email" required value="' + esc(student.email) + '"></div><div class="col-md-6"><label class="form-label">Phone</label><input class="form-control" name="phone" required value="' + esc(student.phone) + '"></div><div class="col-md-6"><label class="form-label">Date of birth</label><input class="form-control" name="dateOfBirth" type="date" required value="' + esc(student.date_of_birth) + '"></div><div class="col-12"><label class="form-label">Address</label><input class="form-control" name="address" required value="' + esc(student.address) + '"></div></div>'
      : '<div class="row g-3"><div class="col-md-6"><label class="form-label">Full name</label><input class="form-control" name="fullName" required maxlength="120"></div><div class="col-md-6"><label class="form-label">Email (login)</label><input class="form-control" name="email" type="email" required></div><div class="col-md-6"><label class="form-label">Gender</label><select class="form-select" name="gender" required><option value="">Choose</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option><option value="prefer_not_to_say">Prefer not to say</option></select></div><div class="col-md-6"><label class="form-label">Date of birth</label><input class="form-control" name="dateOfBirth" type="date" required></div><div class="col-md-6"><label class="form-label">Phone</label><input class="form-control" name="phone" required></div><div class="col-md-6"><label class="form-label">Course</label><select class="form-select" name="courseId" required><option value="">Choose course</option>' + selectOptions(state.courses, "id", function (item) { return item.grade_level + " · " + item.name; }) + '</select></div><div class="col-md-6"><label class="form-label">Class (optional)</label><select class="form-select" name="classId"><option value="">Not assigned yet</option>' + selectOptions(state.classes, "id", function (item) { return item.name + " · " + item.academic_year; }) + '</select></div><div class="col-md-6"><label class="form-label">Home address</label><input class="form-control" name="address" required></div><div class="col-md-6"><label class="form-label">Parent / guardian</label><input class="form-control" name="guardianName" required></div><div class="col-md-6"><label class="form-label">Guardian phone</label><input class="form-control" name="guardianPhone" required></div></div>';
    openModal(title, editing ? "edit-student" : "add-student", fields);
  }

  async function viewStudent(id) {
    const [data, classData] = await Promise.all([request("/api/admin/students/" + id), request("/api/admin/classes")]);
    const student = data.student;
    state.classes = classData.classes;
    const classForm = '<hr><form id="assignClassForm" data-student-id="' + student.id + '"><label class="form-label">Assign / change class</label><div class="input-group"><select class="form-select" name="classId" required><option value="">Choose a class</option>' + selectOptions(state.classes.filter(function (item) { return Number(item.course_id) === Number(student.course_id); }), "id", function (item) { return item.name + " · " + item.student_count + "/" + item.capacity; }) + '</select><button class="btn btn-outline-primary" type="submit">Assign</button></div></form>';
    const payments = data.payments.map(function (payment) { return "<tr><td>" + esc(payment.payment_date) + "</td><td>" + esc(payment.tuition_month || "—") + "</td><td>" + money(payment.amount) + "</td><td>" + esc(payment.method) + "</td></tr>"; }).join("");
    openModal("Student profile · " + student.student_code, "view-student", '<div class="d-flex justify-content-between align-items-start"><div><h3 class="fs-6">' + esc(student.full_name) + '</h3><div class="small text-secondary">' + esc(student.email) + " · " + esc(student.phone) + "</div><div class=\"small mt-2\">" + esc(student.address) + "</div></div>" + badge(student.status) + '</div><div class="row g-2 small mt-3"><div class="col-sm-6"><strong>Course:</strong> ' + esc(student.course_name) + " · " + esc(student.grade_level) + '</div><div class="col-sm-6"><strong>Class:</strong> ' + esc(student.class_name || "Not assigned") + '</div><div class="col-sm-6"><strong>Guardian:</strong> ' + esc(student.guardian_name || "—") + " · " + esc(student.guardian_phone || "") + '</div><div class="col-sm-6"><strong>Academic year:</strong> ' + esc(student.academic_year || "—") + "</div></div>" + classForm + '<hr><h3 class="fs-6">Payment history</h3>' + table(["Date", "Tuition month", "Amount", "Method"], payments, "No payments recorded.") + '<div class="d-flex gap-2 mt-3"><button class="btn btn-outline-primary btn-sm" data-action="edit-student" data-id="' + student.id + '">Edit profile</button>' + (student.status === "active" ? '<button class="btn btn-outline-danger btn-sm" data-action="deactivate-student" data-id="' + student.id + '">Deactivate account</button>' : "") + "</div>");
  }

  async function adminTeachers() {
    const data = await request("/api/admin/teachers");
    state.teachers = data.teachers;
    const rows = data.teachers.map(function (teacher) {
      return "<tr><td>" + esc(teacher.full_name) + "</td><td>" + esc(teacher.email) + "</td><td>" + esc(teacher.subject_specialization) + "</td><td>" + money(teacher.salary) + "</td><td>" + number(teacher.class_count) + "</td><td>" + badge(teacher.is_active ? "active" : "inactive") + '</td><td><button class="btn btn-outline-primary btn-sm" data-action="edit-teacher" data-id="' + teacher.id + '">Edit</button> ' + (teacher.is_active ? '<button class="btn btn-outline-danger btn-sm" data-action="deactivate-teacher" data-id="' + teacher.id + '">Deactivate</button>' : "") + "</td></tr>";
    }).join("");
    content.innerHTML = pageIntro("Teacher management", "Manage teaching staff, subject expertise, salaries, and portal accounts.", '<button class="btn btn-primary btn-sm" data-action="add-teacher"><i class="bi bi-person-plus me-1"></i>Add teacher</button>') + '<section class="panel">' + table(["Teacher", "Email", "Specialization", "Monthly salary", "Classes", "Status", "Actions"], rows, "No teachers are on file.") + "</section>";
  }

  function teacherModal(teacher) {
    const editing = Boolean(teacher);
    const fields = (editing ? '<input type="hidden" name="teacherId" value="' + teacher.id + '">' : "") + '<div class="row g-3"><div class="col-md-6"><label class="form-label">Full name</label><input class="form-control" name="fullName" required value="' + esc(teacher ? teacher.full_name : "") + '"></div><div class="col-md-6"><label class="form-label">Email (portal login)</label><input class="form-control" name="email" type="email" required value="' + esc(teacher ? teacher.email : "") + '"></div><div class="col-md-6"><label class="form-label">Phone</label><input class="form-control" name="phone" value="' + esc(teacher ? teacher.phone : "") + '"></div><div class="col-md-6"><label class="form-label">Subject specialization</label><input class="form-control" name="subjectSpecialization" required value="' + esc(teacher ? teacher.subject_specialization : "") + '"></div><div class="col-md-6"><label class="form-label">Monthly salary</label><input class="form-control" name="salary" type="number" min="0" step="0.01" required value="' + esc(teacher ? teacher.salary : 0) + '"></div><div class="col-md-6"><label class="form-label">Hire date</label><input class="form-control" name="hiredOn" type="date" value="' + esc(teacher ? teacher.hired_on : today()) + '"></div></div>' + (editing ? "" : '<p class="small text-secondary mt-3">A one-time temporary password will be generated. The teacher must change it after signing in.</p>');
    openModal(editing ? "Edit teacher" : "Add teacher", editing ? "edit-teacher" : "add-teacher", fields);
  }

  async function loadAdminSetup() {
    const [courseData, classData, teacherData, subjectData] = await Promise.all([
      request("/api/admin/courses"), request("/api/admin/classes"), request("/api/admin/teachers"), request("/api/admin/subjects")
    ]);
    state.courses = courseData.courses;
    state.classes = classData.classes;
    state.teachers = teacherData.teachers.filter(function (teacher) { return teacher.is_active; });
    state.subjects = subjectData.subjects;
  }

  async function adminClasses() {
    await loadAdminSetup();
    const rows = state.classes.map(function (item) {
      return "<tr><td>" + esc(item.name) + "</td><td>" + esc(item.course_name) + " · " + esc(item.grade_level) + "</td><td>" + esc(item.academic_year) + "</td><td>" + esc(item.room || "—") + "</td><td>" + item.student_count + " / " + item.capacity + '</td><td><button class="btn btn-outline-primary btn-sm" data-action="assign-teaching" data-id="' + item.id + '">Assign teacher / subject</button></td></tr>';
    }).join("");
    content.innerHTML = pageIntro("Classes &amp; subjects", "Create class groups and assign teachers to course subjects.", '<button class="btn btn-primary btn-sm" data-action="add-course"><i class="bi bi-journal-plus me-1"></i>Add course</button><button class="btn btn-outline-primary btn-sm" data-action="add-class"><i class="bi bi-plus-lg me-1"></i>Add class</button><button class="btn btn-outline-secondary btn-sm" data-action="add-subject"><i class="bi bi-bookmark-plus me-1"></i>Add subject</button>') + '<section class="panel mb-3">' + table(["Class", "Course", "Academic year", "Room", "Enrollment", "Teaching team"], rows, "No classes found.") + '</section><section class="panel"><div class="panel-heading"><div><h2>Course subjects</h2><p>Subjects are associated with their course.</p></div></div>' + table(["Code", "Subject", "Course"], state.subjects.map(function (subject) { return "<tr><td>" + esc(subject.code) + "</td><td>" + esc(subject.name) + "</td><td>" + esc(subject.course_name) + "</td></tr>"; }).join(""), "No subjects found.") + "</section>";
  }

  function courseModal() {
    openModal("Add course", "add-course", '<div class="mb-3"><label class="form-label">Course name</label><input class="form-control" name="name" required></div><div class="row g-3"><div class="col-md-6"><label class="form-label">Grade level</label><input class="form-control" name="gradeLevel" required placeholder="Grade 9"></div><div class="col-md-6"><label class="form-label">Monthly tuition</label><input class="form-control" name="tuitionFee" type="number" min="0" step="0.01" value="50" required></div><div class="col-12"><label class="form-label">Description</label><textarea class="form-control" name="description" rows="2"></textarea></div></div>');
  }

  function subjectModal() {
    openModal("Add course subject", "add-subject", '<div class="row g-3"><div class="col-md-6"><label class="form-label">Course</label><select class="form-select" name="courseId" required><option value="">Choose course</option>' + selectOptions(state.courses, "id", function (item) { return item.grade_level + " · " + item.name; }) + '</select></div><div class="col-md-6"><label class="form-label">Subject code</label><input class="form-control" name="code" maxlength="30" required placeholder="G1-ARTS"></div><div class="col-12"><label class="form-label">Subject name</label><input class="form-control" name="name" maxlength="120" required></div><div class="col-12"><label class="form-label">Description</label><textarea class="form-control" name="description" rows="2"></textarea></div></div>');
  }

  function classModal() {
    openModal("Create class", "add-class", '<div class="row g-3"><div class="col-md-6"><label class="form-label">Course</label><select class="form-select" name="courseId" required><option value="">Choose course</option>' + selectOptions(state.courses, "id", function (item) { return item.grade_level + " · " + item.name; }) + '</select></div><div class="col-md-6"><label class="form-label">Class name</label><input class="form-control" name="name" required placeholder="Grade 1 B"></div><div class="col-md-6"><label class="form-label">Academic year</label><input class="form-control" name="academicYear" required pattern="\\d{4}-\\d{4}" placeholder="2026-2027"></div><div class="col-md-6"><label class="form-label">Room</label><input class="form-control" name="room"></div><div class="col-md-6"><label class="form-label">Capacity</label><input class="form-control" name="capacity" type="number" min="1" max="500" value="40" required></div></div>');
  }

  async function assignTeaching(classId) {
    await loadAdminSetup();
    const classItem = state.classes.find(function (item) { return Number(item.id) === Number(classId); });
    if (!classItem) return toastMessage("Class not found.", "error");
    const subjects = state.subjects.filter(function (item) { return Number(item.course_id) === Number(classItem.course_id); });
    openModal("Assign teaching · " + classItem.name, "assign-teaching", '<input type="hidden" name="classId" value="' + classItem.id + '"><div class="row g-3"><div class="col-md-6"><label class="form-label">Teacher</label><select class="form-select" name="teacherId" required><option value="">Choose teacher</option>' + selectOptions(state.teachers, "id", function (item) { return item.full_name + " · " + item.subject_specialization; }) + '</select></div><div class="col-md-6"><label class="form-label">Course subject</label><select class="form-select" name="subjectId" required><option value="">Choose subject</option>' + selectOptions(subjects, "id", function (item) { return item.code + " · " + item.name; }) + '</select></div><div class="col-md-4"><label class="form-label">Day (1=Mon)</label><select class="form-select" name="dayOfWeek"><option value="">Not set</option>' + [1,2,3,4,5,6,7].map(function (n) { return '<option value="' + n + '">' + ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][n - 1] + "</option>"; }).join("") + '</select></div><div class="col-md-4"><label class="form-label">Start time</label><input class="form-control" name="startsAt" type="time"></div><div class="col-md-4"><label class="form-label">End time</label><input class="form-control" name="endsAt" type="time"></div></div>');
  }

  async function adminFinance() {
    const selectedMonth = $("#financeMonth") ? $("#financeMonth").value : today().slice(0, 7);
    const monthData = await request("/api/admin/reports/monthly?month=" + encodeURIComponent(selectedMonth));
    const [incomeData, expenseData, paymentData, studentsData, trendData] = await Promise.all([
      request("/api/admin/finance/income"), request("/api/admin/finance/expenses"), request("/api/admin/finance/payments"),
      request("/api/admin/students?status=active"), request("/api/admin/reports/trend?months=6")
    ]);
    state.finance = { income: incomeData.income, expenses: expenseData.expenses, payments: paymentData.payments, monthly: monthData };
    state.students = studentsData.students;
    const incomeRows = incomeData.income.slice(0, 100).map(function (item) { return "<tr><td>" + esc(item.income_date) + "</td><td>" + esc(item.description) + "</td><td>" + esc(item.category) + "</td><td>" + money(item.amount) + "</td></tr>"; }).join("");
    const expenseRows = expenseData.expenses.slice(0, 100).map(function (item) { return "<tr><td>" + esc(item.expense_date) + "</td><td>" + esc(item.description) + "</td><td>" + esc(item.category) + "</td><td>" + money(item.amount) + "</td></tr>"; }).join("");
    const unpaidRows = monthData.unpaidStudents.map(function (student) { return "<tr><td>" + esc(student.full_name) + "</td><td>" + esc(student.student_code) + "</td><td>" + money(student.tuition_fee) + "</td><td>" + money(student.paid) + '</td><td>' + money(student.outstanding) + '</td><td><button class="btn btn-outline-primary btn-sm" data-action="record-payment" data-student-id="' + student.id + '">Record payment</button></td></tr>'; }).join("");
    content.innerHTML = pageIntro("School finances", "Tuition receipts, other income, spending, and outstanding balances.", '<button class="btn btn-primary btn-sm" data-action="record-payment"><i class="bi bi-plus-circle me-1"></i>Record tuition</button><button class="btn btn-outline-primary btn-sm" data-action="add-income">Other income</button><button class="btn btn-outline-secondary btn-sm" data-action="add-expense">Add expense</button><button class="btn btn-outline-secondary btn-sm" data-action="export-finance">Export CSV</button><button class="btn btn-light btn-sm" data-action="print-finance">Print / PDF</button><button class="btn btn-light btn-sm" data-action="export-monthly">Monthly report CSV</button>') +
      '<div class="filter-bar"><label class="form-label mb-0" for="financeMonth">Report month</label><input class="form-control" id="financeMonth" type="month" value="' + esc(selectedMonth) + '"></div>' +
      '<section class="metric-grid">' + metric("Monthly income", money(monthData.income), "bi-graph-up-arrow", "Recorded in " + selectedMonth) + metric("Monthly expenses", money(monthData.expenses), "bi-graph-down-arrow", "Recorded in " + selectedMonth) + metric("Monthly balance", money(monthData.balance), "bi-wallet2", "Income less expenses") + metric("Tuition collected", money(monthData.tuitionCollected), "bi-mortarboard", number(monthData.studentsPaid) + " students paid") + '</section><section class="panel mb-3"><div class="panel-heading"><div><h2>Six-month financial trend</h2><p>Income and expenses by month.</p></div></div><div class="panel-body"><div class="chart-box"><canvas id="financeTrendChart" aria-label="Monthly income and expense comparison"></canvas></div></div></section>' +
      '<section class="panel mb-3"><div class="panel-heading"><div><h2>Unpaid tuition · ' + esc(selectedMonth) + '</h2><p>Students with an outstanding balance for the selected tuition month.</p></div></div>' + table(["Student", "Student ID", "Tuition", "Paid", "Outstanding", "Action"], unpaidRows, "All student tuition is up to date.") + '</section><section class="panel-grid"><article class="panel"><div class="panel-heading"><h2>Recent income</h2></div>' + table(["Date", "Description", "Category", "Amount"], incomeRows, "No income recorded.") + '</article><article class="panel"><div class="panel-heading"><h2>Recent expenses</h2></div>' + table(["Date", "Description", "Category", "Amount"], expenseRows, "No expenses recorded.") + "</article></section>";
    const canvas = $("#financeTrendChart");
    if (canvas && window.Chart) {
      if (state.chart) state.chart.destroy();
      state.chart = new Chart(canvas, {
        type: "line",
        data: {
          labels: trendData.months.map(function (item) { return item.month; }),
          datasets: [
            { label: "Income", data: trendData.months.map(function (item) { return item.income; }), borderColor: "#4669e8", backgroundColor: "#4669e8", tension: .25 },
            { label: "Expenses", data: trendData.months.map(function (item) { return item.expenses; }), borderColor: "#24a77a", backgroundColor: "#24a77a", tension: .25 }
          ]
        },
        options: { maintainAspectRatio: false, plugins: { legend: { position: "bottom" } }, scales: { y: { beginAtZero: true } } }
      });
    }
  }

  function paymentModal(studentId) {
    const students = state.students;
    if (!students.length) return toastMessage("Add or approve a student before recording tuition.", "error");
    openModal("Record tuition payment", "add-payment", '<div class="row g-3"><div class="col-12"><label class="form-label">Student</label><select class="form-select" name="studentId" required><option value="">Choose student</option>' + selectOptions(students, "id", function (item) { return item.full_name + " · " + item.student_code; }, studentId) + '</select></div><div class="col-md-6"><label class="form-label">Amount</label><input class="form-control" name="amount" type="number" min="0.01" step="0.01" required></div><div class="col-md-6"><label class="form-label">Payment date</label><input class="form-control" name="paymentDate" type="date" value="' + today() + '" required></div><div class="col-md-6"><label class="form-label">Tuition month</label><input class="form-control" name="tuitionMonth" type="month" value="' + today().slice(0,7) + '" required></div><div class="col-md-6"><label class="form-label">Method</label><select class="form-select" name="method"><option value="cash">Cash</option><option value="bank_transfer">Bank transfer</option><option value="card">Card</option><option value="mobile_payment">Mobile payment</option><option value="cheque">Cheque</option><option value="other">Other</option></select></div><div class="col-12"><label class="form-label">Receipt reference (optional)</label><input class="form-control" name="reference" maxlength="100"></div></div>');
  }

  function incomeModal() {
    openModal("Record other income", "add-income", '<div class="row g-3"><div class="col-md-6"><label class="form-label">Category</label><select class="form-select" name="category"><option value="registration">Registration fee</option><option value="donation">Donation</option><option value="grant">Grant</option><option value="other">Other</option></select></div><div class="col-md-6"><label class="form-label">Amount</label><input class="form-control" name="amount" type="number" min="0.01" step="0.01" required></div><div class="col-md-6"><label class="form-label">Date</label><input class="form-control" name="date" type="date" value="' + today() + '" required></div><div class="col-md-6"><label class="form-label">Description</label><input class="form-control" name="description" required maxlength="200"></div></div>');
  }

  async function expenseModal() {
    const data = await request("/api/admin/teachers");
    const teachers = data.teachers.filter(function (teacher) { return teacher.is_active; });
    openModal("Record school expense", "add-expense", '<div class="row g-3"><div class="col-md-6"><label class="form-label">Category</label><select class="form-select" name="category"><option value="salary">Teacher salary</option><option value="utilities">Utilities</option><option value="supplies">Supplies</option><option value="rent">Building rent</option><option value="maintenance">Maintenance</option><option value="equipment">Equipment</option><option value="other">Other</option></select></div><div class="col-md-6"><label class="form-label">Amount</label><input class="form-control" name="amount" type="number" min="0.01" step="0.01" required></div><div class="col-md-6"><label class="form-label">Date</label><input class="form-control" name="date" type="date" value="' + today() + '" required></div><div class="col-md-6"><label class="form-label">Teacher (for salary)</label><select class="form-select" name="teacherId"><option value="">Not applicable</option>' + selectOptions(teachers, "id", function (item) { return item.full_name; }) + '</select></div><div class="col-12"><label class="form-label">Description</label><input class="form-control" name="description" required maxlength="200"></div></div>');
  }

  async function adminAnnouncements() {
    const data = await request("/api/admin/announcements");
    content.innerHTML = pageIntro("School announcements", "Share important updates with students and teachers.", '<button class="btn btn-primary btn-sm" data-action="add-announcement"><i class="bi bi-plus-lg me-1"></i>Publish announcement</button>') +
      '<section class="content-card">' + (data.announcements.map(function (item) { return '<article class="announcement-item"><div class="d-flex justify-content-between gap-2"><strong>' + esc(item.title) + '</strong>' + badge(item.audience) + '</div><p>' + esc(item.body) + '</p><small>' + esc(new Date(item.published_at).toLocaleString()) + "</small></article>"; }).join("") || message("No announcements yet.")) + "</section>";
  }

  async function adminMessages() {
    const data = await request("/api/admin/contact-messages");
    const rows = data.messages.map(function (item) {
      return "<tr><td>" + esc(new Date(item.created_at).toLocaleString()) + "</td><td>" + esc(item.full_name) +
        '</td><td><a href="mailto:' + esc(item.email) + '">' + esc(item.email) + "</a></td><td class=\"message-cell\">" +
        esc(item.message) + "</td></tr>";
    }).join("");
    content.innerHTML = pageIntro("Contact messages", "Review questions submitted through the public school website.") +
      '<section class="panel"><div class="panel-heading"><div><h2>Recent messages</h2><p>The latest 500 messages are shown.</p></div></div><div class="panel-body">' +
      table(["Received", "From", "Email", "Message"], rows, "No contact messages yet.") + "</div></section>";
  }

  function announcementModal() {
    openModal("Publish announcement", "add-announcement", '<div class="mb-3"><label class="form-label">Title</label><input class="form-control" name="title" maxlength="180" required></div><div class="mb-3"><label class="form-label">Audience</label><select class="form-select" name="audience"><option value="all">Everyone</option><option value="students">Students</option><option value="teachers">Teachers</option></select></div><div><label class="form-label">Message</label><textarea class="form-control" name="body" rows="5" maxlength="5000" required></textarea></div>');
  }

  async function teacherDashboard() {
    const [stats, classData] = await Promise.all([request("/api/teacher/dashboard"), request("/api/teacher/classes")]);
    state.classes = classData.classes;
    content.innerHTML = pageIntro("Welcome, " + esc(state.user.name), "Your assigned classes and teaching activity for this school year.") +
      '<section class="metric-grid">' + metric("Assigned classes", number(stats.classes), "bi-easel", "Classes on your timetable") + metric("Students", number(stats.students), "bi-people", "Across your assigned classes") + metric("Upcoming homework", number(stats.upcomingHomework), "bi-journal-text", "Open assignments") + '</section><section class="content-card"><h2>Your classes</h2>' + (state.classes.map(function (item) { return '<article class="announcement-item d-flex justify-content-between align-items-center gap-2"><span><strong>' + esc(item.name) + " · " + esc(item.course_name) + '</strong><small class="d-block">' + esc(item.academic_year) + " · " + number(item.student_count) + " students</small></span><button class=\"btn btn-outline-primary btn-sm\" data-action=\"open-teacher-class\" data-id=\"" + item.id + '">Open class</button></article>'; }).join("") || message("No classes have been assigned to your account.", "info")) + "</section>";
  }

  async function teacherClasses() {
    const data = await request("/api/teacher/classes");
    state.classes = data.classes;
    const rows = data.classes.map(function (item) { return "<tr><td>" + esc(item.name) + "</td><td>" + esc(item.course_name) + " · " + esc(item.grade_level) + "</td><td>" + esc(item.academic_year) + "</td><td>" + number(item.student_count) + " / 40</td><td><button class=\"btn btn-outline-primary btn-sm\" data-action=\"open-teacher-class\" data-id=\"" + item.id + '">Students &amp; subjects</button></td></tr>'; }).join("");
    content.innerHTML = pageIntro("My assigned classes", "Student lists and subjects are limited to classes assigned to your teacher account.") + '<section class="panel">' + table(["Class", "Course", "Academic year", "Enrollment", "Action"], rows, "No classes assigned.") + "</section>";
  }

  async function openTeacherClass(classId) {
    const [students, subjects] = await Promise.all([request("/api/teacher/classes/" + classId + "/students"), request("/api/teacher/classes/" + classId + "/subjects")]);
    const rows = students.students.map(function (student) { return "<tr><td>" + esc(student.full_name) + "</td><td>" + esc(student.student_code) + "</td><td>" + esc(student.email) + "</td><td>" + badge(student.status) + "</td></tr>"; }).join("");
    openModal("Class roster", "class-roster", '<div class="mb-3"><strong>Assigned subjects:</strong> ' + subjects.subjects.map(function (subject) { return esc(subject.name); }).join(", ") + "</div>" + table(["Student", "Student ID", "Email", "Status"], rows, "No active students in this class."), "Done");
    $("#actionModalFooter").innerHTML = '<button type="button" class="btn btn-light" data-bs-dismiss="modal">Close</button>';
  }

  async function loadTeacherSelection() {
    const data = await request("/api/teacher/classes");
    state.classes = data.classes;
    const classSelect = $("#teacherClass");
    classSelect.innerHTML = '<option value="">Choose class</option>' + selectOptions(state.classes, "id", function (item) { return item.name + " · " + item.course_name; });
    if (state.classes.length) classSelect.value = state.classes[0].id;
    await loadTeacherSubjects();
  }

  async function loadTeacherSubjects() {
    const classSelect = $("#teacherClass");
    const subjectSelect = $("#teacherSubject");
    if (!classSelect || !subjectSelect || !classSelect.value) return;
    const data = await request("/api/teacher/classes/" + classSelect.value + "/subjects");
    subjectSelect.innerHTML = selectOptions(data.subjects, "id", function (item) { return item.name; });
    const studentSelect = $("#teacherStudent");
    if (studentSelect) {
      const roster = await request("/api/teacher/classes/" + classSelect.value + "/students");
      studentSelect.innerHTML = '<option value="">Choose student</option>' + selectOptions(roster.students, "id", function (item) { return item.full_name + " · " + item.student_code; });
    }
    const attendanceForm = $("#attendanceForm");
    if (attendanceForm) await loadAttendanceRoster();
  }

  async function teacherAttendance() {
    content.innerHTML = pageIntro("Daily attendance", "Mark and review attendance for your assigned classes.") +
      '<section class="panel"><div class="panel-body"><div class="row g-3 align-items-end"><div class="col-md-4"><label class="form-label" for="teacherClass">Class</label><select class="form-select" id="teacherClass"></select></div><div class="col-md-4"><label class="form-label" for="teacherSubject">Subject</label><select class="form-select" id="teacherSubject"></select></div><div class="col-md-4"><label class="form-label" for="attendanceDate">Date</label><input class="form-control" id="attendanceDate" type="date" value="' + today() + '"></div></div><form id="attendanceForm" class="mt-3"><div id="attendanceRoster"></div><button class="btn btn-primary mt-3" type="submit">Save attendance</button></form></div></section>';
    await loadTeacherSelection();
  }

  async function loadAttendanceRoster() {
    const classId = $("#teacherClass").value;
    const subjectId = $("#teacherSubject").value;
    if (!classId || !subjectId) return;
    const [roster, attendance] = await Promise.all([
      request("/api/teacher/classes/" + classId + "/students"),
      request("/api/teacher/classes/" + classId + "/attendance?subjectId=" + subjectId + "&date=" + $("#attendanceDate").value)
    ]);
    const saved = new Map(attendance.attendance.map(function (row) { return [Number(row.student_id), row]; }));
    const rows = roster.students.map(function (student) {
      const record = saved.get(Number(student.id));
      const statuses = ["present", "absent", "late", "excused"];
      const options = statuses.map(function (status) { return '<option value="' + status + '" ' + (record && record.status === status ? "selected" : status === "present" && !record ? "selected" : "") + ">" + status + "</option>"; }).join("");
      return "<tr><td>" + esc(student.full_name) + "</td><td>" + esc(student.student_code) + '</td><td><select class="form-select form-select-sm attendance-status" data-student-id="' + student.id + '">' + options + '</select></td><td><input class="form-control form-control-sm attendance-notes" data-student-id="' + student.id + '" maxlength="500" value="' + esc(record ? record.notes : "") + '" placeholder="Optional note"></td></tr>';
    }).join("");
    $("#attendanceRoster").innerHTML = table(["Student", "Student ID", "Status", "Notes"], rows, "No students are enrolled in this class.");
  }

  async function teacherAssessments() {
    content.innerHTML = pageIntro("Examinations & scores", "Record secure academic results for students in your assigned classes.") +
      '<section class="panel"><div class="panel-body"><form id="gradeForm" class="row g-3"><div class="col-md-6"><label class="form-label" for="teacherClass">Class</label><select class="form-select" id="teacherClass"></select></div><div class="col-md-6"><label class="form-label" for="teacherSubject">Subject</label><select class="form-select" id="teacherSubject"></select></div><div class="col-md-6"><label class="form-label" for="teacherStudent">Student</label><select class="form-select" id="teacherStudent" name="studentId" required></select></div><div class="col-md-6"><label class="form-label">Assessment type</label><select class="form-select" name="type"><option value="exam">Examination</option><option value="quiz">Quiz</option><option value="homework">Homework</option><option value="project">Project</option></select></div><div class="col-md-6"><label class="form-label">Assessment title</label><input class="form-control" name="title" maxlength="160" required></div><div class="col-md-3"><label class="form-label">Score</label><input class="form-control" name="score" type="number" min="0" step="0.01" required></div><div class="col-md-3"><label class="form-label">Out of</label><input class="form-control" name="maxScore" type="number" min="0.01" step="0.01" value="100" required></div><div class="col-12"><label class="form-label">Feedback</label><textarea class="form-control" name="feedback" rows="2" maxlength="1000"></textarea></div><div class="col-12"><button class="btn btn-primary" type="submit">Save student result</button></div></form></div></section>';
    await loadTeacherSelection();
  }

  async function teacherHomework() {
    const data = await request("/api/teacher/classes");
    state.classes = data.classes;
    const classesOptions = selectOptions(state.classes, "id", function (item) { return item.name + " · " + item.course_name; });
    content.innerHTML = pageIntro("Homework", "Create assignments for your classes and review student results.") +
      '<section class="panel mb-3"><div class="panel-body"><form id="homeworkForm" class="row g-3"><div class="col-md-4"><label class="form-label">Class</label><select class="form-select" id="teacherClass" name="classId" required><option value="">Choose class</option>' + classesOptions + '</select></div><div class="col-md-4"><label class="form-label">Subject</label><select class="form-select" id="teacherSubject" name="subjectId" required></select></div><div class="col-md-4"><label class="form-label">Due date</label><input class="form-control" name="dueDate" type="date" required></div><div class="col-md-6"><label class="form-label">Title</label><input class="form-control" name="title" maxlength="160" required></div><div class="col-md-3"><label class="form-label">Maximum score</label><input class="form-control" name="maxScore" type="number" min="0.01" value="100"></div><div class="col-12"><label class="form-label">Instructions</label><textarea class="form-control" name="description" rows="2"></textarea></div><div class="col-12"><button class="btn btn-primary" type="submit">Assign homework</button></div></form></div></section><section class="panel"><div class="panel-heading"><h2>Assignments in selected class</h2></div><div id="homeworkList"></div></section>';
    if (state.classes.length) {
      $("#teacherClass").value = state.classes[0].id;
      await fillHomeworkSubjects();
      await loadHomeworkList();
    }
  }

  async function fillHomeworkSubjects() {
    const classId = $("#teacherClass").value;
    if (!classId) return;
    const data = await request("/api/teacher/classes/" + classId + "/subjects");
    $("#teacherSubject").innerHTML = selectOptions(data.subjects, "id", function (item) { return item.name; });
  }

  async function loadHomeworkList() {
    const data = await request("/api/teacher/classes/" + $("#teacherClass").value + "/homework");
    $("#homeworkList").innerHTML = data.homework.map(function (item) {
      return '<article class="announcement-item d-flex flex-wrap justify-content-between align-items-center gap-2"><div><strong>' + esc(item.title) + '</strong><small class="d-block">' + esc(item.subject_name) + " · Due " + esc(item.due_date) + " · /" + esc(item.max_score) + '</small></div><button class="btn btn-outline-primary btn-sm" data-action="grade-homework" data-id="' + item.id + '">Review submissions</button></article>';
    }).join("") || '<div class="panel-body">' + message("No homework for this class.") + "</div>";
  }

  async function gradeHomework(homeworkId) {
    const studentsData = await request("/api/teacher/classes/" + $("#teacherClass").value + "/students");
    const students = studentsData.students;
    const rows = await Promise.all(students.map(async function (student) {
      return student;
    }));
    const homework = (await request("/api/teacher/classes/" + $("#teacherClass").value + "/homework")).homework.find(function (item) { return Number(item.id) === Number(homeworkId); });
    openModal("Homework submissions · " + (homework ? homework.title : ""), "grade-homework", '<p class="small text-secondary">Enter scores and feedback; leave the score blank while work is not yet graded.</p>' + rows.map(function (student) { return '<div class="row g-2 align-items-center py-2 border-bottom"><div class="col-md-4 small"><strong>' + esc(student.full_name) + '</strong><span class="d-block text-secondary">' + esc(student.student_code) + '</span></div><div class="col-md-3"><input class="form-control form-control-sm homework-score" data-student-id="' + student.id + '" type="number" min="0" step="0.01" placeholder="Score"></div><div class="col-md-5"><input class="form-control form-control-sm homework-feedback" data-student-id="' + student.id + '" maxlength="1000" placeholder="Feedback"></div></div>'; }).join(""), "Save results");
    $("#actionForm").dataset.homeworkId = homeworkId;
  }

  async function studentDashboard() {
    const data = await request("/api/student/overview");
    state.studentOverview = data;
    const attendanceRate = data.attendance.total ? Math.round(data.attendance.present / data.attendance.total * 100) : 0;
    content.innerHTML = pageIntro("Welcome, " + esc(data.student.full_name), esc(data.student.class_name || "Your student learning space") + " · " + esc(data.student.academic_year || "Current school year")) +
      '<section class="metric-grid">' + metric("Attendance", attendanceRate + "%", "bi-calendar2-check", data.attendance.present + " of " + data.attendance.total + " recorded sessions") + metric("Grade average", data.gradeAverage + "%", "bi-journal-check", "Across recorded assessments") + metric("Tuition due", money(data.tuition.outstanding), "bi-wallet2", money(data.tuition.paid) + " paid this month") + metric("Current class", data.student.class_name || "Not assigned", "bi-easel", data.student.course_name) + '</section><section class="panel-grid"><article class="content-card"><h2>My student profile</h2><p class="small mb-2"><strong>Student ID:</strong> ' + esc(data.student.student_code) + '</p><p class="small mb-2"><strong>Course:</strong> ' + esc(data.student.course_name) + " · " + esc(data.student.grade_level) + '</p><p class="small mb-0"><strong>Email:</strong> ' + esc(data.student.email) + '</p></article><article class="content-card"><h2>School announcements</h2>' + (data.announcements.map(function (item) { return '<article class="announcement-item"><strong>' + esc(item.title) + '</strong><p>' + esc(item.body) + '</p><small>' + esc(new Date(item.published_at).toLocaleDateString()) + "</small></article>"; }).join("") || message("No announcements yet.")) + "</article></section>";
  }

  async function studentAcademics() {
    const [data, overview] = await Promise.all([request("/api/student/academics"), request("/api/student/overview")]);
    const grades = data.grades.map(function (item) {
      const pct = item.max_score ? Math.round(item.score / item.max_score * 100) : 0;
      return "<tr><td>" + esc(item.title) + "</td><td>" + esc(item.subject_name) + "</td><td>" + esc(item.grade_type) + "</td><td>" + esc(item.score) + " / " + esc(item.max_score) + '</td><td>' + pct + "% · " + (pct >= 50 ? "Pass" : "Needs support") + "</td><td>" + esc(item.feedback || "—") + "</td></tr>";
    }).join("");
    const attendance = data.attendance.map(function (item) { return "<tr><td>" + esc(item.attendance_date) + "</td><td>" + esc(item.subject_name) + "</td><td>" + badge(item.status) + "</td><td>" + esc(item.notes || "—") + "</td></tr>"; }).join("");
    const homework = data.homework.map(function (item) { return "<tr><td>" + esc(item.title) + "</td><td>" + esc(item.subject_name) + "</td><td>" + esc(item.due_date) + "</td><td>" + (item.score == null ? "Pending" : esc(item.score) + " / " + esc(item.max_score)) + "</td><td>" + badge(item.status) + "</td><td>" + esc(item.feedback || "—") + "</td></tr>"; }).join("");
    const subjects = data.subjects.map(function (subject) { return '<div class="col-md-6 col-lg-4"><article class="student-card"><h3>' + esc(subject.name) + '</h3><p>' + esc(subject.teacher_name || "Teacher to be assigned") + '</p><small class="text-secondary">' + (subject.day_of_week ? ["","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"][subject.day_of_week] : "Schedule to be announced") + (subject.starts_at ? " · " + esc(subject.starts_at) + "–" + esc(subject.ends_at) : "") + "</small></article></div>"; }).join("");
    content.innerHTML = pageIntro("My learning", "Review your class subjects, attendance, homework, and examination results.") +
      '<section class="metric-grid">' + metric("Monthly tuition balance", money(overview.tuition.outstanding), "bi-wallet2", money(overview.tuition.paid) + " paid this month") + metric("Enrolled subjects", number(data.subjects.length), "bi-journal-bookmark", "Assigned to your current class") + '</section><h2 class="h6 mb-3">My subjects</h2><div class="row g-3 mb-4">' + (subjects || '<div class="col-12">' + message("Subjects will appear when a teacher is assigned.") + "</div>") + '</div><section class="panel mb-3"><div class="panel-heading"><h2>Examination &amp; assessment results</h2></div>' + table(["Assessment", "Subject", "Type", "Score", "Result", "Teacher feedback"], grades, "No results have been published.") + '</section><section class="panel-grid"><article class="panel"><div class="panel-heading"><h2>Attendance</h2></div>' + table(["Date", "Subject", "Status", "Note"], attendance, "No attendance has been recorded.") + '</article><article class="panel"><div class="panel-heading"><h2>Homework progress</h2></div>' + table(["Assignment", "Subject", "Due", "Score", "Status", "Feedback"], homework, "No homework has been assigned.") + "</article></section>";
  }

  async function userAnnouncements() {
    const data = await request("/api/" + state.user.role + "/announcements");
    content.innerHTML = pageIntro("School announcements", "Updates shared with the school community.") + '<section class="content-card">' + (data.announcements.map(function (item) { return '<article class="announcement-item"><div class="d-flex justify-content-between gap-2"><strong>' + esc(item.title) + '</strong><small>' + esc(new Date(item.published_at).toLocaleString()) + '</small></div><p>' + esc(item.body) + "</p></article>"; }).join("") || message("No announcements yet.")) + "</section>";
  }

  function csvDownload(filename, rows) {
    const content = rows.map(function (row) { return row.map(function (value) { return '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"'; }).join(","); }).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + content], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  async function handleSubmit(form, event) {
    event.preventDefault();
    const formData = new FormData(form);
    const values = Object.fromEntries(formData);
    const action = form.dataset.action;
    try {
      let result;
      if (action === "add-student") result = await request("/api/admin/students", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      else if (action === "edit-student") result = await request("/api/admin/students/" + values.studentId, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      else if (action === "add-teacher") result = await request("/api/admin/teachers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      else if (action === "edit-teacher") result = await request("/api/admin/teachers/" + values.teacherId, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      else if (action === "add-course") result = await request("/api/admin/courses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      else if (action === "add-subject") result = await request("/api/admin/subjects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      else if (action === "add-class") result = await request("/api/admin/classes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      else if (action === "assign-teaching") result = await request("/api/admin/classes/" + values.classId + "/teaching", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      else if (action === "add-payment") result = await request("/api/admin/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      else if (action === "add-income") result = await request("/api/admin/income", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      else if (action === "add-expense") result = await request("/api/admin/expenses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      else if (action === "add-announcement") result = await request("/api/admin/announcements", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      else if (action === "grade-homework") {
        const homeworkId = $("#actionForm").dataset.homeworkId;
        const scores = Array.from(document.querySelectorAll(".homework-score"));
        let saved = 0;
        for (const scoreInput of scores) {
          const studentId = scoreInput.dataset.studentId;
          const feedback = $('.homework-feedback[data-student-id="' + studentId + '"]').value;
          if (scoreInput.value === "" && !feedback) continue;
          await request("/api/teacher/homework/" + homeworkId + "/results/" + studentId, {
            method: "PUT", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ score: scoreInput.value, feedback: feedback })
          });
          saved++;
        }
        modal.hide();
        toastMessage(saved + " homework result(s) saved.");
        return;
      } else {
        return;
      }
      modal.hide();
      if (result && result.temporaryPassword) {
        await go(state.page);
        openModal("Account created", "credential-copy", '<div class="alert alert-warning">Share this temporary password privately. The user must change it at first sign-in.</div><label class="form-label">Temporary password</label><input class="form-control" id="temporaryPassword" readonly value="' + esc(result.temporaryPassword) + '">', "Done");
        $("#actionModalFooter").innerHTML = '<button type="button" class="btn btn-primary" data-action="copy-password">Copy password</button><button type="button" class="btn btn-light" data-bs-dismiss="modal">Done</button>';
      } else {
        toastMessage("Saved successfully.");
        await go(state.page);
      }
    } catch (error) {
      $("#actionModalBody").insertAdjacentHTML("afterbegin", '<div class="alert alert-danger">' + esc(error.message) + "</div>");
    }
  }

  async function submitAttendance(form, event) {
    event.preventDefault();
    const records = Array.from(document.querySelectorAll(".attendance-status")).map(function (select) {
      const id = select.dataset.studentId;
      return { studentId: id, status: select.value, notes: $('.attendance-notes[data-student-id="' + id + '"]').value };
    });
    try {
      const result = await request("/api/teacher/classes/" + $("#teacherClass").value + "/attendance", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId: $("#teacherSubject").value, date: $("#attendanceDate").value, records: records })
      });
      toastMessage(result.saved + " attendance record(s) saved.");
      await loadAttendanceRoster();
    } catch (error) { toastMessage(error.message, "error"); }
  }

  async function submitGrade(form, event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    values.classId = $("#teacherClass").value;
    values.subjectId = $("#teacherSubject").value;
    try {
      await request("/api/teacher/grades", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      toastMessage("Student result saved.");
      form.reset();
      await loadTeacherSubjects();
    } catch (error) { toastMessage(error.message, "error"); }
  }

  async function submitHomework(form, event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    try {
      const result = await request("/api/teacher/homework", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      toastMessage("Homework assigned to " + result.assignedStudents + " students.");
      form.reset();
      if (state.classes.length) $("#teacherClass").value = state.classes[0].id;
      await fillHomeworkSubjects();
      await loadHomeworkList();
    } catch (error) { toastMessage(error.message, "error"); }
  }

  async function assignStudentClass(form, event) {
    event.preventDefault();
    try {
      await request("/api/admin/students/" + form.dataset.studentId + "/class", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      toastMessage("Student class assignment updated.");
      await viewStudent(form.dataset.studentId);
    } catch (error) { toastMessage(error.message, "error"); }
  }

  async function handleAction(button) {
    const action = button.dataset.action;
    try {
      if (action === "view-application") await viewApplication(button.dataset.id);
      else if (action === "decision") await decideApplication(button);
      else if (action === "view-student") await viewStudent(button.dataset.id);
      else if (action === "edit-student") {
        modal.hide();
        const data = await request("/api/admin/students/" + button.dataset.id);
        studentModal(data.student);
      } else if (action === "add-student") { await loadAdminSetup(); studentModal(null); }
      else if (action === "deactivate-student") {
        if (!confirm("Deactivate this student account? Historical records will be retained.")) return;
        await request("/api/admin/students/" + button.dataset.id, { method: "DELETE" });
        modal.hide(); toastMessage("Student account deactivated."); await go("students");
      } else if (action === "add-teacher") teacherModal(null);
      else if (action === "edit-teacher") {
        const teacher = state.teachers.find(function (item) { return String(item.id) === button.dataset.id; });
        if (teacher) teacherModal(teacher);
        else {
          const data = await request("/api/admin/teachers");
          teacherModal(data.teachers.find(function (item) { return String(item.id) === button.dataset.id; }));
        }
      } else if (action === "deactivate-teacher") {
        if (!confirm("Deactivate this teacher account? Academic history will be retained.")) return;
        await request("/api/admin/teachers/" + button.dataset.id, { method: "DELETE" });
        toastMessage("Teacher account deactivated."); await go("teachers");
      } else if (action === "add-course") courseModal();
      else if (action === "add-subject") { await loadAdminSetup(); subjectModal(); }
      else if (action === "add-class") { await loadAdminSetup(); classModal(); }
      else if (action === "assign-teaching") await assignTeaching(button.dataset.id);
      else if (action === "record-payment") {
        const data = await request("/api/admin/students?status=active");
        state.students = data.students;
        paymentModal(button.dataset.studentId);
      } else if (action === "add-income") incomeModal();
      else if (action === "add-expense") await expenseModal();
      else if (action === "add-announcement") announcementModal();
      else if (action === "refresh-applications") await adminApplications();
      else if (action === "open-teacher-class") await openTeacherClass(button.dataset.id);
      else if (action === "grade-homework") await gradeHomework(button.dataset.id);
      else if (action === "export-students") {
        const data = await request("/api/admin/students?status=");
        csvDownload("northstar-students-" + today() + ".csv", [["Student ID","Name","Email","Phone","Course","Class","Status"]].concat(data.students.map(function (item) { return [item.student_code,item.full_name,item.email,item.phone,item.course_name,item.class_name,item.status]; })));
      } else if (action === "export-finance") {
        const [income, expenses] = await Promise.all([request("/api/admin/finance/income"), request("/api/admin/finance/expenses")]);
        csvDownload("northstar-finance-" + today() + ".csv", [["Date","Type","Category","Description","Amount"]].concat(income.income.map(function (item) { return [item.income_date,"Income",item.category,item.description,item.amount]; }), expenses.expenses.map(function (item) { return [item.expense_date,"Expense",item.category,item.description,-Number(item.amount)]; })));
      } else if (action === "export-monthly") {
        const monthKey = $("#financeMonth").value;
        const summary = state.finance.monthly;
        const payments = state.finance.payments.filter(function (payment) { return String(payment.tuition_month || "").slice(0, 7) === monthKey; }).map(function (payment) {
          return [payment.payment_date, payment.full_name, payment.student_code, payment.amount, payment.method];
        });
        csvDownload("northstar-monthly-report-" + monthKey + ".csv", [
          ["Monthly financial report", monthKey], ["Total income", summary.income], ["Total expenses", summary.expenses],
          ["Monthly balance", summary.balance], ["Tuition collected", summary.tuitionCollected], [],
          ["Payment date", "Student", "Student ID", "Amount", "Method"]
        ].concat(payments, [[], ["Outstanding student", "Student ID", "Tuition", "Paid", "Outstanding"]],
          summary.unpaidStudents.map(function (student) { return [student.full_name, student.student_code, student.tuition_fee, student.paid, student.outstanding]; })));
      } else if (action === "print-finance") {
        window.print();
      } else if (action === "copy-password") {
        await navigator.clipboard.writeText($("#temporaryPassword").value);
        toastMessage("Temporary password copied.");
      }
    } catch (error) { toastMessage(error.message, "error"); }
  }

  async function signOut() {
    try { await request("/api/auth/logout", { method: "POST" }); }
    catch (error) { console.error("Could not sign out cleanly.", error); }
    window.location.assign("/");
  }

  async function changePassword(event) {
    event.preventDefault();
    $("#passwordError").textContent = "";
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await request("/api/auth/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      passwordModal.hide();
      state.mustChangePassword = false;
      toastMessage("Password updated.");
      if (!state.page) await go(navConfig()[0][0]);
    } catch (error) { $("#passwordError").textContent = error.message; }
  }

  async function init() {
    try {
      const data = await request("/api/auth/me");
      state.user = data.user;
      state.csrf = data.csrfToken;
      state.mustChangePassword = data.mustChangePassword;
      try {
        const school = await request("/api/public/site");
        document.documentElement.dataset.school = school.school;
        document.documentElement.dataset.currency = school.currency;
      } catch (error) {
        console.error("Could not load school profile settings.", error);
      }
      renderShell();
      const firstPage = navConfig()[0][0];
      if (data.mustChangePassword) {
        $("#currentPasswordGroup").classList.add("d-none");
        $("#cancelPassword").classList.add("d-none");
        $("#passwordModalHelp").textContent = "For security, choose a new password before continuing. Use at least 12 characters with uppercase, lowercase, and a number.";
        passwordModal.show();
      } else {
        $("#currentPasswordGroup").classList.remove("d-none");
        $("#cancelPassword").classList.remove("d-none");
        await go(firstPage);
      }
    } catch (error) {
      window.location.assign("/login");
    }
  }

  document.addEventListener("click", function (event) {
    const pageButton = event.target.closest("[data-page]");
    if (pageButton) {
      event.preventDefault();
      if (pageButton.dataset.page !== state.page) go(pageButton.dataset.page);
      $("#portalSidebar").classList.remove("open");
      $("#sidebarShade").classList.remove("open");
      return;
    }
    const actionButton = event.target.closest("[data-action]");
    if (actionButton) { event.preventDefault(); handleAction(actionButton); }
  });

  document.addEventListener("change", function (event) {
    if (event.target.id === "applicationStatus" || event.target.id === "studentClassFilter" || event.target.id === "studentStatusFilter" || event.target.id === "financeMonth") go(state.page);
    if (["teacherClass", "teacherSubject", "attendanceDate"].includes(event.target.id)) {
      if (event.target.id === "teacherClass") loadTeacherSubjects();
      else if ($("#attendanceForm")) loadAttendanceRoster();
    }
  });

  document.addEventListener("input", function (event) {
    if (event.target.id === "applicationSearch" || event.target.id === "studentSearch") {
      clearTimeout(event.target.searchTimer);
      event.target.searchTimer = setTimeout(function () { go(state.page); }, 250);
    }
  });

  document.addEventListener("submit", function (event) {
    const form = event.target;
    if (form.id === "actionForm") handleSubmit(form, event);
    else if (form.id === "attendanceForm") submitAttendance(form, event);
    else if (form.id === "gradeForm") submitGrade(form, event);
    else if (form.id === "homeworkForm") submitHomework(form, event);
    else if (form.id === "assignClassForm") assignStudentClass(form, event);
    else if (form.id === "passwordForm") changePassword(event);
  });

  $("#logoutButton").addEventListener("click", signOut);
  $("#sidebarToggle").addEventListener("click", function () {
    $("#portalSidebar").classList.add("open");
    $("#sidebarShade").classList.add("open");
  });
  $("#sidebarShade").addEventListener("click", function () {
    $("#portalSidebar").classList.remove("open");
    $("#sidebarShade").classList.remove("open");
  });
  $("#changePasswordButton").addEventListener("click", function () {
    $("#currentPasswordGroup").classList.remove("d-none");
    $("#cancelPassword").classList.remove("d-none");
    passwordModal.show();
  });
  init();
}());
