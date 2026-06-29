package com.diff.restaurant_pos.model;

import jakarta.persistence.Entity;

import java.util.*;

import jakarta.persistence.*;
import jakarta.persistence.Table;

@Entity
@Table(name = "restaurant_tables")
public class RestaurantTable {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String tableNumber;
    @Enumerated(EnumType.STRING)
    private TableStatus status;

    @ManyToMany
    private List<User> assignedWaiters = new ArrayList<>();

    public RestaurantTable() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTableNumber() { return tableNumber; }
    public void setTableNumber(String tableNumber) { this.tableNumber = tableNumber; }
    public TableStatus getStatus() { return status; }
    public void setStatus(TableStatus status) { this.status = status; }
    public List<User> getAssignedWaiters() { return assignedWaiters; }
    public void setAssignedWaiters(List<User> assignedWaiters) { this.assignedWaiters = assignedWaiters; }
}
