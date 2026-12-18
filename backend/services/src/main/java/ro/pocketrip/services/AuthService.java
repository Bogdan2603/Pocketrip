package ro.pocketrip.services;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ro.pocketrip.models.Plan;
import ro.pocketrip.models.User;
import ro.pocketrip.repositories.PlanRepository;
import ro.pocketrip.repositories.UserRepository;
import ro.pocketrip.services.exceptions.BusinessRuleException;
import ro.pocketrip.services.exceptions.InvalidCredentialsException;

import java.math.BigDecimal;
import java.util.Map;


@Service
public class AuthService
{
    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository users;
    private final PlanRepository plans;
    private final UserService userService;
    private final SubscriptionService subscriptionService;
    private final ActivityService activity;
    private final PasswordEncoder encoder;

    public AuthService(UserRepository users, PlanRepository plans, UserService userService, SubscriptionService subscriptionService, ActivityService activity, PasswordEncoder encoder)
    {
        this.users = users;
        this.plans = plans;
        this.userService = userService;
        this.subscriptionService = subscriptionService;
        this.activity = activity;
        this.encoder = encoder;
    }

    // contul + abonamentul Free, totul sau nimic
    @Transactional
    public User register(String email, String rawPassword, String displayName, String language)
    {
        if (users.existsByEmail(email))
        {
            throw new BusinessRuleException("Exista deja un cont cu acest e-mail");
        }
        Plan free = plans.findFirstByPriceAndDeletedAtIsNull(BigDecimal.ZERO)
                .orElseThrow(() -> new BusinessRuleException("Nu exista un plan gratuit activ"));

        User u = new User();
        u.setEmail(email);
        u.setDisplayName(displayName);
        u.setPreferredLanguage(language);
        u.setRole("USER");                          // la inregistrare nimeni nu devine ADMIN
        User saved = userService.create(u, rawPassword);

        subscriptionService.changePlan(saved.getId(), free.getId());
        log.info("Cont nou: user {} pe planul {}", saved.getId(), free.getName());
        return saved;
    }

    public User authenticate(String email, String rawPassword)
    {
        User user = users.findByEmail(email)
                .orElseThrow(InvalidCredentialsException::new);
        if (!encoder.matches(rawPassword, user.getPasswordHash()))
        {
            log.warn("Parola gresita pentru user {}", user.getId());
            throw new InvalidCredentialsException();
        }
        activity.record(user, null, "LOGIN", Map.of());
        return user;
    }

}
