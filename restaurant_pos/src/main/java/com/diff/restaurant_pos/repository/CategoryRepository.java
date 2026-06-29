package com.diff.restaurant_pos.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.diff.restaurant_pos.model.Category;

@Repository 
public interface CategoryRepository extends JpaRepository<Category, Long> {}
