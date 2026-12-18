package ro.pocketrip.controllers;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import ro.pocketrip.dto.CurrentSubscriptionDto;
import ro.pocketrip.dto.UserCreateRequest;
import ro.pocketrip.dto.UserDto;
import ro.pocketrip.mappers.PlanMapper;
import ro.pocketrip.mappers.UserMapper;
import ro.pocketrip.models.Subscription;
import ro.pocketrip.models.User;
import ro.pocketrip.security.AccessChecker;
import ro.pocketrip.services.SubscriptionService;
import ro.pocketrip.services.UserService;

import java.util.List;

@RestController
@RequestMapping("api/users")
public class UserController
{
    private final UserService userService;
    private final UserMapper userMapper;
    private final AccessChecker access;

    private final SubscriptionService subscriptionService;
    private final PlanMapper planMapper;

    public UserController(UserService userService, UserMapper userMapper, AccessChecker access, SubscriptionService subscriptionService, PlanMapper planMapper)
    {
        this.userService = userService;
        this.userMapper = userMapper;
        this.access = access;
        this.subscriptionService = subscriptionService;
        this.planMapper = planMapper;
    }

    @GetMapping
    public List<UserDto> getAll()
    {
        return userService.getAll().stream().map(userMapper::toDto).toList();
    }

    @GetMapping("/{id}")
    @PreAuthorize("@access.isSelfOrAdmin(#userId, authentication)")
    public ResponseEntity<UserDto> getById(@PathVariable Long id)
    {
        return userService.getById(id).map(userMapper::toDto)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<UserDto> create(@Valid @RequestBody UserCreateRequest request)
    {
        User user = new User();
        user.setEmail(request.email());
        user.setRole(request.role());
        user.setDisplayName(request.displayName());
        user.setPreferredLanguage(request.preferredLanguage());

        User saved = userService.create(user, request.password());
        return ResponseEntity.status(HttpStatus.CREATED).body(userMapper.toDto(saved));
    }

    @PutMapping("/{id}")
    @PreAuthorize("@access.isSelfOrAdmin(#id, authentication)")
    public ResponseEntity<UserDto> update(@PathVariable Long id, @Valid @RequestBody UserDto userDto, Authentication auth)
    {
        if (!access.isAdmin(auth)) {
            userDto = new UserDto(userDto.id(), userDto.email(), null, userDto.displayName(),
                    userDto.preferredLanguage(), userDto.emailVerifiedAt());
        }
        User updated = userService.update(id, userMapper.toEntity(userDto));
        return ResponseEntity.ok(userMapper.toDto(updated));
    }

    @GetMapping("/{userId}/subscription")
    @PreAuthorize("@access.isSelfOrAdmin(#userId, authentication)")
    public CurrentSubscriptionDto currentSubscription(@PathVariable Long userId)
    {
        Subscription s = subscriptionService.getActive(userId);
        return new CurrentSubscriptionDto(
                s.getId(),
                s.getStartDate(),
                s.getStatus(),
                planMapper.toDto(s.getPlan())
        );
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("@access.isSelfOrAdmin(#userId, authentication)")
    public ResponseEntity<Void> delete(@PathVariable Long id)
    {
        userService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
