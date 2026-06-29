package com.diff.restaurant_pos.repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.diff.restaurant_pos.model.Payment;

@Repository 
public interface PaymentRepository extends JpaRepository<Payment, Long> {
    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.paymentDate BETWEEN :start AND :end AND p.paymentStatus = 'COMPLETED'")
    BigDecimal calculateRevenue(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
    
    @Query("SELECT FUNCTION('DATE', p.paymentDate) as date, SUM(p.amount) FROM Payment p WHERE p.paymentDate BETWEEN :start AND :end GROUP BY FUNCTION('DATE', p.paymentDate) ORDER BY date")
    List<Object[]> findDailySales(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT YEAR(p.paymentDate), MONTH(p.paymentDate), SUM(p.amount) FROM Payment p WHERE p.paymentDate BETWEEN :start AND :end GROUP BY YEAR(p.paymentDate), MONTH(p.paymentDate) ORDER BY YEAR(p.paymentDate), MONTH(p.paymentDate)")
    List<Object[]> findMonthlySales(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT YEAR(p.paymentDate), SUM(p.amount) FROM Payment p WHERE p.paymentDate BETWEEN :start AND :end GROUP BY YEAR(p.paymentDate) ORDER BY YEAR(p.paymentDate)")
    List<Object[]> findYearlySales(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
