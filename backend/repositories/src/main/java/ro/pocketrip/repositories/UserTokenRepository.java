package ro.pocketrip.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ro.pocketrip.models.User;
import ro.pocketrip.models.UserToken;

import java.util.Optional;

public interface UserTokenRepository extends JpaRepository<UserToken, Long>
{
    Optional<UserToken> findByTokenHashAndPurpose(String tokenHash, String purpose);
}