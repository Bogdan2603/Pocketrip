package ro.pocketrip.services.exceptions;

public class InvalidTokenException extends RuntimeException
{
    public InvalidTokenException() {
        super("Codul este invalid, a expirat sau a fost deja folosit");
    }
}
