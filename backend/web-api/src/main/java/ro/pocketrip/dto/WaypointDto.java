package ro.pocketrip.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record WaypointDto(
        Long id,
        Long tripId,
        Long generationId,
        String title,
        String type,
        LocalDateTime startTime,
        LocalDateTime endTime,
        String address,
        String countryCode,
        String city,
        BigDecimal latitude,
        BigDecimal longitude,
        String bookingCode,
        boolean edited,
        LocalDateTime updatedAt
) {}
