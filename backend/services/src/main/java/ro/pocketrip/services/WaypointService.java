package ro.pocketrip.services;

import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;
import ro.pocketrip.models.Trip;
import ro.pocketrip.models.Waypoint;
import ro.pocketrip.repositories.WaypointRepository;
import ro.pocketrip.services.exceptions.WaypointNotFoundException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class WaypointService
{
    private final WaypointRepository waypoints;
    private final TripService tripService;
    private final ActivityService activity;

    public WaypointService(WaypointRepository waypoints, TripService tripService, ActivityService activity)
    {
        this.waypoints = waypoints;
        this.tripService = tripService;
        this.activity = activity;
    }

    public List<Waypoint> getForTrip(Long tripId)
    {
        tripService.getById(tripId);          // 404 dacă nu există sau e ștearsă
        return waypoints.findByTripIdOrderByStartTimeAsc(tripId);
    }

    public Waypoint getById(Long id)
    {
        Waypoint w = waypoints.findById(id)
                .orElseThrow(() -> new WaypointNotFoundException(id));
        if (w.getTrip().getDeletedAt() != null) {
            throw new WaypointNotFoundException(id);   // călătoria e ștearsă
        }
        return w;
    }

    public Waypoint create(Long tripId, Waypoint data)
    {
        Trip trip = tripService.getById(tripId);
        data.setId(null);
        data.setTrip(trip);
        data.setGeneration(null);             // adăugată manual
        data.setEdited(false);
        data.setUpdatedAt(null);
        return waypoints.save(data);
    }

    @Transactional
    public Waypoint update(Long id, Waypoint data)
    {
        Waypoint w = getById(id);
        w.setTitle(data.getTitle());
        w.setType(data.getType());
        w.setStartTime(data.getStartTime());
        w.setEndTime(data.getEndTime());
        w.setAddress(data.getAddress());
        w.setCountryCode(data.getCountryCode());
        w.setCity(data.getCity());
        w.setLatitude(data.getLatitude());
        w.setLongitude(data.getLongitude());
        w.setBookingCode(data.getBookingCode());
        w.setEdited(true);                    // corectată manual de utilizator
        w.setUpdatedAt(LocalDateTime.now());

        activity.record(w.getTrip().getUser(), w.getTrip(), "WAYPOINT_EDITED",
                Map.of("waypointId", w.getId(), "field", "manual"));

        return waypoints.save(w);
    }

    public void delete(Long id)
    {
        waypoints.delete(getById(id));
    }
}