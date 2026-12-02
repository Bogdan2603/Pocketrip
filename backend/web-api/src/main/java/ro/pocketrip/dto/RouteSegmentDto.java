package ro.pocketrip.dto;

public record RouteSegmentDto(
        Long id,
        Long fromWaypointId,
        String fromTitle,
        Long toWaypointId,
        String toTitle,
        String mode,
        Integer durationMin,
        Integer distanceM,
        String geometry
) {}
