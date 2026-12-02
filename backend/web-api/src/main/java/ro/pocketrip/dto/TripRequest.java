package ro.pocketrip.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record TripRequest(
        @NotBlank(message = "Titlul este obligatoriu")
        @Size(max = 255, message = "Titlul poate avea maxim 255 de caractere")
        String title,

        @Size(max = 500, message = "Descrierea poate avea maxim 500 de caractere")
        String description,

        LocalDate startDate,
        LocalDate endDate
)
{
}
