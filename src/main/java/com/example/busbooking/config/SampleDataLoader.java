package com.example.busbooking.config;

import com.example.busbooking.entity.BusBooking;
import com.example.busbooking.repository.BusRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Inserts a few demo rows when app.seed.enabled=true and the table is empty. */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
public class SampleDataLoader implements CommandLineRunner {

    private final BusRepository repository;

    public SampleDataLoader(BusRepository repository) {
        this.repository = repository;
    }

    @Override
    public void run(String... args) {
        if (repository.count() > 0) {
            return;
        }
        LocalDate today = LocalDate.now();
        repository.save(make("Rahul Sharma", "KA09F1234", "Mysuru", "Bengaluru", today.plusDays(1), 12, "250.00"));
        repository.save(make("Priya Nair", "KA09F1234", "Mysuru", "Bengaluru", today.plusDays(1), 13, "250.00"));
        repository.save(make("Arjun Rao", "KA01G5678", "Bengaluru", "Mangaluru", today.plusDays(2), 7, "650.00"));
        repository.save(make("Sneha Hegde", "KA19H4321", "Mangaluru", "Mysuru", today.plusDays(3), 21, "480.00"));
    }

    private BusBooking make(String name, String bus, String src, String dest, LocalDate date, int seat, String fare) {
        BusBooking b = new BusBooking();
        b.setPassengerName(name);
        b.setBusNumber(bus);
        b.setSource(src);
        b.setDestination(dest);
        b.setTravelDate(date);
        b.setSeatNumber(seat);
        b.setTicketFare(new BigDecimal(fare));
        return b;
    }
}
