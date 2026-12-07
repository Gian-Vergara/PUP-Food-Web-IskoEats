package com.iskoeats.backend.auth;

import com.iskoeats.backend.account.AccountRole;
import com.iskoeats.backend.account.UserAccount;
import com.iskoeats.backend.account.UserAccountRepository;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

// Creates the first administrator from environment settings when no matching account exists.
@Component
public class AdminAccountSeeder implements ApplicationRunner {
    private final UserAccountRepository accounts;
    private final PasswordEncoder passwordEncoder;
    private final String name;
    private final String email;
    private final String password;

    // Capture configured admin details and the dependencies needed to store the account.
    public AdminAccountSeeder(
            UserAccountRepository accounts,
            PasswordEncoder passwordEncoder,
            @Value("${iskoeats.admin.name}") String name,
            @Value("${iskoeats.admin.email}") String email,
            @Value("${iskoeats.admin.password}") String password) {
        this.accounts = accounts;
        this.passwordEncoder = passwordEncoder;
        this.name = name;
        this.email = email;
        this.password = password;
    }

    // Validate bootstrap settings and safely insert the initial admin account when needed.
    @Override
    public void run(ApplicationArguments args) {
        if (email.isBlank() && password.isBlank()) {
            return;
        }
        if (email.isBlank() || password.isBlank()) {
            throw new IllegalStateException(
                    "Set both ISKOEATS_ADMIN_EMAIL and ISKOEATS_ADMIN_PASSWORD to bootstrap the admin account.");
        }
        if (password.length() < 8
                || password.length() > 72
                || !password.matches("^(?=.*\\d)(?=.*[^A-Za-z0-9\\s]).+$")) {
            throw new IllegalStateException(
                    "The admin password must be 8-72 characters and include a number and a special character.");
        }

        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        var existing = accounts.findByEmailIgnoreCase(normalizedEmail);
        if (existing.isPresent()) {
            if (existing.get().getRole() != AccountRole.ADMIN) {
                throw new IllegalStateException(
                        "The configured admin email is already used by a non-admin account.");
            }
            return;
        }

        accounts.save(
                new UserAccount(
                        name.trim(),
                        normalizedEmail,
                        passwordEncoder.encode(password),
                        AccountRole.ADMIN,
                        null,
                        null,
                        "Approved",
                        null));
    }
}
