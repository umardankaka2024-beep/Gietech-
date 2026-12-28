import { auth, db } from "./firebase.js";

import {
  onAuthStateChanged,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
  ref,
  get,
  set,
  update
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-database.js";


const form = document.getElementById("applicationForm");
const msg = document.getElementById("message");

const submitButton = form.querySelector('button[type="submit"]');

let user = null;
let existingApplication = null;


// ======================================
// AUTHENTICATION AND LOAD APPLICATION
// ======================================

onAuthStateChanged(auth, async u => {

  if (!u) {
    location.href = "login.html";
    return;
  }

  user = u;

  try {

    document.getElementById("email").value = u.email || "";

    // Load student profile
    const userSnap = await get(ref(db, `users/${u.uid}`));

    if (userSnap.exists()) {

      const p = userSnap.val();

      document.getElementById("name").value =
        p.fullName || u.displayName || "";

      document.getElementById("phone").value =
        p.phone || "";

      const profile = p.profile || {};

      document.getElementById("institution").value =
        profile.institution || "";

      document.getElementById("department").value =
        profile.department || "";

      document.getElementById("level").value =
        profile.level || "";

      document.getElementById("state").value =
        profile.state || "";

    }


    // Check selected programme
    const params = new URLSearchParams(location.search);

    const chosen =
      params.get("programme") ||
      sessionStorage.getItem("gietechSelectedProgramme");


    // Load existing application
    const existing = await get(
      ref(db, `applications/${u.uid}`)
    );

    if (existing.exists()) {

      const a = existing.val();

      existingApplication = a;

      document.getElementById("name").value =
        a.fullName || document.getElementById("name").value;

      document.getElementById("phone").value =
        a.phone || document.getElementById("phone").value;

      document.getElementById("institution").value =
        a.institution || "";

      document.getElementById("department").value =
        a.department || "";

      document.getElementById("level").value =
        a.level || "";

      document.getElementById("state").value =
        a.state || "";

      document.getElementById("programme").value =
        a.programme || "";

      document.getElementById("experience").value =
        a.experience || "";

      document.getElementById("reason").value =
        a.reason || "";

      // Editing an existing application
      submitButton.textContent = "Save Changes";

      document.querySelector(".portal-title h1").textContent =
        "Edit your application";

      document.querySelector(".portal-title p").textContent =
        "Update your information and save your changes.";

    } else {

      // New application
      if (chosen) {
        document.getElementById("programme").value = chosen;
      }

      submitButton.textContent = "Submit application";

    }

    sessionStorage.removeItem("gietechSelectedProgramme");

  } catch (err) {

    msg.textContent =
      "Unable to load application: " + err.message;

    msg.className = "form-message error";

  }

});


// ======================================
// SIGN OUT
// ======================================

document.getElementById("logout").addEventListener(
  "click",
  async () => {

    const button = document.getElementById("logout");

    button.disabled = true;
    button.textContent = "Signing out…";

    try {

      await signOut(auth);

      window.location.replace("index.html");

    } catch (error) {

      button.disabled = false;
      button.textContent = "Sign out";

      msg.textContent =
        "Sign out failed: " + error.message;

      msg.className = "form-message error";

    }

  }
);


// ======================================
// SUBMIT OR UPDATE APPLICATION
// ======================================

form.addEventListener("submit", async e => {

  e.preventDefault();

  if (!user) return;

  const b = form.querySelector('button[type="submit"]');

  b.disabled = true;
  b.textContent = "Saving...";

  msg.textContent = "";

  const data = {

    fullName: document.getElementById("name").value.trim(),

    email: user.email,

    phone: document.getElementById("phone").value.trim(),

    institution: document.getElementById("institution").value.trim(),

    department: document.getElementById("department").value.trim(),

    level: document.getElementById("level").value,

    state: document.getElementById("state").value.trim(),

    programme: document.getElementById("programme").value,

    experience: document.getElementById("experience").value.trim(),

    reason: document.getElementById("reason").value.trim(),

    // Preserve application status
    status: existingApplication?.status || "Pending",

    // Preserve original submission date
    submittedAt: existingApplication?.submittedAt || Date.now(),

    updatedAt: Date.now()

  };


  try {

    if (existingApplication) {

      // Update existing application
      await update(
        ref(db, `applications/${user.uid}`),
        data
      );

    } else {

      // Create a new application
      await set(
        ref(db, `applications/${user.uid}`),
        data
      );

    }


    // Update student profile
    await update(ref(db, `users/${user.uid}`), {

      fullName: data.fullName,

      phone: data.phone,

      profile: {

        fullName: data.fullName,
        phone: data.phone,
        institution: data.institution,
        department: data.department,
        level: data.level,
        state: data.state

      }

    });


    // Update Firebase Auth display name
    if (user.displayName !== data.fullName) {

      await updateProfile(user, {
        displayName: data.fullName
      });

    }


    alert(
      existingApplication
        ? "Your application has been updated successfully!"
        : "Your application has been submitted successfully!"
    );

    window.location.href = "dashboard.html";


  } catch (err) {

    msg.textContent =
      "Operation failed: " + err.message;

    msg.className = "form-message error";

  } finally {

    b.disabled = false;

    b.textContent = existingApplication
      ? "Save Changes"
      : "Submit application";

  }

});
