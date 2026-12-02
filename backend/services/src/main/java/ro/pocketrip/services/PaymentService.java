package ro.pocketrip.services;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import ro.pocketrip.models.Generation;
import ro.pocketrip.models.Payment;
import ro.pocketrip.models.Subscription;
import ro.pocketrip.models.User;
import ro.pocketrip.repositories.PaymentRepository;
import ro.pocketrip.repositories.UserRepository;
import ro.pocketrip.services.exceptions.UserNotFoundException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class PaymentService
{
    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final PaymentRepository payments;
    private final UserRepository users;

    public PaymentService(PaymentRepository payments, UserRepository users)
    {
        this.payments = payments;
        this.users = users;
    }

    public List<Payment> getForUser(Long userId)
    {
        if (!users.existsById(userId)) {
            throw new UserNotFoundException(userId);
        }
        return payments.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public Payment payForExtraGeneration(Generation generation, BigDecimal amount)
    {
        Payment p = newPaid(generation.getUser(), amount, "EXTRA_GENERATION");
        p.setGeneration(generation);
        return payments.save(p);
    }

    public Payment payForSubscription(Subscription subscription)
    {
        Payment p = newPaid(subscription.getUser(), subscription.getPlan().getPrice(), "SUBSCRIPTION");
        p.setSubscription(subscription);
        return payments.save(p);
    }

    private Payment newPaid(User user, BigDecimal amount, String purpose)
    {
        LocalDateTime now = LocalDateTime.now();
        Payment p = new Payment();
        p.setUser(user);
        p.setAmount(amount);
        p.setPurpose(purpose);
        p.setStatus("PAID");
        p.setCreatedAt(now);
        p.setPaidAt(now);
        log.info("Plata simulata {} de {} EUR pentru user {}", purpose, amount, user.getId());
        return p;
    }
}
