package com.iskoeats.backend.account;

import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

// Applies account business rules before account records are stored or returned.
@Service
public class AccountService {
    private final UserAccountRepository accounts;
    private final PasswordEncoder passwordEncoder;

    // Coordinate account persistence and password hashing.
    public AccountService(UserAccountRepository accounts, PasswordEncoder passwordEncoder) {
        this.accounts = accounts;
        this.passwordEncoder = passwordEncoder;
    }

    // Return accounts for one role, newest first, without exposing password hashes.
    @Transactional(readOnly = true)
    public List<AccountResponse> list(AccountRole role) {
        return accounts.findAllByRoleOrderByCreatedAtDesc(role).stream()
                .map(AccountResponse::from)
                .toList();
    }

    // Approve legacy customer records once the application starts.
    @Transactional
    public void approveExistingCustomers() {
        List<UserAccount> customersToApprove =
                accounts.findAllByRoleOrderByCreatedAtDesc(AccountRole.CUSTOMER).stream()
                        .filter(customer -> !"Approved".equals(customer.getStatus()))
                        .toList();

        customersToApprove.forEach(
                customer ->
                        customer.updateCustomer(
                                customer.getName(),
                                customer.getEmail(),
                                customer.getStudentNumber(),
                                "Approved",
                                null));
        if (!customersToApprove.isEmpty()) {
            accounts.saveAll(customersToApprove);
        }
    }

    // Find an authenticated account using its normalized email address.
    @Transactional(readOnly = true)
    public UserAccount findByEmail(String email) {
        return accounts.findByEmailIgnoreCase(normalizeEmail(email))
                .orElseThrow(() -> new IllegalStateException("Authenticated account was not found."));
    }

    // Validate uniqueness, hash the password, and create an approved customer account.
    @Transactional
    public AccountResponse createCustomer(CreateCustomerRequest request) {
        ensureEmailAvailable(request.email(), null);
        if (accounts.existsByStudentNumber(request.studentNumber().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That student number is already in use.");
        }

        UserAccount account =
                new UserAccount(
                        request.name().trim(),
                        normalizeEmail(request.email()),
                        passwordEncoder.encode(request.password()),
                        AccountRole.CUSTOMER,
                        request.studentNumber().trim(),
                        null,
                        "Approved",
                        null);
        return AccountResponse.from(accounts.save(account));
    }

    // Validate the email, hash the password, and create the vendor account.
    @Transactional
    public AccountResponse createVendor(CreateVendorRequest request) {
        ensureEmailAvailable(request.email(), null);
        UserAccount account =
                new UserAccount(
                        request.name().trim(),
                        normalizeEmail(request.email()),
                        passwordEncoder.encode(request.password()),
                        AccountRole.VENDOR,
                        null,
                        request.stallName().trim(),
                        request.status(),
                        request.verification());
        return AccountResponse.from(accounts.save(account));
    }

    // Update customer details while preserving the password when no replacement is supplied.
    @Transactional
    public AccountResponse updateCustomer(Long id, UpdateCustomerRequest request) {
        UserAccount account = findAccount(id, AccountRole.CUSTOMER);
        ensureEmailAvailable(request.email(), id);
        String studentNumber = request.studentNumber().trim();
        if (accounts.existsByStudentNumberAndIdNot(studentNumber, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That student number is already in use.");
        }
        account.updateCustomer(
                request.name().trim(),
                normalizeEmail(request.email()),
                studentNumber,
                request.status(),
                encodeOptionalPassword(request.password()));
        return AccountResponse.from(accounts.save(account));
    }

    // Update vendor details while preserving the password when no replacement is supplied.
    @Transactional
    public AccountResponse updateVendor(Long id, UpdateVendorRequest request) {
        UserAccount account = findAccount(id, AccountRole.VENDOR);
        ensureEmailAvailable(request.email(), id);
        account.updateVendor(
                request.name().trim(),
                normalizeEmail(request.email()),
                request.stallName().trim(),
                request.status(),
                request.verification(),
                encodeOptionalPassword(request.password()));
        return AccountResponse.from(accounts.save(account));
    }

    // Delete an account only when its stored role matches the requested role.
    @Transactional
    public void delete(Long id, AccountRole role) {
        accounts.delete(findAccount(id, role));
    }

    // Find an account by ID and treat a role mismatch the same as a missing record.
    private UserAccount findAccount(Long id, AccountRole role) {
        UserAccount account =
                accounts.findById(id)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Account was not found."));
        if (account.getRole() != role) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Account was not found.");
        }
        return account;
    }

    // Reject an email address already assigned to another account.
    private void ensureEmailAvailable(String email, Long exceptId) {
        String normalizedEmail = normalizeEmail(email);
        boolean alreadyUsed =
                exceptId == null
                        ? accounts.findByEmailIgnoreCase(normalizedEmail).isPresent()
                        : accounts.existsByEmailIgnoreCaseAndIdNot(normalizedEmail, exceptId);
        if (alreadyUsed) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That email is already in use.");
        }
    }

    // Hash a provided replacement password, or leave it unchanged when blank.
    private String encodeOptionalPassword(String password) {
        return password == null || password.isBlank() ? null : passwordEncoder.encode(password);
    }

    // Trim and lowercase an email before database lookup or storage.
    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
