package ro.pocketrip.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ro.pocketrip.models.Plan;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;


public interface PlanRepository extends JpaRepository<Plan,Long>
{
    List<Plan> findByDeletedAtIsNull();
    Optional<Plan> findFirstByPriceAndDeletedAtIsNull(BigDecimal price);
}
