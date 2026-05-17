package com.localneeds.vote;

import com.localneeds.need.Need;
import com.localneeds.user.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface VoteRepository extends JpaRepository<Vote, Long> {
    interface NeedVoteCount {
        Long getNeedId();
        long getVoteCount();
    }

    boolean existsByNeedAndUser(Need need, User user);
    Optional<Vote> findByNeedAndUser(Need need, User user);
    long countByNeed(Need need);

    @Query("select count(v) from Vote v where v.need=:need and v.createdAt <= :cutoff")
    long delayedCount(@Param("need") Need need, @Param("cutoff") Instant cutoff);

    @Query("""
            select v.need.id as needId, count(v) as voteCount
            from Vote v
            where v.need.id in :needIds
            group by v.need.id
            """)
    List<NeedVoteCount> countByNeedIds(@Param("needIds") Collection<Long> needIds);

    @Query("""
            select v.need.id as needId, count(v) as voteCount
            from Vote v
            where v.need.id in :needIds and v.createdAt <= :cutoff
            group by v.need.id
            """)
    List<NeedVoteCount> delayedCountByNeedIds(
            @Param("needIds") Collection<Long> needIds,
            @Param("cutoff") Instant cutoff
    );

    @Query("select v.need.id from Vote v where v.need.id in :needIds and v.user = :user")
    Set<Long> votedNeedIds(@Param("needIds") Collection<Long> needIds, @Param("user") User user);
}
