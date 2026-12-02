package ro.pocketrip.mappers;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import ro.pocketrip.dto.RouteSegmentDto;
import ro.pocketrip.models.RouteSegment;

@Mapper(componentModel = "spring")
public interface RouteSegmentMapper
{

    @Mapping(source = "fromWaypoint.id", target = "fromWaypointId")
    @Mapping(source = "fromWaypoint.title", target = "fromTitle")
    @Mapping(source = "toWaypoint.id", target = "toWaypointId")
    @Mapping(source = "toWaypoint.title", target = "toTitle")
    RouteSegmentDto toDto(RouteSegment segment);
}