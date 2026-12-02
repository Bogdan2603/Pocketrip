package ro.pocketrip.controllers;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import ro.pocketrip.dto.WaypointDto;
import ro.pocketrip.dto.WaypointRequest;
import ro.pocketrip.mappers.WaypointMapper;
import ro.pocketrip.models.Waypoint;
import ro.pocketrip.services.WaypointService;

import java.util.List;

@RestController
@RequestMapping("/api")
public class WaypointController
{

    private final WaypointService service;
    private final WaypointMapper mapper;

    public WaypointController(WaypointService service, WaypointMapper mapper)
    {
        this.service = service;
        this.mapper = mapper;
    }

    @GetMapping("/trips/{tripId}/waypoints")
    public List<WaypointDto> getForTrip(@PathVariable Long tripId)
    {
        return service.getForTrip(tripId).stream().map(mapper::toDto).toList();
    }

    @PostMapping("/trips/{tripId}/waypoints")
    public ResponseEntity<WaypointDto> create(@PathVariable Long tripId,
                                              @Valid @RequestBody WaypointRequest req)
    {
        Waypoint saved = service.create(tripId, mapper.toEntity(req));
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toDto(saved));
    }

    @GetMapping("/waypoints/{id}")
    public WaypointDto getById(@PathVariable Long id)
    {
        return mapper.toDto(service.getById(id));
    }

    @PutMapping("/waypoints/{id}")
    public WaypointDto update(@PathVariable Long id, @Valid @RequestBody WaypointRequest req)
    {
        return mapper.toDto(service.update(id, mapper.toEntity(req)));
    }

    @DeleteMapping("/waypoints/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id)
    {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}