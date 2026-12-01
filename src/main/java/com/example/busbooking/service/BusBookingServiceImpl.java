package com.example.busbooking.service;

import com.example.busbooking.dto.BusBookingDTO;
import com.example.busbooking.entity.BusBooking;
import com.example.busbooking.exception.BadRequestException;
import com.example.busbooking.exception.ResourceNotFoundException;
import com.example.busbooking.repository.BusRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

/**
 * Layer 2 - Business Logic.
 * Validations : Source != Destination, seat number in [1-50], travel date today/future.
 * Calculations: duplicate seat allocation check per bus per travel date.
 */
@Service
@Transactional
public class BusBookingServiceImpl implements BusBookingService {

    private static final int MIN_SEAT = 1;
    private static final int MAX_SEAT = 50;

    private final BusRepository repository;

    public BusBookingServiceImpl(BusRepository repository) {
        this.repository = repository;
    }

    // ------------------------------------------------------------------ CRUD

    @Override
    public BusBookingDTO addTicket(BusBookingDTO dto) {
        normalise(dto);
        validate(dto, null);
        BusBooking entity = toEntity(dto);
        entity.setBookingId(null); // always let the database generate the id
        return toDto(repository.save(entity));
    }

    @Override
    @Transactional(readOnly = true)
    public List<BusBookingDTO> getAllTickets() {
        return repository.findAll().stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public BusBookingDTO getTicketById(Integer id) {
        return toDto(findOrThrow(id));
    }

    @Override
    public BusBookingDTO updateTicket(Integer id, BusBookingDTO dto) {
        BusBooking existing = findOrThrow(id);
        normalise(dto);
        validate(dto, id);
        existing.setPassengerName(dto.getPassengerName());
        existing.setBusNumber(dto.getBusNumber());
        existing.setSource(dto.getSource());
        existing.setDestination(dto.getDestination());
        existing.setTravelDate(dto.getTravelDate());
        existing.setSeatNumber(dto.getSeatNumber());
        existing.setTicketFare(dto.getTicketFare());
        return toDto(repository.save(existing));
    }

    @Override
    public void cancelTicket(Integer id) {
        repository.delete(findOrThrow(id));
    }

    // --------------------------------------------------------------- Reports

    @Override
    @Transactional(readOnly = true)
    public List<BusBookingDTO> reportByRoute(String source, String destination) {
        requireText(source, "source");
        requireText(destination, "dest");
        return repository
                .findBySourceIgnoreCaseAndDestinationIgnoreCase(source.trim(), destination.trim())
                .stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<BusBookingDTO> reportByDate(LocalDate travelDate) {
        if (travelDate == null) {
            throw new BadRequestException("travelDate is required");
        }
        return repository.findByTravelDate(travelDate).stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<BusBookingDTO> reportByPassenger(String passengerName) {
        requireText(passengerName, "passengerName");
        return repository.findByPassengerNameIgnoreCase(passengerName.trim())
                .stream().map(this::toDto).toList();
    }

    // --------------------------------------------------------------- Helpers

    private BusBooking findOrThrow(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id " + id));
    }

    private void requireText(String value, String name) {
        if (value == null || value.isBlank()) {
            throw new BadRequestException("Query parameter '" + name + "' must not be blank");
        }
    }

    private void normalise(BusBookingDTO dto) {
        dto.setPassengerName(dto.getPassengerName().trim());
        dto.setBusNumber(dto.getBusNumber().trim().toUpperCase());
        dto.setSource(dto.getSource().trim());
        dto.setDestination(dto.getDestination().trim());
    }

    /** Business rules; excludeId is the booking being updated (null on create). */
    private void validate(BusBookingDTO dto, Integer excludeId) {
        if (dto.getSource().equalsIgnoreCase(dto.getDestination())) {
            throw new BadRequestException("Source and destination must be different");
        }
        if (dto.getSeatNumber() < MIN_SEAT || dto.getSeatNumber() > MAX_SEAT) {
            throw new BadRequestException("Seat number must be between " + MIN_SEAT + " and " + MAX_SEAT);
        }
        if (dto.getTravelDate().isBefore(LocalDate.now())) {
            throw new BadRequestException("Travel date must be today or a future date");
        }
        boolean duplicate = (excludeId == null)
                ? repository.existsByBusNumberIgnoreCaseAndTravelDateAndSeatNumber(
                        dto.getBusNumber(), dto.getTravelDate(), dto.getSeatNumber())
                : repository.existsByBusNumberIgnoreCaseAndTravelDateAndSeatNumberAndBookingIdNot(
                        dto.getBusNumber(), dto.getTravelDate(), dto.getSeatNumber(), excludeId);
        if (duplicate) {
            throw new BadRequestException("Seat " + dto.getSeatNumber() + " on bus " + dto.getBusNumber()
                    + " is already booked for " + dto.getTravelDate());
        }
    }

    private BusBooking toEntity(BusBookingDTO d) {
        BusBooking e = new BusBooking();
        e.setBookingId(d.getBookingId());
        e.setPassengerName(d.getPassengerName());
        e.setBusNumber(d.getBusNumber());
        e.setSource(d.getSource());
        e.setDestination(d.getDestination());
        e.setTravelDate(d.getTravelDate());
        e.setSeatNumber(d.getSeatNumber());
        e.setTicketFare(d.getTicketFare());
        return e;
    }

    private BusBookingDTO toDto(BusBooking e) {
        BusBookingDTO d = new BusBookingDTO();
        d.setBookingId(e.getBookingId());
        d.setPassengerName(e.getPassengerName());
        d.setBusNumber(e.getBusNumber());
        d.setSource(e.getSource());
        d.setDestination(e.getDestination());
        d.setTravelDate(e.getTravelDate());
        d.setSeatNumber(e.getSeatNumber());
        d.setTicketFare(e.getTicketFare());
        return d;
    }
}
