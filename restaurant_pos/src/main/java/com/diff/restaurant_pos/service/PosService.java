package com.diff.restaurant_pos.service;

import com.diff.restaurant_pos.model.*;
import com.diff.restaurant_pos.repository.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;


@Service
public class PosService {
    private final TableRepository tableRepo;
    private final SessionRepository sessionRepo;
    private final ProductRepository productRepo;
    private final OrderRepository orderRepo;
    private final OrderItemRepository orderItemRepo;
    private final InvoiceRepository invoiceRepo;
    private final PaymentRepository paymentRepo;
    private final PasswordEncoder passwordEncoder;
    private final UserRepository userRepo;
    private final Map<Long, LocalDateTime> lastNotificationTime = new ConcurrentHashMap<>();
    private static final int COOLDOWN_SECONDS = 5;
    private final SimpMessagingTemplate messagingTemplate;

    public PosService(TableRepository tableRepo, SessionRepository sessionRepo,
                      ProductRepository productRepo, OrderRepository orderRepo,
                      OrderItemRepository orderItemRepo, InvoiceRepository invoiceRepo,
                      PaymentRepository paymentRepo, PasswordEncoder passwordEncoder,
                      UserRepository userRepo, SimpMessagingTemplate messagingTemplate) {
        this.tableRepo = tableRepo;
        this.sessionRepo = sessionRepo;
        this.productRepo = productRepo;
        this.orderRepo = orderRepo;
        this.orderItemRepo = orderItemRepo;
        this.invoiceRepo = invoiceRepo;
        this.paymentRepo = paymentRepo;
        this.passwordEncoder = passwordEncoder;
        this.userRepo = userRepo;
        this.messagingTemplate = messagingTemplate;
    }

    public void notifyWaiterForScan(Long tableId) {
        notifyWaitersForTable(tableId);
    }

    public void notifyWaiterForPayment(Long tableId) {
        LocalDateTime now = LocalDateTime.now();
        Map<String, Object> payload = new HashMap<>();
        payload.put("tableId", tableId);
        payload.put("type", "PAYMENT_REQUEST");
        payload.put("message", "Table " + tableId + " is requesting the bill.");
        payload.put("timestamp", now.toString());
        messagingTemplate.convertAndSend("/topic/waiters",(Object) payload);
        System.out.println("Payment request sent for table: " + tableId);
    }

    public void checkout(Long tableId, String paymentMethod) {
        processPayment(tableId, paymentMethod);
    }

    public Map<String, Object> getInvoiceByTable(Long tableId) {
        RestaurantTable table = tableRepo.findById(tableId).orElseThrow();
        DiningSession session = sessionRepo.findByTableAndIsActiveTrue(table).orElseThrow();
        Invoice invoice = invoiceRepo.findBySessionAndInvoiceStatusNot(session, InvoiceStatus.PAID)
            .stream().findFirst().orElse(null);
        if (invoice == null) return Map.of("items", List.of());
        List<OrderItem> items = orderItemRepo.findByInvoice(invoice);
        Map<String, Object> result = new HashMap<>();
        result.put("items", items);
        result.put("subtotal", invoice.getSubtotal());
        result.put("taxAmount", invoice.getTaxAmount());
        result.put("totalAmount", invoice.getTotalAmount());
        return result;
    }

    public void notifyWaitersForTable(Long tableId) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime lastTime = lastNotificationTime.get(tableId);
        if (lastTime != null && lastTime.plusSeconds(COOLDOWN_SECONDS).isAfter(now)) {
            System.out.println("Skipping duplicate notification for table: " + tableId);
            return;
        }
        lastNotificationTime.put(tableId, now);

        Map<String, Object> payload = new HashMap<>();
        RestaurantTable table = tableRepo.findById(tableId).orElse(null);
        String tableNumber = (table != null) ? table.getTableNumber() : String.valueOf(tableId);
        payload.put("tableNumber", tableNumber);
        payload.put("tableId", tableId);
        payload.put("type", "NEW_CUSTOMER");
        payload.put("message", "Guest scanned QR at Table " + tableNumber + ". Please generate OTP.");
        payload.put("timestamp", now.toString());

        messagingTemplate.convertAndSend("/topic/waiters", (Object)payload);
        System.out.println("WebSocket notification broadcasted for table: " + tableId);
    }

    public String loginStaff(String username, String password) {
        User user = userRepo.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new RuntimeException("Invalid credentials");
        }
        return user.getRole().name();
    }

    @Transactional
    public String verifyOtp(Long tableId, String otp, String name) {
        RestaurantTable table = tableRepo.findById(tableId).orElseThrow();
        DiningSession session = sessionRepo.findByTableAndIsActiveTrue(table)
                .orElseThrow(() -> new RuntimeException("No active session. Ask waiter for OTP."));
        if (session.getFailedAttempts() >= 3) {
            throw new RuntimeException("Too many failed attempts.");
        }
        if (!session.getOtp().equals(otp)) {
            session.setFailedAttempts(session.getFailedAttempts() + 1);
            sessionRepo.save(session);
            throw new RuntimeException("Invalid OTP");
        }
        session.setGuestName(name);
        session.setFailedAttempts(0);
        sessionRepo.save(session);
        return session.getSessionToken();
    }

    @Transactional
    public String generateOtp(Long tableId, String username) {
        RestaurantTable table = tableRepo.findById(tableId).orElseThrow();
        User waiter = userRepo.findByUsername(username).orElse(null);
        sessionRepo.findByTableAndIsActiveTrue(table).ifPresent(s -> {
            s.setActive(false);
            sessionRepo.save(s);
        });
        String otp = String.format("%04d", new SecureRandom().nextInt(10000));
        DiningSession session = new DiningSession();
        session.setTable(table);
        session.setWaiter(waiter);
        session.setOtp(otp);
        session.setSessionToken(UUID.randomUUID().toString());
        session.setActive(true);
        session.setFailedAttempts(0);
        session.setStartTime(LocalDateTime.now());

        table.setStatus(TableStatus.OCCUPIED);
        tableRepo.save(table);
        sessionRepo.save(session);

        // Notify admin & staff that table status changed
        messagingTemplate.convertAndSend("/topic/admin", (Object)Map.of("action", "table_updated"));
        messagingTemplate.convertAndSend("/topic/tables", (Object)Map.of("action", "refresh"));
        return otp;
    }

    @Transactional
    public void placeOrder(String token, List<Long> productIds, String notes) {
        DiningSession session = sessionRepo.findBySessionToken(token)
            .orElseThrow(() -> new RuntimeException("Session closed."));
        if (!session.isActive()) throw new RuntimeException("Session closed.");

        Map<Long, Integer> frequency = new HashMap<>();
        for (Long id : productIds) {
            frequency.put(id, frequency.getOrDefault(id, 0) + 1);
        }

        List<Product> products = productRepo.findAllById(frequency.keySet());

        OrderTicket ticket = new OrderTicket();
        ticket.setSession(session);
        ticket.setStatus(OrderStatus.PENDING);
        ticket.setOrderTime(LocalDateTime.now());

        List<OrderItem> items = new ArrayList<>();
        for (Product p : products) {
            int qty = frequency.get(p.getId());
            p.setStockQuantity(p.getStockQuantity() - qty);
            productRepo.save(p);

            OrderItem item = new OrderItem();
            item.setOrderTicket(ticket);
            item.setProduct(p);
            item.setQuantity(qty);
            item.setNotes(notes);
            item.setItemStatus(ItemStatus.PENDING);
            items.add(item);
        }
        ticket.setItems(items);
        orderRepo.save(ticket);
        updateInvoice(session);

        // Broadcast new order to station dashboards and admin
        messagingTemplate.convertAndSend("/topic/orders",(Object) Map.of("action", "refresh"));
        messagingTemplate.convertAndSend("/topic/admin",(Object) Map.of("action", "order_placed"));
    }

    public void notifyWaiterForCall(Long tableId) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("tableId", tableId);
        payload.put("type", "CALL_WAITER");
        payload.put("message", "Table " + tableId + " needs a waiter!");
        payload.put("timestamp", LocalDateTime.now().toString());
        messagingTemplate.convertAndSend("/topic/waiters", (Object)payload);
        System.out.println("Call waiter notification sent for table: " + tableId);
    }

    private void updateInvoice(DiningSession session) {
        List<OrderItem> unbilledItems = orderItemRepo.findByInvoiceIsNullAndOrderTicket_Session(session);
        if (unbilledItems.isEmpty()) return;

        Invoice invoice = invoiceRepo.findBySessionAndInvoiceStatusNot(session, InvoiceStatus.PAID)
            .stream().findFirst().orElse(null);
        if (invoice == null) {
            invoice = new Invoice();
            invoice.setSession(session);
            invoice.setInvoiceStatus(InvoiceStatus.UNPAID);
            invoice.setSubtotal(BigDecimal.ZERO);
            invoice.setDiscount(BigDecimal.ZERO);
            invoice.setTaxAmount(BigDecimal.ZERO);
            invoice.setTotalAmount(BigDecimal.ZERO);
            invoice.setCreatedAt(LocalDateTime.now());
        }

        BigDecimal subtotal = invoice.getSubtotal();
        for (OrderItem i : unbilledItems) {
            subtotal = subtotal.add(i.getProduct().getPrice().multiply(BigDecimal.valueOf(i.getQuantity())));
            i.setInvoice(invoice);
        }
        BigDecimal tax = subtotal.multiply(BigDecimal.valueOf(0.05));;
        invoice.setSubtotal(subtotal);
        invoice.setTaxAmount(tax);
        invoice.setTotalAmount(subtotal.add(tax).subtract(invoice.getDiscount()));
        invoiceRepo.save(invoice);
        orderItemRepo.saveAll(unbilledItems);
    }

    @Transactional
    public void processPayment(Long tableId, String method) {
        RestaurantTable table = tableRepo.findById(tableId).orElseThrow();
        DiningSession session = sessionRepo.findByTableAndIsActiveTrue(table).orElseThrow();
        List<Invoice> unpaidInvoices = invoiceRepo.findBySessionAndInvoiceStatusNot(session, InvoiceStatus.PAID);

        for (Invoice invoice : unpaidInvoices) {
            Payment payment = new Payment();
            payment.setInvoice(invoice);
            payment.setAmount(invoice.getTotalAmount());
            payment.setPaymentMethod(PaymentMethod.valueOf(method.toUpperCase()));
            payment.setPaymentStatus(PaymentStatus.COMPLETED);
            payment.setPaymentDate(LocalDateTime.now());
            paymentRepo.save(payment);

            invoice.setInvoiceStatus(InvoiceStatus.PAID);
            invoice.setClosedAt(LocalDateTime.now());
            invoiceRepo.save(invoice);
        }

        session.setActive(false);
        session.setEndTime(LocalDateTime.now());
        sessionRepo.save(session);
        table.setStatus(TableStatus.DIRTY);
        tableRepo.save(table);

        // Notify admin & staff that table status changed
        messagingTemplate.convertAndSend("/topic/admin",(Object) Map.of("action", "table_updated"));
        messagingTemplate.convertAndSend("/topic/tables",(Object) Map.of("action", "refresh"));
    }

    public void callWaiter(String token) {
        DiningSession session = sessionRepo.findBySessionToken(token)
                .orElseThrow(() -> new RuntimeException("Invalid or expired session."));
        RestaurantTable table = session.getTable();
        Long tableId = table.getId();
        String tableName = table.getTableNumber();

        Map<String, Object> payload = new HashMap<>();
        payload.put("tableId", tableId);
        payload.put("tableName", tableName);
        payload.put("type", "CALL_WAITER");
        payload.put("message", "Table " + tableName + " needs a waiter!");
        payload.put("timestamp", LocalDateTime.now().toString());

        messagingTemplate.convertAndSend("/topic/waiters",(Object) payload);
        System.out.println("WebSocket notification: Table " + tableName + " called a waiter.");
    }
}