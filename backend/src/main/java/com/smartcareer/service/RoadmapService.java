package com.smartcareer.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartcareer.dto.RoadmapRequest;
import com.smartcareer.dto.RoadmapResponse;
import com.smartcareer.dto.RoadmapStepDto;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

import static org.springframework.http.HttpStatus.BAD_REQUEST;

/**
 * Career roadmaps: rich branch-aware data from {@code BranchCareerMapping.json},
 * legacy {@code roadmaps.json}, optional OpenAI, then generic fallback.
 */
@Service
public class RoadmapService {

    private static final List<String> KNOWN_ORDER = List.of(
            "Software Engineering",
            "Data Science",
            "Cybersecurity",
            "Full Stack Development",
            "Cloud Computing"
    );

    private final ObjectMapper objectMapper;
    private final OpenAiService openAiService;
    private final BranchCareerMappingService branchCareerMappingService;

    private Map<String, List<RoadmapStepDto>> predefined = Map.of();

    public RoadmapService(
            ObjectMapper objectMapper,
            OpenAiService openAiService,
            BranchCareerMappingService branchCareerMappingService
    ) {
        this.objectMapper = objectMapper;
        this.openAiService = openAiService;
        this.branchCareerMappingService = branchCareerMappingService;
    }

    @PostConstruct
    void loadRoadmaps() {
        try {
            ClassPathResource resource = new ClassPathResource("roadmaps.json");
            try (InputStream is = resource.getInputStream()) {
                String json = new String(is.readAllBytes(), StandardCharsets.UTF_8);
                Map<String, List<RoadmapStepDto>> raw = objectMapper.readValue(json, new TypeReference<>() {
                });
                Map<String, List<RoadmapStepDto>> map = new LinkedHashMap<>();
                for (String key : KNOWN_ORDER) {
                    if (raw.containsKey(key)) {
                        map.put(key, List.copyOf(raw.get(key)));
                    }
                }
                for (Map.Entry<String, List<RoadmapStepDto>> e : raw.entrySet()) {
                    map.putIfAbsent(e.getKey(), List.copyOf(e.getValue()));
                }
                predefined = map;
            }
        } catch (IOException e) {
            throw new IllegalStateException("Failed to load roadmaps.json", e);
        }
    }

    public RoadmapResponse generate(RoadmapRequest request) {
        String careerInput = request.career();
        String normalized = normalize(careerInput);
        if (normalized.isEmpty()) {
            throw new ResponseStatusException(BAD_REQUEST, "Career name is empty");
        }

        String branchCode = branchCareerMappingService.resolveBranchCodeOrOther(request.branch());
        Optional<JsonNode> rich = branchCareerMappingService.findRichRoadmapArray(careerInput, branchCode);
        if (rich.isPresent()) {
            List<RoadmapStepDto> steps = parseRichSteps(rich.get());
            if (!steps.isEmpty()) {
                return new RoadmapResponse(steps);
            }
        }

        String key = resolveKey(normalized);
        if (key != null && predefined.containsKey(key)) {
            return new RoadmapResponse(predefined.get(key));
        }

        if (openAiService.isConfigured()) {
            try {
                List<RoadmapStepDto> aiSteps = generateWithOpenAi(careerInput.trim(), branchCode);
                if (!aiSteps.isEmpty()) {
                    return new RoadmapResponse(aiSteps);
                }
            } catch (Exception ignored) {
                /* fall through */
            }
        }

        return new RoadmapResponse(genericRoadmap(careerInput.trim(), branchCode));
    }

    private static List<RoadmapStepDto> parseRichSteps(JsonNode arr) {
        List<RoadmapStepDto> out = new ArrayList<>();
        if (arr == null || !arr.isArray()) {
            return out;
        }
        for (JsonNode n : arr) {
            String step = n.path("step").asText("");
            String details = n.path("details").asText("");
            if (step.isEmpty() || details.isEmpty()) {
                continue;
            }
            out.add(new RoadmapStepDto(
                    step,
                    details,
                    readStringList(n.path("tools")),
                    readStringList(n.path("projects")),
                    readStringList(n.path("resources"))
            ));
        }
        return out;
    }

    private static List<String> readStringList(JsonNode node) {
        if (node == null || !node.isArray() || node.isEmpty()) {
            return List.of();
        }
        List<String> list = new ArrayList<>();
        for (JsonNode n : node) {
            String s = n.asText("").trim();
            if (!s.isEmpty()) {
                list.add(s);
            }
        }
        return List.copyOf(list);
    }

    private String normalize(String s) {
        if (s == null) {
            return "";
        }
        return Pattern.compile("\\s+").matcher(s.trim()).replaceAll(" ");
    }

    private String resolveKey(String normalized) {
        String lc = normalized.toLowerCase(Locale.ROOT);
        String aliased = aliasCareerToRoadmapKey(lc);
        if (aliased != null) {
            return aliased;
        }
        for (String k : predefined.keySet()) {
            if (k.toLowerCase(Locale.ROOT).equals(lc)) {
                return k;
            }
        }
        for (String k : predefined.keySet()) {
            if (lc.contains(k.toLowerCase(Locale.ROOT))
                    || k.toLowerCase(Locale.ROOT).contains(lc)) {
                return k;
            }
        }
        if (lc.contains("software") && lc.contains("engineer")) {
            return "Software Engineering";
        }
        if (lc.contains("data") && (lc.contains("science") || lc.contains("scientist"))) {
            return "Data Science";
        }
        if (lc.contains("cyber") || lc.contains("security")) {
            return "Cybersecurity";
        }
        if (lc.contains("full") && lc.contains("stack")) {
            return "Full Stack Development";
        }
        if (lc.contains("cloud") || lc.contains("devops") || lc.contains("aws")) {
            return "Cloud Computing";
        }
        return null;
    }

    private static String aliasCareerToRoadmapKey(String normalizedLower) {
        if (normalizedLower.contains("software engineer") && !normalizedLower.contains("embedded")) {
            return "Software Engineering";
        }
        if (normalizedLower.contains("data scientist") || (normalizedLower.contains("data science") && !normalizedLower.contains("analyst"))) {
            return "Data Science";
        }
        if (normalizedLower.contains("data analyst")) {
            return "Data Science";
        }
        if (normalizedLower.contains("ai engineer") || normalizedLower.contains("artificial intelligence")) {
            return "Data Science";
        }
        if (normalizedLower.contains("web developer") || normalizedLower.contains("full stack")) {
            return "Full Stack Development";
        }
        if (normalizedLower.contains("cloud engineer") || normalizedLower.contains("devops")) {
            return "Cloud Computing";
        }
        if (normalizedLower.contains("cybersecurity") || normalizedLower.contains("security engineer")) {
            return "Cybersecurity";
        }
        if (normalizedLower.contains("embedded") || normalizedLower.contains("vlsi") || normalizedLower.contains("iot engineer")) {
            return "Software Engineering";
        }
        if (normalizedLower.contains("electrical engineer") || normalizedLower.contains("power systems")) {
            return "Software Engineering";
        }
        if (normalizedLower.contains("mechanical") || normalizedLower.contains("production engineer")) {
            return "Software Engineering";
        }
        if (normalizedLower.contains("civil engineer") || normalizedLower.contains("structural engineer")) {
            return "Software Engineering";
        }
        return null;
    }

    private List<RoadmapStepDto> genericRoadmap(String label, String branchCode) {
        String branchNote = branchCode != null && !branchCode.equalsIgnoreCase("OTHER")
                ? " Tailor each step to branch " + branchCode + " (labs, standards, and tools used in that industry)."
                : "";
        List<RoadmapStepDto> steps = new ArrayList<>();
        steps.add(new RoadmapStepDto(
                "Step 1: Clarify the role (Beginner)",
                "Define target titles and industries for \"" + label + "\". Review 10 job descriptions; list recurring skills and tools. Timeline: 1–2 weeks." + branchNote,
                List.of("Job boards", "LinkedIn", "Notion"),
                List.of("JD comparison matrix"),
                List.of("O*NET", "Glassdoor skill tags")
        ));
        steps.add(new RoadmapStepDto(
                "Step 2: Core skills",
                "Pick one primary skill chain aligned with your branch; follow official docs and short courses. Build weekly micro-projects.",
                List.of("IDE", "Official docs"),
                List.of("Weekly micro-project"),
                List.of("YouTube playlists with labs")
        ));
        steps.add(new RoadmapStepDto(
                "Step 3: Projects portfolio",
                "Ship 2–3 projects with README, assumptions, and metrics. Host demos where applicable.",
                List.of("Git", "CI optional"),
                List.of("Portfolio site or PDF"),
                List.of("Peer review checklist")
        ));
        steps.add(new RoadmapStepDto(
                "Step 4: Professional skills",
                "Practice behavioral interviews (STAR), collaboration, and written design notes.",
                List.of("Calendar", "Recording for mock interviews"),
                List.of("STAR story bank"),
                List.of("Company engineering blogs")
        ));
        steps.add(new RoadmapStepDto(
                "Step 5: Community & feedback",
                "Join domain communities, get mentorship, iterate on resume and headline.",
                List.of("Discord/Slack", "Meetup"),
                List.of("Mentor coffee chat"),
                List.of("Regional industry associations")
        ));
        steps.add(new RoadmapStepDto(
                "Step 6: Advanced growth",
                "Deepen specialization; certifications only if demanded by employers in your region.",
                List.of("Advanced courses"),
                List.of("Specialization capstone"),
                List.of("Certification roadmaps")
        ));
        return steps;
    }

    private List<RoadmapStepDto> generateWithOpenAi(String career, String branchCode) throws Exception {
        String branchLabel = branchCareerMappingService.findBranch(branchCode)
                .map(BranchCareerMappingService.BranchMeta::label)
                .orElse(branchCode);
        String userPrompt = """
                Generate a learning roadmap for career "%s" for a student in engineering branch: %s (%s).
                Return ONLY valid JSON (no markdown fences) with this exact shape:
                {"roadmap":[
                  {"step":"string","details":"string","tools":["string"],"projects":["string"],"resources":["string"]},
                  ...
                ]}
                Include 6–8 steps from Beginner to Advanced. Each details must be practical and branch-specific.
                Tools/projects/resources arrays may have 2–5 short items each.
                """.formatted(career.replace("\"", "'"), branchLabel, branchCode);

        List<Map<String, String>> messages = List.of(
                Map.of("role", "system", "content", "You output only compact JSON objects. No prose outside JSON."),
                Map.of("role", "user", "content", userPrompt)
        );

        String raw = openAiService.chatCompletion(messages);
        raw = stripJsonFences(raw);
        JsonNode root = objectMapper.readTree(raw);
        JsonNode arr = root.path("roadmap");
        if (!arr.isArray() || arr.isEmpty()) {
            return List.of();
        }
        return parseRichSteps(arr);
    }

    private static String stripJsonFences(String raw) {
        String s = raw.trim();
        if (s.startsWith("```")) {
            int nl = s.indexOf('\n');
            if (nl > 0) {
                s = s.substring(nl + 1);
            }
            int end = s.lastIndexOf("```");
            if (end > 0) {
                s = s.substring(0, end);
            }
        }
        return s.trim();
    }
}
