package com.iskoeats.backend.account;

import java.time.Instant;

// Defines the public account fields returned to the frontend, excluding password hashes.
public record AccountResponse(
        Long id,
        String name,
        String email,
        String role,
        String studentNumber,
        String stallName,
        String status,
        String verification,
        Instant createdAt) {
    // Convert a database account to the safe response shape used by API endpoints.
    public static AccountResponse from(UserAccount account) {
        return new AccountResponse(
                account.getId(),
                account.getName(),
                account.getEmail(),
                account.getRole().name(),
                account.getStudentNumber(),
                account.getStallName(),
                account.getStatus(),
                account.getVerification(),
                account.getCreatedAt());
    }
}
