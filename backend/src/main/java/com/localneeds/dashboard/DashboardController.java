package com.localneeds.dashboard;

import com.localneeds.need.NeedDtos;
import com.localneeds.need.NeedService;
import com.localneeds.user.Role;
import com.localneeds.user.User;
import com.localneeds.user.UserRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/business")
public class DashboardController {

    private final NeedService needService;
    private final UserRepository userRepository;

    public DashboardController(NeedService needService, UserRepository userRepository) {
        this.needService = needService;
        this.userRepository = userRepository;
    }

    public record DashboardResponse(
            long totalNeeds,
            List<NeedDtos.NeedResponse> hotNeeds
    ) {}

    @GetMapping("/dashboard")
    @PreAuthorize("hasRole('BUSINESS') or hasRole('ADMIN')")
    public DashboardResponse dashboard() {
        User user = currentUser();
        if (user.getRole() != Role.ADMIN && !user.isSubscriptionActive()) {
            throw new IllegalArgumentException("Business dashboard is locked. Please activate a subscription first.");
        }

        NeedService.LocalDemandSummary summary = needService.localDashboard(user);
        return new DashboardResponse(summary.totalNeeds(), summary.hotNeeds());
    }

    private User currentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email).orElseThrow(() -> new IllegalArgumentException("User not found"));
    }
}
