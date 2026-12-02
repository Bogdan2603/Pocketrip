package ro.pocketrip.dto;

import jakarta.validation.constraints.NotBlank;

public record VerifyEmailRequest
        (
        @NotBlank(message = "Codul este obligatoriu") String token
) {}
