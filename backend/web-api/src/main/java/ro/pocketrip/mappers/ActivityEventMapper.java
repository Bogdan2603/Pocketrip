package ro.pocketrip.mappers;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import ro.pocketrip.dto.ActivityEventDto;
import ro.pocketrip.models.ActivityEvent;

@Mapper(componentModel = "spring")
public interface ActivityEventMapper {

    @Mapping(source = "user.id", target = "userId")
    @Mapping(source = "trip.id", target = "tripId")
    ActivityEventDto toDto(ActivityEvent event);
}