package ro.pocketrip.controllers;

import jakarta.validation.constraints.Pattern;
import org.springframework.web.bind.annotation.*;
import ro.pocketrip.dto.RouteSegmentDto;
import ro.pocketrip.mappers.RouteSegmentMapper;
import ro.pocketrip.services.RouteService;

import java.util.List;

@RestController
@RequestMapping("/api")
public class RouteController
{

    private final RouteService service;
    private final RouteSegmentMapper mapper;

    public RouteController(RouteService service, RouteSegmentMapper mapper)
    {
        this.service = service;
        this.mapper = mapper;
    }

    @GetMapping("/trips/{tripId}/route")
    public List<RouteSegmentDto> getRoute(
            @PathVariable Long tripId,
            @RequestParam(defaultValue = "WALK")
            @Pattern(regexp = "WALK|CAR", message = "Modul poate fi WALK sau CAR") String mode)
    {
        return service.getRoute(tripId, mode).stream().map(mapper::toDto).toList();
    }
}