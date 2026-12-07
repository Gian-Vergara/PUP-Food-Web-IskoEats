package com.iskoeats.backend.account;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Validates a vendor's requested stall-name change.
public record UpdateVendorStallRequest(@NotBlank @Size(max = 120) String stallName) {}
