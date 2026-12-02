package ro.pocketrip.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PasswordResetConfirm(
        @NotBlank(message = "Codul este obligatoriu") String token,
        @NotBlank(message = "Parola este obligatorie")
        @Size(min = 8, message = "Parola trebuie sa aiba minim 8 caractere")
        String newPassword
) {}
