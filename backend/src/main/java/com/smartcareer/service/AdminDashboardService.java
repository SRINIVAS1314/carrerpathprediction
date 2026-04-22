package com.smartcareer.service;

import com.smartcareer.dto.AdminPredictionResponse;
import com.smartcareer.dto.AdminUserResponse;
import com.smartcareer.entity.CareerResult;
import com.smartcareer.entity.User;
import com.smartcareer.repository.CareerResultRepository;
import com.smartcareer.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.stream.Stream;

@Service
public class AdminDashboardService {

    private final UserRepository userRepository;
    private final CareerResultRepository careerResultRepository;

    public AdminDashboardService(UserRepository userRepository, CareerResultRepository careerResultRepository) {
        this.userRepository = userRepository;
        this.careerResultRepository = careerResultRepository;
    }

    @Transactional(readOnly = true)
    public List<AdminUserResponse> getUsers(String search, String branch) {
        Stream<User> stream = userRepository.findAll().stream();
        if (hasText(search)) {
            String q = search.trim().toLowerCase(Locale.ROOT);
            stream = stream.filter(u -> containsIgnoreCase(u.getName(), q));
        }
        if (hasText(branch)) {
            String b = branch.trim().toUpperCase(Locale.ROOT);
            stream = stream.filter(u -> b.equals(safeUpper(u.getBranch())));
        }
        return stream
                .sorted(Comparator.comparing(User::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(u -> new AdminUserResponse(
                        u.getId(),
                        u.getName(),
                        u.getEmail(),
                        u.getBranch(),
                        u.getCreatedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AdminPredictionResponse> getPredictions(
            String search,
            String branch,
            String career,
            LocalDate fromDate,
            LocalDate toDate
    ) {
        Stream<CareerResult> stream = careerResultRepository.findAll().stream();
        if (hasText(search)) {
            String q = search.trim().toLowerCase(Locale.ROOT);
            stream = stream.filter(r -> containsIgnoreCase(r.getUser().getName(), q));
        }
        if (hasText(branch)) {
            String b = branch.trim().toUpperCase(Locale.ROOT);
            stream = stream.filter(r -> b.equals(safeUpper(r.getUser().getBranch())));
        }
        if (hasText(career)) {
            String c = career.trim().toLowerCase(Locale.ROOT);
            stream = stream.filter(r -> containsIgnoreCase(r.getTopCareer(), c));
        }
        if (fromDate != null) {
            Instant fromInstant = fromDate.atStartOfDay().toInstant(ZoneOffset.UTC);
            stream = stream.filter(r -> r.getCreatedAt() != null && !r.getCreatedAt().isBefore(fromInstant));
        }
        if (toDate != null) {
            Instant toInstant = toDate.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC);
            stream = stream.filter(r -> r.getCreatedAt() != null && r.getCreatedAt().isBefore(toInstant));
        }
        return stream
                .sorted(Comparator.comparing(CareerResult::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(this::mapPrediction)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AdminPredictionResponse> getPredictionsForUser(Long userId) {
        return careerResultRepository.findByUser_IdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::mapPrediction)
                .toList();
    }

    private AdminPredictionResponse mapPrediction(CareerResult result) {
        User user = result.getUser();
        return new AdminPredictionResponse(
                result.getId(),
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getBranch(),
                result.getTopCareer(),
                result.getConfidence(),
                result.getCreatedAt()
        );
    }

    private static boolean hasText(String value) {
        return value != null && !value.trim().isEmpty();
    }

    private static boolean containsIgnoreCase(String source, String needleLower) {
        return source != null && source.toLowerCase(Locale.ROOT).contains(needleLower);
    }

    private static String safeUpper(String value) {
        return value == null ? "" : value.toUpperCase(Locale.ROOT);
    }
}
