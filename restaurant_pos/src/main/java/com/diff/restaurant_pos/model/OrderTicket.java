package com.diff.restaurant_pos.model;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;


import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.*;


@Entity
@Table(name = "order_tickets")
public class OrderTicket {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne @JsonIgnoreProperties({"waiter", "sessionToken", "otp"})
    private DiningSession session;
    @OneToMany(mappedBy = "orderTicket", cascade = CascadeType.ALL)
    private List<OrderItem> items = new ArrayList<>();
    @Enumerated(EnumType.STRING)
    private OrderStatus status;
    private LocalDateTime orderTime;

    public OrderTicket() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public DiningSession getSession() { return session; }
    public void setSession(DiningSession session) { this.session = session; }
    public List<OrderItem> getItems() { return items; }
    public void setItems(List<OrderItem> items) { this.items = items; }
    public OrderStatus getStatus() { return status; }
    public void setStatus(OrderStatus status) { this.status = status; }
    public LocalDateTime getOrderTime() { return orderTime; }
    public void setOrderTime(LocalDateTime orderTime) { this.orderTime = orderTime; }
}
