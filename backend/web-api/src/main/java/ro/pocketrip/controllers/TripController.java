package ro.pocketrip.controllers;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import ro.pocketrip.dto.TripDto;
import ro.pocketrip.dto.TripRequest;
import ro.pocketrip.mappers.TripMapper;
import ro.pocketrip.models.Trip;
import ro.pocketrip.services.TripService;

import java.util.List;

@RestController
@RequestMapping("/api")
public class TripController
{
    private final TripService service;
    private final TripMapper mapper;

    public TripController(TripService service, TripMapper mapper) {
        this.service = service;
        this.mapper = mapper;
    }

    @GetMapping("/users/{userId}/trips")
    @PreAuthorize("@access.isSelfOrAdmin(#userId, authentication)")
    public List<TripDto> getForUser(@PathVariable Long userId)
    {
        return service.getForUser(userId).stream().map(mapper::toDto).toList();
    }

    @PostMapping("/users/{userId}/trips")
    @PreAuthorize("@access.isSelfOrAdmin(#userId, authentication)")
    public ResponseEntity<TripDto> create(@PathVariable Long userId,
                                          @Valid @RequestBody TripRequest req)
    {
        Trip saved = service.create(userId, mapper.toEntity(req));
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toDto(saved));
    }

    @GetMapping("/trips/{id}")
    public TripDto getById(@PathVariable Long id)
    {
        return mapper.toDto(service.getById(id));
    }

    @PutMapping("/trips/{id}")
    public TripDto update(@PathVariable Long id, @Valid @RequestBody TripRequest req)
    {
        return mapper.toDto(service.update(id, mapper.toEntity(req)));
    }

    @DeleteMapping("/trips/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id)
    {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}