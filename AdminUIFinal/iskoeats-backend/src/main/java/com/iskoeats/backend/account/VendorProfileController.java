package com.iskoeats.backend.account;

import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Lets the signed-in vendor update the stall name shown in the vendor interface.
@RestController
@RequestMapping("/api/vendor")
public class VendorProfileController {
    private final UserAccountRepository accounts;

    // Use the account repository to locate and save the current vendor.
    public VendorProfileController(UserAccountRepository accounts) {
        this.accounts = accounts;
    }

    // Save a validated stall-name change for the authenticated vendor.
    @PutMapping("/profile")
    public AccountResponse updateProfile(
            Authentication authentication, @Valid @RequestBody UpdateVendorStallRequest request) {
        UserAccount account =
                accounts.findByEmailIgnoreCase(authentication.getName())
                        .orElseThrow(
                                () ->
                                        new IllegalStateException(
                                                "Authenticated vendor account was not found."));
        account.updateStallName(request.stallName().trim());
        return AccountResponse.from(accounts.save(account));
    }
}
