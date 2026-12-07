// Load, search, edit, and delete vendors from the shared admin storage.
const vendorGrid = document.getElementById("vendorgrid");
const searchBar = document.getElementById("searchbar");
const searchIcon = document.getElementById("searchicon");
const searchStatus = document.getElementById("searchstatus");
const deletePopup = document.getElementById("refractor");
const confirmDeleteButton = document.getElementById("confirmdelete");
const editVendorContainer = document.getElementById("editvendorcontainer");
const editVendorForm = document.getElementById("innereditvendorcontainer");
const editVendorPassword = editVendorForm.querySelector("#editvendorpassword");
const editVendorPasswordEye = editVendorForm.querySelector("#eyeview");
const editVendorPasswordIcon = editVendorPasswordEye.querySelector("i");
const editVendorPasswordRequirement = createPasswordRequirement(
    editVendorPassword,
    document.getElementById("editvendorpasswordhelp"),
    false
);
let savedVendors = [];
let deletingVendorIndex = null;
let editingVendorIndex = null;

function resetEditVendorPassword() {
    editVendorPasswordRequirement.reset();
    editVendorPassword.type = "password";
    editVendorPasswordIcon.classList.remove("fa-eye");
    editVendorPasswordIcon.classList.add("fa-eye-slash");
    editVendorPasswordEye.setAttribute("aria-label", "Show new password");
    editVendorPasswordEye.setAttribute("aria-pressed", "false");
}

editVendorPasswordEye.addEventListener("click", function() {
    const showPassword = editVendorPassword.type === "password";
    editVendorPassword.type = showPassword ? "text" : "password";
    editVendorPasswordIcon.classList.toggle("fa-eye", showPassword);
    editVendorPasswordIcon.classList.toggle("fa-eye-slash", !showPassword);
    editVendorPasswordEye.setAttribute(
        "aria-label",
        showPassword ? "Hide new password" : "Show new password"
    );
    editVendorPasswordEye.setAttribute("aria-pressed", String(showPassword));
});

function validateVendorRecords(vendors) {
    if (!Array.isArray(vendors)) {
        throw new TypeError("Saved vendor data must be an array.");
    }

    vendors.forEach(function(vendor) {
        if (
            !vendor ||
            typeof vendor.name !== "string" ||
            typeof vendor.email !== "string" ||
            typeof vendor.stall !== "string" ||
            ["Approved", "Pending", "Rejected"].indexOf(vendor.status) === -1 ||
            ["verified", "notverified"].indexOf(vendor.verification) === -1
        ) {
            throw new TypeError("A saved vendor record is invalid.");
        }
    });
}

function createVendorCard(vendor, index) {
    const card = document.createElement("article");
    card.className = "vendor-card";
    card.dataset.savedVendorIndex = String(index);

    const name = document.createElement("div");
    name.className = "vendor-name";
    name.textContent = vendor.name;

    const email = document.createElement("div");
    email.className = "vendor-email";
    email.textContent = vendor.email;

    const shopName = document.createElement("div");
    shopName.className = "vendor-shop";
    shopName.textContent = vendor.stall;

    const accountStatus = document.createElement("div");
    accountStatus.className = "vendor-detail";
    accountStatus.textContent = "Account status: " + vendor.status;

    const verification = document.createElement("div");
    verification.className = "vendor-detail";
    verification.textContent = "Verification: " +
        (vendor.verification === "verified" ? "Verified" : "Not Verified");

    const actions = document.createElement("div");
    actions.className = "modify-vendor";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "buttoncondition edit-vendor";
    editButton.textContent = "Edit";

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "trash-vendor";
    deleteButton.setAttribute("aria-label", "Delete " + vendor.name);

    const trashIcon = document.createElement("i");
    trashIcon.className = "fa-solid fa-trash";
    trashIcon.setAttribute("aria-hidden", "true");
    deleteButton.appendChild(trashIcon);

    actions.append(editButton, deleteButton);
    card.append(name, email, shopName, accountStatus, verification, actions);
    return card;
}

function getVendorIndex(card) {
    const index = Number(card.dataset.savedVendorIndex);
    if (!Number.isInteger(index) || index < 0 || index >= savedVendors.length) {
        throw new RangeError("The selected vendor no longer matches saved data.");
    }
    return index;
}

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

function getVendorMatchType(vendor, query) {
    if (!query) {
        return "exact";
    }

    const fields = [
        vendor.name,
        vendor.email,
        vendor.stall,
        vendor.status,
        vendor.verification
    ].map(normalizeSearchText);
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

function applyVendorSearch() {
    const query = normalizeSearchText(searchBar.value);
    const cards = Array.from(vendorGrid.querySelectorAll(".vendor-card"));
    const matches = [];

    cards.forEach(function(card) {
        const index = Number(card.dataset.savedVendorIndex);
        const vendor = savedVendors[index];
        const matchType = vendor ? getVendorMatchType(vendor, query) : null;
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
        vendorGrid.appendChild(match.card);
    });

    let emptyMessage = vendorGrid.querySelector(".empty-vendor-list");
    if (matches.length === 0) {
        if (!emptyMessage) {
            emptyMessage = document.createElement("p");
            emptyMessage.className = "empty-vendor-list";
            vendorGrid.appendChild(emptyMessage);
        }
        emptyMessage.textContent = query
            ? "No approved and verified vendors match your search."
            : "No approved and verified vendors yet.";
    } else if (emptyMessage) {
        emptyMessage.remove();
    }

    if (!query) {
        searchStatus.textContent =
            cards.length + " approved and verified vendor(s).";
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

function renderVendors() {
    vendorGrid.replaceChildren();
    savedVendors.forEach(function(vendor, index) {
        // Keep this list aligned with approved customers on the customer page.
        if (vendor.status !== "Approved" || vendor.verification !== "verified") {
            return;
        }

        vendorGrid.appendChild(createVendorCard(vendor, index));
    });
    applyVendorSearch();
}

vendorGrid.addEventListener("click", function(event) {
    if (!(event.target instanceof Element)) {
        return;
    }

    const card = event.target.closest(".vendor-card");
    if (!card) {
        return;
    }

    const index = getVendorIndex(card);
    const vendor = savedVendors[index];

    if (event.target.closest(".edit-vendor")) {
        editingVendorIndex = index;
        resetEditVendorPassword();
        editVendorForm.querySelector("#editvendorname").value = vendor.name;
        editVendorForm.querySelector("#editvendoremail").value = vendor.email;
        editVendorForm.querySelector("#editvendorstallname").value = vendor.stall;
        editVendorForm.querySelector("#editvendorstatus").value = vendor.status;
        editVendorForm.querySelector("#editvendorverification").value =
            vendor.verification;
        editVendorContainer.classList.add("open");
    } else if (event.target.closest(".trash-vendor")) {
        deletingVendorIndex = index;
        confirmDeleteButton.disabled = false;
        deletePopup.classList.add("active");
    }
});

document.getElementById("cancelvendor").addEventListener("click", function() {
    editVendorContainer.classList.remove("open");
    resetEditVendorPassword();
    editingVendorIndex = null;
});

document.getElementById("saveeditvendor").addEventListener("click", async function() {
    if (editingVendorIndex === null) {
        throw new Error("Select a vendor to edit first.");
    }

    const name = editVendorForm.querySelector("#editvendorname").value.trim();
    const email = editVendorForm.querySelector("#editvendoremail").value.trim();
    const stall = editVendorForm.querySelector("#editvendorstallname").value.trim();
    const status = editVendorForm.querySelector("#editvendorstatus").value;
    const verification =
        editVendorForm.querySelector("#editvendorverification").value;

    if (!name || !email || !stall) {
        alert("Please fill out all vendor fields!");
        return;
    }

    if (!editVendorPasswordRequirement.validate()) {
        editVendorPassword.focus();
        return;
    }

    const vendor = savedVendors[editingVendorIndex];
    try {
        const updated = await IskoEatsAuth.api(
            "/admin/vendors/" + encodeURIComponent(vendor.id),
            {
                method: "PUT",
                body: {
                    name: name,
                    email: email,
                    stallName: stall,
                    status: status,
                    verification: verification,
                    password: editVendorPassword.value
                }
            }
        );
        savedVendors[editingVendorIndex] = Object.assign({}, updated, {
            stall: updated.stallName
        });
    } catch (error) {
        alert(error.message);
        return;
    }
    editingVendorIndex = null;
    editVendorContainer.classList.remove("open");
    resetEditVendorPassword();
    renderVendors();
});

document.getElementById("canceldelete").addEventListener("click", function() {
    deletePopup.classList.remove("active");
    deletingVendorIndex = null;
    confirmDeleteButton.disabled = false;
});

document.getElementById("confirmdelete").addEventListener("click", async function() {
    if (confirmDeleteButton.disabled) {
        return;
    }

    confirmDeleteButton.disabled = true;
    if (deletingVendorIndex === null) {
        confirmDeleteButton.disabled = false;
        throw new Error("Select a vendor to delete first.");
    }

    try {
        await IskoEatsAuth.api(
            "/admin/vendors/" + encodeURIComponent(savedVendors[deletingVendorIndex].id),
            { method: "DELETE" }
        );
        savedVendors.splice(deletingVendorIndex, 1);
    } catch (error) {
        confirmDeleteButton.disabled = false;
        alert(error.message);
        return;
    }
    deletingVendorIndex = null;
    deletePopup.classList.remove("active");
    renderVendors();
});

searchBar.addEventListener("input", applyVendorSearch);
searchIcon.addEventListener("click", applyVendorSearch);
searchBar.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        event.preventDefault();
        applyVendorSearch();
    }
});

IskoEatsAuth.requireRole("ADMIN")
    .then(async function(account) {
        if (!account) return;
        const vendors = await IskoEatsAuth.api("/admin/vendors");
        savedVendors = vendors.map(function(vendor) {
            return Object.assign({}, vendor, { stall: vendor.stallName });
        });
        validateVendorRecords(savedVendors);
        renderVendors();
    })
    .catch(function(error) {
        alert(error.message);
    });