package com.diff.restaurant_pos.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.diff.restaurant_pos.model.DiningSession;
import com.diff.restaurant_pos.model.Invoice;
import com.diff.restaurant_pos.model.InvoiceStatus;

@Repository 
public interface InvoiceRepository extends JpaRepository<Invoice, Long> {
    List<Invoice> findBySessionAndInvoiceStatusNot(DiningSession session, InvoiceStatus status);

    Optional<Invoice> findBySession(DiningSession session);
}