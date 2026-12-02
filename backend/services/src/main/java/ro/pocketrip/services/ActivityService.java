package ro.pocketrip.services;

import org.springframework.stereotype.Service;
import ro.pocketrip.models.ActivityEvent;
import ro.pocketrip.models.Trip;
import ro.pocketrip.models.User;
import ro.pocketrip.repositories.ActivityEventRepository;
import ro.pocketrip.repositories.UserRepository;
import ro.pocketrip.services.exceptions.UserNotFoundException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class ActivityService
{

    private final ActivityEventRepository events;
    private final UserRepository users;
    private final TripService tripService;

    public ActivityService(ActivityEventRepository events, UserRepository users, TripService tripService)
    {
        this.events = events;
        this.users = users;
        this.tripService = tripService;
    }

    public ActivityEvent record(User user, Trip trip, String type, Map<String, Object> properties)
    {
        ActivityEvent e = new ActivityEvent();
        e.setUser(user);
        e.setTrip(trip);
        e.setEventType(type);
        e.setProperties(properties);
        e.setCreatedAt(LocalDateTime.now());
        return events.save(e);
    }

    public ActivityEvent record(Long userId, Long tripId, String type, Map<String, Object> properties)
    {
        User user = users.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId));
        Trip trip = tripId == null ? null : tripService.getById(tripId);
        return record(user, trip, type, properties);
    }

    public List<ActivityEvent> getForUser(Long userId)
    {
        if (!users.existsById(userId)) {
            throw new UserNotFoundException(userId);
        }
        return events.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public long countToday(String type)
    {
        LocalDateTime start = LocalDate.now().atStartOfDay();
        return events.countByEventTypeAndCreatedAtBetween(type, start, start.plusDays(1));
    }
}