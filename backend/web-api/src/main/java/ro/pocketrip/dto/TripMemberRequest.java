package ro.pocketrip.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record TripMemberRequest(
        @NotNull(message = "Utilizatorul este obligatoriu") Long userId,
        @Pattern(regexp = "VIEWER|EDITOR", message = "Rolul poate fi VIEWER sau EDITOR") String role
) {}