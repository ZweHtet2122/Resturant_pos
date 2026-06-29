package com.diff.restaurant_pos.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.Year;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.diff.restaurant_pos.model.*;
import com.diff.restaurant_pos.repository.*;

@RestController 
@RequestMapping("/api/admin") 
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"}, allowCredentials = "true")
public class AdminController {
    
    private final PaymentRepository paymentRepo;
    private final UserRepository userRepo;
    private final CategoryRepository catRepo;
    private final ProductRepository productRepo;
    private final TableRepository tableRepo;
    private final PasswordEncoder passwordEncoder;

    public AdminController(PaymentRepository paymentRepo, UserRepository userRepo, 
                           CategoryRepository catRepo, ProductRepository productRepo, 
                           TableRepository tableRepo, PasswordEncoder passwordEncoder) {
        this.paymentRepo = paymentRepo;
        this.userRepo = userRepo;
        this.catRepo = catRepo;
        this.productRepo = productRepo;
        this.tableRepo = tableRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping("/revenue") 
    public ResponseEntity<?> getRev() {
        LocalDateTime start = LocalDateTime.now().withHour(0).withMinute(0);
        return ResponseEntity.ok(Map.of("todayRevenue", paymentRepo.calculateRevenue(start, LocalDateTime.now())));
    }

    // ==========================================
    // GET ALL ENDPOINTS
    // ==========================================
    
    @GetMapping("/tables")
    public ResponseEntity<?> getAllTables() {
        return ResponseEntity.ok(tableRepo.findAll());
    }

    @GetMapping("/products")
    public ResponseEntity<?> getAllProducts() {
        return ResponseEntity.ok(productRepo.findAll());
    }

    @GetMapping("/categories")
    public ResponseEntity<?> getAllCategories() {
        return ResponseEntity.ok(catRepo.findAll());
    }

    @GetMapping("/users")
    public ResponseEntity<?> getAllUsers() {
        return ResponseEntity.ok(userRepo.findAll());
    }

    // ==========================================
    // SALES ENDPOINTS (Fixed)
    // ==========================================
    
    @GetMapping("/sales/daily")
    public ResponseEntity<?> getDailySales(@RequestParam(defaultValue = "7") int days) {
        LocalDate endDate = LocalDate.now();
        LocalDate startDate = endDate.minusDays(days - 1);
        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = endDate.atTime(LocalTime.MAX);
        List<Object[]> results = paymentRepo.findDailySales(start, end);
        Map<String, Double> salesMap = new LinkedHashMap<>();
        // Fill all dates in range with 0
        for (LocalDate date = startDate; !date.isAfter(endDate); date = date.plusDays(1)) {
            salesMap.put(date.toString(), 0.0);
        }
        for (Object[] row : results) {
            String dateStr = row[0].toString();
            Double amount = ((Number) row[1]).doubleValue();
            salesMap.put(dateStr, amount);
        }
        return ResponseEntity.ok(salesMap);
    }

    @GetMapping("/sales/monthly")
    public ResponseEntity<?> getMonthlySales(@RequestParam(defaultValue = "12") int months) {
        YearMonth endMonth = YearMonth.now();
        YearMonth startMonth = endMonth.minusMonths(months - 1);
        LocalDateTime start = startMonth.atDay(1).atStartOfDay();
        LocalDateTime end = endMonth.atEndOfMonth().atTime(LocalTime.MAX);
        List<Object[]> results = paymentRepo.findMonthlySales(start, end);
        Map<String, Double> salesMap = new LinkedHashMap<>();
        // Fill all months in range with 0
        for (YearMonth ym = startMonth; !ym.isAfter(endMonth); ym = ym.plusMonths(1)) {
            salesMap.put(ym.format(DateTimeFormatter.ofPattern("MMM yyyy")), 0.0);
        }
        for (Object[] row : results) {
            int year = ((Number) row[0]).intValue();
            int month = ((Number) row[1]).intValue();
            Double amount = ((Number) row[2]).doubleValue();
            YearMonth ym = YearMonth.of(year, month);
            salesMap.put(ym.format(DateTimeFormatter.ofPattern("MMM yyyy")), amount);
        }
        return ResponseEntity.ok(salesMap);
    }

    @GetMapping("/sales/yearly")
    public ResponseEntity<?> getYearlySales(@RequestParam(defaultValue = "5") int years) {
        int endYear = LocalDate.now().getYear();
        int startYear = endYear - years + 1;
        LocalDateTime start = LocalDate.of(startYear, 1, 1).atStartOfDay();
        LocalDateTime end = LocalDate.of(endYear, 12, 31).atTime(LocalTime.MAX);
        List<Object[]> results = paymentRepo.findYearlySales(start, end);
        Map<String, Double> salesMap = new LinkedHashMap<>();
        // Fill all years in range with 0
        for (int y = startYear; y <= endYear; y++) {
            salesMap.put(String.valueOf(y), 0.0);
        }
        for (Object[] row : results) {
            int year = ((Number) row[0]).intValue();
            Double amount = ((Number) row[1]).doubleValue();
            salesMap.put(String.valueOf(year), amount);
        }
        return ResponseEntity.ok(salesMap);
    }
    
    @PostMapping("/reset-admin")
    public ResponseEntity<?> resetAdmin() {
        User admin = userRepo.findByUsername("admin").orElse(null);
        if (admin == null) {
            admin = new User();
            admin.setUsername("admin");
            admin.setFullName("System Admin");
            admin.setRole(UserRole.ADMIN);
            admin.setActive(true);
        }
        admin.setPassword(passwordEncoder.encode("admin123"));
        userRepo.save(admin);
        return ResponseEntity.ok(Map.of("message", "Admin password reset to admin123"));
    }
    @PutMapping("/products/{id}/availability")
    public ResponseEntity<?> toggleAvailability(@PathVariable Long id, @RequestBody Map<String, Boolean> req) {
        Product product = productRepo.findById(id).orElseThrow(() -> new RuntimeException("Product not found"));
        boolean isAvailable = req.getOrDefault("isAvailable", true);
        product.setAvailable(isAvailable);
        productRepo.save(product);
        return ResponseEntity.ok(Map.of("message", "Availability updated to " + isAvailable));
    }

    // ==========================================
    // USER MANAGEMENT
    // ==========================================
    @PostMapping("/users")
    public ResponseEntity<?> createUser(@RequestBody User user) {
        if (user.getPassword() == null || user.getPassword().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Password is required"));
        }
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        user.setActive(true);
        userRepo.save(user);
        return ResponseEntity.ok(Map.of("message", "User created successfully!"));
    }

    @PutMapping("/users/{id}")
    public ResponseEntity<?> updateUser(@PathVariable Long id, @RequestBody User updatedUser) {
        User existing = userRepo.findById(id).orElseThrow(() -> new RuntimeException("User not found"));
        existing.setUsername(updatedUser.getUsername());
        existing.setFullName(updatedUser.getFullName());
        existing.setRole(updatedUser.getRole());
        existing.setActive(updatedUser.isActive());
        
        if (updatedUser.getPassword() != null && !updatedUser.getPassword().isEmpty()) {
            existing.setPassword(passwordEncoder.encode(updatedUser.getPassword()));
        }
        userRepo.save(existing);
        return ResponseEntity.ok(Map.of("message", "User updated successfully!"));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable Long id) {
        userRepo.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "User deleted successfully!"));
    }

    // ==========================================
    // CATEGORY MANAGEMENT
    // ==========================================
    @PostMapping("/categories")
    public ResponseEntity<?> createCategory(@RequestBody Category category) {
        catRepo.save(category);
        return ResponseEntity.ok(Map.of("message", "Category created successfully!"));
    }

    @PutMapping("/categories/{id}")
    public ResponseEntity<?> updateCategory(@PathVariable Long id, @RequestBody Category updatedCat) {
        Category existing = catRepo.findById(id).orElseThrow(() -> new RuntimeException("Category not found"));
        existing.setName(updatedCat.getName());
        existing.setTargetStation(updatedCat.getTargetStation());
        catRepo.save(existing);
        return ResponseEntity.ok(Map.of("message", "Category updated successfully!"));
    }

    @DeleteMapping("/categories/{id}")
    public ResponseEntity<?> deleteCategory(@PathVariable Long id) {
        catRepo.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Category deleted successfully!"));
    }

    // ==========================================
    // PRODUCT MANAGEMENT
    // ==========================================
    @PostMapping("/products")
    public ResponseEntity<?> createProduct(@RequestBody Product product) {
        Category cat = catRepo.findById(product.getCategory().getId()).orElseThrow(() -> new RuntimeException("Category not found"));
        product.setCategory(cat);
        product.setAvailable(true);
        productRepo.save(product);
        return ResponseEntity.ok(Map.of("message", "Product created successfully!"));
    }

    @PutMapping("/products/{id}")
    public ResponseEntity<?> updateProduct(@PathVariable Long id, @RequestBody Product updatedProd) {
        Product existing = productRepo.findById(id)
            .orElseThrow(() -> new RuntimeException("Product not found"));

        existing.setName(updatedProd.getName());
        existing.setDescription(updatedProd.getDescription());
        existing.setPrice(updatedProd.getPrice());
        existing.setStockQuantity(updatedProd.getStockQuantity());
        existing.setAvailable(updatedProd.isAvailable());
        existing.setImageUrl(updatedProd.getImageUrl());  // allow null

        // Handle category - avoid null pointer
        if (updatedProd.getCategory() != null && updatedProd.getCategory().getId() != null) {
            Category cat = catRepo.findById(updatedProd.getCategory().getId())
                .orElseThrow(() -> new RuntimeException("Category not found"));
            existing.setCategory(cat);
        } else {
            existing.setCategory(null);  // allow removing category
        }

        productRepo.save(existing);
        return ResponseEntity.ok(Map.of("message", "Product updated successfully!"));
    }
    @PostMapping("/products/{id}/image")
    public ResponseEntity<?> uploadProductImage(@PathVariable Long id, @RequestParam("file") MultipartFile file) throws IOException {
        Product product = productRepo.findById(id).orElseThrow();
        String fileName = UUID.randomUUID().toString() + "_" + file.getOriginalFilename();
        String uploadDir = "uploads/products/";
        Files.createDirectories(Paths.get(uploadDir));
        Files.copy(file.getInputStream(), Paths.get(uploadDir + fileName), StandardCopyOption.REPLACE_EXISTING);
        String imageUrl = "/uploads/products/" + fileName;
        product.setImageUrl(imageUrl);
        productRepo.save(product);
        return ResponseEntity.ok(Map.of("imageUrl", imageUrl));
    }
    

    @DeleteMapping("/products/{id}")
    public ResponseEntity<?> deleteProduct(@PathVariable Long id) {
        productRepo.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Product deleted successfully!"));
    }

    // ==========================================
    // TABLE MANAGEMENT
    // ==========================================
    @PostMapping("/tables")
    public ResponseEntity<?> createTable(@RequestBody RestaurantTable table) {
        table.setStatus(TableStatus.AVAILABLE); 
        tableRepo.save(table);
        return ResponseEntity.ok(Map.of("message", "Table created successfully!"));
    }

    @DeleteMapping("/tables/{id}")
    public ResponseEntity<?> deleteTable(@PathVariable Long id) {
        tableRepo.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Table deleted successfully!"));
    }

    // ==========================================
    // WAITER ASSIGNMENT
    // ==========================================
    @PostMapping("/tables/{tableId}/assign-waiter/{userId}")
    public ResponseEntity<?> assignWaiter(@PathVariable Long tableId, @PathVariable Long userId) {
        RestaurantTable table = tableRepo.findById(tableId).orElseThrow(() -> new RuntimeException("Table not found"));
        User user = userRepo.findById(userId).orElseThrow(() -> new RuntimeException("User not found"));
        
        if (!table.getAssignedWaiters().contains(user)) {
            table.getAssignedWaiters().add(user);
            tableRepo.save(table);
        }
        return ResponseEntity.ok(Map.of("message", "Waiter assigned to table successfully!"));
    }

    @DeleteMapping("/tables/{tableId}/remove-waiter/{userId}")
    public ResponseEntity<?> removeWaiter(@PathVariable Long tableId, @PathVariable Long userId) {
        RestaurantTable table = tableRepo.findById(tableId).orElseThrow(() -> new RuntimeException("Table not found"));
        User user = userRepo.findById(userId).orElseThrow(() -> new RuntimeException("User not found"));
        
        if (table.getAssignedWaiters().contains(user)) {
            table.getAssignedWaiters().remove(user);
            tableRepo.save(table);
        }
        return ResponseEntity.ok(Map.of("message", "Waiter removed from table successfully!"));
    }
}