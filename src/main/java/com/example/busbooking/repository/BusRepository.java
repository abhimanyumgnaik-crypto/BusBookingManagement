package com.example.busbooking.repository;

import com.example.busbooking.entity.BusBooking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

/** Layer 3 - Persistence: Spring Data JPA repository. */
@Repository
public interface BusRepository extends JpaRepository<BusBooking, Integer> {

    // ---- custom query signatures from the specification ----
    List<BusBooking> findBySourceIgnoreCaseAndDestinationIgnoreCase(String source, String destination);

    List<BusBooking> findByTravelDate(LocalDate travelDate);

    List<BusBooking> findByPassengerNameIgnoreCase(String passengerName);

    // ---- duplicate seat checks (same bus, same date, same seat) ----
    boolean existsByBusNumberIgnoreCaseAndTravelDateAndSeatNumber(String busNumber, LocalDate travelDate, Integer seatNumber);

    boolean existsByBusNumberIgnoreCaseAndTravelDateAndSeatNumberAndBookingIdNot(
            String busNumber, LocalDate travelDate, Integer seatNumber, Integer bookingId);
}
