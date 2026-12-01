package ro.pocketrip.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record PlanDto(
        Long id,
        @NotBlank @Size(max = 50) String name,
        @NotNull @PositiveOrZero BigDecimal price,
        @Positive Integer maxUsesPerDay,
        @Positive Integer maxUsesPerMonth,
        boolean mapEnabled,
        boolean pdfExportEnabled,
        @NotNull @PositiveOrZero BigDecimal extraPrice
)
{
}
