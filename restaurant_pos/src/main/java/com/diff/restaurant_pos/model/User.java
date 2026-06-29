package com.diff.restaurant_pos.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;

@Entity
@Table(name = "user")
public class User {
    @Id 
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String username;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String password;

    private String fullName;

    @Enumerated(EnumType.STRING)
    private UserRole role;

    // Change to Boolean object to accept null
    private Boolean isActive = true;

    public User() {}

    public User(String username, String password, String fullName, UserRole role, Boolean isActive) {
        this.username = username;
        this.password = password;
        this.fullName = fullName;
        this.role = role;
        this.isActive = isActive != null ? isActive : true;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public UserRole getRole() { return role; }
    public void setRole(UserRole role) { this.role = role; }
    
    // Return primitive boolean for convenience, but handle null
    public boolean isActive() {
        return isActive != null ? isActive : true;
    }
    
    public void setActive(Boolean active) {
        this.isActive = active != null ? active : true;
    }
    
    // Keep for JSON deserialization
    public Boolean getIsActive() {
        return isActive;
    }
    
    public void setIsActive(Boolean isActive) {
        this.isActive = isActive != null ? isActive : true;
    }
}