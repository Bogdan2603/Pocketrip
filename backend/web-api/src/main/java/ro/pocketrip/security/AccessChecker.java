package ro.pocketrip.security;

import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

@Component("access")
public class AccessChecker
{

    // id-ul din URL e chiar userul logat, sau userul logat e admin
    public boolean isSelfOrAdmin(Long userId, Authentication auth)
    {
        return auth.getName().equals(String.valueOf(userId)) || isAdmin(auth);
    }

    public boolean isAdmin(Authentication auth)
    {
        return auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }
}