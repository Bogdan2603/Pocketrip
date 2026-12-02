package ro.pocketrip.services;

import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;
import ro.pocketrip.models.Trip;
import ro.pocketrip.models.TripMember;
import ro.pocketrip.models.User;
import ro.pocketrip.repositories.TripMemberRepository;
import ro.pocketrip.repositories.UserRepository;
import ro.pocketrip.services.exceptions.BusinessRuleException;
import ro.pocketrip.services.exceptions.TripMemberNotFoundException;
import ro.pocketrip.services.exceptions.UserNotFoundException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class TripMemberService
{
    private final TripMemberRepository members;
    private final UserRepository users;
    private final TripService tripService;

    public TripMemberService(TripMemberRepository members, UserRepository users, TripService tripService)
    {
        this.members = members;
        this.users = users;
        this.tripService = tripService;
    }

    public List<TripMember> getMembers(Long tripId)
    {
        tripService.getById(tripId);
        return members.findByTripId(tripId);
    }

    public List<Trip> getSharedWith(Long userId)
    {
        if (!users.existsById(userId)) {
            throw new UserNotFoundException(userId);
        }
        return members.findByUserIdAndTripDeletedAtIsNull(userId)
                .stream().map(TripMember::getTrip).toList();
    }

    public TripMember add(Long tripId, Long userId, String role)
    {
        Trip trip = tripService.getById(tripId);
        User user = users.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId));

        if (trip.getUser().getId().equals(userId)) {
            throw new BusinessRuleException("Proprietarul calatoriei nu poate fi adaugat ca membru");
        }
        if (members.existsByTripIdAndUserId(tripId, userId)) {
            throw new BusinessRuleException("Utilizatorul " + userId + " este deja membru al calatoriei");
        }

        TripMember m = new TripMember();
        m.setTrip(trip);
        m.setUser(user);
        m.setRole(role != null ? role : "VIEWER");
        m.setAddedAt(LocalDateTime.now());
        return members.save(m);
    }

    @Transactional
    public TripMember changeRole(Long tripId, Long userId, String role)
    {
        TripMember m = find(tripId, userId);
        m.setRole(role);
        return members.save(m);
    }

    public void remove(Long tripId, Long userId)
    {
        members.delete(find(tripId, userId));
    }

    private TripMember find(Long tripId, Long userId)
    {
        tripService.getById(tripId);
        return members.findByTripIdAndUserId(tripId, userId)
                .orElseThrow(() -> new TripMemberNotFoundException(tripId, userId));
    }

}
