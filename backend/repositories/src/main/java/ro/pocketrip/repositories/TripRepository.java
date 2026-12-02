package ro.pocketrip.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ro.pocketrip.models.Trip;

import java.util.List;


public interface TripRepository extends JpaRepository<Trip, Long>
{
    List<Trip> findByUserIdAndDeletedAtIsNull(Long userId);
}
