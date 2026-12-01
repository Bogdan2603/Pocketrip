package ro.pocketrip.controllers;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import ro.pocketrip.dto.WaypointDto;
import ro.pocketrip.mappers.WaypointMapper;
import ro.pocketrip.models.Waypoint;
import ro.pocketrip.repositories.WaypointRepository;
import ro.pocketrip.services.WaypointService;

import java.util.List;

@RestController
@RequestMapping("/api/waypoints")
public class WaypointController
{
    private final WaypointService service;
    private final WaypointMapper mapper;

    public WaypointController(WaypointService service, WaypointMapper mapper)
    {
        this.service = service;
        this.mapper = mapper;
    }

    @GetMapping
    public List<WaypointDto> getAll()
    {
        return service.getAll().stream().map(mapper::toDto).toList();
    }

    @GetMapping("/{id}")
    public WaypointDto getById(@PathVariable Long id)
    {
        return mapper.toDto(service.getById(id));
    }

    @PostMapping
    public ResponseEntity<WaypointDto> create(@Valid @RequestBody WaypointDto dto)
    {
        Waypoint saved = service.create(mapper.toEntity(dto));
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toDto(saved));
    }

    @PutMapping("/{id}")
    public WaypointDto update(@PathVariable Long id, @Valid @RequestBody WaypointDto dto)
    {
        return mapper.toDto(service.update(id, mapper.toEntity(dto)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id)
    {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
