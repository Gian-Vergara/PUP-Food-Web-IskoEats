package com.iskoeats.backend.account;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// Provides admin-only API endpoints for managing customer and vendor accounts.
@RestController
@RequestMapping("/api/admin")
public class AdminAccountController {
    private final AccountService accountService;

    // Use the account service for all administrator account operations.
    public AdminAccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    // List saved customer accounts for the admin panel.
    @GetMapping("/customers")
    public List<AccountResponse> customers() {
        return accountService.list(AccountRole.CUSTOMER);
    }

    // Create a customer account after validating the submitted details.
    @PostMapping("/customers")
    @ResponseStatus(HttpStatus.CREATED)
    public AccountResponse createCustomer(@Valid @RequestBody CreateCustomerRequest request) {
        return accountService.createCustomer(request);
    }

    // Update an existing customer's profile, status, or password.
    @PutMapping("/customers/{id}")
    public AccountResponse updateCustomer(
            @PathVariable Long id, @Valid @RequestBody UpdateCustomerRequest request) {
        return accountService.updateCustomer(id, request);
    }

    // Permanently remove a customer account.
    @DeleteMapping("/customers/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCustomer(@PathVariable Long id) {
        accountService.delete(id, AccountRole.CUSTOMER);
    }

    // List saved vendor accounts for the admin panel.
    @GetMapping("/vendors")
    public List<AccountResponse> vendors() {
        return accountService.list(AccountRole.VENDOR);
    }

    // Create a vendor account after validating its profile and stall details.
    @PostMapping("/vendors")
    @ResponseStatus(HttpStatus.CREATED)
    public AccountResponse createVendor(@Valid @RequestBody CreateVendorRequest request) {
        return accountService.createVendor(request);
    }

    // Update an existing vendor's profile, status, verification, or password.
    @PutMapping("/vendors/{id}")
    public AccountResponse updateVendor(
            @PathVariable Long id, @Valid @RequestBody UpdateVendorRequest request) {
        return accountService.updateVendor(id, request);
    }

    // Permanently remove a vendor account.
    @DeleteMapping("/vendors/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteVendor(@PathVariable Long id) {
        accountService.delete(id, AccountRole.VENDOR);
    }
}
