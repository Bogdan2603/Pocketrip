package ro.pocketrip.services;

import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;
import ro.pocketrip.models.Trip;
import ro.pocketrip.models.User;
import ro.pocketrip.repositories.TripRepository;
import ro.pocketrip.repositories.UserRepository;
import ro.pocketrip.services.exceptions.TripNotFoundException;
import ro.pocketrip.services.exceptions.UserNotFoundException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class TripService
{
    private final TripRepository trips;
    private final UserRepository users;

    public TripService(TripRepository trips, UserRepository users)
    {
        this.trips = trips;
        this.users = users;
    }

    public List<Trip> getForUser(Long userId)
    {
        if (!users.existsById(userId))
        {
            throw new UserNotFoundException(userId);
        }
        return trips.findByUserIdAndDeletedAtIsNull(userId);
    }

    public Trip getById(Long id)
    {
        Trip trip = trips.findById(id)
                .orElseThrow(() -> new TripNotFoundException(id));
        if (trip.getDeletedAt() != null)
        {          // ștearsă = nu există pentru client
            throw new TripNotFoundException(id);
        }
        return trip;
    }

    public Trip create(Long userId, Trip data)
    {
        User user = users.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId));
        data.setId(null);
        data.setUser(user);
        data.setCreatedAt(LocalDateTime.now());
        data.setDeletedAt(null);
        return trips.save(data);
    }

    @Transactional
    public Trip update(Long id, Trip data)
    {
        Trip existing = getById(id);
        existing.setTitle(data.getTitle());
        existing.setDescription(data.getDescription());
        existing.setStartDate(data.getStartDate());
        existing.setEndDate(data.getEndDate());
        return trips.save(existing);
    }

    @Transactional
    public void delete(Long id)
    {
        Trip trip = getById(id);
        trip.setDeletedAt(LocalDateTime.now());
        trips.save(trip);
    }

}
