package com.diff.restaurant_pos.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.diff.restaurant_pos.model.User;

@Repository 
public interface UserRepository extends JpaRepository<User, Long> { Optional<User> findByUsername(String username); }