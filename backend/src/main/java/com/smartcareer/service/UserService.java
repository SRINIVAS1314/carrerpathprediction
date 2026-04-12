package com.smartcareer.service;

import com.smartcareer.entity.User;
import com.smartcareer.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * User profile updates (branch selection).
 */
@Service
public class UserService {

    private final UserRepository userRepository;
    private final BranchCareerConfigService branchCareerConfigService;

    public UserService(UserRepository userRepository, BranchCareerConfigService branchCareerConfigService) {
        this.userRepository = userRepository;
        this.branchCareerConfigService = branchCareerConfigService;
    }

    @Transactional
    public void updateBranch(Long userId, String branchCode) {
        var profile = branchCareerConfigService.requireBranch(branchCode);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        user.setBranch(profile.code());
        userRepository.save(user);
    }
}
