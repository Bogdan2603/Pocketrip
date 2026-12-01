package ro.pocketrip.services;

import java.math.BigDecimal;

public record UsageResult(
        long usedToday,
        Integer limitToday,
        long usedThisMonth,
        Integer limitThisMonth,
        boolean canGenerate,
        BigDecimal extraPrice
)
{
}
