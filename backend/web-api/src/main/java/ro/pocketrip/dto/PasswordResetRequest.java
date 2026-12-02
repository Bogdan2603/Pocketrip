package ro.pocketrip.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record PasswordResetRequest(
        @NotBlank(message = "E-mailul este obligatoriu")
        @Email(message = "E-mailul nu are un format valid")
        String email
) {}
