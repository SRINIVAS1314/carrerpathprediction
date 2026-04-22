package com.smartcareer.controller;

import com.smartcareer.dto.AdminLoginRequest;
import com.smartcareer.dto.AdminLoginResponse;
import com.smartcareer.dto.AdminPredictionResponse;
import com.smartcareer.dto.AdminUserResponse;
import com.smartcareer.service.AdminAuthService;
import com.smartcareer.service.AdminDashboardService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class AdminController {

    private final AdminAuthService adminAuthService;
    private final AdminDashboardService adminDashboardService;

    public AdminController(AdminAuthService adminAuthService, AdminDashboardService adminDashboardService) {
        this.adminAuthService = adminAuthService;
        this.adminDashboardService = adminDashboardService;
    }

    @PostMapping("/login")
    public AdminLoginResponse login(@Valid @RequestBody AdminLoginRequest request) {
        String token = adminAuthService.login(request.username(), request.password());
        return new AdminLoginResponse(token);
    }

    @GetMapping("/users")
    public List<AdminUserResponse> users(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String branch
    ) {
        adminAuthService.ensureAuthorized(authHeader);
        return adminDashboardService.getUsers(search, branch);
    }

    @GetMapping("/predictions")
    public List<AdminPredictionResponse> predictions(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String branch,
            @RequestParam(required = false) String career,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate
    ) {
        adminAuthService.ensureAuthorized(authHeader);
        return adminDashboardService.getPredictions(search, branch, career, fromDate, toDate);
    }

    @GetMapping("/predictions/{userId}")
    public List<AdminPredictionResponse> predictionsByUser(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long userId
    ) {
        adminAuthService.ensureAuthorized(authHeader);
        return adminDashboardService.getPredictionsForUser(userId);
    }
}
