package ro.pocketrip.services.exceptions;

public class InvalidCredentialsException extends RuntimeException
{
    public InvalidCredentialsException()
    {
        super("E-mail sau parola gresita");
    }
}
