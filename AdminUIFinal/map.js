IskoEatsAuth.requireRole("ADMIN")
    .then(function(account) {
        if (account) {
            document.getElementById("AnotherText").textContent = account.name;
        }
    })
    .catch(function(error) {
        alert(error.message);
    });

document.getElementById("Logoutbtn").addEventListener("click", function() {
    IskoEatsAuth.logout().catch(function(error) {
        alert(error.message);
    });
});
