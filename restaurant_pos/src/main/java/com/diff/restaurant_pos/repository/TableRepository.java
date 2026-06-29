package com.diff.restaurant_pos.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.diff.restaurant_pos.model.RestaurantTable;

@Repository 
public interface TableRepository extends JpaRepository<RestaurantTable, Long> {
	
	@Query("SELECT DISTINCT t FROM RestaurantTable t LEFT JOIN FETCH t.assignedWaiters")
	List<RestaurantTable> findAllWithWaiters();
}
