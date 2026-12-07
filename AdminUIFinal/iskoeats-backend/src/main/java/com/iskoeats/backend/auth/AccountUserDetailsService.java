package com.iskoeats.backend.auth;

import com.iskoeats.backend.account.UserAccount;
import com.iskoeats.backend.account.UserAccountRepository;
import java.util.Locale;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

// Loads persisted account credentials and role status for Spring Security authentication.
@Service
public class AccountUserDetailsService implements UserDetailsService {
    private final UserAccountRepository accounts;

    // Use the account repository to load login credentials.
    public AccountUserDetailsService(UserAccountRepository accounts) {
        this.accounts = accounts;
    }

    // Find an account by case-insensitive email and map it to Spring Security user details.
    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        UserAccount account =
                accounts.findByEmailIgnoreCase(email.trim().toLowerCase(Locale.ROOT))
                        .orElseThrow(
                                () ->
                                        new UsernameNotFoundException(
                                                "No account matches the supplied credentials."));
        return User.withUsername(account.getEmail())
                .password(account.getPasswordHash())
                .roles(account.getRole().name())
                .disabled("Rejected".equalsIgnoreCase(account.getStatus()))
                .build();
    }
}
