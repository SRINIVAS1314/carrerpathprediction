package com.smartcareer.dto;

import jakarta.validation.constraints.NotBlank;

public record AdminLoginRequest(
        @NotBlank(message = "Admin username is required")
        String username,
        @NotBlank(message = "Password is required")
        String password
) {}
