package ro.pocketrip.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UserCreateRequest(
        @NotBlank(message = "Email-ul este obligatoriu!")
        @Email String email,
        @NotBlank(message = "Parola este obligatorie!")
        @Size(min = 8) String password,
        @Pattern(regexp = "USER|ADMIN", message = "Rolul poate fi USER sau ADMIN")
        String role,
        @Size(max = 100, message = "Numele poate avea maxim 100 de caractere")
        String displayName,
        @Pattern(regexp = "[a-z]{2}", message = "Limba trebuie sa fie un cod din doua litere!")
        String preferredLanguage)
{
}
