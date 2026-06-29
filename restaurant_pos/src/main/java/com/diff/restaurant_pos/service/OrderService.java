package com.diff.restaurant_pos.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

@Service
public class OrderService {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    // Your existing method for placing an order
    public void placeGuestOrder(List<Long> productIds, Long tableId) {
        
        // 1. Your existing logic to save the order to the database goes here
        // orderRepository.save(newOrder); 
        
        // 2. THE FIX: Broadcast a message to the React frontend!
        // This tells anyone listening to "/topic/orders" to run their fetchOrders() function
        messagingTemplate.convertAndSend("/topic/orders", "NEW_ORDER_PLACED");
    }

    // You should also do this when a Kitchen/Drink item is marked as READY
    public void markItemReady(Long itemId) {
        // 1. Your existing logic to update the database
        
        // 2. Broadcast the update so the Staff Dashboard sees it instantly
        messagingTemplate.convertAndSend("/topic/orders", "ORDER_STATUS_UPDATED");
    }
}