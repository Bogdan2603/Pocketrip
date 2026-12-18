package ro.pocketrip.controllers;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import ro.pocketrip.dto.PasswordResetConfirm;
import ro.pocketrip.dto.PasswordResetRequest;
import ro.pocketrip.dto.VerifyEmailRequest;
import ro.pocketrip.services.TokenService;

@RestController
@RequestMapping("/api")
public class TokenController
{

    private final TokenService service;

    public TokenController(TokenService service)
    {
        this.service = service;
    }

    @PostMapping("/users/{userId}/verify-email/request")
    @PreAuthorize("@access.isSelfOrAdmin(#userId, authentication)")
    public ResponseEntity<Void> requestVerification(@PathVariable Long userId)
    {
        service.requestEmailVerification(userId);
        return ResponseEntity.accepted().build();          // 202: „am trimis e-mailul"
    }

    @PostMapping("/auth/verify-email")
    public ResponseEntity<Void> verify(@Valid @RequestBody VerifyEmailRequest req)
    {
        service.verifyEmail(req.token());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/auth/password-reset/request")
    public ResponseEntity<Void> requestReset(@Valid @RequestBody PasswordResetRequest req)
    {
        service.requestPasswordReset(req.email());
        return ResponseEntity.accepted().build();          // 202 și pentru e-mail inexistent
    }

    @PostMapping("/auth/password-reset/confirm")
    public ResponseEntity<Void> confirmReset(@Valid @RequestBody PasswordResetConfirm req)
    {
        service.resetPassword(req.token(), req.newPassword());
        return ResponseEntity.noContent().build();
    }
}
