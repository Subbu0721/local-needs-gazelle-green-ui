package com.localneeds.auth;

import com.localneeds.config.JwtService;
import com.localneeds.user.Role;
import com.localneeds.user.User;
import com.localneeds.user.UserRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private final UserRepository repo;
    private final PasswordEncoder encoder;
    private final AuthenticationManager auth;
    private final JwtService jwt;

    public AuthService(UserRepository repo, PasswordEncoder encoder, AuthenticationManager auth, JwtService jwt) {
        this.repo = repo;
        this.encoder = encoder;
        this.auth = auth;
        this.jwt = jwt;
    }

    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest request) {
        String email = request.email().toLowerCase().trim();
        if (repo.existsByEmail(email)) {
            throw new IllegalArgumentException("Email already registered");
        }
        if (request.role() == Role.ADMIN) {
            throw new IllegalArgumentException("Admin accounts cannot be created from public registration");
        }

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPasswordHash(encoder.encode(request.password()));
        user.setRole(request.role());
        user.setLatitude(request.latitude());
        user.setLongitude(request.longitude());
        user.setAreaName(request.areaName().trim());
        repo.save(user);

        return response(user);
    }

    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request) {
        String email = request.email().toLowerCase().trim();
        auth.authenticate(new UsernamePasswordAuthenticationToken(email, request.password()));
        User user = repo.findByEmail(email).orElseThrow();
        return response(user);
    }

    public AuthDtos.AuthResponse me() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = repo.findByEmail(email).orElseThrow(() -> new IllegalArgumentException("User not found"));
        return response(user);
    }

    private AuthDtos.AuthResponse response(User user) {
        return new AuthDtos.AuthResponse(
                jwt.generate(user),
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
}
