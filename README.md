# Bus Travel Booking Management System

Mini-project: **Spring Boot 3 REST API + MySQL (Spring Data JPA) + Bootstrap 5 / Vanilla JS frontend**.

Architecture (4 layers): `REST Controller → Service → Spring Data JPA Repository → MySQL table (BusBookings)`

## Prerequisites
* JDK 17+
* Maven 3.8+ (or open the folder in IntelliJ / Eclipse / STS / VS Code and run `BusBookingApplication`)
* MySQL 8 running on `localhost:3306`

## Run with MySQL
1. Edit `src/main/resources/application.properties` (username / password), or set env vars `DB_USERNAME`, `DB_PASSWORD`.
   The database `busdb` and table `BusBookings` are created automatically (`docs/schema.sql` is the equivalent SQL).
2. Start:
   ```bash
   mvn spring-boot:run
   ```
3. Open **http://localhost:8080** (UI is served from `src/main/resources/static/`).

## Quick demo without MySQL (in-memory H2 + sample rows)
```bash
mvn spring-boot:run -Dspring-boot.run.profiles=h2
```
H2 console: http://localhost:8080/h2-console (JDBC URL `jdbc:h2:mem:busdb`, user `sa`, empty password).

## Project structure
```
src/main/java/com/example/busbooking
 ├─ controller/BusBookingController.java     (Layer 1 - REST)
 ├─ service/BusBookingService.java           (Layer 2 - interface)
 ├─ service/BusBookingServiceImpl.java       (Layer 2 - validations, duplicate-seat check)
 ├─ repository/BusRepository.java            (Layer 3 - JpaRepository<BusBooking,Integer>)
 ├─ entity/BusBooking.java                   (Layer 3 - @Entity -> BusBookings table)
 ├─ dto/BusBookingDTO.java
 ├─ exception/                               (JSON error handling: 400 / 404)
 └─ config/SampleDataLoader.java             (optional demo data)
src/main/resources
 ├─ application.properties / application-h2.properties
 └─ static/index.html, css/style.css, js/app.js
docs/schema.sql
```

## REST API  (base path `/api/v1/busbookings`)
| Operation | Method & Path | Input | Output | Status |
|---|---|---|---|---|
| TicketAdd | `POST /api/v1/busbookings` | Body: BusBookingDTO | BusBookingDTO | 201 |
| TicketDisplay | `GET /api/v1/busbookings` | – | List<BusBookingDTO> | 200 |
| TicketGetById | `GET /api/v1/busbookings/{id}` | Path: id | BusBookingDTO | 200 / 404 |
| TicketUpdate | `PUT /api/v1/busbookings/{id}` | Path: id, Body | BusBookingDTO | 200 / 404 |
| TicketCancel | `DELETE /api/v1/busbookings/{id}` | Path: id | – | 204 / 404 |
| Rep: Route | `GET /api/v1/busbookings/reports/route?source=&dest=` | source, dest | List | 200 |
| Rep: Date | `GET /api/v1/busbookings/reports/date?travelDate=yyyy-MM-dd` | travelDate | List | 200 |
| Rep: Passenger | `GET /api/v1/busbookings/reports/passenger?passengerName=` | passengerName | List | 200 |

Validation failures return **400** with JSON like
`{"status":400,"error":"Bad Request","message":"Validation failed","errors":{"seatNumber":"Seat number must be between 1 and 50"}}`.

### Business rules
* Source ≠ Destination (case-insensitive)
* Seat number in the range 1–50
* Travel date must be today or in the future
* Duplicate seat check: same bus + same travel date + same seat → 400 (also enforced by a DB unique constraint)
* Bus number is stored in upper case

### Sample JSON
```json
{
  "passengerName": "Rahul Sharma",
  "busNumber": "KA09F1234",
  "source": "Mysuru",
  "destination": "Bengaluru",
  "travelDate": "2026-12-25",
  "seatNumber": 12,
  "ticketFare": 250.00
}
```

### curl examples
```bash
curl -X POST localhost:8080/api/v1/busbookings -H "Content-Type: application/json" \
  -d '{"passengerName":"Rahul Sharma","busNumber":"KA09F1234","source":"Mysuru","destination":"Bengaluru","travelDate":"2026-12-25","seatNumber":12,"ticketFare":250}'
curl localhost:8080/api/v1/busbookings
curl "localhost:8080/api/v1/busbookings/reports/route?source=Mysuru&dest=Bengaluru"
curl "localhost:8080/api/v1/busbookings/reports/date?travelDate=2026-12-25"
curl "localhost:8080/api/v1/busbookings/reports/passenger?passengerName=Rahul%20Sharma"
curl -X DELETE localhost:8080/api/v1/busbookings/1
```

## Submission checklist
* Git: `git init`, commit in small steps with meaningful messages (entity, repository, service, controller, UI ...).
* Screenshots: UI table, add/edit modal, delete confirmation, each of the 3 reports, and the `BusBookings` table in MySQL Workbench.
* Note: the frontend loads Bootstrap from a CDN, so the browser needs internet access.
