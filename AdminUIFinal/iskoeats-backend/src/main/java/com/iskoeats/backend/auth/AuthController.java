package com.iskoeats.backend.auth;

import com.iskoeats.backend.account.AccountResponse;
import com.iskoeats.backend.account.AccountService;
import jakarta.servlet.http.HttpServletResponse;
import java.util.Map;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Exposes the current session's CSRF token and authenticated account details.
@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AccountService accountService;

    // Use the account service to retrieve profiles for authenticated users.
    public AuthController(AccountService accountService) {
        this.accountService = accountService;
    }

    // Provide the CSRF token used by browser login and account-management requests.
    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken csrfToken) {
        return Map.of("token", csrfToken.getToken());
    }

    // Return the profile associated with the active login session.
    @GetMapping("/me")
    public AccountResponse currentAccount(Authentication authentication) {
        return AccountResponse.from(accountService.findByEmail(authentication.getName()));
    }
}
