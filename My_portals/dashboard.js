// ==============================================
// GIETECH KANO ENGINEERING ACADEMY
// STUDENT DASHBOARD
// ==============================================

import { auth, db } from "./firebase.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
  ref,
  onValue,
  update
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-database.js";

// ==============================================
// GLOBAL VARIABLES
// ==============================================

const $ = id => document.getElementById(id);

let activeUser = null;
let currentApplication = null;
let currentProfile = null;

let allStudyMaterials = [];
let allAnnouncements = [];

const DEFAULT_PHOTO =
  "https://placehold.co/100x100?text=Student";

// ==============================================
// HELPER FUNCTIONS
// ==============================================

function setText(id, value) {
  const element = $(id);
  if (element) element.textContent = value;
}

function esc(value = "") {
  return String(value).replace(/[&<>"']/g, char => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return entities[char];
  });
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function safeResourceUrl(value) {
  try {
    const url = new URL(value);

    if (url.protocol === "https:") {
      return url.href;
    }
  } catch (error) {
    return "";
  }

  return "";
}

function showMessage(elementId, message, success = true) {
  const element = $(elementId);

  if (!element) return;

  element.textContent = message;
  element.style.color = success ? "#15803d" : "#dc2626";
}

function getDateValue(value) {
  if (!value) return 0;

  const date = new Date(value).getTime();

  return isNaN(date) ? 0 : date;
}

// ==============================================
// AUTHENTICATION
// ==============================================

onAuthStateChanged(
  auth,

  user => {
    if (!user) {
      window.location.replace("login.html");
      return;
    }

    activeUser = user;

    setText("studentEmail", user.email || "");
    setText("sideStudentEmail", user.email || "");

    if ($("profileEmail")) {
      $("profileEmail").value = user.email || "";
    }

    setText(
      "todayDate",
      new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
      })
    );

    // Load student information independently.
    loadStudentProfile(user.uid);
    loadApplicationRecords(user.uid);

    // Load general academy information.
    loadStudyMaterials();
    loadAnnouncements();
  },

  error => {
    console.error("Authentication error:", error);

    alert("Authentication error: " + error.message);
  }
);

// ==============================================
// APPLICATION RECORDS
// ==============================================

function loadApplicationRecords(uid) {
  const applicationRef = ref(db, `applications/${uid}`);

  setText("status", "Loading...");
  setText("statusText", "Loading application information...");
  setText("details", "Retrieving application details...");

  onValue(
    applicationRef,

    snapshot => {
      if (!snapshot.exists()) {
        currentApplication = null;

        setText("status", "Not Submitted");
        setText(
          "statusText",
          "You have not submitted your application yet."
        );

        setText("programme", "Not selected");
        setText("submitted", "Not available");
        setText("accountState", "Active");

        setText(
          "details",
          "No application information is available."
        );

        if ($("editApplication")) {
          $("editApplication").disabled = false;
        }

        if ($("downloadAdmission")) {
          $("downloadAdmission").disabled = true;
        }

        setText(
          "admissionMessage",
          "Submit your application to begin the admission process."
        );

        renderStudyMaterials();

        return;
      }

      currentApplication = snapshot.val();

      renderApplication(currentApplication);
    },

    error => {
      console.error("Application loading error:", error);

      setText("status", "Loading failed");

      setText(
        "statusText",
        "Unable to load application: " + error.message
      );

      setText(
        "details",
        "Please check Firebase database permissions and your internet connection."
      );
    }
  );
}

// ==============================================
// RENDER APPLICATION
// ==============================================

function renderApplication(app) {
  const status = app.status || "Pending";
  const normalizedStatus = status.toLowerCase();

  setText("status", status);

  if ($("status")) {
    $("status").className = "status-badge";
  }

  if (normalizedStatus === "accepted") {
    $("status")?.classList.add("status-accepted");

    setText(
      "statusText",
      "Congratulations! Your application has been accepted."
    );

  } else if (normalizedStatus === "rejected") {
    $("status")?.classList.add("status-rejected");

    setText(
      "statusText",
      "Your application was not successful."
    );

  } else if (
    normalizedStatus === "under review" ||
    normalizedStatus === "under_review"
  ) {
    $("status")?.classList.add("status-under-review");

    setText(
      "statusText",
      "Your application is currently under review."
    );

  } else {
    setText(
      "statusText",
      "Your application has been received and is awaiting review."
    );
  }

  const programme =
    app.programme ||
    app.selectedProgramme ||
    "Not selected";

  setText("programme", programme);

  if ($("resourceProgramme")) {
    $("resourceProgramme").textContent = programme;
  }

  setText(
    "submitted",
    formatDate(app.submittedAt || app.createdAt)
  );

  setText("accountState", app.accountState || "Active");

  const fields = [
    ["Full Name", app.fullName || app.name],
    ["Email", app.email],
    ["Phone Number", app.phone],
    ["Gender", app.gender],
    ["Institution", app.institution],
    ["Department", app.department],
    ["Level", app.level],
    ["State", app.state],
    ["Programme", programme]
  ];

  if ($("details")) {
    $("details").innerHTML = fields
      .filter(item => item[1])
      .map(item => `
        <p>
          <strong>${esc(item[0])}:</strong>
          ${esc(item[1])}
        </p>
      `)
      .join("");
  }

  const studentName =
    app.fullName ||
    app.name ||
    currentProfile?.fullName ||
    "Student";

  setText("welcome", `Welcome, ${studentName}`);

  if ($("editApplication")) {
    $("editApplication").disabled = false;
  }

  if (normalizedStatus === "accepted") {
    if ($("downloadAdmission")) {
      $("downloadAdmission").disabled = false;
    }

    setText(
      "admissionMessage",
      "Congratulations! Your admission letter is ready to print."
    );

  } else {
    if ($("downloadAdmission")) {
      $("downloadAdmission").disabled = true;
    }

    setText(
      "admissionMessage",
      "Your admission letter will become available after acceptance."
    );
  }

  renderStudyMaterials();
}

// ==============================================
// EDIT APPLICATION
// ==============================================

$("editApplication")?.addEventListener("click", () => {
  window.location.href = "application.html?edit=1";
});

// ==============================================
// STUDENT PROFILE
// ==============================================

function loadStudentProfile(uid) {
  const profileRef = ref(db, `users/${uid}`);

  setText("sideStudentName", "Loading...");

  onValue(
    profileRef,

    snapshot => {
      if (!snapshot.exists()) {
        currentProfile = null;

        setText("sideStudentName", "Student");

        if ($("studentPhoto")) {
          $("studentPhoto").src = DEFAULT_PHOTO;
        }

        if ($("topStudentPhoto")) {
          $("topStudentPhoto").src = DEFAULT_PHOTO;
        }

        return;
      }

      const profile = snapshot.val();

      currentProfile = profile;

      if ($("profileFullName")) {
        $("profileFullName").value = profile.fullName || "";
      }

      if ($("profilePhone")) {
        $("profilePhone").value = profile.phone || "";
      }

      if ($("profileInstitution")) {
        $("profileInstitution").value =
          profile.institution || "";
      }

      if ($("profileDepartment")) {
        $("profileDepartment").value =
          profile.department || "";
      }

      if ($("profileLevel")) {
        $("profileLevel").value = profile.level || "";
      }

      if ($("profileState")) {
        $("profileState").value = profile.state || "";
      }

      if ($("profileEmail")) {
        $("profileEmail").value =
          activeUser?.email || profile.email || "";
      }

      const studentName =
        profile.fullName ||
        profile.name ||
        "Student";

      setText("sideStudentName", studentName);

      // Update welcome message.
      if (!currentApplication) {
        setText("welcome", `Welcome, ${studentName}`);
      }

      if ($("photoURLInput")) {
        $("photoURLInput").value =
          profile.photoURL || "";
      }

      const photo =
        safeResourceUrl(profile.photoURL) ||
        DEFAULT_PHOTO;

      if ($("studentPhoto")) {
        $("studentPhoto").src = photo;
      }

      if ($("topStudentPhoto")) {
        $("topStudentPhoto").src = photo;
      }
    },

    error => {
      console.error("Student profile loading error:", error);

      setText("sideStudentName", "Profile unavailable");

      showMessage(
        "photoUploadMessage",
        "Unable to load student profile: " + error.message,
        false
      );
    }
  );
}

// ==============================================
// SAVE PROFILE PHOTO URL
// ==============================================

$("savePhotoURL")?.addEventListener(
  "click",
  async () => {
    if (!activeUser) return;

    const imageURL = $("photoURLInput")?.value.trim();

    if (!imageURL) {
      showMessage(
        "photoUploadMessage",
        "Please enter an image URL.",
        false
      );

      return;
    }

    const validURL = safeResourceUrl(imageURL);

    if (!validURL) {
      showMessage(
        "photoUploadMessage",
        "Please enter a valid HTTPS image URL.",
        false
      );

      return;
    }

    const button = $("savePhotoURL");

    button.disabled = true;
    button.textContent = "Saving...";

    try {
      await update(
        ref(db, `users/${activeUser.uid}`),
        {
          photoURL: validURL
        }
      );

      if ($("studentPhoto")) {
        $("studentPhoto").src = validURL;
      }

      if ($("topStudentPhoto")) {
        $("topStudentPhoto").src = validURL;
      }

      showMessage(
        "photoUploadMessage",
        "Profile photo updated successfully."
      );

    } catch (error) {
      console.error("Photo update error:", error);

      showMessage(
        "photoUploadMessage",
        error.message,
        false
      );

    } finally {
      button.disabled = false;
      button.textContent = "Save Photo";
    }
  }
);

// ==============================================
// UPDATE STUDENT PROFILE
// ==============================================

$("profileForm")?.addEventListener(
  "submit",
  async event => {
    event.preventDefault();

    if (!activeUser) return;

    const button = $("saveProfileButton");

    button.disabled = true;
    button.textContent = "Saving...";

    try {
      const profileData = {
        fullName: $("profileFullName").value.trim(),
        phone: $("profilePhone").value.trim(),
        institution: $("profileInstitution").value.trim(),
        department: $("profileDepartment").value.trim(),
        level: $("profileLevel").value.trim(),
        state: $("profileState").value.trim()
      };

      await update(
        ref(db, `users/${activeUser.uid}`),
        profileData
      );

      showMessage(
        "profileMessage",
        "Profile updated successfully."
      );

    } catch (error) {
      console.error("Profile update error:", error);

      showMessage(
        "profileMessage",
        error.message,
        false
      );

    } finally {
      button.disabled = false;
      button.textContent = "Save Profile";
    }
  }
);

// ==============================================
// LEARNING RESOURCES
// ==============================================

function loadStudyMaterials() {
  const materialsRef = ref(db, "studyMaterials");

  setText("studyMaterials", "Loading learning resources...");

  onValue(
    materialsRef,

    snapshot => {
      allStudyMaterials = [];

      if (snapshot.exists()) {
        snapshot.forEach(child => {
          allStudyMaterials.push({
            id: child.key,
            ...child.val()
          });
        });
      }

      renderStudyMaterials();
    },

    error => {
      console.error("Resource loading error:", error);

      if ($("studyMaterials")) {
        $("studyMaterials").innerHTML = `
          <div class="resource-empty">
            Unable to load learning resources:
            ${esc(error.message)}
          </div>
        `;
      }
    }
  );
}

// ==============================================
// RENDER LEARNING RESOURCES
// ==============================================

function renderStudyMaterials() {
  const container = $("studyMaterials");

  if (!container) return;

  if (!currentApplication || !currentApplication.programme) {
    setText(
      "resourceProgramme",
      "Submit your application to view programme resources."
    );

    container.innerHTML = `
      <div class="resource-empty">
        Your programme resources will appear here
        after your application is submitted.
      </div>
    `;

    return;
  }

  const programme = currentApplication.programme;

  setText("resourceProgramme", programme);

  const search =
    $("resourceSearch")?.value.trim().toLowerCase() || "";

  const availability =
    $("resourceAvailability")?.value || "All";

  const type =
    $("resourceType")?.value || "All";

  const filteredResources = allStudyMaterials.filter(item => {
    const itemProgramme =
      String(item.programme || "").toLowerCase();

    const studentProgramme =
      programme.toLowerCase();

    const matchesProgramme =
      itemProgramme === studentProgramme ||
      itemProgramme === "all programmes" ||
      (
        itemProgramme.includes("embedded systems") &&
        studentProgramme.includes("embedded systems")
      );

    const isPublished = item.published !== false;

    const matchesAvailability =
      availability === "All" ||
      item.availability === availability;

    const matchesType =
      type === "All" ||
      item.type === type;

    const searchableText = [
      item.title,
      item.description,
      item.category,
      item.type,
      item.programme
    ].join(" ").toLowerCase();

    const matchesSearch =
      searchableText.includes(search);

    return (
      matchesProgramme &&
      isPublished &&
      matchesAvailability &&
      matchesType &&
      matchesSearch
    );
  });

  if (filteredResources.length === 0) {
    container.innerHTML = `
      <div class="resource-empty">
        No learning resources match your search or filters.
      </div>
    `;

    return;
  }

  container.innerHTML = filteredResources.map(item => {
    const imageURL = safeResourceUrl(item.imageUrl);
    const resourceURL = safeResourceUrl(item.url);

    const isAcademy =
      item.availability === "Academy";

    const availabilityHTML = isAcademy
      ? `
        <span class="resource-availability availability-academy">
          ✓ Available at GieTech Academy
        </span>
      `
      : `
        <span class="resource-availability availability-students">
          Students Can Obtain
        </span>
      `;

    let linkText = "Open Resource";

    if (item.type === "Video Tutorial") {
      linkText = "Watch Tutorial";
    } else if (item.type === "PDF Manual") {
      linkText = "Open PDF Manual";
    } else if (item.type === "Practical Kit") {
      linkText = "View Kit Details";
    } else if (item.type === "Project Guide") {
      linkText = "View Project Guide";
    }

    const imageHTML = imageURL
      ? `
        <img
          src="${esc(imageURL)}"
          alt="${esc(item.title || "Learning resource")}"
          loading="lazy">
      `
      : `
        <div style="
          height:155px;
          display:flex;
          align-items:center;
          justify-content:center;
          background:#eaf1f8;
          color:#0756a5;
          font-weight:bold;
          font-size:13px;">
          GieTech Learning Resource
        </div>
      `;

    const linkHTML = resourceURL
      ? `
        <a
          class="resource-link"
          href="${esc(resourceURL)}"
          target="_blank"
          rel="noopener noreferrer">
          ${linkText}
        </a>
      `
      : `
        <span class="section-description">
          Resource link unavailable.
        </span>
      `;

    return `
      <article class="resource-card">

        ${imageHTML}

        <div class="resource-content">

          <span class="resource-type">
            ${esc(item.type || "Resource")}
          </span>

          <h4>
            ${esc(item.title || "Untitled Resource")}
          </h4>

          <span class="resource-category">
            ${esc(item.category || "General")}
          </span>

          <p>
            ${esc(item.description || "No description available.")}
          </p>

          ${availabilityHTML}

          ${linkHTML}

        </div>

      </article>
    `;
  }).join("");
}

// ==============================================
// RESOURCE FILTERS
// ==============================================

$("resourceSearch")?.addEventListener(
  "input",
  renderStudyMaterials
);

$("resourceAvailability")?.addEventListener(
  "change",
  renderStudyMaterials
);

$("resourceType")?.addEventListener(
  "change",
  renderStudyMaterials
);

// ==============================================
// ANNOUNCEMENTS
// ==============================================

function loadAnnouncements() {
  const announcementsRef = ref(db, "announcements");

  if ($("announcements")) {
    $("announcements").textContent =
      "Loading announcements...";
  }

  onValue(
    announcementsRef,

    snapshot => {
      allAnnouncements = [];

      if (snapshot.exists()) {
        snapshot.forEach(child => {
          allAnnouncements.push({
            id: child.key,
            ...child.val()
          });
        });
      }

      allAnnouncements.sort((a, b) => {
        return (
          getDateValue(b.createdAt) -
          getDateValue(a.createdAt)
        );
      });

      renderAnnouncements();
    },

    error => {
      console.error("Announcement loading error:", error);

      if ($("announcements")) {
        $("announcements").textContent =
          "Unable to load announcements: " + error.message;
      }
    }
  );
}

// ==============================================
// RENDER ANNOUNCEMENTS
// ==============================================

function renderAnnouncements() {
  const container = $("announcements");

  if (!container) return;

  if (allAnnouncements.length === 0) {
    container.innerHTML = `
      <p class="section-description">
        No announcements available at the moment.
      </p>
    `;

    return;
  }

  container.innerHTML = allAnnouncements.map(item => `
    <div class="announcement-item">

      <h4>
        ${esc(item.title || "Academy Announcement")}
      </h4>

      <p>
        ${esc(item.message || item.description || "")}
      </p>

      <small>
        ${formatDate(item.createdAt)}
      </small>

    </div>
  `).join("");
}

// ==============================================
// NOTIFICATIONS
// ==============================================

function openNotification() {
  if (!$("notificationModal")) return;

  if (allAnnouncements.length === 0) {
    setText("popupNotificationTitle", "No Notifications");

    setText(
      "popupNotificationMessage",
      "There are no announcements available."
    );

    setText("popupNotificationDate", "");
    setText("notificationBadge", "");

  } else {
    const latest = allAnnouncements[0];

    setText(
      "popupNotificationTitle",
      latest.title || "Academy Announcement"
    );

    setText(
      "popupNotificationMessage",
      latest.message || latest.description || ""
    );

    setText(
      "popupNotificationDate",
      formatDate(latest.createdAt)
    );

    setText(
      "notificationBadge",
      "Latest Academy Update"
    );
  }

  $("notificationModal").style.display = "flex";
}

$("notificationBell")?.addEventListener(
  "click",
  openNotification
);

const closeNotification = $("notificationClose");
const notificationModal = $("notificationModal");

if (closeNotification && notificationModal) {
  closeNotification.addEventListener("click", function () {
    notificationModal.style.display = "none";
  });
}

$("notificationOpen")?.addEventListener(
  "click",
  () => {
    $("notificationModal").style.display = "none";

    $("announcementsSection")?.scrollIntoView({
      behavior: "smooth"
    });
  }
);

$("notificationModal")?.addEventListener(
  "click",
  event => {
    if (event.target === $("notificationModal")) {
      $("notificationModal").style.display = "none";
    }
  }
);

// ==============================================
// ADMISSION LETTER
// ==============================================

$("downloadAdmission")?.addEventListener(
  "click",
  () => {
    if (!currentApplication) return;

    if (
      String(currentApplication.status || "").toLowerCase() !==
      "accepted"
    ) {
      alert("Your application has not been accepted yet.");
      return;
    }

    const studentName =
      currentApplication.fullName ||
      currentApplication.name ||
      "Student";

    const programme =
      currentApplication.programme ||
      "Selected Programme";

    const admissionDate = formatDate(
      currentApplication.submittedAt ||
      currentApplication.createdAt
    );

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert(
        "Please allow pop-ups to print your admission letter."
      );

      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>

        <title>GieTech Kano Admission Letter</title>

        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 45px;
            line-height: 1.8;
            color: #1e293b;
          }

          .letter {
            max-width: 750px;
            margin: auto;
            border: 2px solid #0756a5;
            padding: 35px;
          }

          h1 {
            color: #0756a5;
            text-align: center;
          }

          h3 {
            text-align: center;
          }

          .footer {
            margin-top: 60px;
          }
        </style>

      </head>

      <body>

        <div class="letter">

          <h1>GIETECH KANO</h1>

          <h3>ENGINEERING ACADEMY</h3>

          <p style="text-align:center">
            Engineering Innovation, Powering the Future.
          </p>

          <hr>

          <h2>ADMISSION LETTER</h2>

          <p>Date: ${esc(admissionDate)}</p>

          <p>Dear ${esc(studentName)},</p>

          <p>
            We are pleased to inform you that your application
            to GieTech Kano Engineering Academy has been accepted.
          </p>

          <p>
            You have been offered admission into the following programme:
          </p>

          <h3>${esc(programme)}</h3>

          <p>
            We congratulate you on your admission and look forward
            to welcoming you to our engineering training programme.
          </p>

          <div class="footer">
            <p>GieTech Kano Engineering Academy</p>
            <p>Administration</p>
          </div>

        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        <\/script>

      </body>
      </html>
    `);

    printWindow.document.close();
  }
);

// ==============================================
// SIGN OUT
// ==============================================

$("logout")?.addEventListener(
  "click",
  async () => {
    const button = $("logout");

    button.disabled = true;
    button.textContent = "Signing Out...";

    try {
      await signOut(auth);

      window.location.replace("login.html");

    } catch (error) {
      console.error("Sign out error:", error);

      alert("Sign out failed: " + error.message);

      button.disabled = false;
      button.textContent = "Sign Out";
    }
  }
);

// ==============================================
// END OF STUDENT DASHBOARD
// ==============================================
