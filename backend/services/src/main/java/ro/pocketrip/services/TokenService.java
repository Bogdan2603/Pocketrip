package ro.pocketrip.services;

import jakarta.transaction.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import ro.pocketrip.models.User;
import ro.pocketrip.models.UserToken;
import ro.pocketrip.repositories.UserRepository;
import ro.pocketrip.repositories.UserTokenRepository;
import ro.pocketrip.services.exceptions.BusinessRuleException;
import ro.pocketrip.services.exceptions.InvalidTokenException;
import ro.pocketrip.services.exceptions.UserNotFoundException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

@Service
public class TokenService
{

    private static final Logger log = LoggerFactory.getLogger(TokenService.class);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserTokenRepository tokens;
    private final UserRepository users;
    private final PasswordEncoder encoder;

    public TokenService(UserTokenRepository tokens, UserRepository users, PasswordEncoder encoder)
    {
        this.tokens = tokens;
        this.users = users;
        this.encoder = encoder;
    }

    // ---------- confirmarea e-mailului ----------

    public void requestEmailVerification(Long userId)
    {
        User user = users.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId));
        if (user.getEmailVerifiedAt() != null) {
            throw new BusinessRuleException("E-mailul este deja confirmat");
        }
        String code = create(user, "VERIFY_EMAIL", Duration.ofHours(24));
        log.info("[EMAIL simulat] Catre {}: confirma contul la http://localhost:3000/confirmare?token={}",
                user.getEmail(), code);
    }

    @Transactional
    public void verifyEmail(String code) {
        UserToken t = findValid(code, "VERIFY_EMAIL");
        t.getUser().setEmailVerifiedAt(LocalDateTime.now());
        t.setUsedAt(LocalDateTime.now());
    }

    // ---------- resetarea parolei ----------

    public void requestPasswordReset(String email)
    {
        Optional<User> user = users.findByEmail(email);
        if (user.isEmpty()) {
            log.info("Cerere de resetare pentru un e-mail inexistent");
            return;      // nu spunem clientului că e-mailul nu există
        }
        String code = create(user.get(), "RESET_PASSWORD", Duration.ofHours(1));
        log.info("[EMAIL simulat] Catre {}: reseteaza parola la http://localhost:3000/resetare?token={}",
                email, code);
    }

    @Transactional
    public void resetPassword(String code, String newPassword)
    {
        UserToken t = findValid(code, "RESET_PASSWORD");
        t.getUser().setPasswordHash(encoder.encode(newPassword));
        t.setUsedAt(LocalDateTime.now());
    }

    // ---------- intern ----------

    // creează codul, salvează doar hash-ul, întoarce codul în clar (pentru „e-mail")
    private String create(User user, String purpose, Duration validity)
    {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String code = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        UserToken t = new UserToken();
        t.setUser(user);
        t.setTokenHash(sha256(code));
        t.setPurpose(purpose);
        t.setCreatedAt(LocalDateTime.now());
        t.setExpiresAt(LocalDateTime.now().plus(validity));
        tokens.save(t);
        return code;
    }

    private UserToken findValid(String code, String purpose) {

        UserToken t = tokens.findByTokenHashAndPurpose(sha256(code), purpose)
                .orElseThrow(InvalidTokenException::new);
        if (t.getUsedAt() != null || t.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new InvalidTokenException();
        }
        return t;
    }

    private static String sha256(String text)
    {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                    .digest(text.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);   // SHA-256 există în orice Java
        }
    }
}