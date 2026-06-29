package com.diff.restaurant_pos.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.diff.restaurant_pos.model.DiningSession;
import com.diff.restaurant_pos.model.Invoice;
import com.diff.restaurant_pos.model.ItemStatus;
import com.diff.restaurant_pos.model.OrderItem;
import com.diff.restaurant_pos.model.Station;

@Repository 
public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
    List<OrderItem> findByItemStatusAndProduct_Category_TargetStation(ItemStatus status, Station station);
    List<OrderItem> findByInvoiceIsNullAndOrderTicket_Session(DiningSession session);
    List<OrderItem> findByInvoice(Invoice invoice);
}