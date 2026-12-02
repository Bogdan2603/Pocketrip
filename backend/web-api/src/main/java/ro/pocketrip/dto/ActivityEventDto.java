package ro.pocketrip.dto;

import java.time.LocalDateTime;
import java.util.Map;

public record ActivityEventDto(
        Long id,
        Long userId,
        Long tripId,
        String eventType,
        Map<String, Object> properties,
        LocalDateTime createdAt
) {}