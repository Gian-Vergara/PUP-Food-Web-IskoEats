
// NOTE: Code below is grouped by feature: navigation, student forms, student editing, then vendor editing.
// Account data is loaded and saved through the Java API; never store account passwords in the browser.

    // STUDENT / VENDOR MODE AND ADD-FORM OPEN/CLOSE

    const AddStudents = document.getElementById("Buttonforstudents");
    const Background = document.getElementById("background");
    const Cancel = document.getElementById("Cancel");
    const editVendorContainer = document.getElementById("editvendorcontainer");
    const addVendorContainer = document.getElementById("addvendorcontainer");


    // Students and Vendors toggle pill
    const Choice1 = document.getElementById("Choice1");
    const Choice2 = document.getElementById("Choice2");

    Choice1.addEventListener("click", function () {
        document.body.classList.remove("vendor-mode");
        AddStudents.textContent = "+ Add Customer";
        updatePendingCount();
    });

    Choice2.addEventListener("click", function () {
        document.body.classList.add("vendor-mode");
        AddStudents.textContent = "+ Add Vendor";
        updateVendorStatusCounts();
    });


    // Opening and Closing the Addstudent or customer login 
    AddStudents.addEventListener("click", function(){
        if (document.body.classList.contains("vendor-mode")) {
            addVendorPasswordRequirement.reset();
            resetPasswordVisibility(addvendorpassword, eyeviewvendor);
            addVendorContainer.classList.add("on");
        } else {
            customerPasswordRequirement.reset();
            resetPasswordVisibility(customerpassword, eyeview);
            Background.classList.add("is-open");
        }
    });

    Cancel.addEventListener("click", function(){
        Background.classList.remove("is-open");
        customerPasswordRequirement.reset();
        resetPasswordVisibility(customerpassword, eyeview);
    });


    
    
    
    // ADD STUDENT FORM, STORAGE, AND PENDING COUNTER

    const customername = document.getElementById("customername");
    const customeremail = document.getElementById("customeremail");
    const customerpassword = document.getElementById("customerpassword");
    const customerPasswordRequirement = createPasswordRequirement(
        customerpassword,
        document.getElementById("customerpasswordhelp"),
        true
    );
    const customerid = document.getElementById("customerid");

    const savecustomer = document.getElementById("savecustomer");
    const innerApprovalContainer = document.getElementById("innerapprovalcontainer");
    const pendingCounter = document.getElementById("s1");
    const approvedCounter = document.getElementById("s2");
    const savedStudents = [];

    function createStatusBadge(status) {
        const statusBadge = document.createElement("span");
        const statusClass = status.toLowerCase();
        statusBadge.classList.add(statusClass);
        statusBadge.textContent = status;

        const statusdot = document.createElement("span");
        statusdot.classList.add(statusClass + "-dot");
        statusBadge.prepend(statusdot);

        return statusBadge;
    }

    function createStudentRow(student, savedIndex) {
        const newcustomeruser = document.createElement("div");
        newcustomeruser.classList.add("customerinfo");
        if (savedIndex !== undefined) {
            newcustomeruser.dataset.savedStudentIndex = String(savedIndex);
        }
        newcustomeruser.dataset.accountId = String(student.accountId);

        const customernameinfo = document.createElement("span");
        customernameinfo.classList.add("Nameinfo");
        customernameinfo.textContent = student.name;

        const customeremailinfo = document.createElement("span");
        customeremailinfo.classList.add("Emailinfo");
        customeremailinfo.textContent = student.email;

        const customeridinfo = document.createElement("span");
        customeridinfo.classList.add("Idinfo");
        customeridinfo.textContent = student.id;

        const statusinfo = document.createElement("span");
        statusinfo.classList.add("statusinfo");
        statusinfo.appendChild(createStatusBadge(student.status || "Pending"));



        //this is the status container as a whole including those edit and delete
        const messageicon = document.createElement("i");
        messageicon.classList.add("fa-regular", "fa-paper-plane", "student-report");

        const editbutton = document.createElement("button");
        editbutton.type = "button";
        editbutton.classList.add("buttoncondition", "edit-student");
        editbutton.textContent = "Edit";

        // Create Delete button
        const deletebutton = document.createElement("button");
        deletebutton.type = "button";
        deletebutton.classList.add("buttoncondition", "delete-student");
        deletebutton.textContent = "Delete";

        newcustomeruser.append(
            customernameinfo,
            customeremailinfo,
            customeridinfo,
            statusinfo,
            messageicon,
            editbutton,
            deletebutton
        );

        return newcustomeruser;
    }


    // Count visible student statuses after loading, adding, or editing students.
    function updatePendingCount() {
        let pendingCount = 0;
        let approvedCount = 0;

        savedStudents.forEach(function(student) {
            const status = student.status || "Pending";
            if (status === "Pending") {
                pendingCount += 1;
            } else if (status === "Approved") {
                approvedCount += 1;
            }
        });

        pendingCounter.textContent = String(pendingCount);
        approvedCounter.textContent = String(approvedCount);
    }


    const initialStudentRow = innerApprovalContainer.querySelector("#customerinfo");
    if (initialStudentRow) {
        initialStudentRow.remove();
    }

    function toStudentRecord(account) {
        return Object.assign({}, account, {
            accountId: account.id,
            id: account.studentNumber
        });
    }

    function renderStudentRows() {
        innerApprovalContainer.querySelectorAll(".customerinfo").forEach(function(row) {
            row.remove();
        });
        savedStudents.forEach(function(student, index) {
            if (student.status !== "Approved") {
                innerApprovalContainer.appendChild(createStudentRow(student, index));
            }
        });
        updatePendingCount();
    }

    savecustomer.addEventListener("click", async function(){

        const name = customername.value.trim();
        const email = customeremail.value.trim();
        const id = customerid.value.trim();


        if (!name || !email || !id) {
            alert("Please fill out all fields!");
            return;
        }

        if (!customerPasswordRequirement.validate()) {
            customerpassword.focus();
            return;
        }

    try {
        const account = await IskoEatsAuth.api("/admin/customers", {
            method: "POST",
            body: {
                name: name,
                email: email,
                password: customerpassword.value,
                studentNumber: id
            }
        });
        savedStudents.unshift(toStudentRecord(account));
        renderStudentRows();
    } catch (error) {
        alert(error.message);
        return;
    }


    customername.value = "";
    customeremail.value = "";
    customerPasswordRequirement.reset();
    resetPasswordVisibility(customerpassword, eyeview);
    customerid.value = "";

    Background.classList.remove("is-open");
    });

    



    
    
    
    // EDIT STUDENT FORM: OPEN, CANCEL, AND SAVE

    const Cancel2 = document.getElementById("Cancel2");
    const editStudentContainer = document.getElementById("editstudentcontainer");
    const studentStatus = editStudentContainer.querySelector("#editstatus");
    const editCustomerSave = editStudentContainer.querySelector("#saveeditcustomer"); // Save button for the saveeditcustomer handler.
    const editStudentPassword = editStudentContainer.querySelector("#editstudentpassword");
    const editStudentPasswordRequirement = createPasswordRequirement(
        editStudentPassword,
        document.getElementById("editstudentpasswordhelp"),
        false
    );
    updatePendingCount();

    let editingStudentRow = null;



    // Edit the student info
    innerApprovalContainer.addEventListener("click", function(event){

        // this is for when we add new student the other buttons will be functional
        if (!(event.target instanceof Element)) {
            return;
        }

        const editButton = event.target.closest("#edit, .edit-student");
        if (!editButton) {
            return;
        }

        const studentinnercontainerinfo = editButton.closest("#customerinfo, .customerinfo");
        if (!studentinnercontainerinfo) {
            return;
        }

        editingStudentRow = studentinnercontainerinfo;
        editStudentPasswordRequirement.reset();
        resetPasswordVisibility(editStudentPassword, editStudentPasswordEye);

        // opening the edit button
        editStudentContainer.classList.add("open");

        // displaying the student information when we click the edit button
        editStudentContainer.querySelector("#editFullname").value =
            studentinnercontainerinfo.querySelector("#Nameinfo, .Nameinfo").textContent.trim();

        editStudentContainer.querySelector("#studentemailinfo").value =
            studentinnercontainerinfo.querySelector("#Emailinfo, .Emailinfo").textContent.trim();

        editStudentContainer.querySelector("#studentid").value =
            studentinnercontainerinfo.querySelector("#Idinfo, .Idinfo").textContent.trim();

        studentStatus.value =
            studentinnercontainerinfo.querySelector(".statusinfo > span").textContent.trim();

    });

    Cancel2.addEventListener("click", function(){
        editStudentContainer.classList.remove("open");
        editingStudentRow = null;
        editStudentPasswordRequirement.reset();
        resetPasswordVisibility(editStudentPassword, editStudentPasswordEye);
    });



    // Save the edited customer details and close the edit modal.
    editCustomerSave.addEventListener("click", async function(){
        const name = editStudentContainer.querySelector("#editFullname").value.trim();
        const email = editStudentContainer.querySelector("#studentemailinfo").value.trim();
        const id = editStudentContainer.querySelector("#studentid").value.trim();

        if (!name || !email || !id) {
            alert("Please fill out all fields!");
            return;
        }

        if (!editingStudentRow) {
            alert("Select a student to edit first.");
            return;
        }

        if (!editStudentPasswordRequirement.validate()) {
            editStudentPassword.focus();
            return;
        }

        const savedIndex = editingStudentRow.dataset.savedStudentIndex;

        if (savedIndex === undefined) {
            throw new Error("The edited student row is not linked to saved data.");
        }

        const index = Number(savedIndex);
        if (!Number.isInteger(index) || index < 0 || index >= savedStudents.length) {
            throw new RangeError("The saved student row no longer matches its stored record.");
        }

        try {
            const updatedStudent = await IskoEatsAuth.api(
                "/admin/customers/" + encodeURIComponent(editingStudentRow.dataset.accountId),
                {
                    method: "PUT",
                    body: {
                        name: name,
                        email: email,
                        studentNumber: id,
                        status: studentStatus.value,
                        password: editStudentPassword.value
                    }
                }
            );
            savedStudents[index] = toStudentRecord(updatedStudent);
        } catch (error) {
            alert(error.message);
            return;
        }

        if (savedStudents[index].status === "Approved") {
            editingStudentRow.remove();
        } else {
            editingStudentRow.querySelector(".statusinfo").replaceChildren(
                createStatusBadge(savedStudents[index].status)
            );
        }

        updatePendingCount();
        editStudentContainer.classList.remove("open");
        editingStudentRow = null;
        editStudentPasswordRequirement.reset();
        resetPasswordVisibility(editStudentPassword, editStudentPasswordEye);
    });








    
    // ===== VENDOR STATUS: ADD, EDIT, AND DISPLAY =====
    // Vendor status handlers are grouped here so they are easy to find.
    const vendorList = document.getElementById("innervendorcontainer");
    const vendorTemplate = vendorList.querySelector(".vendor-row");
    const vendorDocumentsModal = document.getElementById("vendor-documents-modal");
    const vendorDocumentsName = vendorDocumentsModal.querySelector("#vendorname");
    const closeVendorDocumentsButton = vendorDocumentsModal.querySelector(".document-modal-close");
    const editVendorForm = editVendorContainer.querySelector("#innereditvendorcontainer");
    const editVendorStatus = editVendorForm.querySelector("#editvendorstatus");
    const editVendorVerification = editVendorForm.querySelector("#editvendorverification");
    const addVendorStatus = document.getElementById("addvendorstatus");
    const addVendorVerification = document.getElementById("addvendorverification");
    const addvendorpassword = document.getElementById("addvendorpassword");
    const addVendorPasswordRequirement = createPasswordRequirement(
        addvendorpassword,
        document.getElementById("addvendorpasswordhelp"),
        true
    );
    const editVendorPassword = editVendorForm.querySelector("#editvendorpassword");
    const editVendorPasswordRequirement = createPasswordRequirement(
        editVendorPassword,
        document.getElementById("editvendorpasswordhelp"),
        false
    );
    let editingVendorRow = null;
    let documentModalTrigger = null;

    function closeVendorDocumentsModal() {
        vendorDocumentsModal.classList.remove("is-open");
        vendorDocumentsModal.setAttribute("aria-hidden", "true");
        if (documentModalTrigger && document.contains(documentModalTrigger)) {
            documentModalTrigger.focus();
        }
        documentModalTrigger = null;
    }

    closeVendorDocumentsButton.addEventListener("click", closeVendorDocumentsModal);
    vendorDocumentsModal.addEventListener("click", function(event) {
        if (event.target === vendorDocumentsModal) {
            closeVendorDocumentsModal();
        }
    });
    document.addEventListener("keydown", function(event) {
        if (event.key === "Escape" && vendorDocumentsModal.classList.contains("is-open")) {
            closeVendorDocumentsModal();
        }
    });

    function setVendorStatuses(row, accountStatus, verificationStatus) {
        row.querySelectorAll(".vendor-account-status [data-status]").forEach(function(badge) {
            badge.style.display = badge.dataset.status === accountStatus ? "flex" : "none";
        });
        row.querySelectorAll(".vendor-verification-status [data-status]").forEach(function(badge) {
            badge.style.display = badge.dataset.status === verificationStatus ? "flex" : "none";
        });
    }

    function getVendorStatus(row, selector) {
        const badges = row.querySelectorAll(selector + " [data-status]");
        let visibleBadge = null;
        badges.forEach(function(badge) {
            if (badge.style.display !== "none") {
                visibleBadge = badge;
            }
        });
        return visibleBadge ? visibleBadge.dataset.status : "";
    }

    function createVendorRow(vendor, savedIndex) {
        const row = vendorTemplate.cloneNode(true);
        if (savedIndex !== undefined) {
            row.dataset.savedVendorIndex = String(savedIndex);
        }
        row.dataset.accountId = String(vendor.accountId);
        row.querySelector(".vendor-owner").textContent = vendor.name;
        row.querySelector(".vendor-email").textContent = vendor.email;
        row.querySelector(".vendor-stall").textContent = vendor.stall;
        row.querySelector("#documents").classList.add("vendor-documents");
        row.querySelector("#edit2").classList.add("edit-vendor");
        row.querySelector("#delete2").classList.add("vendor-delete");
        row.querySelectorAll("[id]").forEach(function(element) {
            element.removeAttribute("id");
        });
        setVendorStatuses(row, vendor.status, vendor.verification);
        return row;
    }

    const savedVendors = [];

    function toVendorRecord(account) {
        return Object.assign({}, account, {
            accountId: account.id,
            stall: account.stallName
        });
    }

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

    validateVendorRecords(savedVendors);

    function updateVendorStatusCounts() {
        let pendingCount = 0;
        let approvedVerifiedCount = 0;

        savedVendors.forEach(function(vendor) {
            if (vendor.status === "Pending") {
                pendingCount += 1;
            }
            if (vendor.status === "Approved" && vendor.verification === "verified") {
                approvedVerifiedCount += 1;
            }
        });

        if (document.body.classList.contains("vendor-mode")) {
            pendingCounter.textContent = String(pendingCount);
        }
        document.getElementById("s3").textContent = String(approvedVerifiedCount);
    }

    function renderVendorRows() {
        vendorList.querySelectorAll(".vendor-row").forEach(function(row) {
            row.remove();
        });
        savedVendors.forEach(function(vendor, index) {
            // Approved and verified vendors are managed in Remove Vendors.
            if (vendor.status === "Approved" && vendor.verification === "verified") {
                return;
            }

            vendorList.appendChild(createVendorRow(vendor, index));
        });
        updateVendorStatusCounts();
    }

    renderVendorRows();

    vendorList.addEventListener("click", function(event) {
        if (!(event.target instanceof Element)) {
            return;
        }

        const documentsButton = event.target.closest("#documents, .vendor-documents");
        if (documentsButton) {
            const selectedVendorRow = documentsButton.closest(".vendor-row");
            if (!selectedVendorRow) {
                return;
            }

            vendorDocumentsName.textContent =
                selectedVendorRow.querySelector(".vendor-owner").textContent.trim();
            documentModalTrigger = documentsButton;
            vendorDocumentsModal.classList.add("is-open");
            vendorDocumentsModal.setAttribute("aria-hidden", "false");
            closeVendorDocumentsButton.focus();
            return;
        }

        const editButton = event.target.closest("#edit2, .edit-vendor");
        if (!editButton) {
            return;
        }

        editingVendorRow = editButton.closest(".vendor-row");
        if (!editingVendorRow) {
            return;
        }

        editVendorPasswordRequirement.reset();
        resetPasswordVisibility(editVendorPassword, editVendorPasswordEye);
        editVendorForm.querySelector("#editvendorname").value =
            editingVendorRow.querySelector(".vendor-owner").textContent.trim();
        editVendorForm.querySelector("#editvendoremail").value =
            editingVendorRow.querySelector(".vendor-email").textContent.trim();
        editVendorForm.querySelector("#editvendorstallname").value =
            editingVendorRow.querySelector(".vendor-stall").textContent.trim();
        editVendorStatus.value = getVendorStatus(editingVendorRow, ".vendor-account-status");
        editVendorVerification.value = getVendorStatus(
            editingVendorRow,
            ".vendor-verification-status"
        );
        editVendorContainer.classList.add("on");
    });

    // Save edits to the selected vendor row, including both status values.
    editVendorForm.querySelector("#Save").addEventListener("click", async function() {
        if (!editingVendorRow) {
            alert("Select a vendor to edit first.");
            return;
        }

        const name = editVendorForm.querySelector("#editvendorname").value.trim();
        const email = editVendorForm.querySelector("#editvendoremail").value.trim();
        const stall = editVendorForm.querySelector("#editvendorstallname").value.trim();
        if (!name || !email || !stall) {
            alert("Please fill out all vendor fields!");
            return;
        }

        if (!editVendorPasswordRequirement.validate()) {
            editVendorPassword.focus();
            return;
        }

        const savedIndex = editingVendorRow.dataset.savedVendorIndex;
        if (savedIndex !== undefined) {
            const index = Number(savedIndex);
            if (!Number.isInteger(index) || index < 0 || index >= savedVendors.length) {
                throw new RangeError("The saved vendor row no longer matches its stored record.");
            }

            try {
                const updatedVendor = await IskoEatsAuth.api(
                    "/admin/vendors/" + encodeURIComponent(editingVendorRow.dataset.accountId),
                    {
                        method: "PUT",
                        body: {
                            name: name,
                            email: email,
                            stallName: stall,
                            status: editVendorStatus.value,
                            verification: editVendorVerification.value,
                            password: editVendorPassword.value
                        }
                    }
                );
                savedVendors[index] = toVendorRecord(updatedVendor);
            } catch (error) {
                alert(error.message);
                return;
            }
        }

        editingVendorRow = null;
        editVendorContainer.classList.remove("on");
        editVendorPasswordRequirement.reset();
        resetPasswordVisibility(editVendorPassword, editVendorPasswordEye);
        renderVendorRows();
    });

    editVendorForm.querySelector("#Cancel3").addEventListener("click", function() {
        editingVendorRow = null;
        editVendorContainer.classList.remove("on");
        editVendorPasswordRequirement.reset();
        resetPasswordVisibility(editVendorPassword, editVendorPasswordEye);
    });

    // Add a row using the same status badges and layout as the sample vendor.
    document.getElementById("Saveaddvendor").addEventListener("click", async function() {
        const name = document.getElementById("addvendorname").value.trim();
        const email = document.getElementById("addvendoremail").value.trim();
        const stall = document.getElementById("addvendorstallname").value.trim();
        if (!name || !email || !stall) {
            alert("Please fill out all vendor fields!");
            return;
        }

        if (!addVendorPasswordRequirement.validate()) {
            addvendorpassword.focus();
            return;
        }

        let account;
        try {
            account = await IskoEatsAuth.api("/admin/vendors", {
                method: "POST",
                body: {
                    name: name,
                    email: email,
                    password: addvendorpassword.value,
                    stallName: stall,
                    status: addVendorStatus.value,
                    verification: addVendorVerification.value
                }
            });
        } catch (error) {
            alert(error.message);
            return;
        }
        savedVendors.unshift(toVendorRecord(account));
        renderVendorRows();
        document.getElementById("addvendorname").value = "";
        document.getElementById("addvendoremail").value = "";
        addVendorPasswordRequirement.reset();
        resetPasswordVisibility(addvendorpassword, eyeviewvendor);
        document.getElementById("addvendorstallname").value = "";
        addVendorStatus.value = "Pending";
        addVendorVerification.value = "verified";
        addVendorContainer.classList.remove("on");
    });

    document.getElementById("Canceladdvendor").addEventListener("click", function() {
        addVendorContainer.classList.remove("on");
        addVendorPasswordRequirement.reset();
        resetPasswordVisibility(addvendorpassword, eyeviewvendor);
    });

    async function loadAccountsFromDatabase() {
        try {
            const results = await Promise.all([
                IskoEatsAuth.api("/admin/customers"),
                IskoEatsAuth.api("/admin/vendors")
            ]);
            savedStudents.splice(
                0,
                savedStudents.length,
                ...results[0].map(toStudentRecord)
            );
            savedVendors.splice(
                0,
                savedVendors.length,
                ...results[1].map(toVendorRecord)
            );
            renderStudentRows();
            renderVendorRows();
        } catch (error) {
            alert(error.message);
        }
    }

    IskoEatsAuth.requireRole("ADMIN")
        .then(function(account) {
            if (account) {
                document.getElementById("AnotherText").textContent = account.name;
                document.getElementById("Logoutbtn").addEventListener("click", function() {
                    IskoEatsAuth.logout().catch(function(error) {
                        alert(error.message);
                    });
                });
                return loadAccountsFromDatabase();
            }
        })
        .catch(function(error) {
            alert(error.message);
        });







    


    // EYE VIEW IN PASSWORD FOR CUSTOMER SO THAT THEY I CAN SEE THE PASSWORD

    const eyeview = document.getElementById("eyeview");
    const password = document.getElementById("customerpassword");


    eyeview.addEventListener("click", () => {
        if (password.type === "password"){
            password.type = "text";
            eyeview.classList.replace("fa-eye-slash", "fa-eye");
        } else {
            password.type = "password";
            eyeview.classList.replace("fa-eye", "fa-eye-slash");
            }   
    });

    // EYE VIEW FOR VENDOR PASSWORD 

    const eyeviewvendor = document.getElementById("eyeviewvendor");
    eyeviewvendor.addEventListener("click", () => {
            if(addvendorpassword.type === "password"){
                addvendorpassword.type = "text";
                eyeviewvendor.classList.replace("fa-eye-slash"  , "fa-eye" );
            } else {
                addvendorpassword.type = "password";
                eyeviewvendor.classList.replace( "fa-eye", "fa-eye-slash");
            }
    });

    const editStudentPasswordEye = document.getElementById("eyevieweditstudent");
    const editVendorPasswordEye = document.getElementById("eyevieweditvendor");

    function togglePasswordVisibility(input, eye) {
        const isVisible = input.type === "password";
        input.type = isVisible ? "text" : "password";
        eye.classList.toggle("fa-eye", isVisible);
        eye.classList.toggle("fa-eye-slash", !isVisible);
        eye.setAttribute("aria-label", isVisible ? "Hide password" : "Show password");
        eye.setAttribute("aria-pressed", String(isVisible));
    }

    function resetPasswordVisibility(input, eye) {
        input.type = "password";
        eye.classList.remove("fa-eye");
        eye.classList.add("fa-eye-slash");
        eye.setAttribute("aria-label", "Show password");
        eye.setAttribute("aria-pressed", "false");
    }

    editStudentPasswordEye.addEventListener("click", function() {
        togglePasswordVisibility(editStudentPassword, editStudentPasswordEye);
    });

    editVendorPasswordEye.addEventListener("click", function() {
        togglePasswordVisibility(editVendorPassword, editVendorPasswordEye);
    });

    [editStudentPasswordEye, editVendorPasswordEye].forEach(function(eye) {
        eye.addEventListener("keydown", function(event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                togglePasswordVisibility(
                    eye === editStudentPasswordEye ? editStudentPassword : editVendorPassword,
                    eye
                );
            }
        });
    });


    // Claude code, animation for sidebar contents

    document.querySelectorAll('#sidebarcontents a').forEach(link => {
    link.addEventListener('click', e => {
        const box = link.querySelector('.side-options');
        const rect = box.getBoundingClientRect();

        const dot = document.createElement('span');
        dot.className = 'ripple';
        dot.style.left = (e.clientX - rect.left - 10) + 'px';
        dot.style.top  = (e.clientY - rect.top - 10) + 'px';

        box.appendChild(dot);
        setTimeout(() => dot.remove(), 600);
    });
});





// THis is for the message we see for that paperplane for vendor and customer containe at the admin panel


const block = document.getElementById("block");
const innerblock = document.getElementById("innerblock");
const Form = document.getElementById("Form");
const scrap = document.getElementById("scrap");
const send = document.getElementById("send");

document.addEventListener("click", function(event){
    if (!(event.target instanceof Element)) {
        return;
    }

    if (event.target.closest(".vendor-report, .student-report")) {
        block.classList.add("pop");
    }
});

scrap.addEventListener("click", function(){
    block.classList.remove("pop");
});

send.addEventListener("click", function(){
    block.classList.remove("pop");
});

block.addEventListener("click", function(event){
    if (event.target === block) {
        block.classList.remove("pop");
    }
});




