package ro.pocketrip.services;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ro.pocketrip.models.Generation;
import ro.pocketrip.models.Plan;
import ro.pocketrip.models.User;
import ro.pocketrip.repositories.GenerationRepository;
import ro.pocketrip.repositories.SubscriptionRepository;
import ro.pocketrip.repositories.UserRepository;
import ro.pocketrip.services.exceptions.NoActiveSubscriptionException;
import ro.pocketrip.services.exceptions.UserNotFoundException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

@Service
public class GenerationService
{
    private final GenerationRepository generations;
    private final SubscriptionRepository subscriptions;
    private final UserRepository users;
    private final PaymentService paymentService;
    private final ActivityService activity;

    private static final Logger log = LoggerFactory.getLogger(GenerationService.class);

    public GenerationService(GenerationRepository generations, SubscriptionRepository subscriptions, UserRepository users, PaymentService paymentService, ActivityService activity)
    {
        this.generations = generations;
        this.subscriptions = subscriptions;
        this.users = users;
        this.paymentService = paymentService;
        this.activity = activity;
    }

    private boolean withinLimit(Integer limit, long used)
    {
        return limit == null || used < limit;
    }

    private Plan planOf(Long userId) {
        return subscriptions.findByUserIdAndStatus(userId, "ACTIVE")
                .orElseThrow(() -> new NoActiveSubscriptionException(userId))
                .getPlan();
    }

    public boolean canGeneratForFree(Long userId)
    {
        Plan plan = subscriptions.findByUserIdAndStatus(userId, "ACTIVE")
                .orElseThrow( () -> new NoActiveSubscriptionException(userId))
                .getPlan();

        LocalDateTime startZi = LocalDate.now().atStartOfDay();
        LocalDateTime acum = LocalDateTime.now();
        LocalDateTime startLuna = LocalDate.now().withDayOfMonth(1).atStartOfDay();

        long azi = generations.countByUserIdAndStatusAndExtraFalseAndCreatedAtBetween(userId, "SUCCESS", startZi, acum);
        long luna = generations.countByUserIdAndStatusAndExtraFalseAndCreatedAtBetween(userId, "SUCCESS", startLuna, acum);

        return withinLimit(plan.getMaxUsesPerDay(), azi) &&
                withinLimit(plan.getMaxUsesPerMonth(), luna);
    }


    @Transactional
    public GenerationResult requestGeneration(Long userId, int documentsCount, boolean acceptExtra)
    {
        User user = users.findById(userId).orElseThrow( () -> new UserNotFoundException(userId));
        Plan plan = planOf(userId);

        if( canGeneratForFree(userId))
        {
            Generation g = save(user, documentsCount, false);
            log.info("Generare GRATUITA pentru user {} ({} documente)", userId, documentsCount);
            return new GenerationResult(GenerationOutcome.FREE, BigDecimal.ZERO, g.getId());
        }

        if(acceptExtra)
        {
            Generation g = save(user, documentsCount, true);
            paymentService.payForExtraGeneration(g, plan.getExtraPrice());
            log.info("Generare EXTRA pentru user {} la pretul {}", userId, plan.getExtraPrice());
            return new GenerationResult(GenerationOutcome.EXTRA, plan.getExtraPrice(), g.getId());
        }

        // ramura FREE
        activity.record(user, null, "DOCUMENTS_UPLOADED",
                Map.of("documentsCount", documentsCount, "extra", false));

        // ramura EXTRA
                activity.record(user, null, "EXTRA_OFFER_ACCEPTED", Map.of("price", plan.getExtraPrice()));
                activity.record(user, null, "DOCUMENTS_UPLOADED",
                        Map.of("documentsCount", documentsCount, "extra", true));

        // ramura LIMIT_REACHED
                activity.record(user, null, "LIMIT_REACHED",
                        Map.of("limitDay", String.valueOf(plan.getMaxUsesPerDay()),
                                "limitMonth", String.valueOf(plan.getMaxUsesPerMonth())));

        log.warn("Limita atinsa pentru user {}, generare refuzata", userId);
        return new GenerationResult(GenerationOutcome.LIMIT_REACHED, plan.getExtraPrice(), null);
    }


    private Generation save(User user, int documentCount, boolean extra)
    {
        Generation g = new Generation();
        g.setUser(user);
        g.setDocumentsCount(documentCount);
        g.setStatus("SUCCESS");
        g.setExtra(extra);
        g.setCreatedAt(LocalDateTime.now());
        return generations.save(g);
    }

    public UsageResult usage(Long userId)
    {
        Plan plan = planOf(userId);

        LocalDate today = LocalDate.now();
        LocalDateTime dayStart   = today.atStartOfDay();
        LocalDateTime dayEnd     = today.plusDays(1).atStartOfDay();
        LocalDateTime monthStart = today.withDayOfMonth(1).atStartOfDay();
        LocalDateTime monthEnd   = today.withDayOfMonth(1).plusMonths(1).atStartOfDay();

        long usedToday = generations.countByUserIdAndStatusAndExtraFalseAndCreatedAtBetween(userId, "SUCCESS",
        dayStart, dayEnd);

        long usedMonth = generations.countByUserIdAndStatusAndExtraFalseAndCreatedAtBetween(userId, "SUCCESS",
                monthStart, monthEnd);

        boolean can = withinLimit(plan.getMaxUsesPerDay(), usedToday)
                && withinLimit(plan.getMaxUsesPerMonth(), usedMonth);

        return new UsageResult(usedToday, plan.getMaxUsesPerDay(), usedMonth,
                plan.getMaxUsesPerMonth(), can, plan.getExtraPrice());
    }
}
