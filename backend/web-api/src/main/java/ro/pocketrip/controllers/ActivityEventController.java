package ro.pocketrip.controllers;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import ro.pocketrip.dto.ActivityEventDto;
import ro.pocketrip.dto.ActivityEventRequest;
import ro.pocketrip.mappers.ActivityEventMapper;
import ro.pocketrip.models.ActivityEvent;
import ro.pocketrip.services.ActivityService;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ActivityEventController
{

    private final ActivityService service;
    private final ActivityEventMapper mapper;

    public ActivityEventController(ActivityService service, ActivityEventMapper mapper)
    {
        this.service = service;
        this.mapper = mapper;
    }

    // frontend-ul raportează o acțiune (ex. a deschis pagina de prețuri)
    @PostMapping("/users/{userId}/events")
    @PreAuthorize("@access.isSelfOrAdmin(#userId, authentication)")
    public ResponseEntity<ActivityEventDto> record(@PathVariable Long userId,
                                                   @Valid @RequestBody ActivityEventRequest req)
    {
        ActivityEvent saved = service.record(userId, req.tripId(), req.eventType(), req.properties());
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toDto(saved));
    }

    // istoricul acțiunilor unui user
    @GetMapping("/users/{userId}/events")
    @PreAuthorize("@access.isSelfOrAdmin(#userId, authentication)")
    public List<ActivityEventDto> getForUser(@PathVariable Long userId)
    {
        return service.getForUser(userId).stream().map(mapper::toDto).toList();
    }

    // statistică: câte acțiuni de un anumit tip au fost azi
    @GetMapping("/events/stats/today")
    public Map<String, Object> countToday(@RequestParam String type)
    {
        return Map.of("type", type, "count", service.countToday(type));
    }
}