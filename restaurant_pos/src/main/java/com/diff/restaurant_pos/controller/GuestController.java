package com.diff.restaurant_pos.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.diff.restaurant_pos.model.DiningSession;
import com.diff.restaurant_pos.model.RestaurantTable;
import com.diff.restaurant_pos.repository.CategoryRepository;
import com.diff.restaurant_pos.repository.InvoiceRepository;
import com.diff.restaurant_pos.repository.ProductRepository;
import com.diff.restaurant_pos.repository.SessionRepository;
import com.diff.restaurant_pos.repository.TableRepository;
import com.diff.restaurant_pos.service.PosService;

@RestController
@RequestMapping("/api/guest")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"}, allowCredentials = "true")
public class GuestController {

    private final ProductRepository productRepo;
    private final CategoryRepository catRepo;
    private final PosService posService;
    private final SessionRepository sessionRepo;
    private final InvoiceRepository invoiceRepo;
    private final TableRepository tableRepo;

    public GuestController(ProductRepository productRepo, CategoryRepository catRepo,
                           PosService posService, SessionRepository sessionRepo,
                           InvoiceRepository invoiceRepo,TableRepository tableRepo) {
        this.productRepo = productRepo;
        this.catRepo = catRepo;
        this.posService = posService;
        this.sessionRepo = sessionRepo;
        this.invoiceRepo = invoiceRepo;
		this.tableRepo = tableRepo;
    }

    @PostMapping("/tables/{id}/scan")
    public ResponseEntity<?> scanTable(@PathVariable Long id) {
        posService.notifyWaiterForScan(id);
        return ResponseEntity.ok(Map.of("message", "Waiter notified"));
    }
    @GetMapping("/tables/{id}")
    public ResponseEntity<?> getTable(@PathVariable Long id) {
        RestaurantTable table = tableRepo.findById(id)
            .orElseThrow(() -> new RuntimeException("Table not found"));
        return ResponseEntity.ok(Map.of(
            "id", table.getId(),
            "tableNumber", table.getTableNumber(),
            "status", table.getStatus()
        ));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@RequestParam Long tableId, @RequestParam String otp, @RequestParam String name) {
        try {
            String token = posService.verifyOtp(tableId, otp, name);
            return ResponseEntity.ok(Map.of("token", token));
        } catch (RuntimeException e) {
            return ResponseEntity.status(401).body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/menu")
    public ResponseEntity<?> getMenu() {
        return ResponseEntity.ok(Map.of(
            "categories", catRepo.findAll(),
            "products", productRepo.findAll()
        ));
    }

    @PostMapping("/order")
    public ResponseEntity<?> placeOrder(@RequestHeader("X-Guest-Token") String token, @RequestBody List<Long> productIds) {
        posService.placeOrder(token, productIds, "");
        return ResponseEntity.ok(Map.of("message", "Order placed!"));
    }

    @GetMapping("/bill")
    public ResponseEntity<?> getBill(@RequestHeader("X-Guest-Token") String token) {
        DiningSession session = sessionRepo.findBySessionToken(token)
                .orElseThrow(() -> new RuntimeException("Session not found"));
        return invoiceRepo.findBySession(session)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.ok(null));
    }

    @PostMapping("/call-waiter")
    public ResponseEntity<?> callWaiter(@RequestHeader("X-Guest-Token") String token) {
        DiningSession session = sessionRepo.findBySessionToken(token)
                .orElseThrow(() -> new RuntimeException("Invalid session"));
        posService.notifyWaiterForCall(session.getTable().getId());
        return ResponseEntity.ok(Map.of("message", "Waiter notified"));
    }

    @PostMapping("/request-payment")
    public ResponseEntity<?> requestPayment(@RequestHeader("X-Guest-Token") String token) {
        DiningSession session = sessionRepo.findBySessionToken(token)
                .orElseThrow(() -> new RuntimeException("Session not found"));
        posService.notifyWaiterForPayment(session.getTable().getId());
        return ResponseEntity.ok(Map.of("message", "Waiter notified for payment"));
    }

    @GetMapping("/session")
    public ResponseEntity<?> checkSession(@RequestHeader("X-Guest-Token") String token) {
        sessionRepo.findBySessionToken(token)
            .orElseThrow(() -> new RuntimeException("Session expired"));
        return ResponseEntity.ok(Map.of("valid", true));
    }
    
}