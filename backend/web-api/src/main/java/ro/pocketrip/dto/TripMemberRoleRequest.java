package ro.pocketrip.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record TripMemberRoleRequest(
        @NotBlank(message = "Rolul este obligatoriu")
        @Pattern(regexp = "VIEWER|EDITOR", message = "Rolul poate fi VIEWER sau EDITOR")
        String role
) {}
