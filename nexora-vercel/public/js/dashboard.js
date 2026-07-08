// public/js/dashboard.js

let currentProjects = [];
let activeUploadProjectId = null;

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2800);
}

async function loadUser() {
  const res = await fetch("/api/me");
  const data = await res.json();
  if (!data.ok) {
    window.location.href = "/login.html";
    return;
  }
  const { name, email } = data.user;
  document.getElementById("userName").textContent = name;
  document.getElementById("userEmail").textContent = email;
  document.getElementById("userAvatar").textContent = name.charAt(0).toUpperCase();
}

function renderStats(projects) {
  const total = projects.length;
  const completed = projects.filter((p) => p.status === "Completed").length;
  const inProgress = total - completed;

  const statsGrid = document.getElementById("statsGrid");
  statsGrid.innerHTML = `
    <div class="stat-card">
      <div class="stat-value">${total}</div>
      <div class="stat-label">Total Proyek</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${inProgress}</div>
      <div class="stat-label">Sedang Berjalan</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${completed}</div>
      <div class="stat-label">Selesai / Sudah Digabung</div>
    </div>
  `;
}

function renderProjects(projects) {
  const list = document.getElementById("projectsList");
  list.innerHTML = projects
    .map((p) => {
      const badgeClass = p.status === "Completed" ? "badge-completed" : "badge-progress";
      return `
      <div class="project-card" data-id="${p.id}">
        <span class="badge ${badgeClass}">${p.status}</span>
        <h3>${p.name}</h3>
        <p class="desc">${p.description}</p>
        <div class="progress-track">
          <div class="progress-fill" style="width:${p.progress}%"></div>
        </div>
        <div class="card-actions">
          <button class="btn-ghost" onclick="openUploadModal('${p.id}', '${p.name.replace(/'/g, "\\'")}')">Upload File</button>
          <button class="btn-secondary" onclick="mergeProject('${p.id}')">Merge</button>
          <button class="btn-primary" onclick="downloadProject('${p.id}')">Download ZIP</button>
          <button class="btn-ghost" onclick="downloadReport('${p.id}')">Report PDF</button>
        </div>
      </div>`;
    })
    .join("");
}

function renderActivities(activities) {
  const list = document.getElementById("activityList");
  list.innerHTML = activities
    .map(
      (a) => `
      <li>
        <span class="activity-time">${a.time}</span>
        <b>${a.user}</b> ${a.action} <b>${a.target}</b>
      </li>`
    )
    .join("");
}

async function loadDashboardData() {
  const [projectsRes, activitiesRes] = await Promise.all([
    fetch("/api/projects"),
    fetch("/api/activities"),
  ]);
  const projectsData = await projectsRes.json();
  const activitiesData = await activitiesRes.json();

  currentProjects = projectsData.projects || [];
  renderStats(currentProjects);
  renderProjects(currentProjects);
  renderActivities(activitiesData.activities || []);
}

// ---------- Actions ----------
window.openUploadModal = function (projectId, projectName) {
  activeUploadProjectId = projectId;
  document.getElementById("uploadModalProjectName").textContent = projectName;
  document.getElementById("uploadModal").classList.add("open");
};

document.getElementById("cancelUploadBtn").addEventListener("click", () => {
  document.getElementById("uploadModal").classList.remove("open");
  document.getElementById("fileInput").value = "";
});

document.getElementById("confirmUploadBtn").addEventListener("click", async () => {
  const fileInput = document.getElementById("fileInput");
  if (!fileInput.files.length) {
    showToast("Pilih minimal satu file.");
    return;
  }

  const formData = new FormData();
  for (const file of fileInput.files) formData.append("files", file);

  const res = await fetch(`/api/projects/${activeUploadProjectId}/upload`, {
    method: "POST",
    body: formData,
  });
  const data = await res.json();

  if (data.ok) {
    showToast(`Berhasil upload ${data.uploaded.length} file.`);
    document.getElementById("uploadModal").classList.remove("open");
    fileInput.value = "";
    loadDashboardData();
  } else {
    showToast(data.message || "Upload gagal.");
  }
});

window.mergeProject = async function (id) {
  showToast("Menggabungkan file project...");
  const res = await fetch(`/api/projects/${id}/merge`, { method: "POST" });
  const data = await res.json();
  showToast(data.message || (data.ok ? "Berhasil digabungkan." : "Gagal menggabungkan."));
  loadDashboardData();
};

window.downloadProject = function (id) {
  window.location.href = `/api/projects/${id}/download`;
};

window.downloadReport = function (id) {
  window.location.href = `/api/projects/${id}/report`;
};

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await fetch("/api/logout", { method: "POST" });
  window.location.href = "/login.html";
});

// ---------- Init ----------
loadUser();
loadDashboardData();
