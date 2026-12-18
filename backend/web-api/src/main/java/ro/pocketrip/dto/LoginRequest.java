package ro.pocketrip.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "E-mailul este obligatoriu") String email,
        @NotBlank(message = "Parola este obligatorie") String password
) {}