package com.localneeds.need;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface NeedRepository extends JpaRepository<Need, Long> {

    @Query("""
            select n from Need n
            where n.latitude between :minLat and :maxLat
              and n.longitude between :minLng and :maxLng
            order by n.createdAt desc
            """)
    List<Need> findWithinBounds(
            @Param("minLat") double minLat,
            @Param("maxLat") double maxLat,
            @Param("minLng") double minLng,
            @Param("maxLng") double maxLng
    );
}
