package ro.pocketrip.services.exceptions;

public class TripMemberNotFoundException extends RuntimeException
{
    public TripMemberNotFoundException(Long tripId, Long userId)
    {
        super("Utilizatorul " + userId + " nu este membru al calatoriei " + tripId);
    }
}
