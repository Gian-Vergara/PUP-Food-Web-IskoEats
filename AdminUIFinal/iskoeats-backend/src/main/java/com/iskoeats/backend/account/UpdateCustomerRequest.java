package com.iskoeats.backend.account;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Validates editable customer details and an optional replacement password.
public record UpdateCustomerRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank @Email @Size(max = 190) String email,
        @NotBlank @Size(max = 50) String studentNumber,
        @NotBlank @Pattern(regexp = "Pending|Approved|Rejected") String status,
        @Size(max = 72) @Pattern(regexp = "^$|^(?=.{8,72}$)(?=.*\\d)(?=.*[^A-Za-z0-9\\s]).+$")
                String password) {}
