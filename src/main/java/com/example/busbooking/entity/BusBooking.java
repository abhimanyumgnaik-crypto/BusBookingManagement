package com.example.busbooking.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Layer 3 - Persistence: maps to table BusBookings. */
@Entity
@Table(name = "BusBookings",
        uniqueConstraints = @UniqueConstraint(name = "uq_bus_seat",
                columnNames = {"BusNumber", "TravelDate", "SeatNumber"}))
public class BusBooking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "BookingID")
    private Integer bookingId;

    @NotBlank
    @Size(max = 100)
    @Column(name = "PassengerName", nullable = false, length = 100)
    private String passengerName;

    @NotBlank
    @Size(max = 20)
    @Column(name = "BusNumber", nullable = false, length = 20)
    private String busNumber;

    @NotBlank
    @Size(max = 50)
    @Column(name = "Source", nullable = false, length = 50)
    private String source;

    @NotBlank
    @Size(max = 50)
    @Column(name = "Destination", nullable = false, length = 50)
    private String destination;

    @NotNull
    @Column(name = "TravelDate", nullable = false)
    private LocalDate travelDate;

    @NotNull
    @Min(1)
    @Max(50)
    @Column(name = "SeatNumber", nullable = false)
    private Integer seatNumber;

    @NotNull
    @DecimalMin(value = "0.01")
    @Column(name = "TicketFare", nullable = false, precision = 10, scale = 2)
    private BigDecimal ticketFare;

    public BusBooking() {
    }

    public Integer getBookingId() { return bookingId; }
    public void setBookingId(Integer bookingId) { this.bookingId = bookingId; }
    public String getPassengerName() { return passengerName; }
    public void setPassengerName(String passengerName) { this.passengerName = passengerName; }
    public String getBusNumber() { return busNumber; }
    public void setBusNumber(String busNumber) { this.busNumber = busNumber; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }
    public LocalDate getTravelDate() { return travelDate; }
    public void setTravelDate(LocalDate travelDate) { this.travelDate = travelDate; }
    public Integer getSeatNumber() { return seatNumber; }
    public void setSeatNumber(Integer seatNumber) { this.seatNumber = seatNumber; }
    public BigDecimal getTicketFare() { return ticketFare; }
    public void setTicketFare(BigDecimal ticketFare) { this.ticketFare = ticketFare; }
}
