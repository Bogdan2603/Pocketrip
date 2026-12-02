package ro.pocketrip.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ro.pocketrip.models.RouteSegment;

import java.util.Optional;


public interface RouteSegmentRepository extends JpaRepository<RouteSegment, Long>
{
    Optional<RouteSegment> findByFromWaypointIdAndToWaypointIdAndMode(Long fromId, Long toId, String mode);
}