package com.iskoeats.backend.auth;

import com.iskoeats.backend.account.UserAccountRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

// Expires sessions when their account is deleted or marked as rejected.
public class AccountSessionValidationFilter extends OncePerRequestFilter {
    private final UserAccountRepository accounts;

    // Keep the account repository available for checking authenticated sessions.
    public AccountSessionValidationFilter(UserAccountRepository accounts) {
        this.accounts = accounts;
    }

    // Invalidate stale or rejected account sessions before the request reaches its handler.
    @Override
    protected void doFilterInternal(
            HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null
                && authentication.isAuthenticated()
                && !(authentication instanceof AnonymousAuthenticationToken)
                && accounts.findByEmailIgnoreCase(authentication.getName())
                        .filter(account -> !"Rejected".equalsIgnoreCase(account.getStatus()))
                        .isEmpty()) {
            SecurityContextHolder.clearContext();
            var session = request.getSession(false);
            if (session != null) {
                session.invalidate();
            }
        }

        filterChain.doFilter(request, response);
    }
}
