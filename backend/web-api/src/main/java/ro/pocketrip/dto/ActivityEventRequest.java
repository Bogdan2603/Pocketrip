package ro.pocketrip.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import java.util.Map;

public record ActivityEventRequest(
        Long tripId,
        @NotBlank(message = "Tipul este obligatoriu")
        @Pattern(regexp = "LOGIN|LOGOUT|TRIP_OPENED|EXTRA_OFFER_SHOWN|EXTRA_OFFER_DECLINED|PDF_EXPORTED|MAP_OPENED|PIN_MOVED|PRICING_VIEWED|UPGRADE_STARTED|UPGRADE_CANCELLED",
                message = "Tip de eveniment invalid")
        String eventType,
        Map<String, Object> properties
) {}