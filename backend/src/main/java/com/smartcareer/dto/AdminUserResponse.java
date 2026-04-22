package com.smartcareer.dto;

import java.time.Instant;

public record AdminUserResponse(
        Long id,
        String name,
        String email,
        String branch,
        Instant dateJoined
) {}
