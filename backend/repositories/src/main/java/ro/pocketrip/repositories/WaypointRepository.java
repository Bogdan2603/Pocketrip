package ro.pocketrip.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ro.pocketrip.models.Waypoint;

import java.util.List;

public interface WaypointRepository extends JpaRepository <Waypoint, Long>
{
    List<Waypoint> findByTripIdOrderByStartTimeAsc(Long tripId);
}
