package com.diff.restaurant_pos.model;

import jakarta.persistence.*;


@Entity
@Table(name = "categories")
public class Category {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    @Enumerated(EnumType.STRING)
    private Station targetStation;

    public Category() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Station getTargetStation() { return targetStation; }
    public void setTargetStation(Station targetStation) { this.targetStation = targetStation; }
}