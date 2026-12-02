package ro.pocketrip.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentDto(
        Long id,
        Long userId,
        Long subscriptionId,
        Long generationId,
        BigDecimal amount,
        String purpose,
        String status,
        LocalDateTime createdAt,
        LocalDateTime paidAt
)
{
}
