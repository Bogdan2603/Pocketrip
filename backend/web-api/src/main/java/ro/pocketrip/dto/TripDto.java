package ro.pocketrip.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record TripDto(
        Long id,
        Long userId,
        String title,
        String description,
        LocalDate startDate,
        LocalDate endDate,
        LocalDateTime createdAt
)
{
}
