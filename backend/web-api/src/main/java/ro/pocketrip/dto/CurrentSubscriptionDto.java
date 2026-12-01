package ro.pocketrip.dto;

import java.time.LocalDate;

public record CurrentSubscriptionDto(
        Long id,
        LocalDate startDate,
        String status,
        PlanDto plan
)
{
}
