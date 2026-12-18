package ro.pocketrip.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import ro.pocketrip.models.User;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class JwtService
{
    private final JwtEncoder encoder;
    private final long validityHours;

    public JwtService(JwtEncoder encoder, @Value("${pocketrip.jwt.validity-hours}") long validityHours)
    {
        this.encoder = encoder;
        this.validityHours = validityHours;
    }

    public String issue(User user)
    {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("pocketrip")
                .issuedAt(now)
                .expiresAt(now.plus(validityHours, ChronoUnit.HOURS))
                .subject(String.valueOf(user.getId()))   // cine e: id-ul userului
                .claim("email", user.getEmail())
                .claim("role", user.getRole())
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }
}
