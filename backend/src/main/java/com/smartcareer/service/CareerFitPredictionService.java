package com.smartcareer.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartcareer.dto.PredictionRequest;
import com.smartcareer.dto.PredictionResponse;
import com.smartcareer.dto.ResultsHistoryResponse;
import com.smartcareer.entity.CareerResult;
import com.smartcareer.entity.User;
import com.smartcareer.entity.UserInput;
import com.smartcareer.repository.CareerResultRepository;
import com.smartcareer.repository.UserInputRepository;
import com.smartcareer.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

/**
 * CareerFit Prediction Algorithm (CFPA): skills 35%, interests 25%, branch 20%,
 * academic performance 10%, projects 10% — legacy skill/interest mappings project into
 * branch-aware career titles via {@code branch-career-config.json}.
 */
@Service
public class CareerFitPredictionService {

    public static final String SOFTWARE = "Software Engineering";
    public static final String DATA_SCIENCE = "Data Science";
    public static final String CYBER = "Cybersecurity";
    public static final String FULL_STACK = "Full Stack Development";
    public static final String CLOUD = "Cloud Computing";

    private static final double W_SKILLS = 0.35;
    private static final double W_INTERESTS = 0.25;
    private static final double W_BRANCH = 0.20;
    private static final double W_ACADEMIC = 0.10;
    private static final double W_PROJECT = 0.10;

    private final UserRepository userRepository;
    private final UserInputRepository userInputRepository;
    private final CareerResultRepository careerResultRepository;
    private final ObjectMapper objectMapper;
    private final CfpaMappingService mappingService;
    private final BranchCareerConfigService branchConfig;

    public CareerFitPredictionService(
            UserRepository userRepository,
            UserInputRepository userInputRepository,
            CareerResultRepository careerResultRepository,
            ObjectMapper objectMapper,
            CfpaMappingService mappingService,
            BranchCareerConfigService branchConfig
    ) {
        this.userRepository = userRepository;
        this.userInputRepository = userInputRepository;
        this.careerResultRepository = careerResultRepository;
        this.objectMapper = objectMapper;
        this.mappingService = mappingService;
        this.branchConfig = branchConfig;
    }

    @Transactional
    public PredictionResponse predict(Long authenticatedUserId, PredictionRequest req) {
        User user = userRepository.findById(authenticatedUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        BranchCareerConfigService.BranchProfile branchProfile = branchConfig.requireBranch(req.branch());
        List<String> careerDomains = branchConfig.getCareerDomains();

        List<String> legacyDomains = mappingService.domains();
        Map<String, Double> skillRaw = mappingService.emptyDomainScores();
        int matchedSkills = 0;
        for (String skill : req.technicalSkills()) {
            Optional<Map<String, Double>> w = mappingService.skillWeights(skill);
            if (w.isPresent()) {
                matchedSkills++;
                mergeWeights(skillRaw, w.get());
            } else {
                skillRaw.merge(SOFTWARE, 0.8, Double::sum);
            }
        }

        Map<String, Double> interestRaw = mappingService.emptyDomainScores();
        int matchedInterests = 0;
        for (String interest : req.interests()) {
            Optional<Map<String, Double>> w = mappingService.interestWeights(interest);
            if (w.isPresent()) {
                matchedInterests++;
                mergeWeights(interestRaw, w.get());
            } else {
                interestRaw.merge(SOFTWARE, 0.5, Double::sum);
            }
        }

        Map<String, Double> skillNorm = CfpaMappingService.normalizeToPercentages(skillRaw);
        Map<String, Double> interestNorm = CfpaMappingService.normalizeToPercentages(interestRaw);

        double scale10 = normalizeCgpaToScale10(req.cgpa());
        double cgpaFactor = scale10 / 10.0;

        Map<String, Double> projectRaw = mappingService.emptyDomainScores();
        double tier = projectTierMultiplier(req.projectExperience());
        for (String d : legacyDomains) {
            projectRaw.put(d, tier);
        }
        Map<String, Double> projectNorm = CfpaMappingService.normalizeToPercentages(projectRaw);

        Map<String, Double> skillCareer = branchConfig.combineSkillCareerSignals(
                branchConfig.projectLegacyToCareer(skillNorm),
                req.technicalSkills()
        );
        Map<String, Double> interestCareer = branchConfig.projectLegacyToCareer(interestNorm);
        Map<String, Double> projectCareer = branchConfig.projectLegacyToCareer(projectNorm);
        Map<String, Double> branchPrior = branchConfig.branchPriorAsPercentages(branchProfile.code());

        Map<String, Double> academicUniform = uniformCareerLayer(careerDomains);

        Map<String, Double> blended = new LinkedHashMap<>();
        for (String c : careerDomains) {
            double v = W_SKILLS * skillCareer.getOrDefault(c, 0.0)
                    + W_INTERESTS * interestCareer.getOrDefault(c, 0.0)
                    + W_BRANCH * branchPrior.getOrDefault(c, 0.0)
                    + W_ACADEMIC * academicUniform.getOrDefault(c, 0.0) * cgpaFactor
                    + W_PROJECT * projectCareer.getOrDefault(c, 0.0);
            blended.put(c, v);
        }

        if (req.certifications() != null && !req.certifications().isBlank()) {
            applyCertificationNudgeExpanded(blended);
        }
        if (req.preferredWorkType() != null && !req.preferredWorkType().isBlank()) {
            applyWorkTypeNudgeExpanded(blended, req.preferredWorkType());
        }

        branchConfig.applyOffBranchPenalty(blended, branchProfile.code());
        branchConfig.applyCrossBranchBoosts(blended, branchProfile.code(), req.technicalSkills());

        LinkedHashMap<String, Double> percentages = new LinkedHashMap<>(CfpaMappingService.sortByValueDesc(
                CfpaMappingService.normalizeToPercentages(blended)
        ));

        String top = percentages.entrySet().iterator().next().getKey();

        int totalInputs = req.technicalSkills().size() + req.interests().size();
        double mappingCoverage = totalInputs > 0
                ? Math.round(1000.0 * (matchedSkills + matchedInterests) / totalInputs) / 10.0
                : 0.0;
        double branchAlignment = branchConfig.isPrimaryCareer(branchProfile.code(), top) ? 100.0 : 68.0;
        double confidence = Math.round((0.62 * mappingCoverage + 0.38 * branchAlignment) * 10.0) / 10.0;

        List<String> crossSuggestions = branchConfig.crossBranchSuggestions(branchProfile.code(), req.technicalSkills());
        crossSuggestions = crossSuggestions.stream()
                .filter(s -> !s.equals(top))
                .limit(4)
                .collect(Collectors.toList());

        String whyBranchFit = buildWhyBranchFit(branchProfile, top, skillCareer, interestCareer);
        String explanation = buildExplanation(req, branchProfile, top, percentages, confidence, skillNorm, interestNorm, whyBranchFit);

        Map<String, Double> skillBreakdown = CfpaMappingService.immutableCopy(skillCareer);
        Map<String, Double> interestBreakdown = CfpaMappingService.immutableCopy(interestCareer);

        user.setBranch(branchProfile.code());
        userRepository.save(user);

        persistInputAndResult(
                user,
                req,
                branchProfile,
                percentages,
                top,
                explanation,
                confidence,
                skillBreakdown,
                interestBreakdown,
                whyBranchFit,
                crossSuggestions
        );

        List<PredictionResponse.CareerRankItem> ranked = rankList(percentages);
        return new PredictionResponse(
                top,
                percentages,
                ranked,
                explanation,
                confidence,
                skillBreakdown,
                interestBreakdown,
                branchProfile.code(),
                branchProfile.label(),
                whyBranchFit,
                crossSuggestions
        );
    }

    private static Map<String, Double> uniformCareerLayer(List<String> careerDomains) {
        Map<String, Double> m = new LinkedHashMap<>();
        double n = careerDomains.size();
        double eq = 100.0 / n;
        for (String c : careerDomains) {
            m.put(c, eq);
        }
        return m;
    }

    private static void mergeWeights(Map<String, Double> target, Map<String, Double> row) {
        for (Map.Entry<String, Double> e : row.entrySet()) {
            target.merge(e.getKey(), e.getValue(), Double::sum);
        }
    }

    private static double projectTierMultiplier(String tier) {
        String t = tier == null ? "" : tier.trim().toLowerCase(Locale.ROOT);
        return switch (t) {
            case "beginner" -> 1.0;
            case "intermediate" -> 2.0;
            case "advanced" -> 3.0;
            default -> 1.5;
        };
    }

    private static void applyCertificationNudgeExpanded(Map<String, Double> blended) {
        blended.merge("Software Engineer", 0.85, Double::sum);
        blended.merge("Cloud Engineer", 0.55, Double::sum);
    }

    private static void applyWorkTypeNudgeExpanded(Map<String, Double> blended, String workType) {
        String w = workType.trim().toLowerCase(Locale.ROOT);
        if (w.contains("remote") || w.contains("distributed")) {
            blended.merge("Cloud Engineer", 1.15, Double::sum);
            blended.merge("Web Developer", 0.75, Double::sum);
        } else if (w.contains("startup")) {
            blended.merge("Web Developer", 1.35, Double::sum);
            blended.merge("Software Engineer", 0.85, Double::sum);
        } else if (w.contains("enterprise")) {
            blended.merge("Software Engineer", 1.05, Double::sum);
            blended.merge("Cloud Engineer", 0.75, Double::sum);
        }
    }

    private void persistInputAndResult(
            User user,
            PredictionRequest req,
            BranchCareerConfigService.BranchProfile branchProfile,
            LinkedHashMap<String, Double> percentages,
            String topCareer,
            String explanation,
            double confidence,
            Map<String, Double> skillBreakdown,
            Map<String, Double> interestBreakdown,
            String whyBranchFit,
            List<String> crossBranchSuggestions
    ) {
        UserInput input = new UserInput();
        input.setUser(user);
        input.setCgpa(req.cgpa());
        input.setBranch(branchProfile.code());
        input.setTechnicalSkills(String.join(",", req.technicalSkills()));
        input.setInterests(String.join(",", req.interests()));
        input.setProjectExperience(req.projectExperience());
        input.setCertifications(req.certifications());
        input.setPreferredWorkType(req.preferredWorkType());
        userInputRepository.save(input);

        CareerResult result = new CareerResult();
        result.setUser(user);
        try {
            result.setCareerScoresJson(objectMapper.writeValueAsString(percentages));
            result.setMetadataJson(buildMetadataJson(
                    confidence,
                    skillBreakdown,
                    interestBreakdown,
                    branchProfile.code(),
                    branchProfile.label(),
                    whyBranchFit,
                    crossBranchSuggestions
            ));
        } catch (JsonProcessingException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not serialize scores");
        }
        result.setTopCareer(topCareer);
        result.setExplanation(explanation);
        result.setConfidence(confidence);
        careerResultRepository.save(result);
    }

    private String buildMetadataJson(
            double confidence,
            Map<String, Double> skill,
            Map<String, Double> interest,
            String branchCode,
            String branchLabel,
            String whyBranchFit,
            List<String> crossBranchSuggestions
    ) throws JsonProcessingException {
        Map<String, Object> meta = new LinkedHashMap<>();
        meta.put("confidencePercent", confidence);
        meta.put("skillMatchBreakdown", skill);
        meta.put("interestMatchBreakdown", interest);
        meta.put("branchCode", branchCode);
        meta.put("branchLabel", branchLabel);
        meta.put("whyBranchFit", whyBranchFit);
        meta.put("crossBranchSuggestions", crossBranchSuggestions);
        return objectMapper.writeValueAsString(meta);
    }

    public ResultsHistoryResponse getLatestResult(Long authenticatedUserId, Long pathUserId) {
        if (!authenticatedUserId.equals(pathUserId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only view your own results");
        }
        CareerResult latest = careerResultRepository.findFirstByUser_IdOrderByCreatedAtDesc(pathUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No results yet"));
        try {
            Map<String, Double> scores = objectMapper.readValue(
                    latest.getCareerScoresJson(),
                    new TypeReference<>() {}
            );
            Double confidence = latest.getConfidence();
            Map<String, Double> skillBd = null;
            Map<String, Double> interestBd = null;
            String branchCode = null;
            String branchLabel = null;
            String whyBranchFit = null;
            List<String> cross = null;
            if (latest.getMetadataJson() != null && !latest.getMetadataJson().isBlank()) {
                JsonNode meta = objectMapper.readTree(latest.getMetadataJson());
                if (meta.has("confidencePercent")) {
                    confidence = meta.get("confidencePercent").asDouble();
                }
                if (meta.has("skillMatchBreakdown")) {
                    skillBd = objectMapper.convertValue(meta.get("skillMatchBreakdown"), new TypeReference<>() {});
                }
                if (meta.has("interestMatchBreakdown")) {
                    interestBd = objectMapper.convertValue(meta.get("interestMatchBreakdown"), new TypeReference<>() {});
                }
                if (meta.has("branchCode")) {
                    branchCode = meta.get("branchCode").asText(null);
                }
                if (meta.has("branchLabel")) {
                    branchLabel = meta.get("branchLabel").asText(null);
                }
                if (meta.has("whyBranchFit")) {
                    whyBranchFit = meta.get("whyBranchFit").asText(null);
                }
                if (meta.has("crossBranchSuggestions")) {
                    cross = objectMapper.convertValue(meta.get("crossBranchSuggestions"), new TypeReference<>() {});
                }
            }
            return new ResultsHistoryResponse(
                    latest.getId(),
                    latest.getTopCareer(),
                    scores,
                    latest.getExplanation(),
                    latest.getCreatedAt(),
                    confidence,
                    skillBd,
                    interestBd,
                    branchCode,
                    branchLabel,
                    whyBranchFit,
                    cross
            );
        } catch (JsonProcessingException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not read scores");
        }
    }

    private static double normalizeCgpaToScale10(double cgpa) {
        if (cgpa <= 10.0) {
            return Math.min(10.0, Math.max(0.0, cgpa));
        }
        return Math.min(10.0, Math.max(0.0, (cgpa / 100.0) * 10.0));
    }

    private static List<PredictionResponse.CareerRankItem> rankList(LinkedHashMap<String, Double> ordered) {
        List<String> keys = new ArrayList<>(ordered.keySet());
        return IntStream.range(0, keys.size())
                .mapToObj(i -> new PredictionResponse.CareerRankItem(
                        keys.get(i),
                        ordered.get(keys.get(i)),
                        i + 1
                ))
                .collect(Collectors.toList());
    }

    private static String buildWhyBranchFit(
            BranchCareerConfigService.BranchProfile branch,
            String top,
            Map<String, Double> skillCareer,
            Map<String, Double> interestCareer
    ) {
        double s = skillCareer.getOrDefault(top, 0.0);
        double in = interestCareer.getOrDefault(top, 0.0);
        return String.format(
                Locale.US,
                "Based on your %s background and how your skills (≈%.0f%% toward this role family) "
                        + "and interests (≈%.0f%%) align, %s is a strong, realistic match.",
                branch.label(),
                s,
                in,
                top
        );
    }

    private static String buildExplanation(
            PredictionRequest req,
            BranchCareerConfigService.BranchProfile branch,
            String top,
            Map<String, Double> percentages,
            double confidence,
            Map<String, Double> skillNorm,
            Map<String, Double> interestNorm,
            String whyBranchFit
    ) {
        StringBuilder sb = new StringBuilder();
        sb.append("Your top match is ").append(top).append(" at ").append(percentages.get(top)).append("%. ");
        sb.append("Confidence score: ").append(String.format(Locale.US, "%.0f%%", confidence)).append(
                " (combines mapping coverage of selected skills/interests with fit to your branch). ");
        sb.append("CFPA weights: skills 35%, interests 25%, branch context 20%, academic performance 10%, project experience 10%. ");

        double sTop = skillNorm.values().stream().mapToDouble(Double::doubleValue).max().orElse(0.0);
        double iTop = interestNorm.values().stream().mapToDouble(Double::doubleValue).max().orElse(0.0);
        sb.append("Legacy skill profile peaks at about ")
                .append(String.format(Locale.US, "%.0f%%", sTop))
                .append(" in its strongest bucket; interests peak at about ")
                .append(String.format(Locale.US, "%.0f%%", iTop))
                .append(". ");

        sb.append(whyBranchFit).append(" ");

        List<String> hints = new ArrayList<>();
        if (req.technicalSkills().stream().anyMatch(s -> s != null && s.toLowerCase(Locale.ROOT).contains("python"))) {
            hints.add("Python supports data-heavy and automation paths");
        }
        if (req.interests().stream().anyMatch(s -> s != null && s.toLowerCase(Locale.ROOT).contains("security"))) {
            hints.add("security-oriented interests reinforce defensive and infrastructure roles");
        }
        if (req.projectExperience() != null && req.projectExperience().toLowerCase(Locale.ROOT).contains("advanced")) {
            hints.add("advanced project experience strengthens delivery and ownership signals");
        }
        if (!hints.isEmpty()) {
            sb.append(String.join("; ", hints)).append(". ");
        }
        sb.append("Use these scores as a structured guide alongside mentorship and job-market research.");
        return sb.toString();
    }
}
