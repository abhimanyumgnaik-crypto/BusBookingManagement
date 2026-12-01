-- Layer 4: Database Layer (MySQL). Hibernate (ddl-auto=update) creates this automatically,
-- this script is provided for documentation / manual creation.
CREATE DATABASE IF NOT EXISTS busdb;
USE busdb;

CREATE TABLE IF NOT EXISTS BusBookings (
    BookingID     INT AUTO_INCREMENT PRIMARY KEY,
    PassengerName VARCHAR(100)  NOT NULL,
    BusNumber     VARCHAR(20)   NOT NULL,
    Source        VARCHAR(50)   NOT NULL,
    Destination   VARCHAR(50)   NOT NULL,
    TravelDate    DATE          NOT NULL,
    SeatNumber    INT           NOT NULL,
    TicketFare    DECIMAL(10,2) NOT NULL,
    CONSTRAINT uq_bus_seat UNIQUE (BusNumber, TravelDate, SeatNumber)
);
