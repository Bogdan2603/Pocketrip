package ro.pocketrip.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ro.pocketrip.models.ActivityEvent;

import java.time.LocalDateTime;
import java.util.List;


public interface ActivityEventRepository extends JpaRepository<ActivityEvent, Long>
{
    List<ActivityEvent> findByUserIdOrderByCreatedAtDesc(Long userId);
    long countByEventTypeAndCreatedAtBetween(String eventType, LocalDateTime from, LocalDateTime to);
}