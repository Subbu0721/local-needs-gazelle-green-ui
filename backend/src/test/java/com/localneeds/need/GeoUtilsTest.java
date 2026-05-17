package com.localneeds.need;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class GeoUtilsTest {

    @Test
    void distanceForSamePointIsZero() {
        assertThat(GeoUtils.distanceKm(17.4, 78.4, 17.4, 78.4)).isZero();
    }

    @Test
    void distanceIsUsefulForFiveKilometerFiltering() {
        double distance = GeoUtils.distanceKm(17.4, 78.4, 17.43, 78.4);

        assertThat(distance).isBetween(3.0, 4.0);
    }
}
