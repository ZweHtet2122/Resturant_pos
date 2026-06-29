package com.diff.restaurant_pos.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.diff.restaurant_pos.model.DiningSession;
import com.diff.restaurant_pos.model.RestaurantTable;

@Repository 
public interface SessionRepository extends JpaRepository<DiningSession, Long> {
    Optional<DiningSession> findByTableAndIsActiveTrue(RestaurantTable table);
    Optional<DiningSession> findBySessionToken(String sessionToken);
}