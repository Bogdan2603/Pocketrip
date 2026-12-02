package ro.pocketrip.mappers;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import ro.pocketrip.dto.TripDto;
import ro.pocketrip.dto.TripRequest;
import ro.pocketrip.models.Trip;

@Mapper(componentModel = "spring")
public interface TripMapper
{

    @Mapping(source = "user.id", target = "userId")
    TripDto toDto(Trip trip);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "user", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "deletedAt", ignore = true)
    Trip toEntity(TripRequest request);
}