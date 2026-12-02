package ro.pocketrip.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ro.pocketrip.models.Payment;

import java.util.List;


public interface PaymentRepository extends JpaRepository <Payment, Long>
{
    List<Payment> findByUserIdOrderByCreatedAtDesc(Long userId);
}
