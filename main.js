(function () {
      "use strict";
      const STORE_KEY = "northstar-school-demo-v1";
      const currencyCode = "USD";
      const teacherSubjects = ["Mathematics", "Science", "English", "Social Studies", "Arts", "Physical Education"];
      const firstNames = ["Sokha", "Dara", "Sophea", "Bopha", "Sreypov", "Sokun", "Rith", "Vanna", "Malis", "Chenda", "Ravy", "Sothy", "Pisey", "Ratha", "Sreynich", "Kosal", "Chantha", "Mony", "Borey", "Li Ta Ya Ta"];
      const surnames = ["Sok", "Chan", "Kim", "Ouk", "Chea", "Heng", "Lim", "Mao", "Yim", "Touch"];
      const legacyFirstNames = ["Ava", "Noah", "Mia", "Liam", "Emma", "Ethan", "Amelia", "Lucas", "Sofia", "Mason", "Isla", "James", "Grace", "Leo", "Ella", "Oliver", "Chloe", "Henry", "Lily", "Jack"];
      const legacySurnames = ["Carter", "Bennett", "Collins", "Brooks", "Hayes", "Foster", "Reed", "Perry", "Ward", "Price"];
      const classes = ["Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Grade 6", "Grade 7", "Grade 8"];
      const now = new Date();
      const dateString = function (date) {
        return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
      };
      const thisMonthDate = function (day) { return dateString(new Date(now.getFullYear(), now.getMonth(), Math.min(day, now.getDate()))); };
      const lastMonthDate = function (day) { return dateString(new Date(now.getFullYear(), now.getMonth() - 1, day)); };
      const currentMonthKey = dateString(now).slice(0, 7);
      function createSeedTeachers() {
        return [
          { id: "TCH-001", name: "Sophea Chan", subject: "Mathematics", email: "sophea.chan@example.edu", phone: "+1 (555) 201-4401", joined: dateString(new Date(now.getFullYear() - 4, 8, 1)) },
          { id: "TCH-002", name: "Dara Sok", subject: "Science", email: "dara.sok@example.edu", phone: "+1 (555) 201-4402", joined: dateString(new Date(now.getFullYear() - 3, 8, 1)) },
          { id: "TCH-003", name: "Malis Kim", subject: "English", email: "malis.kim@example.edu", phone: "+1 (555) 201-4403", joined: dateString(new Date(now.getFullYear() - 2, 8, 1)) },
          { id: "TCH-004", name: "Rith Ouk", subject: "Social Studies", email: "rith.ouk@example.edu", phone: "+1 (555) 201-4404", joined: dateString(new Date(now.getFullYear() - 2, 8, 1)) },
          { id: "TCH-005", name: "Bopha Chea", subject: "Arts", email: "bopha.chea@example.edu", phone: "+1 (555) 201-4405", joined: dateString(new Date(now.getFullYear() - 1, 8, 1)) },
          { id: "TCH-006", name: "Kosal Heng", subject: "Physical Education", email: "kosal.heng@example.edu", phone: "+1 (555) 201-4406", joined: dateString(new Date(now.getFullYear() - 1, 8, 1)) }
        ];
      }
      function createSeed() {
        const students = [];
        for (let i = 0; i < 200; i++) {
          students.push({
            id: "STU-" + String(i + 1).padStart(3, "0"),
            name: firstNames[i % firstNames.length] + " " + surnames[Math.floor(i / firstNames.length)],
            grade: classes[Math.floor(i / 25) % classes.length],
            guardian: firstNames[(i + 7) % firstNames.length] + " " + surnames[(Math.floor(i / firstNames.length) + 3) % surnames.length],
            phone: "+1 (555) " + String(100 + (i % 800)).padStart(3, "0") + "-" + String(1000 + ((i * 37) % 9000)),
            tuition: 50,
            status: "Paid",
            joined: dateString(new Date(now.getFullYear() - (i % 3), (i * 7) % 12, 1 + (i % 27)))
          });
        }
        const income = [];
        students.forEach(function (student, index) {
          income.push({
            id: "INC-CUR-" + student.id,
            date: thisMonthDate(2),
            description: "Tuition fee · " + student.name,
            category: "Tuition",
            amount: student.tuition,
            method: "Bank transfer",
            student: student.name + " (" + student.id + ")",
            studentId: student.id
          });
          if (index < 190) {
            income.push({
              id: "INC-PREV-" + student.id,
              date: lastMonthDate(10),
              description: "Tuition fee · " + student.name,
              category: "Tuition",
              amount: student.tuition,
              method: "Bank transfer",
              student: student.name + " (" + student.id + ")",
              studentId: student.id
            });
          }
        });
        const expenses = [
          { id: "EXP-2001", date: thisMonthDate(3), description: "Teaching & staff salaries", category: "Salaries", amount: 4200, method: "Bank transfer" },
          { id: "EXP-2002", date: thisMonthDate(9), description: "Electricity and water", category: "Utilities", amount: 780, method: "Bank transfer" },
          { id: "EXP-2003", date: thisMonthDate(15), description: "Learning materials and supplies", category: "Supplies", amount: 620, method: "Card" },
          { id: "EXP-2004", date: thisMonthDate(20), description: "Internet and maintenance", category: "Operations", amount: 400, method: "Card" },
          { id: "EXP-PREV-1", date: lastMonthDate(3), description: "Teaching & staff salaries", category: "Salaries", amount: 4000, method: "Bank transfer" },
          { id: "EXP-PREV-2", date: lastMonthDate(9), description: "Electricity and water", category: "Utilities", amount: 750, method: "Bank transfer" },
          { id: "EXP-PREV-3", date: lastMonthDate(15), description: "Learning materials and supplies", category: "Supplies", amount: 550, method: "Card" },
          { id: "EXP-PREV-4", date: lastMonthDate(20), description: "Internet and maintenance", category: "Operations", amount: 400, method: "Card" }
        ];
        return {
          students: students,
          teachers: createSeedTeachers(),
          income: income,
          expenses: expenses,
          school: { name: "Northstar Academy", currency: "USD", tuition: 50, monthlyBudget: 6000, confirmedMonths: [] }
        };
      }
      function loadState() {
        try {
          const stored = localStorage.getItem(STORE_KEY);
          if (!stored) {
            const initial = createSeed();
            localStorage.setItem(STORE_KEY, JSON.stringify(initial));
            return initial;
          }
          const parsed = JSON.parse(stored);
          if (!parsed || !Array.isArray(parsed.students) || !Array.isArray(parsed.income) || !Array.isArray(parsed.expenses)) throw new Error("Stored data has an invalid shape.");
          if (!Array.isArray(parsed.teachers)) parsed.teachers = createSeedTeachers();
          parsed.school = parsed.school || { name: "Northstar Academy", currency: currencyCode, tuition: 50 };
          if (!Number.isFinite(Number(parsed.school.monthlyBudget))) parsed.school.monthlyBudget = 6000;
          if (!Array.isArray(parsed.school.confirmedMonths)) parsed.school.confirmedMonths = [];
          let updatedDemoData = false;
          parsed.students.forEach(function (student) {
            const studentNumber = Number(String(student.id).replace(/^STU-/, ""));
            const index = studentNumber - 1;
            if (!Number.isInteger(index) || index < 0 || index >= 200 || student.id !== "STU-" + String(studentNumber).padStart(3, "0")) return;
            const legacyName = legacyFirstNames[index % legacyFirstNames.length] + " " + legacySurnames[Math.floor(index / legacyFirstNames.length)];
            const legacyGuardian = legacyFirstNames[(index + 7) % legacyFirstNames.length] + " " + legacySurnames[(Math.floor(index / legacyFirstNames.length) + 3) % legacySurnames.length];
            if (student.name === legacyName) {
              student.name = firstNames[index % firstNames.length] + " " + surnames[Math.floor(index / firstNames.length)];
              updatedDemoData = true;
            }
            if (student.guardian === legacyGuardian) {
              student.guardian = firstNames[(index + 7) % firstNames.length] + " " + surnames[(Math.floor(index / firstNames.length) + 3) % surnames.length];
              updatedDemoData = true;
            }
          });
          const legacyTuition = parsed.income.find(function (item) { return item.id === "INC-1001" && item.category === "Tuition" && !item.studentId; });
          const tuitionTotal = parsed.students.reduce(function (sum, student) { return sum + Number(student.tuition || 0); }, 0);
          if (legacyTuition && parsed.students.length === 200 && Number(legacyTuition.amount) === tuitionTotal) {
            parsed.income = parsed.income.filter(function (item) { return item.id !== legacyTuition.id; });
            parsed.students.forEach(function (student) {
              parsed.income.push({
                id: "INC-CUR-" + student.id,
                date: legacyTuition.date,
                description: "Tuition fee · " + student.name,
                category: "Tuition",
                amount: Number(student.tuition),
                method: legacyTuition.method || "Bank transfer",
                student: student.name + " (" + student.id + ")",
                studentId: student.id
              });
            });
            const previousMonth = shiftMonth(currentMonthKey, -1);
            if (!parsed.income.some(function (item) { return item.date.slice(0, 7) === previousMonth; })) {
              parsed.students.slice(0, 190).forEach(function (student) {
                parsed.income.push({
                  id: "INC-PREV-" + student.id,
                  date: dateString(new Date(now.getFullYear(), now.getMonth() - 1, 10)),
                  description: "Tuition fee · " + student.name,
                  category: "Tuition",
                  amount: Number(student.tuition),
                  method: "Bank transfer",
                  student: student.name + " (" + student.id + ")",
                  studentId: student.id
                });
              });
            }
            const previousExpenses = [
              { id: "EXP-PREV-1", day: 3, description: "Teaching & staff salaries", category: "Salaries", amount: 4000, method: "Bank transfer" },
              { id: "EXP-PREV-2", day: 9, description: "Electricity and water", category: "Utilities", amount: 750, method: "Bank transfer" },
              { id: "EXP-PREV-3", day: 15, description: "Learning materials and supplies", category: "Supplies", amount: 550, method: "Card" },
              { id: "EXP-PREV-4", day: 20, description: "Internet and maintenance", category: "Operations", amount: 400, method: "Card" }
            ];
            previousExpenses.forEach(function (expense) {
              if (!parsed.expenses.some(function (item) { return item.id === expense.id; })) {
                parsed.expenses.push({
                  id: expense.id,
                  date: dateString(new Date(now.getFullYear(), now.getMonth() - 1, expense.day)),
                  description: expense.description,
                  category: expense.category,
                  amount: expense.amount,
                  method: expense.method
                });
              }
            });
            updatedDemoData = true;
          }
          if (updatedDemoData) {
            try { localStorage.setItem(STORE_KEY, JSON.stringify(parsed)); }
            catch (error) { console.error("Could not save updated demo data.", error); }
          }
          return parsed;
        } catch (error) {
          console.error("Could not load the saved school records.", error);
          return createSeed();
        }
      }
      let state = loadState();
      let activePage = "dashboard";
      let studentPage = 1;
      let teacherQuery = "";
      let selectedMonthlyMonth = currentMonthKey;
      let toastTimer;
      const pageNames = { dashboard: "Overview", students: "Students", teachers: "Teachers", income: "Income", expenses: "Expenses", monthly: "Monthly check", reports: "Financial reports", settings: "School settings" };
      const content = document.getElementById("content");
      const escapeHtml = function (value) {
        return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
        });
      };
      const money = function (amount) {
        return new Intl.NumberFormat(undefined, { style: "currency", currency: state.school.currency || currencyCode, maximumFractionDigits: 0 }).format(Number(amount) || 0);
      };
      const fmtDate = function (value) {
        if (!value) return "—";
        return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(value + "T12:00:00"));
      };
      const inPeriod = function (date, period) {
        const value = new Date(date + "T12:00:00");
        return period === "year" ? value.getFullYear() === now.getFullYear() : value.getFullYear() === now.getFullYear() && value.getMonth() === now.getMonth();
      };
      function shiftMonth(monthKey, offset) {
        const parts = monthKey.split("-").map(Number);
        const shifted = new Date(parts[0], parts[1] - 1 + offset, 1);
        return shifted.getFullYear() + "-" + String(shifted.getMonth() + 1).padStart(2, "0");
      }
      function monthTransactions(items, monthKey) {
        return items.filter(function (item) { return item.date.slice(0, 7) === monthKey; });
      }
      function monthlyData(monthKey) {
        const income = monthTransactions(state.income, monthKey);
        const expenses = monthTransactions(state.expenses, monthKey);
        const tuitionIncome = income.filter(function (item) { return item.category === "Tuition"; });
        const otherIncome = income.filter(function (item) { return item.category !== "Tuition"; });
        const paymentsByStudent = tuitionIncome.reduce(function (totals, item) {
          if (item.studentId) totals[item.studentId] = (totals[item.studentId] || 0) + Number(item.amount);
          return totals;
        }, {});
        const studentTotals = state.students.map(function (student) {
          const paid = paymentsByStudent[student.id] || 0;
          const fee = Math.max(0, Number(student.tuition) || 0);
          return { student: student, paid: paid, outstanding: Math.max(0, fee - paid), status: fee === 0 || paid >= fee ? "Paid" : paid > 0 ? "Partial" : "Unpaid" };
        });
        const totalIncome = income.reduce(function (sum, item) { return sum + Number(item.amount); }, 0);
        const totalExpenses = expenses.reduce(function (sum, item) { return sum + Number(item.amount); }, 0);
        const paidStudents = studentTotals.filter(function (item) { return item.status === "Paid"; }).length;
        const partialStudents = studentTotals.filter(function (item) { return item.status === "Partial"; }).length;
        const unpaidStudents = studentTotals.filter(function (item) { return item.status === "Unpaid"; }).length;
        const byCategory = function (items) {
          return items.reduce(function (totals, item) {
            totals[item.category] = (totals[item.category] || 0) + Number(item.amount);
            return totals;
          }, {});
        };
        return {
          month: monthKey,
          income: income,
          expenses: expenses,
          totalStudents: state.students.length,
          tuitionIncome: tuitionIncome.reduce(function (sum, item) { return sum + Number(item.amount); }, 0),
          otherIncome: otherIncome.reduce(function (sum, item) { return sum + Number(item.amount); }, 0),
          unlinkedTuition: tuitionIncome.filter(function (item) { return !item.studentId; }).reduce(function (sum, item) { return sum + Number(item.amount); }, 0),
          totalIncome: totalIncome,
          totalExpenses: totalExpenses,
          profit: totalIncome - totalExpenses,
          outstanding: studentTotals.reduce(function (sum, item) { return sum + item.outstanding; }, 0),
          paidStudents: paidStudents,
          partialStudents: partialStudents,
          unpaidStudents: unpaidStudents,
          collectionRate: state.students.length ? paidStudents / state.students.length * 100 : 0,
          studentTotals: studentTotals,
          incomeCategories: byCategory(income),
          expenseCategories: byCategory(expenses)
        };
      }
      function studentStatus(student, monthKey) {
        const data = monthlyData(monthKey || currentMonthKey);
        const item = data.studentTotals.find(function (row) { return row.student.id === student.id; });
        return item ? item.status : "Unpaid";
      }
      function percentChange(current, previous) {
        if (previous === 0) return current === 0 ? "No change" : "New";
        const percentage = (current - previous) / Math.abs(previous) * 100;
        return (percentage > 0 ? "+" : "") + percentage.toFixed(1) + "%";
      }
      function saveState() {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
        catch (error) { console.error("Could not save school records.", error); showToast("Could not save changes in this browser."); }
        if (window.location.protocol !== "file:") {
          const snapshot = JSON.stringify(state);
          persistenceQueue = persistenceQueue.then(function () {
            return fetch("/api/state", { method: "PUT", headers: { "Content-Type": "application/json" }, body: snapshot });
          }).then(function (response) {
            if (!response.ok) throw new Error("Database save failed with status " + response.status + ".");
          }).catch(function (error) {
            console.error("Could not save records to the local database.", error);
            showToast("Local database unavailable; changes are saved in this browser only.");
          });
        }
      }
      let persistenceQueue = Promise.resolve();
      async function loadServerState() {
        if (window.location.protocol === "file:") return;
        try {
          const response = await fetch("/api/state");
          if (!response.ok) throw new Error("Database load failed with status " + response.status + ".");
          const payload = await response.json();
          if (payload.state) {
            state = payload.state;
            if (!Array.isArray(state.teachers)) state.teachers = [];
            localStorage.setItem(STORE_KEY, JSON.stringify(state));
            render();
          } else {
            saveState();
          }
        } catch (error) {
          console.error("Could not load the local database.", error);
          showToast("SQLite unavailable; using this browser's saved records.");
        }
      }
      function showToast(message) {
        const toast = document.getElementById("toast");
        toast.textContent = message;
        toast.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 2600);
      }
      function pageHeader(title, subtitle, actions) {
        return '<div class="page-header"><div><div class="eyebrow">Northstar Academy</div><h1>' + title + '</h1><p class="subtitle">' + subtitle + '</p></div><div class="page-actions">' + (actions || "") + "</div></div>";
      }
      function transactionRows(items) {
        if (!items.length) return '<tr><td class="empty" colspan="5">No transactions recorded for this period.</td></tr>';
        return items.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 6).map(function (item) {
          const isIncome = item.type === "Income";
          return "<tr><td>" + escapeHtml(item.description) + '</td><td><span class="badge ' + (isIncome ? "badge-income" : "badge-expense") + '">' + item.type + "</span></td><td>" + escapeHtml(item.category) + "</td><td>" + fmtDate(item.date) + '</td><td class="amount">' + (isIncome ? "+" : "−") + money(item.amount) + "</td></tr>";
        }).join("");
      }
      function dashboard() {
        const period = document.getElementById("dashboardPeriod").value;
        const income = state.income.filter(function (item) { return inPeriod(item.date, period); });
        const expenses = state.expenses.filter(function (item) { return inPeriod(item.date, period); });
        const totalIncome = income.reduce(function (sum, item) { return sum + Number(item.amount); }, 0);
        const totalExpenses = expenses.reduce(function (sum, item) { return sum + Number(item.amount); }, 0);
        const profit = totalIncome - totalExpenses;
        const isMonth = period === "month";
        const transactions = income.map(function (item) { return Object.assign({ type: "Income" }, item); }).concat(expenses.map(function (item) { return Object.assign({ type: "Expense" }, item); }));
        const expenseGroups = expenses.reduce(function (groups, item) { groups[item.category] = (groups[item.category] || 0) + Number(item.amount); return groups; }, {});
        const categories = Object.keys(expenseGroups);
        const palette = ["#4669e8", "#24a77a", "#e7a83e", "#8d70df", "#e17783"];
        return pageHeader("Good morning, Admin 👋", "Here’s what’s happening at your school " + (isMonth ? "this month." : "this year."), '<button class="btn" data-action="export-report">↓ &nbsp;Export</button><button class="btn btn-primary" data-action="add-transaction">＋ &nbsp;Add transaction</button>') +
          '<section class="stats-grid">' +
          '<article class="card stat-card"><div class="stat-top"><span class="stat-label">Total students</span><span class="stat-icon icon-blue">♙</span></div><div class="stat-value">' + state.students.length + '</div><div class="stat-foot"><span class="trend">● Active enrollment</span><span> · all grades</span></div></article>' +
          '<article class="card stat-card"><div class="stat-top"><span class="stat-label">Total income</span><span class="stat-icon icon-green">↙</span></div><div class="stat-value">' + money(totalIncome) + '</div><div class="stat-foot"><span class="trend">↑ Tuition &amp; fees</span><span> · ' + income.length + ' records</span></div></article>' +
          '<article class="card stat-card"><div class="stat-top"><span class="stat-label">Total expenses</span><span class="stat-icon icon-red">↗</span></div><div class="stat-value">' + money(totalExpenses) + '</div><div class="stat-foot"><span>Across ' + expenses.length + ' recorded expenses</span></div></article>' +
          '<article class="card stat-card"><div class="stat-top"><span class="stat-label">Net ' + (profit >= 0 ? "profit" : "loss") + '</span><span class="stat-icon icon-amber">⌁</span></div><div class="stat-value">' + money(Math.abs(profit)) + '</div><div class="stat-foot"><span class="' + (profit >= 0 ? "trend" : "") + '">' + (profit >= 0 ? "↑ Positive balance" : "↓ Expenses exceed income") + '</span></div></article>' +
          '</section><section class="chart-grid">' +
          '<article class="card chart-card"><div class="section-heading"><div><h2>Income &amp; expenses</h2><p>Financial overview · last 6 months</p></div><div class="legend"><span><i class="dot" style="background:#4669e8"></i>Income</span><span><i class="dot" style="background:#79cbb0"></i>Expenses</span></div></div><div class="chart-wrap"><canvas id="trendChart" aria-label="Income and expenses trend chart"></canvas></div></article>' +
          '<article class="card chart-card"><div class="section-heading"><div><h2>Expense breakdown</h2><p>By operating category</p></div><span class="nav-count">Current period</span></div><div class="donut-wrap"><canvas id="expenseChart" aria-label="Expense breakdown chart"></canvas><div class="donut-center"><div class="donut-total">' + money(totalExpenses) + '</div><div class="donut-caption">Total expenses</div></div></div><div class="category-list">' + (categories.length ? categories.map(function (category, i) { return '<div class="category-row"><i class="dot" style="background:' + palette[i % palette.length] + '"></i>' + escapeHtml(category) + "<strong>" + money(expenseGroups[category]) + "</strong></div>"; }).join("") : '<div class="category-row">No expenses recorded in this period.</div>') + "</div></article>" +
          '</section><section class="lower-grid"><article class="card table-card"><div class="table-heading"><h2>Recent transactions</h2><a data-page-link="income">View all →</a></div><div class="table-wrap"><table><thead><tr><th>Description</th><th>Type</th><th>Category</th><th>Date</th><th>Amount</th></tr></thead><tbody>' + transactionRows(transactions) + '</tbody></table></div></article>' +
          '<article class="card activity-card"><div class="table-heading"><h2>Student fee status</h2><a data-page-link="students">View students →</a></div><div class="activity-list">' + statusActivity() + "</div></article></section>";
      }
      function statusActivity() {
        const month = monthlyData(currentMonthKey);
        const rows = [
          ["Paid", month.paidStudents, "badge-paid", "✓", "icon-green"],
          ["Partial payment", month.partialStudents, "badge-partial", "◐", "icon-amber"],
          ["Unpaid", month.unpaidStudents, "badge-unpaid", "!", "icon-red"]
        ];
        return rows.map(function (row) { return '<div class="activity"><div class="activity-icon ' + row[4] + '">' + row[3] + '</div><div class="activity-text"><strong>' + row[1] + " students</strong> · " + row[0] + '<div class="activity-time">Tuition fee status</div></div><span class="badge ' + row[2] + '" style="margin-left:auto">' + (state.students.length ? Math.round(row[1] / state.students.length * 100) : 0) + "%</span></div>"; }).join("");
      }
      function getStudentRows(query, status) {
        const normalized = query.trim().toLowerCase();
        return state.students.filter(function (student) {
          const matchesQuery = !normalized || (student.name + " " + student.id + " " + student.grade + " " + student.guardian).toLowerCase().includes(normalized);
          return matchesQuery && (!status || studentStatus(student) === status);
        });
      }
      function teachersPage() {
        const query = teacherQuery.trim().toLowerCase();
        const teachers = state.teachers.filter(function (teacher) {
          return !query || (teacher.name + " " + teacher.id + " " + teacher.subject + " " + teacher.email).toLowerCase().includes(query);
        });
        const rows = teachers.length ? teachers.map(function (teacher) {
          return "<tr><td>" + escapeHtml(teacher.name) + "</td><td>" + escapeHtml(teacher.id) + "</td><td>" + escapeHtml(teacher.subject) + "</td><td>" + escapeHtml(teacher.email || "—") + "</td><td>" + escapeHtml(teacher.phone || "—") + "</td><td>" + fmtDate(teacher.joined) + '</td><td><button class="btn btn-sm" data-action="edit-teacher" data-id="' + escapeHtml(teacher.id) + '">Edit</button> <button class="btn btn-sm" data-action="delete-teacher" data-id="' + escapeHtml(teacher.id) + '" aria-label="Delete ' + escapeHtml(teacher.name) + '">×</button></td></tr>';
        }).join("") : '<tr><td class="empty" colspan="7">No teachers match your search.</td></tr>';
        return pageHeader("Teachers", "Manage teaching staff, contact details, and subject assignments.", '<button class="btn btn-primary" data-action="add-teacher">＋ &nbsp;Add teacher</button>') +
          '<div class="toolbar"><div class="search"><span class="search-icon">⌕</span><input id="teacherSearch" type="search" placeholder="Search by name, ID, or subject..." value="' + escapeHtml(teacherQuery) + '" aria-label="Search teachers"></div><span class="subtitle">' + teachers.length + " of " + state.teachers.length + " teachers</span></div>" +
          '<section class="card data-card"><div class="table-wrap"><table><thead><tr><th>Teacher name</th><th>Staff ID</th><th>Subject</th><th>Email</th><th>Phone</th><th>Joined</th><th>Actions</th></tr></thead><tbody>' + rows + "</tbody></table></div></section>";
      }
      function studentsPage() {
        const query = document.getElementById("studentSearch") ? document.getElementById("studentSearch").value : "";
        const status = document.getElementById("studentStatusFilter") ? document.getElementById("studentStatusFilter").value : "";
        const filtered = getStudentRows(query, status);
        const pageCount = Math.max(1, Math.ceil(filtered.length / 10));
        studentPage = Math.min(studentPage, pageCount);
        const pageItems = filtered.slice((studentPage - 1) * 10, studentPage * 10);
        const rows = pageItems.length ? pageItems.map(function (student) {
          const status = studentStatus(student);
          const badge = status === "Paid" ? "badge-paid" : status === "Partial" ? "badge-partial" : "badge-unpaid";
          return "<tr><td>" + escapeHtml(student.name) + '</td><td>' + escapeHtml(student.id) + "</td><td>" + escapeHtml(student.grade) + "</td><td>" + escapeHtml(student.guardian) + "</td><td>" + money(student.tuition) + '</td><td><span class="badge ' + badge + '">' + escapeHtml(status) + '</span></td><td><button class="btn btn-sm" data-action="edit-student" data-id="' + escapeHtml(student.id) + '">Edit</button> <button class="btn btn-sm" data-action="delete-student" data-id="' + escapeHtml(student.id) + '" aria-label="Delete ' + escapeHtml(student.name) + '">×</button></td></tr>';
        }).join("") : '<tr><td class="empty" colspan="7">No students match your search.</td></tr>';
        const pages = Array.from({ length: pageCount }, function (_, i) { return '<button class="page-btn ' + (studentPage === i + 1 ? "active" : "") + '" data-action="student-page" data-page="' + (i + 1) + '">' + (i + 1) + "</button>"; }).join("");
        return pageHeader("Students", "Manage enrollment, student details, and tuition payment status.", '<button class="btn btn-primary" data-action="add-student">＋ &nbsp;Add student</button>') +
          '<div class="toolbar"><div class="search"><span class="search-icon">⌕</span><input id="studentSearch" type="search" placeholder="Search by name, ID, or class..." value="' + escapeHtml(query) + '" aria-label="Search students"></div><div class="filter-row"><select class="filter-select" id="studentStatusFilter" aria-label="Filter by payment status"><option value="">All payment statuses</option><option ' + (status === "Paid" ? "selected" : "") + '>Paid</option><option ' + (status === "Partial" ? "selected" : "") + '>Partial</option><option ' + (status === "Unpaid" ? "selected" : "") + '>Unpaid</option></select><button class="btn" data-action="export-students">↓ &nbsp;Export</button></div></div>' +
          '<section class="card data-card"><div class="table-wrap"><table><thead><tr><th>Student name</th><th>Student ID</th><th>Class / grade</th><th>Guardian</th><th>Monthly fee</th><th>Payment status</th><th>Actions</th></tr></thead><tbody>' + rows + '</tbody></table></div><div class="table-foot"><span>Showing ' + (filtered.length ? ((studentPage - 1) * 10 + 1) + "–" + Math.min(studentPage * 10, filtered.length) : 0) + " of " + filtered.length + " students</span><div class=\"pagination\">" + pages + "</div></div></section>";
      }
      function transactionPage(type) {
        const isIncome = type === "Income";
        const data = isIncome ? state.income : state.expenses;
        const searchId = isIncome ? "incomeSearch" : "expenseSearch";
        const query = document.getElementById(searchId) ? document.getElementById(searchId).value.trim().toLowerCase() : "";
        const items = data.filter(function (item) { return !query || (item.description + " " + item.category + " " + item.id).toLowerCase().includes(query); }).slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
        const total = items.reduce(function (sum, item) { return sum + Number(item.amount); }, 0);
        const categories = isIncome ? ["Tuition", "Registration", "Examination", "Other"] : ["Salaries", "Utilities", "Internet", "Supplies", "Equipment", "Maintenance", "Operations", "Other"];
        const rows = items.length ? items.map(function (item) {
          return "<tr><td>" + fmtDate(item.date) + "</td><td>" + escapeHtml(item.description) + "</td><td>" + escapeHtml(item.category) + "</td><td>" + escapeHtml(item.method) + "</td><td>" + (item.student ? escapeHtml(item.student) : "—") + '</td><td class="amount">' + money(item.amount) + '</td><td><button class="btn btn-sm" data-action="delete-transaction" data-type="' + (isIncome ? "income" : "expenses") + '" data-id="' + escapeHtml(item.id) + '" aria-label="Delete transaction">×</button></td></tr>';
        }).join("") : '<tr><td class="empty" colspan="7">No ' + (isIncome ? "income" : "expenses") + " recorded yet.</td></tr>";
        const sumLabel = isIncome ? "Total recorded income" : "Total recorded expenses";
        return pageHeader(isIncome ? "Income" : "Expenses", isIncome ? "Track tuition, registration, examination fees, and other school income." : "Keep track of salaries, bills, supplies, and operating costs.", '<button class="btn btn-primary" data-action="add-transaction" data-type="' + (isIncome ? "income" : "expense") + '">＋ &nbsp;Add ' + (isIncome ? "income" : "expense") + "</button>") +
          '<div class="toolbar"><div class="search"><span class="search-icon">⌕</span><input id="' + searchId + '" type="search" placeholder="Search transactions..." value="' + escapeHtml(query) + '" aria-label="Search transactions"></div><div class="filter-row"><button class="btn" data-action="export-' + (isIncome ? "income" : "expenses") + '">↓ &nbsp;Export CSV</button></div></div>' +
          '<div class="report-summary"><article class="card report-tile"><span>' + sumLabel + '</span><strong>' + money(total) + '</strong></article><article class="card report-tile"><span>Transactions</span><strong>' + items.length + '</strong></article><article class="card report-tile"><span>Categories used</span><strong>' + new Set(items.map(function (item) { return item.category; })).size + '</strong></article></div>' +
          '<section class="card data-card"><div class="table-wrap"><table><thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Method</th><th>Student</th><th>Amount</th><th>Action</th></tr></thead><tbody>' + rows + '</tbody></table></div></section>';
      }
      function reportsPage() {
        const period = document.getElementById("reportPeriod") ? document.getElementById("reportPeriod").value : "year";
        const selectedDate = (document.getElementById("reportDate") ? document.getElementById("reportDate").value : "") || dateString(now);
        const currentDate = dateString(now);
        const currentMonth = currentDate.slice(0, 7);
        let referenceDate;
        if (period === "year") {
          referenceDate = (selectedDate.match(/^\d{4}$/) ? selectedDate : selectedDate.slice(0, 4)) + "-01-01";
        } else if (period === "month") {
          let selectedMonth = selectedDate.slice(0, 7);
          if (selectedDate.match(/^\d{4}$/)) selectedMonth = selectedDate === currentDate.slice(0, 4) ? currentMonth : selectedDate + "-01";
          referenceDate = selectedMonth + "-01";
        } else if (selectedDate.match(/^\d{4}$/)) {
          referenceDate = selectedDate === currentDate.slice(0, 4) ? currentDate : selectedDate + "-01-01";
        } else if (selectedDate.match(/^\d{4}-\d{2}$/)) {
          referenceDate = selectedDate === currentMonth ? currentDate : selectedDate + "-01";
        } else {
          referenceDate = selectedDate;
        }
        const reference = new Date(referenceDate + "T12:00:00");
        const year = reference.getFullYear();
        const matchesPeriod = function (item) {
          const date = new Date(item.date + "T12:00:00");
          if (period === "day") return item.date === referenceDate;
          if (period === "month") return date.getFullYear() === year && date.getMonth() === reference.getMonth();
          return date.getFullYear() === year;
        };
        const incomes = state.income.filter(matchesPeriod);
        const expenses = state.expenses.filter(matchesPeriod);
        const totalIncome = incomes.reduce(function (sum, item) { return sum + Number(item.amount); }, 0);
        const totalExpense = expenses.reduce(function (sum, item) { return sum + Number(item.amount); }, 0);
        const lines = incomes.map(function (item) { return Object.assign({ type: "Income" }, item); }).concat(expenses.map(function (item) { return Object.assign({ type: "Expense" }, item); })).sort(function (a, b) { return b.date.localeCompare(a.date); });
        const rows = lines.length ? lines.map(function (item) { return "<tr><td>" + fmtDate(item.date) + "</td><td>" + escapeHtml(item.description) + '</td><td><span class="badge ' + (item.type === "Income" ? "badge-income" : "badge-expense") + '">' + item.type + "</span></td><td>" + escapeHtml(item.category) + '</td><td class="amount">' + (item.type === "Income" ? "+" : "−") + money(item.amount) + "</td></tr>"; }).join("") : '<tr><td colspan="5" class="empty">No records found for ' + year + ".</td></tr>";
        const periodLabel = period === "day" ? fmtDate(referenceDate) : period === "month" ? new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(reference) : String(year);
        return pageHeader("Financial reports", "Review income, expenses, and net performance by day, month, or year.", '<button class="btn" data-action="print-report">▤ &nbsp;Print / PDF</button><button class="btn btn-primary" data-action="export-report">↓ &nbsp;Export CSV</button>') +
          '<div class="toolbar"><div class="report-filter"><select class="filter-select" id="reportPeriod" aria-label="Report period"><option value="day" ' + (period === "day" ? "selected" : "") + '>Daily</option><option value="month" ' + (period === "month" ? "selected" : "") + '>Monthly</option><option value="year" ' + (period === "year" ? "selected" : "") + '>Yearly</option></select><input id="reportDate" type="' + (period === "year" ? "number" : period === "month" ? "month" : "date") + '" aria-label="Select report date" value="' + (period === "year" ? year : period === "month" ? referenceDate.slice(0, 7) : referenceDate) + '" ' + (period === "year" ? 'min="2000" max="2099"' : "") + '></div><span class="subtitle">Summary from recorded transactions</span></div>' +
          '<div class="report-summary"><article class="card report-tile"><span>Total income · ' + escapeHtml(periodLabel) + '</span><strong style="color:var(--green)">' + money(totalIncome) + '</strong></article><article class="card report-tile"><span>Total expenses · ' + escapeHtml(periodLabel) + '</span><strong style="color:var(--red)">' + money(totalExpense) + '</strong></article><article class="card report-tile"><span>Net ' + (totalIncome >= totalExpense ? "profit" : "loss") + ' · ' + escapeHtml(periodLabel) + '</span><strong>' + money(Math.abs(totalIncome - totalExpense)) + '</strong></article></div>' +
          '<section class="card data-card"><div class="table-heading"><h2>Transaction details</h2><span class="nav-count">' + lines.length + " records</span></div><div class=\"table-wrap\"><table><thead><tr><th>Date</th><th>Description</th><th>Type</th><th>Category</th><th>Amount</th></tr></thead><tbody>" + rows + "</tbody></table></div></section>";
      }
      function monthlyCheckPage() {
        const monthKey = document.getElementById("monthlyMonth") ? document.getElementById("monthlyMonth").value : selectedMonthlyMonth;
        selectedMonthlyMonth = monthKey || currentMonthKey;
        const current = monthlyData(selectedMonthlyMonth);
        const previous = monthlyData(shiftMonth(selectedMonthlyMonth, -1));
        const date = new Date(selectedMonthlyMonth + "-01T12:00:00");
        const label = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(date);
        const previousLabel = new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric" }).format(new Date(previous.month + "-01T12:00:00"));
        const budget = Math.max(0, Number(state.school.monthlyBudget) || 0);
        const confirmed = state.school.confirmedMonths.indexOf(selectedMonthlyMonth) !== -1;
        const notices = [];
        if (selectedMonthlyMonth === currentMonthKey && state.school.lastMonthReminder !== currentMonthKey) {
          notices.push('<div class="month-alert alert-blue"><span>◷</span><div><strong>New month check</strong><p>A new month has started. Review tuition collections and expenses.</p></div><button class="btn btn-sm" data-action="ack-month-start" data-month="' + selectedMonthlyMonth + '">Mark checked</button></div>');
        }
        if (current.outstanding > 0) {
          notices.push('<div class="month-alert alert-amber"><span>!</span><div><strong>Unpaid tuition needs follow-up</strong><p>' + current.partialStudents + ' partial and ' + current.unpaidStudents + ' unpaid students · ' + money(current.outstanding) + ' outstanding.</p></div><a class="btn btn-sm" href="#" data-page-link="students">Review students</a></div>');
        }
        if (budget > 0 && current.totalExpenses > budget) {
          notices.push('<div class="month-alert alert-red"><span>↗</span><div><strong>Monthly expense budget exceeded</strong><p>Expenses exceed the ' + money(budget) + ' budget by ' + money(current.totalExpenses - budget) + '.</p></div></div>');
        }
        if (!confirmed) {
          notices.push('<div class="month-alert alert-blue"><span>✓</span><div><strong>Monthly report needs review</strong><p>Confirm that you have reviewed the ' + escapeHtml(label) + ' financial report.</p></div><button class="btn btn-sm" data-action="confirm-month-report" data-month="' + selectedMonthlyMonth + '">Confirm report</button></div>');
        }
        if (current.unlinkedTuition > 0) {
          notices.push('<div class="month-alert alert-amber"><span>↗</span><div><strong>Some tuition is not linked to students</strong><p>' + money(current.unlinkedTuition) + ' is recorded without student details, so collection status may be incomplete.</p></div></div>');
        }
        const recommendations = [];
        if (current.outstanding > 0) recommendations.push("Follow up with " + (current.partialStudents + current.unpaidStudents) + " students about " + money(current.outstanding) + " in outstanding tuition.");
        if (budget > 0 && current.totalExpenses > budget) recommendations.push("Review discretionary spending and update the monthly budget if required.");
        if (current.profit < 0) recommendations.push("The school recorded a loss. Review income collection and operating expenses.");
        if (current.unlinkedTuition > 0) recommendations.push("Link tuition receipts to student records for accurate payment tracking.");
        if (!previous.income.length && !previous.expenses.length) recommendations.push("No transactions were recorded in the previous month, so comparison is unavailable.");
        if (!recommendations.length) recommendations.push("Collections are up to date and spending is within budget. Keep reviewing receipts as they are recorded.");
        const changeCard = function (title, value, prior, kind) {
          const change = percentChange(value, prior);
          const positive = kind === "expense" ? value <= prior : value >= prior;
          return '<article class="card comparison-tile"><span>' + title + '</span><strong>' + money(value) + '</strong><small class="' + (positive ? "comparison-good" : "comparison-bad") + '">' + change + ' vs ' + escapeHtml(previousLabel) + '</small></article>';
        };
        const categoryTable = function (title, currentGroups, previousGroups, expense) {
          const categories = Array.from(new Set(Object.keys(currentGroups).concat(Object.keys(previousGroups)))).sort();
          const rows = categories.length ? categories.map(function (category) {
            const value = currentGroups[category] || 0, prior = previousGroups[category] || 0;
            return "<tr><td>" + escapeHtml(category) + "</td><td>" + money(value) + "</td><td>" + money(prior) + '</td><td class="' + ((expense ? value <= prior : value >= prior) ? "comparison-good" : "comparison-bad") + '">' + percentChange(value, prior) + "</td></tr>";
          }).join("") : '<tr><td class="empty" colspan="4">No ' + title.toLowerCase() + " recorded.</td></tr>";
          return '<article class="card month-table-card"><div class="table-heading"><h2>' + title + '</h2><span class="nav-count">Current vs previous month</span></div><div class="table-wrap"><table><thead><tr><th>Category</th><th>' + escapeHtml(label) + '</th><th>' + escapeHtml(previousLabel) + '</th><th>Change</th></tr></thead><tbody>' + rows + "</tbody></table></div></article>";
        };
        const outstandingRows = current.studentTotals.filter(function (item) { return item.outstanding > 0; }).sort(function (a, b) { return b.outstanding - a.outstanding; }).slice(0, 12);
        const studentRows = outstandingRows.length ? outstandingRows.map(function (item) {
          return "<tr><td>" + escapeHtml(item.student.name) + "</td><td>" + escapeHtml(item.student.id) + "</td><td><span class=\"badge " + (item.status === "Partial" ? "badge-partial" : "badge-unpaid") + '">' + item.status + "</span></td><td>" + money(item.paid) + "</td><td class=\"amount\">" + money(item.outstanding) + '</td><td><button class="btn btn-sm" data-action="record-payment" data-student-id="' + escapeHtml(item.student.id) + '">Record payment</button></td></tr>';
        }).join("") : '<tr><td class="empty" colspan="6">No outstanding tuition for this month.</td></tr>';
        const transactions = current.income.map(function (item) { return Object.assign({ type: "Income" }, item); }).concat(current.expenses.map(function (item) { return Object.assign({ type: "Expense" }, item); })).sort(function (a, b) { return b.date.localeCompare(a.date); });
        const transactionRows = transactions.length ? transactions.slice(0, 12).map(function (item) {
          return "<tr><td>" + fmtDate(item.date) + "</td><td>" + escapeHtml(item.description) + '</td><td><span class="badge ' + (item.type === "Income" ? "badge-income" : "badge-expense") + '">' + item.type + "</span></td><td>" + escapeHtml(item.category) + '</td><td class="amount">' + (item.type === "Income" ? "+" : "−") + money(item.amount) + "</td></tr>";
        }).join("") : '<tr><td class="empty" colspan="5">No transactions recorded for this month.</td></tr>';
        const tuitionStatus = current.paidStudents + " paid · " + current.partialStudents + " partial · " + current.unpaidStudents + " unpaid";
        const noticeMarkup = notices.length ? notices.join("") : '<div class="month-alert alert-green"><span>✓</span><div><strong>No monthly alerts</strong><p>There are no outstanding fees or budget warnings for this month.</p></div></div>';
        const recommendationMarkup = recommendations.map(function (recommendation) { return "<li>" + escapeHtml(recommendation) + "</li>"; }).join("");
        return pageHeader("Monthly financial check", "Review tuition collection, income, expenses, and monthly results.", '<button class="btn" data-action="print-monthly">▤ &nbsp;Print / Save PDF</button><button class="btn btn-primary" data-action="export-monthly">↓ &nbsp;Export for Excel</button>') +
          '<div class="toolbar"><div class="report-filter"><label for="monthlyMonth" class="subtitle">Report month</label><input id="monthlyMonth" type="month" value="' + escapeHtml(selectedMonthlyMonth) + '"></div><button class="btn" data-action="record-payment">＋ &nbsp;Record tuition payment</button></div>' +
          '<section class="month-alerts">' + noticeMarkup + "</section>" +
          '<section class="monthly-stats"><article class="card stat-card"><div class="stat-label">Total students</div><div class="stat-value">' + current.totalStudents + '</div><div class="stat-foot">Enrolled students</div></article><article class="card stat-card"><div class="stat-label">Paid in full</div><div class="stat-value">' + current.paidStudents + '</div><div class="stat-foot">' + current.collectionRate.toFixed(1) + '% collection rate</div></article><article class="card stat-card"><div class="stat-label">Unpaid / partial</div><div class="stat-value">' + (current.unpaidStudents + current.partialStudents) + '</div><div class="stat-foot">' + current.unpaidStudents + ' unpaid · ' + current.partialStudents + ' partial</div></article><article class="card stat-card"><div class="stat-label">Total income</div><div class="stat-value">' + money(current.totalIncome) + '</div><div class="stat-foot">Tuition + other income</div></article><article class="card stat-card"><div class="stat-label">Total expenses</div><div class="stat-value">' + money(current.totalExpenses) + '</div><div class="stat-foot">Budget ' + money(budget) + '</div></article><article class="card stat-card"><div class="stat-label">Net ' + (current.profit >= 0 ? "profit" : "loss") + '</div><div class="stat-value">' + money(Math.abs(current.profit)) + '</div><div class="stat-foot">' + (current.profit >= 0 ? "Income exceeds expenses" : "Expenses exceed income") + '</div></article><article class="card stat-card"><div class="stat-label">Outstanding tuition</div><div class="stat-value">' + money(current.outstanding) + '</div><div class="stat-foot">Collected tuition ' + money(current.tuitionIncome) + '</div></article></section>' +
          '<section class="comparison-grid">' + changeCard("Income vs previous month", current.totalIncome, previous.totalIncome, "income") + changeCard("Expenses vs previous month", current.totalExpenses, previous.totalExpenses, "expense") + changeCard("Profit vs previous month", current.profit, previous.profit, "income") + '<article class="card comparison-tile"><span>Collection rate</span><strong>' + current.collectionRate.toFixed(1) + '%</strong><small class="' + (current.collectionRate >= previous.collectionRate ? "comparison-good" : "comparison-bad") + '">' + (current.collectionRate - previous.collectionRate >= 0 ? "+" : "") + (current.collectionRate - previous.collectionRate).toFixed(1) + ' points vs ' + escapeHtml(previousLabel) + '</small></article></section>' +
          '<section class="card chart-card monthly-chart-card"><div class="section-heading"><div><h2>Monthly results comparison</h2><p>' + escapeHtml(label) + ' compared with ' + escapeHtml(previousLabel) + '</p></div><div class="legend"><span><i class="dot" style="background:#4669e8"></i>' + escapeHtml(label) + '</span><span><i class="dot" style="background:#aebcf4"></i>' + escapeHtml(previousLabel) + '</span></div></div><div class="chart-wrap"><canvas id="monthlyChart" aria-label="Comparison of income expenses and profit for this and previous month"></canvas></div></section>' +
          '<section class="monthly-tables">' + categoryTable("Income checking", current.incomeCategories, previous.incomeCategories, false) + categoryTable("Expense checking", current.expenseCategories, previous.expenseCategories, true) + '</section>' +
          '<section class="card month-table-card"><div class="table-heading"><div><h2>Unpaid tuition follow-up</h2><span class="subtitle">' + escapeHtml(tuitionStatus) + '</span></div><span class="nav-count">' + (current.studentTotals.filter(function (item) { return item.outstanding > 0; }).length) + ' students</span></div><div class="table-wrap"><table><thead><tr><th>Student</th><th>ID</th><th>Status</th><th>Paid</th><th>Outstanding</th><th>Action</th></tr></thead><tbody>' + studentRows + '</tbody></table></div>' + (current.studentTotals.filter(function (item) { return item.outstanding > 0; }).length > 12 ? '<div class="table-foot">Showing 12 students with the largest balance. See all students in student management.</div>' : "") + "</section>" +
          '<section class="month-report-grid"><article class="card month-report-card"><div class="table-heading"><h2>Monthly report · ' + escapeHtml(label) + '</h2><span class="badge ' + (current.profit >= 0 ? "badge-paid" : "badge-unpaid") + '">' + (current.profit >= 0 ? "Profit" : "Loss") + '</span></div><div class="report-facts"><div><span>Total students</span><strong>' + current.totalStudents + '</strong></div><div><span>Tuition collected</span><strong>' + money(current.tuitionIncome) + '</strong></div><div><span>Outstanding tuition</span><strong>' + money(current.outstanding) + '</strong></div><div><span>Other income</span><strong>' + money(current.otherIncome) + '</strong></div><div><span>Total expenses</span><strong>' + money(current.totalExpenses) + '</strong></div><div><span>Net result</span><strong>' + money(current.profit) + '</strong></div><div><span>Previous month</span><strong>' + escapeHtml(previousLabel) + '</strong></div></div><h3>Recommendations &amp; warnings</h3><ul class="recommendations">' + recommendationMarkup + '</ul></article>' +
          '<article class="card month-table-card"><div class="table-heading"><h2>Monthly transactions</h2><span class="nav-count">' + transactions.length + ' records</span></div><div class="table-wrap"><table><thead><tr><th>Date</th><th>Description</th><th>Type</th><th>Category</th><th>Amount</th></tr></thead><tbody>' + transactionRows + '</tbody></table></div></article></section>';
      }
      function settingsPage() {
        return pageHeader("School settings", "Set the school name, currency, and default tuition fee.", "") +
          '<section class="card settings-panel"><h2>School profile</h2><p>These preferences are saved locally for this demo workspace.</p><form id="settingsForm"><div class="settings-grid"><div class="field"><label for="schoolName">School name</label><input class="form-control" id="schoolName" name="name" required value="' + escapeHtml(state.school.name) + '"></div><div class="field"><label for="schoolCurrency">Reporting currency</label><select class="form-control" id="schoolCurrency" name="currency"><option value="USD" ' + (state.school.currency === "USD" ? "selected" : "") + '>USD · US Dollar</option><option value="EUR" ' + (state.school.currency === "EUR" ? "selected" : "") + '>EUR · Euro</option><option value="GBP" ' + (state.school.currency === "GBP" ? "selected" : "") + '>GBP · Pound Sterling</option><option value="CAD" ' + (state.school.currency === "CAD" ? "selected" : "") + '>CAD · Canadian Dollar</option></select></div><div class="field"><label for="defaultTuition">Default monthly tuition</label><input class="form-control" id="defaultTuition" name="tuition" type="number" min="0" step="0.01" value="' + escapeHtml(state.school.tuition) + '"></div><div class="field"><label for="monthlyBudget">Monthly expense budget</label><input class="form-control" id="monthlyBudget" name="monthlyBudget" type="number" min="0" step="0.01" value="' + escapeHtml(state.school.monthlyBudget) + '"></div></div><div class="settings-actions"><button class="btn btn-primary" type="submit">Save settings</button></div></form><hr style="border:0;border-top:1px solid var(--line);margin:22px 0"><h2>Demo data</h2><p>Reset the sample records in this browser to their original state.</p><button class="btn" data-action="reset-demo">Reset sample data</button></section>';
      }
      function teacherForm(teacher) {
        const editing = Boolean(teacher);
        const value = teacher || { name: "", subject: teacherSubjects[0], email: "", phone: "" };
        const id = editing ? teacher.id : "TCH-" + String(Date.now()).slice(-6);
        openModal(editing ? "Edit teacher" : "Add teacher", '<input type="hidden" name="formType" value="teacher"><input type="hidden" name="id" value="' + escapeHtml(id) + '"><div class="modal-grid"><div class="field full"><label for="teacherName">Teacher name</label><input class="form-control" id="teacherName" name="name" required maxlength="80" value="' + escapeHtml(value.name) + '"></div><div class="field"><label for="teacherSubject">Subject</label><select class="form-control" id="teacherSubject" name="subject">' + teacherSubjects.map(function (subject) { return '<option ' + (value.subject === subject ? "selected" : "") + ">" + subject + "</option>"; }).join("") + '</select></div><div class="field"><label for="teacherPhone">Phone</label><input class="form-control" id="teacherPhone" name="phone" type="tel" maxlength="30" value="' + escapeHtml(value.phone) + '"></div><div class="field full"><label for="teacherEmail">Email</label><input class="form-control" id="teacherEmail" name="email" type="email" maxlength="120" value="' + escapeHtml(value.email) + '"></div></div><div class="modal-foot"><button class="btn" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">' + (editing ? "Save changes" : "Add teacher") + "</button></div>");
      }
      function render() {
        document.querySelectorAll(".nav-link").forEach(function (link) { link.classList.toggle("active", link.dataset.page === activePage); });
        document.getElementById("breadcrumb").textContent = pageNames[activePage];
        document.getElementById("studentNavCount").textContent = state.students.length;
        document.getElementById("teacherNavCount").textContent = state.teachers.length;
        if (activePage === "dashboard") content.innerHTML = dashboard();
        else if (activePage === "students") content.innerHTML = studentsPage();
        else if (activePage === "teachers") content.innerHTML = teachersPage();
        else if (activePage === "income") content.innerHTML = transactionPage("Income");
        else if (activePage === "expenses") content.innerHTML = transactionPage("Expense");
        else if (activePage === "monthly") content.innerHTML = monthlyCheckPage();
        else if (activePage === "reports") content.innerHTML = reportsPage();
        else content.innerHTML = settingsPage();
        if (activePage === "dashboard") drawCharts();
        if (activePage === "monthly") drawMonthlyComparison();
      }
      function chartContext(canvas) {
        const rect = canvas.getBoundingClientRect();
        const ratio = window.devicePixelRatio || 1;
        canvas.width = Math.max(1, Math.round(rect.width * ratio));
        canvas.height = Math.max(1, Math.round(rect.height * ratio));
        const ctx = canvas.getContext("2d");
        ctx.scale(ratio, ratio);
        return { ctx: ctx, width: rect.width, height: rect.height };
      }
      function drawCharts() {
        const trendCanvas = document.getElementById("trendChart");
        const expenseCanvas = document.getElementById("expenseChart");
        if (!trendCanvas || !expenseCanvas) return;
        const trend = chartContext(trendCanvas), ctx = trend.ctx, w = trend.width, h = trend.height;
        const labels = [];
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          labels.push({ month: d.getMonth(), year: d.getFullYear(), label: new Intl.DateTimeFormat(undefined, { month: "short" }).format(d) });
        }
        const incomeValues = labels.map(function (label) { return state.income.filter(function (item) { const d = new Date(item.date + "T12:00:00"); return d.getMonth() === label.month && d.getFullYear() === label.year; }).reduce(function (sum, item) { return sum + Number(item.amount); }, 0); });
        const expenseValues = labels.map(function (label) { return state.expenses.filter(function (item) { const d = new Date(item.date + "T12:00:00"); return d.getMonth() === label.month && d.getFullYear() === label.year; }).reduce(function (sum, item) { return sum + Number(item.amount); }, 0); });
        const max = Math.max(12000, ...incomeValues, ...expenseValues) * 1.12;
        const pad = { left: 43, right: 8, top: 14, bottom: 27 };
        const plotW = w - pad.left - pad.right, plotH = h - pad.top - pad.bottom;
        ctx.font = "10px system-ui"; ctx.textBaseline = "middle";
        for (let i = 0; i < 4; i++) {
          const y = pad.top + plotH * i / 3;
          ctx.strokeStyle = "#edf0f5"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
          ctx.fillStyle = "#9aa5b5"; ctx.textAlign = "right";
          ctx.fillText(max < 1000 ? "0" : "$" + Math.round((max * (3 - i) / 3) / 1000) + "k", pad.left - 8, y);
        }
        const drawLine = function (values, color) {
          ctx.beginPath();
          values.forEach(function (value, i) {
            const x = pad.left + plotW * (i / (values.length - 1));
            const y = pad.top + plotH * (1 - value / max);
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          });
          ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke();
          values.forEach(function (value, i) {
            const x = pad.left + plotW * (i / (values.length - 1));
            const y = pad.top + plotH * (1 - value / max);
            ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
          });
        };
        drawLine(incomeValues, "#4669e8"); drawLine(expenseValues, "#79cbb0");
        labels.forEach(function (label, i) { const x = pad.left + plotW * i / (labels.length - 1); ctx.fillStyle = "#9aa5b5"; ctx.textAlign = "center"; ctx.fillText(label.label, x, h - 10); });
        const donut = chartContext(expenseCanvas), dctx = donut.ctx, dw = donut.width, dh = donut.height;
        const categories = state.expenses.filter(function (item) { return inPeriod(item.date, document.getElementById("dashboardPeriod").value); }).reduce(function (out, item) { out[item.category] = (out[item.category] || 0) + Number(item.amount); return out; }, {});
        const values = Object.keys(categories).map(function (key) { return categories[key]; });
        const total = values.reduce(function (sum, value) { return sum + value; }, 0);
        const colors = ["#4669e8", "#24a77a", "#e7a83e", "#8d70df", "#e17783"];
        const radius = Math.min(dw, dh) * .35, cx = dw / 2, cy = dh / 2, line = Math.min(dw, dh) * .12;
        dctx.lineWidth = line; dctx.lineCap = "butt";
        if (!total) { dctx.beginPath(); dctx.arc(cx, cy, radius, 0, Math.PI * 2); dctx.strokeStyle = "#edf0f5"; dctx.stroke(); return; }
        let start = -Math.PI / 2;
        values.forEach(function (value, i) { const end = start + Math.PI * 2 * value / total; dctx.beginPath(); dctx.arc(cx, cy, radius, start, end); dctx.strokeStyle = colors[i % colors.length]; dctx.stroke(); start = end; });
      }
      function drawMonthlyComparison() {
        const canvas = document.getElementById("monthlyChart");
        if (!canvas) return;
        const current = monthlyData(selectedMonthlyMonth);
        const previous = monthlyData(shiftMonth(selectedMonthlyMonth, -1));
        const chart = chartContext(canvas);
        const ctx = chart.ctx, width = chart.width, height = chart.height;
        const groups = [
          { label: "Income", current: current.totalIncome, previous: previous.totalIncome },
          { label: "Expenses", current: current.totalExpenses, previous: previous.totalExpenses },
          { label: "Net profit", current: current.profit, previous: previous.profit }
        ];
        const values = groups.reduce(function (all, group) { all.push(group.current, group.previous); return all; }, [0]);
        const max = Math.max(1000, ...values) * 1.12;
        const min = Math.min(0, ...values) * 1.12;
        const range = max - min || 1;
        const padding = { left: 48, right: 12, top: 16, bottom: 30 };
        const plotWidth = width - padding.left - padding.right;
        const plotHeight = height - padding.top - padding.bottom;
        const zeroY = padding.top + max / range * plotHeight;
        ctx.font = "10px system-ui";
        ctx.textBaseline = "middle";
        for (let i = 0; i <= 3; i++) {
          const value = max - range * i / 3;
          const y = padding.top + plotHeight * i / 3;
          ctx.beginPath(); ctx.moveTo(padding.left, y); ctx.lineTo(width - padding.right, y);
          ctx.strokeStyle = value === 0 ? "#cbd3e0" : "#edf0f5"; ctx.lineWidth = value === 0 ? 1.4 : 1; ctx.stroke();
          ctx.fillStyle = "#9aa5b5"; ctx.textAlign = "right";
          ctx.fillText((value < 0 ? "-$" : "$") + Math.round(Math.abs(value) / 1000) + "k", padding.left - 8, y);
        }
        const groupWidth = plotWidth / groups.length;
        const barWidth = Math.min(38, groupWidth * .25);
        groups.forEach(function (group, index) {
          const center = padding.left + groupWidth * (index + .5);
          [[group.previous, "#aebcf4", center - barWidth - 3], [group.current, "#4669e8", center + 3]].forEach(function (bar) {
            const barHeight = Math.abs(bar[0]) / range * plotHeight;
            const y = bar[0] >= 0 ? zeroY - barHeight : zeroY;
            ctx.fillStyle = bar[1];
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(bar[2], y, barWidth, Math.max(1, barHeight), 4);
            else ctx.rect(bar[2], y, barWidth, Math.max(1, barHeight));
            ctx.fill();
          });
          ctx.fillStyle = "#7e8ba0"; ctx.textAlign = "center";
          ctx.fillText(group.label, center, height - 11);
        });
      }
      function switchPage(page) {
        if (!pageNames[page]) return;
        activePage = page;
        studentPage = 1;
        render();
        document.getElementById("sidebar").classList.remove("open");
        document.getElementById("mobileShade").classList.remove("open");
      }
      function openModal(title, html) {
        document.getElementById("modalTitle").textContent = title;
        document.getElementById("recordForm").innerHTML = html;
        document.getElementById("modalBackdrop").classList.add("open");
        const first = document.querySelector("#recordForm input, #recordForm select");
        if (first) first.focus();
      }
      function closeModal() { document.getElementById("modalBackdrop").classList.remove("open"); }
      function studentForm(student) {
        const editing = Boolean(student);
        const value = student || { name: "", grade: classes[0], guardian: "", phone: "", tuition: state.school.tuition };
        const id = editing ? student.id : "STU-" + String(Date.now()).slice(-6);
        const status = editing ? studentStatus(student) : "Unpaid";
        const badgeClass = status === "Paid" ? "badge-paid" : status === "Partial" ? "badge-partial" : "badge-unpaid";
        openModal(editing ? "Edit student" : "Add student", '<input type="hidden" name="id" value="' + escapeHtml(id) + '"><input type="hidden" name="formType" value="student"><div class="modal-grid"><div class="field full"><label for="studentName">Student name</label><input class="form-control" id="studentName" name="name" required maxlength="80" value="' + escapeHtml(value.name) + '"></div><div class="field"><label for="studentGrade">Class / grade</label><select class="form-control" id="studentGrade" name="grade">' + classes.map(function (grade) { return '<option ' + (value.grade === grade ? "selected" : "") + ">" + grade + "</option>"; }).join("") + '</select></div><div class="field"><label for="studentFee">Monthly tuition</label><input class="form-control" id="studentFee" name="tuition" type="number" min="0" step="0.01" required value="' + escapeHtml(value.tuition) + '"></div><div class="field"><label for="studentGuardian">Parent / guardian</label><input class="form-control" id="studentGuardian" name="guardian" maxlength="80" value="' + escapeHtml(value.guardian) + '"></div><div class="field"><label for="studentPhone">Guardian phone</label><input class="form-control" id="studentPhone" name="phone" type="tel" maxlength="30" value="' + escapeHtml(value.phone) + '"></div><div class="field full"><label>Current month payment status</label><div class="status-readout"><span class="badge ' + badgeClass + '">' + status + '</span><span class="field-help">Status is calculated from recorded tuition payments.</span></div></div></div><div class="modal-foot"><button class="btn" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">' + (editing ? "Save changes" : "Add student") + "</button></div>");
      }
      function transactionForm(type) {
        const isIncome = type === "income";
        const categories = isIncome ? ["Tuition", "Registration", "Examination", "Other"] : ["Salaries", "Utilities", "Internet", "Supplies", "Equipment", "Maintenance", "Operations", "Other"];
        const studentsOptions = state.students.slice(0, 200).map(function (student) { return '<option value="' + escapeHtml(student.id) + '">' + escapeHtml(student.name + " · " + student.id) + "</option>"; }).join("");
        openModal("Add " + (isIncome ? "income" : "expense"), '<input type="hidden" name="formType" value="transaction"><input type="hidden" name="type" value="' + (isIncome ? "income" : "expense") + '"><div class="modal-grid"><div class="field"><label for="txDate">Date</label><input class="form-control" id="txDate" name="date" type="date" required value="' + dateString(now) + '"></div><div class="field"><label for="txAmount">Amount (' + escapeHtml(state.school.currency) + ')</label><input class="form-control" id="txAmount" name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00"></div><div class="field full"><label for="txDescription">Description</label><input class="form-control" id="txDescription" name="description" maxlength="120" required placeholder="' + (isIncome ? "e.g. Monthly tuition fee" : "e.g. Classroom supplies") + '"></div><div class="field"><label for="txCategory">Category</label><select class="form-control" id="txCategory" name="category">' + categories.map(function (category) { return "<option>" + category + "</option>"; }).join("") + '</select></div><div class="field"><label for="txMethod">Payment method</label><select class="form-control" id="txMethod" name="method"><option>Bank transfer</option><option>Cash</option><option>Card</option><option>Mobile payment</option><option>Cheque</option></select></div>' + (isIncome ? '<div class="field full"><label for="txStudent">Student (optional)</label><select class="form-control" id="txStudent" name="student"><option value="">Not linked to a student</option>' + studentsOptions + "</select></div>" : "") + '</div><div class="modal-foot"><button class="btn" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Save ' + (isIncome ? "income" : "expense") + "</button></div>");
      }
      function paymentForm(monthKey, selectedStudentId) {
        const month = monthKey || currentMonthKey;
        const data = monthlyData(month);
        const selected = data.studentTotals.find(function (item) { return item.student.id === selectedStudentId; }) ||
          data.studentTotals.find(function (item) { return item.outstanding > 0; }) || data.studentTotals[0];
        const studentOptions = data.studentTotals.map(function (item) {
          return '<option value="' + escapeHtml(item.student.id) + '" ' + (selected && item.student.id === selected.student.id ? "selected" : "") + '>' + escapeHtml(item.student.name + " · " + item.student.id) + " · Due " + escapeHtml(money(item.outstanding)) + "</option>";
        }).join("");
        const defaultAmount = selected ? selected.outstanding : 0;
        const paymentDate = month === currentMonthKey ? dateString(now) : month + "-01";
        openModal("Record tuition payment", '<input type="hidden" name="formType" value="tuition-payment"><div class="modal-grid"><div class="field"><label for="paymentMonth">Payment month</label><input class="form-control" id="paymentMonth" name="month" type="month" required value="' + escapeHtml(month) + '"></div><div class="field"><label for="paymentDate">Payment date</label><input class="form-control" id="paymentDate" name="date" type="date" required value="' + paymentDate + '"></div><div class="field full"><label for="paymentStudent">Student</label><select class="form-control" id="paymentStudent" name="studentId" required>' + studentOptions + '</select></div><div class="field"><label for="paymentAmount">Amount received (' + escapeHtml(state.school.currency) + ')</label><input class="form-control" id="paymentAmount" name="amount" type="number" min="0.01" step="0.01" max="' + defaultAmount + '" required value="' + defaultAmount + '"></div><div class="field"><label for="paymentMethod">Payment method</label><select class="form-control" id="paymentMethod" name="method"><option>Cash</option><option>Bank transfer</option><option>Card</option><option>Mobile payment</option><option>Cheque</option></select></div><div class="field full"><span class="field-help">Enter the actual amount received. The outstanding balance and payment status are calculated from recorded tuition receipts.</span></div></div><div class="modal-foot"><button class="btn" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Save payment</button></div>');
      }
      function csvCell(value) { return '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"'; }
      function downloadCsv(filename, rows) {
        const csv = rows.map(function (row) { return row.map(csvCell).join(","); }).join("\r\n");
        const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
      }
      function exportTransactions(data, label) {
        downloadCsv("northstar-" + label + "-" + dateString(now) + ".csv", [["Date", "Description", "Type", "Category", "Payment method", "Student", "Amount"]].concat(data.map(function (item) { return [item.date, item.description, item.type || label, item.category, item.method, item.student || "", item.amount]; })));
        showToast(label + " CSV downloaded.");
      }
      function handleAction(button) {
        const action = button.dataset.action;
        if (action === "add-student") studentForm(null);
        else if (action === "add-teacher") teacherForm(null);
        else if (action === "edit-teacher") {
          const teacher = state.teachers.find(function (item) { return item.id === button.dataset.id; });
          if (teacher) teacherForm(teacher);
        } else if (action === "delete-teacher") {
          if (confirm("Delete this teacher record? This cannot be undone.")) {
            state.teachers = state.teachers.filter(function (item) { return item.id !== button.dataset.id; });
            saveState(); render(); showToast("Teacher record deleted.");
          }
        }
        else if (action === "edit-student") {
          const student = state.students.find(function (item) { return item.id === button.dataset.id; });
          if (student) studentForm(student);
        } else if (action === "delete-student") {
          if (confirm("Delete this student record? This cannot be undone.")) {
            state.students = state.students.filter(function (item) { return item.id !== button.dataset.id; });
            saveState(); render(); showToast("Student record deleted.");
          }
        } else if (action === "student-page") { studentPage = Number(button.dataset.page); render(); }
        else if (action === "add-transaction") transactionForm(button.dataset.type || "income");
        else if (action === "record-payment") paymentForm(selectedMonthlyMonth, button.dataset.studentId);
        else if (action === "ack-month-start") {
          state.school.lastMonthReminder = button.dataset.month;
          saveState(); render(); showToast("Monthly check reminder marked as reviewed.");
        } else if (action === "confirm-month-report") {
          if (state.school.confirmedMonths.indexOf(button.dataset.month) === -1) state.school.confirmedMonths.push(button.dataset.month);
          saveState(); render(); showToast("Monthly report confirmed.");
        } else if (action === "print-monthly") window.print();
        else if (action === "export-monthly") {
          const current = monthlyData(selectedMonthlyMonth);
          const previous = monthlyData(shiftMonth(selectedMonthlyMonth, -1));
          const rows = [
            ["Monthly financial report", selectedMonthlyMonth],
            ["Total students", current.totalStudents],
            ["Paid in full", current.paidStudents],
            ["Partial payments", current.partialStudents],
            ["Unpaid", current.unpaidStudents],
            ["Collection rate", current.collectionRate.toFixed(1) + "%"],
            ["Tuition collected", current.tuitionIncome],
            ["Outstanding tuition", current.outstanding],
            ["Other income", current.otherIncome],
            ["Total income", current.totalIncome],
            ["Total expenses", current.totalExpenses],
            ["Net profit / loss", current.profit],
            ["Previous month", previous.month],
            ["Previous month income", previous.totalIncome],
            ["Previous month expenses", previous.totalExpenses],
            ["Previous month profit / loss", previous.profit],
            [],
            ["Student", "Student ID", "Status", "Tuition paid", "Outstanding"]
          ];
          current.studentTotals.forEach(function (item) { rows.push([item.student.name, item.student.id, item.status, item.paid, item.outstanding]); });
          rows.push([], ["Transactions"], ["Date", "Description", "Type", "Category", "Method", "Student", "Amount"]);
          current.income.forEach(function (item) { rows.push([item.date, item.description, "Income", item.category, item.method, item.student || "", item.amount]); });
          current.expenses.forEach(function (item) { rows.push([item.date, item.description, "Expense", item.category, item.method, "", item.amount]); });
          downloadCsv("monthly-school-report-" + selectedMonthlyMonth + ".csv", rows);
          showToast("Monthly report downloaded as an Excel-compatible CSV.");
        }
        else if (action === "delete-transaction") {
          if (confirm("Delete this transaction? This cannot be undone.")) {
            const list = button.dataset.type;
            state[list] = state[list].filter(function (item) { return item.id !== button.dataset.id; });
            saveState(); render(); showToast("Transaction deleted.");
          }
        } else if (action === "export-students") {
          downloadCsv("northstar-students-" + dateString(now) + ".csv", [["Student ID", "Name", "Class", "Guardian", "Phone", "Monthly tuition", "Payment status"]].concat(state.students.map(function (student) { return [student.id, student.name, student.grade, student.guardian, student.phone, student.tuition, studentStatus(student)]; })));
          showToast("Student list downloaded.");
        } else if (action === "export-income") exportTransactions(state.income.map(function (item) { return Object.assign({ type: "Income" }, item); }), "income");
        else if (action === "export-expenses") exportTransactions(state.expenses.map(function (item) { return Object.assign({ type: "Expense" }, item); }), "expenses");
        else if (action === "export-report") {
        let items = state.income.map(function (item) { return Object.assign({ type: "Income" }, item); }).concat(state.expenses.map(function (item) { return Object.assign({ type: "Expense" }, item); }));
        if (activePage === "reports") {
          const period = document.getElementById("reportPeriod").value;
          const selected = document.getElementById("reportDate").value;
          items = items.filter(function (item) {
            const date = new Date(item.date + "T12:00:00");
            if (period === "day") return item.date === selected;
            if (period === "month") return item.date.slice(0, 7) === selected;
            return date.getFullYear() === Number(selected);
          });
        }
        exportTransactions(items, "financial-report");
        }
        else if (action === "print-report") window.print();
        else if (action === "reset-demo") {
          if (confirm("Reset all browser-saved records to the original sample data?")) {
            state = createSeed(); saveState(); render(); showToast("Sample data restored.");
          }
        } else if (action === "close-modal") closeModal();
      }
      document.addEventListener("click", function (event) {
        const nav = event.target.closest("[data-page]");
        if (nav && nav.classList.contains("nav-link")) { switchPage(nav.dataset.page); return; }
        const pageLink = event.target.closest("[data-page-link]");
        if (pageLink) { switchPage(pageLink.dataset.pageLink); return; }
        const action = event.target.closest("[data-action]");
        if (action) handleAction(action);
      });
      document.getElementById("content").addEventListener("input", function (event) {
        if (event.target.id === "teacherSearch") {
          teacherQuery = event.target.value;
          const start = event.target.selectionStart, end = event.target.selectionEnd;
          render();
          const newInput = document.getElementById("teacherSearch");
          if (newInput) { newInput.focus(); newInput.setSelectionRange(start, end); }
        } else if (event.target.id === "studentSearch" || event.target.id === "incomeSearch" || event.target.id === "expenseSearch") {
          if (event.target.id === "studentSearch") studentPage = 1;
          const start = event.target.selectionStart, end = event.target.selectionEnd;
          render();
          const newInput = document.getElementById(event.target.id);
          if (newInput) { newInput.focus(); newInput.setSelectionRange(start, end); }
        }
      });
      document.getElementById("content").addEventListener("change", function (event) {
        if (event.target.id === "studentStatusFilter") { studentPage = 1; render(); }
        if (event.target.id === "reportPeriod") render();
        if (event.target.id === "reportDate") render();
        if (event.target.id === "monthlyMonth") { selectedMonthlyMonth = event.target.value || currentMonthKey; render(); }
      });
      document.getElementById("recordForm").addEventListener("change", function (event) {
        if (event.target.id !== "paymentMonth" && event.target.id !== "paymentStudent") return;
        const monthField = document.getElementById("paymentMonth");
        const studentField = document.getElementById("paymentStudent");
        const amountField = document.getElementById("paymentAmount");
        if (!monthField || !studentField || !amountField) return;
        const month = monthField.value || currentMonthKey;
        if (event.target.id === "paymentMonth") document.getElementById("paymentDate").value = month === currentMonthKey ? dateString(now) : month + "-01";
        const selected = monthlyData(month).studentTotals.find(function (item) { return item.student.id === studentField.value; });
        const outstanding = selected ? selected.outstanding : 0;
        amountField.max = outstanding.toFixed(2);
        amountField.value = outstanding > 0 ? outstanding.toFixed(2) : "";
      });
      document.getElementById("dashboardPeriod").addEventListener("change", render);
      document.getElementById("recordForm").addEventListener("submit", function (event) {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        if (formData.get("formType") === "student") {
          const id = String(formData.get("id"));
          const existingIndex = state.students.findIndex(function (student) { return student.id === id; });
          const record = {
            id: id,
            name: String(formData.get("name")).trim(),
            grade: String(formData.get("grade")),
            guardian: String(formData.get("guardian")).trim(),
            phone: String(formData.get("phone")).trim(),
            tuition: Number(formData.get("tuition")),
            status: "Unpaid",
            joined: existingIndex >= 0 ? state.students[existingIndex].joined : dateString(now)
          };
          if (!record.name || !Number.isFinite(record.tuition) || record.tuition < 0) { showToast("Enter a valid student name and tuition amount."); return; }
          if (existingIndex >= 0) state.students[existingIndex] = record; else state.students.unshift(record);
          record.status = studentStatus(record);
          saveState(); closeModal(); render(); showToast(existingIndex >= 0 ? "Student details updated." : "Student added.");
        } else if (formData.get("formType") === "teacher") {
          const id = String(formData.get("id"));
          const existingIndex = state.teachers.findIndex(function (teacher) { return teacher.id === id; });
          const record = {
            id: id,
            name: String(formData.get("name")).trim(),
            subject: String(formData.get("subject")),
            email: String(formData.get("email")).trim(),
            phone: String(formData.get("phone")).trim(),
            joined: existingIndex >= 0 ? state.teachers[existingIndex].joined : dateString(now)
          };
          if (!record.name || (record.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email))) { showToast("Enter a valid teacher name and email address."); return; }
          if (existingIndex >= 0) state.teachers[existingIndex] = record; else state.teachers.unshift(record);
          saveState(); closeModal(); render(); showToast(existingIndex >= 0 ? "Teacher details updated." : "Teacher added.");
        } else if (formData.get("formType") === "tuition-payment") {
          const month = String(formData.get("month"));
          const date = String(formData.get("date"));
          const studentId = String(formData.get("studentId"));
          const amount = Number(formData.get("amount"));
          const student = state.students.find(function (item) { return item.id === studentId; });
          const balance = monthlyData(month).studentTotals.find(function (item) { return item.student.id === studentId; });
          if (!student || !balance || !date || date.slice(0, 7) !== month || !Number.isFinite(amount) || amount <= 0) { showToast("Enter a valid payment date, student, and amount."); return; }
          if (amount > balance.outstanding) { showToast("Payment exceeds the student's outstanding balance of " + money(balance.outstanding) + "."); return; }
          state.income.unshift({
            id: "INC-TUITION-" + String(Date.now()),
            date: date,
            description: "Tuition fee · " + student.name,
            category: "Tuition",
            amount: amount,
            method: String(formData.get("method")),
            student: student.name + " (" + student.id + ")",
            studentId: student.id
          });
          student.status = studentStatus(student, month);
          saveState(); closeModal(); render(); showToast("Tuition payment recorded.");
        } else if (formData.get("formType") === "transaction") {
          const type = String(formData.get("type"));
          const amount = Number(formData.get("amount"));
          const studentId = String(formData.get("student") || "");
          const student = state.students.find(function (item) { return item.id === studentId; });
          const record = {
            id: (type === "income" ? "INC-" : "EXP-") + String(Date.now()),
            date: String(formData.get("date")),
            description: String(formData.get("description")).trim(),
            category: String(formData.get("category")),
            amount: amount,
            method: String(formData.get("method")),
            student: student ? student.name + " (" + student.id + ")" : "",
            studentId: student ? student.id : ""
          };
          if (!record.date || !record.description || !Number.isFinite(amount) || amount <= 0) { showToast("Enter a date, description, and amount above zero."); return; }
          if (type === "income" && record.category === "Tuition" && student) {
            const studentMonth = monthlyData(record.date.slice(0, 7)).studentTotals.find(function (item) { return item.student.id === student.id; });
            if (!studentMonth || amount > studentMonth.outstanding) { showToast("Tuition payment exceeds the student's outstanding balance."); return; }
          }
          (type === "income" ? state.income : state.expenses).unshift(record);
          if (type === "income" && record.category === "Tuition" && student && record.date.slice(0, 7) === currentMonthKey) student.status = studentStatus(student, currentMonthKey);
          saveState(); closeModal(); render(); showToast((type === "income" ? "Income" : "Expense") + " recorded.");
        }
      });
      document.getElementById("content").addEventListener("submit", function (event) {
        if (event.target.id !== "settingsForm") return;
        event.preventDefault();
        const formData = new FormData(event.target);
        const tuition = Number(formData.get("tuition"));
        const monthlyBudget = Number(formData.get("monthlyBudget"));
        if (!Number.isFinite(tuition) || tuition < 0 || !Number.isFinite(monthlyBudget) || monthlyBudget < 0) { showToast("Enter valid tuition and monthly budget amounts."); return; }
        state.school = Object.assign({}, state.school, { name: String(formData.get("name")).trim(), currency: String(formData.get("currency")), tuition: tuition, monthlyBudget: monthlyBudget });
        document.querySelector(".brand-name").textContent = state.school.name || "School";
        saveState(); render(); showToast("School settings saved.");
      });
      document.getElementById("modalClose").addEventListener("click", closeModal);
      document.getElementById("modalBackdrop").addEventListener("click", function (event) { if (event.target === event.currentTarget) closeModal(); });
      document.addEventListener("keydown", function (event) { if (event.key === "Escape") closeModal(); });
      document.getElementById("menuToggle").addEventListener("click", function () {
        document.getElementById("sidebar").classList.toggle("open");
        document.getElementById("mobileShade").classList.toggle("open");
      });
      document.getElementById("mobileShade").addEventListener("click", function () {
        document.getElementById("sidebar").classList.remove("open");
        document.getElementById("mobileShade").classList.remove("open");
      });
      window.addEventListener("resize", function () {
        if (activePage === "dashboard") drawCharts();
        if (activePage === "monthly") drawMonthlyComparison();
      });
      document.querySelector(".brand-name").textContent = state.school.name || "School";
      render();
      loadServerState();
    }());
