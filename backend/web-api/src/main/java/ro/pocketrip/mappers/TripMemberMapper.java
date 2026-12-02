package ro.pocketrip.mappers;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import ro.pocketrip.dto.TripMemberDto;
import ro.pocketrip.models.TripMember;

@Mapper(componentModel = "spring")
public interface TripMemberMapper
{

    @Mapping(source = "trip.id", target = "tripId")
    @Mapping(source = "user.id", target = "userId")
    @Mapping(source = "user.email", target = "userEmail")
    TripMemberDto toDto(TripMember member);
}
