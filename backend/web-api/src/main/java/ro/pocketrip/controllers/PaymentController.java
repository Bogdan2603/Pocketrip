package ro.pocketrip.controllers;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ro.pocketrip.dto.PaymentDto;
import ro.pocketrip.mappers.PaymentMapper;
import ro.pocketrip.services.PaymentService;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PaymentController
{
    private final PaymentService service;
    private final PaymentMapper mapper;

    public PaymentController(PaymentService service, PaymentMapper mapper)
    {
        this.service = service;
        this.mapper = mapper;
    }

    @GetMapping("/users/{userId}/payments")
    @PreAuthorize("@access.isSelfOrAdmin(#userId, authentication)")
    public List<PaymentDto> getForUser(@PathVariable Long userId)
    {
        return service.getForUser(userId).stream().map(mapper::toDto).toList();
    }
}
