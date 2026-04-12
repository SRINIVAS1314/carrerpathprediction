package com.smartcareer.controller;

import com.smartcareer.dto.PredictionRequest;
import com.smartcareer.dto.PredictionResponse;
import com.smartcareer.dto.ResultsHistoryResponse;
import com.smartcareer.service.CareerFitPredictionService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * Career prediction and persisted results (JWT required).
 */
@RestController
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class PredictionController {

    private final CareerFitPredictionService predictionService;

    public PredictionController(CareerFitPredictionService predictionService) {
        this.predictionService = predictionService;
    }

    @PostMapping("/api/predict-career")
    public PredictionResponse predict(
            @Valid @RequestBody PredictionRequest request,
            Authentication authentication
    ) {
        Long userId = (Long) authentication.getPrincipal();
        return predictionService.predict(userId, request);
    }

    @GetMapping("/api/results/{userId}")
    public ResultsHistoryResponse getResults(
            @PathVariable Long userId,
            Authentication authentication
    ) {
        Long authId = (Long) authentication.getPrincipal();
        return predictionService.getLatestResult(authId, userId);
    }
}
