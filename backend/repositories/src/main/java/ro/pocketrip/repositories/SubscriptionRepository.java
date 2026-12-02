package ro.pocketrip.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ro.pocketrip.models.Subscription;

import java.util.Optional;


public interface SubscriptionRepository extends JpaRepository <Subscription , Long>
{
    Optional<Subscription> findByUserIdAndStatus(Long userId, String status);
}
