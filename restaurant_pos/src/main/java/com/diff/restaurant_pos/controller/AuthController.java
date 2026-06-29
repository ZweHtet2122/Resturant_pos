package com.diff.restaurant_pos.controller;

import com.diff.restaurant_pos.model.User;
import com.diff.restaurant_pos.repository.UserRepository;
import com.diff.restaurant_pos.service.PosService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"}, allowCredentials = "true")
public class AuthController {

    private final PosService posService;
    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;

    public AuthController(PosService posService, UserRepository userRepo, PasswordEncoder passwordEncoder) {
        this.posService = posService;
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> req) {
        String username = req.get("username");
        String password = req.get("password");

        User user = userRepo.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new RuntimeException("Invalid credentials");
        }

        return ResponseEntity.ok(Map.of(
                "role", user.getRole().name(),
                "id", user.getId()
        ));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@RequestBody Map<String, String> req) {
        Long tableId = Long.parseLong(req.get("tableId"));
        String otp = req.get("otp");
        String name = req.get("name");
        String token = posService.verifyOtp(tableId, otp, name);
        return ResponseEntity.ok(Map.of("token", token));
    }
}