package com.diff.restaurant_pos.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.diff.restaurant_pos.model.RestaurantTable;
import com.diff.restaurant_pos.model.TableStatus;
import com.diff.restaurant_pos.repository.TableRepository;
import com.diff.restaurant_pos.service.PosService;

@RestController
@RequestMapping("/api/staff")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"}, allowCredentials = "true")
public class StaffController {
    
    private final TableRepository tableRepo;
    private final PosService posService;

    public StaffController(TableRepository tableRepo, PosService posService) {
        this.tableRepo = tableRepo;
        this.posService = posService;
    }

    @GetMapping("/tables")
    public List<RestaurantTable> getTables() {
        return tableRepo.findAllWithWaiters(); 
    }
    
    @PostMapping("/tables/{id}/otp") 
    public ResponseEntity<?> genOtp(@PathVariable Long id, @RequestBody(required = false) Map<String,String> req) {
        String waiter = (req != null) ? req.get("waiterUsername") : null;
        return ResponseEntity.ok(Map.of("otp", posService.generateOtp(id, waiter)));
    }
    
    @PostMapping("/tables/{id}/checkout") 
    public ResponseEntity<?> checkout(@PathVariable Long id, @RequestBody(required = false) Map<String,String> req) {
        String method = (req != null) ? req.getOrDefault("paymentMethod", "CASH") : "CASH";
        posService.checkout(id, method);
        return ResponseEntity.ok(Map.of("message", "Checkout Successful"));
    }

    // FIX: Update table status directly so the "Mark Clean" button works
    @PutMapping("/tables/{id}/status")
    public ResponseEntity<?> updateTableStatus(@PathVariable Long id, @RequestBody Map<String, String> req) {
        RestaurantTable table = tableRepo.findById(id).orElseThrow(() -> new RuntimeException("Table not found"));
        String statusStr = req.get("status");
        if(statusStr != null) {
            table.setStatus(TableStatus.valueOf(statusStr));
            tableRepo.save(table);
        }
        return ResponseEntity.ok(Map.of("message", "Table status updated to " + statusStr));
    }

    // FIX: Allow Staff to see what the active table ordered
    @GetMapping("/tables/{id}/orders")
    public ResponseEntity<?> getTableOrders(@PathVariable Long id) {
        return ResponseEntity.ok(posService.getInvoiceByTable(id));
    }
}