package com.diff.restaurant_pos.model;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;

@Entity
@Table(name = "order_items")
public class OrderItem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne @JsonIgnore
    private OrderTicket orderTicket;
    @ManyToOne
    private Product product;
    @ManyToOne @JsonIgnore
    private Invoice invoice;
    private int quantity;
    private String notes;
    @Enumerated(EnumType.STRING)
    private ItemStatus itemStatus;

    public OrderItem() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public OrderTicket getOrderTicket() { return orderTicket; }
    public void setOrderTicket(OrderTicket orderTicket) { this.orderTicket = orderTicket; }
    public Product getProduct() { return product; }
    public void setProduct(Product product) { this.product = product; }
    public Invoice getInvoice() { return invoice; }
    public void setInvoice(Invoice invoice) { this.invoice = invoice; }
    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public ItemStatus getItemStatus() { return itemStatus; }
    public void setItemStatus(ItemStatus itemStatus) { this.itemStatus = itemStatus; }
}
