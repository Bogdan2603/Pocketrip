package ro.pocketrip.controllers;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import ro.pocketrip.dto.AuthResponse;
import ro.pocketrip.dto.LoginRequest;
import ro.pocketrip.dto.RegisterRequest;
import ro.pocketrip.dto.UserDto;
import ro.pocketrip.mappers.UserMapper;
import ro.pocketrip.models.User;
import ro.pocketrip.security.JwtService;
import ro.pocketrip.services.AuthService;
import ro.pocketrip.services.UserService;
import ro.pocketrip.services.exceptions.UserNotFoundException;

@RestController
@RequestMapping("/api")
public class AuthController
{

    private final AuthService authService;
    private final UserService userService;
    private final JwtService jwtService;
    private final UserMapper userMapper;

    public AuthController(AuthService authService, UserService userService, JwtService jwtService, UserMapper userMapper)
    {
        this.authService = authService;
        this.userService = userService;
        this.jwtService = jwtService;
        this.userMapper = userMapper;
    }

    @PostMapping("/auth/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req)
    {
        User user = authService.register(req.email(), req.password(),
                req.displayName(), req.preferredLanguage());
        // după înregistrare userul e deja logat: primește direct tokenul
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new AuthResponse(jwtService.issue(user), userMapper.toDto(user)));
    }

    @PostMapping("/auth/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req)
    {
        User user = authService.authenticate(req.email(), req.password());
        return new AuthResponse(jwtService.issue(user), userMapper.toDto(user));
    }

    // cine sunt eu, după token
    @GetMapping("/me")
    public UserDto me(@AuthenticationPrincipal Jwt jwt)
    {
        Long userId = Long.valueOf(jwt.getSubject());
        User user = userService.getById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId));
        return userMapper.toDto(user);
    }
}
