package ro.pocketrip.services.exceptions;

public class BusinessRuleException extends RuntimeException
{
    public BusinessRuleException(String message) {
        super(message);
    }
}
