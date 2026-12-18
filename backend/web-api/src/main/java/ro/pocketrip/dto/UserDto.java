package ro.pocketrip.dto;

import java.time.LocalDateTime;

public record UserDto(Long id, String email, String role, String displayName, String preferredLanguage, LocalDateTime emailVerifiedAt)
{
}
