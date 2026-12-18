package ro.pocketrip.controllers;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import ro.pocketrip.dto.TripDto;
import ro.pocketrip.dto.TripMemberDto;
import ro.pocketrip.dto.TripMemberRequest;
import ro.pocketrip.dto.TripMemberRoleRequest;
import ro.pocketrip.mappers.TripMapper;
import ro.pocketrip.mappers.TripMemberMapper;
import ro.pocketrip.models.TripMember;
import ro.pocketrip.services.TripMemberService;

import java.util.List;

@RestController
@RequestMapping("/api")
public class TripMemberController
{


    private final TripMemberService service;
    private final TripMemberMapper mapper;
    private final TripMapper tripMapper;

    public TripMemberController(TripMemberService service, TripMemberMapper mapper, TripMapper tripMapper)
    {
        this.service = service;
        this.mapper = mapper;
        this.tripMapper = tripMapper;
    }

    @GetMapping("/trips/{tripId}/members")
    public List<TripMemberDto> getMembers(@PathVariable Long tripId)
    {
        return service.getMembers(tripId).stream().map(mapper::toDto).toList();
    }

    @PostMapping("/trips/{tripId}/members")
    public ResponseEntity<TripMemberDto> add(@PathVariable Long tripId,
                                             @Valid @RequestBody TripMemberRequest req)
    {
        TripMember saved = service.add(tripId, req.userId(), req.role());
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toDto(saved));
    }

    @PutMapping("/trips/{tripId}/members/{userId}")
    public TripMemberDto changeRole(@PathVariable Long tripId, @PathVariable Long userId,
                                    @Valid @RequestBody TripMemberRoleRequest req)
    {
        return mapper.toDto(service.changeRole(tripId, userId, req.role()));
    }

    @DeleteMapping("/trips/{tripId}/members/{userId}")
    public ResponseEntity<Void> remove(@PathVariable Long tripId, @PathVariable Long userId)
    {
        service.remove(tripId, userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/users/{userId}/shared-trips")
    @PreAuthorize("@access.isSelfOrAdmin(#userId, authentication)")
    public List<TripDto> sharedWith(@PathVariable Long userId)
    {
        return service.getSharedWith(userId).stream().map(tripMapper::toDto).toList();
    }
}