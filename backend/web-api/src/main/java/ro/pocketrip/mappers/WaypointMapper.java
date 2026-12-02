package ro.pocketrip.mappers;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import ro.pocketrip.dto.WaypointDto;
import ro.pocketrip.dto.WaypointRequest;
import ro.pocketrip.models.Waypoint;

@Mapper(componentModel = "spring")
public interface WaypointMapper
{

    @Mapping(source = "trip.id", target = "tripId")
    @Mapping(source = "generation.id", target = "generationId")
    WaypointDto toDto(Waypoint waypoint);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "trip", ignore = true)
    @Mapping(target = "generation", ignore = true)
    @Mapping(target = "edited", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    Waypoint toEntity(WaypointRequest request);
}