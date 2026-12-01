package ro.pocketrip.services;

import org.springframework.stereotype.Service;
import ro.pocketrip.models.Waypoint;
import ro.pocketrip.repositories.WaypointRepository;
import ro.pocketrip.services.exceptions.WaypointNotFoundException;

import java.util.List;

@Service
public class WaypointService
{
    private final WaypointRepository waypointRepository;

    public WaypointService(WaypointRepository waypointRepository)
    {
        this.waypointRepository = waypointRepository;
    }

    public List<Waypoint> getAll()
    {
        return waypointRepository.findAll();
    }

    public Waypoint getById(Long id)
    {
        return waypointRepository.findById(id)
                .orElseThrow( () -> new WaypointNotFoundException(id));
    }

    public Waypoint create (Waypoint w)
    {
        w.setId(null);
        return waypointRepository.save(w);
    }

    public Waypoint update(Long id, Waypoint w)
    {
        Waypoint ex = getById(id);
        ex.setName(w.getName());
        ex.setCity(w.getCity());
        ex.setCountryCode(w.getCountryCode());
        return waypointRepository.save(ex);
    }

    public void delete(Long id)
    {
        if(!waypointRepository.existsById(id))
            throw new WaypointNotFoundException(id);
        waypointRepository.deleteById(id);
    }
}
