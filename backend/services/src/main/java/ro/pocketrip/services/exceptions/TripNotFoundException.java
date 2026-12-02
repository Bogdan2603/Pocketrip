package ro.pocketrip.services.exceptions;

public class TripNotFoundException extends RuntimeException
{
    public TripNotFoundException(Long id)
    {
        super("Calatoria cu id " + id + " nu a fost gasita");
    }
}
