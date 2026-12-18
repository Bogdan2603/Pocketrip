package ro.pocketrip.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "E-mailul este obligatoriu")
        @Email(message = "E-mailul nu are un format valid")
        String email,

        @NotBlank(message = "Parola este obligatorie")
        @Size(min = 8, message = "Parola trebuie sa aiba minim 8 caractere")
        String password,

        @Size(max = 100, message = "Numele poate avea maxim 100 de caractere")
        String displayName,

        @Pattern(regexp = "ro|en", message = "Limba poate fi ro sau en")
        String preferredLanguage
) {}
