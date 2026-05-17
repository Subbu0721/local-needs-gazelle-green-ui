package com.localneeds.need;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public class NeedDtos {
    public record CreateNeedRequest(
            @NotBlank @Size(max = 160) String title,
            @NotBlank @Size(max = 2000) String description,
            @NotBlank @Pattern(regexp = "GROCERY|FOOD|HEALTHCARE|TRANSPORT|EDUCATION|FITNESS|OTHER") String category,
            @NotNull @DecimalMin("-90.0") @DecimalMax("90.0") Double latitude,
            @NotNull @DecimalMin("-180.0") @DecimalMax("180.0") Double longitude,
            @NotBlank @Size(max = 120) String areaName
    ) {}

    public record NeedResponse(
            Long id,
            String title,
            String description,
            String category,
            String areaName,
            String rankLabel,
            Long displayedVoteCount,
            Long realTimeVoteCount,
            Boolean userHasVoted,
            Double distanceKm,
            Instant createdAt
    ) {}
}
