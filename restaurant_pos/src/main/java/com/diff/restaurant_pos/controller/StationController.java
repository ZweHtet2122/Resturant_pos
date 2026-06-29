package com.diff.restaurant_pos.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.diff.restaurant_pos.model.ItemStatus;
import com.diff.restaurant_pos.model.OrderItem;
import com.diff.restaurant_pos.model.Station;
import com.diff.restaurant_pos.repository.OrderItemRepository;

@RestController 
@RequestMapping("/api/station") 
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"}, allowCredentials = "true")
public class StationController {
    
    private final OrderItemRepository itemRepo;
    private final SimpMessagingTemplate messagingTemplate;

    public StationController(OrderItemRepository itemRepo, SimpMessagingTemplate messagingTemplate) {
        this.itemRepo = itemRepo;
        this.messagingTemplate = messagingTemplate;
    }

    @GetMapping("/{station}/orders") 
    public List<OrderItem> getStationOrders(@PathVariable String station) {
        return itemRepo.findByItemStatusAndProduct_Category_TargetStation(ItemStatus.PENDING, Station.valueOf(station.toUpperCase()));
    }
    
    @PostMapping("/items/{id}/ready") 
    public ResponseEntity<?> markReady(@PathVariable Long id) {
        OrderItem item = itemRepo.findById(id).orElseThrow();
        item.setItemStatus(ItemStatus.READY);
        itemRepo.save(item);
        
        // FIX: Broadcast a proper JSON object so the frontend doesn't crash on parsing
        messagingTemplate.convertAndSend("/topic/orders", (Object)Map.of("action", "refresh"));
        
        return ResponseEntity.ok(Map.of("message", "Item marked as Ready"));
    }
}