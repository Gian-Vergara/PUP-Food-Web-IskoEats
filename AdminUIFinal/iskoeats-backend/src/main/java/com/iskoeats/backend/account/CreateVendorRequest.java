package com.iskoeats.backend.account;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Validates the profile, login credentials, stall, status, and verification for a new vendor.
public record CreateVendorRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank @Email @Size(max = 190) String email,
        @NotBlank @Size(min = 8, max = 72) @Pattern(regexp = "^(?=.*\\d)(?=.*[^A-Za-z0-9\\s]).+$")
                String password,
        @NotBlank @Size(max = 120) String stallName,
        @NotBlank @Pattern(regexp = "Pending|Approved|Rejected") String status,
        @NotBlank @Pattern(regexp = "verified|notverified") String verification) {}
