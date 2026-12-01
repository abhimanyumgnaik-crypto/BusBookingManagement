package com.example.busbooking.service;

import com.example.busbooking.dto.BusBookingDTO;

import java.time.LocalDate;
import java.util.List;

/** Layer 2 - Business Logic: service interface. */
public interface BusBookingService {

    BusBookingDTO addTicket(BusBookingDTO dto);

    List<BusBookingDTO> getAllTickets();

    BusBookingDTO getTicketById(Integer id);

    BusBookingDTO updateTicket(Integer id, BusBookingDTO dto);

    void cancelTicket(Integer id);

    List<BusBookingDTO> reportByRoute(String source, String destination);

    List<BusBookingDTO> reportByDate(LocalDate travelDate);

    List<BusBookingDTO> reportByPassenger(String passengerName);
}
