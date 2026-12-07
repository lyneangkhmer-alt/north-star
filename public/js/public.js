"use strict";

(function () {
  const $ = function (selector) { return document.querySelector(selector); };
  let csrfToken = "";

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  async function getCsrfToken() {
    if (csrfToken) return csrfToken;
    const response = await fetch("/api/csrf");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not start a secure session.");
    csrfToken = data.token;
    return csrfToken;
  }

  async function api(url, options) {
    const config = Object.assign({ credentials: "same-origin" }, options || {});
    config.headers = new Headers(config.headers || {});
    if (config.method && !["GET", "HEAD"].includes(config.method.toUpperCase())) {
      config.headers.set("X-CSRF-Token", await getCsrfToken());
    }
    const response = await fetch(url, config);
    const data = response.status === 204 ? {} : await response.json().catch(function () { return {}; });
    if (!response.ok) {
      if (response.status === 403 && data.error && data.error.includes("session")) csrfToken = "";
      throw new Error(data.error || "Request could not be completed.");
    }
    return data;
  }

  function showMessage(element, message, kind) {
    element.className = "alert alert-" + kind + " mt-3";
    element.textContent = message;
    element.classList.remove("d-none");
  }

  async function loadSchool() {
    try {
      const data = await api("/api/public/site");
      $("#schoolName").textContent = data.school;
      $("#footerSchoolName").textContent = data.school;
      $("#statStudents").textContent = Number(data.stats.students).toLocaleString() + (Number(data.stats.students) >= 200 ? "+" : "");
      $("#statTeachers").textContent = Number(data.stats.teachers).toLocaleString();
      if (data.courses.length) {
        $("#courseList").innerHTML = data.courses.map(function (course, index) {
          const icon = ["bi-journal-bookmark", "bi-calculator", "bi-flask", "bi-globe2"][index % 4];
          return '<div class="col-md-6 col-lg-3"><article class="course-card"><span class="feature-icon sky"><i class="bi ' + icon + '"></i></span><div class="course-meta mt-3">' + escapeHtml(course.grade_level) + ' · ' + escapeHtml(course.tuition_fee) + '</div><h3>' + escapeHtml(course.name) + '</h3><p>' + escapeHtml(course.description || "A supportive learning path for curious students.") + '</p></article></div>';
        }).join("");
        $("#courseId").innerHTML = '<option value="">Choose a course</option>' + data.courses.map(function (course) {
          return '<option value="' + Number(course.id) + '">' + escapeHtml(course.grade_level + " · " + course.name) + "</option>";
        }).join("");
      } else {
        $("#courseId").innerHTML = '<option value="">No courses available yet — contact the school office</option>';
      }
      if (data.teachers.length) {
        $("#teacherList").innerHTML = data.teachers.map(function (teacher) {
          const initials = teacher.full_name.split(/\s+/).slice(0, 2).map(function (part) { return part.charAt(0); }).join("");
          return '<div class="col-md-6 col-lg-4"><article class="teacher-card"><div class="teacher-avatar">' + escapeHtml(initials) + '</div><div><h3>' + escapeHtml(teacher.full_name) + '</h3><p>' + escapeHtml(teacher.subject_specialization) + '</p><small>' + escapeHtml(teacher.email) + "</small></div></article></div>";
        }).join("");
      } else {
        $("#teacherList").innerHTML = '<div class="col-12"><p class="text-secondary">Our teaching team is preparing for the new school year.</p></div>';
      }
    } catch (error) {
      console.error("Could not load school information.", error);
    }
  }

  $("#currentYear").textContent = new Date().getFullYear();
  const birthDate = $("#dateOfBirth");
  birthDate.max = new Date().toISOString().slice(0, 10);
  loadSchool();
  getCsrfToken().catch(function (error) { console.error("Could not initialize secure forms.", error); });

  $("#registrationForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const form = event.currentTarget;
    const success = $("#applicationSuccess");
    const button = form.querySelector('button[type="submit"]');
    const spinner = button.querySelector(".spinner-border");
    const file = $("#photo").files[0];
    if (file && (file.size > 2 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type))) {
      showMessage(success, "Choose a JPEG, PNG, or WebP photo no larger than 2 MB.", "warning");
      return;
    }
    button.disabled = true;
    spinner.classList.remove("d-none");
    success.classList.add("d-none");
    try {
      const result = await api("/api/public/applications", { method: "POST", body: new FormData(form) });
      success.className = "alert alert-success mt-4";
      success.innerHTML = "<strong>Application received.</strong> Your registration number is <strong>" + escapeHtml(result.registrationNo) + "</strong>. Save it and use the form below with your email to check status.";
      success.scrollIntoView({ behavior: "smooth", block: "center" });
      form.reset();
    } catch (error) {
      showMessage(success, error.message, "danger");
    } finally {
      button.disabled = false;
      spinner.classList.add("d-none");
    }
  });

  $("#statusForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const result = $("#statusResult");
    const formData = new FormData(event.currentTarget);
    const params = new URLSearchParams({
      registrationNo: String(formData.get("registrationNo") || ""),
      email: String(formData.get("email") || "")
    });
    result.textContent = "Checking application…";
    try {
      const data = await api("/api/public/applications/status?" + params.toString());
      const application = data.application;
      result.innerHTML = '<div class="status-result"><strong>' + escapeHtml(application.status) + '</strong> — ' + escapeHtml(application.full_name) + '<br><span class="text-secondary">' + escapeHtml(application.course_name) + " · " + escapeHtml(application.grade_level) + " · Reference " + escapeHtml(application.registration_no) + "</span></div>";
    } catch (error) {
      result.innerHTML = '<div class="alert alert-warning mb-0">' + escapeHtml(error.message) + "</div>";
    }
  });

  $("#contactForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const form = event.currentTarget;
    const result = $("#contactResult");
    const values = Object.fromEntries(new FormData(form));
    result.className = "small mt-2";
    result.textContent = "Sending…";
    try {
      const response = await api("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values)
      });
      result.classList.add("text-success");
      result.textContent = response.message;
      form.reset();
    } catch (error) {
      result.classList.add("text-danger");
      result.textContent = error.message;
    }
  });

  $("#loginForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const errorBox = $("#loginError");
    const form = event.currentTarget;
    errorBox.textContent = "";
    const values = Object.fromEntries(new FormData(form));
    try {
      const result = await api("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values)
      });
      csrfToken = result.csrfToken;
      window.location.assign("/portal");
    } catch (error) {
      errorBox.textContent = error.message;
    }
  });

  const loginModal = $("#loginModal");
  if (window.location.pathname === "/login" && window.bootstrap) {
    bootstrap.Modal.getOrCreateInstance(loginModal).show();
  }
}());
