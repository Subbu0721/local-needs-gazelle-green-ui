package com.localneeds.subscription;

import com.localneeds.auth.AuthDtos;
import com.localneeds.config.JwtService;
import com.localneeds.user.Role;
import com.localneeds.user.User;
import com.localneeds.user.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/subscriptions")
public class SubscriptionController {
    private final UserRepository userRepository;
    private final JwtService jwtService;

    @Value("${app.razorpay.key-id}")
    private String keyId;

    @Value("${app.subscriptions.demo-enabled:false}")
    private boolean demoEnabled;

    public SubscriptionController(UserRepository userRepository, JwtService jwtService) {
        this.userRepository = userRepository;
        this.jwtService = jwtService;
    }

    public record OrderResponse(String orderId, int amount, String currency, String keyId) {}

    @PostMapping("/order")
    @PreAuthorize("hasRole('BUSINESS') or hasRole('ADMIN')")
    public OrderResponse order() {
        if (!demoEnabled) {
            throw new IllegalArgumentException("Demo subscription orders are disabled in this environment");
        }
        return new OrderResponse("order_demo_" + System.currentTimeMillis(), 49900, "INR", keyId);
    }

    @PostMapping("/demo-activate")
    @PreAuthorize("hasRole('BUSINESS') or hasRole('ADMIN')")
    public AuthDtos.AuthResponse activateDemoSubscription() {
        if (!demoEnabled) {
            throw new IllegalArgumentException("Demo subscription activation is disabled in this environment");
        }

        User user = currentUser();
        if (user.getRole() != Role.ADMIN) {
            user.setSubscriptionActive(true);
            userRepository.save(user);
        }
        return new AuthDtos.AuthResponse(
                jwtService.generate(user),
                new AuthDtos.UserResponse(
                        user.getId(),
                        user.getEmail(),
                        user.getName(),
                        user.getRole(),
                        user.getAreaName(),
                        user.getLatitude(),
                        user.getLongitude(),
                        user.isSubscriptionActive()
                )
        );
    }

    private User currentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email).orElseThrow(() -> new IllegalArgumentException("User not found"));
    }
}
