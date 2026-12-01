package ro.pocketrip.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record WaypointDto(
        Long id,
        @NotBlank(message = "Numele este obligatoriu") String name,
        String city,
        @Pattern(regexp = "[A-Z]{2}", message = "Codul tarii trebuie sa aiba 2 litere mari, ex. RO") String countryCode
)
{
}
