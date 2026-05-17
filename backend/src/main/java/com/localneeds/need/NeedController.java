package com.localneeds.need;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.data.domain.Page;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/needs")
public class NeedController {
    private final NeedService service;

    public NeedController(NeedService service) {
        this.service = service;
    }

    @GetMapping
    Page<NeedDtos.NeedResponse> feed(
            @RequestParam @DecimalMin("-90.0") @DecimalMax("90.0") double lat,
            @RequestParam @DecimalMin("-180.0") @DecimalMax("180.0") double lng,
            @RequestParam(defaultValue = "5") @DecimalMin("0.1") @DecimalMax("50.0") double radiusKm,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(50) int size
    ) {
        return service.feed(lat, lng, radiusKm, page, size);
    }

    @PostMapping
    NeedDtos.NeedResponse create(@Valid @RequestBody NeedDtos.CreateNeedRequest request) {
        return service.create(request);
    }

    @PostMapping("/{id}/vote")
    NeedDtos.NeedResponse vote(@PathVariable Long id) {
        return service.toggleVote(id);
    }
}
