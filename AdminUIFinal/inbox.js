IskoEatsAuth.requireRole("ADMIN").catch(function(error) {
    alert(error.message);
});

document.querySelectorAll("#sidebarcontents a").forEach(function (link) {
    link.addEventListener("click", function (event) {
        const box = link.querySelector(".side-options");
        const rect = box.getBoundingClientRect();
        const ripple = document.createElement("span");

        ripple.className = "ripple";
        ripple.style.left = event.clientX - rect.left - 10 + "px";
        ripple.style.top = event.clientY - rect.top - 10 + "px";
        box.appendChild(ripple);

        window.setTimeout(function () {
            ripple.remove();
        }, 600);
    });
});