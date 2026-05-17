package com.localneeds.auth;

import com.localneeds.config.JwtService;
import com.localneeds.user.Role;
import com.localneeds.user.User;
import com.localneeds.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {
    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private AuthenticationManager authenticationManager;
    @Mock
    private JwtService jwtService;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(userRepository, passwordEncoder, authenticationManager, jwtService);
    }

    @Test
    void publicRegistrationRejectsAdminRole() {
        AuthDtos.RegisterRequest request = new AuthDtos.RegisterRequest(
                "Admin",
                "admin@example.com",
                "password123",
                Role.ADMIN,
                17.4,
                78.4,
                "Current Location"
        );

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Admin accounts cannot be created");

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void registerReturnsNestedAuthContract() {
        AuthDtos.RegisterRequest request = new AuthDtos.RegisterRequest(
                "Resident",
                "Resident@Example.com",
                "password123",
                Role.RESIDENT,
                17.4,
                78.4,
                "Current Location"
        );

        when(userRepository.existsByEmail("resident@example.com")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("encoded-password");
        when(jwtService.generate(any(User.class))).thenReturn("jwt-token");

        AuthDtos.AuthResponse response = authService.register(request);

        assertThat(response.token()).isEqualTo("jwt-token");
        assertThat(response.user().email()).isEqualTo("resident@example.com");
        assertThat(response.user().role()).isEqualTo(Role.RESIDENT);
        assertThat(response.user().areaName()).isEqualTo("Current Location");
    }
}
