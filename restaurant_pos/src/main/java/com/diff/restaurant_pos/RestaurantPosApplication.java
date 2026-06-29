package com.diff.restaurant_pos;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.diff.restaurant_pos.model.User;
import com.diff.restaurant_pos.model.UserRole;
import com.diff.restaurant_pos.repository.UserRepository;

@SpringBootApplication
public class RestaurantPosApplication {

	public static void main(String[] args) {
		SpringApplication.run(RestaurantPosApplication.class, args);
	}
	@Bean
    CommandLineRunner initDatabase(UserRepository userRepo, PasswordEncoder encoder) {
        return args -> {
            if (userRepo.findByUsername("admin").isEmpty()) {
                User admin = new User();
                admin.setUsername("admin");
                // This encrypts the password so Spring Security can read it
                admin.setPassword(encoder.encode("admin123")); 
                admin.setFullName("System Admin");
                admin.setRole(UserRole.ADMIN);
                admin.setActive(true);
                
                userRepo.save(admin);
                System.out.println(">>> Database Initialized: Admin account created (admin / admin123)");
            }
        };
    }

}
