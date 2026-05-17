package com.localneeds.need;

import com.localneeds.user.Role;
import com.localneeds.user.User;
import com.localneeds.user.UserRepository;
import com.localneeds.vote.Vote;
import com.localneeds.vote.VoteRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class NeedService {
    private static final double DEFAULT_BUSINESS_RADIUS_KM = 5.0;

    private final NeedRepository needRepository;
    private final VoteRepository voteRepository;
    private final UserRepository userRepository;

    @Value("${app.resident.vote-count-delay-days}")
    private int voteDelayDays;

    public NeedService(NeedRepository needRepository, VoteRepository voteRepository, UserRepository userRepository) {
        this.needRepository = needRepository;
        this.voteRepository = voteRepository;
        this.userRepository = userRepository;
    }

    public record LocalDemandSummary(long totalNeeds, List<NeedDtos.NeedResponse> hotNeeds) {}

    @Transactional
    public NeedDtos.NeedResponse create(NeedDtos.CreateNeedRequest request) {
        User user = currentUser();
        requireResident(user, "Only resident accounts can post local needs");

        Need need = new Need();
        need.setTitle(request.title().trim());
        need.setDescription(request.description().trim());
        need.setCategory(request.category().trim());
        need.setLatitude(request.latitude());
        need.setLongitude(request.longitude());
        need.setAreaName(request.areaName().trim());
        need.setCreatedBy(user);

        needRepository.save(need);
        return map(need, user.getRole(), request.latitude(), request.longitude());
    }

    @Transactional(readOnly = true)
    public Page<NeedDtos.NeedResponse> feed(double lat, double lng, double radiusKm, int page, int size) {
        User user = currentUser();
        List<NeedDtos.NeedResponse> filtered = nearbyResponses(user, Role.RESIDENT, lat, lng, radiusKm, Integer.MAX_VALUE);

        int from = Math.min(page * size, filtered.size());
        int to = Math.min(from + size, filtered.size());

        return new PageImpl<>(filtered.subList(from, to), PageRequest.of(page, size), filtered.size());
    }

    @Transactional
    public NeedDtos.NeedResponse toggleVote(Long id) {
        User user = currentUser();
        requireResident(user, "Only resident accounts can vote on local needs");

        Need need = needRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Need not found"));

        voteRepository.findByNeedAndUser(need, user).ifPresentOrElse(
                voteRepository::delete,
                () -> {
                    Vote vote = new Vote();
                    vote.setNeed(need);
                    vote.setUser(user);
                    voteRepository.save(vote);
                }
        );

        return map(need, user.getRole(), user.getLatitude(), user.getLongitude());
    }

    @Transactional(readOnly = true)
    public LocalDemandSummary localDashboard(User businessUser) {
        List<NeedDtos.NeedResponse> hotNeeds = nearbyResponses(
                businessUser,
                Role.BUSINESS,
                businessUser.getLatitude(),
                businessUser.getLongitude(),
                DEFAULT_BUSINESS_RADIUS_KM,
                10
        );
        return new LocalDemandSummary(localNeedCount(businessUser), hotNeeds);
    }

    @Transactional(readOnly = true)
    public NeedDtos.NeedResponse map(Need need, Role role, double lat, double lng) {
        User viewer = currentUser();
        long realCount = voteRepository.countByNeed(need);
        Instant cutoff = Instant.now().minusSeconds(voteDelayDays * 86_400L);
        long delayedCount = voteRepository.delayedCount(need, cutoff);
        boolean userHasVoted = voteRepository.existsByNeedAndUser(need, viewer);

        return toResponse(
                need,
                role,
                lat,
                lng,
                realCount,
                delayedCount,
                userHasVoted
        );
    }

    private List<NeedDtos.NeedResponse> nearbyResponses(
            User viewer,
            Role responseRole,
            double lat,
            double lng,
            double radiusKm,
            int limit
    ) {
        List<Need> needs = nearbyNeeds(lat, lng, radiusKm);
        Map<Long, Long> realCounts = voteCounts(needs, false);
        Map<Long, Long> delayedCounts = voteCounts(needs, true);
        Set<Long> votedNeedIds = votedNeedIds(needs, viewer);

        return needs.stream()
                .sorted(Comparator
                        .comparingLong((Need need) -> realCounts.getOrDefault(need.getId(), 0L)).reversed()
                        .thenComparing(Need::getCreatedAt, Comparator.reverseOrder()))
                .limit(limit)
                .map(need -> toResponse(
                        need,
                        responseRole,
                        lat,
                        lng,
                        realCounts.getOrDefault(need.getId(), 0L),
                        delayedCounts.getOrDefault(need.getId(), 0L),
                        votedNeedIds.contains(need.getId())
                ))
                .toList();
    }

    private long localNeedCount(User user) {
        return nearbyNeeds(user.getLatitude(), user.getLongitude(), DEFAULT_BUSINESS_RADIUS_KM).size();
    }

    private List<Need> nearbyNeeds(double lat, double lng, double radiusKm) {
        GeoBounds bounds = GeoBounds.around(lat, lng, radiusKm);
        return needRepository.findWithinBounds(bounds.minLat(), bounds.maxLat(), bounds.minLng(), bounds.maxLng())
                .stream()
                .filter(need -> GeoUtils.distanceKm(lat, lng, need.getLatitude(), need.getLongitude()) <= radiusKm)
                .toList();
    }

    private Map<Long, Long> voteCounts(List<Need> needs, boolean delayed) {
        List<Long> ids = needs.stream().map(Need::getId).toList();
        if (ids.isEmpty()) {
            return Map.of();
        }

        Instant cutoff = Instant.now().minusSeconds(voteDelayDays * 86_400L);
        List<VoteRepository.NeedVoteCount> counts = delayed
                ? voteRepository.delayedCountByNeedIds(ids, cutoff)
                : voteRepository.countByNeedIds(ids);

        return counts.stream()
                .collect(Collectors.toMap(VoteRepository.NeedVoteCount::getNeedId, VoteRepository.NeedVoteCount::getVoteCount));
    }

    private Set<Long> votedNeedIds(List<Need> needs, User user) {
        List<Long> ids = needs.stream().map(Need::getId).toList();
        if (ids.isEmpty()) {
            return Set.of();
        }
        return voteRepository.votedNeedIds(ids, user);
    }

    private NeedDtos.NeedResponse toResponse(
            Need need,
            Role role,
            double lat,
            double lng,
            long realCount,
            long delayedCount,
            boolean userHasVoted
    ) {
        String rankLabel = realCount >= 10 ? "HOT" : realCount >= 3 ? "RISING" : "NORMAL";
        boolean businessViewer = role == Role.BUSINESS || role == Role.ADMIN;

        return new NeedDtos.NeedResponse(
                need.getId(),
                need.getTitle(),
                need.getDescription(),
                need.getCategory(),
                need.getAreaName(),
                rankLabel,
                businessViewer ? realCount : delayedCount,
                businessViewer ? realCount : null,
                userHasVoted,
                GeoUtils.distanceKm(lat, lng, need.getLatitude(), need.getLongitude()),
                need.getCreatedAt()
        );
    }

    private void requireResident(User user, String message) {
        if (user.getRole() != Role.RESIDENT) {
            throw new IllegalArgumentException(message);
        }
    }

    private User currentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email).orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    private record GeoBounds(double minLat, double maxLat, double minLng, double maxLng) {
        static GeoBounds around(double lat, double lng, double radiusKm) {
            double latDelta = radiusKm / 111.0;
            double cosLat = Math.cos(Math.toRadians(lat));
            double lngDelta = Math.abs(cosLat) < 0.01 ? 180.0 : radiusKm / (111.0 * cosLat);

            return new GeoBounds(
                    Math.max(-90.0, lat - latDelta),
                    Math.min(90.0, lat + latDelta),
                    Math.max(-180.0, lng - lngDelta),
                    Math.min(180.0, lng + lngDelta)
            );
        }
    }
}
