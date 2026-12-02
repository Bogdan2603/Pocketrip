package ro.pocketrip.mappers;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import ro.pocketrip.dto.PaymentDto;
import ro.pocketrip.models.Payment;

@Mapper(componentModel = "spring")
public interface PaymentMapper
{
    @Mapping(source = "user.id", target = "userId")
    @Mapping(source = "subscription.id", target = "subscriptionId")
    @Mapping(source = "generation.id", target = "generationId")
    PaymentDto toDto(Payment payment);


}
