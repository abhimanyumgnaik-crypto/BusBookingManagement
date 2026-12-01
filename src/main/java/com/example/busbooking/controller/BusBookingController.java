package com.example.busbooking.controller;

import com.example.busbooking.dto.BusBookingDTO;
import com.example.busbooking.service.BusBookingService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

/** Layer 1 - Presentation: REST endpoints under /api/v1/busbookings. */
@RestController
@RequestMapping("/api/v1/busbookings")
public class BusBookingController {

    private final BusBookingService service;

    public BusBookingController(BusBookingService service) {
        this.service = service;
    }

    // TicketAdd - 201
    @PostMapping
    public ResponseEntity<BusBookingDTO> addTicket(@Valid @RequestBody BusBookingDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.addTicket(dto));
    }

    // TicketDisplay - 200
    @GetMapping
    public ResponseEntity<List<BusBookingDTO>> getAll() {
        return ResponseEntity.ok(service.getAllTickets());
    }

    // TicketGetById - 200 / 404
    @GetMapping("/{id}")
    public ResponseEntity<BusBookingDTO> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(service.getTicketById(id));
    }

    // TicketUpdate - 200 / 404
    @PutMapping("/{id}")
    public ResponseEntity<BusBookingDTO> update(@PathVariable Integer id, @Valid @RequestBody BusBookingDTO dto) {
        return ResponseEntity.ok(service.updateTicket(id, dto));
    }

    // TicketCancel - 204 / 404
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancel(@PathVariable Integer id) {
        service.cancelTicket(id);
        return ResponseEntity.noContent().build();
    }

    // Rep: Route - /reports/route?source=&dest=
    @GetMapping("/reports/route")
    public ResponseEntity<List<BusBookingDTO>> reportRoute(@RequestParam String source,
                                                           @RequestParam("dest") String destination) {
        return ResponseEntity.ok(service.reportByRoute(source, destination));
    }

    // Rep: Date - /reports/date?travelDate=yyyy-MM-dd
    @GetMapping("/reports/date")
    public ResponseEntity<List<BusBookingDTO>> reportDate(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate travelDate) {
        return ResponseEntity.ok(service.reportByDate(travelDate));
    }

    // Rep: Passenger - /reports/passenger?passengerName=
    @GetMapping("/reports/passenger")
    public ResponseEntity<List<BusBookingDTO>> reportPassenger(@RequestParam String passengerName) {
        return ResponseEntity.ok(service.reportByPassenger(passengerName));
    }
}
