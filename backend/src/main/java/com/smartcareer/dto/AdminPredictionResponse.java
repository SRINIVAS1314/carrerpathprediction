package com.smartcareer.dto;

import java.time.Instant;

public record AdminPredictionResponse(
        Long resultId,
        Long userId,
        String userName,
        String email,
        String branch,
        String predictedCareer,
        Double confidence,
        Instant timestamp
) {}
