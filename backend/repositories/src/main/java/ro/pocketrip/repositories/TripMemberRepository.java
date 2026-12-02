package ro.pocketrip.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ro.pocketrip.models.TripMember;

import java.util.List;
import java.util.Optional;


public interface TripMemberRepository extends JpaRepository< TripMember, Long>
{
    List<TripMember> findByTripId(Long id);
    Optional<TripMember> findByTripIdAndUserId(Long tripId, Long userId);
    boolean existsByTripIdAndUserId(Long tripId,Long userId);
    List<TripMember> findByUserIdAndTripDeletedAtIsNull(Long userId);
}
