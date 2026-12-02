package ro.pocketrip.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record WaypointRequest(
        @NotBlank(message = "Titlul este obligatoriu")
        @Size(max = 255) String title,

        @NotBlank(message = "Tipul este obligatoriu")
        @Pattern(regexp = "AIRPORT|STATION|HOTEL|ATTRACTION|RESTAURANT|EVENT|OTHER",
                message = "Tip invalid")
        String type,

        @NotNull(message = "Ora de inceput este obligatorie")
        LocalDateTime startTime,
        LocalDateTime endTime,

        @Size(max = 500) String address,

        @Pattern(regexp = "[A-Z]{2}", message = "Codul tarii trebuie sa aiba 2 litere mari, ex. IT")
        String countryCode,

        @Size(max = 100) String city,

        @DecimalMin("-90") @DecimalMax("90") BigDecimal latitude,
        @DecimalMin("-180") @DecimalMax("180") BigDecimal longitude,

        @Size(max = 100) String bookingCode
) {}
