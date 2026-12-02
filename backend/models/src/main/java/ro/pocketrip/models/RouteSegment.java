package ro.pocketrip.models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "route_segments")
@Getter
@Setter
public class RouteSegment
{

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "from_waypoint_id", nullable = false)
    private Waypoint fromWaypoint;

    @ManyToOne
    @JoinColumn(name = "to_waypoint_id", nullable = false)
    private Waypoint toWaypoint;

    private String mode;
    private Integer durationMin;
    @Column(name = "distance_m")
    private Integer distanceM;
    private String geometry;
    private LocalDateTime calculatedAt;
}