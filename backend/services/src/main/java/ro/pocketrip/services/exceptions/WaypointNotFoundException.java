package ro.pocketrip.services.exceptions;

public class WaypointNotFoundException extends RuntimeException
{
    public WaypointNotFoundException(Long id)
    {
        super("Oprirea cu id " + id + " nu a fost gasita");
    }
}
