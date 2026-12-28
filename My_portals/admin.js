import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
    ref,
    get,
    set,
    update,
    remove,
    push,
    onValue
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-database.js";


// =====================================
// ADMIN CONFIGURATION
// =====================================

const ADMIN_UIDS = [
    "M9EscLWeAVOx6LoJgVWwOE9UuAp2"
  
];


// =====================================
// HTML ELEMENTS
// =====================================

const adminMessage = document.getElementById("adminMessage");
const adminContent = document.getElementById("adminContent");

const applicationsTable =
    document.getElementById("applicationsTable");

const applicationSearch =
    document.getElementById("applicationSearch");

const announcementTitle =
    document.getElementById("announcementTitle");

const announcementMessage =
    document.getElementById("announcementMessage");

const announcementMessageStatus =
    document.getElementById("announcementMessageStatus");

const resourceMessage =
    document.getElementById("resourceMessage");

const adminMaterialsList =
    document.getElementById("adminMaterialsList");


// =====================================
// APPLICATION DATA
// =====================================

let allApplications = {};


// =====================================
// MESSAGE FUNCTION
// =====================================

function say(message, success = false) {

    adminMessage.textContent = message;

    adminMessage.className = success
        ? "success"
        : "error";

}


// =====================================
// ADMIN AUTHENTICATION
// =====================================

onAuthStateChanged(auth, async (user) => {

    if (!user) {

        window.location.href = "login.html";

        return;
    }

    const actualUID = user.uid;
  console.log("Actual UID:", JSON.stringify(actualUID));
console.log("Expected UID:", JSON.stringify(ADMIN_UIDS[0]));
console.log("Match:", actualUID === ADMIN_UIDS[0]);

    console.log("Firebase Project:", auth.app.options.projectId);

    console.log("Logged-in Email:", user.email);

    console.log("Actual UID:", actualUID);

    console.log("Expected Admin UID:", ADMIN_UIDS);


    // Display actual login details for diagnosis

    adminMessage.textContent =
        "Logged-in email: " + user.email +
        " | Actual UID: " + actualUID +
        " | Firebase project: " + auth.app.options.projectId;


    // Check Firebase project

    if (auth.app.options.projectId !== "my-portal-3d46a") {

        say(
            "Wrong Firebase project detected. Expected my-portal-3d46a."
        );

        return;
    }


    // Verify administrator UID

    if (!ADMIN_UIDS.includes(actualUID)) {

        say(
            "Access denied. This account is not authorised as a portal administrator. " +
            "The UID displayed above does not match ADMIN_UIDS."
        );

        return;
    }


    // Administrator verified

    adminMessage.textContent =
        "Administrator verified successfully. Welcome, " +
        user.email;

    adminMessage.className = "success";

    adminContent.hidden = false;


    // Load dashboard

    await loadApplications();

    loadResources();

});


// =====================================
// LOAD APPLICATIONS
// =====================================

async function loadApplications() {

    try {

        const snapshot = await get(ref(db, "applications"));

        allApplications = snapshot.exists()
            ? snapshot.val()
            : {};

        displayApplications();

        updateStatistics();

    } catch (error) {

        console.error(error);

        applicationsTable.innerHTML =
            "<tr><td colspan='5'>Unable to load applications. Check database rules.</td></tr>";

    }

}


// =====================================
// DISPLAY APPLICATIONS
// =====================================

function displayApplications() {

    applicationsTable.innerHTML = "";

    const search = applicationSearch.value.toLowerCase();

    let found = 0;

    Object.entries(allApplications).forEach(([uid, app]) => {

        const studentName =
            app.fullName ||
            app.name ||
            app.studentName ||
            "Not provided";

        const email =
            app.email || "Not provided";

        const programme =
            app.programme ||
            app.course ||
            "Not provided";

        const status =
            app.status || "Pending";


        const searchableText =
            `${studentName} ${email} ${programme} ${status}`.toLowerCase();


        if (!searchableText.includes(search)) {

            return;
        }

        found++;

        const row = document.createElement("tr");


        const studentCell = document.createElement("td");
        studentCell.textContent = studentName;

        const emailCell = document.createElement("td");
        emailCell.textContent = email;

        const programmeCell = document.createElement("td");
        programmeCell.textContent = programme;


        const statusCell = document.createElement("td");

        const statusSelect = document.createElement("select");

        ["Pending", "Under Review", "Accepted", "Rejected"].forEach(value => {

            const option = document.createElement("option");

            option.value = value;
            option.textContent = value;

            if (value === status) {
                option.selected = true;
            }

            statusSelect.appendChild(option);

        });

        statusSelect.addEventListener("change", () => {

            updateApplicationStatus(uid, statusSelect.value);

        });

        statusCell.appendChild(statusSelect);


        const actionCell = document.createElement("td");

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.className = "delete";

        deleteButton.addEventListener("click", () => {

            deleteApplication(uid);

        });

        actionCell.appendChild(deleteButton);


        row.appendChild(studentCell);
        row.appendChild(emailCell);
        row.appendChild(programmeCell);
        row.appendChild(statusCell);
        row.appendChild(actionCell);

        applicationsTable.appendChild(row);

    });


    if (found === 0) {

        applicationsTable.innerHTML =
            "<tr><td colspan='5'>No applications found.</td></tr>";

    }

}


// =====================================
// SEARCH APPLICATIONS
// =====================================

applicationSearch.addEventListener("input", displayApplications);


// =====================================
// UPDATE APPLICATION STATUS
// =====================================

async function updateApplicationStatus(uid, status) {

    try {

        await update(
            ref(db, "applications/" + uid),
            {
                status: status,
                updatedAt: Date.now()
            }
        );

        allApplications[uid].status = status;

        updateStatistics();

        say("Application status updated successfully.", true);

    } catch (error) {

        console.error(error);

        say("Unable to update application: " + error.message);

        loadApplications();

    }

}


// =====================================
// DELETE APPLICATION
// =====================================

async function deleteApplication(uid) {

    const confirmed = confirm(
        "Are you sure you want to delete this application?"
    );

    if (!confirmed) return;

    try {

        await remove(ref(db, "applications/" + uid));

        delete allApplications[uid];

        displayApplications();

        updateStatistics();

        say("Application deleted successfully.", true);

    } catch (error) {

        console.error(error);

        say("Unable to delete application: " + error.message);

    }

}


// =====================================
// DASHBOARD STATISTICS
// =====================================

function updateStatistics() {

    const applications = Object.values(allApplications);

    let pending = 0;
    let accepted = 0;
    let rejected = 0;

    applications.forEach(app => {

        const status = app.status || "Pending";

        if (status === "Pending" || status === "Under Review") {
            pending++;
        }

        if (status === "Accepted") {
            accepted++;
        }

        if (status === "Rejected") {
            rejected++;
        }

    });


    document.getElementById("totalApplications").textContent =
        applications.length;

    document.getElementById("pendingApplications").textContent =
        pending;

    document.getElementById("acceptedApplications").textContent =
        accepted;

    document.getElementById("rejectedApplications").textContent =
        rejected;

}


// =====================================
// PUBLISH ANNOUNCEMENT
// =====================================

document.getElementById("publishAnnouncement")
.addEventListener("click", async () => {

    const title = announcementTitle.value.trim();

    const message = announcementMessage.value.trim();

    if (!title || !message) {

        announcementMessageStatus.textContent =
            "Please enter the announcement title and message.";

        return;
    }

    try {

        const announcementRef = push(ref(db, "announcements"));

        await set(announcementRef, {

            title: title,

            message: message,

            createdAt: Date.now(),

            published: true

        });

        announcementTitle.value = "";

        announcementMessage.value = "";

        announcementMessageStatus.textContent =
            "Announcement published successfully.";

        announcementMessageStatus.className = "success";

    } catch (error) {

        console.error(error);

        announcementMessageStatus.textContent =
            "Error: " + error.message;

        announcementMessageStatus.className = "error";

    }

});


// =====================================
// ADD LEARNING RESOURCE
// =====================================

document.getElementById("addResource")
.addEventListener("click", async () => {

    const title =
        document.getElementById("resourceTitle").value.trim();

    const programme =
        document.getElementById("resourceProgramme").value;

    const type =
        document.getElementById("resourceType").value;

    const category =
        document.getElementById("resourceCategory").value.trim();

    const availability =
        document.getElementById("resourceAvailability").value;

    const description =
        document.getElementById("resourceDescription").value.trim();

    const imageUrl =
        document.getElementById("resourceImage").value.trim();

    const url =
        document.getElementById("resourceURL").value.trim();


    if (!title || !category || !description || !url) {

        resourceMessage.textContent =
            "Please complete all required fields.";

        return;
    }


    // Require HTTPS links

    if (!url.startsWith("https://")) {

        resourceMessage.textContent =
            "Resource link must begin with https://";

        return;
    }


    if (imageUrl && !imageUrl.startsWith("https://")) {

        resourceMessage.textContent =
            "Image link must begin with https://";

        return;
    }


    try {

        const newResource = push(ref(db, "studyMaterials"));

        await set(newResource, {

            title: title,

            programme: programme,

            type: type,

            category: category,

            availability: availability,

            description: description,

            imageUrl: imageUrl,

            url: url,

            published: true,

            createdAt: Date.now()

        });


        resourceMessage.textContent =
            "Learning resource added successfully.";

        resourceMessage.className = "success";


        document.getElementById("resourceTitle").value = "";

        document.getElementById("resourceCategory").value = "";

        document.getElementById("resourceDescription").value = "";

        document.getElementById("resourceImage").value = "";

        document.getElementById("resourceURL").value = "";


        loadResources();

    } catch (error) {

        console.error(error);

        resourceMessage.textContent =
            "Unable to add resource: " + error.message;

        resourceMessage.className = "error";

    }

});


// =====================================
// LOAD LEARNING RESOURCES
// =====================================

async function loadResources() {

    try {

        const snapshot = await get(ref(db, "studyMaterials"));

        adminMaterialsList.innerHTML = "";

        if (!snapshot.exists()) {

            adminMaterialsList.textContent =
                "No learning resources available.";

            return;
        }


        const resources = snapshot.val();


        Object.entries(resources).forEach(([id, item]) => {

            const card = document.createElement("div");

            card.className = "card";


            const title = document.createElement("h4");

            title.textContent = item.title || "Untitled Resource";


            const details = document.createElement("p");

            details.textContent =
                `${item.programme || "All Programmes"} | ` +
                `${item.type || "Resource"} | ` +
                `${item.availability || "Not specified"}`;


            const description = document.createElement("p");

            description.textContent = item.description || "";


            const link = document.createElement("a");

            link.textContent = "Open Resource";

            link.href = item.url || "#";

            link.target = "_blank";

            link.rel = "noopener noreferrer";


            const deleteButton = document.createElement("button");

            deleteButton.textContent = "Delete Resource";

            deleteButton.className = "delete";


            deleteButton.addEventListener("click", async () => {

                if (!confirm("Delete this learning resource?")) {
                    return;
                }

                try {

                    await remove(ref(db, "studyMaterials/" + id));

                    loadResources();

                } catch (error) {

                    alert("Unable to delete resource: " + error.message);

                }

            });


            card.appendChild(title);

            card.appendChild(details);

            card.appendChild(description);

            card.appendChild(link);

            card.appendChild(document.createElement("br"));

            card.appendChild(deleteButton);


            adminMaterialsList.appendChild(card);

        });

    } catch (error) {

        console.error(error);

        adminMaterialsList.textContent =
            "Unable to load resources: " + error.message;

    }

}


// =====================================
// LOGOUT
// =====================================

document.getElementById("logoutBtn")
.addEventListener("click", async () => {

    try {

        await signOut(auth);

        window.location.href = "login.html";

    } catch (error) {

        alert("Logout failed: " + error.message);

    }

});
