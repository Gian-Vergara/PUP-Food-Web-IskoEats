
/* 
This is a complicated one but ill try to understand it and explain 

basically the code below communicates in the admin.html to this removeusers.html, it works when the student status was 
approved and transfered to the container of removeusers.html, the js code below is creating elements, making queries 

you can basically delete the info
update the info


currently the data is stored in an array
*/


const customerGrid = document.getElementById("customergrid");
const searchBar = document.getElementById("searchbar");
const searchIcon = document.getElementById("searchicon");
const searchStatus = document.getElementById("searchstatus");
const deletePopup = document.getElementById("refractor");
const editStudentContainer = document.getElementById("editstudentcontainer");
const editStudentForm = editStudentContainer.querySelector("#innereditstudentcontainer");
const editStudentStatus = editStudentForm.querySelector("#editstatus");
const editStudentPassword = editStudentForm.querySelector("#editnewpassword");
const editStudentPasswordRequirement = createPasswordRequirement(
    editStudentPassword,
    document.getElementById("editnewpasswordhelp"),
    false
);
const editStudentPasswordEye = editStudentForm.querySelector("#eyeview");
const editStudentPasswordIcon = editStudentPasswordEye.querySelector("i");
const savedStudents = [];
let deletingStudentIndex = null;
let editingStudentIndex = null;


// for the eye in the password

function resetEditStudentPassword() {
    editStudentPasswordRequirement.reset();
    editStudentPassword.type = "password";
    editStudentPasswordIcon.classList.remove("fa-eye");
    editStudentPasswordIcon.classList.add("fa-eye-slash");
    editStudentPasswordEye.setAttribute("aria-label", "Show new password");
    editStudentPasswordEye.setAttribute("aria-pressed", "false");
}

editStudentPasswordEye.addEventListener("click", function() {
    const showPassword = editStudentPassword.type === "password";
    editStudentPassword.type = showPassword ? "text" : "password";
    editStudentPasswordIcon.classList.toggle("fa-eye", showPassword);
    editStudentPasswordIcon.classList.toggle("fa-eye-slash", !showPassword);
    editStudentPasswordEye.setAttribute("aria-label", showPassword ? "Hide new password" : "Show new password");
    editStudentPasswordEye.setAttribute("aria-pressed", String(showPassword));
});







function validateStudentRecords(students) {
    if (!Array.isArray(students)) {
        throw new TypeError("Saved student data must be an array.");
    }

    students.forEach(function(student) {
        if (
            !student ||
            typeof student.name !== "string" ||
            typeof student.email !== "string" ||
            typeof student.id !== "string" ||
            (student.status !== undefined &&
                ["Approved", "Pending", "Rejected"].indexOf(student.status) === -1)
        ) {
            throw new TypeError("A saved student record is invalid.");
        }
    });
}

function createCustomerCard(student, index) {
    const card = document.createElement("article");
    card.className = "customer-card";
    card.dataset.savedStudentIndex = String(index);

    const name = document.createElement("div");
    name.className = "customer-name";
    name.textContent = student.name;

    const email = document.createElement("div");
    email.className = "customer-email";
    email.textContent = student.email;

    const studentId = document.createElement("div");
    studentId.className = "customer-id";
    studentId.textContent = student.id;

    const actions = document.createElement("div");
    actions.className = "modifycustomer";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "buttoncondition edit-customer";
    editButton.textContent = "Edit";

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "trash-customer";
    deleteButton.setAttribute("aria-label", "Delete " + student.name);

    const trashIcon = document.createElement("i");
    trashIcon.className = "fa-solid fa-trash";
    trashIcon.setAttribute("aria-hidden", "true");
    deleteButton.appendChild(trashIcon);

    actions.append(editButton, deleteButton);
    card.append(name, email, studentId, actions);
    return card;
}

function renderApprovedStudents() {
    customerGrid.replaceChildren();

    let approvedCount = 0;
    savedStudents.forEach(function(student, index) {
        if (student.status !== "Approved") {
            return;
        }

        customerGrid.appendChild(createCustomerCard(student, index));
        approvedCount += 1;
    });

    if (approvedCount === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "empty-customer-list";
        emptyMessage.textContent = "No approved customers yet.";
        customerGrid.appendChild(emptyMessage);
    }

    applyStudentSearch();
}

function getStudentIndex(card) {
    const index = Number(card.dataset.savedStudentIndex);
    if (!Number.isInteger(index) || index < 0 || index >= savedStudents.length) {
        throw new RangeError("The selected student no longer matches saved data.");
    }
    return index;
}

customerGrid.addEventListener("click", function(event) {
    if (!(event.target instanceof Element)) {
        return;
    }

    const card = event.target.closest(".customer-card");
    if (!card) {
        return;
    }

    const index = getStudentIndex(card);
    const student = savedStudents[index];

    if (event.target.closest(".edit-customer")) {
        editingStudentIndex = index;
        editStudentForm.querySelector("#editFullname").value = student.name;
        editStudentForm.querySelector("#studentemailinfo").value = student.email;
        resetEditStudentPassword();
        editStudentForm.querySelector("#studentid").value = student.id;
        editStudentStatus.value = student.status || "Pending";
        editStudentContainer.classList.add("open");
    } else if (event.target.closest(".trash-customer")) {
        deletingStudentIndex = index;
        deletePopup.classList.add("active");
    }
});

document.getElementById("Cancel2").addEventListener("click", function() {
    editStudentContainer.classList.remove("open");
    resetEditStudentPassword();
    editingStudentIndex = null;
});

document.getElementById("saveeditcustomer").addEventListener("click", async function() {
    if (editingStudentIndex === null) {
        throw new Error("Select a student to edit first.");
    }

    const name = editStudentForm.querySelector("#editFullname").value.trim();
    const email = editStudentForm.querySelector("#studentemailinfo").value.trim();
    const id = editStudentForm.querySelector("#studentid").value.trim();
    if (!name || !email || !id) {
        alert("Please fill out all fields!");
        return;
    }

    if (!editStudentPasswordRequirement.validate()) {
        editStudentPassword.focus();
        return;
    }

    const student = savedStudents[editingStudentIndex];
    try {
        const updated = await IskoEatsAuth.api(
            "/admin/customers/" + encodeURIComponent(student.accountId),
            {
                method: "PUT",
                body: {
                    name: name,
                    email: email,
                    studentNumber: id,
                    status: editStudentStatus.value,
                    password: editStudentPassword.value
                }
            }
        );
        savedStudents[editingStudentIndex] = Object.assign({}, updated, {
            accountId: updated.id,
            id: updated.studentNumber
        });
    } catch (error) {
        alert(error.message);
        return;
    }
    editStudentContainer.classList.remove("open");
    resetEditStudentPassword();
    editingStudentIndex = null;
    renderApprovedStudents();
});

document.getElementById("canceldelete").addEventListener("click", function() {
    deletePopup.classList.remove("active");
    deletingStudentIndex = null;
});

document.getElementById("confirmdelete").addEventListener("click", async function() {
    if (deletingStudentIndex === null) {
        throw new Error("Select a student to delete first.");
    }

    try {
        await IskoEatsAuth.api(
            "/admin/customers/" +
                encodeURIComponent(savedStudents[deletingStudentIndex].accountId),
            { method: "DELETE" }
        );
        savedStudents.splice(deletingStudentIndex, 1);
    } catch (error) {
        alert(error.message);
        return;
    }
    deletingStudentIndex = null;
    deletePopup.classList.remove("active");
    renderApprovedStudents();
});

IskoEatsAuth.requireRole("ADMIN")
    .then(async function(account) {
        if (!account) return;
        const customers = await IskoEatsAuth.api("/admin/customers");
        savedStudents.splice(
            0,
            savedStudents.length,
            ...customers.map(function(customer) {
                return Object.assign({}, customer, {
                    accountId: customer.id,
                    id: customer.studentNumber
                });
            })
        );
        validateStudentRecords(savedStudents);
        renderApprovedStudents();
    })
    .catch(function(error) {
        alert(error.message);
    });



// Search matches student name, email, or ID; exact results rank above partial and typo-similar results.










function normalizeSearchText(value) {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function getEditDistance(left, right) {
    let previousRow = Array.from({ length: right.length + 1 }, function(_, index) {
        return index;
    });

    for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
        const currentRow = [leftIndex];
        for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
            const substitutionCost =
                left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
            currentRow[rightIndex] = Math.min(
                currentRow[rightIndex - 1] + 1,
                previousRow[rightIndex] + 1,
                previousRow[rightIndex - 1] + substitutionCost
            );
        }
        previousRow = currentRow;
    }

    return previousRow[right.length];
}

function getStudentMatchType(student, query) {
    if (!query) {
        return "exact";
    }

    const fields = [student.name, student.email, student.id].map(normalizeSearchText);
    if (fields.some(function(field) { return field === query; })) {
        return "exact";
    }
    if (fields.some(function(field) { return field.includes(query); })) {
        return "partial";
    }

    const queryWords = query.split(/\s+/);
    const fieldWords = fields.flatMap(function(field) {
        return field.split(/[^a-z0-9]+/).filter(Boolean);
    });
    const allWordsMatch = queryWords.every(function(queryWord) {
        const maxDistance = queryWord.length < 4
            ? 0
            : Math.max(1, Math.floor(queryWord.length * 0.2));

        return fieldWords.some(function(fieldWord) {
            return fieldWord === queryWord ||
                (maxDistance > 0 &&
                    getEditDistance(queryWord, fieldWord) <= maxDistance);
        });
    });

    return allWordsMatch ? "similar" : null;
}

function applyStudentSearch() {
    const query = normalizeSearchText(searchBar.value);
    const cards = Array.from(customerGrid.querySelectorAll(".customer-card"));
    const matches = [];

    cards.forEach(function(card) {
        const index = Number(card.dataset.savedStudentIndex);
        const student = savedStudents[index];
        const matchType = student ? getStudentMatchType(student, query) : null;
        card.hidden = matchType === null;

        if (matchType !== null) {
            matches.push({
                card: card,
                index: index,
                rank: matchType === "exact" ? 0 : matchType === "partial" ? 1 : 2
            });
        }
    });

    matches.sort(function(left, right) {
        return left.rank - right.rank || left.index - right.index;
    });
    matches.forEach(function(match) {
        customerGrid.appendChild(match.card);
    });

    let emptyMessage = customerGrid.querySelector(".empty-customer-list");
    if (matches.length === 0) {
        if (!emptyMessage) {
            emptyMessage = document.createElement("p");
            emptyMessage.className = "empty-customer-list";
            customerGrid.appendChild(emptyMessage);
        }
        emptyMessage.textContent = query
            ? "No approved customers match your search."
            : "No approved customers yet.";
    } else if (emptyMessage) {
        emptyMessage.remove();
    }

    if (!query) {
        searchStatus.textContent = cards.length + " approved customer(s).";
    } else if (matches.length === 0) {
        searchStatus.textContent = "No matches found.";
    } else {
        const exactCount = matches.filter(function(match) {
            return match.rank === 0;
        }).length;
        searchStatus.textContent =
            matches.length + " match(es); " + exactCount + " exact match(es).";
    }
}

searchBar.addEventListener("input", applyStudentSearch);
searchIcon.addEventListener("click", applyStudentSearch);
searchBar.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        event.preventDefault();
        applyStudentSearch();
    }
});










