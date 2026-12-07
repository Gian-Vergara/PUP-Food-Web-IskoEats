package com.iskoeats.backend.account;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Validates editable vendor details and an optional replacement password.
public record UpdateVendorRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank @Email @Size(max = 190) String email,
        @NotBlank @Size(max = 120) String stallName,
        @NotBlank @Pattern(regexp = "Pending|Approved|Rejected") String status,
        @NotBlank @Pattern(regexp = "verified|notverified") String verification,
        @Size(max = 72) @Pattern(regexp = "^$|^(?=.{8,72}$)(?=.*\\d)(?=.*[^A-Za-z0-9\\s]).+$")
                String password) {}
