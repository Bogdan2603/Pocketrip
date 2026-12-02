package ro.pocketrip.services;

import jakarta.transaction.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import ro.pocketrip.models.Plan;
import ro.pocketrip.models.RouteSegment;
import ro.pocketrip.models.Trip;
import ro.pocketrip.models.Waypoint;
import ro.pocketrip.repositories.RouteSegmentRepository;
import ro.pocketrip.repositories.SubscriptionRepository;
import ro.pocketrip.services.exceptions.NoActiveSubscriptionException;
import ro.pocketrip.services.exceptions.PremiumFeatureException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class RouteService
{

    private static final Logger log = LoggerFactory.getLogger(RouteService.class);

    private static final double EARTH_RADIUS_M = 6_371_000;
    private static final double ROAD_FACTOR = 1.25;     // drumurile nu sunt în linie dreaptă
    private static final Map<String, Double> SPEED_KMH = Map.of("WALK", 5.0, "CAR", 40.0);

    private final RouteSegmentRepository segments;
    private final SubscriptionRepository subscriptions;
    private final TripService tripService;
    private final WaypointService waypointService;

    public RouteService(RouteSegmentRepository segments, SubscriptionRepository subscriptions,
                        TripService tripService, WaypointService waypointService)
    {
        this.segments = segments;
        this.subscriptions = subscriptions;
        this.tripService = tripService;
        this.waypointService = waypointService;
    }

    @Transactional
    public List<RouteSegment> getRoute(Long tripId, String mode)
    {
        Trip trip = tripService.getById(tripId);
        checkMapEnabled(trip.getUser().getId());

        List<Waypoint> points = waypointService.getForTrip(tripId).stream()
                .filter(w -> w.getLatitude() != null && w.getLongitude() != null)
                .toList();

        List<RouteSegment> route = new ArrayList<>();
        for (int i = 0; i + 1 < points.size(); i++) {
            route.add(getOrCalculate(points.get(i), points.get(i + 1), mode));
        }
        return route;
    }

    // regula de business: harta e doar pentru planurile cu map_enabled
    private void checkMapEnabled(Long ownerId)
    {
        Plan plan = subscriptions.findByUserIdAndStatus(ownerId, "ACTIVE")
                .orElseThrow(() -> new NoActiveSubscriptionException(ownerId))
                .getPlan();
        if (!plan.isMapEnabled()) {
            throw new PremiumFeatureException(
                    "Harta cu rute nu este inclusa in planul " + plan.getName() + ". Treci pe Premium.");
        }
    }

    private RouteSegment getOrCalculate(Waypoint from, Waypoint to, String mode)
    {
        Optional<RouteSegment> cached =
                segments.findByFromWaypointIdAndToWaypointIdAndMode(from.getId(), to.getId(), mode);

        if (cached.isPresent() && !isStale(cached.get(), from, to)) {
            return cached.get();                                // deja calculat, nu mai recalculăm
        }

        RouteSegment s = cached.orElseGet(RouteSegment::new);
        s.setFromWaypoint(from);
        s.setToWaypoint(to);
        s.setMode(mode);

        int distance = (int) Math.round(haversine(from, to) * ROAD_FACTOR);
        int minutes = (int) Math.ceil(distance / 1000.0 / SPEED_KMH.get(mode) * 60);

        s.setDistanceM(distance);
        s.setDurationMin(minutes);
        s.setGeometry(from.getLatitude() + "," + from.getLongitude() + ";"
                + to.getLatitude() + "," + to.getLongitude());
        s.setCalculatedAt(LocalDateTime.now());

        log.info("Ruta {} calculata: {} -> {}, {} m, {} min",
                mode, from.getTitle(), to.getTitle(), distance, minutes);
        return segments.save(s);
    }

    // dacă o oprire a fost mutată după calcul, ruta salvată nu mai e corectă
    private boolean isStale(RouteSegment s, Waypoint from, Waypoint to)
    {
        return isAfter(from.getUpdatedAt(), s.getCalculatedAt())
                || isAfter(to.getUpdatedAt(), s.getCalculatedAt());
    }

    private boolean isAfter(LocalDateTime changed, LocalDateTime calculated)
    {
        return changed != null && changed.isAfter(calculated);
    }

    // distanța în linie dreaptă pe suprafața Pământului, în metri
    private double haversine(Waypoint a, Waypoint b)
    {
        double lat1 = Math.toRadians(a.getLatitude().doubleValue());
        double lat2 = Math.toRadians(b.getLatitude().doubleValue());
        double dLat = lat2 - lat1;
        double dLng = Math.toRadians(b.getLongitude().doubleValue() - a.getLongitude().doubleValue());

        double h = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
    }
}