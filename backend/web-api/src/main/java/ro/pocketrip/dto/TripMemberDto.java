package ro.pocketrip.dto;

import java.time.LocalDateTime;

public record TripMemberDto(
        Long id,
        Long tripId,
        Long userId,
        String userEmail,
        String role,
        LocalDateTime addedAt
) {}
