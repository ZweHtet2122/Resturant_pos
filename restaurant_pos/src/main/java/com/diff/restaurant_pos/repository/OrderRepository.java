package com.diff.restaurant_pos.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.diff.restaurant_pos.model.DiningSession;
import com.diff.restaurant_pos.model.OrderTicket;

@Repository 
public interface OrderRepository extends JpaRepository<OrderTicket, Long> { 
    List<OrderTicket> findBySession(DiningSession session); 
}
