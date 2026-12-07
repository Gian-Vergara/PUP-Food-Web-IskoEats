package com.iskoeats.backend.account;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Validates the profile, login credentials, and student number for a new customer.
public record CreateCustomerRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank @Email @Size(max = 190) String email,
        @NotBlank @Size(min = 8, max = 72) @Pattern(regexp = "^(?=.*\\d)(?=.*[^A-Za-z0-9\\s]).+$")
                String password,
        @NotBlank @Size(max = 50) String studentNumber) {}
