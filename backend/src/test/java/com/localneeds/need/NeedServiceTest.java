package com.localneeds.need;

import com.localneeds.user.Role;
import com.localneeds.user.User;
import com.localneeds.user.UserRepository;
import com.localneeds.vote.VoteRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NeedServiceTest {
    @Mock
    private NeedRepository needRepository;
    @Mock
    private VoteRepository voteRepository;
    @Mock
    private UserRepository userRepository;

    private NeedService needService;

    @BeforeEach
    void setUp() {
        needService = new NeedService(needRepository, voteRepository, userRepository);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("resident@example.com", null)
        );
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void createIsResidentOnly() {
        User business = user(Role.BUSINESS);
        when(userRepository.findByEmail("resident@example.com")).thenReturn(Optional.of(business));

        NeedDtos.CreateNeedRequest request = new NeedDtos.CreateNeedRequest(
                "Need groceries",
                "Affordable groceries are missing nearby",
                "GROCERY",
                17.4,
                78.4,
                "Current Location"
        );

        assertThatThrownBy(() -> needService.create(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Only resident accounts can post");

        verify(needRepository, never()).save(any(Need.class));
    }

    @Test
    void feedReturnsOnlyNeedsWithinRequestedRadius() {
        User resident = user(Role.RESIDENT);
        Need inside = need(1L, 17.401, 78.401);
        Need outside = need(2L, 18.2, 78.4);

        when(userRepository.findByEmail("resident@example.com")).thenReturn(Optional.of(resident));
        when(needRepository.findWithinBounds(anyDouble(), anyDouble(), anyDouble(), anyDouble()))
                .thenReturn(List.of(inside, outside));
        when(voteRepository.countByNeedIds(anyCollection())).thenReturn(List.of());
        when(voteRepository.delayedCountByNeedIds(anyCollection(), any())).thenReturn(List.of());
        when(voteRepository.votedNeedIds(anyCollection(), any(User.class))).thenReturn(Set.of());

        Page<NeedDtos.NeedResponse> response = needService.feed(17.4, 78.4, 5.0, 0, 20);

        assertThat(response.getTotalElements()).isEqualTo(1);
        assertThat(response.getContent()).extracting(NeedDtos.NeedResponse::id).containsExactly(1L);
    }

    private User user(Role role) {
        User user = new User();
        user.setName("Test User");
        user.setEmail("resident@example.com");
        user.setPasswordHash("password");
        user.setRole(role);
        user.setLatitude(17.4);
        user.setLongitude(78.4);
        user.setAreaName("Current Location");
        return user;
    }

    private Need need(Long id, double latitude, double longitude) {
        Need need = new Need();
        ReflectionTestUtils.setField(need, "id", id);
        need.setTitle("Need " + id);
        need.setDescription("Description");
        need.setCategory("GROCERY");
        need.setLatitude(latitude);
        need.setLongitude(longitude);
        need.setAreaName("Current Location");
        need.setCreatedBy(user(Role.RESIDENT));
        return need;
    }
}
